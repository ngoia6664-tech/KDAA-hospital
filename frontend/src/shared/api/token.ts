// Nơi duy nhất đọc/ghi token đăng nhập.
const KHOA = 'khamnha_token'
export const layToken = () => localStorage.getItem(KHOA)
export const luuToken = (token: string | null) =>
  token ? localStorage.setItem(KHOA, token) : localStorage.removeItem(KHOA)
