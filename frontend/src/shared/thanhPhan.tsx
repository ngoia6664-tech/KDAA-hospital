// Thành phần dùng chung: đang tải, trống, lỗi, dải 115, hộp thoại và hook tải dữ liệu.
import { useCallback, useEffect, useRef, useState, type DependencyList, type FormEvent, type ReactNode } from 'react'
import type { LoiApi } from './api/index.ts'
import { chuTat } from './dinhDang.ts'

/** Icon từ sprite của bộ thiết kế, tô theo màu chữ. */
export const BieuTuong = ({ ten, co = 24 }: { ten: string; co?: number }) => (
  <svg className="bieuTuong" width={co} height={co} aria-hidden="true"><use href={`/icons/sprite.svg#${ten}`} width="100%" height="100%" /></svg>
)

export const DangTai = () => <p className="trangThai dangTai" role="status">Đang tải…</p>
export const Trong = ({ chu = 'Chưa có dữ liệu', icon = 'info' }: { chu?: string; icon?: string }) => (
  <p className="trangThai rong"><span><BieuTuong ten={icon} /></span>{chu}</p>
)

/** Avatar chữ cái của một người. */
export const ChuCai = ({ ten }: { ten: string }) => <span className="chuCai" aria-hidden="true">{chuTat(ten)}</span>

/** Điểm đánh giá: 5 sao tô theo màu, kèm số để không chỉ dựa vào màu. */
export const Sao = ({ so }: { so: number }) => (
  <span className="sao" role="img" aria-label={`${so} trên 5 sao`}>
    {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n <= so ? 'co' : ''}><BieuTuong ten="star" co={18} /></span>)}
    <b aria-hidden="true">{so}/5</b>
  </span>
)

export function Loi({ thongBao, thuLai }: { thongBao: string; thuLai?: () => void }) {
  return (
    <div className="loi" role="alert">
      <p><BieuTuong ten="info" co={20} /><span>{thongBao}</span></p>
      {thuLai && <button type="button" onClick={thuLai}>Thử lại</button>}
    </div>
  )
}

/** QT-11: phải có trên mọi bước đặt lịch. */
export const DaiCapCuu = () => (
  <p className="canhbao capCuuNho"><BieuTuong ten="phone" co={20} /><span>Khó thở, đau ngực, co giật, chảy máu nhiều: <a href="tel:115">gọi ngay 115</a>.</span></p>
)


/** Gọi API khi `phuThuoc` đổi; trả dữ liệu, lỗi và hàm tải lại. Bỏ qua kết quả cũ về muộn. */
export function useTai<T>(goi: () => Promise<T>, phuThuoc: DependencyList = []) {
  const [duLieu, datDuLieu] = useState<T>()
  const [loi, datLoi] = useState<string>()
  const [lan, datLan] = useState(0)
  useEffect(() => {
    let conDung = true
    datLoi(undefined)
    goi().then(
      (d) => { if (conDung) datDuLieu(d) },
      (e: LoiApi) => { if (conDung) datLoi(e.thongBao) },
    )
    return () => { conDung = false }
  }, [...phuThuoc, lan])
  return { duLieu, loi, taiLai: useCallback(() => datLan((n) => n + 1), []) }
}

/** Hộp thoại dùng <dialog> của trình duyệt: tự giữ focus, Esc để đóng. */
export function HopThoai({ ten, dong, children }: { ten: string; dong: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (!ref.current!.open) ref.current!.showModal() }, [])
  return (
    <dialog ref={ref} aria-label={ten} onClose={dong}>
      <h2>{ten}</h2>
      {children}
    </dialog>
  )
}

/** Hộp thoại có một nút thực hiện: khóa khi đang gửi, hiện lỗi tại chỗ, xong thì đóng. Ô nhập trong `children` đọc qua FormData. */
export function HopXacNhan({ ten, nut, nguy, dong, lam, children }: {
  ten: string; nut: string; nguy?: boolean; dong: () => void; lam: (o: FormData) => Promise<unknown>; children: ReactNode
}) {
  const [loi, datLoi] = useState<string>()
  const [dangGui, datDangGui] = useState(false)
  const khoa = useRef(false)

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (khoa.current) return
    khoa.current = true
    datDangGui(true)
    datLoi(undefined)
    try {
      await lam(new FormData(e.currentTarget))
      dong()
    } catch (err) {
      datLoi((err as LoiApi).thongBao)
      khoa.current = false
      datDangGui(false)
    }
  }

  return (
    <HopThoai ten={ten} dong={dong}>
      <form onSubmit={gui}>
        {children}
        {loi && <Loi thongBao={loi} />}
        <div className="hang">
          <button type="button" onClick={dong}>Quay lại</button>
          <button className={nguy ? 'nguy' : 'chinh'} disabled={dangGui}>{dangGui ? 'Đang gửi…' : nut}</button>
        </div>
      </form>
    </HopThoai>
  )
}
