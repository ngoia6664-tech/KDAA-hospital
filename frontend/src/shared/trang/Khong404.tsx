// Trang không tìm thấy.
import { Link } from 'react-router-dom'
import { BieuTuong } from '../thanhPhan.tsx'

export const Khong404 = () => (
  <div className="khong404">
    <img src="/art/phong-kham.svg" alt="" width="250" height="216" />
    <h1>Không tìm thấy trang</h1>
    <p>Địa chỉ này không có hoặc bạn không được xem.</p>
    <Link to="/" className="nut chinh"><BieuTuong ten="home" co={20} />Về trang chủ</Link>
  </div>
)
