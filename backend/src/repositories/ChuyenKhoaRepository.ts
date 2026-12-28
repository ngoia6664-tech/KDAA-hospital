// Bảng chuyen_khoa.
import { pool } from '../common/db';

export interface ChuyenKhoa { ten: string; moTa?: string | null }
const COT = 'id, ten, mo_ta AS "moTa"';

export class ChuyenKhoaRepository {
  async danhSach() {
    return (await pool.query(`SELECT ${COT} FROM chuyen_khoa ORDER BY id`)).rows;
  }
  async them(d: ChuyenKhoa) {
    return (await pool.query(`INSERT INTO chuyen_khoa (ten, mo_ta) VALUES ($1,$2) RETURNING ${COT}`, [d.ten, d.moTa || null])).rows[0];
  }
  async sua(id: number, d: ChuyenKhoa) {
    return (await pool.query(`UPDATE chuyen_khoa SET ten=$2, mo_ta=$3 WHERE id=$1 RETURNING ${COT}`, [id, d.ten, d.moTa || null])).rows[0];
  }
  async xoa(id: number) {
    return (await pool.query('DELETE FROM chuyen_khoa WHERE id=$1', [id])).rowCount === 1;
  }
}
