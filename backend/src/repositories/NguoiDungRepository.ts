// Bảng nguoi_dung (kèm thông tin bac_si khi trả về cho giao diện).
import { Db, pool } from '../common/db';
import { NguoiDangNhap, TrangThaiTaiKhoan, VaiTro } from '../domain/kieu';

const COT = `n.id, n.ho_ten AS "hoTen", n.so_dien_thoai AS "soDienThoai", n.email, n.vai_tro AS "vaiTro",
  CASE WHEN b.nguoi_dung_id IS NULL THEN NULL ELSE json_build_object(
    'chuyenKhoaId', b.chuyen_khoa_id, 'tenChuyenKhoa', c.ten, 'soNamKinhNghiem', b.so_nam_kinh_nghiem,
    'soChungChi', b.so_chung_chi, 'gioiThieu', b.gioi_thieu, 'zalo', b.zalo, 'linkMeet', b.link_meet,
    'diemDanhGia', b.diem_danh_gia, 'trangThaiDuyet', b.trang_thai_duyet, 'lyDoTuChoi', b.ly_do_tu_choi`;
const BANG = `FROM nguoi_dung n LEFT JOIN bac_si b ON b.nguoi_dung_id = n.id LEFT JOIN chuyen_khoa c ON c.id = b.chuyen_khoa_id`;

export class NguoiDungRepository {
  async timDangNhap(id: number): Promise<NguoiDangNhap | undefined> {
    const kq = await pool.query(
      `SELECT n.id, n.ho_ten AS "hoTen", n.vai_tro AS "vaiTro", n.trang_thai AS "trangThai", b.trang_thai_duyet AS "trangThaiDuyet"
       FROM nguoi_dung n LEFT JOIN bac_si b ON b.nguoi_dung_id = n.id WHERE n.id = $1`, [id]);
    return kq.rows[0];
  }

  async timMatKhau(dieuKien: { soDienThoai: string } | { id: number }): Promise<{ id: number; matKhauBam: string; trangThai: string } | undefined> {
    const [cot, giaTri] = 'id' in dieuKien ? ['id', dieuKien.id] : ['so_dien_thoai', dieuKien.soDienThoai];
    const kq = await pool.query(`SELECT id, mat_khau_bam AS "matKhauBam", trang_thai AS "trangThai" FROM nguoi_dung WHERE ${cot} = $1`, [giaTri]);
    return kq.rows[0];
  }

  /** Thông tin tài khoản trả cho chính người đó. */
  async layThongTin(id: number) {
    const kq = await pool.query(`SELECT ${COT}) END AS "bacSi" ${BANG} WHERE n.id = $1`, [id]);
    return kq.rows[0];
  }

  /** Danh sách cho quản trị; truyền id để lấy một tài khoản. */
  async danhSach(loc: { vaiTro?: string; trangThai?: string; id?: number }) {
    const kq = await pool.query(
      `SELECT ${COT}, 'coAnhChungChi', b.anh_chung_chi_url IS NOT NULL) END AS "bacSi",
         n.trang_thai AS "trangThai", n.ngay_tao AS "ngayTao" ${BANG}
       WHERE ($1::text IS NULL OR n.vai_tro = $1) AND ($2::text IS NULL OR n.trang_thai = $2) AND ($3::int IS NULL OR n.id = $3)
       ORDER BY n.id DESC`, [loc.vaiTro, loc.trangThai, loc.id]);
    return kq.rows;
  }

  async them(d: { hoTen: string; soDienThoai: string; email: string; matKhauBam: string; vaiTro: VaiTro }, db: Db): Promise<number> {
    const kq = await db.query(
      `INSERT INTO nguoi_dung (ho_ten, so_dien_thoai, email, mat_khau_bam, vai_tro) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [d.hoTen, d.soDienThoai, d.email, d.matKhauBam, d.vaiTro]);
    return kq.rows[0].id;
  }

  async doiMatKhau(id: number, matKhauBam: string) {
    await pool.query('UPDATE nguoi_dung SET mat_khau_bam = $2 WHERE id = $1', [id, matKhauBam]);
  }

  async doiTrangThai(id: number, trangThai: TrangThaiTaiKhoan, db: Db): Promise<{ vaiTro: VaiTro } | undefined> {
    const kq = await db.query(`UPDATE nguoi_dung SET trang_thai = $2 WHERE id = $1 RETURNING vai_tro AS "vaiTro"`, [id, trangThai]);
    return kq.rows[0];
  }

  async idQuanTri(): Promise<number[]> {
    const kq = await pool.query(`SELECT id FROM nguoi_dung WHERE vai_tro = 'QUAN_TRI'`);
    return kq.rows.map((r) => r.id);
  }
}
