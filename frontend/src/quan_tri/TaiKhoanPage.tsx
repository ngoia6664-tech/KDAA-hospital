// Tài khoản người dùng: lọc, xem hồ sơ và ảnh chứng chỉ, duyệt hoặc từ chối bác sĩ, khóa, mở khóa.
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../shared/api/index.ts'
import { ngay } from '../shared/dinhDang.ts'
import { useKhiCoThongBao } from '../shared/kenh.ts'
import { NHAN_DUYET, NHAN_TAI_KHOAN, NHAN_VAI_TRO, type TaiKhoan, type TrangThaiTaiKhoan, type VaiTro } from '../shared/kieu.ts'
import { usePhien } from '../shared/phien.tsx'
import { DangTai, HopThoai, HopXacNhan, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'

/** Ảnh cần token nên tải bằng fetch rồi mới đặt vào <img>. */
function AnhChungChi({ id, ten }: { id: number; ten: string }) {
  const { duLieu, loi, taiLai } = useTai(() => api.layAnhChungChi(id), [id])
  const [url, datUrl] = useState<string>()
  useEffect(() => {
    if (!duLieu) return
    const u = URL.createObjectURL(duLieu)
    datUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [duLieu])
  if (loi) return <Loi thongBao={loi} thuLai={taiLai} />
  return url ? <img className="anh" src={url} alt={`Ảnh chứng chỉ của ${ten}`} /> : <DangTai />
}

function HoSoBacSi({ tk, dong, taiLai }: { tk: TaiKhoan; dong: () => void; taiLai: () => void }) {
  const [hanhDong, datHanhDong] = useState<'duyet' | 'tuChoi'>()
  const bs = tk.bacSi!
  const xong = () => datHanhDong(undefined)
  const lam = (goi: Promise<unknown>) => goi.then(dong).finally(taiLai)

  return (
    <>
      <HopThoai ten={`Hồ sơ ${tk.hoTen}`} dong={dong}>
        <dl>
          <div><dt>Chuyên khoa</dt><dd>{bs.tenChuyenKhoa}</dd></div>
          <div><dt>Kinh nghiệm</dt><dd>{bs.soNamKinhNghiem} năm</dd></div>
          <div><dt>Số chứng chỉ</dt><dd>{bs.soChungChi}</dd></div>
          <div><dt>Duyệt</dt><dd>{NHAN_DUYET[bs.trangThaiDuyet]}</dd></div>
          {bs.lyDoTuChoi && <div><dt>Lý do từ chối</dt><dd>{bs.lyDoTuChoi}</dd></div>}
          {bs.gioiThieu && <div><dt>Giới thiệu</dt><dd>{bs.gioiThieu}</dd></div>}
        </dl>
        {bs.coAnhChungChi ? <AnhChungChi id={tk.id} ten={tk.hoTen} /> : <p>Không có ảnh chứng chỉ.</p>}
        <div className="hang">
          <button type="button" onClick={dong}>Đóng</button>
          {bs.trangThaiDuyet === 'CHO_DUYET' && (
            <>
              <button type="button" className="nguy" onClick={() => datHanhDong('tuChoi')}>Từ chối</button>
              <button type="button" className="chon" onClick={() => datHanhDong('duyet')}>Duyệt</button>
            </>
          )}
        </div>
      </HopThoai>
      {hanhDong === 'duyet' && (
        <HopXacNhan ten="Duyệt bác sĩ?" nut="Duyệt" dong={xong} lam={() => lam(api.duyetBacSi(tk.id))}>
          <p>{tk.hoTen} sẽ nhận được lịch hẹn của bệnh nhân.</p>
        </HopXacNhan>
      )}
      {hanhDong === 'tuChoi' && (
        <HopXacNhan ten="Từ chối hồ sơ" nut="Từ chối" nguy dong={xong} lam={(o) => lam(api.tuChoiBacSi(tk.id, String(o.get('lyDo')).trim()))}>
          <label>Lý do từ chối<textarea name="lyDo" rows={3} required /></label>
        </HopXacNhan>
      )}
    </>
  )
}

export function TaiKhoanPage() {
  const toi = usePhien().nguoiDung!.id
  const [url, datUrl] = useSearchParams()
  const [vaiTro, trangThai, duyet] = ['vaiTro', 'trangThai', 'duyet'].map((k) => url.get(k) ?? '')
  const dat = (k: string, v: string) => datUrl((cu) => { if (v) cu.set(k, v); else cu.delete(k); return cu }, { replace: true })
  const { duLieu, loi, taiLai } = useTai(() => api.layTaiKhoan({
    vaiTro: (vaiTro || undefined) as VaiTro | undefined, trangThai: (trangThai || undefined) as TrangThaiTaiKhoan | undefined,
  }), [vaiTro, trangThai])
  useKhiCoThongBao(taiLai)
  const [xem, datXem] = useState<TaiKhoan>()
  const [khoa, datKhoa] = useState<TaiKhoan>()

  const choDuyet = (t: TaiKhoan) => Number(t.bacSi?.trangThaiDuyet === 'CHO_DUYET')
  // Hồ sơ chờ duyệt lên đầu; lọc trạng thái duyệt làm ở đây vì API không lọc.
  const ds = duLieu?.filter((t) => !duyet || t.bacSi?.trangThaiDuyet === duyet).sort((a, b) => choDuyet(b) - choDuyet(a))
  const chon = (k: string, nhan: string, giaTri: string, muc: Record<string, string>) => (
    <label>{nhan}
      <select value={giaTri} onChange={(e) => dat(k, e.target.value)}>
        <option value="">Tất cả</option>
        {Object.entries(muc).map(([ma, ten]) => <option key={ma} value={ma}>{ten}</option>)}
      </select>
    </label>
  )

  return (
    <>
      <h1>Tài khoản người dùng</h1>
      <div className="hop loc">
        {chon('vaiTro', 'Vai trò', vaiTro, NHAN_VAI_TRO)}
        {chon('trangThai', 'Trạng thái', trangThai, NHAN_TAI_KHOAN)}
        {chon('duyet', 'Duyệt bác sĩ', duyet, NHAN_DUYET)}
      </div>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {ds?.length === 0 && <Trong chu="Không có tài khoản nào" icon="users" />}
      {!!ds?.length && (
        <table className="bang">
          <thead><tr><th>Họ tên</th><th>Liên hệ</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>
            {ds.map((t) => (
              <tr key={t.id}>
                <td data-ten="Họ tên"><div><b>{t.hoTen}</b><small>Tạo {ngay(t.ngayTao)}</small></div></td>
                <td data-ten="Liên hệ"><div>{t.soDienThoai}<small>{t.email}</small></div></td>
                <td data-ten="Vai trò"><div>{NHAN_VAI_TRO[t.vaiTro]}{t.bacSi && <small>{t.bacSi.tenChuyenKhoa} · {NHAN_DUYET[t.bacSi.trangThaiDuyet]}</small>}</div></td>
                <td data-ten="Trạng thái"><span className={t.trangThai === 'BI_KHOA' ? 'nhan DA_HUY' : 'nhan HOAN_THANH'}>{NHAN_TAI_KHOAN[t.trangThai]}</span></td>
                <td data-ten="Thao tác">
                  <div className="nutHang">
                    {t.bacSi && <button type="button" onClick={() => datXem(t)} aria-label={`Xem hồ sơ ${t.hoTen}`}>Xem hồ sơ</button>}
                    {t.id !== toi && (
                      <button type="button" className={t.trangThai === 'BI_KHOA' ? '' : 'nguy'} onClick={() => datKhoa(t)}
                        aria-label={`${t.trangThai === 'BI_KHOA' ? 'Mở khóa' : 'Khóa'} ${t.hoTen}`}>{t.trangThai === 'BI_KHOA' ? 'Mở khóa' : 'Khóa'}</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {xem && <HoSoBacSi tk={xem} dong={() => datXem(undefined)} taiLai={taiLai} />}
      {khoa && (khoa.trangThai === 'BI_KHOA' ? (
        <HopXacNhan ten="Mở khóa tài khoản?" nut="Mở khóa" dong={() => datKhoa(undefined)} lam={() => api.moKhoaTaiKhoan(khoa.id).finally(taiLai)}>
          <p>{khoa.hoTen} sẽ đăng nhập lại được.</p>
        </HopXacNhan>
      ) : (
        <HopXacNhan ten="Khóa tài khoản?" nut="Khóa" nguy dong={() => datKhoa(undefined)} lam={() => api.khoaTaiKhoan(khoa.id).finally(taiLai)}>
          <p>{khoa.hoTen} sẽ không dùng được ứng dụng.{khoa.vaiTro === 'BAC_SI' && ' Các lịch chưa diễn ra của bác sĩ chuyển sang bị từ chối.'}</p>
        </HopXacNhan>
      ))}
    </>
  )
}
