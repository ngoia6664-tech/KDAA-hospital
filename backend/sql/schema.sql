-- Lược đồ CSDL TADA Hospital: 15 bảng (báo cáo mục 2.11)
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE nguoi_dung (
  id serial PRIMARY KEY,
  ho_ten varchar(100) NOT NULL,
  so_dien_thoai varchar(15) UNIQUE NOT NULL,
  email varchar(100) UNIQUE NOT NULL,
  mat_khau_bam varchar(100) NOT NULL,
  vai_tro varchar(20) NOT NULL CHECK (vai_tro IN ('BENH_NHAN','BAC_SI','QUAN_TRI')),
  trang_thai varchar(20) NOT NULL DEFAULT 'HOAT_DONG' CHECK (trang_thai IN ('HOAT_DONG','BI_KHOA')),
  ngay_tao timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE chuyen_khoa (
  id serial PRIMARY KEY,
  ten varchar(100) UNIQUE NOT NULL,
  mo_ta text
);

CREATE TABLE bac_si (
  nguoi_dung_id int PRIMARY KEY REFERENCES nguoi_dung(id),
  chuyen_khoa_id int NOT NULL REFERENCES chuyen_khoa(id),
  so_nam_kinh_nghiem smallint CHECK (so_nam_kinh_nghiem >= 0),
  gioi_thieu text,
  so_chung_chi varchar(50) UNIQUE NOT NULL,
  anh_chung_chi_url varchar(255),
  zalo varchar(20),
  link_meet varchar(255),
  diem_danh_gia numeric(2,1) NOT NULL DEFAULT 0,
  trang_thai_duyet varchar(20) NOT NULL DEFAULT 'CHO_DUYET' CHECK (trang_thai_duyet IN ('CHO_DUYET','DA_DUYET','TU_CHOI')),
  ly_do_tu_choi text
);

CREATE TABLE ho_so_nguoi_kham (
  id serial PRIMARY KEY,
  benh_nhan_id int NOT NULL REFERENCES nguoi_dung(id),
  ho_ten varchar(100) NOT NULL,
  ngay_sinh date NOT NULL,
  gioi_tinh varchar(5) NOT NULL CHECK (gioi_tinh IN ('NAM','NU')),
  quan_he varchar(20) NOT NULL CHECK (quan_he IN ('BAN_THAN','CHA','ME','CON','VO_CHONG','KHAC')),
  tien_su_benh text,
  di_ung text
);

CREATE TABLE dich_vu (
  id serial PRIMARY KEY,
  chuyen_khoa_id int NOT NULL REFERENCES chuyen_khoa(id),
  ten varchar(100) NOT NULL,
  loai varchar(10) NOT NULL CHECK (loai IN ('TU_VAN','TAI_NHA')),
  gia integer NOT NULL CHECK (gia > 0),
  thoi_luong_phut smallint NOT NULL,
  dang_ap_dung boolean NOT NULL DEFAULT true
);

CREATE TABLE khu_vuc (
  id serial PRIMARY KEY,
  ten_quan varchar(50) UNIQUE NOT NULL,
  phi_di_lai integer NOT NULL CHECK (phi_di_lai >= 0),
  dang_hoat_dong boolean NOT NULL DEFAULT true
);

CREATE TABLE lich_ranh (
  id serial PRIMARY KEY,
  bac_si_id int NOT NULL REFERENCES bac_si(nguoi_dung_id),
  ngay date NOT NULL,
  gio_bat_dau time NOT NULL,
  gio_ket_thuc time NOT NULL,
  CHECK (gio_ket_thuc > gio_bat_dau)
);
CREATE INDEX ON lich_ranh (bac_si_id, ngay);

CREATE TABLE lich_hen (
  id serial PRIMARY KEY,
  loai varchar(10) NOT NULL CHECK (loai IN ('TU_VAN','TAI_NHA')),
  ho_so_id int NOT NULL REFERENCES ho_so_nguoi_kham(id),
  nguoi_dat_id int NOT NULL REFERENCES nguoi_dung(id),
  bac_si_id int NOT NULL REFERENCES bac_si(nguoi_dung_id),
  dich_vu_id int NOT NULL REFERENCES dich_vu(id),
  thoi_gian_bat_dau timestamptz NOT NULL,
  thoi_gian_ket_thuc timestamptz NOT NULL,
  trieu_chung text,
  khu_vuc_id int REFERENCES khu_vuc(id),
  dia_chi varchar(255),
  gia_dich_vu integer NOT NULL,
  phi_di_lai integer NOT NULL DEFAULT 0,
  tong_tien integer NOT NULL,
  hinh_thuc_thanh_toan varchar(15) NOT NULL CHECK (hinh_thuc_thanh_toan IN ('TRUC_TUYEN','TIEN_MAT')),
  link_meet varchar(255),
  trang_thai varchar(20) NOT NULL DEFAULT 'CHO_XAC_NHAN' CHECK (trang_thai IN
    ('CHO_XAC_NHAN','DA_XAC_NHAN','TU_CHOI','DANG_DEN','DANG_KHAM','HOAN_THANH','DA_HUY')),
  ly_do text,
  ngay_tao timestamptz NOT NULL DEFAULT now(),
  CHECK ((loai='TAI_NHA' AND khu_vuc_id IS NOT NULL AND dia_chi IS NOT NULL)
      OR (loai='TU_VAN' AND khu_vuc_id IS NULL)),
  -- QT-03: một bác sĩ không có hai lịch còn hiệu lực chồng giờ
  EXCLUDE USING gist (bac_si_id WITH =, tstzrange(thoi_gian_bat_dau, thoi_gian_ket_thuc) WITH &&)
    WHERE (trang_thai NOT IN ('DA_HUY','TU_CHOI'))
);
CREATE INDEX ON lich_hen (nguoi_dat_id);

CREATE TABLE tin_nhan (
  id serial PRIMARY KEY,
  lich_hen_id int NOT NULL REFERENCES lich_hen(id),
  nguoi_gui_id int NOT NULL REFERENCES nguoi_dung(id),
  noi_dung varchar(1000) NOT NULL,
  thoi_gian_gui timestamptz NOT NULL DEFAULT now(),
  da_doc boolean NOT NULL DEFAULT false
);
CREATE INDEX ON tin_nhan (lich_hen_id, id);

CREATE TABLE thanh_toan (
  id serial PRIMARY KEY,
  lich_hen_id int NOT NULL REFERENCES lich_hen(id),
  ma_giao_dich varchar(40) UNIQUE NOT NULL,
  so_tien integer NOT NULL,
  phuong_thuc varchar(15) NOT NULL CHECK (phuong_thuc IN ('GIA_LAP','TIEN_MAT')),
  trang_thai varchar(20) NOT NULL DEFAULT 'THANH_CONG',
  thoi_diem timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON thanh_toan (lich_hen_id);

CREATE TABLE hoan_tien (
  id serial PRIMARY KEY,
  thanh_toan_id int UNIQUE NOT NULL REFERENCES thanh_toan(id),
  so_tien integer NOT NULL,
  ti_le numeric(3,2) NOT NULL CHECK (ti_le IN (0.5, 1)),
  ly_do text,
  thoi_diem timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ket_qua_kham (
  lich_hen_id int PRIMARY KEY REFERENCES lich_hen(id),
  chan_doan text NOT NULL,
  chi_so jsonb,
  loi_dan text,
  ngay_ghi timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE chi_tiet_don_thuoc (
  id serial PRIMARY KEY,
  lich_hen_id int NOT NULL REFERENCES ket_qua_kham(lich_hen_id),
  ten_thuoc varchar(200) NOT NULL,
  lieu_dung varchar(255) NOT NULL,
  so_luong integer NOT NULL CHECK (so_luong > 0)
);

CREATE TABLE danh_gia (
  id serial PRIMARY KEY,
  lich_hen_id int UNIQUE NOT NULL REFERENCES lich_hen(id),
  so_sao smallint NOT NULL CHECK (so_sao BETWEEN 1 AND 5),
  nhan_xet text,
  ngay timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE thong_bao (
  id serial PRIMARY KEY,
  nguoi_dung_id int NOT NULL REFERENCES nguoi_dung(id),
  noi_dung text NOT NULL,
  lien_ket varchar(255),
  da_doc boolean NOT NULL DEFAULT false,
  thoi_gian timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON thong_bao (nguoi_dung_id, id);
