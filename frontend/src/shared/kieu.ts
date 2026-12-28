// Kiểu dữ liệu theo API.md và nhãn tiếng Việt dùng chung.
export type VaiTro = 'BENH_NHAN' | 'BAC_SI' | 'QUAN_TRI'
export type TrangThaiTaiKhoan = 'HOAT_DONG' | 'BI_KHOA'
export type TrangThaiDuyet = 'CHO_DUYET' | 'DA_DUYET' | 'TU_CHOI'
export type LoaiLich = 'TU_VAN' | 'TAI_NHA'
export type TrangThaiLich = 'CHO_XAC_NHAN' | 'DA_XAC_NHAN' | 'TU_CHOI' | 'DANG_DEN' | 'DANG_KHAM' | 'HOAN_THANH' | 'DA_HUY'
export type HinhThuc = 'TRUC_TUYEN' | 'TIEN_MAT'
export type GioiTinh = 'NAM' | 'NU'
export type QuanHe = 'BAN_THAN' | 'CHA' | 'ME' | 'CON' | 'VO_CHONG' | 'KHAC'

export const NHAN_VAI_TRO: Record<VaiTro, string> = { BENH_NHAN: 'Bệnh nhân', BAC_SI: 'Bác sĩ', QUAN_TRI: 'Quản trị viên' }
export const NHAN_TAI_KHOAN: Record<TrangThaiTaiKhoan, string> = { HOAT_DONG: 'Hoạt động', BI_KHOA: 'Bị khóa' }
export const NHAN_DUYET: Record<TrangThaiDuyet, string> = { CHO_DUYET: 'Chờ duyệt', DA_DUYET: 'Đã duyệt', TU_CHOI: 'Bị từ chối' }
export const NHAN_LOAI: Record<LoaiLich, string> = { TU_VAN: 'Tư vấn trực tuyến', TAI_NHA: 'Khám tại nhà' }
export const NHAN_TRANG_THAI: Record<TrangThaiLich, string> = {
  CHO_XAC_NHAN: 'Chờ xác nhận', DA_XAC_NHAN: 'Đã xác nhận', TU_CHOI: 'Bác sĩ từ chối',
  DANG_DEN: 'Bác sĩ đang đến', DANG_KHAM: 'Đang khám', HOAN_THANH: 'Hoàn thành', DA_HUY: 'Đã hủy',
}
export const NHAN_HINH_THUC: Record<HinhThuc, string> = { TRUC_TUYEN: 'Trực tuyến', TIEN_MAT: 'Tiền mặt' }
export const NHAN_GIOI_TINH: Record<GioiTinh, string> = { NAM: 'Nam', NU: 'Nữ' }
export const NHAN_QUAN_HE: Record<QuanHe, string> = { BAN_THAN: 'Bản thân', CHA: 'Cha', ME: 'Mẹ', CON: 'Con', VO_CHONG: 'Vợ/Chồng', KHAC: 'Khác' }

export interface ThongTinBacSi {
  chuyenKhoaId: number; tenChuyenKhoa: string; soNamKinhNghiem: number; soChungChi: string
  gioiThieu: string | null; zalo: string | null; linkMeet: string | null
  diemDanhGia: number; trangThaiDuyet: TrangThaiDuyet; lyDoTuChoi: string | null
}
export interface NguoiDung {
  id: number; hoTen: string; soDienThoai: string; email: string; vaiTro: VaiTro; bacSi: ThongTinBacSi | null
}
export interface PhienDangNhap { token: string; nguoiDung: NguoiDung }
export interface TaiKhoan extends Omit<NguoiDung, 'bacSi'> {
  trangThai: TrangThaiTaiKhoan; ngayTao: string
  bacSi: (ThongTinBacSi & { coAnhChungChi: boolean }) | null
}

export interface HoSo {
  id: number; hoTen: string; ngaySinh: string; gioiTinh: GioiTinh
  quanHe: QuanHe; tienSuBenh: string | null; diUng: string | null
}
export type HoSoMoi = Omit<HoSo, 'id'>

export interface ChuyenKhoa { id: number; ten: string; moTa: string | null }
export interface DichVu {
  id: number; chuyenKhoaId: number; tenChuyenKhoa: string; ten: string; loai: LoaiLich
  gia: number; thoiLuongPhut: number; dangApDung: boolean
}
export interface KhuVuc { id: number; tenQuan: string; phiDiLai: number; dangHoatDong: boolean }
export type ChuyenKhoaMoi = Omit<ChuyenKhoa, 'id'>
export type DichVuMoi = Pick<DichVu, 'chuyenKhoaId' | 'ten' | 'loai' | 'gia' | 'dangApDung'>
export type KhuVucMoi = Omit<KhuVuc, 'id'>

export interface BacSi {
  id: number; hoTen: string; chuyenKhoaId: number; tenChuyenKhoa: string
  soNamKinhNghiem: number; diemDanhGia: number; soDanhGia: number
}
export interface DanhGia { soSao: number; nhanXet: string | null; ngay: string }
export interface ChiTietBacSi extends BacSi { gioiThieu: string | null; danhGia: DanhGia[] }
export interface KhungTrong { batDau: string; ketThuc: string; daDat: boolean }

export interface LichHen {
  id: number; loai: LoaiLich; trangThai: TrangThaiLich
  thoiGianBatDau: string; thoiGianKetThuc: string
  bacSi: { id: number; hoTen: string; tenChuyenKhoa: string }
  dichVu: { id: number; ten: string; chuyenKhoaId: number }
  nguoiKham: { hoTen: string; tuoi: number; gioiTinh: GioiTinh }
  tongTien: number; hinhThucThanhToan: HinhThuc
  lyDo: string | null; ngayTao: string
  quaHanXacNhan: boolean; soTinChuaDoc: number
}
export interface ChiSo { huyetAp: string | null; mach: number | null; nhietDo: number | null }
export interface Thuoc { tenThuoc: string; lieuDung: string; soLuong: number }
export interface KetQua { chanDoan: string; chiSo: ChiSo; loiDan: string | null; ngayGhi: string; donThuoc: Thuoc[] }
export interface ChiTietLich extends LichHen {
  trieuChung: string | null; tienSuBenh: string | null; diUng: string | null
  khuVuc: { id: number; tenQuan: string } | null; diaChi: string | null
  giaDichVu: number; phiDiLai: number; daThanhToan: boolean
  hoanTien: { soTien: number; tiLe: number; thoiDiem: string } | null
  lienHeBacSi: { soDienThoai: string | null; zalo: string | null; email: string | null; linkMeet: string | null } | null
  ketQua: KetQua | null
  danhGia: DanhGia | null
}
export interface YeuCauDatLich {
  loai: LoaiLich; bacSiId: number; dichVuId: number; hoSoId: number; thoiGianBatDau: string
  trieuChung: string; khuVucId?: number; diaChi?: string; hinhThucThanhToan?: HinhThuc
}
export interface BaoGia { giaDichVu: number; phiDiLai: number; tongTien: number }
export interface KetQuaMoi {
  chanDoan: string; chiSo?: ChiSo; loiDan?: string | null; donThuoc?: Thuoc[]; daThuTienMat?: boolean
}
export interface XemTruocHuy { tiLe: number; soTienHoan: number; daThanhToan: boolean }
export interface TinNhan { id: number; lichHenId: number; nguoiGuiId: number; noiDung: string; thoiGianGui: string; daDoc: boolean }

export interface LichRanh { id: number; ngay: string; gioBatDau: string; gioKetThuc: string }
export type LichRanhMoi = Omit<LichRanh, 'id'>

export interface ThongKe {
  nam: number
  soLichTheoTrangThai: Record<TrangThaiLich, number>
  doanhThuTheoThang: { thang: number; doanhThu: number }[]
  topBacSi: { id: number; hoTen: string; tenChuyenKhoa: string; diemDanhGia: number }[]
}
export interface ThongBao { id: number; noiDung: string; lienKet: string | null; daDoc: boolean; thoiGian: string }

export const SDT_PHONG_KHAM = '0900000000' // tạm
