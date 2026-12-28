// QT-10: đánh giá lịch đã hoàn thành, mỗi lịch một lần (UC11).
import { giaoTac } from '../common/db';
import { khongCoQuyen, khongTimThay, LoiNghiepVu, trangThaiDaDoi } from '../common/LoiNghiepVu';
import { BacSiRepository } from '../repositories/BacSiRepository';
import { DanhGiaRepository } from '../repositories/DanhGiaRepository';
import { LichHenRepository } from '../repositories/LichHenRepository';

export class DanhGiaService {
  constructor(private lichHenRepo: LichHenRepository, private danhGiaRepo: DanhGiaRepository, private bacSiRepo: BacSiRepository) {}

  async danhGia(benhNhanId: number, maLich: number, soSao: number, nhanXet?: string | null) {
    const lich = await this.lichHenRepo.tim(maLich);
    if (!lich) throw khongTimThay('lịch hẹn');
    if (lich.nguoiDatId !== benhNhanId) throw khongCoQuyen();
    if (lich.trangThai !== 'HOAN_THANH') throw trangThaiDaDoi('Chỉ đánh giá được lịch đã hoàn thành');
    try {
      await giaoTac(async (client) => {
        await this.danhGiaRepo.them(maLich, soSao, nhanXet || null, client);
        await this.bacSiRepo.tinhLaiDiem(lich.bacSiId, client);
      });
    } catch (loi: any) {
      throw loi?.code === '23505' ? new LoiNghiepVu(409, 'DA_DANH_GIA', 'Bạn đã đánh giá lịch này') : loi;
    }
  }
}
