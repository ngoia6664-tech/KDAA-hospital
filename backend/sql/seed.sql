-- Dữ liệu mẫu, tất cả là người bịa. Mật khẩu chung: 123456. Giờ tính từ lúc nạp.
SET TIME ZONE 'Asia/Ho_Chi_Minh';

INSERT INTO nguoi_dung (id, ho_ten, so_dien_thoai, email, mat_khau_bam, vai_tro)
SELECT id, ho_ten, sdt, email, '$2b$10$BhktBkuUy9eYRzf.SYE6d.D5JVOoI2juPORTGFoc6eIIDH5mT6Rye', vai_tro
FROM (VALUES
  (1,  'Quản trị KDAA Hospital',    '0900000001', 'quantri@example.com', 'QUAN_TRI'),
  (2,  'BS. Nguyễn Văn An',   '0900000002', 'an@example.com',      'BAC_SI'),
  (3,  'BS. Phạm Thu Hà',     '0900000003', 'ha@example.com',      'BAC_SI'),
  (4,  'BS. Đỗ Minh Khôi',    '0900000004', 'khoi@example.com',    'BAC_SI'),
  (5,  'BS. Vũ Ngọc Lan',     '0900000005', 'lan@example.com',     'BAC_SI'),
  (6,  'BS. Hồ Quang Minh',   '0900000006', 'minh@example.com',    'BAC_SI'),
  (11, 'Trần Thị Mai',        '0900000011', 'mai@example.com',     'BENH_NHAN'),
  (12, 'Lê Quốc Bảo',         '0900000012', 'bao@example.com',     'BENH_NHAN')
) v(id, ho_ten, sdt, email, vai_tro);

INSERT INTO chuyen_khoa (id, ten, mo_ta) VALUES
  (1, 'Nội khoa', 'Bệnh nội tổng quát ở người lớn'),
  (2, 'Nhi khoa', 'Khám và tư vấn cho trẻ em'),
  (3, 'Da liễu', 'Bệnh về da, tóc, móng'),
  (4, 'Tai Mũi Họng', 'Bệnh tai, mũi, họng');

INSERT INTO bac_si (nguoi_dung_id, chuyen_khoa_id, so_nam_kinh_nghiem, gioi_thieu, so_chung_chi, zalo, link_meet, trang_thai_duyet) VALUES
  (2, 1, 12, 'Khám nội tổng quát, theo dõi huyết áp và tiểu đường.', 'MAU-0001', '0900000002', 'https://meet.google.com/aaa-aaaa-aaa', 'DA_DUYET'),
  (3, 2, 8,  'Khám bệnh hô hấp, tiêu hóa ở trẻ nhỏ.',                'MAU-0002', '0900000003', 'https://meet.google.com/bbb-bbbb-bbb', 'DA_DUYET'),
  (4, 3, 6,  'Điều trị mụn, viêm da, dị ứng da.',                    'MAU-0003', '0900000004', NULL, 'DA_DUYET'),
  (5, 4, 15, 'Điều trị viêm xoang, viêm họng, viêm tai giữa.',       'MAU-0004', '0900000005', NULL, 'DA_DUYET'),
  (6, 1, 3,  'Bác sĩ nội khoa mới đăng ký.',                         'MAU-0005', NULL, NULL, 'CHO_DUYET');
UPDATE bac_si SET anh_chung_chi_url = 'chung-chi-mau.png' WHERE nguoi_dung_id = 6;

INSERT INTO ho_so_nguoi_kham (id, benh_nhan_id, ho_ten, ngay_sinh, gioi_tinh, quan_he, tien_su_benh, di_ung) VALUES
  (1, 11, 'Trần Thị Mai',  '1990-05-12', 'NU',  'BAN_THAN', NULL, 'Penicillin'),
  (2, 11, 'Trần Văn Bình', '1958-03-02', 'NAM', 'CHA', 'Cao huyết áp', NULL),
  (3, 12, 'Lê Quốc Bảo',   '1985-11-20', 'NAM', 'BAN_THAN', NULL, NULL),
  (4, 12, 'Lê Gia Hân',    '2020-07-15', 'NU',  'CON', NULL, NULL);

INSERT INTO dich_vu (id, chuyen_khoa_id, ten, loai, gia, thoi_luong_phut) VALUES
  (1, 1, 'Tư vấn nội khoa', 'TU_VAN', 150000, 30),      (2, 1, 'Khám nội tại nhà', 'TAI_NHA', 350000, 60),
  (3, 2, 'Tư vấn nhi khoa', 'TU_VAN', 150000, 30),      (4, 2, 'Khám nhi tại nhà', 'TAI_NHA', 350000, 60),
  (5, 3, 'Tư vấn da liễu', 'TU_VAN', 150000, 30),       (6, 3, 'Khám da liễu tại nhà', 'TAI_NHA', 350000, 60),
  (7, 4, 'Tư vấn tai mũi họng', 'TU_VAN', 150000, 30),  (8, 4, 'Khám tai mũi họng tại nhà', 'TAI_NHA', 350000, 60);

INSERT INTO khu_vuc (id, ten_quan, phi_di_lai) VALUES
  (1, 'Đống Đa', 30000), (2, 'Thanh Xuân', 30000), (3, 'Cầu Giấy', 40000),
  (4, 'Hai Bà Trưng', 40000), (5, 'Hoàng Mai', 50000);

-- Lịch rảnh hôm nay và 7 ngày tới của 4 bác sĩ đã duyệt
INSERT INTO lich_ranh (bac_si_id, ngay, gio_bat_dau, gio_ket_thuc)
SELECT b, current_date + d, g.bd::time, g.kt::time
FROM generate_series(2, 5) b, generate_series(0, 7) d,
     (VALUES ('08:00', '12:00'), ('14:00', '20:00')) g(bd, kt);

-- Lịch hẹn mẫu, giờ cố định trong 07:00–21:00, trừ các lịch phải theo giờ nạp để diễn được ngay:
-- 6: vừa đến giờ tư vấn; 8: còn khoảng 3 giờ (hoàn 50%); 9: còn khoảng 50 phút (không hoàn).
-- Nạp ngoài giờ làm việc thì 8, 9 dời sang chiều mai. Lịch 11 là khám tại nhà đúng hôm nạp.
INSERT INTO lich_hen (id, loai, ho_so_id, nguoi_dat_id, bac_si_id, dich_vu_id, thoi_gian_bat_dau, thoi_gian_ket_thuc,
  trieu_chung, khu_vuc_id, dia_chi, gia_dich_vu, phi_di_lai, tong_tien, hinh_thuc_thanh_toan, link_meet, trang_thai, ly_do, ngay_tao)
SELECT id, loai, hs, nd, bs, dv, bd, bd + CASE loai WHEN 'TU_VAN' THEN interval '30 min' ELSE interval '60 min' END,
  tc, kv, dc, gia, phi, gia + phi, tt, meet, st, ly_do, tao
FROM (SELECT date_bin('5 min', now(), current_date) AS luc) g, LATERAL (VALUES
  (1, 'TAI_NHA', 2, 11, 2, 2, current_date - 3 + time '09:00', 'Đau đầu, chóng mặt', 1, 'Số 1 ngõ 2, Thái Hà', 350000, 30000, 'TIEN_MAT', NULL, 'HOAN_THANH', NULL, current_date - 4 + time '10:00'),
  (2, 'TU_VAN',  4, 12, 3, 3, current_date - 2 + time '15:00', 'Ho về đêm', NULL::int, NULL, 150000, 0, 'TRUC_TUYEN', 'https://meet.google.com/bbb-bbbb-bbb', 'HOAN_THANH', NULL, current_date - 3 + time '20:00'),
  (3, 'TU_VAN',  1, 11, 4, 5, current_date + 1 + time '09:00', 'Nổi mẩn ở tay', NULL, NULL, 150000, 0, 'TRUC_TUYEN', NULL, 'CHO_XAC_NHAN', NULL, current_date - 1 + time '19:00'),
  (4, 'TAI_NHA', 3, 12, 2, 2, current_date + 1 + time '10:00', 'Sốt nhẹ, mệt', 3, 'Số 5 Trần Thái Tông', 350000, 40000, 'TIEN_MAT', NULL, 'CHO_XAC_NHAN', NULL, now() - interval '10 minutes'),
  (5, 'TAI_NHA', 2, 11, 2, 2, current_date + 2 + time '14:00', 'Kiểm tra huyết áp', 1, 'Số 1 ngõ 2, Thái Hà', 350000, 30000, 'TRUC_TUYEN', NULL, 'DA_XAC_NHAN', NULL, current_date - 1 + time '09:00'),
  (6, 'TU_VAN',  1, 11, 3, 3, g.luc - interval '5 min', 'Hỏi về lịch tiêm cho bé', NULL, NULL, 150000, 0, 'TRUC_TUYEN', 'https://meet.google.com/bbb-bbbb-bbb', 'DA_XAC_NHAN', NULL, current_date - 1 + time '08:00'),
  (7, 'TAI_NHA', 4, 12, 3, 4, current_date + 3 + time '09:00', 'Bé biếng ăn', 5, 'Số 9 Giải Phóng', 350000, 50000, 'TRUC_TUYEN', NULL, 'TU_CHOI', 'Bận lịch trực đột xuất', current_date - 1 + time '16:00'),
  (8, 'TU_VAN',  1, 11, 4, 5, CASE WHEN (g.luc + interval '3 hours')::time BETWEEN '07:00' AND '20:30' THEN g.luc + interval '3 hours' ELSE current_date + 1 + time '15:00' END, 'Da khô, bong tróc', NULL, NULL, 150000, 0, 'TRUC_TUYEN', NULL, 'DA_XAC_NHAN', NULL, current_date - 1 + time '11:00'),
  (9, 'TU_VAN',  1, 11, 5, 7, CASE WHEN (g.luc + interval '50 min')::time BETWEEN '07:00' AND '20:30' THEN g.luc + interval '50 min' ELSE current_date + 1 + time '16:00' END, 'Đau họng', NULL, NULL, 150000, 0, 'TRUC_TUYEN', NULL, 'DA_XAC_NHAN', NULL, current_date - 1 + time '14:00'),
  (10,'TU_VAN',  3, 12, 5, 7, current_date + 2 + time '16:00', 'Ù tai', NULL, NULL, 150000, 0, 'TRUC_TUYEN', NULL, 'DA_HUY', 'Đổi kế hoạch', current_date - 1 + time '15:00'),
  (11,'TAI_NHA', 2, 11, 2, 2, current_date + time '15:00', 'Đau lưng, mỏi gối', 1, 'Số 1 ngõ 2, Thái Hà', 350000, 30000, 'TIEN_MAT', NULL, 'DA_XAC_NHAN', NULL, current_date - 1 + time '10:00')
) v(id, loai, hs, nd, bs, dv, bd, tc, kv, dc, gia, phi, tt, meet, st, ly_do, tao);

INSERT INTO thanh_toan (lich_hen_id, ma_giao_dich, so_tien, phuong_thuc, thoi_diem)
SELECT id, 'GLMAU' || id, tong_tien, 'GIA_LAP', ngay_tao FROM lich_hen WHERE hinh_thuc_thanh_toan = 'TRUC_TUYEN'
UNION ALL
SELECT id, 'TMMAU' || id, tong_tien, 'TIEN_MAT', thoi_gian_ket_thuc FROM lich_hen WHERE id = 1;

INSERT INTO hoan_tien (thanh_toan_id, so_tien, ti_le, ly_do, thoi_diem)
SELECT id, so_tien, 1, 'Đổi kế hoạch', thoi_diem + interval '1 hour' FROM thanh_toan WHERE lich_hen_id = 10;

INSERT INTO ket_qua_kham (lich_hen_id, chan_doan, chi_so, loi_dan) VALUES
  (1, 'Tăng huyết áp độ 1', '{"huyetAp":"150/95","mach":82,"nhietDo":36.7}', 'Giảm muối, đo huyết áp mỗi sáng.'),
  (2, 'Ho do thay đổi thời tiết', NULL, 'Giữ ấm, uống nhiều nước. Khám trực tiếp nếu sốt trên 38,5 độ.');
INSERT INTO chi_tiet_don_thuoc (lich_hen_id, ten_thuoc, lieu_dung, so_luong) VALUES
  (1, 'Thuốc mẫu A 5mg', '1 viên mỗi sáng', 30);
INSERT INTO danh_gia (lich_hen_id, so_sao, nhan_xet) VALUES (1, 5, 'Bác sĩ đến đúng giờ, dặn dò kỹ.');
UPDATE ket_qua_kham k SET ngay_ghi = l.thoi_gian_ket_thuc FROM lich_hen l WHERE l.id = k.lich_hen_id;
UPDATE danh_gia d SET ngay = l.thoi_gian_ket_thuc + interval '2 hours' FROM lich_hen l WHERE l.id = d.lich_hen_id;
UPDATE bac_si SET diem_danh_gia = 5 WHERE nguoi_dung_id = 2;

INSERT INTO tin_nhan (lich_hen_id, nguoi_gui_id, noi_dung, thoi_gian_gui) VALUES
  (5, 11, 'Chào bác sĩ, nhà em ở cuối ngõ ạ.', current_date - 1 + time '10:00'),
  (5, 2, 'Vâng, tôi sẽ gọi khi đến đầu ngõ.', current_date - 1 + time '10:05');
INSERT INTO thong_bao (nguoi_dung_id, noi_dung, lien_ket) VALUES
  (2, 'Bạn có lịch hẹn mới #4 chờ xác nhận', '/lich-hen/4'),
  (4, 'Bạn có lịch hẹn mới #3 chờ xác nhận', '/lich-hen/3'),
  (1, 'Lịch #7 bị bác sĩ từ chối: Bận lịch trực đột xuất', '/lich-hen/7'),
  (12, 'Bác sĩ đã từ chối lịch #7: Bận lịch trực đột xuất', '/lich-hen/7');

-- Đẩy bộ đếm id qua các id đã ghi tay
SELECT setval('nguoi_dung_id_seq', 100), setval('chuyen_khoa_id_seq', 4), setval('ho_so_nguoi_kham_id_seq', 4),
       setval('dich_vu_id_seq', 8), setval('khu_vuc_id_seq', 5), setval('lich_hen_id_seq', 11);
