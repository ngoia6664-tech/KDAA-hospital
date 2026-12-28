// Kiểu dữ liệu và các giá trị trạng thái dùng chung.
export type VaiTro = 'BENH_NHAN' | 'BAC_SI' | 'QUAN_TRI';
export type TrangThaiTaiKhoan = 'HOAT_DONG' | 'BI_KHOA';
export type TrangThaiDuyet = 'CHO_DUYET' | 'DA_DUYET' | 'TU_CHOI';
export type LoaiLich = 'TU_VAN' | 'TAI_NHA';
export type HinhThucThanhToan = 'TRUC_TUYEN' | 'TIEN_MAT';

export const TRANG_THAI_LICH = ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'TU_CHOI', 'DANG_DEN', 'DANG_KHAM', 'HOAN_THANH', 'DA_HUY'] as const;
export type TrangThaiLich = (typeof TRANG_THAI_LICH)[number];

/** QT-08: các trạng thái mở chat và thông tin liên hệ. */
export const TRANG_THAI_MO_LIEN_HE: TrangThaiLich[] = ['DA_XAC_NHAN', 'DANG_DEN', 'DANG_KHAM'];

export interface NguoiDangNhap {
  id: number;
  hoTen: string;
  vaiTro: VaiTro;
  trangThai: TrangThaiTaiKhoan;
  trangThaiDuyet: TrangThaiDuyet | null;
}

/** Phần của một lịch hẹn mà các service cần để kiểm tra quy tắc. */
export interface LichHen {
  id: number;
  loai: LoaiLich;
  hoSoId: number;
  nguoiDatId: number;
  bacSiId: number;
  dichVuId: number;
  chuyenKhoaId: number;
  thoiGianBatDau: Date;
  thoiGianKetThuc: Date;
  tongTien: number;
  hinhThucThanhToan: HinhThucThanhToan;
  linkMeet: string | null;
  trangThai: TrangThaiLich;
}

export interface YeuCauDatLich {
  loai: LoaiLich;
  bacSiId: number;
  dichVuId: number;
  hoSoId: number;
  thoiGianBatDau: string;
  trieuChung?: string | null;
  khuVucId?: number;
  diaChi?: string;
  hinhThucThanhToan?: HinhThucThanhToan;
}

export interface KetQuaKham {
  chanDoan: string;
  chiSo?: { huyetAp?: string | null; mach?: number | null; nhietDo?: number | null } | null;
  loiDan?: string | null;
  donThuoc: { tenThuoc: string; lieuDung: string; soLuong: number }[];
  daThuTienMat?: boolean;
}

export interface KhungGioRanh { ngay: string; gioBatDau: string; gioKetThuc: string }
export interface KhoangGio { batDau: Date; ketThuc: Date }

export interface TinNhan {
  id: number;
  lichHenId: number;
  nguoiGuiId: number;
  noiDung: string;
  thoiGianGui: Date;
  daDoc: boolean;
}

export interface ThongBao {
  id: number;
  noiDung: string;
  lienKet: string | null;
  daDoc: boolean;
  thoiGian: Date;
}

export interface GiaoDich { id: number; lichHenId: number; maGiaoDich: string; soTien: number; phuongThuc: string }
export interface HoanTien { id: number; soTien: number; tiLe: number; thoiDiem: Date }
