// Tìm bác sĩ, khung giờ trống, lịch rảnh, thông tin liên hệ (UC04, UC12).
import { PoolClient } from 'pg';
import { giaoTac } from '../common/db';
import { khongTimThay, LoiNghiepVu } from '../common/LoiNghiepVu';
import { KhungGioRanh, LoaiLich } from '../domain/kieu';
import { gioVN, kiemTraTrongLichRanh, ngayVN, sinhKhungTrong } from '../policies/KhungGioPolicy';
import { BacSiRepository } from '../repositories/BacSiRepository';
import { DanhGiaRepository } from '../repositories/DanhGiaRepository';
import { LichHenRepository } from '../repositories/LichHenRepository';
import { LichRanhRepository } from '../repositories/LichRanhRepository';

export class BacSiService {
  constructor(
    private bacSiRepo: BacSiRepository,
    private lichRanhRepo: LichRanhRepository,
    private lichHenRepo: LichHenRepository,
    private danhGiaRepo: DanhGiaRepository,
  ) {}

  danhSach(chuyenKhoaId?: number) {
    return this.bacSiRepo.danhSach(chuyenKhoaId);
  }

  /** Bác sĩ khác cùng chuyên khoa còn trống đúng giờ của lịch (cho hộp "Đổi bác sĩ"). */
  async danhSachThayThe(maLich: number) {
    const lich = await this.lichHenRepo.tim(maLich);
    if (!lich) throw khongTimThay('lịch hẹn');
    const ketQua = [];
    for (const bs of await this.bacSiRepo.danhSach(lich.chuyenKhoaId)) {
      if (bs.id === lich.bacSiId) continue;
      try {
        kiemTraTrongLichRanh(lich.thoiGianBatDau, lich.loai, await this.lichRanhRepo.theoNgay(bs.id, ngayVN(lich.thoiGianBatDau)));
      } catch { continue; }
      if (!(await this.lichHenRepo.lichChong(bs.id, lich.thoiGianBatDau, lich.thoiGianKetThuc)).length) ketQua.push(bs);
    }
    return ketQua;
  }

  async chiTiet(id: number) {
    const bacSi = await this.bacSiRepo.tim(id);
    if (!bacSi) throw khongTimThay('bác sĩ');
    const { linkMeet, ...congKhai } = bacSi; // QT-08: không lộ liên hệ
    return { ...congKhai, danhGia: await this.danhGiaRepo.theoBacSi(id) };
  }

  async khungTrong(id: number, ngay: string, loai: LoaiLich) {
    if (!(await this.bacSiRepo.tim(id))) throw khongTimThay('bác sĩ');
    const dauNgay = gioVN(ngay, '00:00');
    const [lichRanh, daDat] = await Promise.all([
      this.lichRanhRepo.theoNgay(id, ngay),
      this.lichHenRepo.lichChong(id, dauNgay, new Date(dauNgay.getTime() + 24 * 3_600_000)),
    ]);
    return sinhKhungTrong(loai, lichRanh, daDat, new Date());
  }

  capNhatLienHe(id: number, d: { gioiThieu?: string | null; zalo?: string | null; linkMeet?: string | null }) {
    return this.bacSiRepo.capNhatLienHe(id, d);
  }

  lichRanh(bacSiId: number) {
    return this.lichRanhRepo.danhSach(bacSiId, ngayVN(new Date()));
  }

  themLichRanh(bacSiId: number, d: KhungGioRanh) {
    return giaoTac(async (client) => {
      await this.kiemTraLichRanh(bacSiId, d, 0, client);
      return this.lichRanhRepo.them(bacSiId, d, client);
    });
  }

  suaLichRanh(id: number, bacSiId: number, d: KhungGioRanh) {
    return giaoTac(async (client) => {
      await this.khoaKhungChuaCoLich(id, bacSiId, client);
      await this.kiemTraLichRanh(bacSiId, d, id, client);
      return this.lichRanhRepo.sua(id, d, client);
    });
  }

  xoaLichRanh(id: number, bacSiId: number) {
    return giaoTac(async (client) => {
      await this.khoaKhungChuaCoLich(id, bacSiId, client);
      await this.lichRanhRepo.xoa(id, client);
    });
  }

  private async kiemTraLichRanh(bacSiId: number, d: KhungGioRanh, boQuaId: number, client: PoolClient) {
    if (d.ngay < ngayVN(new Date())) throw new LoiNghiepVu(400, 'DU_LIEU_KHONG_HOP_LE', 'Ngày đã qua', { ngay: 'Ngày đã qua' });
    if (await this.lichRanhRepo.coChong(bacSiId, d, boQuaId, client)) throw new LoiNghiepVu(409, 'DA_TON_TAI', 'Khung này chồng lên một khung rảnh khác');
  }

  private async khoaKhungChuaCoLich(id: number, bacSiId: number, client: PoolClient) {
    const cu = await this.lichRanhRepo.timDeSua(id, bacSiId, client);
    if (!cu) throw khongTimThay('lịch rảnh');
    if ((await this.lichHenRepo.lichChong(bacSiId, gioVN(cu.ngay, cu.gioBatDau), gioVN(cu.ngay, cu.gioKetThuc), client)).length) {
      throw new LoiNghiepVu(409, 'DANG_DUOC_SU_DUNG', 'Khung này đã có lịch hẹn nên không sửa, xóa được');
    }
  }
}
