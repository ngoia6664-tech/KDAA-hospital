// Phát sự kiện Socket.IO tới phòng user:{id} và lich:{id}.
import { Server } from 'socket.io';
import { ThongBao, TinNhan } from '../../domain/kieu';

export class SocketGateway {
  constructor(private io: Server) {}

  phatThongBao(maNguoiDung: number, thongBao: ThongBao) {
    this.io.to(`user:${maNguoiDung}`).emit('thong-bao', thongBao);
  }
  phatTinNhan(maLich: number, tinNhan: TinNhan) {
    this.io.to(`lich:${maLich}`).emit('tin-moi', tinNhan);
  }
  ngatKetNoi(maNguoiDung: number) {
    this.io.in(`user:${maNguoiDung}`).disconnectSockets(true);
  }
}
