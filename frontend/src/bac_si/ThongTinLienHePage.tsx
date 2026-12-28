// Bác sĩ sửa giới thiệu, Zalo và link Meet mặc định.
import { useRef, useState, type FormEvent } from 'react'
import { api, type LoiApi } from '../shared/api/index.ts'
import { usePhien } from '../shared/phien.tsx'
import { Loi } from '../shared/thanhPhan.tsx'

export function ThongTinLienHePage() {
  const { nguoiDung, taiLai } = usePhien()
  const bs = nguoiDung!.bacSi!
  const [loi, datLoi] = useState<string>()
  const [daLuu, datDaLuu] = useState(false)
  const [dangGui, datDangGui] = useState(false)
  const khoa = useRef(false)

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (khoa.current) return
    const o = new FormData(e.currentTarget)
    const chu = (k: string) => String(o.get(k) ?? '').trim() || null
    khoa.current = true
    datDangGui(true)
    datLoi(undefined)
    datDaLuu(false)
    try {
      await api.suaThongTinBacSi({ gioiThieu: chu('gioiThieu'), zalo: chu('zalo'), linkMeet: chu('linkMeet') })
      datDaLuu(true)
      taiLai()
    } catch (err) {
      datLoi((err as LoiApi).thongBao)
    } finally {
      khoa.current = false
      datDangGui(false)
    }
  }

  return (
    <>
      <h1>Thông tin liên hệ</h1>
      <form className="hop" onSubmit={gui} onChange={() => datDaLuu(false)}>
        <label>Giới thiệu<textarea name="gioiThieu" rows={5} defaultValue={bs.gioiThieu ?? ''} /></label>
        <label>Số Zalo<input name="zalo" type="tel" maxLength={20} defaultValue={bs.zalo ?? ''} /></label>
        <label>Link Google Meet mặc định<input name="linkMeet" type="url" pattern="https://.*" title="Link bắt đầu bằng https://" maxLength={255} defaultValue={bs.linkMeet ?? ''} /></label>
        {loi && <Loi thongBao={loi} />}
        {daLuu && <p className="thanhCong" role="status">Đã lưu.</p>}
        <button className="chinh" disabled={dangGui}>{dangGui ? 'Đang lưu…' : 'Lưu'}</button>
      </form>
    </>
  )
}
