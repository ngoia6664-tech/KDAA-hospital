// Gom các trang của bác sĩ cho bảng route; trang trạng thái hồ sơ nằm luôn ở đây.
import { useKhiCoThongBao } from '../shared/kenh.ts'
import { NHAN_DUYET } from '../shared/kieu.ts'
import { usePhien } from '../shared/phien.tsx'
import { BieuTuong } from '../shared/thanhPhan.tsx'

export function TrangThaiHoSo() {
  const { nguoiDung, taiLai } = usePhien()
  const bs = nguoiDung!.bacSi!
  useKhiCoThongBao(taiLai)
  return (
    <>
      <h1>Hồ sơ bác sĩ</h1>
      <div className="hop choDuyet">
        <img src="/art/phong-kham.svg" alt="" width="250" height="216" />
        <p><span className={`nhan ${bs.trangThaiDuyet === 'TU_CHOI' ? 'TU_CHOI' : 'CHO_XAC_NHAN'}`}><BieuTuong ten={bs.trangThaiDuyet === 'TU_CHOI' ? 'close' : 'time'} co={16} />{NHAN_DUYET[bs.trangThaiDuyet]}</span></p>
        {bs.trangThaiDuyet === 'TU_CHOI'
          ? <p>Lý do: {bs.lyDoTuChoi}</p>
          : <p>Quản trị viên đang xem chứng chỉ của bạn. Bạn dùng được app sau khi hồ sơ được duyệt.</p>}
        <p>{bs.tenChuyenKhoa} · Chứng chỉ {bs.soChungChi}</p>
        <button type="button" onClick={taiLai}>Kiểm tra lại</button>
      </div>
    </>
  )
}

export { ChoXacNhanPage } from './ChoXacNhanPage.tsx'
export { GhiKetQuaPage } from './GhiKetQuaPage.tsx'
export { LichRanhPage } from './LichRanhPage.tsx'
export { ThongTinLienHePage } from './ThongTinLienHePage.tsx'
export { LichHenPage as LichCuaToiPage } from '../benh_nhan/LichHenPage.tsx'
