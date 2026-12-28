// Lịch rảnh của bác sĩ, nhóm theo ngày: thêm, sửa, xóa.
import { useRef, useState, type FormEvent } from 'react'
import { api, type LoiApi } from '../shared/api/index.ts'
import { ngay, ngayVN } from '../shared/dinhDang.ts'
import type { LichRanh } from '../shared/kieu.ts'
import { BieuTuong, DangTai, HopThoai, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'

function FormLichRanh({ cu, xong, huy }: { cu?: LichRanh; xong: () => void; huy: () => void }) {
  const [loi, datLoi] = useState<string>()
  const [dangGui, datDangGui] = useState(false)
  const khoa = useRef(false)

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (khoa.current) return
    const x = Object.fromEntries(new FormData(e.currentTarget)) as unknown as Omit<LichRanh, 'id'>
    if (x.gioKetThuc <= x.gioBatDau) return datLoi('Giờ kết thúc phải sau giờ bắt đầu')
    khoa.current = true
    datDangGui(true)
    datLoi(undefined)
    try {
      await (cu ? api.suaLichRanh(cu.id, x) : api.taoLichRanh(x))
      xong()
    } catch (err) {
      datLoi((err as LoiApi).thongBao)
      khoa.current = false
      datDangGui(false)
    }
  }

  return (
    <form className="hop" onSubmit={gui}>
      <h2>{cu ? 'Sửa khung giờ' : 'Thêm khung giờ'}</h2>
      <label>Ngày<input name="ngay" type="date" required min={ngayVN()} defaultValue={cu?.ngay} autoFocus /></label>
      <div className="hang">
        <label>Từ<input name="gioBatDau" type="time" required defaultValue={cu?.gioBatDau ?? '08:00'} /></label>
        <label>Đến<input name="gioKetThuc" type="time" required defaultValue={cu?.gioKetThuc ?? '12:00'} /></label>
      </div>
      <p><small>Bệnh nhân chỉ đặt được trong khoảng 07:00 đến 21:00.</small></p>
      {loi && <Loi thongBao={loi} />}
      <div className="hang">
        <button type="button" onClick={huy}>Bỏ qua</button>
        <button className="chinh" disabled={dangGui}>{dangGui ? 'Đang lưu…' : 'Lưu'}</button>
      </div>
    </form>
  )
}

export function LichRanhPage() {
  const { duLieu, loi, taiLai } = useTai(() => api.layLichRanh())
  const [sua, datSua] = useState<LichRanh | 'moi'>()
  const [xoa, datXoa] = useState<LichRanh>()
  const [loiXoa, datLoiXoa] = useState<string>()
  const [dangXoa, datDangXoa] = useState(false)
  const khoa = useRef(false)

  const moXoa = (r?: LichRanh) => { datLoiXoa(undefined); datXoa(r) }
  async function xacNhanXoa() {
    if (khoa.current) return
    khoa.current = true
    datDangXoa(true)
    try {
      await api.xoaLichRanh(xoa!.id)
      moXoa()
      taiLai()
    } catch (err) {
      datLoiXoa((err as LoiApi).thongBao)
    } finally {
      khoa.current = false
      datDangXoa(false)
    }
  }

  if (sua) return <><h1>Lịch rảnh</h1><FormLichRanh cu={sua === 'moi' ? undefined : sua} xong={() => { datSua(undefined); taiLai() }} huy={() => datSua(undefined)} /></>

  const cacNgay = [...new Set(duLieu?.map((r) => r.ngay))]
  const ten = (r: LichRanh) => `${r.gioBatDau} đến ${r.gioKetThuc}`

  return (
    <>
      <h1>Lịch rảnh</h1>
      <p><button type="button" className="chinh them" onClick={() => datSua('moi')}><BieuTuong ten="plus" co={20} />Thêm khung giờ</button></p>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {duLieu?.length === 0 && <Trong chu="Chưa có khung giờ rảnh" icon="time" />}
      <div className="dsThe">
      {cacNgay.map((n) => (
        <section key={n} className="hop">
          <h2>{ngay(n)}</h2>
          {duLieu!.filter((r) => r.ngay === n).map((r) => (
            <div key={r.id} className="dongGio">
              <b><BieuTuong ten="time" co={18} />{ten(r)}</b>
              <button type="button" onClick={() => datSua(r)} aria-label={`Sửa ${ten(r)}, ${ngay(n)}`}><BieuTuong ten="edit" co={18} /></button>
              <button type="button" className="nguy" onClick={() => moXoa(r)} aria-label={`Xóa ${ten(r)}, ${ngay(n)}`}><BieuTuong ten="trash" co={18} /></button>
            </div>
          ))}
        </section>
      ))}
      </div>
      {xoa && (
        <HopThoai ten="Xóa khung giờ?" dong={() => moXoa()}>
          <p>Xóa khung {ten(xoa)}, {ngay(xoa.ngay)}.</p>
          {loiXoa && <Loi thongBao={loiXoa} />}
          <div className="hang">
            <button type="button" onClick={() => moXoa()}>Giữ lại</button>
            <button type="button" className="nguy" disabled={dangXoa} onClick={xacNhanXoa}>Xóa</button>
          </div>
        </HopThoai>
      )}
    </>
  )
}
