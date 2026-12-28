// QT-04: tính tiền. Hàm thuần.
import { LoiNghiepVu } from '../common/LoiNghiepVu';
import { LoaiLich } from '../domain/kieu';

export function tinhTien(loai: LoaiLich, giaDichVu: number, khuVuc: { phiDiLai: number; dangHoatDong: boolean } | null) {
  if (loai === 'TU_VAN') return { giaDichVu, phiDiLai: 0, tongTien: giaDichVu };
  if (!khuVuc?.dangHoatDong) {
    throw new LoiNghiepVu(422, 'KHU_VUC_KHONG_PHUC_VU', 'Quận này chưa nhận khám tại nhà, bạn có thể đặt tư vấn trực tuyến');
  }
  return { giaDichVu, phiDiLai: khuVuc.phiDiLai, tongTien: giaDichVu + khuVuc.phiDiLai };
}
