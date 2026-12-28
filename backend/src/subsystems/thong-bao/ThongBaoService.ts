// Hiện thực IThongBao: lưu bảng thong_bao và đẩy qua socket.
import { TinNhan } from '../../domain/kieu';
import { IThongBao } from './IThongBao';
import { SocketGateway } from './SocketGateway';
import { ThongBaoRepository } from './ThongBaoRepository';

export class ThongBaoService implements IThongBao {
  constructor(private repo: ThongBaoRepository, private gateway: SocketGateway) {}

  /** Gửi sau khi nghiệp vụ đã lưu xong, nên lỗi ở đây chỉ ghi log, không làm hỏng thao tác chính. */
  async guiThongBao(maNguoiDung: number, noiDung: string, lienKet?: string) {
    try {
      this.gateway.phatThongBao(maNguoiDung, await this.repo.them(maNguoiDung, noiDung, lienKet));
    } catch (loi) {
      console.error('Không gửi được thông báo:', loi);
    }
  }
  phatTinNhan(maLich: number, tinNhan: TinNhan) {
    this.gateway.phatTinNhan(maLich, tinNhan);
  }
  danhDauDaDoc(maThongBao: number, maNguoiDung: number) {
    return this.repo.danhDauDaDoc(maNguoiDung, maThongBao);
  }
  danhDauTatCa(maNguoiDung: number) {
    return this.repo.danhDauDaDoc(maNguoiDung);
  }
  danhSach(maNguoiDung: number) {
    return this.repo.danhSach(maNguoiDung);
  }
}
