// Thống kê theo năm: thẻ số liệu, cột doanh thu 12 tháng (CSS), bác sĩ điểm cao.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../shared/api/index.ts'
import { ngayVN, tien } from '../shared/dinhDang.ts'
import { NHAN_TRANG_THAI, type TrangThaiLich } from '../shared/kieu.ts'
import { ChuCai, DangTai, Loi, Sao, Trong, useTai } from '../shared/thanhPhan.tsx'

const gon = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 })

export function ThongKePage() {
  const namNay = Number(ngayVN().slice(0, 4))
  const [nam, datNam] = useState(namNay)
  const { duLieu, loi, taiLai } = useTai(() => api.layThongKe(nam), [nam])
  const tk = duLieu?.nam === nam ? duLieu : undefined
  const dem = tk?.soLichTheoTrangThai
  const thang = tk?.doanhThuTheoThang ?? []
  const max = Math.max(1, ...thang.map((t) => t.doanhThu))

  return (
    <>
      <h1>Thống kê</h1>
      <label className="chonNam">Năm
        <select value={nam} onChange={(e) => datNam(Number(e.target.value))}>
          {[namNay + 1, namNay, namNay - 1, namNay - 2].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!tk && !loi && <DangTai />}
      {tk && dem && (
        <>
          <div className="soLieu">
            <div className="hop"><small>Doanh thu năm {nam}</small><b>{tien(thang.reduce((s, t) => s + t.doanhThu, 0))}</b></div>
            <div className="hop"><small>Tổng số lịch</small><b>{Object.values(dem).reduce((s, n) => s + n, 0)}</b></div>
            {(Object.keys(NHAN_TRANG_THAI) as TrangThaiLich[]).map((t) => (
              <Link key={t} to={`/quan-tri/lich-hen?trangThai=${t}&tuNgay=${nam}-01-01&denNgay=${nam}-12-31`} className="hop">
                <small>{NHAN_TRANG_THAI[t]}</small><b>{dem[t]}</b>
              </Link>
            ))}
          </div>
          <section className="hop">
            <h2>Doanh thu theo tháng</h2>
            <ol className="cot" aria-label={`Doanh thu 12 tháng năm ${nam}`}>
              {thang.map((t) => (
                <li key={t.thang} title={`Tháng ${t.thang}: ${tien(t.doanhThu)}`} aria-label={`Tháng ${t.thang}: ${tien(t.doanhThu)}`}>
                  <span aria-hidden="true">{t.doanhThu !== 0 && gon.format(t.doanhThu)}</span>
                  <i style={{ height: `${Math.max(0, t.doanhThu) / max * 100}%` }} />
                  <small aria-hidden="true">{t.thang}</small>
                </li>
              ))}
            </ol>
            <details>
              <summary>Xem số liệu từng tháng</summary>
              <dl>{thang.map((t) => <div key={t.thang}><dt>Tháng {t.thang}</dt><dd>{tien(t.doanhThu)}</dd></div>)}</dl>
            </details>
          </section>
          <section className="hop">
            <h2>Bác sĩ điểm cao</h2>
            {tk.topBacSi.length === 0 ? <Trong /> : (
              <ol className="topBacSi">{tk.topBacSi.map((b) => (
                <li key={b.id} className="bs"><ChuCai ten={b.hoTen} /><span><b>{b.hoTen}</b><small>{b.tenChuyenKhoa}</small></span>{b.diemDanhGia ? <Sao so={b.diemDanhGia} /> : <small>Chưa có đánh giá</small>}</li>
              ))}</ol>
            )}
          </section>
        </>
      )}
    </>
  )
}
