// Đặt khám tại nhà: dịch vụ → người khám → địa chỉ → bác sĩ → giờ → triệu chứng → xác nhận.
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, type LoiApi } from '../shared/api/index.ts'
import { tien } from '../shared/dinhDang.ts'
import type { BacSi, DichVu, HinhThuc, HoSo, YeuCauDatLich } from '../shared/kieu.ts'
import { DangTai, Loi, useTai } from '../shared/thanhPhan.tsx'
import {
  ChonBacSi, ChonGio, ChonHoSo, ChonNgay, DangThanhToan, giaDichVu, KhungBuoc, laLoiKhung, useBuoc, useDatLich, XacNhan,
} from './buocDatLich.tsx'

const TIEU_DE = ['Chọn dịch vụ', 'Khám cho ai', 'Địa chỉ khám', 'Chọn bác sĩ', 'Chọn ngày giờ', 'Triệu chứng', 'Xác nhận đặt lịch']
const CACH_TRA: [HinhThuc, string][] = [['TRUC_TUYEN', 'Thanh toán trước'], ['TIEN_MAT', 'Tiền mặt khi khám']]

export function DatLichKhamPage() {
  const [loc] = useSearchParams()
  const tai = useTai(() => Promise.all([api.layDichVu('TAI_NHA'), api.layBacSi(), api.layKhuVuc()]))
  const [dichVu, datDichVu] = useState<DichVu>()
  const [hoSo, datHoSo] = useState<HoSo>()
  const [khuVucId, datKhuVuc] = useState(0)
  const [diaChi, datDiaChi] = useState('')
  const [bsChon, datBacSi] = useState<BacSi>()
  const [ngayKham, datNgay] = useState('')
  const [gioKham, datGio] = useState('')
  const [trieuChung, datTrieuChung] = useState('')
  const [hinhThuc, datHinhThuc] = useState<HinhThuc>()
  const [coGia, datCoGia] = useState(false)
  const [loiGio, datLoiGio] = useState<string>()

  const [dsDichVu, tatCaBacSi, dsKhuVuc] = tai.duLieu ?? [[], [], []]
  // Đến từ trang bác sĩ: chỉ hiện dịch vụ thuộc chuyên khoa của người đó và chọn sẵn họ.
  const bsSan = tatCaBacSi.find((b) => b.id === Number(loc.get('bacSi')))
  const dsBacSi = tatCaBacSi.filter((b) => b.chuyenKhoaId === dichVu?.chuyenKhoaId)
  const bacSi = bsChon ?? dsBacSi.find((b) => b.id === bsSan?.id)
  const khuVuc = dsKhuVuc.find((k) => k.id === khuVucId)
  const du = [!!dichVu, !!hoSo, !!khuVuc && !!diaChi.trim(), !!bacSi, !!gioKham, !!trieuChung.trim()]
  const [buoc, di] = useBuoc(du)

  function loiKhung(e: LoiApi) {
    if (!laLoiKhung(e)) return false
    datGio('')
    datLoiGio(e.thongBao)
    di(4)
    return true
  }
  const { dangGui, loi, gui } = useDatLich(loiKhung)

  if (tai.loi) return <Loi thongBao={tai.loi} thuLai={tai.taiLai} />
  if (!tai.duLieu) return <DangTai />
  if (dangGui && hinhThuc === 'TRUC_TUYEN') return <DangThanhToan />

  const doiBacSi = (b: BacSi) => { datBacSi(b); datGio('') }
  const yeuCau: YeuCauDatLich = {
    loai: 'TAI_NHA', bacSiId: bacSi?.id ?? 0, dichVuId: dichVu?.id ?? 0, hoSoId: hoSo?.id ?? 0, thoiGianBatDau: gioKham,
    trieuChung: trieuChung.trim(), khuVucId, diaChi: diaChi.trim(), hinhThucThanhToan: hinhThuc,
  }

  return (
    <KhungBuoc loai="TAI_NHA" ten="Đặt khám tại nhà" tieuDe={TIEU_DE[buoc]} buoc={buoc} tong={TIEU_DE.length} di={di}
      du={du[buoc] ?? (coGia && !!hinhThuc)} nutCuoi={hinhThuc === 'TRUC_TUYEN' ? 'Thanh toán và đặt lịch' : 'Đặt lịch'}
      gui={() => gui(yeuCau)} dangGui={dangGui}>
      {buoc === 0 && dsDichVu.filter((d) => !bsSan || d.chuyenKhoaId === bsSan.chuyenKhoaId).map((d) => (
        <button key={d.id} type="button" className={`the ${dichVu?.id === d.id ? 'chon' : ''}`} aria-pressed={dichVu?.id === d.id}
          onClick={() => {
            if (d.chuyenKhoaId !== dichVu?.chuyenKhoaId) { datBacSi(undefined); datGio('') }
            datDichVu(d)
          }}>
          <b>{d.ten}</b>
          <small>{giaDichVu(d.tenChuyenKhoa, d.gia)}</small>
        </button>
      ))}
      {buoc === 1 && <ChonHoSo chon={hoSo?.id} dat={datHoSo} />}
      {buoc === 2 && (
        <>
          <label>Quận
            <select value={khuVucId || ''} onChange={(e) => datKhuVuc(Number(e.target.value))}>
              <option value="" disabled>Chọn quận</option>
              {dsKhuVuc.map((k) => <option key={k.id} value={k.id}>{k.tenQuan} (phí đi lại {tien(k.phiDiLai)})</option>)}
            </select>
          </label>
          <label>Địa chỉ<input value={diaChi} maxLength={255} autoComplete="street-address" onChange={(e) => datDiaChi(e.target.value)} placeholder="Số nhà, ngõ, đường" /></label>
          <p><small>Không thấy quận của bạn? <Link to="/dat-tu-van" className="lienKet">Đặt tư vấn trực tuyến</Link></small></p>
        </>
      )}
      {buoc === 3 && <ChonBacSi ds={dsBacSi} chon={bacSi?.id} dat={doiBacSi} />}
      {buoc === 4 && bacSi && (
        <>
          {loiGio && <Loi thongBao={`${loiGio}. Hãy chọn giờ khác.`} />}
          <ChonNgay key={bacSi.id} bacSiId={bacSi.id} loai="TAI_NHA" chon={ngayKham} dat={(n) => { datNgay(n); datGio(''); datLoiGio(undefined) }} />
          {ngayKham && (
            <ChonGio key={bacSi.id + ngayKham} bacSi={bacSi} ngayKham={ngayKham} loai="TAI_NHA" chon={gioKham}
              dat={(g) => { datGio(g); datLoiGio(undefined) }} khac={dsBacSi} doiBacSi={doiBacSi} />
          )}
        </>
      )}
      {buoc === 5 && (
        <label>Mô tả triệu chứng
          <textarea rows={4} maxLength={1000} value={trieuChung} onChange={(e) => datTrieuChung(e.target.value)} placeholder="Ví dụ: ho, sốt nhẹ 2 ngày" />
        </label>
      )}
      {buoc === 6 && bacSi && hoSo && (
        <>
          <XacNhan yeuCau={{ ...yeuCau, hinhThucThanhToan: undefined }} bacSi={bacSi} hoSo={hoSo} coGia={datCoGia} loiKhung={loiKhung}
            them={[['Dịch vụ', dichVu!.ten], ['Địa chỉ', `${diaChi.trim()}, ${khuVuc!.tenQuan}`]]} />
          <fieldset className="luoi">
            <legend>Hình thức thanh toán</legend>
            {CACH_TRA.map(([ma, ten]) => (
              <label key={ma} className="chip">
                <input type="radio" name="hinhThuc" checked={hinhThuc === ma} onChange={() => datHinhThuc(ma)} /> {ten}
              </label>
            ))}
          </fieldset>
          {loi && <Loi thongBao={loi} />}
        </>
      )}
    </KhungBuoc>
  )
}
