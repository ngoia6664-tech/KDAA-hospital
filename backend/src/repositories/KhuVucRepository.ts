// Bảng khu_vuc (bảng giá phí đi lại theo quận).
import { Db, pool } from '../common/db';

export interface KhuVuc { tenQuan: string; phiDiLai: number; dangHoatDong: boolean }
const COT = 'id, ten_quan AS "tenQuan", phi_di_lai AS "phiDiLai", dang_hoat_dong AS "dangHoatDong"';

export class KhuVucRepository {
  async danhSach(chiDangHoatDong: boolean) {
    return (await pool.query(`SELECT ${COT} FROM khu_vuc WHERE dang_hoat_dong OR NOT $1 ORDER BY id`, [chiDangHoatDong])).rows;
  }
  async tim(id: number, db: Db = pool): Promise<KhuVuc | undefined> {
    return (await db.query(`SELECT ${COT} FROM khu_vuc WHERE id = $1`, [id])).rows[0];
  }
  async them(d: KhuVuc) {
    return (await pool.query(`INSERT INTO khu_vuc (ten_quan, phi_di_lai, dang_hoat_dong) VALUES ($1,$2,$3) RETURNING ${COT}`, [d.tenQuan, d.phiDiLai, d.dangHoatDong])).rows[0];
  }
  async sua(id: number, d: KhuVuc) {
    return (await pool.query(`UPDATE khu_vuc SET ten_quan=$2, phi_di_lai=$3, dang_hoat_dong=$4 WHERE id=$1 RETURNING ${COT}`, [id, d.tenQuan, d.phiDiLai, d.dangHoatDong])).rows[0];
  }
  async xoa(id: number) {
    return (await pool.query('DELETE FROM khu_vuc WHERE id=$1', [id])).rowCount === 1;
  }
}
