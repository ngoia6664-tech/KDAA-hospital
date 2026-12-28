// Bảng lich_hen.
import { Db, pool } from '../common/db';
import { KhoangGio, LichHen, TrangThaiLich, YeuCauDatLich } from '../domain/kieu';

// $1 luôn là id người đang xem, dùng để đếm tin chưa đọc
const COT = `l.id, l.loai, l.trang_thai AS "trangThai", l.thoi_gian_bat_dau AS "thoiGianBatDau", l.thoi_gian_ket_thuc AS "thoiGianKetThuc",
  json_build_object('id', bn.id, 'hoTen', bn.ho_ten, 'tenChuyenKhoa', c.ten) AS "bacSi",
  json_build_object('id', dv.id, 'ten', dv.ten, 'chuyenKhoaId', dv.chuyen_khoa_id) AS "dichVu",
  json_build_object('hoTen', h.ho_ten, 'tuoi', date_part('year', age(h.ngay_sinh)), 'gioiTinh', h.gioi_tinh) AS "nguoiKham",
  l.tong_tien AS "tongTien", l.hinh_thuc_thanh_toan AS "hinhThucThanhToan", l.ly_do AS "lyDo", l.ngay_tao AS "ngayTao",
  (l.trang_thai = 'CHO_XAC_NHAN' AND l.ngay_tao < now() - interval '2 hours') AS "quaHanXacNhan",
  (SELECT count(*)::int FROM tin_nhan t WHERE t.lich_hen_id = l.id AND NOT t.da_doc AND t.nguoi_gui_id <> $1 AND $1 IN (l.nguoi_dat_id, l.bac_si_id)) AS "soTinChuaDoc"`;
const BANG = `FROM lich_hen l JOIN nguoi_dung bn ON bn.id = l.bac_si_id JOIN bac_si b ON b.nguoi_dung_id = l.bac_si_id
  JOIN chuyen_khoa c ON c.id = b.chuyen_khoa_id JOIN dich_vu dv ON dv.id = l.dich_vu_id JOIN ho_so_nguoi_kham h ON h.id = l.ho_so_id`;

export interface LocLichHen { nguoiDatId?: number; bacSiId?: number; trangThai?: string; tuNgay?: string; denNgay?: string }

export class LichHenRepository {
  async danhSach(nguoiXemId: number, loc: LocLichHen) {
    return (await pool.query(
      `SELECT ${COT} ${BANG}
       WHERE ($2::int IS NULL OR l.nguoi_dat_id = $2) AND ($3::int IS NULL OR l.bac_si_id = $3) AND ($4::text IS NULL OR l.trang_thai = $4)
         AND ($5::date IS NULL OR (l.thoi_gian_bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= $5)
         AND ($6::date IS NULL OR (l.thoi_gian_bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date <= $6)
       ORDER BY l.thoi_gian_bat_dau DESC`,
      [nguoiXemId, loc.nguoiDatId, loc.bacSiId, loc.trangThai, loc.tuNgay, loc.denNgay])).rows;
  }

  async chiTiet(id: number, nguoiXemId: number) {
    return (await pool.query(
      `SELECT ${COT}, l.trieu_chung AS "trieuChung", h.tien_su_benh AS "tienSuBenh", h.di_ung AS "diUng",
         CASE WHEN k.id IS NULL THEN NULL ELSE json_build_object('id', k.id, 'tenQuan', k.ten_quan) END AS "khuVuc",
         l.dia_chi AS "diaChi", l.gia_dich_vu AS "giaDichVu", l.phi_di_lai AS "phiDiLai",
         json_build_object('soDienThoai', bn.so_dien_thoai, 'zalo', b.zalo, 'email', bn.email, 'linkMeet', l.link_meet) AS "lienHeBacSi"
       ${BANG} LEFT JOIN khu_vuc k ON k.id = l.khu_vuc_id WHERE l.id = $2`, [nguoiXemId, id])).rows[0];
  }

  /** khoa = true: khóa dòng đến hết giao tác. */
  async tim(id: number, db: Db = pool, khoa = false): Promise<LichHen | undefined> {
    return (await db.query(
      `SELECT l.id, l.loai, l.ho_so_id AS "hoSoId", l.nguoi_dat_id AS "nguoiDatId", l.bac_si_id AS "bacSiId", l.dich_vu_id AS "dichVuId",
         d.chuyen_khoa_id AS "chuyenKhoaId", l.thoi_gian_bat_dau AS "thoiGianBatDau", l.thoi_gian_ket_thuc AS "thoiGianKetThuc",
         l.tong_tien AS "tongTien", l.hinh_thuc_thanh_toan AS "hinhThucThanhToan", l.link_meet AS "linkMeet", l.trang_thai AS "trangThai"
       FROM lich_hen l JOIN dich_vu d ON d.id = l.dich_vu_id WHERE l.id = $1 ${khoa ? 'FOR UPDATE OF l' : ''}`, [id])).rows[0];
  }

  /** Các lịch còn hiệu lực của bác sĩ chồng lên khoảng thời gian. */
  async lichChong(bacSiId: number, tu: Date, den: Date, db: Db = pool): Promise<KhoangGio[]> {
    return (await db.query(
      `SELECT thoi_gian_bat_dau AS "batDau", thoi_gian_ket_thuc AS "ketThuc" FROM lich_hen
       WHERE bac_si_id = $1 AND thoi_gian_bat_dau < $3 AND thoi_gian_ket_thuc > $2 AND trang_thai NOT IN ('DA_HUY','TU_CHOI')`, [bacSiId, tu, den])).rows;
  }

  async them(d: YeuCauDatLich & { nguoiDatId: number; ketThuc: Date; giaDichVu: number; phiDiLai: number; tongTien: number }, db: Db): Promise<number> {
    return (await db.query(
      `INSERT INTO lich_hen (loai, ho_so_id, nguoi_dat_id, bac_si_id, dich_vu_id, thoi_gian_bat_dau, thoi_gian_ket_thuc, trieu_chung,
         khu_vuc_id, dia_chi, gia_dich_vu, phi_di_lai, tong_tien, hinh_thuc_thanh_toan)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
      [d.loai, d.hoSoId, d.nguoiDatId, d.bacSiId, d.dichVuId, d.thoiGianBatDau, d.ketThuc, d.trieuChung || null,
        d.khuVucId, d.diaChi, d.giaDichVu, d.phiDiLai, d.tongTien, d.hinhThucThanhToan])).rows[0].id;
  }

  /** Cập nhật có điều kiện: trả false nếu lịch không còn ở một trong các trạng thái `tu`. */
  async doiTrangThai(id: number, tu: TrangThaiLich[], den: TrangThaiLich, d: { lyDo?: string; linkMeet?: string | null } = {}, db: Db = pool): Promise<boolean> {
    return (await db.query(
      `UPDATE lich_hen SET trang_thai = $3, ly_do = COALESCE($4, ly_do), link_meet = COALESCE($5, link_meet) WHERE id = $1 AND trang_thai = ANY($2)`,
      [id, tu, den, d.lyDo, d.linkMeet])).rowCount === 1;
  }

  async doiBacSi(id: number, bacSiId: number, db: Db): Promise<boolean> {
    return (await db.query(
      `UPDATE lich_hen SET bac_si_id = $2, trang_thai = 'CHO_XAC_NHAN', ly_do = NULL, link_meet = NULL WHERE id = $1 AND trang_thai = 'TU_CHOI'`,
      [id, bacSiId])).rowCount === 1;
  }

  /** Khóa bác sĩ: các lịch chưa diễn ra chuyển TU_CHOI để quản trị viên xử lý. */
  async tuChoiLichChuaDienRa(bacSiId: number, lyDo: string, db: Db): Promise<{ id: number; nguoiDatId: number }[]> {
    return (await db.query(
      `UPDATE lich_hen SET trang_thai = 'TU_CHOI', ly_do = $2
       WHERE bac_si_id = $1 AND trang_thai IN ('CHO_XAC_NHAN','DA_XAC_NHAN') AND thoi_gian_bat_dau > now()
       RETURNING id, nguoi_dat_id AS "nguoiDatId"`, [bacSiId, lyDo])).rows;
  }
}
