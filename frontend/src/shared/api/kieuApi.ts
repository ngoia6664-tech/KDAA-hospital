// Interface chung mà http.ts và mock.ts cùng cài đặt (API.md mục 2 đến 7).
import type * as K from '../kieu.ts'

export interface Api {
  // 2. Tài khoản
  dangKy(form: FormData): Promise<K.PhienDangNhap>
  dangNhap(soDienThoai: string, matKhau: string): Promise<K.PhienDangNhap>
  layToi(): Promise<K.NguoiDung>
  doiMatKhau(matKhauCu: string, matKhauMoi: string): Promise<void>
  layHoSo(): Promise<K.HoSo[]>
  taoHoSo(hoSo: K.HoSoMoi): Promise<K.HoSo>
  suaHoSo(id: number, hoSo: K.HoSoMoi): Promise<K.HoSo>
  xoaHoSo(id: number): Promise<void>

  // 3. Danh mục và bác sĩ
  layChuyenKhoa(): Promise<K.ChuyenKhoa[]>
  layDichVu(loai?: K.LoaiLich): Promise<K.DichVu[]>
  layKhuVuc(): Promise<K.KhuVuc[]>
  layBacSi(loc?: { chuyenKhoaId?: number; choLichId?: number }): Promise<K.BacSi[]>
  layChiTietBacSi(id: number): Promise<K.ChiTietBacSi>
  layKhungTrong(bacSiId: number, ngay: string, loai: K.LoaiLich): Promise<K.KhungTrong[]>

  // 4. Lịch hẹn
  xemTruocLich(yeuCau: K.YeuCauDatLich): Promise<K.BaoGia>
  datLich(yeuCau: K.YeuCauDatLich): Promise<K.ChiTietLich>
  layLichHen(loc?: { trangThai?: K.TrangThaiLich; bacSiId?: number; tuNgay?: string; denNgay?: string }): Promise<K.LichHen[]>
  layChiTietLich(id: number): Promise<K.ChiTietLich>
  xacNhanLich(id: number, linkMeet?: string): Promise<K.ChiTietLich>
  tuChoiLich(id: number, lyDo: string): Promise<K.ChiTietLich>
  dangDen(id: number): Promise<K.ChiTietLich>
  dangKham(id: number): Promise<K.ChiTietLich>
  ghiKetQua(id: number, ketQua: K.KetQuaMoi): Promise<K.ChiTietLich>
  xemTruocHuy(id: number): Promise<K.XemTruocHuy>
  huyLich(id: number, lyDo: string): Promise<K.ChiTietLich>
  danhGiaLich(id: number, soSao: number, nhanXet: string): Promise<K.ChiTietLich>
  layTinNhan(id: number, truoc?: number): Promise<K.TinNhan[]>

  // 5. Bác sĩ
  layLichRanh(): Promise<K.LichRanh[]>
  taoLichRanh(lich: K.LichRanhMoi): Promise<K.LichRanh>
  suaLichRanh(id: number, lich: K.LichRanhMoi): Promise<K.LichRanh>
  xoaLichRanh(id: number): Promise<void>
  suaThongTinBacSi(tt: { gioiThieu: string | null; zalo: string | null; linkMeet: string | null }): Promise<K.NguoiDung>

  // 6. Quản trị
  layTaiKhoan(loc?: { vaiTro?: K.VaiTro; trangThai?: K.TrangThaiTaiKhoan }): Promise<K.TaiKhoan[]>
  layAnhChungChi(bacSiId: number): Promise<Blob>
  duyetBacSi(id: number): Promise<K.TaiKhoan>
  tuChoiBacSi(id: number, lyDo: string): Promise<K.TaiKhoan>
  khoaTaiKhoan(id: number): Promise<K.TaiKhoan>
  moKhoaTaiKhoan(id: number): Promise<K.TaiKhoan>
  qtLayChuyenKhoa(): Promise<K.ChuyenKhoa[]>
  qtTaoChuyenKhoa(x: K.ChuyenKhoaMoi): Promise<K.ChuyenKhoa>
  qtSuaChuyenKhoa(id: number, x: K.ChuyenKhoaMoi): Promise<K.ChuyenKhoa>
  qtXoaChuyenKhoa(id: number): Promise<void>
  qtLayDichVu(): Promise<K.DichVu[]>
  qtTaoDichVu(x: K.DichVuMoi): Promise<K.DichVu>
  qtSuaDichVu(id: number, x: K.DichVuMoi): Promise<K.DichVu>
  qtXoaDichVu(id: number): Promise<void>
  qtLayKhuVuc(): Promise<K.KhuVuc[]>
  qtTaoKhuVuc(x: K.KhuVucMoi): Promise<K.KhuVuc>
  qtSuaKhuVuc(id: number, x: K.KhuVucMoi): Promise<K.KhuVuc>
  qtXoaKhuVuc(id: number): Promise<void>
  doiBacSi(lichId: number, bacSiId: number): Promise<K.ChiTietLich>
  qtHuyLich(lichId: number, lyDo: string): Promise<K.ChiTietLich>
  layThongKe(nam: number): Promise<K.ThongKe>

  // 7. Thông báo
  layThongBao(): Promise<K.ThongBao[]>
  docThongBao(id: number): Promise<void>
  docTatCaThongBao(): Promise<void>
}
