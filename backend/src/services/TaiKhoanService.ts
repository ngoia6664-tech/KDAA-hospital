// Đăng ký, đăng nhập, đổi mật khẩu; quản trị tài khoản và duyệt bác sĩ (UC01, UC02, UC16).
import bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import jwt from 'jsonwebtoken';
import { join, resolve } from 'path';
import { config } from '../common/config';
import { giaoTac } from '../common/db';
import { khongCoQuyen, khongTimThay, LoiNghiepVu, trangThaiDaDoi } from '../common/LoiNghiepVu';
import { BacSiRepository } from '../repositories/BacSiRepository';
import { HoSoRepository } from '../repositories/HoSoRepository';
import { LichHenRepository } from '../repositories/LichHenRepository';
import { NguoiDungRepository } from '../repositories/NguoiDungRepository';
import { IThongBao } from '../subsystems/thong-bao/IThongBao';

export type DangKy = { ho_ten: string; so_dien_thoai: string; email: string; mat_khau: string } & (
  | { vai_tro: 'BENH_NHAN'; ngay_sinh: string; gioi_tinh: 'NAM' | 'NU' }
  | { vai_tro: 'BAC_SI'; chuyen_khoa_id: number; so_nam_kinh_nghiem: number; so_chung_chi: string; gioi_thieu?: string }
);

const bamMatKhau = (matKhau: string) => bcrypt.hash(matKhau, 10);
const BAM_GIA = bcrypt.hashSync('khong-dung', 10); // so khớp giả để thời gian trả lời không lộ số điện thoại có tồn tại

/** Nhận dạng ảnh theo nội dung, không tin tên tệp người dùng gửi. */
function duoiAnh(tep?: Buffer): string {
  if (tep?.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return '.jpg';
  if (tep?.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return '.png';
  throw new LoiNghiepVu(400, 'DU_LIEU_KHONG_HOP_LE', 'Cần ảnh chứng chỉ dạng JPG hoặc PNG', { anh_chung_chi: 'Cần ảnh JPG hoặc PNG' });
}

export class TaiKhoanService {
  constructor(
    private nguoiDungRepo: NguoiDungRepository,
    private bacSiRepo: BacSiRepository,
    private hoSoRepo: HoSoRepository,
    private lichHenRepo: LichHenRepository,
    private thongBao: IThongBao,
    private ngatKetNoi: (maNguoiDung: number) => void,
  ) {}

  private async taoPhien(id: number) {
    const nguoiDung = await this.nguoiDungRepo.layThongTin(id);
    return { token: jwt.sign({ id, vaiTro: nguoiDung.vaiTro }, config.jwtSecret, { expiresIn: '1d' }), nguoiDung };
  }

  async dangKy(d: DangKy, anh?: Buffer) {
    const matKhauBam = await bamMatKhau(d.mat_khau);
    const tenAnh = d.vai_tro === 'BAC_SI' ? randomUUID() + duoiAnh(anh) : '';
    if (tenAnh) {
      await mkdir(config.thuMucUpload, { recursive: true });
      await writeFile(join(config.thuMucUpload, tenAnh), anh!);
    }
    try {
      const id = await giaoTac(async (client) => {
        const id = await this.nguoiDungRepo.them({ hoTen: d.ho_ten, soDienThoai: d.so_dien_thoai, email: d.email, matKhauBam, vaiTro: d.vai_tro }, client);
        if (d.vai_tro === 'BENH_NHAN') {
          await this.hoSoRepo.them(id, { hoTen: d.ho_ten, ngaySinh: d.ngay_sinh, gioiTinh: d.gioi_tinh, quanHe: 'BAN_THAN' }, client);
        } else {
          await this.bacSiRepo.them(id, {
            chuyenKhoaId: d.chuyen_khoa_id, soNamKinhNghiem: d.so_nam_kinh_nghiem, soChungChi: d.so_chung_chi, gioiThieu: d.gioi_thieu, anhChungChi: tenAnh,
          }, client);
        }
        return id;
      });
      if (d.vai_tro === 'BAC_SI') {
        for (const qt of await this.nguoiDungRepo.idQuanTri()) await this.thongBao.guiThongBao(qt, `Bác sĩ ${d.ho_ten} vừa đăng ký, chờ duyệt`, '/quan-tri/tai-khoan');
      }
      return await this.taoPhien(id);
    } catch (loi: any) {
      if (tenAnh && loi?.code) await unlink(join(config.thuMucUpload, tenAnh)).catch(() => {});
      if (loi?.code === '23505') {
        const truong = String(loi.constraint).includes('so_dien_thoai') ? 'Số điện thoại' : String(loi.constraint).includes('email') ? 'Email' : 'Số chứng chỉ';
        throw new LoiNghiepVu(409, 'DA_TON_TAI', `${truong} đã được sử dụng`);
      }
      throw loi;
    }
  }

  async dangNhap(soDienThoai: string, matKhau: string) {
    const nguoi = await this.nguoiDungRepo.timMatKhau({ soDienThoai });
    const dung = await bcrypt.compare(matKhau, nguoi?.matKhauBam ?? BAM_GIA);
    if (!nguoi || !dung) throw new LoiNghiepVu(401, 'SAI_DANG_NHAP', 'Số điện thoại hoặc mật khẩu không đúng');
    if (nguoi.trangThai === 'BI_KHOA') throw new LoiNghiepVu(403, 'TAI_KHOAN_BI_KHOA', 'Tài khoản đã bị khóa, vui lòng liên hệ quản trị viên');
    return this.taoPhien(nguoi.id);
  }

  layThongTin(id: number) {
    return this.nguoiDungRepo.layThongTin(id);
  }

  async doiMatKhau(id: number, matKhauCu: string, matKhauMoi: string) {
    const nguoi = await this.nguoiDungRepo.timMatKhau({ id });
    if (!(await bcrypt.compare(matKhauCu, nguoi!.matKhauBam))) {
      throw new LoiNghiepVu(400, 'DU_LIEU_KHONG_HOP_LE', 'Mật khẩu cũ không đúng', { matKhauCu: 'Mật khẩu cũ không đúng' });
    }
    await this.nguoiDungRepo.doiMatKhau(id, await bamMatKhau(matKhauMoi));
  }

  danhSach(loc: { vaiTro?: string; trangThai?: string }) {
    return this.nguoiDungRepo.danhSach(loc);
  }

  private async layTaiKhoan(id: number) {
    const [taiKhoan] = await this.nguoiDungRepo.danhSach({ id });
    if (!taiKhoan) throw khongTimThay('tài khoản');
    return taiKhoan;
  }

  async layAnhChungChi(bacSiId: number): Promise<string> {
    const ten = await this.bacSiRepo.layAnhChungChi(bacSiId);
    if (!ten) throw khongTimThay('ảnh chứng chỉ');
    return resolve(config.thuMucUpload, ten);
  }

  async duyetBacSi(id: number) {
    if (!(await this.bacSiRepo.doiTrangThaiDuyet(id, ['CHO_DUYET', 'TU_CHOI'], 'DA_DUYET', null))) throw trangThaiDaDoi('Hồ sơ này không còn chờ duyệt');
    await this.thongBao.guiThongBao(id, 'Hồ sơ của bạn đã được duyệt. Hãy cập nhật liên hệ và lịch rảnh để nhận lịch.', '/');
    return this.layTaiKhoan(id);
  }

  async tuChoiBacSi(id: number, lyDo: string) {
    if (!(await this.bacSiRepo.doiTrangThaiDuyet(id, ['CHO_DUYET'], 'TU_CHOI', lyDo))) throw trangThaiDaDoi('Hồ sơ này không còn chờ duyệt');
    await this.thongBao.guiThongBao(id, `Hồ sơ bác sĩ bị từ chối: ${lyDo}`, '/');
    return this.layTaiKhoan(id);
  }

  async khoa(id: number, nguoiThucHienId: number) {
    if (id === nguoiThucHienId) throw khongCoQuyen();
    const lichBiAnhHuong = await giaoTac(async (client) => {
      const nguoi = await this.nguoiDungRepo.doiTrangThai(id, 'BI_KHOA', client);
      if (!nguoi) throw khongTimThay('tài khoản');
      return nguoi.vaiTro === 'BAC_SI' ? this.lichHenRepo.tuChoiLichChuaDienRa(id, 'Bác sĩ tạm ngừng nhận lịch', client) : [];
    });
    this.ngatKetNoi(id);
    for (const lich of lichBiAnhHuong) {
      await this.thongBao.guiThongBao(lich.nguoiDatId, `Lịch #${lich.id}: bác sĩ tạm ngừng nhận lịch, phòng khám sẽ xử lý`, `/lich-hen/${lich.id}`);
    }
    return this.layTaiKhoan(id);
  }

  async moKhoa(id: number) {
    await giaoTac((client) => this.nguoiDungRepo.doiTrangThai(id, 'HOAT_DONG', client));
    return this.layTaiKhoan(id);
  }
}
