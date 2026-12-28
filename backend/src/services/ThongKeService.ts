// Thống kê cho quản trị viên (UC19).
import { TRANG_THAI_LICH } from '../domain/kieu';
import { BacSiRepository } from '../repositories/BacSiRepository';
import { ThongKeRepository } from '../repositories/ThongKeRepository';

export class ThongKeService {
  constructor(private repo: ThongKeRepository, private bacSiRepo: BacSiRepository) {}

  async thongKe(nam: number) {
    const [soLich, doanhThuTheoThang, bacSi] = await Promise.all([this.repo.soLich(nam), this.repo.doanhThu(nam), this.bacSiRepo.danhSach()]);
    return {
      nam,
      soLichTheoTrangThai: Object.fromEntries(TRANG_THAI_LICH.map((t) => [t, soLich.find((s) => s.trangThai === t)?.soLuong ?? 0])),
      doanhThuTheoThang,
      topBacSi: bacSi.slice(0, 5).map(({ id, hoTen, tenChuyenKhoa, diemDanhGia }) => ({ id, hoTen, tenChuyenKhoa, diemDanhGia })),
    };
  }
}
