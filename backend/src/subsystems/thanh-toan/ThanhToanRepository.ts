// Bảng thanh_toan và hoan_tien.
import { Db, pool } from '../../common/db';
import { GiaoDich, HoanTien } from '../../domain/kieu';

const COT_GD = `id, lich_hen_id AS "lichHenId", ma_giao_dich AS "maGiaoDich", so_tien AS "soTien", phuong_thuc AS "phuongThuc"`;
const COT_HT = `h.id, h.so_tien AS "soTien", h.ti_le AS "tiLe", h.thoi_diem AS "thoiDiem"`;

export class ThanhToanRepository {
  async them(maLich: number, maGiaoDich: string, soTien: number, phuongThuc: 'GIA_LAP' | 'TIEN_MAT', db: Db = pool): Promise<GiaoDich> {
    return (await db.query(`INSERT INTO thanh_toan (lich_hen_id, ma_giao_dich, so_tien, phuong_thuc) VALUES ($1,$2,$3,$4) RETURNING ${COT_GD}`,
      [maLich, maGiaoDich, soTien, phuongThuc])).rows[0];
  }
  async themHoanTien(maGD: number, soTien: number, tiLe: number, lyDo: string, db: Db = pool): Promise<HoanTien> {
    return (await db.query(`INSERT INTO hoan_tien AS h (thanh_toan_id, so_tien, ti_le, ly_do) VALUES ($1,$2,$3,$4) RETURNING ${COT_HT}`,
      [maGD, soTien, tiLe, lyDo])).rows[0];
  }
  async timTheoLich(maLich: number): Promise<GiaoDich | null> {
    return (await pool.query(`SELECT ${COT_GD} FROM thanh_toan WHERE lich_hen_id = $1`, [maLich])).rows[0] ?? null;
  }
  async timHoanTien(maLich: number): Promise<HoanTien | null> {
    return (await pool.query(`SELECT ${COT_HT} FROM hoan_tien h JOIN thanh_toan t ON t.id = h.thanh_toan_id WHERE t.lich_hen_id = $1`, [maLich])).rows[0] ?? null;
  }
}
