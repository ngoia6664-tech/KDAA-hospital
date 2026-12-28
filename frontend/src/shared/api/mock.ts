// Backend giả có trạng thái, lưu localStorage, theo đúng API.md. Người trong dữ liệu là bịa.
import { denNgayHen, ngayVN, thoiDiemVN } from '../dinhDang.ts'
import type * as K from '../kieu.ts'
import type { Api } from './kieuApi.ts'
import { LoiApi } from './loi.ts'
import { layToken } from './token.ts'

// ---------- Trạng thái ----------
interface NguoiGia extends K.NguoiDung {
  matKhau: string; trangThai: K.TrangThaiTaiKhoan; ngayTao: string
}
interface LichGia {
  id: number; loai: K.LoaiLich; trangThai: K.TrangThaiLich
  hoSoId: number; nguoiDatId: number; bacSiId: number; dichVuId: number
  thoiGianBatDau: string; thoiGianKetThuc: string; ngayTao: string
  trieuChung: string | null; khuVucId: number | null; diaChi: string | null
  giaDichVu: number; phiDiLai: number; tongTien: number; hinhThuc: K.HinhThuc
  linkMeet: string | null; lyDo: string | null; thanhToanLuc: string | null
  hoanTien: K.ChiTietLich['hoanTien']; ketQua: K.KetQua | null; danhGia: K.DanhGia | null
}
interface Kho {
  soTiep: number
  nguoiDung: NguoiGia[]
  hoSo: (K.HoSo & { benhNhanId: number })[]
  chuyenKhoa: K.ChuyenKhoa[]
  dichVu: Omit<K.DichVu, 'tenChuyenKhoa'>[]
  khuVuc: K.KhuVuc[]
  lichRanh: (K.LichRanh & { bacSiId: number })[]
  lichHen: LichGia[]
  tinNhan: K.TinNhan[]
  thongBao: (K.ThongBao & { nguoiDungId: number })[]
}

const KHOA = 'khamnha_mock_v1'
const PHUT = 60000
const GIO = 60 * PHUT
const DANG_LIEN_HE: K.TrangThaiLich[] = ['DA_XAC_NHAN', 'DANG_DEN', 'DANG_KHAM']
const thoiLuong = (loai: K.LoaiLich) => (loai === 'TU_VAN' ? 30 : 60)
const conGiuCho = (l: LichGia) => l.trangThai !== 'DA_HUY' && l.trangThai !== 'TU_CHOI'
const bayGio = () => new Date().toISOString()

// ---------- Dữ liệu mẫu, ngày giờ tính từ lúc tạo ----------
function taoKho(): Kho {
  const nay = Date.now()
  const tuNay = (ms: number) => new Date(nay + ms).toISOString()
  const luc = (soNgay: number, g: string) => thoiDiemVN(ngayVN(soNgay), g)
  const tron = (ms: number) => new Date(Math.floor((nay + ms) / (5 * PHUT)) * 5 * PHUT).toISOString()

  const chuyenKhoa = ['Nội khoa', 'Nhi khoa', 'Da liễu', 'Tai Mũi Họng'].map((ten, i) => ({ id: i + 1, ten, moTa: `Khám và tư vấn ${ten.toLowerCase()}` }))
  const dichVu = chuyenKhoa.flatMap((c) => [
    { id: c.id * 2 - 1, chuyenKhoaId: c.id, ten: `Tư vấn ${c.ten.toLowerCase()}`, loai: 'TU_VAN' as const, gia: 150000, thoiLuongPhut: 30, dangApDung: true },
    { id: c.id * 2, chuyenKhoaId: c.id, ten: `Khám ${c.ten.toLowerCase()} tại nhà`, loai: 'TAI_NHA' as const, gia: 350000, thoiLuongPhut: 60, dangApDung: true },
  ])
  const khuVuc = ([['Đống Đa', 30000], ['Thanh Xuân', 30000], ['Cầu Giấy', 40000], ['Hai Bà Trưng', 40000], ['Hoàng Mai', 50000]] as const)
    .map(([tenQuan, phiDiLai], i) => ({ id: i + 1, tenQuan, phiDiLai, dangHoatDong: true }))

  const nguoi = (id: number, hoTen: string, email: string, vaiTro: K.VaiTro, bacSi: K.ThongTinBacSi | null = null): NguoiGia => ({
    id, hoTen, email, vaiTro, bacSi, soDienThoai: `09000000${String(id).padStart(2, '0')}`,
    matKhau: '123456', trangThai: 'HOAT_DONG', ngayTao: tuNay(-30 * 24 * GIO),
  })
  const bs = (ck: number, nam: number, diem: number, duyet: K.TrangThaiDuyet = 'DA_DUYET'): K.ThongTinBacSi => ({
    chuyenKhoaId: ck, tenChuyenKhoa: chuyenKhoa[ck - 1].ten, soNamKinhNghiem: nam, soChungChi: `HN-000${ck}${duyet === 'CHO_DUYET' ? '-M' : ''}`,
    gioiThieu: `Bác sĩ ${chuyenKhoa[ck - 1].ten.toLowerCase()} với ${nam} năm kinh nghiệm.`, zalo: null,
    linkMeet: 'https://meet.google.com/abc-defg-hij', diemDanhGia: diem, trangThaiDuyet: duyet, lyDoTuChoi: null,
  })
  const nguoiDung = [
    nguoi(1, 'Quản trị TADA Hospital', 'quantri@example.com', 'QUAN_TRI'),
    nguoi(2, 'BS. Nguyễn Văn An', 'an@example.com', 'BAC_SI', bs(1, 10, 4.5)),
    nguoi(3, 'BS. Lê Thị Bích', 'bich@example.com', 'BAC_SI', bs(2, 8, 0)),
    nguoi(4, 'BS. Phạm Quốc Cường', 'cuong@example.com', 'BAC_SI', bs(3, 12, 0)),
    nguoi(5, 'BS. Hoàng Thu Dung', 'dung@example.com', 'BAC_SI', bs(4, 6, 0)),
    nguoi(6, 'BS. Vũ Minh Khôi', 'khoi@example.com', 'BAC_SI', bs(1, 3, 0, 'CHO_DUYET')),
    nguoi(11, 'Trần Thị Mai', 'mai@example.com', 'BENH_NHAN'),
    nguoi(12, 'Đỗ Văn Hùng', 'hung@example.com', 'BENH_NHAN'),
  ]
  for (const n of nguoiDung) if (n.bacSi) n.bacSi.zalo = n.soDienThoai

  const hs = (id: number, benhNhanId: number, hoTen: string, ngaySinh: string, gioiTinh: K.GioiTinh, quanHe: K.QuanHe, tienSuBenh: string | null = null, diUng: string | null = null) =>
    ({ id, benhNhanId, hoTen, ngaySinh, gioiTinh, quanHe, tienSuBenh, diUng })
  const hoSo = [
    hs(1, 11, 'Trần Thị Mai', '1990-05-12', 'NU', 'BAN_THAN', null, 'Penicillin'),
    hs(2, 11, 'Trần Văn Bình', '1958-03-02', 'NAM', 'CHA', 'Cao huyết áp'),
    hs(3, 12, 'Đỗ Văn Hùng', '1985-11-20', 'NAM', 'BAN_THAN'),
    hs(4, 12, 'Đỗ Minh Anh', '2019-07-15', 'NU', 'CON'),
  ]
  const lichRanh = [2, 3, 4, 5].flatMap((bacSiId, i) =>
    Array.from({ length: 8 }, (_, d) => [
      { id: 1000 + i * 100 + d * 2, bacSiId, ngay: ngayVN(d), gioBatDau: '08:00', gioKetThuc: '12:00' },
      { id: 1001 + i * 100 + d * 2, bacSiId, ngay: ngayVN(d), gioBatDau: '13:30', gioKetThuc: '20:00' },
    ]).flat())

  const lich = (id: number, trangThai: K.TrangThaiLich, loai: K.LoaiLich, bacSiId: number, hoSoId: number, batDau: string, them: Partial<LichGia> = {}): LichGia => {
    const ck = nguoiDung.find((n) => n.id === bacSiId)!.bacSi!.chuyenKhoaId
    const tai = loai === 'TAI_NHA'
    const gia = tai ? 350000 : 150000
    const phi = tai ? 30000 : 0
    const hinhThuc = them.hinhThuc ?? 'TRUC_TUYEN'
    const ngayTao = new Date(Math.min(nay, Date.parse(batDau)) - 24 * GIO).toISOString()
    return {
      id, trangThai, loai, bacSiId, hoSoId, nguoiDatId: hoSo[hoSoId - 1].benhNhanId, dichVuId: ck * 2 - (tai ? 0 : 1),
      thoiGianBatDau: batDau, thoiGianKetThuc: new Date(Date.parse(batDau) + thoiLuong(loai) * PHUT).toISOString(), ngayTao,
      trieuChung: 'Ho, sốt nhẹ 2 ngày', khuVucId: tai ? 1 : null, diaChi: tai ? 'Số 1 ngõ 2, Thái Hà' : null,
      giaDichVu: gia, phiDiLai: phi, tongTien: gia + phi, hinhThuc,
      linkMeet: null, lyDo: null, thanhToanLuc: hinhThuc === 'TRUC_TUYEN' || trangThai === 'HOAN_THANH' ? ngayTao : null,
      hoanTien: null, ketQua: null, danhGia: null, ...them,
    }
  }
  const ketQua = (tai: boolean, ngayGhi: string): K.KetQua => ({
    chanDoan: 'Viêm họng cấp', chiSo: { huyetAp: '120/80', mach: 78, nhietDo: 36.8 }, loiDan: 'Uống nhiều nước ấm, nghỉ ngơi.', ngayGhi,
    donThuoc: tai ? [{ tenThuoc: 'Paracetamol 500mg', lieuDung: '1 viên x 3 lần/ngày', soLuong: 10 }] : [],
  })
  const linkMeet = 'https://meet.google.com/abc-defg-hij'
  const lichHen = [
    lich(11, 'HOAN_THANH', 'TAI_NHA', 2, 2, luc(-10, '09:00'), { ketQua: ketQua(true, luc(-10, '10:00')), danhGia: { soSao: 5, nhanXet: 'Tận tình', ngay: luc(-9, '20:00') } }),
    lich(12, 'HOAN_THANH', 'TU_VAN', 2, 3, luc(-7, '15:00'), { ketQua: ketQua(false, luc(-7, '15:30')), danhGia: { soSao: 4, nhanXet: 'Giải thích rõ ràng', ngay: luc(-6, '08:00') } }),
    lich(13, 'HOAN_THANH', 'TU_VAN', 3, 1, luc(-3, '10:00'), { ketQua: ketQua(false, luc(-3, '10:30')) }),
    lich(14, 'DA_HUY', 'TAI_NHA', 4, 1, luc(-5, '14:00'), { lyDo: 'Bận việc đột xuất', hoanTien: { soTien: 380000, tiLe: 1, thoiDiem: luc(-6, '09:00') } }),
    lich(15, 'DA_XAC_NHAN', 'TAI_NHA', 2, 2, luc(0, '20:00'), { hinhThuc: 'TIEN_MAT' }),
    lich(16, 'CHO_XAC_NHAN', 'TU_VAN', 2, 1, luc(1, '09:00'), { ngayTao: tuNay(-10 * PHUT) }),
    lich(17, 'CHO_XAC_NHAN', 'TAI_NHA', 2, 3, luc(2, '14:00'), { hinhThuc: 'TIEN_MAT', ngayTao: tuNay(-3 * GIO) }),
    lich(18, 'DA_XAC_NHAN', 'TU_VAN', 2, 1, tron(-5 * PHUT), { linkMeet }),
    lich(19, 'TU_CHOI', 'TU_VAN', 3, 4, luc(3, '09:00'), { lyDo: 'Trùng lịch trực ở bệnh viện' }),
    lich(20, 'DA_XAC_NHAN', 'TAI_NHA', 4, 1, tron(3 * GIO)),
    lich(21, 'DA_XAC_NHAN', 'TU_VAN', 5, 1, tron(40 * PHUT), { linkMeet }),
  ]
  const tinNhan = [
    { id: 121, lichHenId: 18, nguoiGuiId: 11, noiDung: 'Chào bác sĩ', thoiGianGui: tuNay(-4 * PHUT), daDoc: true },
    { id: 122, lichHenId: 18, nguoiGuiId: 2, noiDung: 'Chào chị, chị mô tả thêm triệu chứng nhé.', thoiGianGui: tuNay(-3 * PHUT), daDoc: false },
  ]
  const tb = (id: number, nguoiDungId: number, noiDung: string, lienKet: string) => ({ id, nguoiDungId, noiDung, lienKet, daDoc: false, thoiGian: tuNay(-id * PHUT) })
  const thongBao = [
    tb(1, 11, 'Bác sĩ đã xác nhận lịch #15', '/lich-hen/15'),
    tb(2, 2, 'Có lịch hẹn mới #16', '/lich-hen/16'),
    tb(3, 1, 'Bác sĩ từ chối lịch #19', '/lich-hen/19'),
    tb(4, 1, 'Có bác sĩ mới chờ duyệt', '/quan-tri/tai-khoan'),
  ]
  return { soTiep: 2000, nguoiDung, hoSo, chuyenKhoa, dichVu, khuVuc, lichRanh, lichHen, tinNhan, thongBao }
}

// ---------- Tiện ích ----------
function loi(status: number, maLoi: string, thongBao: string): never {
  throw new LoiApi(status, maLoi, thongBao)
}
const saiDuLieu = (tb: string) => loi(400, 'DU_LIEU_KHONG_HOP_LE', tb)
const khongQuyen = () => loi(403, 'KHONG_CO_QUYEN', 'Bạn không có quyền thực hiện thao tác này')
const daDoi = () => loi(409, 'TRANG_THAI_DA_DOI', 'Lịch hẹn đã đổi trạng thái, hãy tải lại')
const tim = <T extends { id: number }>(ds: T[], id: number): T =>
  ds.find((x) => x.id === id) ?? loi(404, 'KHONG_TIM_THAY', 'Không tìm thấy dữ liệu')
const boId = <T extends { id: number }>(ds: T[], id: number) => {
  tim(ds, id)
  ds.splice(ds.findIndex((x) => x.id === id), 1)
}
const canChu = (chuoi: string | undefined | null, ten: string) => chuoi?.trim() || saiDuLieu(`Vui lòng nhập ${ten}`)

/** Mỗi lời gọi: đọc kho, chạy, chỉ ghi lại khi không lỗi (giống một giao tác). */
async function chay<T>(viec: (db: Kho) => T): Promise<T> {
  await new Promise((r) => setTimeout(r, 120))
  const luu = localStorage.getItem(KHOA)
  const db: Kho = luu ? JSON.parse(luu) : taoKho()
  const kq = viec(db)
  localStorage.setItem(KHOA, JSON.stringify(db))
  return kq === undefined ? kq : structuredClone(kq)
}

/** Người đang đăng nhập; `vaiTro` rỗng là vai trò nào cũng được. `choChuaDuyet` cho /auth, /thong-bao, /chuyen-khoa. */
function toi(db: Kho, vaiTro: K.VaiTro[] = [], choChuaDuyet = false): NguoiGia {
  const id = Number(layToken()?.replace('mock.', ''))
  const n = db.nguoiDung.find((x) => x.id === id) ?? loi(401, 'CHUA_DANG_NHAP', 'Phiên đăng nhập đã hết, hãy đăng nhập lại')
  if (n.trangThai === 'BI_KHOA') loi(403, 'TAI_KHOAN_BI_KHOA', 'Tài khoản đã bị khóa')
  if (!choChuaDuyet && n.bacSi && n.bacSi.trangThaiDuyet !== 'DA_DUYET') loi(403, 'CHUA_DUYET', 'Hồ sơ bác sĩ chưa được duyệt')
  if (vaiTro.length && !vaiTro.includes(n.vaiTro)) khongQuyen()
  return n
}

const raNguoiDung = ({ id, hoTen, soDienThoai, email, vaiTro, bacSi }: NguoiGia): K.NguoiDung =>
  ({ id, hoTen, soDienThoai, email, vaiTro, bacSi })
const raTaiKhoan = (n: NguoiGia): K.TaiKhoan => ({
  ...raNguoiDung(n), trangThai: n.trangThai, ngayTao: n.ngayTao,
  bacSi: n.bacSi && { ...n.bacSi, coAnhChungChi: true },
})
const raHoSo = ({ benhNhanId: _, ...h }: Kho['hoSo'][number]): K.HoSo => h
const tenCK = (db: Kho, id: number) => db.chuyenKhoa.find((c) => c.id === id)?.ten ?? ''
const raDichVu = (db: Kho, d: Kho['dichVu'][number]): K.DichVu => ({ ...d, tenChuyenKhoa: tenCK(db, d.chuyenKhoaId) })
const raLichRanh = ({ bacSiId: _, ...l }: Kho['lichRanh'][number]): K.LichRanh => l

const bacSiNhanLich = (db: Kho) => db.nguoiDung.filter((n) => n.bacSi?.trangThaiDuyet === 'DA_DUYET' && n.trangThai === 'HOAT_DONG')
const danhGiaCua = (db: Kho, bacSiId: number) => db.lichHen.filter((l) => l.bacSiId === bacSiId && l.danhGia).map((l) => l.danhGia!)
const raBacSi = (db: Kho, n: NguoiGia): K.BacSi => ({
  id: n.id, hoTen: n.hoTen, chuyenKhoaId: n.bacSi!.chuyenKhoaId, tenChuyenKhoa: tenCK(db, n.bacSi!.chuyenKhoaId),
  soNamKinhNghiem: n.bacSi!.soNamKinhNghiem, diemDanhGia: n.bacSi!.diemDanhGia, soDanhGia: danhGiaCua(db, n.id).length,
})

const trungLich = (db: Kho, bacSiId: number, tu: number, den: number, boQuaLich?: number) =>
  db.lichHen.some((l) => l.id !== boQuaLich && l.bacSiId === bacSiId && conGiuCho(l)
    && Date.parse(l.thoiGianBatDau) < den && Date.parse(l.thoiGianKetThuc) > tu)

/** QT-01 và QT-02. */
function hopLeGio(db: Kho, bacSiId: number, batDau: number, loai: K.LoaiLich) {
  const ketThuc = batDau + thoiLuong(loai) * PHUT
  const ngay = ngayVN(0, batDau)
  const moc = (g: string) => Date.parse(thoiDiemVN(ngay, g))
  return batDau >= Date.now() + 2 * GIO && batDau <= Date.now() + 14 * 24 * GIO
    && batDau >= moc('07:00') && ketThuc <= moc('21:00')
    && db.lichRanh.some((r) => r.bacSiId === bacSiId && r.ngay === ngay && batDau >= moc(r.gioBatDau) && ketThuc <= moc(r.gioKetThuc))
}

/** Kiểm tra yêu cầu đặt lịch và tính giá (QT-01 đến QT-04). */
function baoGia(db: Kho, benhNhanId: number, y: K.YeuCauDatLich): K.BaoGia {
  if (!db.hoSo.some((h) => h.id === y.hoSoId && h.benhNhanId === benhNhanId)) khongQuyen()
  const bs = tim(bacSiNhanLich(db), y.bacSiId)
  const dv = tim(db.dichVu, y.dichVuId)
  if (!dv.dangApDung || dv.loai !== y.loai || dv.chuyenKhoaId !== bs.bacSi!.chuyenKhoaId) saiDuLieu('Dịch vụ không phù hợp với bác sĩ')
  if ((y.trieuChung?.length ?? 0) > 1000) saiDuLieu('Triệu chứng tối đa 1000 ký tự')
  let phiDiLai = 0
  if (y.loai === 'TAI_NHA') {
    const kv = db.khuVuc.find((k) => k.id === y.khuVucId && k.dangHoatDong) ?? loi(422, 'KHU_VUC_KHONG_PHUC_VU', 'Khu vực này chưa được phục vụ')
    canChu(y.diaChi, 'địa chỉ')
    phiDiLai = kv.phiDiLai
  }
  const tu = Date.parse(y.thoiGianBatDau)
  if (!hopLeGio(db, bs.id, tu, y.loai)) loi(422, 'KHUNG_GIO_KHONG_HOP_LE', 'Khung giờ không hợp lệ')
  if (trungLich(db, bs.id, tu, tu + thoiLuong(y.loai) * PHUT)) loi(409, 'KHUNG_GIO_TRUNG', 'Khung giờ vừa có người đặt')
  return { giaDichVu: dv.gia, phiDiLai, tongTien: dv.gia + phiDiLai }
}

function raLich(db: Kho, l: LichGia, nguoiXem: number): K.LichHen {
  const h = tim(db.hoSo, l.hoSoId)
  const bs = tim(db.nguoiDung, l.bacSiId)
  const dv = tim(db.dichVu, l.dichVuId)
  const homNay = ngayVN()
  const tuoi = Number(homNay.slice(0, 4)) - Number(h.ngaySinh.slice(0, 4)) - (homNay.slice(5) < h.ngaySinh.slice(5) ? 1 : 0)
  const trongCuoc = nguoiXem === l.nguoiDatId || nguoiXem === l.bacSiId
  return {
    id: l.id, loai: l.loai, trangThai: l.trangThai, thoiGianBatDau: l.thoiGianBatDau, thoiGianKetThuc: l.thoiGianKetThuc,
    bacSi: { id: bs.id, hoTen: bs.hoTen, tenChuyenKhoa: tenCK(db, bs.bacSi!.chuyenKhoaId) },
    dichVu: { id: dv.id, ten: dv.ten, chuyenKhoaId: dv.chuyenKhoaId },
    nguoiKham: { hoTen: h.hoTen, gioiTinh: h.gioiTinh, tuoi },
    tongTien: l.tongTien, hinhThucThanhToan: l.hinhThuc, lyDo: l.lyDo, ngayTao: l.ngayTao,
    quaHanXacNhan: l.trangThai === 'CHO_XAC_NHAN' && Date.now() - Date.parse(l.ngayTao) > 2 * GIO,
    soTinChuaDoc: trongCuoc ? db.tinNhan.filter((t) => t.lichHenId === l.id && !t.daDoc && t.nguoiGuiId !== nguoiXem).length : 0,
  }
}

function raChiTiet(db: Kho, l: LichGia, nguoiXem: number): K.ChiTietLich {
  const h = tim(db.hoSo, l.hoSoId)
  const bs = tim(db.nguoiDung, l.bacSiId)
  const kv = db.khuVuc.find((k) => k.id === l.khuVucId)
  return {
    ...raLich(db, l, nguoiXem),
    trieuChung: l.trieuChung, tienSuBenh: h.tienSuBenh, diUng: h.diUng,
    khuVuc: kv ? { id: kv.id, tenQuan: kv.tenQuan } : null, diaChi: l.diaChi,
    giaDichVu: l.giaDichVu, phiDiLai: l.phiDiLai, daThanhToan: l.thanhToanLuc !== null, hoanTien: l.hoanTien,
    lienHeBacSi: DANG_LIEN_HE.includes(l.trangThai)
      ? { soDienThoai: bs.soDienThoai, zalo: bs.bacSi!.zalo, email: bs.email, linkMeet: l.loai === 'TU_VAN' ? l.linkMeet : null }
      : null,
    ketQua: l.ketQua, danhGia: l.danhGia,
  }
}

/** Lịch mà người đang đăng nhập được xem (bệnh nhân đặt, bác sĩ của lịch, quản trị). */
function lichCuaToi(db: Kho, id: number, vaiTro: K.VaiTro[] = []) {
  const n = toi(db, vaiTro)
  const l = tim(db.lichHen, id)
  if (n.vaiTro !== 'QUAN_TRI' && n.id !== l.nguoiDatId && n.id !== l.bacSiId) khongQuyen()
  return { n, l }
}

function bao(db: Kho, nguoiDungId: number, noiDung: string, lienKet: string) {
  db.thongBao.push({ id: db.soTiep++, nguoiDungId, noiDung, lienKet, daDoc: false, thoiGian: bayGio() })
}
const baoQuanTri = (db: Kho, noiDung: string, lienKet: string) =>
  db.nguoiDung.filter((n) => n.vaiTro === 'QUAN_TRI').forEach((n) => bao(db, n.id, noiDung, lienKet))

/** Đổi trạng thái có điều kiện, giống UPDATE ... WHERE trang_thai IN (...). */
function doiTrangThai(l: LichGia, tu: K.TrangThaiLich[], den: K.TrangThaiLich) {
  if (!tu.includes(l.trangThai)) daDoi()
  l.trangThai = den
}

function thaoTac(id: number, vaiTro: K.VaiTro, viec: (db: Kho, l: LichGia) => void) {
  return chay((db) => {
    const { n, l } = lichCuaToi(db, id, [vaiTro])
    viec(db, l)
    return raChiTiet(db, l, n.id)
  })
}

/** QT-07: tỉ lệ hoàn theo thời gian còn lại; lịch bị bác sĩ từ chối thì luôn 100% (API.md). */
function mucHoan(l: LichGia): K.XemTruocHuy {
  const daThanhToan = l.thanhToanLuc !== null
  const con = Date.parse(l.thoiGianBatDau) - Date.now()
  const tiLe = !daThanhToan ? 0 : l.trangThai === 'TU_CHOI' ? 1 : con >= 4 * GIO ? 1 : con >= GIO ? 0.5 : 0
  return { tiLe, soTienHoan: l.tongTien * tiLe, daThanhToan }
}

function huy(db: Kho, l: LichGia, lyDo: string, tiLe: number) {
  const lyDoSach = canChu(lyDo, 'lý do')
  doiTrangThai(l, ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'TU_CHOI'], 'DA_HUY')
  l.lyDo = lyDoSach
  if (tiLe > 0) l.hoanTien = { soTien: l.tongTien * tiLe, tiLe, thoiDiem: bayGio() }
  bao(db, l.bacSiId, `Lịch #${l.id} đã bị hủy`, `/lich-hen/${l.id}`)
}

function kiemTraRanh(db: Kho, bacSiId: number, x: K.LichRanhMoi, boQua?: number) {
  if (!x.ngay || !x.gioBatDau || !x.gioKetThuc || x.gioKetThuc <= x.gioBatDau) saiDuLieu('Giờ kết thúc phải sau giờ bắt đầu')
  if (db.lichRanh.some((r) => r.bacSiId === bacSiId && r.id !== boQua && r.ngay === x.ngay && r.gioBatDau < x.gioKetThuc && r.gioKetThuc > x.gioBatDau))
    loi(409, 'DA_TON_TAI', 'Khung này chồng lên khung rảnh khác')
}
/** Khung rảnh của mình, chưa có lịch hẹn nào nằm trong đó. */
function ranhSuaDuoc(db: Kho, id: number) {
  const n = toi(db, ['BAC_SI'])
  const r = tim(db.lichRanh, id)
  if (r.bacSiId !== n.id) khongQuyen()
  if (trungLich(db, n.id, Date.parse(thoiDiemVN(r.ngay, r.gioBatDau)), Date.parse(thoiDiemVN(r.ngay, r.gioKetThuc))))
    loi(409, 'DANG_DUOC_SU_DUNG', 'Khung giờ đã có lịch hẹn')
  return r
}

const dangDung = () => loi(409, 'DANG_DUOC_SU_DUNG', 'Đang được sử dụng nên không xóa được')
function tenMoi<T extends { id: number }>(ds: T[], ten: string, layTen: (x: T) => string, boQua?: number) {
  const sach = canChu(ten, 'tên')
  if (ds.some((x) => x.id !== boQua && layTen(x).toLowerCase() === sach.toLowerCase())) loi(409, 'DA_TON_TAI', 'Tên đã tồn tại')
  return sach
}
/** Mỗi tài khoản đúng một hồ sơ BAN_THAN. */
function giuBanThan(db: Kho, benhNhanId: number, moi: K.QuanHe, cu?: K.QuanHe) {
  if (cu === 'BAN_THAN' && moi !== 'BAN_THAN') saiDuLieu('Không đổi được quan hệ của hồ sơ bản thân')
  if (cu !== 'BAN_THAN' && moi === 'BAN_THAN' && db.hoSo.some((h) => h.benhNhanId === benhNhanId && h.quanHe === 'BAN_THAN'))
    loi(409, 'DA_TON_TAI', 'Đã có hồ sơ bản thân')
}
/** Thêm mới (không có id) hoặc ghi đè một mục danh mục. */
function ghi<T extends { id: number }>(ds: T[], moi: T, id?: number) {
  if (id === undefined) ds.push(moi)
  else Object.assign(tim(ds, id), moi)
  return moi
}

function luuChuyenKhoa(x: K.ChuyenKhoaMoi, id?: number) {
  return chay((db) => {
    toi(db, ['QUAN_TRI'])
    const ten = tenMoi(db.chuyenKhoa, x.ten, (c) => c.ten, id)
    return ghi(db.chuyenKhoa, { id: id ?? db.soTiep++, ten, moTa: x.moTa }, id)
  })
}
function luuDichVu(x: K.DichVuMoi, id?: number) {
  return chay((db) => {
    toi(db, ['QUAN_TRI'])
    tim(db.chuyenKhoa, x.chuyenKhoaId)
    if (!(Number.isInteger(x.gia) && x.gia > 0)) saiDuLieu('Giá phải là số nguyên dương')
    const moi = { ...x, id: id ?? db.soTiep++, ten: canChu(x.ten, 'tên'), thoiLuongPhut: thoiLuong(x.loai) }
    return raDichVu(db, ghi(db.dichVu, moi, id))
  })
}
function luuKhuVuc(x: K.KhuVucMoi, id?: number) {
  return chay((db) => {
    toi(db, ['QUAN_TRI'])
    if (!(Number.isInteger(x.phiDiLai) && x.phiDiLai >= 0)) saiDuLieu('Phí đi lại phải là số nguyên không âm')
    const tenQuan = tenMoi(db.khuVuc, x.tenQuan, (k) => k.tenQuan, id)
    return ghi(db.khuVuc, { ...x, id: id ?? db.soTiep++, tenQuan }, id)
  })
}

function quanTriTaiKhoan(id: number, viec: (db: Kho, n: NguoiGia, qt: NguoiGia) => void) {
  return chay((db) => {
    const qt = toi(db, ['QUAN_TRI'])
    const n = tim(db.nguoiDung, id)
    viec(db, n, qt)
    return raTaiKhoan(n)
  })
}
function duyet(id: number, trangThai: K.TrangThaiDuyet, lyDo: string | null) {
  return quanTriTaiKhoan(id, (db, n) => {
    if (!n.bacSi) saiDuLieu('Tài khoản không phải bác sĩ')
    if (n.bacSi!.trangThaiDuyet !== 'CHO_DUYET') loi(409, 'TRANG_THAI_DA_DOI', 'Hồ sơ này đã được xử lý')
    Object.assign(n.bacSi!, { trangThaiDuyet: trangThai, lyDoTuChoi: lyDo })
    bao(db, n.id, trangThai === 'DA_DUYET' ? 'Hồ sơ của bạn đã được duyệt' : 'Hồ sơ của bạn bị từ chối', '/')
  })
}

// ---------- Kênh thời gian thực giả (chỉ trong một tab) ----------
export interface Kenh {
  gui(suKien: string, duLieu: { maLich: number; noiDung?: string }): Promise<{ tinNhan?: K.TinNhan }>
  nghe(suKien: string, ham: (duLieu: unknown) => void): () => void
  ngat(): void
}
const nguoiNghe = new EventTarget()

export const kenhGia: Kenh = {
  async gui(suKien, { maLich, noiDung }) {
    if (suKien !== 'gui-tin' && suKien !== 'da-xem') return {}
    const kq = await chay((db) => {
      const { n, l } = lichCuaToi(db, maLich, ['BENH_NHAN', 'BAC_SI'])
      if (suKien === 'da-xem') {
        for (const t of db.tinNhan) if (t.lichHenId === maLich && t.nguoiGuiId !== n.id) t.daDoc = true
        return {}
      }
      if (!DANG_LIEN_HE.includes(l.trangThai)) loi(403, 'CHAT_CHUA_MO', 'Chat chưa mở cho lịch này')
      const chu = canChu(noiDung, 'nội dung')
      if (chu.length > 1000) saiDuLieu('Tin nhắn tối đa 1000 ký tự')
      const tinNhan: K.TinNhan = { id: db.soTiep++, lichHenId: maLich, nguoiGuiId: n.id, noiDung: chu, thoiGianGui: bayGio(), daDoc: false }
      db.tinNhan.push(tinNhan)
      bao(db, n.id === l.nguoiDatId ? l.bacSiId : l.nguoiDatId, `Tin nhắn mới ở lịch #${maLich}`, `/lich-hen/${maLich}/chat`)
      return { tinNhan }
    })
    if (kq.tinNhan) nguoiNghe.dispatchEvent(new CustomEvent('tin-moi', { detail: kq.tinNhan }))
    return kq
  },
  nghe(suKien, ham) {
    const h = (e: Event) => ham((e as CustomEvent).detail)
    nguoiNghe.addEventListener(suKien, h)
    return () => nguoiNghe.removeEventListener(suKien, h)
  },
  ngat() {},
}

// ---------- API ----------
export const mock: Api = {
  dangKy: (form) => chay((db) => {
    const lay = (k: string) => String(form.get(k) ?? '').trim()
    const vaiTro = lay('vai_tro') as K.VaiTro
    if (vaiTro !== 'BENH_NHAN' && vaiTro !== 'BAC_SI') saiDuLieu('Vai trò không hợp lệ')
    const hoTen = canChu(lay('ho_ten'), 'họ tên')
    const soDienThoai = lay('so_dien_thoai')
    const email = canChu(lay('email'), 'email')
    const matKhau = String(form.get('mat_khau') ?? '')
    if (!/^0\d{9}$/.test(soDienThoai)) saiDuLieu('Số điện thoại không hợp lệ')
    if (matKhau.length < 6) saiDuLieu('Mật khẩu từ 6 ký tự')
    if (db.nguoiDung.some((n) => n.soDienThoai === soDienThoai || n.email === email)) loi(409, 'DA_TON_TAI', 'Số điện thoại hoặc email đã được dùng')
    const n: NguoiGia = { id: db.soTiep++, hoTen, soDienThoai, email, vaiTro, matKhau, trangThai: 'HOAT_DONG', ngayTao: bayGio(), bacSi: null }
    if (vaiTro === 'BENH_NHAN') {
      db.hoSo.push({
        id: db.soTiep++, benhNhanId: n.id, hoTen, quanHe: 'BAN_THAN', tienSuBenh: null, diUng: null,
        ngaySinh: canChu(lay('ngay_sinh'), 'ngày sinh'), gioiTinh: canChu(lay('gioi_tinh'), 'giới tính') as K.GioiTinh,
      })
    } else {
      const ck = tim(db.chuyenKhoa, Number(lay('chuyen_khoa_id')))
      const soChungChi = canChu(lay('so_chung_chi'), 'số chứng chỉ')
      if (db.nguoiDung.some((x) => x.bacSi?.soChungChi === soChungChi)) loi(409, 'DA_TON_TAI', 'Số chứng chỉ đã được dùng')
      const anh = form.get('anh_chung_chi')
      if (!(anh instanceof Blob) || !['image/jpeg', 'image/png'].includes(anh.type) || anh.size > 5 * 1024 * 1024)
        saiDuLieu('Ảnh chứng chỉ phải là JPG/PNG, tối đa 5 MB')
      n.bacSi = {
        chuyenKhoaId: ck.id, tenChuyenKhoa: ck.ten, soNamKinhNghiem: Number(lay('so_nam_kinh_nghiem')) || 0, soChungChi,
        gioiThieu: lay('gioi_thieu') || null, zalo: null, linkMeet: null, diemDanhGia: 0, trangThaiDuyet: 'CHO_DUYET', lyDoTuChoi: null,
      }
      baoQuanTri(db, 'Có bác sĩ mới chờ duyệt', '/quan-tri/tai-khoan')
    }
    db.nguoiDung.push(n)
    return { token: `mock.${n.id}`, nguoiDung: raNguoiDung(n) }
  }),
  dangNhap: (soDienThoai, matKhau) => chay((db) => {
    const n = db.nguoiDung.find((x) => x.soDienThoai === soDienThoai && x.matKhau === matKhau)
      ?? loi(401, 'SAI_DANG_NHAP', 'Sai số điện thoại hoặc mật khẩu')
    if (n.trangThai === 'BI_KHOA') loi(403, 'TAI_KHOAN_BI_KHOA', 'Tài khoản đã bị khóa')
    return { token: `mock.${n.id}`, nguoiDung: raNguoiDung(n) }
  }),
  layToi: () => chay((db) => raNguoiDung(toi(db, [], true))),
  doiMatKhau: (cu, moi) => chay((db) => {
    const n = toi(db, [], true)
    if (n.matKhau !== cu) saiDuLieu('Mật khẩu cũ không đúng')
    if (moi.length < 6) saiDuLieu('Mật khẩu từ 6 ký tự')
    n.matKhau = moi
  }),
  layHoSo: () => chay((db) => {
    const n = toi(db, ['BENH_NHAN'])
    return db.hoSo.filter((h) => h.benhNhanId === n.id).map(raHoSo)
  }),
  taoHoSo: (x) => chay((db) => {
    const n = toi(db, ['BENH_NHAN'])
    giuBanThan(db, n.id, x.quanHe)
    const h = { ...x, hoTen: canChu(x.hoTen, 'họ tên'), ngaySinh: canChu(x.ngaySinh, 'ngày sinh'), id: db.soTiep++, benhNhanId: n.id }
    db.hoSo.push(h)
    return raHoSo(h)
  }),
  suaHoSo: (id, x) => chay((db) => {
    const n = toi(db, ['BENH_NHAN'])
    const h = tim(db.hoSo, id)
    if (h.benhNhanId !== n.id) khongQuyen()
    giuBanThan(db, n.id, x.quanHe, h.quanHe)
    Object.assign(h, x, { id, benhNhanId: n.id, hoTen: canChu(x.hoTen, 'họ tên') })
    return raHoSo(h)
  }),
  xoaHoSo: (id) => chay((db) => {
    const n = toi(db, ['BENH_NHAN'])
    const h = tim(db.hoSo, id)
    if (h.benhNhanId !== n.id) khongQuyen()
    if (h.quanHe === 'BAN_THAN' || db.lichHen.some((l) => l.hoSoId === id)) loi(409, 'DANG_DUOC_SU_DUNG', 'Không xóa được hồ sơ này')
    boId(db.hoSo, id)
  }),

  layChuyenKhoa: () => chay((db) => db.chuyenKhoa),
  layDichVu: (loai) => chay((db) => {
    toi(db)
    return db.dichVu.filter((d) => d.dangApDung && (!loai || d.loai === loai)).map((d) => raDichVu(db, d))
  }),
  layKhuVuc: () => chay((db) => {
    toi(db)
    return db.khuVuc.filter((k) => k.dangHoatDong)
  }),
  layBacSi: (loc = {}) => chay((db) => {
    toi(db)
    const lich = loc.choLichId ? tim(db.lichHen, loc.choLichId) : null
    const ck = lich ? tim(db.dichVu, lich.dichVuId).chuyenKhoaId : loc.chuyenKhoaId
    return bacSiNhanLich(db)
      .filter((n) => !ck || n.bacSi!.chuyenKhoaId === ck)
      .filter((n) => !lich || (n.id !== lich.bacSiId
        && !trungLich(db, n.id, Date.parse(lich.thoiGianBatDau), Date.parse(lich.thoiGianKetThuc))))
      .map((n) => raBacSi(db, n))
  }),
  layChiTietBacSi: (id) => chay((db) => {
    toi(db)
    const n = tim(bacSiNhanLich(db), id)
    return { ...raBacSi(db, n), gioiThieu: n.bacSi!.gioiThieu, danhGia: danhGiaCua(db, id) }
  }),
  layKhungTrong: (bacSiId, ngay, loai) => chay((db) => {
    toi(db)
    const dai = thoiLuong(loai) * PHUT
    const kq: K.KhungTrong[] = []
    const ranh = db.lichRanh.filter((x) => x.bacSiId === bacSiId && x.ngay === ngay).sort((a, b) => a.gioBatDau.localeCompare(b.gioBatDau))
    for (const r of ranh) {
      const het = Date.parse(thoiDiemVN(ngay, r.gioKetThuc))
      for (let t = Date.parse(thoiDiemVN(ngay, r.gioBatDau)); t + dai <= het; t += dai)
        if (hopLeGio(db, bacSiId, t, loai))
          kq.push({ batDau: new Date(t).toISOString(), ketThuc: new Date(t + dai).toISOString(), daDat: !!trungLich(db, bacSiId, t, t + dai) })
    }
    return kq
  }),

  xemTruocLich: (y) => chay((db) => baoGia(db, toi(db, ['BENH_NHAN']).id, y)),
  datLich: (y) => chay((db) => {
    const n = toi(db, ['BENH_NHAN'])
    const hinhThuc = y.hinhThucThanhToan
    if (!hinhThuc || (y.loai === 'TU_VAN' && hinhThuc !== 'TRUC_TUYEN')) loi(422, 'THANH_TOAN_KHONG_HOP_LE', 'Hình thức thanh toán không hợp lệ')
    const gia = baoGia(db, n.id, y)
    const tai = y.loai === 'TAI_NHA'
    const l: LichGia = {
      id: db.soTiep++, loai: y.loai, trangThai: 'CHO_XAC_NHAN', hoSoId: y.hoSoId, nguoiDatId: n.id, bacSiId: y.bacSiId, dichVuId: y.dichVuId,
      thoiGianBatDau: y.thoiGianBatDau, thoiGianKetThuc: new Date(Date.parse(y.thoiGianBatDau) + thoiLuong(y.loai) * PHUT).toISOString(),
      ngayTao: bayGio(), trieuChung: y.trieuChung?.trim() || null,
      khuVucId: tai ? y.khuVucId! : null, diaChi: tai ? y.diaChi!.trim() : null,
      ...gia, hinhThuc: hinhThuc!, linkMeet: null, lyDo: null, thanhToanLuc: hinhThuc === 'TRUC_TUYEN' ? bayGio() : null,
      hoanTien: null, ketQua: null, danhGia: null,
    }
    db.lichHen.push(l)
    bao(db, l.bacSiId, `Có lịch hẹn mới #${l.id}`, `/lich-hen/${l.id}`)
    return raChiTiet(db, l, n.id)
  }),
  layLichHen: (loc = {}) => chay((db) => {
    const n = toi(db)
    const qt = n.vaiTro === 'QUAN_TRI'
    const ngayHen = (l: LichGia) => ngayVN(0, Date.parse(l.thoiGianBatDau))
    return db.lichHen
      .filter((l) => qt || (n.vaiTro === 'BAC_SI' ? l.bacSiId : l.nguoiDatId) === n.id)
      .filter((l) => !loc.trangThai || l.trangThai === loc.trangThai)
      .filter((l) => !qt || ((!loc.bacSiId || l.bacSiId === loc.bacSiId)
        && (!loc.tuNgay || ngayHen(l) >= loc.tuNgay) && (!loc.denNgay || ngayHen(l) <= loc.denNgay)))
      .sort((a, b) => b.thoiGianBatDau.localeCompare(a.thoiGianBatDau))
      .map((l) => raLich(db, l, n.id))
  }),
  layChiTietLich: (id) => chay((db) => {
    const { n, l } = lichCuaToi(db, id)
    return raChiTiet(db, l, n.id)
  }),
  xacNhanLich: (id, linkMeet) => thaoTac(id, 'BAC_SI', (db, l) => {
    if (linkMeet && !linkMeet.startsWith('https://')) saiDuLieu('Link Meet phải bắt đầu bằng https://')
    doiTrangThai(l, ['CHO_XAC_NHAN'], 'DA_XAC_NHAN')
    l.linkMeet = l.loai === 'TU_VAN' ? linkMeet || tim(db.nguoiDung, l.bacSiId).bacSi!.linkMeet : null
    bao(db, l.nguoiDatId, `Bác sĩ đã xác nhận lịch #${id}`, `/lich-hen/${id}`)
  }),
  tuChoiLich: (id, lyDo) => thaoTac(id, 'BAC_SI', (db, l) => {
    const sach = canChu(lyDo, 'lý do')
    doiTrangThai(l, ['CHO_XAC_NHAN'], 'TU_CHOI')
    l.lyDo = sach
    bao(db, l.nguoiDatId, `Bác sĩ từ chối lịch #${id}`, `/lich-hen/${id}`)
    baoQuanTri(db, `Bác sĩ từ chối lịch #${id}`, `/lich-hen/${id}`)
  }),
  dangDen: (id) => thaoTac(id, 'BAC_SI', (db, l) => {
    if (l.loai !== 'TAI_NHA') daDoi()
    if (!denNgayHen(l.thoiGianBatDau)) loi(422, 'CHUA_DEN_GIO', 'Chưa đến ngày hẹn')
    doiTrangThai(l, ['DA_XAC_NHAN'], 'DANG_DEN')
    bao(db, l.nguoiDatId, `Bác sĩ đang đến (lịch #${id})`, `/lich-hen/${id}`)
  }),
  dangKham: (id) => thaoTac(id, 'BAC_SI', (_db, l) => {
    if (l.loai !== 'TAI_NHA') daDoi()
    if (!denNgayHen(l.thoiGianBatDau)) loi(422, 'CHUA_DEN_GIO', 'Chưa đến ngày hẹn')
    doiTrangThai(l, ['DANG_DEN'], 'DANG_KHAM')
  }),
  ghiKetQua: (id, x) => thaoTac(id, 'BAC_SI', (db, l) => {
    const chanDoan = canChu(x.chanDoan, 'chẩn đoán')
    const tuVan = l.loai === 'TU_VAN'
    if (tuVan && x.donThuoc?.length) loi(422, 'KHONG_DUOC_KE_DON', 'Tư vấn trực tuyến không được kê đơn')
    doiTrangThai(l, [tuVan ? 'DA_XAC_NHAN' : 'DANG_KHAM'], 'HOAN_THANH')
    if (tuVan && Date.now() < Date.parse(l.thoiGianBatDau)) loi(422, 'CHUA_DEN_GIO', 'Chưa đến giờ hẹn')
    if (l.hinhThuc === 'TIEN_MAT') {
      if (x.daThuTienMat !== true) loi(422, 'CHUA_THU_TIEN', 'Hãy xác nhận đã thu tiền mặt')
      l.thanhToanLuc = bayGio()
    }
    l.ketQua = {
      chanDoan, chiSo: x.chiSo ?? { huyetAp: null, mach: null, nhietDo: null },
      loiDan: x.loiDan ?? null, donThuoc: x.donThuoc ?? [], ngayGhi: bayGio(),
    }
    bao(db, l.nguoiDatId, `Đã có kết quả lịch #${id}`, `/lich-hen/${id}`)
  }),
  xemTruocHuy: (id) => chay((db) => {
    const { l } = lichCuaToi(db, id, ['BENH_NHAN'])
    if (!['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'TU_CHOI'].includes(l.trangThai)) daDoi()
    return mucHoan(l)
  }),
  huyLich: (id, lyDo) => thaoTac(id, 'BENH_NHAN', (db, l) => huy(db, l, lyDo, mucHoan(l).tiLe)),
  danhGiaLich: (id, soSao, nhanXet) => thaoTac(id, 'BENH_NHAN', (db, l) => {
    if (l.trangThai !== 'HOAN_THANH') daDoi()
    if (l.danhGia) loi(409, 'DA_DANH_GIA', 'Lịch này đã được đánh giá')
    if (!(Number.isInteger(soSao) && soSao >= 1 && soSao <= 5)) saiDuLieu('Chọn từ 1 đến 5 sao')
    l.danhGia = { soSao, nhanXet: nhanXet.trim() || null, ngay: bayGio() }
    const ds = danhGiaCua(db, l.bacSiId)
    tim(db.nguoiDung, l.bacSiId).bacSi!.diemDanhGia = Math.round((ds.reduce((s, d) => s + d.soSao, 0) / ds.length) * 10) / 10
  }),
  layTinNhan: (id, truoc) => chay((db) => {
    const { l } = lichCuaToi(db, id, ['BENH_NHAN', 'BAC_SI'])
    if (![...DANG_LIEN_HE, 'HOAN_THANH'].includes(l.trangThai)) loi(403, 'CHAT_CHUA_MO', 'Chat chưa mở cho lịch này')
    return db.tinNhan.filter((t) => t.lichHenId === id && (!truoc || t.id < truoc)).sort((a, b) => a.id - b.id).slice(-50)
  }),

  layLichRanh: () => chay((db) => {
    const n = toi(db, ['BAC_SI'])
    return db.lichRanh.filter((r) => r.bacSiId === n.id && r.ngay >= ngayVN())
      .sort((a, b) => (a.ngay + a.gioBatDau).localeCompare(b.ngay + b.gioBatDau)).map(raLichRanh)
  }),
  taoLichRanh: (x) => chay((db) => {
    const n = toi(db, ['BAC_SI'])
    kiemTraRanh(db, n.id, x)
    const r = { ...x, id: db.soTiep++, bacSiId: n.id }
    db.lichRanh.push(r)
    return raLichRanh(r)
  }),
  suaLichRanh: (id, x) => chay((db) => {
    const r = ranhSuaDuoc(db, id)
    kiemTraRanh(db, r.bacSiId, x, id)
    Object.assign(r, x, { id, bacSiId: r.bacSiId })
    return raLichRanh(r)
  }),
  xoaLichRanh: (id) => chay((db) => {
    ranhSuaDuoc(db, id)
    boId(db.lichRanh, id)
  }),
  suaThongTinBacSi: (x) => chay((db) => {
    const n = toi(db, ['BAC_SI'])
    if (x.linkMeet && !x.linkMeet.startsWith('https://')) saiDuLieu('Link Meet phải bắt đầu bằng https://')
    Object.assign(n.bacSi!, { gioiThieu: x.gioiThieu, zalo: x.zalo, linkMeet: x.linkMeet })
    return raNguoiDung(n)
  }),

  layTaiKhoan: (loc = {}) => chay((db) => {
    toi(db, ['QUAN_TRI'])
    return db.nguoiDung.filter((n) => (!loc.vaiTro || n.vaiTro === loc.vaiTro) && (!loc.trangThai || n.trangThai === loc.trangThai)).map(raTaiKhoan)
  }),
  layAnhChungChi: (id) => chay((db) => {
    toi(db, ['QUAN_TRI'])
    return tim(db.nguoiDung, id).bacSi?.soChungChi ?? loi(404, 'KHONG_TIM_THAY', 'Không có ảnh chứng chỉ')
  }).then((so) => new Blob(
    [`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#eef5f3"/><text x="300" y="200" font-size="28" text-anchor="middle">Chứng chỉ mẫu ${so.replace(/[<&>]/g, '')}</text></svg>`],
    { type: 'image/svg+xml' },
  )),
  duyetBacSi: (id) => duyet(id, 'DA_DUYET', null),
  tuChoiBacSi: async (id, lyDo) => duyet(id, 'TU_CHOI', canChu(lyDo, 'lý do')),
  khoaTaiKhoan: (id) => quanTriTaiKhoan(id, (db, n, qt) => {
    if (n.id === qt.id) khongQuyen()
    n.trangThai = 'BI_KHOA'
    // Khóa bác sĩ: lịch chưa diễn ra chuyển TU_CHOI (đề bài mục 7).
    for (const l of db.lichHen) {
      if (l.bacSiId !== id || !['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(l.trangThai) || Date.parse(l.thoiGianBatDau) < Date.now()) continue
      Object.assign(l, { trangThai: 'TU_CHOI', lyDo: 'Tài khoản bác sĩ bị khóa' })
      bao(db, l.nguoiDatId, `Lịch #${l.id} bị từ chối`, `/lich-hen/${l.id}`)
    }
  }),
  moKhoaTaiKhoan: (id) => quanTriTaiKhoan(id, (_db, n) => { n.trangThai = 'HOAT_DONG' }),

  qtLayChuyenKhoa: () => chay((db) => { toi(db, ['QUAN_TRI']); return db.chuyenKhoa }),
  qtTaoChuyenKhoa: (x) => luuChuyenKhoa(x),
  qtSuaChuyenKhoa: (id, x) => luuChuyenKhoa(x, id),
  qtXoaChuyenKhoa: (id) => chay((db) => {
    toi(db, ['QUAN_TRI'])
    if (db.dichVu.some((d) => d.chuyenKhoaId === id) || db.nguoiDung.some((n) => n.bacSi?.chuyenKhoaId === id)) dangDung()
    boId(db.chuyenKhoa, id)
  }),
  qtLayDichVu: () => chay((db) => { toi(db, ['QUAN_TRI']); return db.dichVu.map((d) => raDichVu(db, d)) }),
  qtTaoDichVu: (x) => luuDichVu(x),
  qtSuaDichVu: (id, x) => luuDichVu(x, id),
  qtXoaDichVu: (id) => chay((db) => {
    toi(db, ['QUAN_TRI'])
    if (db.lichHen.some((l) => l.dichVuId === id)) dangDung()
    boId(db.dichVu, id)
  }),
  qtLayKhuVuc: () => chay((db) => { toi(db, ['QUAN_TRI']); return db.khuVuc }),
  qtTaoKhuVuc: (x) => luuKhuVuc(x),
  qtSuaKhuVuc: (id, x) => luuKhuVuc(x, id),
  qtXoaKhuVuc: (id) => chay((db) => {
    toi(db, ['QUAN_TRI'])
    if (db.lichHen.some((l) => l.khuVucId === id)) dangDung()
    boId(db.khuVuc, id)
  }),
  doiBacSi: (id, bacSiId) => thaoTac(id, 'QUAN_TRI', (db, l) => {
    const bs = tim(bacSiNhanLich(db), bacSiId)
    if (bs.bacSi!.chuyenKhoaId !== tim(db.dichVu, l.dichVuId).chuyenKhoaId) saiDuLieu('Bác sĩ khác chuyên khoa')
    doiTrangThai(l, ['TU_CHOI'], 'CHO_XAC_NHAN')
    if (trungLich(db, bacSiId, Date.parse(l.thoiGianBatDau), Date.parse(l.thoiGianKetThuc), id))
      loi(409, 'KHUNG_GIO_TRUNG', 'Bác sĩ này đã có lịch trùng giờ')
    Object.assign(l, { bacSiId, lyDo: null })
    bao(db, bacSiId, `Có lịch hẹn mới #${id}`, `/lich-hen/${id}`)
    bao(db, l.nguoiDatId, `Lịch #${id} đã được đổi bác sĩ`, `/lich-hen/${id}`)
  }),
  qtHuyLich: (id, lyDo) => thaoTac(id, 'QUAN_TRI', (db, l) => {
    huy(db, l, lyDo, l.thanhToanLuc ? 1 : 0)
    bao(db, l.nguoiDatId, `Lịch #${id} đã bị hủy`, `/lich-hen/${id}`)
  }),
  layThongKe: (nam) => chay((db) => {
    toi(db, ['QUAN_TRI'])
    const dem: K.ThongKe['soLichTheoTrangThai'] = { CHO_XAC_NHAN: 0, DA_XAC_NHAN: 0, TU_CHOI: 0, DANG_DEN: 0, DANG_KHAM: 0, HOAN_THANH: 0, DA_HUY: 0 }
    const thang = Array.from({ length: 12 }, (_, i) => ({ thang: i + 1, doanhThu: 0 }))
    const cong = (iso: string, so: number) => {
      const d = ngayVN(0, Date.parse(iso))
      if (Number(d.slice(0, 4)) === nam) thang[Number(d.slice(5, 7)) - 1].doanhThu += so
    }
    for (const l of db.lichHen) {
      if (Number(ngayVN(0, Date.parse(l.thoiGianBatDau)).slice(0, 4)) === nam) dem[l.trangThai]++
      if (l.thanhToanLuc) cong(l.thanhToanLuc, l.tongTien)
      if (l.hoanTien) cong(l.hoanTien.thoiDiem, -l.hoanTien.soTien)
    }
    const topBacSi = bacSiNhanLich(db).map((n) => raBacSi(db, n)).sort((a, b) => b.diemDanhGia - a.diemDanhGia).slice(0, 5)
      .map(({ id, hoTen, tenChuyenKhoa, diemDanhGia }) => ({ id, hoTen, tenChuyenKhoa, diemDanhGia }))
    return { nam, soLichTheoTrangThai: dem, doanhThuTheoThang: thang, topBacSi }
  }),

  layThongBao: () => chay((db) => {
    const n = toi(db, [], true)
    return db.thongBao.filter((t) => t.nguoiDungId === n.id).sort((a, b) => b.thoiGian.localeCompare(a.thoiGian))
      .slice(0, 50).map(({ nguoiDungId: _, ...t }) => t)
  }),
  docThongBao: (id) => chay((db) => {
    const n = toi(db, [], true)
    const t = tim(db.thongBao, id)
    if (t.nguoiDungId !== n.id) khongQuyen()
    t.daDoc = true
  }),
  docTatCaThongBao: () => chay((db) => {
    const n = toi(db, [], true)
    db.thongBao.forEach((t) => { if (t.nguoiDungId === n.id) t.daDoc = true })
  }),
}
