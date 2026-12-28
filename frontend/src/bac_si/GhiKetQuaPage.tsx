// Ghi kết quả khám; đơn thuốc chỉ có ở khám tại nhà (QT-09).
import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, type LoiApi } from '../shared/api/index.ts'
import { ngayGio, tien } from '../shared/dinhDang.ts'
import type { ChiTietLich } from '../shared/kieu.ts'
import { BieuTuong, ChuCai, DangTai, Loi, useTai } from '../shared/thanhPhan.tsx'
import { ghiDuoc } from './ThaoTacBacSi.tsx'

function FormKetQua({ lich }: { lich: ChiTietLich }) {
  const chuyen = useNavigate()
  const [thuoc, datThuoc] = useState<number[]>([])
  const soDong = useRef(0)
  const [daThu, datDaThu] = useState(false)
  const [loi, datLoi] = useState<string>()
  const [dangGui, datDangGui] = useState(false)
  const khoa = useRef(false)
  const tienMat = lich.hinhThucThanhToan === 'TIEN_MAT'

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (khoa.current) return
    const o = new FormData(e.currentTarget)
    const chu = (k: string) => String(o.get(k) ?? '').trim()
    const so = (k: string) => (chu(k) ? Number(chu(k)) : null)
    if (!chu('chanDoan')) return datLoi('Vui lòng nhập chẩn đoán')
    khoa.current = true
    datDangGui(true)
    datLoi(undefined)
    try {
      await api.ghiKetQua(lich.id, {
        chanDoan: chu('chanDoan'),
        chiSo: { huyetAp: chu('huyetAp') || null, mach: so('mach'), nhietDo: so('nhietDo') },
        loiDan: chu('loiDan') || null,
        donThuoc: thuoc.map((k) => ({ tenThuoc: chu(`ten${k}`), lieuDung: chu(`lieu${k}`), soLuong: Number(chu(`sl${k}`)) })),
        ...(tienMat && { daThuTienMat: daThu }),
      })
      chuyen(`/lich-hen/${lich.id}`, { replace: true })
    } catch (err) {
      datLoi((err as LoiApi).thongBao)
      khoa.current = false
      datDangGui(false)
    }
  }

  return (
    <form onSubmit={gui}>
      <div className="hop">
        <label>Chẩn đoán<textarea name="chanDoan" rows={3} required /></label>
        <label>Huyết áp (mmHg)<input name="huyetAp" placeholder="120/80" pattern="\d{2,3}/\d{2,3}" title="Dạng 120/80" /></label>
        <div className="hang">
          <label>Mạch (lần/phút)<input name="mach" type="number" inputMode="numeric" min={20} max={250} /></label>
          <label>Nhiệt độ (°C)<input name="nhietDo" type="number" inputMode="decimal" min={30} max={45} step={0.1} /></label>
        </div>
        <label>Lời dặn<textarea name="loiDan" rows={3} /></label>
      </div>

      {lich.loai === 'TAI_NHA' && (
        <>
          <h2>Đơn thuốc</h2>
          {thuoc.map((k, i) => (
            <fieldset key={k} className="hop">
              <legend>Thuốc {i + 1}</legend>
              <label>Tên thuốc<input name={`ten${k}`} required pattern=".*\S.*" autoFocus /></label>
              <label>Liều dùng<input name={`lieu${k}`} required pattern=".*\S.*" placeholder="1 viên x 3 lần/ngày" /></label>
              <label>Số lượng<input name={`sl${k}`} type="number" inputMode="numeric" required min={1} step={1} /></label>
              <button type="button" className="nguy" aria-label={`Xóa thuốc ${i + 1}`} onClick={() => datThuoc(thuoc.filter((x) => x !== k))}><BieuTuong ten="trash" co={18} />Xóa dòng</button>
            </fieldset>
          ))}
          <p><button type="button" onClick={() => datThuoc([...thuoc, ++soDong.current])}><BieuTuong ten="pill" co={20} />Thêm thuốc</button></p>
        </>
      )}

      {tienMat && (
        <p><label className="chip"><input type="checkbox" checked={daThu} onChange={(e) => datDaThu(e.target.checked)} /> Đã thu tiền mặt {tien(lich.tongTien)}</label></p>
      )}
      {loi && <Loi thongBao={loi} />}
      <button className="chinh" disabled={dangGui || (tienMat && !daThu)}>{dangGui ? 'Đang lưu…' : 'Hoàn thành'}</button>
    </form>
  )
}

export function GhiKetQuaPage() {
  const id = Number(useParams().id)
  const { duLieu, loi, taiLai } = useTai(() => api.layChiTietLich(id), [id])
  const lich = duLieu?.id === id ? duLieu : undefined

  if (loi) return <Loi thongBao={loi} thuLai={taiLai} />
  if (!lich) return <DangTai />

  return (
    <>
      <h1>Kết quả lịch #{id}</h1>
      <Link to={`/lich-hen/${id}`} className="quayLai"><BieuTuong ten="back" co={20} />Về chi tiết lịch</Link>
      <div className="hop">
        <div className="bs">
          <ChuCai ten={lich.nguoiKham.hoTen} />
          <span><b>{lich.nguoiKham.hoTen}</b><small>{lich.nguoiKham.tuoi} tuổi · {ngayGio(lich.thoiGianBatDau)}</small></span>
        </div>
        {lich.diUng && <p className="canhbao">Dị ứng: <b>{lich.diUng}</b></p>}
      </div>
      {ghiDuoc(lich) ? <FormKetQua key={id} lich={lich} /> : <p className="hop">Lịch này chưa ghi kết quả được.</p>}
    </>
  )
}
