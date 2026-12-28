// Chuyên khoa, dịch vụ, khu vực (UC17).
import { khongTimThay } from '../common/LoiNghiepVu';
import { ChuyenKhoaRepository } from '../repositories/ChuyenKhoaRepository';
import { DichVuRepository } from '../repositories/DichVuRepository';
import { KhuVucRepository } from '../repositories/KhuVucRepository';

/** Ba danh mục có cùng các thao tác thêm, sửa, xóa. */
interface KhoDanhMuc { them(d: any): Promise<any>; sua(id: number, d: any): Promise<any>; xoa(id: number): Promise<boolean> }

export class DanhMucService {
  constructor(private chuyenKhoaRepo: ChuyenKhoaRepository, private dichVuRepo: DichVuRepository, private khuVucRepo: KhuVucRepository) {}

  chuyenKhoa() { return this.chuyenKhoaRepo.danhSach(); }
  dichVu(loai: string | undefined, chiDangApDung: boolean) { return this.dichVuRepo.danhSach({ loai, chiDangApDung }); }
  khuVuc(chiDangHoatDong: boolean) { return this.khuVucRepo.danhSach(chiDangHoatDong); }

  private kho(ten: TenDanhMuc): KhoDanhMuc {
    return { 'chuyen-khoa': this.chuyenKhoaRepo, 'dich-vu': this.dichVuRepo, 'khu-vuc': this.khuVucRepo }[ten];
  }
  them(ten: TenDanhMuc, d: unknown) { return this.kho(ten).them(d); }
  async sua(ten: TenDanhMuc, id: number, d: unknown) {
    const kq = await this.kho(ten).sua(id, d);
    if (!kq) throw khongTimThay('mục này');
    return kq;
  }
  async xoa(ten: TenDanhMuc, id: number) {
    if (!(await this.kho(ten).xoa(id))) throw khongTimThay('mục này');
  }
}
export type TenDanhMuc = 'chuyen-khoa' | 'dich-vu' | 'khu-vuc';
