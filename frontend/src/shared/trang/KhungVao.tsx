// Khung đăng nhập, đăng ký: cùng logo, tranh và màu với khung sau đăng nhập.
import type { ReactNode } from 'react'
import { BieuTuong } from '../thanhPhan.tsx'

export const KhungVao = ({ children }: { children: ReactNode }) => (
  <div className="vao">
    <div className="vaoBen">
      <span className="hieu"><BieuTuong ten="logo" co={32} />TADA Hospital</span>
      <img src="/art/phong-kham.svg" alt="" width="250" height="216" />
    </div>
    <main>{children}</main>
  </div>
)
