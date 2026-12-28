// Xử lý kết nối Socket.IO: xác thực, vào phòng, gửi tin, đánh dấu đã xem.
import { Server, Socket } from 'socket.io';
import { docToken, moTaLoi } from '../common/middleware';
import { maSoSchema, tinNhanSchema } from '../domain/schema';
import { TinNhanService } from '../services/TinNhanService';
import { IThongBao } from '../subsystems/thong-bao/IThongBao';

type TraLoi = (kq: object) => void;

export class ChatSocketHandler {
  constructor(private io: Server, private tinNhanService: TinNhanService, private thongBao: IThongBao) {}

  khoiDong() {
    this.io.use(async (socket, next) => {
      try {
        socket.data.maNguoiDung = (await docToken(socket.handshake.auth?.token)).id;
        next();
      } catch (loi) {
        next(new Error(moTaLoi(loi).noiDung.maLoi));
      }
    });
    this.io.on('connection', (socket) => {
      const toi: number = socket.data.maNguoiDung;
      socket.join(`user:${toi}`);

      this.nghe(socket, 'vao-phong', async (d) => {
        const maLich = maSoSchema.parse(d?.maLich);
        await this.tinNhanService.kiemTraQuyen(toi, maLich);
        await socket.join(`lich:${maLich}`);
      });
      this.nghe(socket, 'roi-phong', async (d) => { await socket.leave(`lich:${maSoSchema.parse(d?.maLich)}`); });
      this.nghe(socket, 'da-xem', (d) => this.tinNhanService.daXem(toi, maSoSchema.parse(d?.maLich)));
      this.nghe(socket, 'gui-tin', async (d) => {
        const { maLich, noiDung } = tinNhanSchema.parse(d);
        const { tinNhan, maNguoiNhan } = await this.tinNhanService.guiTin(toi, maLich, noiDung);
        const trongPhong = await this.io.in(`lich:${maLich}`).fetchSockets();
        if (!trongPhong.some((s) => s.data.maNguoiDung === maNguoiNhan)) {
          await this.thongBao.guiThongBao(maNguoiNhan, `Tin nhắn mới ở lịch #${maLich}`, `/lich-hen/${maLich}/chat`);
        }
        return { tinNhan };
      });
    });
  }

  /** Bọc chung: luôn trả ack {ok}, lỗi không làm sập máy chủ. */
  private nghe(socket: Socket, suKien: string, xuLy: (d: any) => Promise<object | void>) {
    socket.on(suKien, async (d: unknown, traLoi?: TraLoi) => {
      const tra: TraLoi = typeof traLoi === 'function' ? traLoi : () => {};
      try {
        tra({ ok: true, ...(await xuLy(d)) });
      } catch (loi) {
        tra({ ok: false, ...moTaLoi(loi).noiDung });
      }
    });
  }
}
