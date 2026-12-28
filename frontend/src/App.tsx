// Bảng route: mỗi vai trò chỉ có các route của mình, còn lại là 404.
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { KhungApp } from './shared/KhungApp.tsx'
import { usePhien } from './shared/phien.tsx'
import { DangTai, Loi } from './shared/thanhPhan.tsx'
import { ChatPage } from './shared/trang/ChatPage.tsx'
import { ChiTietLichPage } from './shared/trang/ChiTietLichPage.tsx'
import { DangKy } from './shared/trang/DangKy.tsx'
import { DangNhap } from './shared/trang/DangNhap.tsx'
import { Khong404 } from './shared/trang/Khong404.tsx'
import { TaiKhoanCuaToi } from './shared/trang/TaiKhoanCuaToi.tsx'
import { ThongBaoPage } from './shared/trang/ThongBaoPage.tsx'
import * as BN from './benh_nhan/trang.tsx'
import * as BS from './bac_si/trang.tsx'
import * as QT from './quan_tri/trang.tsx'

export default function App() {
  const { nguoiDung, dangTai, loi, taiLai } = usePhien()
  const viTri = useLocation()

  if (dangTai) return <DangTai />
  if (loi) return <main><Loi thongBao={loi} thuLai={taiLai} /></main>

  if (!nguoiDung) {
    return (
      <Routes>
        <Route path="/dang-nhap" element={<DangNhap />} />
        <Route path="/dang-ky" element={<DangKy />} />
        <Route path="*" element={<Navigate to="/dang-nhap" replace state={{ tu: viTri.pathname }} />} />
      </Routes>
    )
  }

  const chuaDuyet = nguoiDung.vaiTro === 'BAC_SI' && nguoiDung.bacSi?.trangThaiDuyet !== 'DA_DUYET'
  const veTrangTruoc = <Navigate to={(viTri.state as { tu?: string } | null)?.tu ?? '/'} replace />

  return (
    <Routes>
      <Route path="/dang-nhap" element={veTrangTruoc} />
      <Route path="/dang-ky" element={<Navigate to="/" replace />} />
      <Route element={<KhungApp />}>
        <Route path="/tai-khoan" element={<TaiKhoanCuaToi />} />
        <Route path="/thong-bao" element={<ThongBaoPage />} />

        {chuaDuyet ? (
          <>
            <Route path="/" element={<BS.TrangThaiHoSo />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <>
            <Route path="/lich-hen/:id" element={<ChiTietLichPage />} />
            {nguoiDung.vaiTro === 'BENH_NHAN' && (
              <>
                <Route path="/" element={<BN.TrangChu />} />
                <Route path="/ho-so" element={<BN.HoSoPage />} />
                <Route path="/bang-gia" element={<BN.BangGiaPage />} />
                <Route path="/bac-si" element={<BN.TimBacSiPage />} />
                <Route path="/bac-si/:id" element={<BN.ChiTietBacSiPage />} />
                <Route path="/dat-tu-van" element={<BN.DatLichTuVanPage />} />
                <Route path="/dat-kham" element={<BN.DatLichKhamPage />} />
                <Route path="/lich-hen" element={<BN.LichHenPage />} />
                <Route path="/lich-hen/:id/chat" element={<ChatPage />} />
              </>
            )}
            {nguoiDung.vaiTro === 'BAC_SI' && (
              <>
                <Route path="/" element={<BS.ChoXacNhanPage />} />
                <Route path="/lich-hen" element={<BS.LichCuaToiPage />} />
                <Route path="/lich-hen/:id/ket-qua" element={<BS.GhiKetQuaPage />} />
                <Route path="/lich-hen/:id/chat" element={<ChatPage />} />
                <Route path="/lich-ranh" element={<BS.LichRanhPage />} />
                <Route path="/thong-tin" element={<BS.ThongTinLienHePage />} />
              </>
            )}
            {nguoiDung.vaiTro === 'QUAN_TRI' && (
              <>
                <Route path="/" element={<QT.ThongKePage />} />
                <Route path="/quan-tri/tai-khoan" element={<QT.TaiKhoanPage />} />
                <Route path="/quan-tri/lich-hen" element={<QT.LichHenPage />} />
                <Route path="/quan-tri/chuyen-khoa" element={<QT.ChuyenKhoaPage />} />
                <Route path="/quan-tri/dich-vu" element={<QT.DichVuPage />} />
                <Route path="/quan-tri/khu-vuc" element={<QT.KhuVucPage />} />
              </>
            )}
            <Route path="*" element={<Khong404 />} />
          </>
        )}
      </Route>
    </Routes>
  )
}
