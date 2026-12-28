// Khung chung sau đăng nhập: thanh trên có chuông, điều hướng dưới (điện thoại) hoặc bên trái (máy tính).
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api } from './api/index.ts'
import { chuTat } from './dinhDang.ts'
import { kenh, useKhiCoThongBao } from './kenh.ts'
import type { VaiTro } from './kieu.ts'
import { usePhien } from './phien.tsx'
import { BieuTuong, useTai } from './thanhPhan.tsx'

// Tối đa 5 mục để vừa màn 360px. Bệnh nhân có 4 mục: vào Tài khoản qua avatar (máy tính) hoặc trang Hồ sơ.
type Muc = [duong: string, ten: string, icon: string]
const MENU: Record<VaiTro, Muc[]> = {
  BENH_NHAN: [['/', 'Trang chủ', 'home'], ['/bac-si', 'Bác sĩ', 'doc'], ['/lich-hen', 'Lịch hẹn', 'cal'], ['/ho-so', 'Hồ sơ', 'user']],
  BAC_SI: [['/', 'Chờ xác nhận', 'check'], ['/lich-hen', 'Lịch hẹn', 'cal'], ['/lich-ranh', 'Lịch rảnh', 'time'], ['/thong-tin', 'Liên hệ', 'phone'], ['/tai-khoan', 'Tài khoản', 'user']],
  QUAN_TRI: [['/', 'Thống kê', 'chart'], ['/quan-tri/lich-hen', 'Lịch hẹn', 'cal'], ['/quan-tri/tai-khoan', 'Người dùng', 'users'], ['/quan-tri/chuyen-khoa', 'Danh mục', 'file'], ['/tai-khoan', 'Cá nhân', 'user']],
}
const CHUA_DUYET: Muc[] = [['/', 'Hồ sơ', 'file'], ['/tai-khoan', 'Tài khoản', 'user']]
// Tên trên header máy tính cho những trang không nằm trong menu.
const TRANG_KHAC: Muc[] = [['/dat-tu-van', 'Đặt tư vấn', ''], ['/dat-kham', 'Đặt khám tại nhà', ''], ['/bang-gia', 'Bảng giá', ''], ['/thong-bao', 'Thông báo', ''], ['/tai-khoan', 'Tài khoản', '']]
const DANH_MUC = ['/quan-tri/chuyen-khoa', '/quan-tri/dich-vu', '/quan-tri/khu-vuc']

export function KhungApp() {
  const nguoiDung = usePhien().nguoiDung!
  const { pathname, key, state } = useLocation()
  const chuyen = useNavigate()
  // Tải lại số chưa đọc khi đổi trang và khi socket báo có thông báo mới.
  const { duLieu, taiLai } = useTai(() => api.layThongBao(), [key, nguoiDung.id])
  useKhiCoThongBao(taiLai)
  // Khung này chỉ tồn tại khi đã đăng nhập: rời nó (hết phiên, bị khóa) thì ngắt socket.
  useEffect(() => () => kenh.ngat(), [])
  const chuaDoc = duLieu?.filter((t) => !t.daDoc).length ?? 0
  const chuaDuyet = nguoiDung.bacSi !== null && nguoiDung.bacSi.trangThaiDuyet !== 'DA_DUYET'
  const menu = chuaDuyet ? CHUA_DUYET : MENU[nguoiDung.vaiTro]
  const trongDanhMuc = DANH_MUC.includes(pathname)
  const tenTrang = trongDanhMuc ? 'Danh mục'
    : [...menu, ...TRANG_KHAC].find(([d]) => pathname === d || (d !== '/' && pathname.startsWith(d + '/')))?.[1]
  const hieu = <Link to="/" className="hieu"><BieuTuong ten="logo" co={28} />KDAA Hospital</Link>

  // Trang không nằm trong menu là trang con: thay logo trên thanh bằng nút quay lại.
  const trangCon = !trongDanhMuc && !menu.some(([d]) => d === pathname)
  const quayLai = () => {
    // Vừa đặt xong: lùi một bước sẽ rơi lại vào form đặt lịch, nên về danh sách.
    if ((state as { moiDat?: boolean } | null)?.moiDat) return chuyen('/lich-hen')
    if (window.history.state?.idx > 0) return chuyen(-1)
    // Mở thẳng từ link (không có lịch sử): về trang cha.
    const cha = pathname.slice(0, pathname.lastIndexOf('/')) || '/'
    chuyen(cha === '/lich-hen' && nguoiDung.vaiTro === 'QUAN_TRI' ? '/quan-tri/lich-hen' : cha, { replace: true })
  }

  return (
    <div className="khung">
      <div className="ben">
        {hieu}
        <nav className="menu" aria-label="Điều hướng chính">
          {menu.map(([duong, ten, icon]) => (
            <NavLink key={duong} to={duong} end={duong === '/'}
              className={({ isActive }) => (isActive || (trongDanhMuc && duong === DANH_MUC[0]) ? 'active' : '')}>
              <BieuTuong ten={icon} />{ten}
            </NavLink>
          ))}
        </nav>
        <img className="tranh" src="/art/phong-kham.svg" alt="" width="250" height="216" />
      </div>
      <header className="dau">
        {trangCon ? <button type="button" className="quayLai" onClick={quayLai}><BieuTuong ten="back" co={20} />Quay lại</button> : hieu}
        <span className="tenTrang">{tenTrang}</span>
        <Link to="/thong-bao" className="chuong" aria-label={`Thông báo, ${chuaDoc} chưa đọc`}>
          <BieuTuong ten="bell" co={22} />
          {chuaDoc > 0 && <b aria-hidden="true">{chuaDoc}</b>}
        </Link>
        <Link to="/tai-khoan" className="toi" aria-label={`Tài khoản của ${nguoiDung.hoTen}`}>
          <span className="chuCai" aria-hidden="true">{chuTat(nguoiDung.hoTen)}</span>
          <span>{nguoiDung.hoTen}</span>
        </Link>
      </header>
      <main>
        {trongDanhMuc && (
          <nav className="luoi" aria-label="Danh mục">
            {['Chuyên khoa', 'Dịch vụ', 'Khu vực'].map((ten, i) => <NavLink key={ten} to={DANH_MUC[i]} className="chip">{ten}</NavLink>)}
          </nav>
        )}
        <Outlet />
      </main>
    </div>
  )
}
