// Đăng nhập, có nút điền sẵn tài khoản mẫu.
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, type LoiApi } from '../api/index.ts'
import { usePhien } from '../phien.tsx'
import { Loi } from '../thanhPhan.tsx'
import { KhungVao } from './KhungVao.tsx'

const MAU = [
  ['0900000011', 'Bệnh nhân'], ['0900000002', 'Bác sĩ'], ['0900000001', 'Quản trị'], ['0900000006', 'Bác sĩ chờ duyệt'],
]

export function DangNhap() {
  const { vao, nhac } = usePhien()
  const [soDienThoai, datSo] = useState('')
  const [matKhau, datMatKhau] = useState('')
  const [loi, datLoi] = useState(nhac)
  const [dangGui, datDangGui] = useState(false)

  async function gui(e: FormEvent) {
    e.preventDefault()
    datDangGui(true)
    datLoi(null)
    try {
      vao(await api.dangNhap(soDienThoai.trim(), matKhau))
    } catch (err) {
      datLoi((err as LoiApi).thongBao)
      datDangGui(false)
    }
  }

  return (
    <KhungVao>
      <h1>Đăng nhập</h1>
      <form className="hop" onSubmit={gui}>
        <label>Số điện thoại
          <input type="tel" inputMode="numeric" autoComplete="username" required value={soDienThoai} onChange={(e) => datSo(e.target.value)} />
        </label>
        <label>Mật khẩu
          <input type="password" autoComplete="current-password" required value={matKhau} onChange={(e) => datMatKhau(e.target.value)} />
        </label>
        {loi && <Loi thongBao={loi} />}
        <button className="chinh" disabled={dangGui}>{dangGui ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
      <p>Chưa có tài khoản? <Link to="/dang-ky" className="lienKet">Đăng ký</Link></p>
      <h2>Tài khoản mẫu</h2>
      <div className="luoi">
        {MAU.map(([so, ten]) => (
          <button key={so} type="button" onClick={() => { datSo(so); datMatKhau('123456') }}>{ten}</button>
        ))}
      </div>
    </KhungVao>
  )
}
