// Test API và Socket.IO trên dữ liệu mẫu, đi theo checklist nghiệm thu.
import { AddressInfo } from 'net';
import { io as noi, Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pool } from '../src/common/db';
import { taoMayChu } from '../src/index';
import { gioVN, ngayVN } from '../src/policies/KhungGioPolicy';

const { http, io } = taoMayChu();
let goc = '';
const token: Record<string, string> = {};
const [QT, AN, HA, KHOI, MOI, MAI, BAO] = ['0900000001', '0900000002', '0900000003', '0900000004', '0900000006', '0900000011', '0900000012'];

async function goi(sdt: string | null, method: string, duong: string, body?: unknown) {
  const res = await fetch(`${goc}/api${duong}`, {
    method,
    headers: { ...(sdt && { Authorization: `Bearer ${token[sdt]}` }), ...(body !== undefined && !(body instanceof FormData) && { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  const chu = await res.text();
  return { status: res.status, body: chu && res.headers.get('content-type')?.includes('json') ? JSON.parse(chu) : chu };
}
async function dangNhap(sdt: string, matKhau = '123456') {
  const kq = await goi(null, 'POST', '/auth/dang-nhap', { soDienThoai: sdt, matKhau });
  if (kq.status === 200) token[sdt] = kq.body.token;
  return kq;
}
const ngaySau = (n: number) => ngayVN(new Date(Date.now() + n * 86_400_000));
const tuVan = (gio: string, them = {}) => ({
  loai: 'TU_VAN', bacSiId: 2, dichVuId: 1, hoSoId: 1, thoiGianBatDau: gioVN(ngaySau(4), gio).toISOString(), hinhThucThanhToan: 'TRUC_TUYEN', ...them,
});
const taiNha = (gio: string, them = {}) => ({
  ...tuVan(gio), loai: 'TAI_NHA', dichVuId: 2, khuVucId: 1, diaChi: 'Số 1 ngõ 2', hinhThucThanhToan: 'TIEN_MAT', ...them,
});

beforeAll(async () => {
  await new Promise<void>((r) => http.listen(0, r));
  goc = `http://localhost:${(http.address() as AddressInfo).port}`;
  await Promise.all([QT, AN, HA, KHOI, MOI, MAI, BAO].map((s) => dangNhap(s)));
});
afterAll(async () => {
  await io.close();
  await pool.end();
});

describe('Tài khoản và phân quyền', () => {
  it('đăng nhập sai, thiếu token, sai vai trò', async () => {
    expect((await dangNhap(MAI, 'sai-mat-khau')).body.maLoi).toBe('SAI_DANG_NHAP');
    expect((await dangNhap('0911111111')).body.maLoi).toBe('SAI_DANG_NHAP');
    expect((await goi(null, 'GET', '/lich-hen')).status).toBe(401);
    expect((await goi(MAI, 'GET', '/quan-tri/tai-khoan')).status).toBe(403);
    expect((await goi(MAI, 'POST', '/lich-hen/4/xac-nhan', {})).status).toBe(403);
    expect((await goi(MOI, 'GET', '/lich-hen')).body.maLoi).toBe('CHUA_DUYET');
    expect((await goi(MOI, 'GET', '/auth/toi')).body.bacSi.trangThaiDuyet).toBe('CHO_DUYET');
  });
  it('bệnh nhân đăng ký có sẵn hồ sơ bản thân, không tự nhận quản trị được', async () => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ vai_tro: 'BENH_NHAN', ho_ten: 'Người Thử', so_dien_thoai: '0900000021', email: 'thu@example.com', mat_khau: '123456', ngay_sinh: '2000-01-01', gioi_tinh: 'NAM' })) f.set(k, v);
    const kq = await goi(null, 'POST', '/auth/dang-ky', f);
    expect(kq.status).toBe(201);
    token['0900000021'] = kq.body.token;
    expect((await goi('0900000021', 'GET', '/ho-so')).body).toMatchObject([{ quanHe: 'BAN_THAN', ngaySinh: '2000-01-01' }]);
    expect((await goi(null, 'POST', '/auth/dang-ky', f)).body).toMatchObject({ maLoi: 'DA_TON_TAI', thongBao: 'Số điện thoại đã được sử dụng' });
    f.set('vai_tro', 'QUAN_TRI');
    expect((await goi(null, 'POST', '/auth/dang-ky', f)).status).toBe(400);
  });
  it('bác sĩ đăng ký → quản trị xem ảnh, duyệt → thêm lịch rảnh', async () => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ vai_tro: 'BAC_SI', ho_ten: 'BS. Thử', so_dien_thoai: '0900000022', email: 'bsthu@example.com', mat_khau: '123456', chuyen_khoa_id: '1', so_nam_kinh_nghiem: '2', so_chung_chi: 'THU-1' })) f.set(k, v);
    f.set('anh_chung_chi', new Blob(['<script>']), 'a.png');
    expect((await goi(null, 'POST', '/auth/dang-ky', f)).status).toBe(400);
    f.set('anh_chung_chi', new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2])]), 'a.png');
    const { status, body } = await goi(null, 'POST', '/auth/dang-ky', f);
    expect(status).toBe(201);
    const [sdt, id] = ['0900000022', body.nguoiDung.id];
    token[sdt] = body.token;
    const khung = { ngay: ngaySau(1), gioBatDau: '08:00', gioKetThuc: '12:00' };
    expect((await goi(sdt, 'POST', '/lich-ranh', khung)).status).toBe(403);
    expect((await goi(QT, 'GET', `/quan-tri/bac-si/${id}/anh-chung-chi`)).status).toBe(200);
    expect((await goi(MAI, 'GET', `/quan-tri/bac-si/${id}/anh-chung-chi`)).status).toBe(403);
    expect((await goi(MAI, 'GET', '/bac-si')).body.some((b: any) => b.id === id)).toBe(false);
    expect((await goi(QT, 'POST', `/quan-tri/bac-si/${id}/duyet`)).body.bacSi.trangThaiDuyet).toBe('DA_DUYET');
    expect((await goi(sdt, 'POST', '/lich-ranh', khung)).status).toBe(201);
    expect((await goi(sdt, 'POST', '/lich-ranh', khung)).status).toBe(409);
  });
});

describe('Đặt lịch', () => {
  it('đặt cùng lúc một khung giờ: chỉ một người được, người kia 409', async () => {
    const kq = await Promise.all([
      goi(MAI, 'POST', '/lich-hen', tuVan('08:00')),
      goi(BAO, 'POST', '/lich-hen', tuVan('08:00', { hoSoId: 3 })),
    ]);
    expect(kq.map((k) => k.status).sort()).toEqual([201, 409]);
    expect(kq.find((k) => k.status === 409)!.body.maLoi).toBe('KHUNG_GIO_TRUNG');
    const khung = (await goi(MAI, 'GET', `/bac-si/2/khung-trong?ngay=${ngaySau(4)}&loai=TU_VAN`)).body;
    expect(khung.slice(0, 2)).toMatchObject([
      { batDau: gioVN(ngaySau(4), '08:00').toISOString(), daDat: true },
      { batDau: gioVN(ngaySau(4), '08:30').toISOString(), daDat: false },
    ]);
  });
  it('nhiều người tranh cùng khung giờ liên tục: luôn 1 được, còn lại 409, không deadlock', async () => {
    for (const gio of ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30']) {
      const d = { ...tuVan(gio, { bacSiId: 5, dichVuId: 7 }), thoiGianBatDau: gioVN(ngaySau(6), gio).toISOString() };
      const kq = await Promise.all([1, 2, 3, 4].map(() => goi(MAI, 'POST', '/lich-hen', d)));
      expect(kq.map((k) => k.status).sort()).toEqual([201, 409, 409, 409]);
    }
  });
  it('từ chối giờ, thanh toán, hồ sơ, dịch vụ không hợp lệ', async () => {
    const ma = async (d: object) => (await goi(MAI, 'POST', '/lich-hen', d)).body.maLoi;
    expect(await ma(tuVan('12:30'))).toBe('KHUNG_GIO_KHONG_HOP_LE');
    expect(await ma(tuVan('09:00', { hinhThucThanhToan: 'TIEN_MAT' }))).toBe('THANH_TOAN_KHONG_HOP_LE');
    expect(await ma(tuVan('09:00', { hoSoId: 3 }))).toBe('KHONG_TIM_THAY');
    expect(await ma(tuVan('09:00', { bacSiId: 3 }))).toBe('KHONG_TIM_THAY');
    expect(await ma(taiNha('09:00', { khuVucId: 999 }))).toBe('KHU_VUC_KHONG_PHUC_VU');
    expect((await goi(MAI, 'POST', '/lich-hen/xem-truoc', taiNha('09:00', { hinhThucThanhToan: undefined }))).body).toEqual({ giaDichVu: 350000, phiDiLai: 30000, tongTien: 380000 });
  });
  it('bệnh nhân A không xem được lịch bệnh nhân B; bác sĩ khác cũng vậy', async () => {
    expect((await goi(BAO, 'GET', '/lich-hen/5')).status).toBe(403);
    expect((await goi(HA, 'GET', '/lich-hen/5')).status).toBe(403);
    expect((await goi(BAO, 'POST', '/lich-hen/5/huy', { lyDo: 'x' })).status).toBe(403);
    expect((await goi(BAO, 'GET', '/lich-hen')).body.some((l: any) => l.id === 5)).toBe(false);
  });
  it('không lộ liên hệ bác sĩ trước khi xác nhận', async () => {
    expect((await goi(MAI, 'GET', '/lich-hen/3')).body.lienHeBacSi).toBeNull();
    expect((await goi(MAI, 'GET', '/lich-hen/5')).body.lienHeBacSi.soDienThoai).toBe(AN);
    expect((await goi(MAI, 'GET', '/bac-si/2')).body).not.toHaveProperty('linkMeet');
    expect((await goi(MAI, 'GET', '/lich-hen/3/tin-nhan')).body.maLoi).toBe('CHAT_CHUA_MO');
  });
});

describe('Khám tại nhà trả tiền mặt', () => {
  it('xác nhận → đang đến → đang khám → kết quả → đánh giá', async () => {
    const id = (await goi(MAI, 'POST', '/lich-hen', taiNha('14:00'))).body.id;
    const L = `/lich-hen/${id}`;
    expect((await goi(HA, 'POST', `${L}/xac-nhan`, {})).status).toBe(403);
    expect((await goi(AN, 'POST', `${L}/xac-nhan`, {})).body.trangThai).toBe('DA_XAC_NHAN');
    expect((await goi(AN, 'POST', `${L}/xac-nhan`, {})).status).toBe(409);
    expect((await goi(AN, 'POST', `${L}/dang-den`)).body.maLoi).toBe('CHUA_DEN_GIO');
    await pool.query('UPDATE lich_hen SET thoi_gian_bat_dau = $2, thoi_gian_ket_thuc = $3 WHERE id = $1', [id, gioVN(ngaySau(0), '20:00'), gioVN(ngaySau(0), '21:00')]);
    expect((await goi(AN, 'POST', `${L}/dang-kham`)).status).toBe(409);
    expect((await goi(AN, 'POST', `${L}/dang-den`)).status).toBe(200);
    expect((await goi(MAI, 'POST', `${L}/huy`, { lyDo: 'bận' })).body.maLoi).toBe('TRANG_THAI_DA_DOI');
    expect((await goi(MAI, 'GET', `${L}/xem-truoc-huy`)).status).toBe(409);
    expect((await goi(AN, 'POST', `${L}/dang-kham`)).status).toBe(200);
    const kq = { chanDoan: 'Cảm cúm', chiSo: { huyetAp: '120/80', mach: 78, nhietDo: 36.8 }, donThuoc: [{ tenThuoc: 'Thuốc A', lieuDung: '1 viên', soLuong: 5 }] };
    expect((await goi(AN, 'POST', `${L}/ket-qua`, kq)).body.maLoi).toBe('CHUA_THU_TIEN');
    expect((await goi(MAI, 'POST', `${L}/danh-gia`, { soSao: 5 })).status).toBe(409);
    expect((await goi(AN, 'POST', `${L}/ket-qua`, { ...kq, daThuTienMat: true })).status).toBe(200);
    const ct = (await goi(MAI, 'GET', L)).body;
    expect(ct).toMatchObject({ trangThai: 'HOAN_THANH', daThanhToan: true, lienHeBacSi: null, ketQua: { chanDoan: 'Cảm cúm', donThuoc: [{ soLuong: 5 }] } });
    expect((await goi(MAI, 'POST', `${L}/danh-gia`, { soSao: 4, nhanXet: 'Tốt' })).body.danhGia.soSao).toBe(4);
    expect((await goi(MAI, 'POST', `${L}/danh-gia`, { soSao: 4 })).body.maLoi).toBe('DA_DANH_GIA');
    expect((await goi(MAI, 'GET', '/bac-si/2')).body.diemDanhGia).toBe(4.5);
  });
});

describe('Dữ liệu mẫu để diễn', () => {
  it('có lịch khám tại nhà hôm nay và ảnh chứng chỉ của bác sĩ chờ duyệt', async () => {
    expect((await goi(AN, 'POST', '/lich-hen/11/dang-den')).body.trangThai).toBe('DANG_DEN');
    expect((await goi(AN, 'POST', '/lich-hen/11/dang-kham')).body.trangThai).toBe('DANG_KHAM');
    expect((await goi(QT, 'GET', '/quan-tri/bac-si/6/anh-chung-chi')).status).toBe(200);
  });
});

describe('Hủy và xử lý từ chối', () => {
  it('hủy ở ba mốc: 100%, 50%, 0%', async () => {
    await pool.query(`UPDATE lich_hen SET thoi_gian_bat_dau = now() + g.con, thoi_gian_ket_thuc = now() + g.con + interval '30 min'
      FROM (VALUES (8, interval '3 hours'), (9, interval '50 min')) g(id, con) WHERE lich_hen.id = g.id`);
    for (const [id, tiLe] of [[5, 1], [8, 0.5], [9, 0]]) {
      const truoc = (await goi(MAI, 'GET', `/lich-hen/${id}/xem-truoc-huy`)).body;
      const sau = (await goi(MAI, 'POST', `/lich-hen/${id}/huy`, { lyDo: 'Đổi ý' })).body;
      expect(truoc.tiLe).toBe(tiLe);
      expect(sau.trangThai).toBe('DA_HUY');
      expect(sau.hoanTien?.soTien ?? 0).toBe(truoc.soTienHoan);
      expect(truoc.soTienHoan).toBe(sau.tongTien * tiLe);
    }
  });
  it('bấm hủy hai lần cùng lúc chỉ hoàn một lần', async () => {
    const id = (await goi(MAI, 'POST', '/lich-hen', tuVan('16:00'))).body.id;
    const kq = await Promise.all([1, 2].map(() => goi(MAI, 'POST', `/lich-hen/${id}/huy`, { lyDo: 'x' })));
    expect(kq.map((k) => k.status).sort()).toEqual([200, 409]);
  });
  it('bác sĩ từ chối → bệnh nhân tự hủy hoàn 100%', async () => {
    const id = (await goi(MAI, 'POST', '/lich-hen', tuVan('17:00'))).body.id;
    expect((await goi(AN, 'POST', `/lich-hen/${id}/tu-choi`, { lyDo: ' ' })).status).toBe(400);
    expect((await goi(AN, 'POST', `/lich-hen/${id}/tu-choi`, { lyDo: 'Bận' })).body.trangThai).toBe('TU_CHOI');
    expect((await goi(MAI, 'POST', `/lich-hen/${id}/huy`, { lyDo: 'Thôi' })).body.hoanTien).toMatchObject({ tiLe: 1, soTien: 150000 });
  });
  it('quản trị đổi bác sĩ cùng chuyên khoa, hoặc hủy hoàn 100%', async () => {
    await goi(QT, 'POST', '/quan-tri/bac-si/6/duyet');
    await goi(MOI, 'POST', '/lich-ranh', { ngay: ngaySau(4), gioBatDau: '08:00', gioKetThuc: '20:00' });
    const id = (await goi(MAI, 'POST', '/lich-hen', tuVan('18:00'))).body.id;
    await goi(AN, 'POST', `/lich-hen/${id}/tu-choi`, { lyDo: 'Bận' });
    expect((await goi(QT, 'GET', `/bac-si?choLichId=${id}`)).body.map((b: any) => b.id)).toEqual([6]);
    expect((await goi(QT, 'POST', `/quan-tri/lich-hen/${id}/doi-bac-si`, { bacSiId: 3 })).status).toBe(404);
    expect((await goi(QT, 'POST', `/quan-tri/lich-hen/${id}/doi-bac-si`, { bacSiId: 6 })).body).toMatchObject({ trangThai: 'CHO_XAC_NHAN', bacSi: { id: 6 }, lyDo: null });
    expect((await goi(QT, 'POST', '/quan-tri/lich-hen/7/huy', { lyDo: 'Không có bác sĩ' })).body.hoanTien).toMatchObject({ tiLe: 1, soTien: 400000 });
  });
});

describe('Chat và tư vấn', () => {
  const mo = (sdt: string) => new Promise<Socket>((ok, loi) => {
    const s = noi(goc, { auth: { token: token[sdt] }, transports: ['websocket'], reconnection: false });
    s.on('connect', () => ok(s));
    s.on('connect_error', loi);
  });
  const cho = (s: Socket, suKien: string) => new Promise<any>((ok) => s.once(suKien, ok));

  it('nhắn thời gian thực, chặn người ngoài, thông báo khi người nhận không ở phòng', async () => {
    await expect(mo('khong-co')).rejects.toThrow('CHUA_DANG_NHAP');
    const [mai, ha, bao] = await Promise.all([mo(MAI), mo(HA), mo(BAO)]);
    expect(await bao.emitWithAck('vao-phong', { maLich: 6 })).toMatchObject({ ok: false, maLoi: 'KHONG_CO_QUYEN' });
    expect(await bao.emitWithAck('gui-tin', { maLich: 6, noiDung: 'x' })).toMatchObject({ ok: false });
    expect(await mai.emitWithAck('vao-phong', { maLich: 3 })).toMatchObject({ ok: false, maLoi: 'CHAT_CHUA_MO' });
    expect(await mai.emitWithAck('vao-phong', { maLich: 6 })).toEqual({ ok: true });

    const baoHa = cho(ha, 'thong-bao');
    expect((await mai.emitWithAck('gui-tin', { maLich: 6, noiDung: 'Chào bác sĩ' })).ok).toBe(true);
    expect((await baoHa).lienKet).toBe('/lich-hen/6/chat');

    await ha.emitWithAck('vao-phong', { maLich: 6 });
    const tinHa = cho(ha, 'tin-moi');
    await mai.emitWithAck('gui-tin', { maLich: 6, noiDung: 'Tin hai' });
    expect((await tinHa).noiDung).toBe('Tin hai');
    expect((await goi(HA, 'GET', '/thong-bao')).body.filter((t: any) => t.noiDung.startsWith('Tin nhắn mới'))).toHaveLength(1);

    const dem = async () => (await goi(HA, 'GET', '/lich-hen/6')).body.soTinChuaDoc;
    expect(await dem()).toBe(2);
    await ha.emitWithAck('da-xem', { maLich: 6 });
    expect(await dem()).toBe(0);

    // QT-09, rồi hoàn thành: chỉ xem lịch sử
    const don = [{ tenThuoc: 'A', lieuDung: '1', soLuong: 1 }];
    expect((await goi(HA, 'POST', '/lich-hen/6/ket-qua', { chanDoan: 'Ổn', donThuoc: don })).body.maLoi).toBe('KHONG_DUOC_KE_DON');
    expect((await goi(HA, 'POST', '/lich-hen/6/ket-qua', { chanDoan: 'Ổn' })).body.trangThai).toBe('HOAN_THANH');
    expect(await mai.emitWithAck('gui-tin', { maLich: 6, noiDung: 'x' })).toMatchObject({ ok: false, maLoi: 'CHAT_CHUA_MO' });
    expect((await goi(MAI, 'GET', '/lich-hen/6/tin-nhan')).body.map((t: any) => t.noiDung)).toEqual(['Chào bác sĩ', 'Tin hai']);
    [mai, ha, bao].forEach((s) => s.close());
  });
  it('chưa đến giờ thì không ghi kết luận tư vấn được', async () => {
    await goi(KHOI, 'POST', '/lich-hen/3/xac-nhan', { linkMeet: 'https://meet.google.com/x' });
    expect((await goi(MAI, 'GET', '/lich-hen/3')).body.lienHeBacSi.linkMeet).toBe('https://meet.google.com/x');
    expect((await goi(KHOI, 'POST', '/lich-hen/3/ket-qua', { chanDoan: 'x' })).body.maLoi).toBe('CHUA_DEN_GIO');
  });
});

describe('Danh mục, hồ sơ, khóa tài khoản, thống kê', () => {
  it('không xóa mục đang dùng; đổi giá không ảnh hưởng lịch cũ', async () => {
    expect((await goi(QT, 'DELETE', '/quan-tri/dich-vu/2')).body.maLoi).toBe('DANG_DUOC_SU_DUNG');
    expect((await goi(MAI, 'DELETE', '/ho-so/2')).body.maLoi).toBe('DANG_DUOC_SU_DUNG');
    expect((await goi(BAO, 'PUT', '/ho-so/2', { hoTen: 'x', ngaySinh: '2000-01-01', gioiTinh: 'NAM', quanHe: 'CHA' })).status).toBe(404);
    expect((await goi(QT, 'PUT', '/quan-tri/khu-vuc/1', { tenQuan: 'Đống Đa', phiDiLai: 99000, dangHoatDong: false })).status).toBe(200);
    expect((await goi(MAI, 'GET', '/khu-vuc')).body.some((k: any) => k.id === 1)).toBe(false);
    expect((await goi(MAI, 'GET', '/lich-hen/1')).body.tongTien).toBe(380000);
    const moi = await goi(QT, 'POST', '/quan-tri/khu-vuc', { tenQuan: 'Ba Đình', phiDiLai: 30000 });
    expect(moi.status).toBe(201);
    expect((await goi(QT, 'DELETE', `/quan-tri/khu-vuc/${moi.body.id}`)).status).toBe(204);
  });
  it('khung rảnh đã có lịch thì không xóa được', async () => {
    const co = (await goi(AN, 'GET', '/lich-ranh')).body.find((r: any) => r.ngay === ngaySau(1) && r.gioBatDau === '08:00');
    expect((await goi(AN, 'DELETE', `/lich-ranh/${co.id}`)).body.maLoi).toBe('DANG_DUOC_SU_DUNG');
  });
  it('thống kê khớp với bảng thanh toán và hoàn tiền', async () => {
    const tong = async (nam: number) => (await goi(QT, 'GET', `/quan-tri/thong-ke?nam=${nam}`)).body;
    const nam = new Date().getFullYear();
    const cacNam = await Promise.all([nam - 1, nam, nam + 1].map(tong));
    expect(cacNam[1].doanhThuTheoThang).toHaveLength(12);
    const db = await pool.query('SELECT (SELECT sum(so_tien) FROM thanh_toan)::int - (SELECT sum(so_tien) FROM hoan_tien)::int AS dt, (SELECT count(*)::int FROM lich_hen) AS sl');
    expect(cacNam.flatMap((n) => n.doanhThuTheoThang).reduce((s, t) => s + t.doanhThu, 0)).toBe(db.rows[0].dt);
    expect(cacNam.flatMap((n) => Object.values<number>(n.soLichTheoTrangThai)).reduce((a, b) => a + b, 0)).toBe(db.rows[0].sl);
  });
  it('khóa bác sĩ: token hết tác dụng, lịch chưa diễn ra chuyển TU_CHOI', async () => {
    expect((await goi(QT, 'POST', '/quan-tri/tai-khoan/1/khoa')).status).toBe(403);
    expect((await goi(QT, 'POST', '/quan-tri/tai-khoan/2/khoa')).body.trangThai).toBe('BI_KHOA');
    expect((await goi(AN, 'GET', '/lich-hen')).body.maLoi).toBe('TAI_KHOAN_BI_KHOA');
    expect((await dangNhap(AN)).body.maLoi).toBe('TAI_KHOAN_BI_KHOA');
    expect((await goi(BAO, 'GET', '/lich-hen/4')).body.trangThai).toBe('TU_CHOI');
    expect((await goi(QT, 'POST', '/quan-tri/tai-khoan/2/mo-khoa')).body.trangThai).toBe('HOAT_DONG');
  });
});
