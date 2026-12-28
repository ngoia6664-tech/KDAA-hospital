// Lỗi nghiệp vụ có mã; middleware xuLyLoi đổi thành HTTP status và thông báo tiếng Việt.
export class LoiNghiepVu extends Error {
  constructor(public status: number, public maLoi: string, public thongBao: string, public chiTiet?: Record<string, string>) {
    super(thongBao);
  }
}

export const khongTimThay = (ten: string) => new LoiNghiepVu(404, 'KHONG_TIM_THAY', `Không tìm thấy ${ten}`);
export const khongCoQuyen = () => new LoiNghiepVu(403, 'KHONG_CO_QUYEN', 'Bạn không có quyền thực hiện việc này');
export const trangThaiDaDoi = (thongBao = 'Lịch hẹn không còn ở trạng thái cho phép thao tác này') =>
  new LoiNghiepVu(409, 'TRANG_THAI_DA_DOI', thongBao);
