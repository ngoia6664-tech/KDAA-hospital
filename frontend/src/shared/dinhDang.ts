// Hiện ngày giờ theo giờ Việt Nam và tiền đồng.
const MUI = 'Asia/Ho_Chi_Minh'
const fGio = new Intl.DateTimeFormat('vi-VN', { timeZone: MUI, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const fNgay = new Intl.DateTimeFormat('vi-VN', { timeZone: MUI, weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })
const fISO = new Intl.DateTimeFormat('en-CA', { timeZone: MUI, year: 'numeric', month: '2-digit', day: '2-digit' })

export const gio = (iso: string | Date) => fGio.format(new Date(iso))
// "YYYY-MM-DD" (ngày thuần) cũng hiện đúng vì 00:00 UTC vẫn là cùng ngày ở Việt Nam.
export const ngay = (iso: string | Date) => fNgay.format(new Date(iso))
const fNgaySinh = new Intl.DateTimeFormat('vi-VN', { timeZone: MUI, day: '2-digit', month: '2-digit', year: 'numeric' })
/** Ngày sinh: không kèm thứ. */
export const ngaySinh = (iso: string) => fNgaySinh.format(new Date(iso))
export const ngayGio = (iso: string | Date) => `${gio(iso)}, ${ngay(iso)}`
const fThu = new Intl.DateTimeFormat('vi-VN', { timeZone: MUI, weekday: 'long', day: '2-digit', month: '2-digit' })
/** "Thứ Ba, 29/12" cho thẻ lịch hẹn. */
export const thuNgay = (iso: string | Date) => fThu.format(new Date(iso))
/** Chữ cái đầu của hai từ cuối trong họ tên, cho avatar. */
export const chuTat = (hoTen: string) => hoTen.trim().split(/\s+/).slice(-2).map((t) => t[0]).join('').toUpperCase()
export const tien = (so: number) => `${so.toLocaleString('vi-VN')}đ`

/** Ngày "YYYY-MM-DD" theo giờ Việt Nam, cộng thêm `them` ngày so với `moc`. */
export const ngayVN = (them = 0, moc = Date.now()) => fISO.format(new Date(moc + them * 86400000))
/** Đã đến ngày hẹn chưa (theo ngày Việt Nam): trước đó bác sĩ chưa được bấm "Đang đến", "Đang khám". */
export const denNgayHen = (iso: string) => ngayVN() >= ngayVN(0, Date.parse(iso))
/** "YYYY-MM-DD" + "HH:MM" giờ Việt Nam (UTC+7, không đổi giờ mùa) → chuỗi ISO UTC. */
export const thoiDiemVN = (ngayStr: string, gioStr: string) => new Date(`${ngayStr}T${gioStr}:00+07:00`).toISOString()
