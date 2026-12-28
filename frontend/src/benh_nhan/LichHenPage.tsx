// Lịch hẹn của tôi, lọc theo trạng thái (giữ trong URL để nút quay lại nhớ tab).
import { useSearchParams } from 'react-router-dom'
import { api } from '../shared/api/index.ts'
import { useKhiCoThongBao } from '../shared/kenh.ts'
import { NHAN_TRANG_THAI, type TrangThaiLich } from '../shared/kieu.ts'
import { TheLich } from '../shared/theLich.tsx'
import { DangTai, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'

export function LichHenPage() {
  const [loc, datLoc] = useSearchParams()
  const chon = loc.get('trangThai') ?? ''
  const { duLieu, loi, taiLai } = useTai(() => api.layLichHen())
  useKhiCoThongBao(taiLai)
  const ds = duLieu?.filter((l) => !chon || l.trangThai === chon)
  const tab: [string, string][] = [['', 'Tất cả'], ...Object.entries(NHAN_TRANG_THAI) as [TrangThaiLich, string][]]

  return (
    <>
      <h1>Lịch hẹn của tôi</h1>
      <div className="luoi boLoc" role="group" aria-label="Lọc theo trạng thái">
        {tab.map(([ma, ten]) => (
          <button key={ma} type="button" className={chon === ma ? 'chon' : ''} aria-pressed={chon === ma}
            onClick={() => datLoc(ma ? { trangThai: ma } : {}, { replace: true })}>{ten}</button>
        ))}
      </div>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {ds?.length === 0 && <Trong chu="Không có lịch hẹn nào" icon="cal" />}
      {ds?.map((l) => <TheLich key={l.id} lich={l} />)}
    </>
  )
}
