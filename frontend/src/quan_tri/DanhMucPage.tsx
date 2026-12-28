// Ba trang danh mục (chuyên khoa, dịch vụ, khu vực): bảng và form thêm, sửa, xóa.
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { api, type LoiApi } from '../shared/api/index.ts'
import { tien } from '../shared/dinhDang.ts'
import { NHAN_LOAI, type ChuyenKhoa, type DichVu, type DichVuMoi, type KhuVuc, type LoaiLich } from '../shared/kieu.ts'
import { BieuTuong, DangTai, HopXacNhan, Loi, Trong, useTai } from '../shared/thanhPhan.tsx'

interface CauHinh<T, M> {
  ten: string // "chuyên khoa", "dịch vụ"…
  tai: () => Promise<T[]>
  tao: (x: M) => Promise<unknown>
  sua: (id: number, x: M) => Promise<unknown>
  xoa: (id: number) => Promise<void>
  tenMuc: (x: T) => string
  cot: [string, (x: T) => ReactNode][]
  oNhap: (cu?: T) => ReactNode
  doc: (o: FormData) => M
  /** Cách thay cho xóa khi mục đang được dùng. */
  ngung?: (x: T) => M
}

const chu = (o: FormData, k: string) => String(o.get(k) ?? '').trim()

function Form<T extends { id: number }, M>({ c, cu, xong, huy }: { c: CauHinh<T, M>; cu?: T; xong: () => void; huy: () => void }) {
  const [loi, datLoi] = useState<string>()
  const [dangGui, datDangGui] = useState(false)
  const khoa = useRef(false)

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (khoa.current) return
    khoa.current = true
    datDangGui(true)
    datLoi(undefined)
    try {
      const x = c.doc(new FormData(e.currentTarget))
      await (cu ? c.sua(cu.id, x) : c.tao(x))
      xong()
    } catch (err) {
      const l = err as LoiApi
      datLoi([l.thongBao, ...Object.values(l.chiTiet ?? {})].join('. '))
      khoa.current = false
      datDangGui(false)
    }
  }

  return (
    <form className="hop datLich" onSubmit={gui}>
      <h2>{cu ? 'Sửa' : 'Thêm'} {c.ten}</h2>
      {c.oNhap(cu)}
      {loi && <Loi thongBao={loi} />}
      <div className="hang">
        <button type="button" onClick={huy}>Bỏ qua</button>
        <button className="chinh" disabled={dangGui}>{dangGui ? 'Đang lưu…' : 'Lưu'}</button>
      </div>
    </form>
  )
}

function DanhMuc<T extends { id: number }, M>({ c }: { c: CauHinh<T, M> }) {
  const { duLieu, loi, taiLai } = useTai(c.tai)
  const [sua, datSua] = useState<T | 'moi'>()
  const [xoa, datXoa] = useState<T>()
  const [dangDung, datDangDung] = useState(false)
  const Ten = c.ten[0].toUpperCase() + c.ten.slice(1)
  const moXoa = (x?: T) => { datDangDung(false); datXoa(x) }

  if (sua) return <><h1>{Ten}</h1><Form c={c} cu={sua === 'moi' ? undefined : sua} xong={() => { datSua(undefined); taiLai() }} huy={() => datSua(undefined)} /></>

  return (
    <>
      <h1>{Ten}</h1>
      <p><button type="button" className="chinh them" onClick={() => datSua('moi')}><BieuTuong ten="plus" co={20} />Thêm {c.ten}</button></p>
      {loi && <Loi thongBao={loi} thuLai={taiLai} />}
      {!duLieu && !loi && <DangTai />}
      {duLieu?.length === 0 && <Trong />}
      {!!duLieu?.length && (
        <table className="bang">
          <thead><tr>{c.cot.map(([t]) => <th key={t}>{t}</th>)}<th>Thao tác</th></tr></thead>
          <tbody>
            {duLieu.map((x) => (
              <tr key={x.id}>
                {c.cot.map(([t, o]) => <td key={t} data-ten={t}>{o(x)}</td>)}
                <td data-ten="Thao tác">
                  <div className="nutHang">
                    <button type="button" onClick={() => datSua(x)} aria-label={`Sửa ${c.tenMuc(x)}`}><BieuTuong ten="edit" co={18} />Sửa</button>
                    <button type="button" className="nguy" onClick={() => moXoa(x)} aria-label={`Xóa ${c.tenMuc(x)}`}><BieuTuong ten="trash" co={18} />Xóa</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {xoa && (
        <HopXacNhan key={String(dangDung)} ten={dangDung ? 'Đang được sử dụng' : `Xóa ${c.ten}?`} nut={dangDung ? 'Ngừng áp dụng' : 'Xóa'} nguy
          dong={() => moXoa()}
          lam={async () => {
            if (dangDung) await c.sua(xoa.id, c.ngung!(xoa))
            else {
              try {
                await c.xoa(xoa.id)
              } catch (err) {
                if ((err as LoiApi).maLoi !== 'DANG_DUOC_SU_DUNG' || !c.ngung) throw err
                datDangDung(true)
                throw err
              }
            }
            taiLai()
          }}>
          <p>{dangDung ? `${c.tenMuc(xoa)} đã có dữ liệu dùng tới nên không xóa được. Ngừng áp dụng để bệnh nhân không chọn được nữa.` : `Xóa ${c.tenMuc(xoa)}. Không khôi phục được.`}</p>
        </HopXacNhan>
      )}
    </>
  )
}

const chuyenKhoa: CauHinh<ChuyenKhoa, Omit<ChuyenKhoa, 'id'>> = {
  ten: 'chuyên khoa',
  tai: () => api.qtLayChuyenKhoa(), tao: (x) => api.qtTaoChuyenKhoa(x), sua: (id, x) => api.qtSuaChuyenKhoa(id, x), xoa: (id) => api.qtXoaChuyenKhoa(id),
  tenMuc: (x) => x.ten,
  cot: [['Tên', (x) => x.ten], ['Mô tả', (x) => x.moTa ?? '—']],
  oNhap: (cu) => (
    <>
      <label>Tên chuyên khoa<input name="ten" required maxLength={100} defaultValue={cu?.ten} autoFocus /></label>
      <label>Mô tả (không bắt buộc)<textarea name="moTa" rows={3} defaultValue={cu?.moTa ?? ''} /></label>
    </>
  ),
  doc: (o) => ({ ten: chu(o, 'ten'), moTa: chu(o, 'moTa') || null }),
}

function OChuyenKhoa({ chon }: { chon?: number }) {
  const { duLieu, loi, taiLai } = useTai(() => api.qtLayChuyenKhoa())
  if (loi) return <Loi thongBao={loi} thuLai={taiLai} />
  if (!duLieu) return <DangTai />
  return (
    <label>Chuyên khoa
      <select name="chuyenKhoaId" required defaultValue={chon ?? ''}>
        <option value="" disabled>Chọn chuyên khoa</option>
        {duLieu.map((c) => <option key={c.id} value={c.id}>{c.ten}</option>)}
      </select>
    </label>
  )
}

const boDichVu = ({ chuyenKhoaId, ten, loai, gia, dangApDung }: DichVu): DichVuMoi => ({ chuyenKhoaId, ten, loai, gia, dangApDung })
const dichVu: CauHinh<DichVu, DichVuMoi> = {
  ten: 'dịch vụ',
  tai: () => api.qtLayDichVu(), tao: (x) => api.qtTaoDichVu(x), sua: (id, x) => api.qtSuaDichVu(id, x), xoa: (id) => api.qtXoaDichVu(id),
  tenMuc: (x) => x.ten,
  cot: [
    ['Tên', (x) => x.ten], ['Chuyên khoa', (x) => x.tenChuyenKhoa], ['Loại', (x) => `${NHAN_LOAI[x.loai]}, ${x.thoiLuongPhut} phút`],
    ['Giá', (x) => tien(x.gia)], ['Trạng thái', (x) => (x.dangApDung ? 'Đang áp dụng' : 'Ngừng áp dụng')],
  ],
  oNhap: (cu) => (
    <>
      <label>Tên dịch vụ<input name="ten" required maxLength={100} defaultValue={cu?.ten} autoFocus /></label>
      <OChuyenKhoa chon={cu?.chuyenKhoaId} />
      <label>Loại
        <select name="loai" required defaultValue={cu?.loai ?? 'TU_VAN'}>
          {Object.entries(NHAN_LOAI).map(([ma, ten]) => <option key={ma} value={ma}>{ten}</option>)}
        </select>
      </label>
      <label>Giá (đồng)<input name="gia" type="number" inputMode="numeric" required min={1} step={1} defaultValue={cu?.gia} /></label>
      <label className="chip"><input name="dangApDung" type="checkbox" defaultChecked={cu?.dangApDung ?? true} /> Đang áp dụng</label>
      <p />
    </>
  ),
  doc: (o) => ({
    ten: chu(o, 'ten'), chuyenKhoaId: Number(o.get('chuyenKhoaId')), loai: chu(o, 'loai') as LoaiLich,
    gia: Number(o.get('gia')), dangApDung: o.has('dangApDung'),
  }),
  ngung: (x) => ({ ...boDichVu(x), dangApDung: false }),
}

const khuVuc: CauHinh<KhuVuc, Omit<KhuVuc, 'id'>> = {
  ten: 'khu vực',
  tai: () => api.qtLayKhuVuc(), tao: (x) => api.qtTaoKhuVuc(x), sua: (id, x) => api.qtSuaKhuVuc(id, x), xoa: (id) => api.qtXoaKhuVuc(id),
  tenMuc: (x) => x.tenQuan,
  cot: [['Quận', (x) => x.tenQuan], ['Phí đi lại', (x) => tien(x.phiDiLai)], ['Trạng thái', (x) => (x.dangHoatDong ? 'Đang phục vụ' : 'Ngừng phục vụ')]],
  oNhap: (cu) => (
    <>
      <label>Tên quận<input name="tenQuan" required maxLength={50} defaultValue={cu?.tenQuan} autoFocus /></label>
      <label>Phí đi lại (đồng)<input name="phiDiLai" type="number" inputMode="numeric" required min={0} step={1} defaultValue={cu?.phiDiLai} /></label>
      <label className="chip"><input name="dangHoatDong" type="checkbox" defaultChecked={cu?.dangHoatDong ?? true} /> Đang phục vụ</label>
      <p />
    </>
  ),
  doc: (o) => ({ tenQuan: chu(o, 'tenQuan'), phiDiLai: Number(o.get('phiDiLai')), dangHoatDong: o.has('dangHoatDong') }),
  ngung: (x) => ({ tenQuan: x.tenQuan, phiDiLai: x.phiDiLai, dangHoatDong: false }),
}

// key: đổi trang danh mục thì bỏ dữ liệu và form của trang trước.
export const ChuyenKhoaPage = () => <DanhMuc key="ck" c={chuyenKhoa} />
export const DichVuPage = () => <DanhMuc key="dv" c={dichVu} />
export const KhuVucPage = () => <DanhMuc key="kv" c={khuVuc} />
