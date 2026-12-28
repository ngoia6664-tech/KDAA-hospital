// Giao diện của ThanhToanSubsystem. Service chỉ biết interface này.
import { PoolClient } from 'pg';
import { GiaoDich, HoanTien } from '../../domain/kieu';

export interface IThanhToan {
  thanhToan(maLich: number, soTien: number, client?: PoolClient): Promise<GiaoDich>;
  hoanTien(maGD: number, soTien: number, tiLe: number, lyDo: string, client?: PoolClient): Promise<HoanTien>;
  timTheoLich(maLich: number): Promise<GiaoDich | null>;
}
