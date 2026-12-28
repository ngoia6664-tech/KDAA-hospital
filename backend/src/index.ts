// Tạo Express + Socket.IO và nối các lớp với nhau.
import cors from 'cors';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { config } from './common/config';
import { khongTimThay } from './common/LoiNghiepVu';
import { xuLyLoi } from './common/middleware';
import { DanhMucController } from './controllers/DanhMucController';
import { LichHenController } from './controllers/LichHenController';
import { TaiKhoanController } from './controllers/TaiKhoanController';
import { BacSiRepository } from './repositories/BacSiRepository';
import { ChiTietDonThuocRepository } from './repositories/ChiTietDonThuocRepository';
import { ChuyenKhoaRepository } from './repositories/ChuyenKhoaRepository';
import { DanhGiaRepository } from './repositories/DanhGiaRepository';
import { DichVuRepository } from './repositories/DichVuRepository';
import { HoSoRepository } from './repositories/HoSoRepository';
import { KetQuaKhamRepository } from './repositories/KetQuaKhamRepository';
import { KhuVucRepository } from './repositories/KhuVucRepository';
import { LichHenRepository } from './repositories/LichHenRepository';
import { LichRanhRepository } from './repositories/LichRanhRepository';
import { NguoiDungRepository } from './repositories/NguoiDungRepository';
import { ThongKeRepository } from './repositories/ThongKeRepository';
import { TinNhanRepository } from './repositories/TinNhanRepository';
import { taoRoutes } from './routes';
import { BacSiService } from './services/BacSiService';
import { DanhGiaService } from './services/DanhGiaService';
import { DanhMucService } from './services/DanhMucService';
import { HoSoService } from './services/HoSoService';
import { LichHenService } from './services/LichHenService';
import { TaiKhoanService } from './services/TaiKhoanService';
import { ThongKeService } from './services/ThongKeService';
import { TinNhanService } from './services/TinNhanService';
import { ChatSocketHandler } from './socket/ChatSocketHandler';
import { GiaLapAdapter } from './subsystems/thanh-toan/GiaLapAdapter';
import { ThanhToanRepository } from './subsystems/thanh-toan/ThanhToanRepository';
import { SocketGateway } from './subsystems/thong-bao/SocketGateway';
import { ThongBaoRepository } from './subsystems/thong-bao/ThongBaoRepository';
import { ThongBaoService } from './subsystems/thong-bao/ThongBaoService';

export function taoMayChu() {
  const app = express();
  const http = createServer(app);
  const io = new Server(http, { cors: { origin: config.clientUrl } });

  const kho = {
    lichHen: new LichHenRepository(), lichRanh: new LichRanhRepository(), bacSi: new BacSiRepository(), dichVu: new DichVuRepository(),
    khuVuc: new KhuVucRepository(), hoSo: new HoSoRepository(), ketQua: new KetQuaKhamRepository(), donThuoc: new ChiTietDonThuocRepository(),
    danhGia: new DanhGiaRepository(), nguoiDung: new NguoiDungRepository(), thanhToan: new ThanhToanRepository(),
  };
  const gateway = new SocketGateway(io);
  const thongBao = new ThongBaoService(new ThongBaoRepository(), gateway);
  const thanhToan = new GiaLapAdapter(kho.thanhToan); // đổi sang VnpayAdapter ở đây

  const taiKhoan = new TaiKhoanService(kho.nguoiDung, kho.bacSi, kho.hoSo, kho.lichHen, thongBao, (id) => gateway.ngatKetNoi(id));
  const bacSi = new BacSiService(kho.bacSi, kho.lichRanh, kho.lichHen, kho.danhGia);
  const danhMuc = new DanhMucService(new ChuyenKhoaRepository(), kho.dichVu, kho.khuVuc);
  const lichHen = new LichHenService(kho, thanhToan, thongBao);
  const tinNhan = new TinNhanService(kho.lichHen, new TinNhanRepository(), thongBao);
  new ChatSocketHandler(io, tinNhan, thongBao).khoiDong();

  app.disable('x-powered-by');
  app.use(cors({ origin: config.clientUrl }));
  app.use(express.json());
  app.get('/', (_req, res) => { res.send('KDAA Hospital API đang chạy'); });
  app.use('/api', taoRoutes(
    new TaiKhoanController(taiKhoan, new HoSoService(kho.hoSo), thongBao),
    new DanhMucController(danhMuc, bacSi, taiKhoan, new ThongKeService(new ThongKeRepository(), kho.bacSi)),
    new LichHenController(lichHen, new DanhGiaService(kho.lichHen, kho.danhGia, kho.bacSi), tinNhan),
  ));
  app.use(() => { throw khongTimThay('đường dẫn'); });
  app.use(xuLyLoi);
  return { http, io };
}

if (require.main === module) {
  taoMayChu().http.listen(config.port, () => console.log(`KDAA Hospital API: http://localhost:${config.port}`));
}
