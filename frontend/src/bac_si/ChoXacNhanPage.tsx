// Lịch chờ bác sĩ xác nhận. Danh sách không có triệu chứng, địa chỉ nên mỗi thẻ tự tải chi tiết.
import { Link } from 'react-router-dom'
import { api } from '../shared/api/index.ts'
import { ngayGio } from '../shared/dinhDang.ts'
import { useKhiCoThongBao } from '../shared/kenh.ts'
import { NHAN_GIOI_TINH, NHAN_LOAI, type LichHen } from '../shared/kieu.ts'
import { NhanTrangThai } from '../shared/theLich.tsx'
import { ChuCai, DangTai, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'
import { ThaoTacBacSi } from './ThaoTacBacSi.tsx'

function TheChoXacNhan({ lich }: { lich: LichHen }) {
  const { duLieu: ct, loi, taiLai } = useTai(() => api.layChiTietLich(lich.id), [lich.id])
  const { hoTen, tuoi, gioiTinh } = lich.nguoiKham
  return (
    <article className="hop" aria-label={`Lịch hẹn #${lich.id}`}>
      <span role="status"><NhanTrangThai trangThai={ct?.trangThai ?? lich.trangThai} /></span>
      <h2>{ngayGio(lich.thoiGianBatDau)}</h2>
      <div className="bs">
        <ChuCai ten={hoTen} />
        <span><b>{hoTen}</b><small>{tuoi} tuổi, {NHAN_GIOI_TINH[gioiTinh]} · {NHAN_LOAI[lich.loai]}</small></span>
      </div>
      <p><Link to={`/lich-hen/${lich.id}`} className="lienKet">Xem lịch #{lich.id}</Link></p>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!ct && !loi && <DangTai />}
      {ct && (
        <>
          <dl>
            <div><dt>Triệu chứng</dt><dd>{ct.trieuChung ?? 'Không ghi'}</dd></div>
            {ct.diaChi && <div><dt>Địa chỉ</dt><dd>{ct.diaChi}, {ct.khuVuc?.tenQuan}</dd></div>}
            {ct.tienSuBenh && <div><dt>Tiền sử bệnh</dt><dd>{ct.tienSuBenh}</dd></div>}
            {ct.diUng && <div><dt>Dị ứng</dt><dd>{ct.diUng}</dd></div>}
          </dl>
          {/* Xử lý xong thì ẩn nút, để nút "Đang đến" không hiện ngay chỗ vừa bấm. */}
          {ct.trangThai === 'CHO_XAC_NHAN' && <ThaoTacBacSi lich={ct} taiLai={taiLai} />}
        </>
      )}
    </article>
  )
}

export function ChoXacNhanPage() {
  const { duLieu, loi, taiLai } = useTai(() => api.layLichHen({ trangThai: 'CHO_XAC_NHAN' }))
  useKhiCoThongBao(taiLai)
  return (
    <>
      <h1>Lịch chờ xác nhận</h1>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {duLieu?.length === 0 && <Trong chu="Không có lịch nào chờ xác nhận" icon="check" />}
      {/* API trả giờ mới nhất trước; bác sĩ cần lịch gần nhất trước. */}
      <div className="dsThe">{duLieu && [...duLieu].reverse().map((l) => <TheChoXacNhan key={l.id} lich={l} />)}</div>
    </>
  )
}
