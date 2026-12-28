// Unit test cho KhungGioPolicy, BangGiaPolicy, ChinhSachHuy.
import { describe, expect, it } from 'vitest';
import { tinhTien } from '../src/policies/BangGiaPolicy';
import { tinhSoTienHoan, tinhTiLeHoan } from '../src/policies/ChinhSachHuy';
import { gioVN, kiemTraThoiDiem, kiemTraTrongLichRanh, ngayVN, sinhKhungTrong } from '../src/policies/KhungGioPolicy';

const NGAY = '2026-12-28';
const luc = (gio: string, ngay = NGAY) => gioVN(ngay, gio);
const MS = 1;

describe('KhungGioPolicy', () => {
  const hienTai = luc('05:00');
  it('đổi giờ Việt Nam đúng UTC+7', () => {
    expect(luc('06:30').toISOString()).toBe('2026-12-27T23:30:00.000Z');
    expect(ngayVN(luc('06:30'))).toBe(NGAY);
  });
  it('QT-01: nhận 07:00–21:00', () => {
    expect(() => kiemTraThoiDiem(luc('07:00'), 'TU_VAN', hienTai)).not.toThrow();
    expect(() => kiemTraThoiDiem(luc('06:59'), 'TU_VAN', luc('00:00'))).toThrow('07:00');
    expect(() => kiemTraThoiDiem(luc('20:30'), 'TU_VAN', hienTai)).not.toThrow();
    expect(() => kiemTraThoiDiem(luc('20:30'), 'TAI_NHA', hienTai)).toThrow('21:00');
  });
  it('QT-01: cách ít nhất 2 giờ, không quá 14 ngày', () => {
    expect(() => kiemTraThoiDiem(luc('10:00'), 'TU_VAN', luc('08:00'))).not.toThrow();
    expect(() => kiemTraThoiDiem(luc('10:00'), 'TU_VAN', new Date(+luc('08:00') + MS))).toThrow('2 giờ');
    expect(() => kiemTraThoiDiem(luc('10:00', '2027-01-11'), 'TU_VAN', luc('10:00'))).not.toThrow();
    expect(() => kiemTraThoiDiem(luc('10:01', '2027-01-11'), 'TU_VAN', luc('10:00'))).toThrow('14 ngày');
  });
  const ranh = [{ ngay: NGAY, gioBatDau: '08:00', gioKetThuc: '10:00' }, { ngay: NGAY, gioBatDau: '10:00', gioKetThuc: '11:30' }];
  it('QT-02: nằm trọn trong một lịch rảnh', () => {
    expect(() => kiemTraTrongLichRanh(luc('09:00'), 'TAI_NHA', ranh)).not.toThrow();
    expect(() => kiemTraTrongLichRanh(luc('09:30'), 'TAI_NHA', ranh)).toThrow('lịch rảnh');
  });
  it('sinh khung: đánh dấu khung đã đặt, bỏ khung quá sát giờ', () => {
    const daDat = [{ batDau: luc('09:00'), ketThuc: luc('09:30') }];
    const khung = sinhKhungTrong('TU_VAN', ranh, daDat, luc('06:30'));
    expect(khung.map((k) => +k.batDau)).toEqual(['08:30', '09:00', '09:30', '10:00', '10:30', '11:00'].map((g) => +luc(g)));
    expect(khung.map((k) => k.daDat)).toEqual([false, true, false, false, false, false]);
    expect(sinhKhungTrong('TAI_NHA', ranh, daDat, hienTai).map((k) => [+k.batDau, k.daDat])).toEqual([[+luc('08:00'), false], [+luc('09:00'), true], [+luc('10:00'), false]]);
  });
});

describe('BangGiaPolicy', () => {
  it('QT-04: tại nhà cộng phí đi lại, tư vấn thì không', () => {
    expect(tinhTien('TAI_NHA', 350000, { phiDiLai: 30000, dangHoatDong: true })).toEqual({ giaDichVu: 350000, phiDiLai: 30000, tongTien: 380000 });
    expect(tinhTien('TU_VAN', 150000, null)).toEqual({ giaDichVu: 150000, phiDiLai: 0, tongTien: 150000 });
  });
  it('QT-04: từ chối quận ngừng hoặc không có', () => {
    expect(() => tinhTien('TAI_NHA', 350000, { phiDiLai: 1, dangHoatDong: false })).toThrow();
    expect(() => tinhTien('TAI_NHA', 350000, null)).toThrow();
  });
});

describe('ChinhSachHuy', () => {
  const GIO = 3_600_000;
  const hen = luc('12:00');
  const con = (ms: number) => tinhTiLeHoan('DA_XAC_NHAN', hen, new Date(+hen - ms));
  it('QT-07: mốc 4 giờ và 1 giờ', () => {
    expect([con(4 * GIO), con(4 * GIO - MS), con(GIO), con(GIO - MS), con(-GIO)]).toEqual([1, 0.5, 0.5, 0, 0]);
  });
  it('QT-06: bác sĩ từ chối, bệnh nhân tự hủy: luôn hoàn 100%', () => {
    expect(tinhTiLeHoan('TU_CHOI', hen, new Date(+hen - 100 * GIO))).toBe(1);
    expect(tinhTiLeHoan('TU_CHOI', hen, hen)).toBe(1);
  });
  it('làm tròn tiền hoàn', () => expect(tinhSoTienHoan(380001, 0.5)).toBe(190001));
});
