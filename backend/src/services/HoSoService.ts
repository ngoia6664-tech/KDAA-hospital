// Hồ sơ người khám của bệnh nhân (UC03).
import { khongTimThay, LoiNghiepVu } from '../common/LoiNghiepVu';
import { HoSo, HoSoRepository } from '../repositories/HoSoRepository';

export class HoSoService {
  constructor(private repo: HoSoRepository) {}

  danhSach(benhNhanId: number) {
    return this.repo.danhSach(benhNhanId);
  }

  them(benhNhanId: number, d: HoSo) {
    if (d.quanHe === 'BAN_THAN') throw new LoiNghiepVu(409, 'DA_TON_TAI', 'Bạn đã có hồ sơ của chính mình');
    return this.repo.them(benhNhanId, d);
  }

  async sua(id: number, benhNhanId: number, d: HoSo) {
    const cu = await this.lay(id, benhNhanId);
    if ((cu.quanHe === 'BAN_THAN') !== (d.quanHe === 'BAN_THAN')) {
      throw new LoiNghiepVu(400, 'DU_LIEU_KHONG_HOP_LE', 'Mỗi tài khoản có đúng một hồ sơ bản thân');
    }
    return this.repo.sua(id, benhNhanId, d);
  }

  async xoa(id: number, benhNhanId: number) {
    if ((await this.lay(id, benhNhanId)).quanHe === 'BAN_THAN') {
      throw new LoiNghiepVu(409, 'DANG_DUOC_SU_DUNG', 'Không xóa được hồ sơ của chính mình');
    }
    await this.repo.xoa(id, benhNhanId); // đã có lịch hẹn thì khóa ngoại chặn, middleware trả 409
  }

  private async lay(id: number, benhNhanId: number) {
    const hoSo = await this.repo.tim(id, benhNhanId);
    if (!hoSo) throw khongTimThay('hồ sơ');
    return hoSo;
  }
}
