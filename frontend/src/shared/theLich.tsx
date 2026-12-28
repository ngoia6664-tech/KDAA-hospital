// Nhãn trạng thái và thẻ lịch hẹn, dùng chung cho các danh sách.
import { Link } from 'react-router-dom'
import { chuTat, gio, thuNgay } from './dinhDang.ts'
import { NHAN_LOAI, NHAN_TRANG_THAI, type LichHen, type TrangThaiLich } from './kieu.ts'
import { usePhien } from './phien.tsx'
import { BieuTuong } from './thanhPhan.tsx'

export const NhanTrangThai = ({ trangThai }: { trangThai: TrangThaiLich }) => (
  <span className={`nhan ${trangThai}`}>
    {(trangThai === 'DA_XAC_NHAN' || trangThai === 'HOAN_THANH') && <BieuTuong ten="check" co={16} />}
    {NHAN_TRANG_THAI[trangThai]}
  </span>
)

// Bệnh nhân xem tên bác sĩ, bác sĩ xem tên người khám.
export function TheLich({ lich }: { lich: LichHen }) {
  const toi = usePhien().nguoiDung!
  const laBacSi = toi.vaiTro === 'BAC_SI'
  const ten = laBacSi ? lich.nguoiKham.hoTen : lich.bacSi.hoTen
  const phu = [
    laBacSi ? `${lich.nguoiKham.tuoi} tuổi` : lich.bacSi.tenChuyenKhoa,
    NHAN_LOAI[lich.loai],
    !laBacSi && lich.nguoiKham.hoTen !== toi.hoTen && `cho ${lich.nguoiKham.hoTen}`,
  ].filter(Boolean).join(' · ')

  return (
    <Link to={`/lich-hen/${lich.id}`} className="theLich">
      <span className="chuCai" aria-hidden="true">{chuTat(ten)}</span>
      <span className="ai"><b>{ten}</b><small>{phu}</small></span>
      <span className="di"><BieuTuong ten="next" co={20} /></span>
      <span className="ke" />
      <span className="luc">
        <span className="ngay"><BieuTuong ten="cal" co={18} />{thuNgay(lich.thoiGianBatDau)}</span>
        <span className="gio"><BieuTuong ten="time" co={18} />{gio(lich.thoiGianBatDau)} – {gio(lich.thoiGianKetThuc)}</span>
      </span>
      <NhanTrangThai trangThai={lich.trangThai} />
    </Link>
  )
}
