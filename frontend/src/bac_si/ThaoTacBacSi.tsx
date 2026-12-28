// Nút của bác sĩ cho một lịch hẹn: xác nhận, từ chối, đang đến, đang khám, ghi kết quả.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, type LoiApi } from '../shared/api/index.ts'
import type { ChiTietLich } from '../shared/kieu.ts'
import { denNgayHen, ngay } from '../shared/dinhDang.ts'
import { BieuTuong, HopThoai, Loi } from '../shared/thanhPhan.tsx'

/** TU_VAN chỉ ghi được kết quả khi đã đến giờ; TAI_NHA khi đang khám. */
export const ghiDuoc = (l: ChiTietLich) =>
  l.loai === 'TU_VAN' ? l.trangThai === 'DA_XAC_NHAN' && Date.now() >= Date.parse(l.thoiGianBatDau) : l.trangThai === 'DANG_KHAM'

export function ThaoTacBacSi({ lich, taiLai }: { lich: ChiTietLich; taiLai: () => void }) {
  const [linkMeet, datLinkMeet] = useState('')
  const [moTuChoi, datMoTuChoi] = useState(false)
  const [lyDo, datLyDo] = useState('')
  const [loi, datLoi] = useState<string>()
  const [dangGui, datDangGui] = useState(false)
  const khoa = useRef(false)
  const moKhoa = () => { khoa.current = false; datDangGui(false) }
  // Gửi xong vẫn khóa đến khi lịch mới về, để không bấm lại nút cũ.
  useEffect(moKhoa, [lich.trangThai])

  async function lam(goi: () => Promise<unknown>) {
    if (khoa.current) return
    khoa.current = true
    datDangGui(true)
    datLoi(undefined)
    try {
      await goi()
      datMoTuChoi(false)
      taiLai()
    } catch (err) {
      const l = err as LoiApi
      datLoi(l.thongBao)
      if (l.maLoi === 'TRANG_THAI_DA_DOI') { datMoTuChoi(false); taiLai() }
      moKhoa()
    }
  }

  const { id, loai, trangThai } = lich
  const tuVan = loai === 'TU_VAN'
  const denNgay = denNgayHen(lich.thoiGianBatDau)
  const meet = lich.lienHeBacSi?.linkMeet

  return (
    <>
      {loi && !moTuChoi && <Loi thongBao={loi} />}
      {trangThai === 'CHO_XAC_NHAN' && (
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); lam(() => api.xacNhanLich(id, linkMeet.trim() || undefined)) }}>
          {tuVan && (
            <label>Link Google Meet (để trống dùng link mặc định)
              <input type="url" pattern="https://.*" title="Link bắt đầu bằng https://" placeholder="https://meet.google.com/…" value={linkMeet} onChange={(e) => datLinkMeet(e.target.value)} />
            </label>
          )}
          <div className="hang">
            <button type="button" className="nguy" disabled={dangGui} onClick={() => { datLoi(undefined); datMoTuChoi(true) }}>Từ chối</button>
            <button className="chinh" disabled={dangGui}>Xác nhận</button>
          </div>
        </form>
      )}
      {!tuVan && !denNgay && (trangThai === 'DA_XAC_NHAN' || trangThai === 'DANG_DEN') && <p className="hop">Bấm “Đang đến” được từ ngày hẹn, {ngay(lich.thoiGianBatDau)}.</p>}
      {!tuVan && denNgay && trangThai === 'DA_XAC_NHAN' && <p><button type="button" className="chinh" disabled={dangGui} onClick={() => lam(() => api.dangDen(id))}><BieuTuong ten="pin" co={20} />Đang đến</button></p>}
      {denNgay && trangThai === 'DANG_DEN' && <p><button type="button" className="chinh" disabled={dangGui} onClick={() => lam(() => api.dangKham(id))}><BieuTuong ten="doc" co={20} />Đang khám</button></p>}
      {meet?.startsWith('https://') && <p><a className="nut" href={meet} target="_blank" rel="noreferrer"><BieuTuong ten="up" co={18} />Mở Google Meet</a></p>}
      {ghiDuoc(lich) && <p><Link className="nut chinh" to={`/lich-hen/${id}/ket-qua`}><BieuTuong ten="edit" co={20} />Ghi kết quả</Link></p>}
      {tuVan && trangThai === 'DA_XAC_NHAN' && !ghiDuoc(lich) && <p className="hop">Ghi kết quả được từ giờ hẹn.</p>}
      {moTuChoi && trangThai === 'CHO_XAC_NHAN' && (
        <HopThoai ten={`Từ chối lịch #${id}`} dong={() => datMoTuChoi(false)}>
          <form onSubmit={(e) => { e.preventDefault(); lam(() => api.tuChoiLich(id, lyDo.trim())) }}>
            <label>Lý do từ chối<textarea rows={3} required value={lyDo} onChange={(e) => datLyDo(e.target.value)} /></label>
            {loi && <Loi thongBao={loi} />}
            <div className="hang">
              <button type="button" onClick={() => datMoTuChoi(false)}>Quay lại</button>
              <button className="nguy" disabled={!lyDo.trim() || dangGui}>{dangGui ? 'Đang gửi…' : 'Xác nhận từ chối'}</button>
            </div>
          </form>
        </HopThoai>
      )}
    </>
  )
}
