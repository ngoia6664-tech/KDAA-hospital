// Nút của bệnh nhân trên trang chi tiết lịch: hủy (kèm số tiền hoàn) và đánh giá.
import { useState, type FormEvent } from 'react'
import { api, type LoiApi } from '../shared/api/index.ts'
import { tien } from '../shared/dinhDang.ts'
import { SDT_PHONG_KHAM, type ChiTietLich } from '../shared/kieu.ts'
import { BieuTuong, DangTai, HopThoai, Loi, useTai } from '../shared/thanhPhan.tsx'

function HopHuy({ id, dong, xong }: { id: number; dong: () => void; xong: () => void }) {
  const { duLieu, loi, taiLai } = useTai(() => api.xemTruocHuy(id))
  const [lyDo, datLyDo] = useState('')
  const [loiGui, datLoiGui] = useState<string>()
  const [dangGui, datDangGui] = useState(false)

  async function huy(e: FormEvent) {
    e.preventDefault()
    datDangGui(true)
    datLoiGui(undefined)
    try {
      await api.huyLich(id, lyDo.trim())
      xong()
    } catch (err) {
      const l = err as LoiApi
      if (l.maLoi === 'TRANG_THAI_DA_DOI') xong()
      datLoiGui(l.thongBao)
      datDangGui(false)
    }
  }

  return (
    <HopThoai ten="Hủy lịch hẹn" dong={dong}>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      <form onSubmit={huy}>
        {duLieu && (
          <p className="canhbao">
            {duLieu.daThanhToan
              ? <>Bạn được hoàn <b>{tien(duLieu.soTienHoan)}</b> ({duLieu.tiLe * 100}%).</>
              : 'Lịch chưa thanh toán nên không có khoản hoàn.'}
          </p>
        )}
        <label>Lý do hủy<textarea rows={3} required value={lyDo} onChange={(e) => datLyDo(e.target.value)} /></label>
        {loiGui && <Loi thongBao={loiGui} />}
        <div className="hang">
          <button type="button" onClick={dong}>Giữ lịch</button>
          <button className="nguy" disabled={!duLieu || !lyDo.trim() || dangGui}>{dangGui ? 'Đang hủy…' : 'Xác nhận hủy'}</button>
        </div>
      </form>
    </HopThoai>
  )
}

function FormDanhGia({ id, xong }: { id: number; xong: () => void }) {
  const [soSao, datSoSao] = useState(0)
  const [nhanXet, datNhanXet] = useState('')
  const [loi, datLoi] = useState<string>()
  const [dangGui, datDangGui] = useState(false)

  async function gui(e: FormEvent) {
    e.preventDefault()
    datDangGui(true)
    datLoi(undefined)
    try {
      await api.danhGiaLich(id, soSao, nhanXet)
      xong()
    } catch (err) {
      const l = err as LoiApi
      if (l.maLoi === 'DA_DANH_GIA' || l.maLoi === 'TRANG_THAI_DA_DOI') xong()
      datLoi(l.thongBao)
      datDangGui(false)
    }
  }

  return (
    <form className="hop" onSubmit={gui}>
      <h2>Đánh giá bác sĩ</h2>
      <fieldset className="luoi">
        <legend>Số sao</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="chip"><input type="radio" name="soSao" required checked={soSao === n} onChange={() => datSoSao(n)} /> {n} <span className="saoNho"><BieuTuong ten="star" co={18} /></span><span className="chiDoc">sao</span></label>
        ))}
      </fieldset>
      <label>Nhận xét (không bắt buộc)<textarea rows={3} maxLength={1000} value={nhanXet} onChange={(e) => datNhanXet(e.target.value)} /></label>
      {loi && <Loi thongBao={loi} />}
      <button className="chinh" disabled={!soSao || dangGui}>Gửi đánh giá</button>
    </form>
  )
}

export function ThaoTacBenhNhan({ lich, taiLai }: { lich: ChiTietLich; taiLai: () => void }) {
  const [moHuy, datMoHuy] = useState(false)
  const huyDuoc = lich.trangThai === 'CHO_XAC_NHAN' || lich.trangThai === 'DA_XAC_NHAN' || lich.trangThai === 'TU_CHOI'

  return (
    <>
      {huyDuoc && <p><button type="button" className="nguy" onClick={() => datMoHuy(true)}>Hủy lịch</button></p>}
      {(lich.trangThai === 'DANG_DEN' || lich.trangThai === 'DANG_KHAM') && (
        <p className="hop">Lịch đang diễn ra nên không hủy trên ứng dụng được. Cần hỗ trợ, gọi phòng khám: <a className="lienKet" href={`tel:${SDT_PHONG_KHAM}`}>{SDT_PHONG_KHAM}</a></p>
      )}
      {moHuy && huyDuoc && <HopHuy id={lich.id} dong={() => datMoHuy(false)} xong={() => { datMoHuy(false); taiLai() }} />}
      {lich.trangThai === 'HOAN_THANH' && !lich.danhGia && <FormDanhGia id={lich.id} xong={taiLai} />}
    </>
  )
}
