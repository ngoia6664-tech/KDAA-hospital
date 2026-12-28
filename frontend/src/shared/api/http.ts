// Gọi backend thật theo API.md.
import type { Api } from './kieuApi.ts'
import { LoiApi } from './loi.ts'
import { layToken } from './token.ts'

const GOC = `${import.meta.env.VITE_API_URL ?? ''}/api`

async function goi(method: string, duong: string, body?: unknown): Promise<Response> {
  const headers: Record<string, string> = {}
  const token = layToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const laForm = body instanceof FormData
  if (body !== undefined && !laForm) headers['Content-Type'] = 'application/json'
  let res: Response
  try {
    res = await fetch(GOC + duong, {
      method, headers,
      body: body === undefined ? undefined : laForm ? body : JSON.stringify(body),
    })
  } catch {
    throw new LoiApi(0, 'MAT_KET_NOI', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')
  }
  if (!res.ok) {
    const loi = await res.json().catch(() => null)
    throw new LoiApi(res.status, loi?.maLoi ?? 'LOI_MAY_CHU', loi?.thongBao ?? 'Máy chủ gặp lỗi, thử lại sau.', loi?.chiTiet)
  }
  return res
}

async function json<T>(method: string, duong: string, body?: unknown): Promise<T> {
  const res = await goi(method, duong, body)
  return (res.status === 204 ? undefined : await res.json()) as T
}
const get = <T>(d: string) => json<T>('GET', d)
const post = <T>(d: string, b?: unknown) => json<T>('POST', d, b)
const put = <T>(d: string, b: unknown) => json<T>('PUT', d, b)
const del = (d: string) => json<void>('DELETE', d)

/** Ghép query, bỏ tham số trống. */
function q(thamSo: object = {}) {
  const s = new URLSearchParams()
  for (const [k, v] of Object.entries(thamSo)) if (v !== undefined && v !== '') s.set(k, String(v))
  return s.size ? `?${s}` : ''
}

export const http: Api = {
  dangKy: (form) => post('/auth/dang-ky', form),
  dangNhap: (soDienThoai, matKhau) => post('/auth/dang-nhap', { soDienThoai, matKhau }),
  layToi: () => get('/auth/toi'),
  doiMatKhau: (matKhauCu, matKhauMoi) => put('/auth/doi-mat-khau', { matKhauCu, matKhauMoi }),
  layHoSo: () => get('/ho-so'),
  taoHoSo: (x) => post('/ho-so', x),
  suaHoSo: (id, x) => put(`/ho-so/${id}`, x),
  xoaHoSo: (id) => del(`/ho-so/${id}`),

  layChuyenKhoa: () => get('/chuyen-khoa'),
  layDichVu: (loai) => get(`/dich-vu${q({ loai })}`),
  layKhuVuc: () => get('/khu-vuc'),
  layBacSi: (loc) => get(`/bac-si${q(loc)}`),
  layChiTietBacSi: (id) => get(`/bac-si/${id}`),
  layKhungTrong: (id, ngay, loai) => get(`/bac-si/${id}/khung-trong${q({ ngay, loai })}`),

  xemTruocLich: (x) => post('/lich-hen/xem-truoc', x),
  datLich: (x) => post('/lich-hen', x),
  layLichHen: (loc) => get(`/lich-hen${q(loc)}`),
  layChiTietLich: (id) => get(`/lich-hen/${id}`),
  xacNhanLich: (id, linkMeet) => post(`/lich-hen/${id}/xac-nhan`, linkMeet ? { linkMeet } : {}),
  tuChoiLich: (id, lyDo) => post(`/lich-hen/${id}/tu-choi`, { lyDo }),
  dangDen: (id) => post(`/lich-hen/${id}/dang-den`),
  dangKham: (id) => post(`/lich-hen/${id}/dang-kham`),
  ghiKetQua: (id, x) => post(`/lich-hen/${id}/ket-qua`, x),
  xemTruocHuy: (id) => get(`/lich-hen/${id}/xem-truoc-huy`),
  huyLich: (id, lyDo) => post(`/lich-hen/${id}/huy`, { lyDo }),
  danhGiaLich: (id, soSao, nhanXet) => post(`/lich-hen/${id}/danh-gia`, { soSao, nhanXet }),
  layTinNhan: (id, truoc) => get(`/lich-hen/${id}/tin-nhan${q({ truoc })}`),

  layLichRanh: () => get('/lich-ranh'),
  taoLichRanh: (x) => post('/lich-ranh', x),
  suaLichRanh: (id, x) => put(`/lich-ranh/${id}`, x),
  xoaLichRanh: (id) => del(`/lich-ranh/${id}`),
  suaThongTinBacSi: (x) => put('/bac-si/toi', x),

  layTaiKhoan: (loc) => get(`/quan-tri/tai-khoan${q(loc)}`),
  layAnhChungChi: async (id) => (await goi('GET', `/quan-tri/bac-si/${id}/anh-chung-chi`)).blob(),
  duyetBacSi: (id) => post(`/quan-tri/bac-si/${id}/duyet`),
  tuChoiBacSi: (id, lyDo) => post(`/quan-tri/bac-si/${id}/tu-choi`, { lyDo }),
  khoaTaiKhoan: (id) => post(`/quan-tri/tai-khoan/${id}/khoa`),
  moKhoaTaiKhoan: (id) => post(`/quan-tri/tai-khoan/${id}/mo-khoa`),
  qtLayChuyenKhoa: () => get('/quan-tri/chuyen-khoa'),
  qtTaoChuyenKhoa: (x) => post('/quan-tri/chuyen-khoa', x),
  qtSuaChuyenKhoa: (id, x) => put(`/quan-tri/chuyen-khoa/${id}`, x),
  qtXoaChuyenKhoa: (id) => del(`/quan-tri/chuyen-khoa/${id}`),
  qtLayDichVu: () => get('/quan-tri/dich-vu'),
  qtTaoDichVu: (x) => post('/quan-tri/dich-vu', x),
  qtSuaDichVu: (id, x) => put(`/quan-tri/dich-vu/${id}`, x),
  qtXoaDichVu: (id) => del(`/quan-tri/dich-vu/${id}`),
  qtLayKhuVuc: () => get('/quan-tri/khu-vuc'),
  qtTaoKhuVuc: (x) => post('/quan-tri/khu-vuc', x),
  qtSuaKhuVuc: (id, x) => put(`/quan-tri/khu-vuc/${id}`, x),
  qtXoaKhuVuc: (id) => del(`/quan-tri/khu-vuc/${id}`),
  doiBacSi: (id, bacSiId) => post(`/quan-tri/lich-hen/${id}/doi-bac-si`, { bacSiId }),
  qtHuyLich: (id, lyDo) => post(`/quan-tri/lich-hen/${id}/huy`, { lyDo }),
  layThongKe: (nam) => get(`/quan-tri/thong-ke${q({ nam })}`),

  layThongBao: () => get('/thong-bao'),
  docThongBao: (id) => post(`/thong-bao/${id}/da-doc`),
  docTatCaThongBao: () => post('/thong-bao/da-doc-tat-ca'),
}
