// Phần chung của hai trang đặt lịch theo mẫu A: khung từng bước, chọn người khám, ngày, giờ, gửi đặt lịch.
import { useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, type LoiApi } from '../shared/api/index.ts'
import { gio, ngay, ngayGio, ngaySinh, ngayVN, tien } from '../shared/dinhDang.ts'
import { NHAN_QUAN_HE, type BacSi, type HoSo, type LoaiLich, type YeuCauDatLich } from '../shared/kieu.ts'
import { BieuTuong, ChuCai, DaiCapCuu, DangTai, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'
import { FormHoSo } from './HoSoPage.tsx'
import { ThongTinBS } from './TimBacSiPage.tsx'

/**
 * Bước hiện tại nằm trong history.state để nút Back của điện thoại lùi đúng một bước.
 * `du[i]`: bước i đã đủ dữ liệu chưa; không cho đứng sau bước còn thiếu (ví dụ sau khi tải lại trang).
 */
export function useBuoc(du: boolean[]) {
  const viTri = useLocation()
  const chuyen = useNavigate()
  const thieu = du.indexOf(false)
  const buoc = Math.min((viTri.state as { buoc?: number } | null)?.buoc ?? 0, thieu < 0 ? du.length : thieu)
  const di = (n: number) => {
    if (n < buoc) chuyen(n - buoc)
    else chuyen(viTri.pathname + viTri.search, { state: { buoc: n } })
    window.scrollTo(0, 0)
  }
  return [buoc, di] as const
}

export function KhungBuoc({ loai, ten, tieuDe, buoc, tong, du, di, nutCuoi, gui, dangGui, children }: {
  loai: LoaiLich; ten: string; tieuDe: string; buoc: number; tong: number; du: boolean; di: (n: number) => void
  nutCuoi: string; gui: () => void; dangGui: boolean; children: ReactNode
}) {
  const cuoi = buoc === tong - 1
  return (
    <div className="datLich">
      <div className={`dauDat ${loai === 'TU_VAN' ? 'tu-van' : 'tai-nha'}`}>
        <h1>{ten}</h1>
        <img src={`/art/${loai === 'TU_VAN' ? 'tu-van' : 'tai-nha'}.svg`} alt="" width="104" height="96" />
      </div>
      <DaiCapCuu />
      <div className="thanh" aria-hidden="true">{Array.from({ length: tong }, (_, i) => <i key={i} className={i <= buoc ? 'on' : ''} />)}</div>
      <section className="hop">
        <small>Bước {buoc + 1}/{tong}</small>
        <h2>{tieuDe}</h2>
        {children}
      </section>
      <button type="button" className="chinh" disabled={!du || dangGui} onClick={cuoi ? gui : () => di(buoc + 1)}>
        {cuoi ? nutCuoi : <>Tiếp tục<BieuTuong ten="arr" co={20} /></>}
      </button>
      {buoc > 0 && !dangGui && <p><button type="button" onClick={() => di(buoc - 1)}><BieuTuong ten="back" co={20} />Quay lại</button></p>}
    </div>
  )
}

export const DangThanhToan = () => (
  <div className="datLich">
    <DaiCapCuu />
    <p className="hop trangThai dangTai" role="status">Đang xử lý thanh toán…</p>
  </div>
)

export function ChonBacSi({ ds, chon, dat }: { ds: BacSi[]; chon?: number; dat: (b: BacSi) => void }) {
  if (!ds.length) return <Trong chu="Chưa có bác sĩ phù hợp" icon="doc" />
  return <>{ds.map((b) => (
    <button key={b.id} type="button" className={`the ${chon === b.id ? 'chon' : ''}`} aria-pressed={chon === b.id} onClick={() => dat(b)}>
      <ThongTinBS bs={b} />
    </button>
  ))}</>
}

export function ChonHoSo({ chon, dat }: { chon?: number; dat: (h: HoSo) => void }) {
  const { duLieu, loi, taiLai } = useTai(() => api.layHoSo())
  const [them, datThem] = useState(false)
  if (them) return <FormHoSo xong={(h) => { dat(h); datThem(false); taiLai() }} huy={() => datThem(false)} />
  return (
    <>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {duLieu?.map((h) => (
        <button key={h.id} type="button" className={`the ${chon === h.id ? 'chon' : ''}`} aria-pressed={chon === h.id} onClick={() => dat(h)}>
          <span className="bs">
            <ChuCai ten={h.hoTen} />
            <span><b>{h.hoTen}</b><small>{NHAN_QUAN_HE[h.quanHe]} · sinh {ngaySinh(h.ngaySinh)}</small></span>
          </span>
        </button>
      ))}
      <button type="button" onClick={() => datThem(true)}><BieuTuong ten="plus" co={20} />Thêm người khám</button>
    </>
  )
}

/** 14 ngày tới, ghi chú ngày bác sĩ đã kín hoặc không nhận lịch. Đặt `key` theo bác sĩ. */
export function ChonNgay({ bacSiId, loai, chon, dat }: { bacSiId: number; loai: LoaiLich; chon: string; dat: (n: string) => void }) {
  const cacNgay = Array.from({ length: 14 }, (_, i) => ngayVN(i))
  // shortcut: hỏi 14 lần API khung giờ; khi chậm thì thêm một API trả tình trạng cả 14 ngày.
  // Lỗi thì chỉ mất ghi chú, vẫn chọn ngày được.
  const { duLieu } = useTai(() => Promise.all(cacNgay.map((n) => api.layKhungTrong(bacSiId, n, loai))))
  const ghiChu = (i: number) => {
    const ds = duLieu?.[i]
    if (!ds || ds.some((k) => !k.daDat)) return null
    return ds.length ? 'Hết chỗ' : 'Không có lịch'
  }
  return (
    <div className="luoi ngay" role="group" aria-label="Ngày khám, trong 14 ngày tới">
      {cacNgay.map((n, i) => (
        <button key={n} type="button" className={chon === n ? 'chon' : ''} aria-pressed={chon === n} onClick={() => dat(n)}>
          <span>{ngay(n).replace(/\/\d{4}$/, '')}{ghiChu(i) && <small>{ghiChu(i)}</small>}</span>
        </button>
      ))}
    </div>
  )
}

/** Khung giờ của một bác sĩ trong ngày, giờ đã đặt bị khóa; hết chỗ thì gợi ý bác sĩ khác cùng chuyên khoa. Đặt `key` theo bác sĩ + ngày. */
export function ChonGio({ bacSi, ngayKham, loai, chon, dat, khac, doiBacSi }: {
  bacSi: BacSi; ngayKham: string; loai: LoaiLich; chon: string; dat: (g: string) => void; khac: BacSi[]; doiBacSi: (b: BacSi) => void
}) {
  const { duLieu, loi, taiLai } = useTai(() => api.layKhungTrong(bacSi.id, ngayKham, loai))
  if (loi) return <Loi thongBao={loi} thuLai={taiLai} />
  if (!duLieu) return <DangTai />
  const conCho = duLieu.some((k) => !k.daDat)
  const goiY = khac.filter((b) => b.id !== bacSi.id)
  return (
    <>
      <div className="luoi" role="group" aria-label="Giờ khám">
        {duLieu.map((k) => (
          <button key={k.batDau} type="button" disabled={k.daDat} className={chon === k.batDau ? 'chon' : ''} aria-pressed={chon === k.batDau} onClick={() => dat(k.batDau)}>
            {gio(k.batDau)}{k.daDat && <small>Đã đặt</small>}
          </button>
        ))}
      </div>
      {!conCho && (
        <>
          <p role="status">{bacSi.hoTen} đã hết khung trống ngày {ngay(ngayKham)}. Hãy chọn ngày khác{goiY.length ? ' hoặc bác sĩ cùng chuyên khoa:' : '.'}</p>
          {goiY.length > 0 && <ChonBacSi ds={goiY} dat={doiBacSi} />}
        </>
      )}
    </>
  )
}

export const TomTat = ({ dong }: { dong: [string, ReactNode][] }) => (
  <dl>{dong.map(([ten, giaTri]) => <div key={ten}><dt>{ten}</dt><dd>{giaTri}</dd></div>)}</dl>
)

export const ChinhSachHuy = () => (
  <p><small>Hủy trước giờ hẹn từ 4 giờ hoàn 100%, từ 1 đến 4 giờ hoàn 50%, dưới 1 giờ không hoàn. Bác sĩ từ chối mà bạn tự hủy thì hoàn 100%.</small></p>
)

/** Bước xác nhận: hỏi máy chủ giá (và kiểm tra lại khung giờ) rồi hiện tóm tắt. */
export function XacNhan({ yeuCau, bacSi, hoSo, them, coGia, loiKhung }: {
  yeuCau: YeuCauDatLich; bacSi: BacSi; hoSo: HoSo; them?: [string, ReactNode][]
  coGia: (co: boolean) => void; loiKhung: (e: LoiApi) => boolean
}) {
  const { duLieu, loi, taiLai } = useTai(async () => {
    coGia(false)
    try {
      const gia = await api.xemTruocLich(yeuCau)
      coGia(true)
      return gia
    } catch (e) {
      // Khung giờ hỏng thì trang cha đưa về bước chọn giờ.
      if (loiKhung(e as LoiApi)) return undefined
      throw e
    }
  })
  return (
    <>
      <TomTat dong={[
        ['Bác sĩ', bacSi.hoTen],
        ['Thời gian', ngayGio(yeuCau.thoiGianBatDau)],
        ['Người khám', hoSo.hoTen],
        ...them ?? [],
        ['Triệu chứng', yeuCau.trieuChung],
        ...duLieu ? [
          ['Giá dịch vụ', tien(duLieu.giaDichVu)],
          ['Phí đi lại', tien(duLieu.phiDiLai)],
          ['Tổng cộng', tien(duLieu.tongTien)],
        ] as [string, ReactNode][] : [],
      ]} />
      {!duLieu && !loi && <DangTai />}
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      <ChinhSachHuy />
    </>
  )
}

export const laLoiKhung = (e: LoiApi) => e.maLoi === 'KHUNG_GIO_TRUNG' || e.maLoi === 'KHUNG_GIO_KHONG_HOP_LE'

/** Gửi đặt lịch; trả trực tuyến thì giả lập xử lý 1 giây. Nút bị khóa khi `dangGui`. */
export function useDatLich(loiKhung: (e: LoiApi) => boolean) {
  const chuyen = useNavigate()
  const [dangGui, datDangGui] = useState(false)
  const [loi, datLoi] = useState<string>()
  // Hai cú bấm có thể tới trước khi nút kịp bị khóa; ref chặn ngay lập tức.
  const khoa = useRef(false)
  async function gui(yeuCau: YeuCauDatLich) {
    if (khoa.current) return
    khoa.current = true
    datDangGui(true)
    datLoi(undefined)
    try {
      if (yeuCau.hinhThucThanhToan === 'TRUC_TUYEN') await new Promise((r) => setTimeout(r, 1000))
      const lich = await api.datLich(yeuCau)
      chuyen(`/lich-hen/${lich.id}`, { replace: true, state: { moiDat: true } })
    } catch (e) {
      khoa.current = false
      datDangGui(false)
      if (!loiKhung(e as LoiApi)) datLoi((e as LoiApi).thongBao)
    }
  }
  return { dangGui, loi, gui }
}

export const giaDichVu = (ten: string, gia: number) => `${ten} · ${tien(gia)}`
