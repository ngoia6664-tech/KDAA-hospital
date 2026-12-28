// Bảng tin_nhan.
import { pool } from '../common/db';
import { TinNhan } from '../domain/kieu';

const COT = `id, lich_hen_id AS "lichHenId", nguoi_gui_id AS "nguoiGuiId", noi_dung AS "noiDung", thoi_gian_gui AS "thoiGianGui", da_doc AS "daDoc"`;

export class TinNhanRepository {
  /** 50 tin gần nhất (cũ hơn tin `truoc` nếu có), trả theo thứ tự cũ trước. */
  async danhSach(maLich: number, truoc?: number): Promise<TinNhan[]> {
    const kq = await pool.query(
      `SELECT ${COT} FROM tin_nhan WHERE lich_hen_id = $1 AND ($2::int IS NULL OR id < $2) ORDER BY id DESC LIMIT 50`, [maLich, truoc]);
    return kq.rows.reverse();
  }
  async them(maLich: number, nguoiGuiId: number, noiDung: string): Promise<TinNhan> {
    return (await pool.query(`INSERT INTO tin_nhan (lich_hen_id, nguoi_gui_id, noi_dung) VALUES ($1,$2,$3) RETURNING ${COT}`, [maLich, nguoiGuiId, noiDung])).rows[0];
  }
  async danhDauDaDoc(maLich: number, nguoiDocId: number) {
    await pool.query('UPDATE tin_nhan SET da_doc = true WHERE lich_hen_id = $1 AND nguoi_gui_id <> $2 AND NOT da_doc', [maLich, nguoiDocId]);
  }
}
