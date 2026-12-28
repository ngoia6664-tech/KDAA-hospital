// Chat giữa bệnh nhân và bác sĩ của một lịch hẹn; rời trang thì phát "roi-phong".
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, type LoiApi } from '../api/index.ts'
import { gio, ngay, ngayGio } from '../dinhDang.ts'
import { giuPhong, kenh, useKhiCoThongBao } from '../kenh.ts'
import type { TinNhan } from '../kieu.ts'
import { usePhien } from '../phien.tsx'
import { BieuTuong, ChuCai, DangTai, Loi, Trong, useTai } from '../thanhPhan.tsx'
import { NutLienHe } from './ChiTietLichPage.tsx'

const TRANG = 50
/** Gộp và lọc trùng theo id (tin-moi tới cả người gửi). */
const gop = (a: TinNhan[], b: TinNhan[]) =>
  [...new Map([...a, ...b].map((t) => [t.id, t])).values()].sort((x, y) => x.id - y.id)

interface DangGui { khoa: number; noiDung: string; loi?: string }

function Chat({ id }: { id: number }) {
  const toi = usePhien().nguoiDung!
  const lichTai = useTai(() => api.layChiTietLich(id), [id])
  const lich = lichTai.duLieu
  const [kho, datKho] = useState<{ ds: TinNhan[]; conCu: boolean }>()
  const [loi, datLoi] = useState<string>()
  const [cho, datCho] = useState<DangGui[]>([])
  const [noiDung, datNoiDung] = useState('')
  const [dangTaiCu, datDangTaiCu] = useState(false)
  const soKhoa = useRef(0)
  const khungTin = useRef<HTMLDivElement>(null)

  const daXem = () => { kenh.gui('da-xem', { maLich: id }).catch(() => {}) }

  function taiMoi() {
    datLoi(undefined)
    api.layTinNhan(id).then((moi) => {
      // Vắng lâu hơn một trang tin thì bỏ danh sách cũ, để không hở đoạn giữa.
      datKho((k) => (!k || (moi.length === TRANG && !moi.some((t) => k.ds.some((c) => c.id === t.id)))
        ? { ds: moi, conCu: moi.length === TRANG }
        : { ...k, ds: gop(k.ds, moi) }))
      if (moi.some((t) => !t.daDoc && t.nguoiGuiId !== toi.id)) daXem()
    }, (e: LoiApi) => datLoi(e.thongBao))
  }

  async function taiCu() {
    datDangTaiCu(true)
    datLoi(undefined)
    try {
      const cu = await api.layTinNhan(id, kho!.ds[0].id)
      datKho((k) => ({ ds: gop(cu, k!.ds), conCu: cu.length === TRANG }))
    } catch (e) {
      datLoi((e as LoiApi).thongBao)
    }
    datDangTaiCu(false)
  }

  const moDuoc = lich?.trangThai === 'DA_XAC_NHAN' || lich?.trangThai === 'DANG_DEN' || lich?.trangThai === 'DANG_KHAM'

  useEffect(taiMoi, [])
  useEffect(() => kenh.nghe('tin-moi', (d) => {
    const t = d as TinNhan
    if (t.lichHenId !== id) return
    datKho((k) => k && { ...k, ds: gop(k.ds, [t]) })
    if (t.nguoiGuiId !== toi.id) daXem()
  }), [])
  useEffect(() => (moDuoc ? giuPhong(id, taiMoi) : undefined), [moDuoc])
  // Lịch đổi trạng thái (hoàn thành, hủy) thì ô nhập ẩn theo.
  useKhiCoThongBao((t) => { if (!t || t.lienKet === `/lich-hen/${id}`) lichTai.taiLai() })

  // Cuộn xuống khi có tin mới ở cuối; tải thêm tin cũ thì giữ nguyên chỗ đang đọc.
  const cuoi = kho?.ds.at(-1)?.id
  useLayoutEffect(() => {
    // Điện thoại: chỉ vùng tin nhắn cuộn. Máy tính: cả trang cuộn.
    const k = khungTin.current
    if (k) k.scrollTop = k.scrollHeight
    window.scrollTo(0, document.documentElement.scrollHeight)
  }, [cuoi, cho.length, !!lich])
  // Bàn phím bật lên hay xoay máy làm vùng tin thấp đi: giữ tin mới nhất trong tầm nhìn.
  useEffect(() => {
    const xuong = () => { const k = khungTin.current; if (k) k.scrollTop = k.scrollHeight }
    window.addEventListener('resize', xuong)
    return () => window.removeEventListener('resize', xuong)
  }, [])

  async function guiTin(tin: DangGui) {
    datCho((c) => [...c.filter((x) => x.khoa !== tin.khoa), { khoa: tin.khoa, noiDung: tin.noiDung }])
    try {
      const { tinNhan } = await kenh.gui('gui-tin', { maLich: id, noiDung: tin.noiDung })
      datKho((k) => k && { ...k, ds: gop(k.ds, [tinNhan!]) })
      datCho((c) => c.filter((x) => x.khoa !== tin.khoa))
    } catch (e) {
      const l = e as LoiApi
      datCho((c) => c.map((x) => (x.khoa === tin.khoa ? { ...x, loi: l.thongBao } : x)))
      if (l.maLoi === 'CHAT_CHUA_MO') lichTai.taiLai()
    }
  }

  function gui(e?: FormEvent) {
    e?.preventDefault()
    const chu = noiDung.trim()
    if (!chu) return
    datNoiDung('')
    guiTin({ khoa: ++soKhoa.current, noiDung: chu })
  }
  const enter = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); gui() }
  }

  if (lichTai.loi) return <Loi thongBao={lichTai.loi} thuLai={lichTai.taiLai} />
  if (!lich) return <DangTai />

  const laBacSi = toi.vaiTro === 'BAC_SI'
  return (
    <div className="hoiThoai">
      <div className="hop gon">
        <div className="bs">
          <ChuCai ten={laBacSi ? lich.nguoiKham.hoTen : lich.bacSi.hoTen} />
          <span>
            <h1>{laBacSi ? lich.nguoiKham.hoTen : lich.bacSi.hoTen}</h1>
            <Link to={`/lich-hen/${id}`} className="lienKet">Lịch #{id} · {ngayGio(lich.thoiGianBatDau)}</Link>
          </span>
        </div>
        {lich.lienHeBacSi && (laBacSi
          ? <NutLienHe lh={{ soDienThoai: null, zalo: null, email: null, linkMeet: lich.lienHeBacSi.linkMeet }} />
          : <NutLienHe lh={{ ...lich.lienHeBacSi, email: null }} />)}
      </div>

      {loi && <Loi thongBao={loi} thuLai={taiMoi} />}
      {!kho && !loi && <DangTai />}
      {kho?.conCu && <p><button type="button" disabled={dangTaiCu} onClick={taiCu}>{dangTaiCu ? 'Đang tải…' : 'Tải tin cũ hơn'}</button></p>}
      {kho?.ds.length === 0 && cho.length === 0 && <Trong chu="Chưa có tin nhắn" icon="chat" />}
      <div ref={khungTin} className="tinNhan" role="log" aria-label="Tin nhắn">
        {kho?.ds.map((t, i) => (
          <div key={t.id} className={t.nguoiGuiId === toi.id ? 'tin cuaToi' : 'tin'}>
            <p>{t.noiDung}</p>
            <small>
              {(i === 0 || ngay(kho.ds[i - 1].thoiGianGui) !== ngay(t.thoiGianGui)) && `${ngay(t.thoiGianGui)}, `}
              {gio(t.thoiGianGui)}
            </small>
          </div>
        ))}
        {cho.map((t) => (
          <div key={t.khoa} className="tin cuaToi">
            <p>{t.noiDung}</p>
            {t.loi
              ? <><small className="loi" role="alert">Chưa gửi được: {t.loi}</small> <button type="button" onClick={() => guiTin(t)}>Gửi lại</button></>
              : <small>Đang gửi…</small>}
          </div>
        ))}
      </div>

      {moDuoc && (
        <form className="soanTin" onSubmit={gui}>
          <label><span className="chiDoc">Tin nhắn</span>
            <textarea rows={1} placeholder="Nhập tin nhắn…" maxLength={1000} value={noiDung} onChange={(e) => datNoiDung(e.target.value)} onKeyDown={enter} />
          </label>
          <button className="chinh" disabled={!noiDung.trim()}><BieuTuong ten="send" co={20} />Gửi</button>
        </form>
      )}
      {!moDuoc && <p className="hop">Lịch đã đóng chat, bạn chỉ xem lại được tin nhắn.</p>}
    </div>
  )
}

export function ChatPage() {
  const id = Number(useParams().id)
  return <Chat key={id} id={id} />
}
