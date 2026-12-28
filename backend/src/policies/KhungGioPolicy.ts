// QT-01, QT-02: kiểm tra và sinh khung giờ. Hàm thuần, không gọi CSDL.
import { LoiNghiepVu } from '../common/LoiNghiepVu';
import { KhoangGio, KhungGioRanh, LoaiLich } from '../domain/kieu';

const PHUT = 60_000;
const GIO = 60 * PHUT;
export const THOI_LUONG: Record<LoaiLich, number> = { TU_VAN: 30, TAI_NHA: 60 };

const loi = (thongBao: string) => new LoiNghiepVu(422, 'KHUNG_GIO_KHONG_HOP_LE', thongBao);

/** Đổi ngày + giờ Việt Nam thành thời điểm (Việt Nam luôn là UTC+7). */
export const gioVN = (ngay: string, gio: string) => new Date(`${ngay}T${gio}:00+07:00`);
export const ngayVN = (thoiDiem: Date) => new Date(thoiDiem.getTime() + 7 * GIO).toISOString().slice(0, 10);

export const tinhKetThuc = (batDau: Date, loai: LoaiLich) => new Date(batDau.getTime() + THOI_LUONG[loai] * PHUT);

/** QT-01: trong 07:00–21:00, cách hiện tại ít nhất 2 giờ và không quá 14 ngày. */
export function kiemTraThoiDiem(batDau: Date, loai: LoaiLich, hienTai: Date) {
  const ngay = ngayVN(batDau);
  if (batDau < gioVN(ngay, '07:00') || tinhKetThuc(batDau, loai) > gioVN(ngay, '21:00')) {
    throw loi('Chỉ nhận lịch từ 07:00 đến 21:00');
  }
  const conLai = batDau.getTime() - hienTai.getTime();
  if (conLai < 2 * GIO) throw loi('Giờ hẹn phải cách hiện tại ít nhất 2 giờ');
  if (conLai > 14 * 24 * GIO) throw loi('Chỉ đặt được trong 14 ngày tới');
}

/** QT-02: khung giờ nằm trọn trong một lịch rảnh. */
export function kiemTraTrongLichRanh(batDau: Date, loai: LoaiLich, lichRanh: KhungGioRanh[]) {
  const ketThuc = tinhKetThuc(batDau, loai);
  if (!lichRanh.some((r) => batDau >= gioVN(r.ngay, r.gioBatDau) && ketThuc <= gioVN(r.ngay, r.gioKetThuc))) {
    throw loi('Khung giờ không nằm trong lịch rảnh của bác sĩ');
  }
}

/** Cắt lịch rảnh thành các khung, đánh dấu khung đã có lịch (daDat), bỏ khung sai QT-01. */
export function sinhKhungTrong(loai: LoaiLich, lichRanh: KhungGioRanh[], daDat: KhoangGio[], hienTai: Date) {
  const ketQua: (KhoangGio & { daDat: boolean })[] = [];
  for (const r of lichRanh) {
    const het = gioVN(r.ngay, r.gioKetThuc);
    let batDau = gioVN(r.ngay, r.gioBatDau);
    for (let ketThuc = tinhKetThuc(batDau, loai); ketThuc <= het; batDau = ketThuc, ketThuc = tinhKetThuc(batDau, loai)) {
      try { kiemTraThoiDiem(batDau, loai, hienTai); } catch { continue; }
      ketQua.push({ batDau, ketThuc, daDat: daDat.some((d) => batDau < d.ketThuc && ketThuc > d.batDau) });
    }
  }
  return ketQua;
}
