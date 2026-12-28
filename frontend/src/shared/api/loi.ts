// Lỗi API cùng một dạng {maLoi, thongBao} cho cả http và mock.
export class LoiApi extends Error {
  status: number
  maLoi: string
  thongBao: string
  chiTiet?: Record<string, string>
  constructor(status: number, maLoi: string, thongBao: string, chiTiet?: Record<string, string>) {
    super(thongBao)
    this.status = status
    this.maLoi = maLoi
    this.thongBao = thongBao
    this.chiTiet = chiTiet
  }
}
