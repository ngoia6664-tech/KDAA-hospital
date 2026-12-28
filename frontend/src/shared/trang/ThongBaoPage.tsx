// Danh sách thông báo; bấm vào thì đánh dấu đã đọc và mở liên kết.
import { useNavigate } from 'react-router-dom'
import { api } from '../api/index.ts'
import { ngayGio } from '../dinhDang.ts'
import { useKhiCoThongBao } from '../kenh.ts'
import type { ThongBao } from '../kieu.ts'
import { BieuTuong, DangTai, Loi, Trong, useTai } from '../thanhPhan.tsx'

export function ThongBaoPage() {
  const { duLieu, loi, taiLai } = useTai(() => api.layThongBao())
  const chuyenHuong = useNavigate()
  useKhiCoThongBao(taiLai)
  // Điều hướng lại chính trang này để chuông đếm lại.
  const docHet = () => api.docTatCaThongBao().catch(() => {}).then(() => { taiLai(); chuyenHuong('/thong-bao', { replace: true }) })

  async function mo(t: ThongBao) {
    // Đánh dấu đã đọc thất bại thì vẫn mở trang, lần sau đánh dấu lại.
    if (!t.daDoc) await api.docThongBao(t.id).catch(() => {})
    if (t.lienKet) chuyenHuong(t.lienKet)
    else taiLai()
  }

  return (
    <>
      <h1>Thông báo</h1>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {duLieu?.length === 0 && <Trong chu="Chưa có thông báo" icon="bell" />}
      {duLieu?.some((t) => !t.daDoc) && (
        <p><button type="button" onClick={docHet}><BieuTuong ten="check" co={20} />Đánh dấu đã đọc tất cả</button></p>
      )}
      {duLieu?.map((t) => (
        <button key={t.id} type="button" className={`the theTin ${t.daDoc ? '' : 'moi'}`} onClick={() => mo(t)}>
          <span className="tron"><BieuTuong ten="bell" co={20} /></span>
          <span>{t.noiDung}<small>{ngayGio(t.thoiGian)}{t.daDoc ? '' : ' · Chưa đọc'}</small></span>
        </button>
      ))}
    </>
  )
}
