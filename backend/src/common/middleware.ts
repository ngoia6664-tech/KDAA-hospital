// Middleware dùng chung: xacThuc, phanQuyen, validate, xuLyLoi.
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { MulterError } from 'multer';
import { ZodError, ZodType } from 'zod';
import { NguoiDangNhap, VaiTro } from '../domain/kieu';
import { NguoiDungRepository } from '../repositories/NguoiDungRepository';
import { config } from './config';
import { khongCoQuyen, LoiNghiepVu } from './LoiNghiepVu';

declare global {
  namespace Express {
    interface Request { nguoiDung: NguoiDangNhap }
  }
}

const nguoiDungRepo = new NguoiDungRepository();

/** Kiểm tra JWT và trạng thái tài khoản hiện tại. Dùng chung cho REST và Socket.IO. */
export async function docToken(token: string | undefined): Promise<NguoiDangNhap> {
  let id: number;
  try {
    id = (jwt.verify(token ?? '', config.jwtSecret, { algorithms: ['HS256'] }) as { id: number }).id;
  } catch {
    throw new LoiNghiepVu(401, 'CHUA_DANG_NHAP', 'Vui lòng đăng nhập lại');
  }
  const nguoiDung = await nguoiDungRepo.timDangNhap(id);
  if (!nguoiDung) throw new LoiNghiepVu(401, 'CHUA_DANG_NHAP', 'Vui lòng đăng nhập lại');
  if (nguoiDung.trangThai === 'BI_KHOA') {
    throw new LoiNghiepVu(403, 'TAI_KHOAN_BI_KHOA', 'Tài khoản đã bị khóa, vui lòng liên hệ quản trị viên');
  }
  return nguoiDung;
}

export async function xacThuc(req: Request, _res: Response, next: NextFunction) {
  req.nguoiDung = await docToken(req.headers.authorization?.replace(/^Bearer /, ''));
  next();
}

/** Bỏ trống danh sách vai trò: ai đã đăng nhập cũng được, trừ bác sĩ chưa duyệt. */
export const phanQuyen = (...vaiTro: VaiTro[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (vaiTro.length && !vaiTro.includes(req.nguoiDung.vaiTro)) throw khongCoQuyen();
  if (req.nguoiDung.vaiTro === 'BAC_SI' && req.nguoiDung.trangThaiDuyet !== 'DA_DUYET') {
    throw new LoiNghiepVu(403, 'CHUA_DUYET', 'Hồ sơ bác sĩ chưa được duyệt');
  }
  next();
};

export const validate = (schema: ZodType) => (req: Request, _res: Response, next: NextFunction) => {
  req.body = schema.parse(req.body ?? {});
  next();
};

function doiLoi(loi: any): LoiNghiepVu {
  if (loi instanceof LoiNghiepVu) return loi;
  if (loi instanceof ZodError) {
    const chiTiet = Object.fromEntries(loi.issues.map((i) => [i.path.join('.'), i.message]));
    return new LoiNghiepVu(400, 'DU_LIEU_KHONG_HOP_LE', loi.issues[0].message, chiTiet);
  }
  if (loi instanceof MulterError) {
    return new LoiNghiepVu(400, 'DU_LIEU_KHONG_HOP_LE', loi.code === 'LIMIT_FILE_SIZE' ? 'Ảnh tối đa 5 MB' : 'Tệp gửi lên không hợp lệ');
  }
  if (loi?.code === '23505') return new LoiNghiepVu(409, 'DA_TON_TAI', 'Thông tin này đã được sử dụng');
  if (loi?.code === '23503') {
    return String(loi.detail).includes('still referenced')
      ? new LoiNghiepVu(409, 'DANG_DUOC_SU_DUNG', 'Dữ liệu đang được sử dụng nên không xóa được')
      : new LoiNghiepVu(400, 'DU_LIEU_KHONG_HOP_LE', 'Mục đã chọn không tồn tại');
  }
  if (loi?.status >= 400 && loi.status < 500) return new LoiNghiepVu(loi.status, 'DU_LIEU_KHONG_HOP_LE', 'Dữ liệu gửi lên không hợp lệ');
  console.error(loi);
  return new LoiNghiepVu(500, 'LOI_HE_THONG', 'Hệ thống đang gặp lỗi, vui lòng thử lại');
}

/** Dạng JSON trả cho cả REST và ack của Socket.IO. */
export function moTaLoi(loi: unknown) {
  const { status, maLoi, thongBao, chiTiet } = doiLoi(loi);
  return { status, noiDung: { maLoi, thongBao, ...(chiTiet && { chiTiet }) } };
}

export function xuLyLoi(loi: unknown, _req: Request, res: Response, _next: NextFunction) {
  const { status, noiDung } = moTaLoi(loi);
  res.status(status).json(noiDung);
}
