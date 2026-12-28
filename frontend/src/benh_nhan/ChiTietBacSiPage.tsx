// Giới thiệu, đánh giá và nút đặt lịch với một bác sĩ.
import { Link, useParams } from 'react-router-dom'
import { api } from '../shared/api/index.ts'
import { ngay } from '../shared/dinhDang.ts'
import { BieuTuong, DangTai, Loi, Sao, Trong, useTai } from '../shared/thanhPhan.tsx'
import { ThongTinBS } from './TimBacSiPage.tsx'

export function ChiTietBacSiPage() {
  const id = Number(useParams().id)
  const { duLieu: bs, loi, taiLai } = useTai(() => api.layChiTietBacSi(id), [id])
  if (loi) return <Loi thongBao={loi} thuLai={taiLai} />
  if (!bs) return <DangTai />

  return (
    <>
      <Link to="/bac-si" className="quayLai"><BieuTuong ten="back" co={20} />Danh sách bác sĩ</Link>
      <h1>{bs.hoTen}</h1>
      <div className="hop">
        <ThongTinBS bs={bs} />
        {bs.gioiThieu && <p>{bs.gioiThieu}</p>}
      </div>
      <div className="loiVao">
        <Link to={`/dat-tu-van?bacSi=${bs.id}`} className="nut chinh"><BieuTuong ten="chat" co={20} />Đặt tư vấn trực tuyến</Link>
        <Link to={`/dat-kham?bacSi=${bs.id}`} className="nut"><BieuTuong ten="bag" co={20} />Đặt khám tại nhà</Link>
      </div>
      <h2>Đánh giá</h2>
      {bs.danhGia.length === 0 && <Trong chu="Chưa có đánh giá" icon="star" />}
      {bs.danhGia.map((d, i) => (
        <div key={i} className="hop">
          <div className="dongSao"><Sao so={d.soSao} /><small>{ngay(d.ngay)}</small></div>
          {d.nhanXet && <p>{d.nhanXet}</p>}
        </div>
      ))}
    </>
  )
}
