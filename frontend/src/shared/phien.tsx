// Phiên đăng nhập dùng chung toàn app.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, layToken, LoiApi, luuToken, SU_KIEN_HET_PHIEN } from './api/index.ts'
import type { NguoiDung, PhienDangNhap } from './kieu.ts'

interface Phien {
  nguoiDung: NguoiDung | null
  dangTai: boolean
  loi: string | null
  /** Lý do bị đăng xuất, hiện ở trang đăng nhập. */
  nhac: string | null
  vao(phien: PhienDangNhap): void
  dangXuat(): void
  taiLai(): void
}

const Ngu = createContext<Phien>(null!)
export const usePhien = () => useContext(Ngu)

export function NhaCungCapPhien({ children }: { children: ReactNode }) {
  const [nguoiDung, datNguoiDung] = useState<NguoiDung | null>(null)
  const [dangTai, datDangTai] = useState(() => !!layToken())
  const [loi, datLoi] = useState<string | null>(null)
  const [nhac, datNhac] = useState<string | null>(null)

  const taiLai = useCallback(() => {
    if (!layToken()) return
    datLoi(null)
    api.layToi()
      .then(datNguoiDung)
      // Hết phiên đã được xử lý bằng sự kiện; ở đây chỉ còn lỗi mạng, máy chủ.
      .catch((e: LoiApi) => { if (layToken()) datLoi(e.thongBao) })
      .finally(() => datDangTai(false))
  }, [])

  useEffect(() => {
    const hetPhien = (e: Event) => {
      datNguoiDung(null)
      datNhac((e as CustomEvent<string>).detail)
    }
    window.addEventListener(SU_KIEN_HET_PHIEN, hetPhien)
    taiLai()
    return () => window.removeEventListener(SU_KIEN_HET_PHIEN, hetPhien)
  }, [taiLai])

  const vao = (p: PhienDangNhap) => {
    luuToken(p.token)
    datNhac(null)
    datNguoiDung(p.nguoiDung)
  }
  const dangXuat = () => {
    luuToken(null)
    // Tải lại trang: xóa sạch state và không để người đăng nhập sau bị đưa về trang của người trước.
    window.location.assign('/dang-nhap')
  }

  return <Ngu.Provider value={{ nguoiDung, dangTai, loi, nhac, vao, dangXuat, taiLai }}>{children}</Ngu.Provider>
}
