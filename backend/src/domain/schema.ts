// Khuôn Zod kiểm tra dữ liệu gửi lên.
import { z } from 'zod';
import { TRANG_THAI_LICH } from './kieu';

const chu = (ten: string, toiDa: number) => z.string({ error: `Thiếu ${ten}` }).trim().min(1, `Thiếu ${ten}`).max(toiDa, `${ten} tối đa ${toiDa} ký tự`);
const chuTuyChon = (toiDa: number) => z.string().trim().max(toiDa, `Tối đa ${toiDa} ký tự`).nullish();
const maSo = z.coerce.number('Mã không hợp lệ').int('Mã không hợp lệ').positive('Mã không hợp lệ').max(2147483647, 'Mã không hợp lệ');
const ngay = z.iso.date('Ngày không hợp lệ');
const gio = z.string('Giờ không hợp lệ').regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Giờ không hợp lệ');
const ngaySinh = ngay.refine((v) => v >= '1900-01-01' && new Date(v) <= new Date(), 'Ngày sinh không hợp lệ');
const matKhau = z.string({ error: 'Thiếu mật khẩu' }).min(6, 'Mật khẩu từ 6 ký tự').max(72, 'Mật khẩu tối đa 72 ký tự');
const soDienThoai = z.string({ error: 'Thiếu số điện thoại' }).trim().regex(/^0\d{9}$/, 'Số điện thoại gồm 10 số, bắt đầu bằng 0');
const link = z.union([z.literal(''), z.url({ protocol: /^https$/, error: 'Link phải bắt đầu bằng https://' }).max(255)]).nullish();
const gioiTinh = z.enum(['NAM', 'NU'], 'Chưa chọn giới tính');
const loai = z.enum(['TU_VAN', 'TAI_NHA'], 'Loại lịch không hợp lệ');
const tien = z.number('Số tiền không hợp lệ').int('Số tiền không hợp lệ').max(1_000_000_000, 'Số tiền quá lớn');

const taiKhoanChung = { ho_ten: chu('họ tên', 100), so_dien_thoai: soDienThoai, email: z.email('Email không hợp lệ').max(100), mat_khau: matKhau };
export const dangKySchema = z.discriminatedUnion('vai_tro', [
  z.object({ ...taiKhoanChung, vai_tro: z.literal('BENH_NHAN'), ngay_sinh: ngaySinh, gioi_tinh: gioiTinh }),
  z.object({
    ...taiKhoanChung, vai_tro: z.literal('BAC_SI'), chuyen_khoa_id: maSo,
    so_nam_kinh_nghiem: z.coerce.number('Số năm không hợp lệ').int().min(0, 'Số năm không hợp lệ').max(70, 'Số năm không hợp lệ'),
    so_chung_chi: chu('số chứng chỉ', 50), gioi_thieu: z.string().trim().max(2000).optional(),
  }),
], 'Chưa chọn vai trò');
export const dangNhapSchema = z.object({ soDienThoai, matKhau: z.string({ error: 'Thiếu mật khẩu' }).min(1, 'Thiếu mật khẩu').max(72, 'Mật khẩu tối đa 72 ký tự') });
export const doiMatKhauSchema = z.object({ matKhauCu: z.string({ error: 'Thiếu mật khẩu cũ' }), matKhauMoi: matKhau });

export const hoSoSchema = z.object({
  hoTen: chu('họ tên', 100), ngaySinh, gioiTinh,
  quanHe: z.enum(['BAN_THAN', 'CHA', 'ME', 'CON', 'VO_CHONG', 'KHAC'], 'Chưa chọn quan hệ'),
  tienSuBenh: chuTuyChon(2000), diUng: chuTuyChon(2000),
});

const datChung = {
  bacSiId: maSo, dichVuId: maSo, hoSoId: maSo, thoiGianBatDau: z.iso.datetime({ offset: true, error: 'Giờ hẹn không hợp lệ' }),
  trieuChung: chuTuyChon(1000), hinhThucThanhToan: z.enum(['TRUC_TUYEN', 'TIEN_MAT'], 'Cách thanh toán không hợp lệ').optional(),
};
export const datLichSchema = z.discriminatedUnion('loai', [
  z.object({ ...datChung, loai: z.literal('TU_VAN') }),
  z.object({ ...datChung, loai: z.literal('TAI_NHA'), khuVucId: maSo, diaChi: chu('địa chỉ', 255) }),
], 'Loại lịch không hợp lệ');

export const xacNhanSchema = z.object({ linkMeet: link });
export const lyDoSchema = z.object({ lyDo: chu('lý do', 500) });
export const ketQuaSchema = z.object({
  chanDoan: chu('chẩn đoán', 5000),
  chiSo: z.object({
    huyetAp: z.union([z.literal(''), z.string().regex(/^\d{2,3}\/\d{2,3}$/, 'Huyết áp có dạng 120/80')]).nullish(),
    mach: z.number().int().min(20, 'Mạch không hợp lệ').max(300, 'Mạch không hợp lệ').nullish(),
    nhietDo: z.number().min(30, 'Nhiệt độ không hợp lệ').max(45, 'Nhiệt độ không hợp lệ').nullish(),
  }).nullish(),
  loiDan: chuTuyChon(5000),
  donThuoc: z.array(z.object({
    tenThuoc: chu('tên thuốc', 200), lieuDung: chu('liều dùng', 255),
    soLuong: z.number('Số lượng không hợp lệ').int('Số lượng không hợp lệ').min(1, 'Số lượng từ 1').max(10000, 'Số lượng quá lớn'),
  })).max(50, 'Tối đa 50 dòng thuốc').default([]),
  daThuTienMat: z.boolean().optional(),
});
export const danhGiaSchema = z.object({ soSao: z.number('Chưa chọn số sao').int().min(1, 'Từ 1 đến 5 sao').max(5, 'Từ 1 đến 5 sao'), nhanXet: chuTuyChon(1000) });
export const tinNhanSchema = z.object({ maLich: maSo, noiDung: chu('nội dung', 1000) });

export const lichRanhSchema = z.object({ ngay, gioBatDau: gio, gioKetThuc: gio })
  .refine((d) => d.gioKetThuc > d.gioBatDau, { path: ['gioKetThuc'], error: 'Giờ kết thúc phải sau giờ bắt đầu' });
export const lienHeSchema = z.object({ gioiThieu: chuTuyChon(2000), zalo: z.union([z.literal(''), z.string().regex(/^\d{9,12}$/, 'Zalo là số điện thoại')]).nullish(), linkMeet: link });

export const danhMucSchema = {
  'chuyen-khoa': z.object({ ten: chu('tên', 100), moTa: chuTuyChon(2000) }),
  'dich-vu': z.object({ chuyenKhoaId: maSo, ten: chu('tên', 100), loai, gia: tien.min(1, 'Giá phải lớn hơn 0'), dangApDung: z.boolean().default(true) }),
  'khu-vuc': z.object({ tenQuan: chu('tên quận', 50), phiDiLai: tien.min(0, 'Phí không được âm'), dangHoatDong: z.boolean().default(true) }),
};
export const doiBacSiSchema = z.object({ bacSiId: maSo });

// Tham số trên đường dẫn và query; chuỗi rỗng coi như không lọc
const boRong = <T extends z.ZodType>(s: T) => z.preprocess((v) => (v === '' ? undefined : v), s.optional());
export const maSoSchema = maSo;
export const locDichVuSchema = z.object({ loai: boRong(loai) });
export const locBacSiSchema = z.object({ chuyenKhoaId: boRong(maSo), choLichId: boRong(maSo) });
export const khungTrongSchema = z.object({ ngay, loai });
export const locLichSchema = z.object({ trangThai: boRong(z.enum(TRANG_THAI_LICH)), bacSiId: boRong(maSo), tuNgay: boRong(ngay), denNgay: boRong(ngay) });
export const locTinSchema = z.object({ truoc: boRong(maSo) });
export const locTaiKhoanSchema = z.object({ vaiTro: boRong(z.enum(['BENH_NHAN', 'BAC_SI', 'QUAN_TRI'])), trangThai: boRong(z.enum(['HOAT_DONG', 'BI_KHOA'])) });
export const namSchema = z.object({ nam: z.preprocess((v) => v || new Date().getFullYear(), z.coerce.number().int().min(2000).max(2100)) });
