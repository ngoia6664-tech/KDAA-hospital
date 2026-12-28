// Thanh toán giả lập: luôn thành công, chỉ ghi vào CSDL. Sau này thay bằng VnpayAdapter.
import { randomBytes } from 'crypto';
import { PoolClient } from 'pg';
import { IThanhToan } from './IThanhToan';
import { ThanhToanRepository } from './ThanhToanRepository';

export class GiaLapAdapter implements IThanhToan {
  constructor(private repo: ThanhToanRepository) {}

  thanhToan(maLich: number, soTien: number, client?: PoolClient) {
    return this.repo.them(maLich, `GL${Date.now()}${randomBytes(4).toString('hex')}`, soTien, 'GIA_LAP', client);
  }
  hoanTien(maGD: number, soTien: number, tiLe: number, lyDo: string, client?: PoolClient) {
    return this.repo.themHoanTien(maGD, soTien, tiLe, lyDo, client);
  }
  timTheoLich(maLich: number) {
    return this.repo.timTheoLich(maLich);
  }
}
