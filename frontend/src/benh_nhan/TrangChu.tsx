// Trang chủ bệnh nhân: hai lối đặt lịch, dải 115 và lịch sắp tới.
import { Link } from 'react-router-dom'
import { api } from '../shared/api/index.ts'
import { useKhiCoThongBao } from '../shared/kenh.ts'
import { tien } from '../shared/dinhDang.ts'
import type { LoaiLich } from '../shared/kieu.ts'
import { usePhien } from '../shared/phien.tsx'
import { TheLich } from '../shared/theLich.tsx'
import { BieuTuong, DangTai, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'

const DICH_VU: [LoaiLich, duong: string, lop: string, ten: string][] = [
  ['TU_VAN', '/dat-tu-van', 'tu-van', 'Tư vấn trực tuyến'],
  ['TAI_NHA', '/dat-kham', 'tai-nha', 'Khám tại nhà'],
]

export function TrangChu() {
  const { hoTen } = usePhien().nguoiDung!
  // Lỗi tải giá không chặn đặt lịch: thẻ vẫn bấm được, chỉ thiếu dòng giá.
  const dichVu = useTai(() => api.layDichVu()).duLieu
  const { duLieu, loi, taiLai } = useTai(() => api.layLichHen())
  useKhiCoThongBao(taiLai)
  const bayGio = new Date().toISOString()
  // API trả giờ mới nhất trước; đảo lại để lịch gần nhất lên đầu.
  const sapToi = duLieu?.filter((l) =>
    l.trangThai === 'DANG_DEN' || l.trangThai === 'DANG_KHAM'
    || ((l.trangThai === 'CHO_XAC_NHAN' || l.trangThai === 'DA_XAC_NHAN') && l.thoiGianKetThuc > bayGio),
  ).reverse().slice(0, 1)

  // Mỗi chuyên khoa có một giá riêng: khác nhau thì ghi "từ" mức thấp nhất.
  function gia(loai: LoaiLich) {
    const ds = dichVu?.filter((d) => d.loai === loai && d.dangApDung)
    if (!ds?.length) return null
    const re = ds.reduce((a, b) => (b.gia < a.gia ? b : a))
    return <span>{re.thoiLuongPhut} phút · {ds.some((d) => d.gia !== re.gia) && 'từ '}<b>{tien(re.gia)}</b></span>
  }

  return (
    <div className="trangChu">
      <p className="loiChao">Xin chào, {hoTen}!</p>
      <h1>Hôm nay bạn thấy thế nào?</h1>
      <div className="dsDichVu">
        {DICH_VU.map(([loai, duong, lop, ten]) => (
          <Link key={loai} to={duong} className={`dichVu ${lop}`}>
            <img src={`/art/${lop}.svg`} alt="" width="120" height="112" />
            <span className="chu"><h2>{ten}</h2>{gia(loai)}</span>
            <span className="di"><BieuTuong ten="next" co={22} /></span>
          </Link>
        ))}
      </div>
      <Link to="/bang-gia" className="lienKet">Xem bảng giá dịch vụ<BieuTuong ten="next" co={16} /></Link>
      <a className="capCuu" href="tel:115"><BieuTuong ten="phone" co={20} /><span>Trường hợp khẩn cấp, gọi <b>115</b></span></a>
      <div className="dauNhom">
        <h2>Lịch hẹn sắp tới</h2>
        <Link to="/lich-hen">Xem tất cả<BieuTuong ten="next" co={16} /></Link>
      </div>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {sapToi?.length === 0 && <Trong chu="Chưa có lịch sắp tới" icon="cal" />}
      {sapToi?.map((l) => <TheLich key={l.id} lich={l} />)}
    </div>
  )
}
