// Các câu truy vấn thống kê (không gắn với một bảng riêng).
import { pool } from '../common/db';

export class ThongKeRepository {
  async soLich(nam: number): Promise<{ trangThai: string; soLuong: number }[]> {
    return (await pool.query(
      `SELECT trang_thai AS "trangThai", count(*)::int AS "soLuong" FROM lich_hen
       WHERE date_part('year', thoi_gian_bat_dau AT TIME ZONE 'Asia/Ho_Chi_Minh') = $1 GROUP BY trang_thai`, [nam])).rows;
  }
  /** Đủ 12 tháng; doanh thu = thanh_toan − hoan_tien, tính theo tháng phát sinh. */
  async doanhThu(nam: number): Promise<{ thang: number; doanhThu: number }[]> {
    return (await pool.query(
      `SELECT m AS thang, COALESCE(sum(x.tien), 0)::int AS "doanhThu"
       FROM generate_series(1, 12) m LEFT JOIN (
         SELECT so_tien AS tien, thoi_diem AT TIME ZONE 'Asia/Ho_Chi_Minh' AS luc FROM thanh_toan WHERE trang_thai = 'THANH_CONG'
         UNION ALL SELECT -so_tien, thoi_diem AT TIME ZONE 'Asia/Ho_Chi_Minh' FROM hoan_tien
       ) x ON date_part('month', x.luc) = m AND date_part('year', x.luc) = $1
       GROUP BY m ORDER BY m`, [nam])).rows;
  }
}
