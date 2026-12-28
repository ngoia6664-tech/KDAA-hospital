// Bảng dich_vu.
import { Db, pool } from '../common/db';
import { LoaiLich } from '../domain/kieu';
import { THOI_LUONG } from '../policies/KhungGioPolicy';

export interface DichVu { chuyenKhoaId: number; ten: string; loai: LoaiLich; gia: number; dangApDung: boolean }
const CHON = `SELECT d.id, d.chuyen_khoa_id AS "chuyenKhoaId", c.ten AS "tenChuyenKhoa", d.ten, d.loai, d.gia,
  d.thoi_luong_phut AS "thoiLuongPhut", d.dang_ap_dung AS "dangApDung" FROM dich_vu d JOIN chuyen_khoa c ON c.id = d.chuyen_khoa_id`;
const giaTri = (d: DichVu) => [d.chuyenKhoaId, d.ten, d.loai, d.gia, THOI_LUONG[d.loai], d.dangApDung];

export class DichVuRepository {
  async danhSach(loc: { loai?: string; chiDangApDung: boolean }) {
    return (await pool.query(`${CHON} WHERE ($1::text IS NULL OR d.loai = $1) AND (d.dang_ap_dung OR NOT $2) ORDER BY d.id`, [loc.loai, loc.chiDangApDung])).rows;
  }
  async tim(id: number, db: Db = pool): Promise<(DichVu & { id: number }) | undefined> {
    return (await db.query(`${CHON} WHERE d.id = $1`, [id])).rows[0];
  }
  async them(d: DichVu) {
    const kq = await pool.query(
      'INSERT INTO dich_vu (chuyen_khoa_id, ten, loai, gia, thoi_luong_phut, dang_ap_dung) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', giaTri(d));
    return this.tim(kq.rows[0].id);
  }
  async sua(id: number, d: DichVu) {
    await pool.query('UPDATE dich_vu SET chuyen_khoa_id=$2, ten=$3, loai=$4, gia=$5, thoi_luong_phut=$6, dang_ap_dung=$7 WHERE id=$1', [id, ...giaTri(d)]);
    return this.tim(id);
  }
  async xoa(id: number) {
    return (await pool.query('DELETE FROM dich_vu WHERE id=$1', [id])).rowCount === 1;
  }
}
