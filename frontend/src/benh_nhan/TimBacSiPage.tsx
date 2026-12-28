// Tìm bác sĩ theo chuyên khoa; TheBacSi dùng lại ở bước chọn bác sĩ.
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../shared/api/index.ts'
import type { BacSi } from '../shared/kieu.ts'
import { BieuTuong, ChuCai, DangTai, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'

export const ThongTinBS = ({ bs }: { bs: BacSi }) => (
  <span className="bs">
    <ChuCai ten={bs.hoTen} />
    <span>
      <b>{bs.hoTen}</b>
      <small>{bs.tenChuyenKhoa} · {bs.soNamKinhNghiem} năm kinh nghiệm</small>
      <small className="diem">
        {bs.soDanhGia ? <><BieuTuong ten="star" co={16} />{bs.diemDanhGia.toLocaleString('vi-VN')} ({bs.soDanhGia} đánh giá)</> : 'Chưa có đánh giá'}
      </small>
    </span>
  </span>
)

export function TimBacSiPage() {
  const [loc, datLoc] = useSearchParams()
  const chon = Number(loc.get('ck')) || 0
  const ck = useTai(() => api.layChuyenKhoa())
  const { duLieu, loi, taiLai } = useTai(() => api.layBacSi())
  const ds = duLieu?.filter((b) => !chon || b.chuyenKhoaId === chon)

  return (
    <>
      <h1>Tìm bác sĩ</h1>
      {ck.loi && <Loi thongBao={ck.loi} thuLai={ck.taiLai} />}
      <div className="luoi boLoc" role="group" aria-label="Chuyên khoa">
        {[{ id: 0, ten: 'Tất cả' }, ...ck.duLieu ?? []].map((c) => (
          <button key={c.id} type="button" className={chon === c.id ? 'chon' : ''} aria-pressed={chon === c.id}
            onClick={() => datLoc(c.id ? { ck: String(c.id) } : {}, { replace: true })}>{c.ten}</button>
        ))}
      </div>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {ds?.length === 0 && <Trong chu="Chưa có bác sĩ chuyên khoa này" icon="doc" />}
      <div className="dsThe">
        {ds?.map((b) => <Link key={b.id} to={`/bac-si/${b.id}`} className="the theBacSi"><ThongTinBS bs={b} /><BieuTuong ten="next" co={20} /></Link>)}
      </div>
    </>
  )
}
