// Đặt tư vấn trực tuyến: bác sĩ → ngày → giờ → người khám → triệu chứng → xác nhận và thanh toán.
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, type LoiApi } from '../shared/api/index.ts'
import type { BacSi, HoSo, YeuCauDatLich } from '../shared/kieu.ts'
import { DangTai, Loi, useTai } from '../shared/thanhPhan.tsx'
import { ChonBacSi, ChonGio, ChonHoSo, ChonNgay, DangThanhToan, KhungBuoc, laLoiKhung, useBuoc, useDatLich, XacNhan } from './buocDatLich.tsx'

const TIEU_DE = ['Chọn bác sĩ', 'Chọn ngày', 'Chọn giờ', 'Khám cho ai', 'Triệu chứng', 'Kiểm tra và thanh toán']

export function DatLichTuVanPage() {
  const [loc] = useSearchParams()
  const tai = useTai(() => Promise.all([api.layBacSi(), api.layDichVu('TU_VAN')]))
  const [bsChon, datBacSi] = useState<BacSi>()
  const [ngayKham, datNgay] = useState('')
  const [gioKham, datGio] = useState('')
  const [hoSo, datHoSo] = useState<HoSo>()
  const [trieuChung, datTrieuChung] = useState('')
  const [coGia, datCoGia] = useState(false)
  const [loiGio, datLoiGio] = useState<string>()

  const [dsBacSi, dsDichVu] = tai.duLieu ?? [[], []]
  const bacSi = bsChon ?? dsBacSi.find((b) => b.id === Number(loc.get('bacSi')))
  const dichVu = dsDichVu.find((d) => d.chuyenKhoaId === bacSi?.chuyenKhoaId)
  const du = [!!dichVu, !!ngayKham, !!gioKham, !!hoSo, !!trieuChung.trim()]
  const [buoc, di] = useBuoc(du)

  function loiKhung(e: LoiApi) {
    if (!laLoiKhung(e)) return false
    datGio('')
    datLoiGio(e.thongBao)
    di(2)
    return true
  }
  const { dangGui, loi, gui } = useDatLich(loiKhung)

  if (tai.loi) return <Loi thongBao={tai.loi} thuLai={tai.taiLai} />
  if (!tai.duLieu) return <DangTai />
  if (dangGui) return <DangThanhToan />

  const doiBacSi = (b: BacSi) => { datBacSi(b); datGio('') }
  const yeuCau: YeuCauDatLich = {
    loai: 'TU_VAN', bacSiId: bacSi?.id ?? 0, dichVuId: dichVu?.id ?? 0, hoSoId: hoSo?.id ?? 0,
    thoiGianBatDau: gioKham, trieuChung: trieuChung.trim(), hinhThucThanhToan: 'TRUC_TUYEN',
  }

  return (
    <KhungBuoc loai="TU_VAN" ten="Đặt tư vấn trực tuyến" tieuDe={TIEU_DE[buoc]} buoc={buoc} tong={TIEU_DE.length} di={di}
      du={du[buoc] ?? coGia} nutCuoi="Thanh toán và đặt lịch" gui={() => gui(yeuCau)} dangGui={dangGui}>
      {buoc === 0 && (
        <>
          <ChonBacSi ds={dsBacSi} chon={bacSi?.id} dat={doiBacSi} />
          {bacSi && !dichVu && <Loi thongBao="Chuyên khoa này chưa mở tư vấn trực tuyến, hãy chọn bác sĩ khác." />}
        </>
      )}
      {buoc === 1 && bacSi && <ChonNgay key={bacSi.id} bacSiId={bacSi.id} loai="TU_VAN" chon={ngayKham} dat={(n) => { datNgay(n); datGio(''); datLoiGio(undefined) }} />}
      {buoc === 2 && bacSi && (
        <>
          {loiGio && <Loi thongBao={`${loiGio}. Hãy chọn giờ khác.`} />}
          <ChonGio key={bacSi.id + ngayKham} bacSi={bacSi} ngayKham={ngayKham} loai="TU_VAN" chon={gioKham}
            dat={(g) => { datGio(g); datLoiGio(undefined) }}
            khac={dsBacSi.filter((b) => b.chuyenKhoaId === bacSi.chuyenKhoaId)} doiBacSi={doiBacSi} />
        </>
      )}
      {buoc === 3 && <ChonHoSo chon={hoSo?.id} dat={datHoSo} />}
      {buoc === 4 && (
        <label>Mô tả triệu chứng
          <textarea rows={4} maxLength={1000} value={trieuChung} onChange={(e) => datTrieuChung(e.target.value)} placeholder="Ví dụ: ho, sốt nhẹ 2 ngày" />
        </label>
      )}
      {buoc === 5 && bacSi && hoSo && (
        <>
          <XacNhan yeuCau={yeuCau} bacSi={bacSi} hoSo={hoSo} coGia={datCoGia} loiKhung={loiKhung} />
          {loi && <Loi thongBao={loi} />}
        </>
      )}
    </KhungBuoc>
  )
}
