// Giao diện của ThongBaoSubsystem.
import { TinNhan } from '../../domain/kieu';

export interface IThongBao {
  guiThongBao(maNguoiDung: number, noiDung: string, lienKet?: string): Promise<void>;
  phatTinNhan(maLich: number, tinNhan: TinNhan): void;
  danhDauDaDoc(maThongBao: number, maNguoiDung: number): Promise<void>;
}
