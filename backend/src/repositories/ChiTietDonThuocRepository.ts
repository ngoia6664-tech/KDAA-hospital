// Bảng chi_tiet_don_thuoc.
import { Db, pool } from '../common/db';
import { KetQuaKham } from '../domain/kieu';

export class ChiTietDonThuocRepository {
  async them(maLich: number, donThuoc: KetQuaKham['donThuoc'], db: Db) {
    for (const t of donThuoc) {
      await db.query('INSERT INTO chi_tiet_don_thuoc (lich_hen_id, ten_thuoc, lieu_dung, so_luong) VALUES ($1,$2,$3,$4)', [maLich, t.tenThuoc, t.lieuDung, t.soLuong]);
    }
  }
  async danhSach(maLich: number) {
    return (await pool.query(
      `SELECT ten_thuoc AS "tenThuoc", lieu_dung AS "lieuDung", so_luong AS "soLuong" FROM chi_tiet_don_thuoc WHERE lich_hen_id = $1 ORDER BY id`, [maLich])).rows;
  }
}
