// Quản lý lịch hẹn: lọc theo trạng thái, ngày, bác sĩ; tô đỏ lịch chờ quá 2 giờ.
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../shared/api/index.ts'
import { ngayGio, tien } from '../shared/dinhDang.ts'
import { useKhiCoThongBao } from '../shared/kenh.ts'
import { NHAN_LOAI, NHAN_TRANG_THAI, type TrangThaiLich } from '../shared/kieu.ts'
import { NhanTrangThai } from '../shared/theLich.tsx'
import { BieuTuong, DangTai, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'
import { ThaoTacQuanTri } from './ThaoTacQuanTri.tsx'

export function LichHenPage() {
  const [url, datUrl] = useSearchParams()
  const [trangThai, bacSiId, tuNgay, denNgay] = ['trangThai', 'bacSiId', 'tuNgay', 'denNgay'].map((k) => url.get(k) ?? '')
  const dat = (k: string, v: string) => datUrl((cu) => { if (v) cu.set(k, v); else cu.delete(k); return cu }, { replace: true })

  // Lấy từ danh sách tài khoản để lọc được cả lịch của bác sĩ đã bị khóa.
  const bacSi = useTai(() => api.layTaiKhoan({ vaiTro: 'BAC_SI' }))
  const { duLieu, loi, taiLai } = useTai(() => api.layLichHen({
    trangThai: (trangThai || undefined) as TrangThaiLich | undefined, bacSiId: Number(bacSiId) || undefined,
    tuNgay: tuNgay || undefined, denNgay: denNgay || undefined,
  }), [trangThai, bacSiId, tuNgay, denNgay])
  useKhiCoThongBao(taiLai)

  return (
    <>
      <h1>Quản lý lịch hẹn</h1>
      <div className="hop loc">
        <label>Trạng thái
          <select value={trangThai} onChange={(e) => dat('trangThai', e.target.value)}>
            <option value="">Tất cả</option>
            {Object.entries(NHAN_TRANG_THAI).map(([ma, ten]) => <option key={ma} value={ma}>{ten}</option>)}
          </select>
        </label>
        <label>Bác sĩ
          <select value={bacSiId} onChange={(e) => dat('bacSiId', e.target.value)}>
            <option value="">Tất cả</option>
            {bacSi.duLieu?.map((b) => <option key={b.id} value={b.id}>{b.hoTen}</option>)}
          </select>
        </label>
        <label>Từ ngày<input type="date" value={tuNgay} max={denNgay || undefined} onChange={(e) => dat('tuNgay', e.target.value)} /></label>
        <label>Đến ngày<input type="date" value={denNgay} min={tuNgay || undefined} onChange={(e) => dat('denNgay', e.target.value)} /></label>
        {url.size > 0 && <button type="button" onClick={() => datUrl({}, { replace: true })}><BieuTuong ten="close" co={18} />Bỏ lọc</button>}
      </div>
      {bacSi.loi && <Loi thongBao={bacSi.loi} thuLai={bacSi.taiLai} />}
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {duLieu?.length === 0 && <Trong chu="Không có lịch hẹn nào" icon="cal" />}
      {!!duLieu?.length && (
        <>
          <p role="status">{duLieu.length} lịch hẹn</p>
          <table className="bang">
            <thead><tr><th>Lịch</th><th>Thời gian</th><th>Bác sĩ</th><th>Người khám</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              {duLieu.map((l) => (
                <tr key={l.id} className={l.quaHanXacNhan ? 'quaHan' : ''}>
                  <td data-ten="Lịch"><div><Link to={`/lich-hen/${l.id}`} className="lienKet">#{l.id}</Link><small>{NHAN_LOAI[l.loai]}</small></div></td>
                  <td data-ten="Thời gian">{ngayGio(l.thoiGianBatDau)}</td>
                  <td data-ten="Bác sĩ">{l.bacSi.hoTen}</td>
                  <td data-ten="Người khám">{l.nguoiKham.hoTen}</td>
                  <td data-ten="Tổng tiền">{tien(l.tongTien)}</td>
                  <td data-ten="Trạng thái"><div><NhanTrangThai trangThai={l.trangThai} />{l.quaHanXacNhan && <small><b>Quá 2 giờ</b></small>}</div></td>
                  <td data-ten="Thao tác"><ThaoTacQuanTri lich={l} taiLai={taiLai} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  )
}
