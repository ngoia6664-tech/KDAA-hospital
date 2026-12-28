// Bảng giá cho bệnh nhân: gói dịch vụ theo chuyên khoa (giá, thời lượng) và phí đi lại theo quận.
import { api } from '../shared/api/index.ts'
import { tien } from '../shared/dinhDang.ts'
import { NHAN_LOAI } from '../shared/kieu.ts'
import { DangTai, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'

export function BangGiaPage() {
  const { duLieu, loi, taiLai } = useTai(() => Promise.all([api.layDichVu(), api.layKhuVuc()]))
  if (loi) return <Loi thongBao={loi} thuLai={taiLai} />
  if (!duLieu) return <DangTai />
  const [dichVu, khuVuc] = duLieu
  const dangBan = dichVu.filter((d) => d.dangApDung)

  return (
    <div className="bangGia">
      <h1>Bảng giá dịch vụ</h1>
      {!dangBan.length && <Trong chu="Chưa có dịch vụ" icon="file" />}
      {[...new Set(dangBan.map((d) => d.tenChuyenKhoa))].map((ck) => (
        <section key={ck} className="hop">
          <h2>{ck}</h2>
          <dl>
            {dangBan.filter((d) => d.tenChuyenKhoa === ck).map((d) => (
              <div key={d.id}><dt>{d.ten}<small>{NHAN_LOAI[d.loai]} · {d.thoiLuongPhut} phút</small></dt><dd>{tien(d.gia)}</dd></div>
            ))}
          </dl>
        </section>
      ))}
      <section className="hop">
        <h2>Phí đi lại khi khám tại nhà</h2>
        {!khuVuc.length && <p>Hiện chưa nhận khám tại nhà.</p>}
        <dl>{khuVuc.map((k) => <div key={k.id}><dt>{k.tenQuan}</dt><dd>{tien(k.phiDiLai)}</dd></div>)}</dl>
      </section>
    </div>
  )
}
