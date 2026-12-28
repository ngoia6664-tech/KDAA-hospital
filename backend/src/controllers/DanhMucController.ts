// Nhận yêu cầu về danh mục, bác sĩ, lịch rảnh, thống kê.
import { Request, Response } from 'express';
import { khongCoQuyen } from '../common/LoiNghiepVu';
import { khungTrongSchema, locBacSiSchema, locDichVuSchema, maSoSchema, namSchema } from '../domain/schema';
import { BacSiService } from '../services/BacSiService';
import { DanhMucService, TenDanhMuc } from '../services/DanhMucService';
import { TaiKhoanService } from '../services/TaiKhoanService';
import { ThongKeService } from '../services/ThongKeService';

export class DanhMucController {
  constructor(private danhMuc: DanhMucService, private bacSi: BacSiService, private taiKhoan: TaiKhoanService, private thongKeService: ThongKeService) {}

  chuyenKhoa = async (_req: Request, res: Response) => { res.json(await this.danhMuc.chuyenKhoa()); };
  dichVu = async (req: Request, res: Response) => { res.json(await this.danhMuc.dichVu(locDichVuSchema.parse(req.query).loai, true)); };
  khuVuc = async (_req: Request, res: Response) => { res.json(await this.danhMuc.khuVuc(true)); };

  // Quản trị: lấy cả mục đã ngừng
  dichVuTatCa = async (_req: Request, res: Response) => { res.json(await this.danhMuc.dichVu(undefined, false)); };
  khuVucTatCa = async (_req: Request, res: Response) => { res.json(await this.danhMuc.khuVuc(false)); };
  them = (ten: TenDanhMuc) => async (req: Request, res: Response) => { res.status(201).json(await this.danhMuc.them(ten, req.body)); };
  sua = (ten: TenDanhMuc) => async (req: Request, res: Response) => { res.json(await this.danhMuc.sua(ten, maSoSchema.parse(req.params.id), req.body)); };
  xoa = (ten: TenDanhMuc) => async (req: Request, res: Response) => { await this.danhMuc.xoa(ten, maSoSchema.parse(req.params.id)); res.status(204).end(); };
  thongKe = async (req: Request, res: Response) => { res.json(await this.thongKeService.thongKe(namSchema.parse(req.query).nam)); };

  dsBacSi = async (req: Request, res: Response) => {
    const { chuyenKhoaId, choLichId } = locBacSiSchema.parse(req.query);
    if (choLichId && req.nguoiDung.vaiTro !== 'QUAN_TRI') throw khongCoQuyen();
    res.json(choLichId ? await this.bacSi.danhSachThayThe(choLichId) : await this.bacSi.danhSach(chuyenKhoaId));
  };
  chiTietBacSi = async (req: Request, res: Response) => { res.json(await this.bacSi.chiTiet(maSoSchema.parse(req.params.id))); };
  khungTrong = async (req: Request, res: Response) => {
    const { ngay, loai } = khungTrongSchema.parse(req.query);
    res.json(await this.bacSi.khungTrong(maSoSchema.parse(req.params.id), ngay, loai));
  };
  capNhatLienHe = async (req: Request, res: Response) => {
    await this.bacSi.capNhatLienHe(req.nguoiDung.id, req.body);
    res.json(await this.taiKhoan.layThongTin(req.nguoiDung.id));
  };

  lichRanh = async (req: Request, res: Response) => { res.json(await this.bacSi.lichRanh(req.nguoiDung.id)); };
  themLichRanh = async (req: Request, res: Response) => { res.status(201).json(await this.bacSi.themLichRanh(req.nguoiDung.id, req.body)); };
  suaLichRanh = async (req: Request, res: Response) => { res.json(await this.bacSi.suaLichRanh(maSoSchema.parse(req.params.id), req.nguoiDung.id, req.body)); };
  xoaLichRanh = async (req: Request, res: Response) => { await this.bacSi.xoaLichRanh(maSoSchema.parse(req.params.id), req.nguoiDung.id); res.status(204).end(); };
}
