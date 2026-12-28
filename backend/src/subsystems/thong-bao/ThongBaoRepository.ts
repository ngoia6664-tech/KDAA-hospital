// Bảng thong_bao.
import { pool } from '../../common/db';
import { ThongBao } from '../../domain/kieu';

const COT = `id, noi_dung AS "noiDung", lien_ket AS "lienKet", da_doc AS "daDoc", thoi_gian AS "thoiGian"`;

export class ThongBaoRepository {
  async them(maNguoiDung: number, noiDung: string, lienKet?: string): Promise<ThongBao> {
    return (await pool.query(`INSERT INTO thong_bao (nguoi_dung_id, noi_dung, lien_ket) VALUES ($1,$2,$3) RETURNING ${COT}`, [maNguoiDung, noiDung, lienKet])).rows[0];
  }
  async danhSach(maNguoiDung: number): Promise<ThongBao[]> {
    return (await pool.query(`SELECT ${COT} FROM thong_bao WHERE nguoi_dung_id = $1 ORDER BY id DESC LIMIT 50`, [maNguoiDung])).rows;
  }
  /** Bỏ trống maThongBao: đánh dấu tất cả. */
  async danhDauDaDoc(maNguoiDung: number, maThongBao?: number) {
    await pool.query('UPDATE thong_bao SET da_doc = true WHERE nguoi_dung_id = $1 AND ($2::int IS NULL OR id = $2)', [maNguoiDung, maThongBao]);
  }
}
