// Nút của quản trị cho một lịch hẹn: đổi bác sĩ (khi bị từ chối), hủy và hoàn 100%. Dùng ở bảng lịch và trang chi tiết.
import { useState } from 'react'
import { api } from '../shared/api/index.ts'
import { ngayGio } from '../shared/dinhDang.ts'
import type { LichHen } from '../shared/kieu.ts'
import { DangTai, HopXacNhan, Loi, useTai } from '../shared/thanhPhan.tsx'

/** Chỉ bác sĩ cùng chuyên khoa còn trống đúng giờ của lịch. */
function ChonBacSi({ lich }: { lich: LichHen }) {
  const { duLieu, loi, taiLai } = useTai(() => api.layBacSi({ chuyenKhoaId: lich.dichVu.chuyenKhoaId, choLichId: lich.id }), [lich.id])
  if (loi) return <Loi thongBao={loi} thuLai={taiLai} />
  if (!duLieu) return <DangTai />
  if (!duLieu.length) return <p>Không có bác sĩ cùng chuyên khoa còn trống giờ này. Bạn có thể hủy và hoàn tiền.</p>
  return (
    <label>Bác sĩ thay thế
      <select name="bacSiId" required defaultValue="">
        <option value="" disabled>Chọn bác sĩ</option>
        {duLieu.map((b) => <option key={b.id} value={b.id}>{b.hoTen} (điểm {b.diemDanhGia})</option>)}
      </select>
    </label>
  )
}

export function ThaoTacQuanTri({ lich, taiLai }: { lich: LichHen; taiLai: () => void }) {
  const [mo, datMo] = useState<'doi' | 'huy'>()
  if (!['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'TU_CHOI'].includes(lich.trangThai)) return null
  const dong = () => datMo(undefined)
  // Thành công hay lỗi đều tải lại: lỗi thường là lịch đã đổi trạng thái.
  const lam = (goi: Promise<unknown>) => goi.finally(taiLai)

  return (
    <div className="nutHang">
      {lich.trangThai === 'TU_CHOI' && <button type="button" onClick={() => datMo('doi')} aria-label={`Đổi bác sĩ lịch #${lich.id}`}>Đổi bác sĩ</button>}
      <button type="button" className="nguy" onClick={() => datMo('huy')} aria-label={`Hủy và hoàn 100% lịch #${lich.id}`}>Hủy + hoàn 100%</button>
      {mo === 'doi' && (
        <HopXacNhan ten={`Đổi bác sĩ lịch #${lich.id}`} nut="Đổi bác sĩ" dong={dong}
          lam={async (o) => {
            const bacSiId = Number(o.get('bacSiId'))
            if (!bacSiId) throw { thongBao: 'Chưa chọn được bác sĩ' }
            await lam(api.doiBacSi(lich.id, bacSiId))
          }}>
          <p>{ngayGio(lich.thoiGianBatDau)}, đang là {lich.bacSi.hoTen}. Lịch trở về chờ xác nhận.</p>
          <ChonBacSi lich={lich} />
        </HopXacNhan>
      )}
      {mo === 'huy' && (
        <HopXacNhan ten={`Hủy lịch #${lich.id}`} nut="Hủy lịch" nguy dong={dong} lam={(o) => lam(api.qtHuyLich(lich.id, String(o.get('lyDo')).trim()))}>
          <p>{ngayGio(lich.thoiGianBatDau)}, người khám {lich.nguoiKham.hoTen}. Nếu đã thanh toán, bệnh nhân được hoàn 100%.</p>
          <label>Lý do hủy<textarea name="lyDo" rows={3} required /></label>
        </HopXacNhan>
      )}
    </div>
  )
}
