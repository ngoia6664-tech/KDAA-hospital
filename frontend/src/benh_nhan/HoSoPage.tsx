// Hồ sơ người khám: danh sách, thêm, sửa, xóa. FormHoSo dùng lại khi đặt lịch.
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, type LoiApi } from '../shared/api/index.ts'
import { ngaySinh, ngayVN } from '../shared/dinhDang.ts'
import { NHAN_GIOI_TINH, NHAN_QUAN_HE, type HoSo, type HoSoMoi } from '../shared/kieu.ts'
import { BieuTuong, ChuCai, DangTai, HopThoai, Loi, useTai } from '../shared/thanhPhan.tsx'

export function FormHoSo({ cu, xong, huy }: { cu?: HoSo; xong: (h: HoSo) => void; huy: () => void }) {
  const [loi, datLoi] = useState<string>()
  const [dangGui, datDangGui] = useState(false)
  const banThan = cu?.quanHe === 'BAN_THAN'

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const o = new FormData(e.currentTarget)
    const chu = (k: string) => String(o.get(k) ?? '').trim()
    const moi = {
      hoTen: chu('hoTen'), ngaySinh: chu('ngaySinh'), gioiTinh: chu('gioiTinh'),
      quanHe: banThan ? 'BAN_THAN' : chu('quanHe'), tienSuBenh: chu('tienSuBenh') || null, diUng: chu('diUng') || null,
    } as HoSoMoi
    datDangGui(true)
    datLoi(undefined)
    try {
      xong(await (cu ? api.suaHoSo(cu.id, moi) : api.taoHoSo(moi)))
    } catch (err) {
      datLoi((err as LoiApi).thongBao)
      datDangGui(false)
    }
  }

  return (
    <form className="hop haiCot" onSubmit={gui}>
      <h2>{cu ? 'Sửa hồ sơ' : 'Thêm người khám'}</h2>
      <label>Họ và tên<input name="hoTen" required maxLength={100} defaultValue={cu?.hoTen} autoFocus /></label>
      <label>Ngày sinh<input name="ngaySinh" type="date" required max={ngayVN()} defaultValue={cu?.ngaySinh} /></label>
      <label>Giới tính
        <select name="gioiTinh" required defaultValue={cu?.gioiTinh ?? ''}>
          <option value="" disabled>Chọn giới tính</option>
          {Object.entries(NHAN_GIOI_TINH).map(([ma, ten]) => <option key={ma} value={ma}>{ten}</option>)}
        </select>
      </label>
      <label>Quan hệ với bạn
        <select name="quanHe" required disabled={banThan} defaultValue={cu?.quanHe ?? ''}>
          <option value="" disabled>Chọn quan hệ</option>
          {Object.entries(NHAN_QUAN_HE).filter(([ma]) => banThan || ma !== 'BAN_THAN').map(([ma, ten]) => <option key={ma} value={ma}>{ten}</option>)}
        </select>
      </label>
      <label className="rong">Tiền sử bệnh (không bắt buộc)<textarea name="tienSuBenh" rows={2} defaultValue={cu?.tienSuBenh ?? ''} /></label>
      <label className="rong">Dị ứng (không bắt buộc)<input name="diUng" defaultValue={cu?.diUng ?? ''} /></label>
      {loi && <Loi thongBao={loi} />}
      <div className="hang">
        <button type="button" onClick={huy}>Bỏ qua</button>
        <button className="chinh" disabled={dangGui}>{dangGui ? 'Đang lưu…' : 'Lưu hồ sơ'}</button>
      </div>
    </form>
  )
}

export function HoSoPage() {
  const { duLieu, loi, taiLai } = useTai(() => api.layHoSo())
  const [sua, datSua] = useState<HoSo | 'moi'>()
  const [xoa, datXoa] = useState<HoSo>()
  const [loiXoa, datLoiXoa] = useState<string>()
  const [dangXoa, datDangXoa] = useState(false)

  const moXoa = (h?: HoSo) => { datLoiXoa(undefined); datXoa(h) }
  async function xacNhanXoa() {
    datDangXoa(true)
    try {
      await api.xoaHoSo(xoa!.id)
      moXoa()
      taiLai()
    } catch (err) {
      datLoiXoa((err as LoiApi).thongBao)
    } finally {
      datDangXoa(false)
    }
  }
  const xong = () => { datSua(undefined); taiLai() }

  if (sua) return <><h1>Hồ sơ người khám</h1><FormHoSo cu={sua === 'moi' ? undefined : sua} xong={xong} huy={() => datSua(undefined)} /></>

  return (
    <>
      <h1>Hồ sơ người khám</h1>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      <div className="dsThe">
      {duLieu?.map((h) => (
        <div key={h.id} className="hop">
          <div className="bs"><ChuCai ten={h.hoTen} /><span><b>{h.hoTen}</b><small>{NHAN_QUAN_HE[h.quanHe]}</small></span></div>
          <p>{NHAN_GIOI_TINH[h.gioiTinh]}, sinh {ngaySinh(h.ngaySinh)}<br />Tiền sử: {h.tienSuBenh ?? 'không'}<br />Dị ứng: {h.diUng ?? 'không'}</p>
          <div className="hang">
            <button type="button" onClick={() => datSua(h)} aria-label={`Sửa hồ sơ ${h.hoTen}`}><BieuTuong ten="edit" co={18} />Sửa</button>
            {h.quanHe !== 'BAN_THAN' && <button type="button" className="nguy" onClick={() => moXoa(h)} aria-label={`Xóa hồ sơ ${h.hoTen}`}><BieuTuong ten="trash" co={18} />Xóa</button>}
          </div>
        </div>
      ))}
      </div>
      {duLieu && <button type="button" className="chinh them" onClick={() => datSua('moi')}><BieuTuong ten="plus" co={20} />Thêm người khám</button>}
      <Link to="/tai-khoan" className="the theBacSi chiHep"><span>Tài khoản, đổi mật khẩu và đăng xuất</span><BieuTuong ten="next" co={20} /></Link>
      {xoa && (
        <HopThoai ten="Xóa hồ sơ?" dong={() => moXoa()}>
          <p>Xóa hồ sơ của {xoa.hoTen}. Không khôi phục được.</p>
          {loiXoa && <Loi thongBao={loiXoa} />}
          <div className="hang">
            <button type="button" onClick={() => moXoa()}>Giữ lại</button>
            <button type="button" className="nguy" disabled={dangXoa} onClick={xacNhanXoa}>Xóa hồ sơ</button>
          </div>
        </HopThoai>
      )}
    </>
  )
}
