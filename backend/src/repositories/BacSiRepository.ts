// Bảng bac_si.
import { Db, pool } from '../common/db';

const CHON = `SELECT n.id, n.ho_ten AS "hoTen", b.chuyen_khoa_id AS "chuyenKhoaId", c.ten AS "tenChuyenKhoa",
    b.so_nam_kinh_nghiem AS "soNamKinhNghiem", b.diem_danh_gia AS "diemDanhGia",
    (SELECT count(*)::int FROM danh_gia d JOIN lich_hen l ON l.id = d.lich_hen_id WHERE l.bac_si_id = n.id) AS "soDanhGia"`;
const TU = ` FROM bac_si b JOIN nguoi_dung n ON n.id = b.nguoi_dung_id JOIN chuyen_khoa c ON c.id = b.chuyen_khoa_id
  WHERE b.trang_thai_duyet = 'DA_DUYET' AND n.trang_thai = 'HOAT_DONG'`;

export class BacSiRepository {
  /** Chỉ bác sĩ đã duyệt và không bị khóa (MT5). */
  async danhSach(chuyenKhoaId?: number) {
    const kq = await pool.query(`${CHON}${TU} AND ($1::int IS NULL OR b.chuyen_khoa_id = $1) ORDER BY b.diem_danh_gia DESC, n.id`, [chuyenKhoaId]);
    return kq.rows;
  }

  async tim(id: number, db: Db = pool) {
    const kq = await db.query(`${CHON}, b.gioi_thieu AS "gioiThieu", b.link_meet AS "linkMeet"${TU} AND n.id = $1`, [id]);
    return kq.rows[0];
  }

  async them(id: number, d: { chuyenKhoaId: number; soNamKinhNghiem: number; soChungChi: string; gioiThieu?: string; anhChungChi: string }, db: Db) {
    await db.query(
      `INSERT INTO bac_si (nguoi_dung_id, chuyen_khoa_id, so_nam_kinh_nghiem, so_chung_chi, gioi_thieu, anh_chung_chi_url) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, d.chuyenKhoaId, d.soNamKinhNghiem, d.soChungChi, d.gioiThieu || null, d.anhChungChi]);
  }

  async capNhatLienHe(id: number, d: { gioiThieu?: string | null; zalo?: string | null; linkMeet?: string | null }) {
    await pool.query('UPDATE bac_si SET gioi_thieu = $2, zalo = $3, link_meet = $4 WHERE nguoi_dung_id = $1',
      [id, d.gioiThieu || null, d.zalo || null, d.linkMeet || null]);
  }

  /** Trả false nếu hồ sơ không còn ở trạng thái cho phép. */
  async doiTrangThaiDuyet(id: number, tu: string[], den: string, lyDo: string | null): Promise<boolean> {
    const kq = await pool.query(
      'UPDATE bac_si SET trang_thai_duyet = $3, ly_do_tu_choi = $4 WHERE nguoi_dung_id = $1 AND trang_thai_duyet = ANY($2)', [id, tu, den, lyDo]);
    return kq.rowCount === 1;
  }

  async layAnhChungChi(id: number): Promise<string | undefined> {
    const kq = await pool.query('SELECT anh_chung_chi_url AS anh FROM bac_si WHERE nguoi_dung_id = $1', [id]);
    return kq.rows[0]?.anh ?? undefined;
  }

  /** QT-10: điểm = trung bình các đánh giá. Khóa dòng bác sĩ trước để hai đánh giá cùng lúc không tính thiếu nhau. */
  async tinhLaiDiem(id: number, db: Db) {
    await db.query('SELECT 1 FROM bac_si WHERE nguoi_dung_id = $1 FOR UPDATE', [id]);
    await db.query(
      `UPDATE bac_si SET diem_danh_gia = (SELECT round(avg(d.so_sao), 1) FROM danh_gia d JOIN lich_hen l ON l.id = d.lich_hen_id WHERE l.bac_si_id = $1)
       WHERE nguoi_dung_id = $1`, [id]);
  }
}
