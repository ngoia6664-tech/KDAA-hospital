// Đăng ký bệnh nhân hoặc bác sĩ. Tên ô nhập trùng tên trường multipart trong API.md.
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, type LoiApi } from '../api/index.ts'
import { ngayVN } from '../dinhDang.ts'
import { NHAN_VAI_TRO } from '../kieu.ts'
import { usePhien } from '../phien.tsx'
import { Loi, useTai } from '../thanhPhan.tsx'
import { KhungVao } from './KhungVao.tsx'

export function DangKy() {
  const { vao } = usePhien()
  const chuyenHuong = useNavigate()
  const [vaiTro, datVaiTro] = useState<'BENH_NHAN' | 'BAC_SI'>('BENH_NHAN')
  const [loi, datLoi] = useState<string>()
  const [dangGui, datDangGui] = useState(false)
  const ck = useTai(() => api.layChuyenKhoa())

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const anh = form.get('anh_chung_chi')
    if (anh instanceof File && anh.size > 5 * 1024 * 1024) return datLoi('Ảnh chứng chỉ tối đa 5 MB')
    datDangGui(true)
    datLoi(undefined)
    try {
      const phien = await api.dangKy(form)
      chuyenHuong('/')
      vao(phien)
    } catch (err) {
      const l = err as LoiApi
      datLoi([l.thongBao, ...Object.values(l.chiTiet ?? {})].join('. '))
      datDangGui(false)
    }
  }

  return (
    <KhungVao>
      <h1>Đăng ký</h1>
      <form className="hop haiCot" onSubmit={gui}>
        <fieldset className="luoi">
          <legend>Bạn là</legend>
          {(['BENH_NHAN', 'BAC_SI'] as const).map((v) => (
            <label key={v} className="chip">
              <input type="radio" name="vai_tro" value={v} checked={vaiTro === v} onChange={() => datVaiTro(v)} /> {NHAN_VAI_TRO[v]}
            </label>
          ))}
        </fieldset>
        <label>Họ và tên<input name="ho_ten" required maxLength={100} autoComplete="name" /></label>
        <label>Số điện thoại
          <input name="so_dien_thoai" type="tel" inputMode="numeric" required pattern="0\d{9}" title="10 số, bắt đầu bằng 0" autoComplete="tel" />
        </label>
        <label>Email<input name="email" type="email" required maxLength={100} autoComplete="email" /></label>
        <label>Mật khẩu (từ 6 ký tự)<input name="mat_khau" type="password" required minLength={6} autoComplete="new-password" /></label>

        {vaiTro === 'BENH_NHAN' ? (
          <>
            <label>Ngày sinh<input name="ngay_sinh" type="date" required max={ngayVN()} /></label>
            <label>Giới tính
              <select name="gioi_tinh" required defaultValue="">
                <option value="" disabled>Chọn giới tính</option>
                <option value="NAM">Nam</option>
                <option value="NU">Nữ</option>
              </select>
            </label>
          </>
        ) : (
          <>
            <label>Chuyên khoa
              <select name="chuyen_khoa_id" required defaultValue="" key={ck.duLieu ? 'co' : 'cho'}>
                <option value="" disabled>{ck.duLieu ? 'Chọn chuyên khoa' : 'Đang tải…'}</option>
                {ck.duLieu?.map((c) => <option key={c.id} value={c.id}>{c.ten}</option>)}
              </select>
            </label>
            {ck.loi && <Loi thongBao={ck.loi} thuLai={ck.taiLai} />}
            <label>Số năm kinh nghiệm<input name="so_nam_kinh_nghiem" type="number" inputMode="numeric" min={0} max={70} required /></label>
            <label>Số chứng chỉ hành nghề<input name="so_chung_chi" required maxLength={50} /></label>
            <label className="rong">Giới thiệu (không bắt buộc)<textarea name="gioi_thieu" rows={3} /></label>
            <label className="rong">Ảnh chứng chỉ (JPG hoặc PNG, tối đa 5 MB)<input name="anh_chung_chi" type="file" accept="image/jpeg,image/png" required /></label>
          </>
        )}

        {loi && <Loi thongBao={loi} />}
        <button className="chinh" disabled={dangGui}>{dangGui ? 'Đang gửi…' : 'Đăng ký'}</button>
      </form>
      <p>Đã có tài khoản? <Link to="/dang-nhap" className="lienKet">Đăng nhập</Link></p>
    </KhungVao>
  )
}
