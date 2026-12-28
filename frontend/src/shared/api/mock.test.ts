// Self-check cho mock: trùng giờ ra 409, hoàn tiền 100/50/0, đổi trạng thái. Chạy: npm test
import assert from 'node:assert/strict'

const bo = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => bo.get(k) ?? null,
    setItem: (k: string, v: string) => void bo.set(k, v),
    removeItem: (k: string) => void bo.delete(k),
  },
})
const { mock, kenhGia } = await import('./mock.ts')
const { luuToken } = await import('./token.ts')
const { ngayVN } = await import('../dinhDang.ts')

const vao = async (sdt: string) => luuToken((await mock.dangNhap(sdt, '123456')).token)
const nem = (p: Promise<unknown>, status: number, maLoi: string) => assert.rejects(p, { status, maLoi })

await vao('0900000011')
const khung = (await mock.layKhungTrong(3, ngayVN(4), 'TU_VAN')).find((k) => !k.daDat)!
const yeuCau = { loai: 'TU_VAN', bacSiId: 3, dichVuId: 3, hoSoId: 1, thoiGianBatDau: khung.batDau, trieuChung: 'Ho', hinhThucThanhToan: 'TRUC_TUYEN' } as const
const moi = await mock.datLich(yeuCau)
assert.equal(moi.trangThai, 'CHO_XAC_NHAN')
assert.equal(moi.daThanhToan, true)
assert.equal(moi.lienHeBacSi, null)
await nem(mock.datLich(yeuCau), 409, 'KHUNG_GIO_TRUNG')
assert.equal((await mock.layKhungTrong(3, ngayVN(4), 'TU_VAN')).find((k) => k.batDau === khung.batDau)?.daDat, true)

// Mốc hoàn tiền: lịch mới còn nhiều ngày, 20 còn ~3 giờ, 21 còn ~40 phút, 15 chưa trả.
assert.equal((await mock.xemTruocHuy(moi.id)).tiLe, 1)
assert.deepEqual(await mock.xemTruocHuy(15), { tiLe: 0, soTienHoan: 0, daThanhToan: false })
assert.equal((await mock.xemTruocHuy(20)).tiLe, 0.5)
assert.equal((await mock.xemTruocHuy(21)).tiLe, 0)
assert.equal((await mock.huyLich(20, 'Bận')).hoanTien?.soTien, 190000)
assert.equal((await mock.huyLich(21, 'Bận')).hoanTien, null)
await nem(mock.huyLich(21, 'Bận'), 409, 'TRANG_THAI_DA_DOI')

// Mỗi tài khoản đúng một hồ sơ BAN_THAN.
const [banThan, cha] = await mock.layHoSo()
await nem(mock.taoHoSo(banThan), 409, 'DA_TON_TAI')
await nem(mock.suaHoSo(cha.id, { ...cha, quanHe: 'BAN_THAN' }), 409, 'DA_TON_TAI')
await nem(mock.suaHoSo(banThan.id, { ...banThan, quanHe: 'KHAC' }), 400, 'DU_LIEU_KHONG_HOP_LE')
assert.equal((await mock.suaHoSo(banThan.id, banThan)).quanHe, 'BAN_THAN')

await vao('0900000012')
await nem(mock.layChiTietLich(15), 403, 'KHONG_CO_QUYEN')
// Lịch bị từ chối (còn 3 ngày) tự hủy: luôn hoàn 100%.
assert.deepEqual(await mock.xemTruocHuy(19), { tiLe: 1, soTienHoan: 150000, daThanhToan: true })
assert.equal((await mock.huyLich(19, 'Không đổi lịch')).hoanTien?.tiLe, 1)

await vao('0900000002')
assert.ok((await mock.xacNhanLich(16)).lienHeBacSi)
assert.equal((await mock.dangDen(15)).trangThai, 'DANG_DEN')
await nem(mock.ghiKetQua(18, { chanDoan: 'x', donThuoc: [{ tenThuoc: 'a', lieuDung: 'b', soLuong: 1 }] }), 422, 'KHONG_DUOC_KE_DON')
await mock.dangKham(15)
await nem(mock.ghiKetQua(15, { chanDoan: 'x' }), 422, 'CHUA_THU_TIEN')
assert.equal((await mock.ghiKetQua(15, { chanDoan: 'x', daThuTienMat: true })).trangThai, 'HOAN_THANH')

await vao('0900000011')
await nem(mock.xemTruocHuy(15), 409, 'TRANG_THAI_DA_DOI')
await mock.danhGiaLich(15, 5, 'Tốt')
await nem(mock.danhGiaLich(15, 5, 'Tốt'), 409, 'DA_DANH_GIA')

await vao('0900000006')
await nem(mock.layLichHen(), 403, 'CHUA_DUYET')

// Kênh chat giả: gửi được khi đang mở, tin mới phát ra, lịch xong thì đóng.
await vao('0900000011')
let nhanDuoc = 0
const thoi = kenhGia.nghe('tin-moi', () => nhanDuoc++)
const { tinNhan } = await kenhGia.gui('gui-tin', { maLich: 18, noiDung: ' Xin chào ' })
assert.equal(tinNhan?.noiDung, 'Xin chào')
assert.equal(nhanDuoc, 1)
thoi()
await nem(kenhGia.gui('gui-tin', { maLich: 15, noiDung: 'x' }), 403, 'CHAT_CHUA_MO')

console.log('mock: tất cả kiểm tra đạt')

// Bác sĩ chỉ được "Đang đến" từ đúng ngày hẹn.
const { denNgayHen } = await import('../dinhDang.ts')
assert.equal(denNgayHen(new Date().toISOString()), true)
assert.equal(denNgayHen(new Date(Date.now() + 2 * 86400000).toISOString()), false)
