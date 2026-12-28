// Chi tiết lịch hẹn, dùng chung ba vai trò: phần xem ở đây, nút thao tác theo vai trò ở file riêng.
import type { ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ThaoTacBacSi } from '../../bac_si/ThaoTacBacSi.tsx'
import { ThaoTacBenhNhan } from '../../benh_nhan/ThaoTacBenhNhan.tsx'
import { ThaoTacQuanTri } from '../../quan_tri/ThaoTacQuanTri.tsx'
import { api } from '../api/index.ts'
import { ngayGio, tien } from '../dinhDang.ts'
import { useKhiCoThongBao } from '../kenh.ts'
import {
  NHAN_GIOI_TINH, NHAN_HINH_THUC, NHAN_LOAI, NHAN_TRANG_THAI, type ChiTietLich, type TrangThaiLich,
} from '../kieu.ts'
import { usePhien } from '../phien.tsx'
import { NhanTrangThai } from '../theLich.tsx'
import { BieuTuong, ChuCai, DangTai, Loi, Sao, useTai } from '../thanhPhan.tsx'

const CAC_BUOC: Record<ChiTietLich['loai'], TrangThaiLich[]> = {
  TU_VAN: ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'HOAN_THANH'],
  TAI_NHA: ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_DEN', 'DANG_KHAM', 'HOAN_THANH'],
}

const Dong = ({ ten, children }: { ten: string; children: ReactNode }) => <div><dt>{ten}</dt><dd>{children}</dd></div>

export function NutLienHe({ lh }: { lh: NonNullable<ChiTietLich['lienHeBacSi']> }) {
  return (
      <div className="luoi">
        {lh.linkMeet?.startsWith('https://') && <a className="nut chinh" href={lh.linkMeet} target="_blank" rel="noreferrer"><BieuTuong ten="up" co={18} />Mở Google Meet</a>}
        {lh.zalo && <a className="nut" href={`https://zalo.me/${encodeURIComponent(lh.zalo)}`} target="_blank" rel="noreferrer"><BieuTuong ten="chat" co={18} />Zalo {lh.zalo}</a>}
        {lh.soDienThoai && <a className="nut" href={`tel:${lh.soDienThoai}`}><BieuTuong ten="phone" co={18} />Gọi {lh.soDienThoai}</a>}
        {lh.email && <a className="nut" href={`mailto:${lh.email}`}><BieuTuong ten="mail" co={18} />{lh.email}</a>}
      </div>
  )
}

function KetQua({ lich }: { lich: ChiTietLich }) {
  const k = lich.ketQua!
  return (
    <div className="hop">
      <h2>Kết quả khám</h2>
      <dl>
        <Dong ten="Chẩn đoán">{k.chanDoan}</Dong>
        {k.chiSo.huyetAp && <Dong ten="Huyết áp">{k.chiSo.huyetAp} mmHg</Dong>}
        {k.chiSo.mach != null && <Dong ten="Mạch">{k.chiSo.mach} lần/phút</Dong>}
        {k.chiSo.nhietDo != null && <Dong ten="Nhiệt độ">{k.chiSo.nhietDo.toLocaleString('vi-VN')} °C</Dong>}
        {k.loiDan && <Dong ten="Lời dặn">{k.loiDan}</Dong>}
      </dl>
      {lich.loai === 'TAI_NHA' && k.donThuoc.length > 0 && (
        <>
          <h2>Đơn thuốc</h2>
          <ol>{k.donThuoc.map((t, i) => <li key={i}><b>{t.tenThuoc}</b> × {t.soLuong}<br /><small>{t.lieuDung}</small></li>)}</ol>
        </>
      )}
    </div>
  )
}

export function ChiTietLichPage() {
  const id = Number(useParams().id)
  const vaiTro = usePhien().nguoiDung!.vaiTro
  const moiDat = (useLocation().state as { moiDat?: boolean } | null)?.moiDat
  const { duLieu, loi, taiLai } = useTai(() => api.layChiTietLich(id), [id])
  const lich = duLieu?.id === id ? duLieu : undefined
  useKhiCoThongBao((t) => { if (!t || t.lienKet === `/lich-hen/${id}` || t.lienKet === `/lich-hen/${id}/chat`) taiLai() })

  if (loi) return <Loi thongBao={loi} thuLai={taiLai} />
  if (!lich) return <DangTai />

  const buoc = CAC_BUOC[lich.loai].indexOf(lich.trangThai)
  const coChat = vaiTro !== 'QUAN_TRI' && ['DA_XAC_NHAN', 'DANG_DEN', 'DANG_KHAM', 'HOAN_THANH'].includes(lich.trangThai)

  return (
    <>
      <Link to={vaiTro === 'QUAN_TRI' ? '/quan-tri/lich-hen' : '/lich-hen'} className="quayLai"><BieuTuong ten="back" co={20} />Danh sách lịch hẹn</Link>
      <h1>Lịch hẹn #{lich.id}</h1>
      {moiDat && lich.trangThai === 'CHO_XAC_NHAN' && <p className="thanhCong" role="status">Đã đặt lịch, chờ bác sĩ xác nhận.</p>}
      <p><NhanTrangThai trangThai={lich.trangThai} /></p>

      {buoc >= 0 && (
        <ol className="cacBuoc" aria-label="Tiến trình">
          {CAC_BUOC[lich.loai].map((t, i) => (
            <li key={t} className={i <= buoc ? 'qua' : ''} aria-current={i === buoc ? 'step' : undefined}>{NHAN_TRANG_THAI[t]}</li>
          ))}
        </ol>
      )}
      {lich.lyDo && <p className="loi">Lý do: {lich.lyDo}</p>}

      <div className="hop chiTiet">
        <div className="bs rongHet">
          <ChuCai ten={vaiTro === 'BAC_SI' ? lich.nguoiKham.hoTen : lich.bacSi.hoTen} />
          <span>
            <b>{vaiTro === 'BAC_SI' ? lich.nguoiKham.hoTen : lich.bacSi.hoTen}</b>
            <small>{vaiTro === 'BAC_SI' ? `${lich.nguoiKham.tuoi} tuổi` : lich.bacSi.tenChuyenKhoa} · {NHAN_LOAI[lich.loai]}</small>
          </span>
        </div>
        <dl>
          <Dong ten="Hình thức">{NHAN_LOAI[lich.loai]}</Dong>
          <Dong ten="Dịch vụ">{lich.dichVu.ten}</Dong>
          <Dong ten="Bác sĩ">{lich.bacSi.hoTen}, {lich.bacSi.tenChuyenKhoa}</Dong>
          <Dong ten="Thời gian">{ngayGio(lich.thoiGianBatDau)}</Dong>
          <Dong ten="Người khám">{lich.nguoiKham.hoTen}, {lich.nguoiKham.tuoi} tuổi, {NHAN_GIOI_TINH[lich.nguoiKham.gioiTinh]}</Dong>
          {lich.diaChi && <Dong ten="Địa chỉ">{lich.diaChi}, {lich.khuVuc?.tenQuan}</Dong>}
          <Dong ten="Triệu chứng">{lich.trieuChung ?? 'Không ghi'}</Dong>
          {lich.tienSuBenh && <Dong ten="Tiền sử bệnh">{lich.tienSuBenh}</Dong>}
          {lich.diUng && <Dong ten="Dị ứng">{lich.diUng}</Dong>}
        </dl>
        <dl>
          <Dong ten="Giá dịch vụ">{tien(lich.giaDichVu)}</Dong>
          <Dong ten="Phí đi lại">{tien(lich.phiDiLai)}</Dong>
          <Dong ten="Tổng cộng">{tien(lich.tongTien)}</Dong>
          <Dong ten="Thanh toán">{NHAN_HINH_THUC[lich.hinhThucThanhToan]}, {lich.daThanhToan ? 'đã trả' : 'chưa trả'}</Dong>
          {lich.hoanTien && <Dong ten="Đã hoàn">{tien(lich.hoanTien.soTien)} ({lich.hoanTien.tiLe * 100}%)</Dong>}
        </dl>
      </div>

      {lich.lienHeBacSi && vaiTro !== 'BAC_SI' && <div className="hop"><h2>Liên hệ bác sĩ</h2><NutLienHe lh={lich.lienHeBacSi} /></div>}
      {coChat && (
        <p><Link className="nut" to={`/lich-hen/${lich.id}/chat`}>
          <BieuTuong ten="chat" co={20} />{lich.trangThai === 'HOAN_THANH' ? 'Xem tin nhắn' : 'Nhắn tin'}{lich.soTinChuaDoc > 0 && ` (${lich.soTinChuaDoc} tin mới)`}
        </Link></p>
      )}
      {lich.ketQua && <KetQua lich={lich} />}
      {lich.danhGia && (
        <div className="hop">
          <h2>Đánh giá</h2>
          <Sao so={lich.danhGia.soSao} />
          {lich.danhGia.nhanXet && <p>{lich.danhGia.nhanXet}</p>}
        </div>
      )}

      {vaiTro === 'BAC_SI' && <ThaoTacBacSi key={lich.id} lich={lich} taiLai={taiLai} />}
      {vaiTro === 'BENH_NHAN' && <ThaoTacBenhNhan key={lich.id} lich={lich} taiLai={taiLai} />}
      {vaiTro === 'QUAN_TRI' && <ThaoTacQuanTri key={lich.id} lich={lich} taiLai={taiLai} />}
    </>
  )
}
