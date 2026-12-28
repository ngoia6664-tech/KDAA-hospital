// Tin nhắn theo lịch hẹn (UC06, QT-08).
import { khongCoQuyen, khongTimThay, LoiNghiepVu } from '../common/LoiNghiepVu';
import { TRANG_THAI_MO_LIEN_HE } from '../domain/kieu';
import { LichHenRepository } from '../repositories/LichHenRepository';
import { TinNhanRepository } from '../repositories/TinNhanRepository';
import { IThongBao } from '../subsystems/thong-bao/IThongBao';

export class TinNhanService {
  constructor(private lichHenRepo: LichHenRepository, private tinNhanRepo: TinNhanRepository, private thongBao: IThongBao) {}

  /** chiXem = true: cho phép cả lịch HOAN_THANH. */
  async kiemTraQuyen(maNguoiDung: number, maLich: number, chiXem = false) {
    const lich = await this.lichHenRepo.tim(maLich);
    if (!lich) throw khongTimThay('lịch hẹn');
    if (maNguoiDung !== lich.nguoiDatId && maNguoiDung !== lich.bacSiId) throw khongCoQuyen();
    if (!TRANG_THAI_MO_LIEN_HE.includes(lich.trangThai) && !(chiXem && lich.trangThai === 'HOAN_THANH')) {
      throw new LoiNghiepVu(403, 'CHAT_CHUA_MO', lich.trangThai === 'HOAN_THANH' ? 'Lịch đã hoàn thành, chỉ xem lại được tin nhắn' : 'Chat chỉ mở khi lịch đã được xác nhận');
    }
    return lich;
  }

  async danhSach(maNguoiDung: number, maLich: number, truoc?: number) {
    await this.kiemTraQuyen(maNguoiDung, maLich, true);
    return this.tinNhanRepo.danhSach(maLich, truoc);
  }

  /** Lưu và phát tin; trả kèm người nhận để socket biết có cần gửi thông báo không. */
  async guiTin(maNguoiGui: number, maLich: number, noiDung: string) {
    const lich = await this.kiemTraQuyen(maNguoiGui, maLich);
    const tinNhan = await this.tinNhanRepo.them(maLich, maNguoiGui, noiDung);
    this.thongBao.phatTinNhan(maLich, tinNhan);
    return { tinNhan, maNguoiNhan: maNguoiGui === lich.nguoiDatId ? lich.bacSiId : lich.nguoiDatId };
  }

  async daXem(maNguoiDung: number, maLich: number) {
    await this.kiemTraQuyen(maNguoiDung, maLich, true);
    await this.tinNhanRepo.danhDauDaDoc(maLich, maNguoiDung);
  }
}
