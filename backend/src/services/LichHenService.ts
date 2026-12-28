// Nghiệp vụ lịch hẹn: đặt, xác nhận, cập nhật trạng thái, ghi kết quả, hủy, đổi bác sĩ.
import { randomBytes } from 'crypto';
import { PoolClient } from 'pg';
import { Db, giaoTac, pool } from '../common/db';
import { khongCoQuyen, khongTimThay, LoiNghiepVu, trangThaiDaDoi } from '../common/LoiNghiepVu';
import { KetQuaKham, LichHen, NguoiDangNhap, TRANG_THAI_MO_LIEN_HE, TrangThaiLich, YeuCauDatLich } from '../domain/kieu';
import { tinhTien } from '../policies/BangGiaPolicy';
import { tinhSoTienHoan, tinhTiLeHoan } from '../policies/ChinhSachHuy';
import { kiemTraThoiDiem, kiemTraTrongLichRanh, ngayVN, tinhKetThuc } from '../policies/KhungGioPolicy';
import { BacSiRepository } from '../repositories/BacSiRepository';
import { ChiTietDonThuocRepository } from '../repositories/ChiTietDonThuocRepository';
import { DanhGiaRepository } from '../repositories/DanhGiaRepository';
import { DichVuRepository } from '../repositories/DichVuRepository';
import { HoSoRepository } from '../repositories/HoSoRepository';
import { KetQuaKhamRepository } from '../repositories/KetQuaKhamRepository';
import { KhuVucRepository } from '../repositories/KhuVucRepository';
import { LichHenRepository, LocLichHen } from '../repositories/LichHenRepository';
import { LichRanhRepository } from '../repositories/LichRanhRepository';
import { NguoiDungRepository } from '../repositories/NguoiDungRepository';
import { IThanhToan } from '../subsystems/thanh-toan/IThanhToan';
import { ThanhToanRepository } from '../subsystems/thanh-toan/ThanhToanRepository';
import { IThongBao } from '../subsystems/thong-bao/IThongBao';

const HUY_DUOC: TrangThaiLich[] = ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'TU_CHOI'];
const khungGioTrung = () => new LoiNghiepVu(409, 'KHUNG_GIO_TRUNG', 'Khung giờ vừa có người đặt');

/** QT-03: ràng buộc EXCLUDE trong CSDL báo 23P01 khi hai lịch chồng giờ. */
async function batTrungLich<T>(viec: Promise<T>): Promise<T> {
  try {
    return await viec;
  } catch (loi: any) {
    throw loi?.code === '23P01' ? khungGioTrung() : loi;
  }
}

export interface KhoLichHen {
  lichHen: LichHenRepository; lichRanh: LichRanhRepository; bacSi: BacSiRepository; dichVu: DichVuRepository;
  khuVuc: KhuVucRepository; hoSo: HoSoRepository; ketQua: KetQuaKhamRepository; donThuoc: ChiTietDonThuocRepository;
  danhGia: DanhGiaRepository; nguoiDung: NguoiDungRepository; thanhToan: ThanhToanRepository;
}

export class LichHenService {
  constructor(private kho: KhoLichHen, private thanhToan: IThanhToan, private thongBao: IThongBao) {}

  // ---------- Đặt lịch ----------

  /** Kiểm tra QT-01 đến QT-04 và tính tiền. */
  private async kiemTraDat(nguoiDatId: number, d: YeuCauDatLich, db: Db) {
    const batDau = new Date(d.thoiGianBatDau);
    const dichVu = await this.kho.dichVu.tim(d.dichVuId, db);
    if (!dichVu?.dangApDung || dichVu.loai !== d.loai) throw khongTimThay('dịch vụ');
    const bacSi = await this.kho.bacSi.tim(d.bacSiId, db);
    if (!bacSi || bacSi.chuyenKhoaId !== dichVu.chuyenKhoaId) throw khongTimThay('bác sĩ thuộc chuyên khoa của dịch vụ');
    if (!(await this.kho.hoSo.tim(d.hoSoId, nguoiDatId, db))) throw khongTimThay('hồ sơ người khám');

    kiemTraThoiDiem(batDau, d.loai, new Date());
    kiemTraTrongLichRanh(batDau, d.loai, await this.kho.lichRanh.theoNgay(d.bacSiId, ngayVN(batDau), db, db !== pool));
    const ketThuc = tinhKetThuc(batDau, d.loai);
    if ((await this.kho.lichHen.lichChong(d.bacSiId, batDau, ketThuc, db)).length) throw khungGioTrung();

    const khuVuc = d.khuVucId ? (await this.kho.khuVuc.tim(d.khuVucId, db)) ?? null : null;
    return { gia: tinhTien(d.loai, dichVu.gia, khuVuc), ketThuc };
  }

  async xemTruoc(nguoiDatId: number, d: YeuCauDatLich) {
    return (await this.kiemTraDat(nguoiDatId, d, pool)).gia;
  }

  async datLich(nguoiDung: NguoiDangNhap, d: YeuCauDatLich) {
    if (!d.hinhThucThanhToan || (d.loai === 'TU_VAN' && d.hinhThucThanhToan !== 'TRUC_TUYEN')) { // QT-05
      throw new LoiNghiepVu(422, 'THANH_TOAN_KHONG_HOP_LE', d.loai === 'TU_VAN' ? 'Tư vấn trực tuyến phải thanh toán trước' : 'Chưa chọn cách thanh toán');
    }
    const id = await batTrungLich(giaoTac(async (client) => {
      const { gia, ketThuc } = await this.kiemTraDat(nguoiDung.id, d, client);
      const id = await this.kho.lichHen.them({ ...d, ...gia, ketThuc, nguoiDatId: nguoiDung.id }, client);
      if (d.hinhThucThanhToan === 'TRUC_TUYEN') await this.thanhToan.thanhToan(id, gia.tongTien, client);
      return id;
    }));
    await this.bao(d.bacSiId, id, `Bạn có lịch hẹn mới #${id} chờ xác nhận`);
    return this.chiTiet(nguoiDung, id);
  }

  // ---------- Xem ----------

  danhSach(nguoiDung: NguoiDangNhap, loc: LocLichHen) {
    const cuaToi: LocLichHen =
      nguoiDung.vaiTro === 'QUAN_TRI' ? loc
        : nguoiDung.vaiTro === 'BAC_SI' ? { trangThai: loc.trangThai, bacSiId: nguoiDung.id }
          : { trangThai: loc.trangThai, nguoiDatId: nguoiDung.id };
    return this.kho.lichHen.danhSach(nguoiDung.id, cuaToi);
  }

  async chiTiet(nguoiDung: NguoiDangNhap, id: number) {
    const lich = await this.lay(id);
    if (nguoiDung.vaiTro !== 'QUAN_TRI' && nguoiDung.id !== lich.nguoiDatId && nguoiDung.id !== lich.bacSiId) throw khongCoQuyen();
    const [ct, giaoDich, hoanTien, ketQua, donThuoc, danhGia] = await Promise.all([
      this.kho.lichHen.chiTiet(id, nguoiDung.id),
      this.thanhToan.timTheoLich(id),
      this.kho.thanhToan.timHoanTien(id),
      this.kho.ketQua.tim(id),
      this.kho.donThuoc.danhSach(id),
      this.kho.danhGia.timTheoLich(id),
    ]);
    return {
      ...ct,
      lienHeBacSi: TRANG_THAI_MO_LIEN_HE.includes(ct.trangThai) ? ct.lienHeBacSi : null, // QT-08
      daThanhToan: !!giaoDich,
      hoanTien: hoanTien && { soTien: hoanTien.soTien, tiLe: hoanTien.tiLe, thoiDiem: hoanTien.thoiDiem },
      ketQua: ketQua ? { ...ketQua, donThuoc } : null,
      danhGia: danhGia ?? null,
    };
  }

  // ---------- Bác sĩ ----------

  async xacNhan(bacSi: NguoiDangNhap, id: number, linkMeet?: string | null) {
    const lich = await this.layCuaBacSi(bacSi, id);
    const link = linkMeet || (lich.loai === 'TU_VAN' ? (await this.kho.bacSi.tim(bacSi.id))?.linkMeet : null);
    await this.chuyen(id, ['CHO_XAC_NHAN'], 'DA_XAC_NHAN', { linkMeet: link });
    await this.bao(lich.nguoiDatId, id, `Bác sĩ đã xác nhận lịch #${id}`);
    return this.chiTiet(bacSi, id);
  }

  async tuChoi(bacSi: NguoiDangNhap, id: number, lyDo: string) {
    const lich = await this.layCuaBacSi(bacSi, id);
    await this.chuyen(id, ['CHO_XAC_NHAN'], 'TU_CHOI', { lyDo });
    await this.bao(lich.nguoiDatId, id, `Bác sĩ đã từ chối lịch #${id}: ${lyDo}. Phòng khám sẽ xử lý.`);
    for (const qt of await this.kho.nguoiDung.idQuanTri()) await this.bao(qt, id, `Lịch #${id} bị bác sĩ từ chối: ${lyDo}`);
    return this.chiTiet(bacSi, id);
  }

  dangDen(bacSi: NguoiDangNhap, id: number) {
    return this.capNhatChuyenKham(bacSi, id, 'DA_XAC_NHAN', 'DANG_DEN', 'Bác sĩ đang đến');
  }
  dangKham(bacSi: NguoiDangNhap, id: number) {
    return this.capNhatChuyenKham(bacSi, id, 'DANG_DEN', 'DANG_KHAM', 'Bác sĩ đã đến và bắt đầu khám');
  }
  private async capNhatChuyenKham(bacSi: NguoiDangNhap, id: number, tu: TrangThaiLich, den: TrangThaiLich, noiDung: string) {
    const lich = await this.layCuaBacSi(bacSi, id);
    if (lich.loai !== 'TAI_NHA') throw trangThaiDaDoi('Chỉ lịch khám tại nhà có trạng thái này');
    if (ngayVN(new Date()) < ngayVN(lich.thoiGianBatDau)) throw new LoiNghiepVu(422, 'CHUA_DEN_GIO', 'Chưa đến ngày hẹn');
    await this.chuyen(id, [tu], den);
    await this.bao(lich.nguoiDatId, id, `${noiDung} (lịch #${id})`);
    return this.chiTiet(bacSi, id);
  }

  async ghiKetQua(bacSi: NguoiDangNhap, id: number, d: KetQuaKham) {
    const lich = await this.layCuaBacSi(bacSi, id);
    if (lich.loai === 'TU_VAN') {
      if (d.donThuoc.length) throw new LoiNghiepVu(422, 'KHONG_DUOC_KE_DON', 'Tư vấn trực tuyến không kê đơn thuốc'); // QT-09
      if (lich.thoiGianBatDau > new Date()) throw new LoiNghiepVu(422, 'CHUA_DEN_GIO', 'Chưa đến giờ tư vấn');
    }
    if (lich.hinhThucThanhToan === 'TIEN_MAT' && !d.daThuTienMat) throw new LoiNghiepVu(422, 'CHUA_THU_TIEN', 'Cần đánh dấu đã thu tiền mặt trước khi hoàn thành');

    await giaoTac(async (client) => {
      await this.chuyen(id, [lich.loai === 'TU_VAN' ? 'DA_XAC_NHAN' : 'DANG_KHAM'], 'HOAN_THANH', {}, client);
      await this.kho.ketQua.them(id, d, client);
      await this.kho.donThuoc.them(id, d.donThuoc, client);
      if (lich.hinhThucThanhToan === 'TIEN_MAT') {
        await this.kho.thanhToan.them(id, `TM${Date.now()}${randomBytes(4).toString('hex')}`, lich.tongTien, 'TIEN_MAT', client);
      }
    });
    await this.bao(lich.nguoiDatId, id, `Lịch #${id} đã hoàn thành. Xem kết quả và đánh giá bác sĩ.`);
    return this.chiTiet(bacSi, id);
  }

  // ---------- Hủy và hoàn tiền ----------

  async xemTruocHuy(nguoiDung: NguoiDangNhap, id: number) {
    const lich = await this.lay(id);
    if (lich.nguoiDatId !== nguoiDung.id) throw khongCoQuyen();
    if (!HUY_DUOC.includes(lich.trangThai)) throw trangThaiDaDoi('Lịch này không hủy được nữa');
    const giaoDich = await this.thanhToan.timTheoLich(id);
    if (!giaoDich) return { tiLe: 0, soTienHoan: 0, daThanhToan: false };
    const tiLe = tinhTiLeHoan(lich.trangThai, lich.thoiGianBatDau, new Date());
    return { tiLe, soTienHoan: tinhSoTienHoan(giaoDich.soTien, tiLe), daThanhToan: true };
  }

  /** QT-07: cập nhật lịch và tạo hoan_tien trong một giao tác. Quản trị viên hủy thì hoàn 100%. */
  async huy(nguoiDung: NguoiDangNhap, id: number, lyDo: string) {
    const laQuanTri = nguoiDung.vaiTro === 'QUAN_TRI';
    const giaoDich = await this.thanhToan.timTheoLich(id);
    const lich = await giaoTac(async (client) => {
      const lich = await this.lay(id, client, true);
      if (!laQuanTri && lich.nguoiDatId !== nguoiDung.id) throw khongCoQuyen();
      const tiLe = laQuanTri ? 1 : tinhTiLeHoan(lich.trangThai, lich.thoiGianBatDau, new Date());
      await this.chuyen(id, HUY_DUOC, 'DA_HUY', { lyDo }, client);
      if (giaoDich && tiLe > 0) await this.thanhToan.hoanTien(giaoDich.id, tinhSoTienHoan(giaoDich.soTien, tiLe), tiLe, lyDo, client);
      return lich;
    });
    await this.bao(lich.bacSiId, id, `Lịch #${id} đã bị hủy: ${lyDo}`);
    if (laQuanTri) await this.bao(lich.nguoiDatId, id, `Phòng khám đã hủy lịch #${id}: ${lyDo}. Tiền đã thanh toán được hoàn 100%.`);
    return this.chiTiet(nguoiDung, id);
  }

  // ---------- Quản trị ----------

  async doiBacSi(quanTri: NguoiDangNhap, id: number, bacSiId: number) {
    const lich = await batTrungLich(giaoTac(async (client) => {
      const lich = await this.lay(id, client, true);
      if (lich.trangThai !== 'TU_CHOI') throw trangThaiDaDoi();
      if (lich.thoiGianBatDau <= new Date()) throw new LoiNghiepVu(422, 'KHUNG_GIO_KHONG_HOP_LE', 'Giờ hẹn đã qua, chỉ có thể hủy và hoàn tiền');
      const bacSi = await this.kho.bacSi.tim(bacSiId, client);
      if (!bacSi || bacSiId === lich.bacSiId || bacSi.chuyenKhoaId !== lich.chuyenKhoaId) throw khongTimThay('bác sĩ khác cùng chuyên khoa');
      kiemTraTrongLichRanh(lich.thoiGianBatDau, lich.loai, await this.kho.lichRanh.theoNgay(bacSiId, ngayVN(lich.thoiGianBatDau), client, true));
      if (!(await this.kho.lichHen.doiBacSi(id, bacSiId, client))) throw trangThaiDaDoi();
      return lich;
    }));
    await this.bao(bacSiId, id, `Bạn có lịch hẹn mới #${id} chờ xác nhận`);
    await this.bao(lich.nguoiDatId, id, `Lịch #${id} đã được chuyển sang bác sĩ khác, chờ xác nhận`);
    return this.chiTiet(quanTri, id);
  }

  // ---------- Dùng chung ----------

  private async lay(id: number, db: Db = pool, khoa = false): Promise<LichHen> {
    const lich = await this.kho.lichHen.tim(id, db, khoa);
    if (!lich) throw khongTimThay('lịch hẹn');
    return lich;
  }
  private async layCuaBacSi(bacSi: NguoiDangNhap, id: number) {
    const lich = await this.lay(id);
    if (lich.bacSiId !== bacSi.id) throw khongCoQuyen();
    return lich;
  }
  private async chuyen(id: number, tu: TrangThaiLich[], den: TrangThaiLich, d: { lyDo?: string; linkMeet?: string | null } = {}, client?: PoolClient) {
    if (!(await this.kho.lichHen.doiTrangThai(id, tu, den, d, client))) throw trangThaiDaDoi();
  }
  private bao(maNguoiDung: number, maLich: number, noiDung: string) {
    return this.thongBao.guiThongBao(maNguoiDung, noiDung, `/lich-hen/${maLich}`);
  }
}
