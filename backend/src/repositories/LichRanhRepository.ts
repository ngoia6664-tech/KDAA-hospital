// Bảng lich_ranh.
import { Db, pool } from '../common/db';
import { KhungGioRanh } from '../domain/kieu';

const COT = `id, ngay, to_char(gio_bat_dau, 'HH24:MI') AS "gioBatDau", to_char(gio_ket_thuc, 'HH24:MI') AS "gioKetThuc"`;

export class LichRanhRepository {
  async danhSach(bacSiId: number, tuNgay: string) {
    return (await pool.query(`SELECT ${COT} FROM lich_ranh WHERE bac_si_id=$1 AND ngay >= $2 ORDER BY ngay, gio_bat_dau`, [bacSiId, tuNgay])).rows;
  }
  /** khoa = true: khóa dòng đến hết giao tác, để người đặt cùng ngày xếp hàng (không deadlock) và bác sĩ không xóa khung đúng lúc đó. */
  async theoNgay(bacSiId: number, ngay: string, db: Db = pool, khoa = false): Promise<KhungGioRanh[]> {
    return (await db.query(`SELECT ${COT} FROM lich_ranh WHERE bac_si_id=$1 AND ngay=$2 ORDER BY gio_bat_dau ${khoa ? 'FOR UPDATE' : ''}`, [bacSiId, ngay])).rows;
  }
  async timDeSua(id: number, bacSiId: number, db: Db): Promise<KhungGioRanh | undefined> {
    return (await db.query(`SELECT ${COT} FROM lich_ranh WHERE id=$1 AND bac_si_id=$2 FOR UPDATE`, [id, bacSiId])).rows[0];
  }
  async coChong(bacSiId: number, d: KhungGioRanh, boQuaId: number, db: Db): Promise<boolean> {
    return (await db.query('SELECT 1 FROM lich_ranh WHERE bac_si_id=$1 AND ngay=$2 AND gio_bat_dau < $4 AND gio_ket_thuc > $3 AND id <> $5',
      [bacSiId, d.ngay, d.gioBatDau, d.gioKetThuc, boQuaId])).rowCount! > 0;
  }
  async them(bacSiId: number, d: KhungGioRanh, db: Db) {
    return (await db.query(`INSERT INTO lich_ranh (bac_si_id, ngay, gio_bat_dau, gio_ket_thuc) VALUES ($1,$2,$3,$4) RETURNING ${COT}`,
      [bacSiId, d.ngay, d.gioBatDau, d.gioKetThuc])).rows[0];
  }
  async sua(id: number, d: KhungGioRanh, db: Db) {
    return (await db.query(`UPDATE lich_ranh SET ngay=$2, gio_bat_dau=$3, gio_ket_thuc=$4 WHERE id=$1 RETURNING ${COT}`,
      [id, d.ngay, d.gioBatDau, d.gioKetThuc])).rows[0];
  }
  async xoa(id: number, db: Db) {
    await db.query('DELETE FROM lich_ranh WHERE id=$1', [id]);
  }
}
