// Nhận yêu cầu về lịch hẹn.
import { Request, Response } from 'express';
import { locLichSchema, locTinSchema, maSoSchema } from '../domain/schema';
import { DanhGiaService } from '../services/DanhGiaService';
import { LichHenService } from '../services/LichHenService';
import { TinNhanService } from '../services/TinNhanService';

const ma = (req: Request) => maSoSchema.parse(req.params.id);

export class LichHenController {
  constructor(private service: LichHenService, private danhGiaService: DanhGiaService, private tinNhanService: TinNhanService) {}

  xemTruoc = async (req: Request, res: Response) => { res.json(await this.service.xemTruoc(req.nguoiDung.id, req.body)); };
  datLich = async (req: Request, res: Response) => { res.status(201).json(await this.service.datLich(req.nguoiDung, req.body)); };
  danhSach = async (req: Request, res: Response) => { res.json(await this.service.danhSach(req.nguoiDung, locLichSchema.parse(req.query))); };
  chiTiet = async (req: Request, res: Response) => { res.json(await this.service.chiTiet(req.nguoiDung, ma(req))); };

  xacNhan = async (req: Request, res: Response) => { res.json(await this.service.xacNhan(req.nguoiDung, ma(req), req.body.linkMeet)); };
  tuChoi = async (req: Request, res: Response) => { res.json(await this.service.tuChoi(req.nguoiDung, ma(req), req.body.lyDo)); };
  dangDen = async (req: Request, res: Response) => { res.json(await this.service.dangDen(req.nguoiDung, ma(req))); };
  dangKham = async (req: Request, res: Response) => { res.json(await this.service.dangKham(req.nguoiDung, ma(req))); };
  ketQua = async (req: Request, res: Response) => { res.json(await this.service.ghiKetQua(req.nguoiDung, ma(req), req.body)); };

  xemTruocHuy = async (req: Request, res: Response) => { res.json(await this.service.xemTruocHuy(req.nguoiDung, ma(req))); };
  huy = async (req: Request, res: Response) => { res.json(await this.service.huy(req.nguoiDung, ma(req), req.body.lyDo)); };
  doiBacSi = async (req: Request, res: Response) => { res.json(await this.service.doiBacSi(req.nguoiDung, ma(req), req.body.bacSiId)); };

  danhGia = async (req: Request, res: Response) => {
    await this.danhGiaService.danhGia(req.nguoiDung.id, ma(req), req.body.soSao, req.body.nhanXet);
    res.json(await this.service.chiTiet(req.nguoiDung, ma(req)));
  };
  tinNhan = async (req: Request, res: Response) => {
    res.json(await this.tinNhanService.danhSach(req.nguoiDung.id, ma(req), locTinSchema.parse(req.query).truoc));
  };
}
