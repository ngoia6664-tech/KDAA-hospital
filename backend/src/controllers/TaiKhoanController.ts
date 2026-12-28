// Nhận yêu cầu về tài khoản, hồ sơ người khám, thông báo.
import { Request, Response } from 'express';
import { dangKySchema, locTaiKhoanSchema, maSoSchema } from '../domain/schema';
import { HoSoService } from '../services/HoSoService';
import { TaiKhoanService } from '../services/TaiKhoanService';
import { ThongBaoService } from '../subsystems/thong-bao/ThongBaoService';

export class TaiKhoanController {
  constructor(private service: TaiKhoanService, private hoSo: HoSoService, private thongBao: ThongBaoService) {}

  dangKy = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.dangKy(dangKySchema.parse(req.body ?? {}), req.file?.buffer));
  };
  dangNhap = async (req: Request, res: Response) => { res.json(await this.service.dangNhap(req.body.soDienThoai, req.body.matKhau)); };
  toi = async (req: Request, res: Response) => { res.json(await this.service.layThongTin(req.nguoiDung.id)); };
  doiMatKhau = async (req: Request, res: Response) => {
    await this.service.doiMatKhau(req.nguoiDung.id, req.body.matKhauCu, req.body.matKhauMoi);
    res.status(204).end();
  };

  dsHoSo = async (req: Request, res: Response) => { res.json(await this.hoSo.danhSach(req.nguoiDung.id)); };
  themHoSo = async (req: Request, res: Response) => { res.status(201).json(await this.hoSo.them(req.nguoiDung.id, req.body)); };
  suaHoSo = async (req: Request, res: Response) => { res.json(await this.hoSo.sua(maSoSchema.parse(req.params.id), req.nguoiDung.id, req.body)); };
  xoaHoSo = async (req: Request, res: Response) => { await this.hoSo.xoa(maSoSchema.parse(req.params.id), req.nguoiDung.id); res.status(204).end(); };

  dsThongBao = async (req: Request, res: Response) => { res.json(await this.thongBao.danhSach(req.nguoiDung.id)); };
  daDoc = async (req: Request, res: Response) => { await this.thongBao.danhDauDaDoc(maSoSchema.parse(req.params.id), req.nguoiDung.id); res.status(204).end(); };
  daDocTatCa = async (req: Request, res: Response) => { await this.thongBao.danhDauTatCa(req.nguoiDung.id); res.status(204).end(); };

  // Quản trị
  dsTaiKhoan = async (req: Request, res: Response) => { res.json(await this.service.danhSach(locTaiKhoanSchema.parse(req.query))); };
  anhChungChi = async (req: Request, res: Response) => {
    const tep = await this.service.layAnhChungChi(maSoSchema.parse(req.params.id));
    res.set('Cache-Control', 'private, no-store').sendFile(tep);
  };
  duyet = async (req: Request, res: Response) => { res.json(await this.service.duyetBacSi(maSoSchema.parse(req.params.id))); };
  tuChoi = async (req: Request, res: Response) => { res.json(await this.service.tuChoiBacSi(maSoSchema.parse(req.params.id), req.body.lyDo)); };
  khoa = async (req: Request, res: Response) => { res.json(await this.service.khoa(maSoSchema.parse(req.params.id), req.nguoiDung.id)); };
  moKhoa = async (req: Request, res: Response) => { res.json(await this.service.moKhoa(maSoSchema.parse(req.params.id))); };
}
