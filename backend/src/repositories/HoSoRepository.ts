// Bảng ho_so_nguoi_kham. Mọi câu lệnh đều kèm benh_nhan_id để không đụng hồ sơ người khác.
import { Db, pool } from '../common/db';

export interface HoSo {
  hoTen: string; ngaySinh: string; gioiTinh: 'NAM' | 'NU'; quanHe: string; tienSuBenh?: string | null; diUng?: string | null;
}
const COT = `id, ho_ten AS "hoTen", ngay_sinh AS "ngaySinh", gioi_tinh AS "gioiTinh", quan_he AS "quanHe", tien_su_benh AS "tienSuBenh", di_ung AS "diUng"`;
const giaTri = (d: HoSo) => [d.hoTen, d.ngaySinh, d.gioiTinh, d.quanHe, d.tienSuBenh || null, d.diUng || null];

export class HoSoRepository {
  async danhSach(benhNhanId: number) {
    return (await pool.query(`SELECT ${COT} FROM ho_so_nguoi_kham WHERE benh_nhan_id = $1 ORDER BY id`, [benhNhanId])).rows;
  }
  async tim(id: number, benhNhanId: number, db: Db = pool): Promise<(HoSo & { id: number }) | undefined> {
    return (await db.query(`SELECT ${COT} FROM ho_so_nguoi_kham WHERE id = $1 AND benh_nhan_id = $2`, [id, benhNhanId])).rows[0];
  }
  async them(benhNhanId: number, d: HoSo, db: Db = pool) {
    return (await db.query(
      `INSERT INTO ho_so_nguoi_kham (benh_nhan_id, ho_ten, ngay_sinh, gioi_tinh, quan_he, tien_su_benh, di_ung)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING ${COT}`, [benhNhanId, ...giaTri(d)])).rows[0];
  }
  async sua(id: number, benhNhanId: number, d: HoSo) {
    return (await pool.query(
      `UPDATE ho_so_nguoi_kham SET ho_ten=$3, ngay_sinh=$4, gioi_tinh=$5, quan_he=$6, tien_su_benh=$7, di_ung=$8
       WHERE id = $1 AND benh_nhan_id = $2 RETURNING ${COT}`, [id, benhNhanId, ...giaTri(d)])).rows[0];
  }
  async xoa(id: number, benhNhanId: number) {
    await pool.query('DELETE FROM ho_so_nguoi_kham WHERE id = $1 AND benh_nhan_id = $2', [id, benhNhanId]);
  }
}
