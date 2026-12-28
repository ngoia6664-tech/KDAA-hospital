// Bảng ket_qua_kham.
import { Db, pool } from '../common/db';
import { KetQuaKham } from '../domain/kieu';

export class KetQuaKhamRepository {
  async them(maLich: number, d: KetQuaKham, db: Db) {
    await db.query('INSERT INTO ket_qua_kham (lich_hen_id, chan_doan, chi_so, loi_dan) VALUES ($1,$2,$3,$4)', [maLich, d.chanDoan, d.chiSo ?? null, d.loiDan || null]);
  }
  async tim(maLich: number) {
    return (await pool.query(
      `SELECT chan_doan AS "chanDoan", chi_so AS "chiSo", loi_dan AS "loiDan", ngay_ghi AS "ngayGhi" FROM ket_qua_kham WHERE lich_hen_id = $1`, [maLich])).rows[0];
  }
}
