// Bảng đường dẫn REST, tiền tố /api. Vai trò kiểm ở đây, quyền sở hữu kiểm trong service.
import { Router } from 'express';
import multer from 'multer';
import { phanQuyen, validate, xacThuc } from '../common/middleware';
import { DanhMucController } from '../controllers/DanhMucController';
import { LichHenController } from '../controllers/LichHenController';
import { TaiKhoanController } from '../controllers/TaiKhoanController';
import * as s from '../domain/schema';
import { TenDanhMuc } from '../services/DanhMucService';

const nhanAnh = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
const BN = phanQuyen('BENH_NHAN');
const BS = phanQuyen('BAC_SI');
const QT = phanQuyen('QUAN_TRI');

export function taoRoutes(tk: TaiKhoanController, dm: DanhMucController, lh: LichHenController) {
  const r = Router();

  // Không cần token
  r.post('/auth/dang-ky', nhanAnh.single('anh_chung_chi'), tk.dangKy);
  r.post('/auth/dang-nhap', validate(s.dangNhapSchema), tk.dangNhap);
  r.get('/chuyen-khoa', dm.chuyenKhoa);

  // Đã đăng nhập, kể cả bác sĩ chưa duyệt
  r.use(xacThuc);
  r.get('/auth/toi', tk.toi);
  r.put('/auth/doi-mat-khau', validate(s.doiMatKhauSchema), tk.doiMatKhau);
  r.get('/thong-bao', tk.dsThongBao);
  r.post('/thong-bao/da-doc-tat-ca', tk.daDocTatCa);
  r.post('/thong-bao/:id/da-doc', tk.daDoc);

  // Từ đây bác sĩ phải được duyệt
  r.use(phanQuyen());
  r.get('/dich-vu', dm.dichVu);
  r.get('/khu-vuc', dm.khuVuc);
  r.put('/bac-si/toi', BS, validate(s.lienHeSchema), dm.capNhatLienHe);
  r.get('/bac-si', dm.dsBacSi);
  r.get('/bac-si/:id', dm.chiTietBacSi);
  r.get('/bac-si/:id/khung-trong', dm.khungTrong);

  r.get('/ho-so', BN, tk.dsHoSo);
  r.post('/ho-so', BN, validate(s.hoSoSchema), tk.themHoSo);
  r.put('/ho-so/:id', BN, validate(s.hoSoSchema), tk.suaHoSo);
  r.delete('/ho-so/:id', BN, tk.xoaHoSo);

  r.get('/lich-ranh', BS, dm.lichRanh);
  r.post('/lich-ranh', BS, validate(s.lichRanhSchema), dm.themLichRanh);
  r.put('/lich-ranh/:id', BS, validate(s.lichRanhSchema), dm.suaLichRanh);
  r.delete('/lich-ranh/:id', BS, dm.xoaLichRanh);

  r.post('/lich-hen/xem-truoc', BN, validate(s.datLichSchema), lh.xemTruoc);
  r.post('/lich-hen', BN, validate(s.datLichSchema), lh.datLich);
  r.get('/lich-hen', lh.danhSach);
  r.get('/lich-hen/:id', lh.chiTiet);
  r.post('/lich-hen/:id/xac-nhan', BS, validate(s.xacNhanSchema), lh.xacNhan);
  r.post('/lich-hen/:id/tu-choi', BS, validate(s.lyDoSchema), lh.tuChoi);
  r.post('/lich-hen/:id/dang-den', BS, lh.dangDen);
  r.post('/lich-hen/:id/dang-kham', BS, lh.dangKham);
  r.post('/lich-hen/:id/ket-qua', BS, validate(s.ketQuaSchema), lh.ketQua);
  r.get('/lich-hen/:id/xem-truoc-huy', BN, lh.xemTruocHuy);
  r.post('/lich-hen/:id/huy', BN, validate(s.lyDoSchema), lh.huy);
  r.post('/lich-hen/:id/danh-gia', BN, validate(s.danhGiaSchema), lh.danhGia);
  r.get('/lich-hen/:id/tin-nhan', phanQuyen('BENH_NHAN', 'BAC_SI'), lh.tinNhan);

  const q = Router();
  q.get('/tai-khoan', tk.dsTaiKhoan);
  q.post('/tai-khoan/:id/khoa', tk.khoa);
  q.post('/tai-khoan/:id/mo-khoa', tk.moKhoa);
  q.get('/bac-si/:id/anh-chung-chi', tk.anhChungChi);
  q.post('/bac-si/:id/duyet', tk.duyet);
  q.post('/bac-si/:id/tu-choi', validate(s.lyDoSchema), tk.tuChoi);
  q.get('/chuyen-khoa', dm.chuyenKhoa);
  q.get('/dich-vu', dm.dichVuTatCa);
  q.get('/khu-vuc', dm.khuVucTatCa);
  for (const ten of ['chuyen-khoa', 'dich-vu', 'khu-vuc'] as TenDanhMuc[]) {
    q.post(`/${ten}`, validate(s.danhMucSchema[ten]), dm.them(ten));
    q.put(`/${ten}/:id`, validate(s.danhMucSchema[ten]), dm.sua(ten));
    q.delete(`/${ten}/:id`, dm.xoa(ten));
  }
  q.post('/lich-hen/:id/doi-bac-si', validate(s.doiBacSiSchema), lh.doiBacSi);
  q.post('/lich-hen/:id/huy', validate(s.lyDoSchema), lh.huy);
  q.get('/thong-ke', dm.thongKe);
  r.use('/quan-tri', QT, q);

  return r;
}
