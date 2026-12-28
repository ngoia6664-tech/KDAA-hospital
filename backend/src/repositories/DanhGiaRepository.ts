// Bảng danh_gia.
import { Db, pool } from '../common/db';

export class DanhGiaRepository {
  async them(maLich: number, soSao: number, nhanXet: string | null, db: Db) {
    await db.query('INSERT INTO danh_gia (lich_hen_id, so_sao, nhan_xet) VALUES ($1,$2,$3)', [maLich, soSao, nhanXet]);
  }
  async timTheoLich(maLich: number) {
    return (await pool.query(`SELECT so_sao AS "soSao", nhan_xet AS "nhanXet", ngay FROM danh_gia WHERE lich_hen_id = $1`, [maLich])).rows[0];
  }
  async theoBacSi(bacSiId: number) {
    return (await pool.query(
      `SELECT d.so_sao AS "soSao", d.nhan_xet AS "nhanXet", d.ngay FROM danh_gia d JOIN lich_hen l ON l.id = d.lich_hen_id
       WHERE l.bac_si_id = $1 ORDER BY d.id DESC LIMIT 50`, [bacSiId])).rows;
  }
}
