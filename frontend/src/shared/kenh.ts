// Kênh thời gian thực (API.md mục 8): Socket.IO thật, hoặc kênh giả khi VITE_MOCK=1.
import { useEffect, useRef } from 'react'
import { io, type Socket } from 'socket.io-client'
import { api, layToken, LoiApi } from './api/index.ts'
import { kenhGia, type Kenh } from './api/mock.ts'
import type { ThongBao } from './kieu.ts'

let s: Socket | undefined
function may() {
  if (s) return s
  s = io(import.meta.env.VITE_API_URL || window.location.origin, { auth: (cb) => cb({ token: layToken() }) })
  // Máy chủ từ chối hoặc chủ động ngắt thì không tự nối lại: hỏi REST (hết phiên, bị khóa sẽ tự đăng xuất).
  const kiemTra = () => { api.layToi().then(() => setTimeout(() => s?.connect(), 3000), () => {}) }
  s.on('connect_error', () => { if (!s?.active) kiemTra() })
  s.on('disconnect', (lyDo) => { if (lyDo === 'io server disconnect') kiemTra() })
  return s
}

const kenhThat: Kenh = {
  async gui(suKien, duLieu) {
    const kq = await may().timeout(8000).emitWithAck(suKien, duLieu).catch(() => {
      throw new LoiApi(0, 'MAT_KET_NOI', 'Không kết nối được máy chủ')
    })
    if (!kq.ok) throw new LoiApi(0, kq.maLoi, kq.thongBao)
    return kq
  },
  nghe(suKien, ham) {
    // 'reconnect' là sự kiện của Manager, không phải của socket.
    const nguon = (suKien === 'reconnect' ? may().io : may()) as unknown as {
      on(e: string, h: typeof ham): void; off(e: string, h: typeof ham): void
    }
    nguon.on(suKien, ham)
    return () => nguon.off(suKien, ham)
  },
  ngat() {
    s?.disconnect()
    s = undefined
  },
}

export const kenh = import.meta.env.VITE_MOCK === '1' ? kenhGia : kenhThat

const soNguoiO = new Map<number, number>()

/**
 * Vào phòng chat và vào lại sau mỗi lần kết nối lại; `sauKhiVao` để tải lại tin.
 * Trả hàm rời phòng: chỉ gửi "roi-phong" sau khi "vao-phong" đã xong, nếu không máy chủ có thể xử lý ngược thứ tự.
 */
export function giuPhong(maLich: number, sauKhiVao: () => void) {
  let cho: Promise<unknown>
  const vao = () => { cho = kenh.gui('vao-phong', { maLich }).then(sauKhiVao, () => {}) }
  soNguoiO.set(maLich, (soNguoiO.get(maLich) ?? 0) + 1)
  vao()
  const thoi = kenh.nghe('connect', vao)
  return () => {
    thoi()
    soNguoiO.set(maLich, soNguoiO.get(maLich)! - 1)
    cho.finally(() => { if (!soNguoiO.get(maLich)) kenh.gui('roi-phong', { maLich }).catch(() => {}) })
  }
}

/** Gọi `lam` khi có thông báo mới, và (không kèm thông báo) sau khi mất mạng rồi nối lại. */
export function useKhiCoThongBao(lam: (t?: ThongBao) => void) {
  const moiNhat = useRef(lam)
  moiNhat.current = lam
  useEffect(() => {
    const a = kenh.nghe('thong-bao', (t) => moiNhat.current(t as ThongBao))
    const b = kenh.nghe('reconnect', () => moiNhat.current())
    return () => { a(); b() }
  }, [])
}
