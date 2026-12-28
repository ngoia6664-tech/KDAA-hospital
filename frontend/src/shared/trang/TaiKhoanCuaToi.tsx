// Thông tin người đăng nhập, đổi mật khẩu, đăng xuất.
import { useState, type FormEvent } from 'react'
import { api, type LoiApi } from '../api/index.ts'
import { NHAN_VAI_TRO } from '../kieu.ts'
import { usePhien } from '../phien.tsx'
import { BieuTuong, ChuCai, Loi } from '../thanhPhan.tsx'

export function TaiKhoanCuaToi() {
  const { nguoiDung, dangXuat } = usePhien()
  const [loi, datLoi] = useState<string>()
  const [xong, datXong] = useState(false)
  const [dangGui, datDangGui] = useState(false)

  async function doi(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const o = new FormData(form)
    datLoi(undefined)
    datXong(false)
    datDangGui(true)
    try {
      await api.doiMatKhau(String(o.get('cu')), String(o.get('moi')))
      form.reset()
      datXong(true)
    } catch (err) {
      datLoi((err as LoiApi).thongBao)
    } finally {
      datDangGui(false)
    }
  }

  return (
    <>
      <h1>Tài khoản</h1>
      <div className="hop">
        <div className="bs">
          <ChuCai ten={nguoiDung!.hoTen} />
          <span><b>{nguoiDung!.hoTen}</b><small>{NHAN_VAI_TRO[nguoiDung!.vaiTro]}</small></span>
        </div>
        <p className="dongIcon"><BieuTuong ten="phone" co={20} />{nguoiDung!.soDienThoai}</p>
        <p className="dongIcon"><BieuTuong ten="mail" co={20} />{nguoiDung!.email}</p>
      </div>
      <form className="hop" onSubmit={doi}>
        <h2>Đổi mật khẩu</h2>
        <label>Mật khẩu cũ<input name="cu" type="password" required autoComplete="current-password" /></label>
        <label>Mật khẩu mới (từ 6 ký tự)<input name="moi" type="password" required minLength={6} autoComplete="new-password" /></label>
        {loi && <Loi thongBao={loi} />}
        {xong && <p className="tot" role="status">Đã đổi mật khẩu.</p>}
        <button className="chinh" disabled={dangGui}>Đổi mật khẩu</button>
      </form>
      <button type="button" onClick={dangXuat}><BieuTuong ten="logout" co={20} />Đăng xuất</button>
    </>
  )
}
