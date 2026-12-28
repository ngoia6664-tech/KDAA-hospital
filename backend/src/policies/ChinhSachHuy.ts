// QT-07: tỉ lệ hoàn tiền khi bệnh nhân hủy lịch đã thanh toán. Hàm thuần, giờ lấy từ máy chủ.
import { TrangThaiLich } from '../domain/kieu';

const GIO = 3_600_000;

export function tinhTiLeHoan(trangThai: TrangThaiLich, batDau: Date, hienTai: Date): number {
  if (trangThai === 'TU_CHOI') return 1; // QT-06: bác sĩ từ chối nên hoàn 100%, không xét giờ
  const conLai = batDau.getTime() - hienTai.getTime();
  if (conLai >= 4 * GIO) return 1;
  if (conLai >= 1 * GIO) return 0.5;
  return 0;
}

export const tinhSoTienHoan = (soTien: number, tiLe: number) => Math.round(soTien * tiLe);
