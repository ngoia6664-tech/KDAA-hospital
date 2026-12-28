// Chọn API giả hay thật; hết phiên hoặc bị khóa thì đăng xuất.
import { http } from './http.ts'
import type { Api } from './kieuApi.ts'
import { LoiApi } from './loi.ts'
import { mock } from './mock.ts'
import { layToken, luuToken } from './token.ts'

export { LoiApi, layToken, luuToken }
export const SU_KIEN_HET_PHIEN = 'khamnha:het-phien'
const goc = import.meta.env.VITE_MOCK === '1' ? mock : http

export const api = Object.fromEntries(
  Object.entries(goc).map(([ten, ham]) => [ten, (...thamSo: unknown[]) =>
    (ham as (...a: unknown[]) => Promise<unknown>)(...thamSo).catch((e: unknown) => {
      if (e instanceof LoiApi && (e.maLoi === 'CHUA_DANG_NHAP' || e.maLoi === 'TAI_KHOAN_BI_KHOA') && layToken()) {
        luuToken(null)
        window.dispatchEvent(new CustomEvent(SU_KIEN_HET_PHIEN, { detail: e.thongBao }))
      }
      throw e
    })]),
) as unknown as Api
