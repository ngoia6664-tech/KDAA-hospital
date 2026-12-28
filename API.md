# API KDAA Hospital: hợp đồng giữa backend và frontend

Chỗ ghi **[bổ sung]** là chi tiết backend chốt thêm vì đề bài chưa nói.

## 1. Quy ước chung

- Tiền tố `/api`. Trừ mục ghi "không cần token", mọi lời gọi có `Authorization: Bearer <token>`.
- JSON dùng **camelCase** (`hoTen`, `thoiGianBatDau`). Ngoại lệ: form `POST /auth/dang-ky` dùng tên cột snake_case.
- Thời điểm: chuỗi ISO UTC, ví dụ `"2026-12-28T02:00:00.000Z"` (= 09:00 giờ Việt Nam). Frontend luôn hiện theo `Asia/Ho_Chi_Minh`.
- Ngày: `"YYYY-MM-DD"`. Giờ trong lịch rảnh: `"HH:MM"`, giờ Việt Nam. Tiền: số nguyên, đơn vị đồng.
- Trường không có giá trị là `null`, không bị bỏ đi. Danh sách trả thẳng mảng, không phân trang.
- Tạo mới trả 201 kèm đối tượng; sửa trả 200 kèm đối tượng; xóa trả 204, không có body.

Lỗi luôn có dạng:
```json
{ "maLoi": "KHUNG_GIO_TRUNG", "thongBao": "Khung giờ vừa có người đặt" }
```
Hiện thẳng `thongBao` cho người dùng; chỉ rẽ nhánh theo `maLoi`. Lỗi Zod có thêm `"chiTiet": { "soDienThoai": "Số điện thoại không hợp lệ" }` **[bổ sung]**.

| Status | maLoi | Khi nào |
|---|---|---|
| 400 | `DU_LIEU_KHONG_HOP_LE` | Sai kiểu, thiếu trường |
| 401 | `CHUA_DANG_NHAP` | Thiếu token, token sai hoặc hết hạn: xóa token, về trang đăng nhập |
| 401 | `SAI_DANG_NHAP` | Sai số điện thoại hoặc mật khẩu |
| 403 | `TAI_KHOAN_BI_KHOA` | Tài khoản bị khóa, kể cả khi đang dùng |
| 403 | `CHUA_DUYET` | Bác sĩ chưa DA_DUYET gọi API khác `/auth/*`, `/thong-bao*`, `/chuyen-khoa` |
| 403 | `KHONG_CO_QUYEN` | Sai vai trò, hoặc dữ liệu của người khác |
| 403 | `CHAT_CHUA_MO` | Lịch không ở trạng thái được xem/gửi chat (QT-08) |
| 404 | `KHONG_TIM_THAY` | Không có bản ghi |
| 409 | `KHUNG_GIO_TRUNG` | QT-03: khung giờ vừa có người đặt |
| 409 | `TRANG_THAI_DA_DOI` | Lịch không còn ở trạng thái cho phép thao tác: tải lại lịch |
| 409 | `DA_DANH_GIA` | Đánh giá lần hai |
| 409 | `DA_TON_TAI` | Trùng số điện thoại, email, số chứng chỉ, tên danh mục |
| 409 | `DANG_DUOC_SU_DUNG` | Xóa hồ sơ, lịch rảnh, danh mục đang có lịch/dữ liệu dùng tới |
| 422 | `KHUNG_GIO_KHONG_HOP_LE` | Sai QT-01 hoặc QT-02 |
| 422 | `KHU_VUC_KHONG_PHUC_VU` | QT-04 |
| 422 | `THANH_TOAN_KHONG_HOP_LE` | QT-05 |
| 422 | `KHONG_DUOC_KE_DON` | QT-09 |
| 422 | `CHUA_THU_TIEN` | Hoàn thành lịch TIEN_MAT mà `daThuTienMat` không phải `true` |
| 422 | `CHUA_DEN_GIO` | Ghi kết quả TU_VAN trước giờ hẹn; bấm Đang đến, Đang khám trước ngày hẹn (theo ngày Việt Nam, không xét giờ) |

## 2. Tài khoản

**`POST /auth/dang-ky`** (không cần token), `multipart/form-data`:
- Chung: `vai_tro` (`BENH_NHAN` | `BAC_SI`), `ho_ten`, `so_dien_thoai` (10 số, bắt đầu 0), `email`, `mat_khau` (từ 6 ký tự).
- Bệnh nhân thêm: `ngay_sinh`, `gioi_tinh` (`NAM` | `NU`) để tạo hồ sơ BAN_THAN **[bổ sung]**.
- Bác sĩ thêm: `chuyen_khoa_id`, `so_nam_kinh_nghiem`, `so_chung_chi`, `gioi_thieu` (tùy chọn), `anh_chung_chi` (JPG/PNG, tối đa 5 MB).
- Trả 201 cùng dạng với đăng nhập, vào thẳng ứng dụng.

**`POST /auth/dang-nhap`** (không cần token) `{ "soDienThoai": "0900000011", "matKhau": "123456" }`
```json
{
  "token": "eyJ...",
  "nguoiDung": {
    "id": 11, "hoTen": "Trần Thị Mai", "soDienThoai": "0900000011",
    "email": "mai@example.com", "vaiTro": "BENH_NHAN", "bacSi": null
  }
}
```
Với bác sĩ, `bacSi` là:
```json
{
  "chuyenKhoaId": 1, "tenChuyenKhoa": "Nội khoa", "soNamKinhNghiem": 10,
  "soChungChi": "HN-0001", "gioiThieu": "...", "zalo": "0900000002",
  "linkMeet": "https://meet.google.com/abc-defg-hij",
  "diemDanhGia": 4.5, "trangThaiDuyet": "DA_DUYET", "lyDoTuChoi": null
}
```
- **`GET /auth/toi`** → đối tượng `nguoiDung` như trên.
- **`PUT /auth/doi-mat-khau`** `{ "matKhauCu", "matKhauMoi" }` → 204. Sai mật khẩu cũ: 400 `DU_LIEU_KHONG_HOP_LE`.

**`/ho-so`** (bệnh nhân): `GET /ho-so`, `POST /ho-so`, `PUT /ho-so/:id`, `DELETE /ho-so/:id`
```json
{
  "id": 1, "hoTen": "Trần Thị Mai", "ngaySinh": "1990-05-12", "gioiTinh": "NU",
  "quanHe": "BAN_THAN", "tienSuBenh": null, "diUng": "Penicillin"
}
```
`quanHe`: `BAN_THAN`, `CHA`, `ME`, `CON`, `VO_CHONG`, `KHAC`. Body gửi lên là đối tượng trên bỏ `id`. Mỗi tài khoản có đúng một hồ sơ BAN_THAN: không tạo thêm, không đổi quan hệ của nó **[bổ sung]**. Không xóa được hồ sơ BAN_THAN **[bổ sung]** hoặc hồ sơ đã có lịch: 409 `DANG_DUOC_SU_DUNG`.

## 3. Danh mục và bác sĩ

- **`GET /chuyen-khoa`** **không cần token [bổ sung]**, vì form đăng ký bác sĩ phải chọn chuyên khoa → `[{ "id": 1, "ten": "Nội khoa", "moTa": "..." }]`
- **`GET /dich-vu?loai=TAI_NHA`** (chỉ dịch vụ đang áp dụng) → `[{ "id": 2, "chuyenKhoaId": 1, "tenChuyenKhoa": "Nội khoa", "ten": "Khám nội tại nhà", "loai": "TAI_NHA", "gia": 350000, "thoiLuongPhut": 60, "dangApDung": true }]`
- **`GET /khu-vuc`** (chỉ quận đang hoạt động) → `[{ "id": 1, "tenQuan": "Đống Đa", "phiDiLai": 30000, "dangHoatDong": true }]`
- **`GET /bac-si?chuyenKhoaId=1`** (chỉ DA_DUYET, không bị khóa):
```json
[{ "id": 2, "hoTen": "BS. Nguyễn Văn An", "chuyenKhoaId": 1, "tenChuyenKhoa": "Nội khoa", "soNamKinhNghiem": 10, "diemDanhGia": 4.5, "soDanhGia": 2 }]
```
  Quản trị thêm `&choLichId=15` để chỉ lấy bác sĩ cùng chuyên khoa còn trống đúng giờ của lịch 15 (hộp "Đổi bác sĩ") **[bổ sung]**.
- **`GET /bac-si/:id`** → như trên, thêm `"gioiThieu"` và `"danhGia": [{ "soSao": 5, "nhanXet": "Tận tình", "ngay": "..." }]`. Không có SĐT, Zalo, email, link Meet (QT-08).
- **`GET /bac-si/:id/khung-trong?ngay=2026-12-28&loai=TU_VAN`** → `[{ "batDau": "2026-12-28T02:00:00.000Z", "ketThuc": "2026-12-28T02:30:00.000Z" }]`. Đã trừ lịch đã đặt và giờ sai QT-01. Không còn khung: `[]`. Khi đặt, gửi nguyên chuỗi `batDau`.

## 4. Lịch hẹn

### Đối tượng `LichHen` (dùng trong danh sách)
```json
{
  "id": 15, "loai": "TAI_NHA", "trangThai": "DA_XAC_NHAN",
  "thoiGianBatDau": "2026-12-28T02:00:00.000Z", "thoiGianKetThuc": "2026-12-28T03:00:00.000Z",
  "bacSi": { "id": 2, "hoTen": "BS. Nguyễn Văn An", "tenChuyenKhoa": "Nội khoa" },
  "dichVu": { "id": 2, "ten": "Khám nội tại nhà", "chuyenKhoaId": 1 },
  "nguoiKham": { "hoTen": "Trần Văn Bình", "tuoi": 68, "gioiTinh": "NAM" },
  "tongTien": 380000, "hinhThucThanhToan": "TIEN_MAT",
  "lyDo": null, "ngayTao": "2026-12-27T08:00:00.000Z",
  "quaHanXacNhan": false, "soTinChuaDoc": 0
}
```
`quaHanXacNhan` **[bổ sung]**: `true` khi CHO_XAC_NHAN quá 2 giờ, tính theo giờ máy chủ; trang quản trị tô đỏ theo cờ này.

### Chi tiết: **`GET /lich-hen/:id`** (người đặt, bác sĩ của lịch, quản trị) = `LichHen` cộng thêm:
```json
{
  "trieuChung": "Ho, sốt nhẹ 2 ngày", "tienSuBenh": "Cao huyết áp", "diUng": null,
  "khuVuc": { "id": 1, "tenQuan": "Đống Đa" }, "diaChi": "Số 1 ngõ 2, Thái Hà",
  "giaDichVu": 350000, "phiDiLai": 30000,
  "daThanhToan": false,
  "hoanTien": null,
  "lienHeBacSi": { "soDienThoai": "0900000002", "zalo": "0900000002", "email": "an@example.com", "linkMeet": null },
  "ketQua": null,
  "danhGia": null
}
```
- `lienHeBacSi` là `null` khi lịch không ở DA_XAC_NHAN, DANG_DEN, DANG_KHAM (QT-08). Các trường con có thể `null`: ẩn nút tương ứng.
- `khuVuc`, `diaChi` là `null` với TU_VAN.
- `hoanTien` khi có: `{ "soTien": 190000, "tiLe": 0.5, "thoiDiem": "..." }`
- `ketQua` khi có: `{ "chanDoan": "...", "chiSo": { "huyetAp": "120/80", "mach": 78, "nhietDo": 36.8 }, "loiDan": "...", "ngayGhi": "...", "donThuoc": [{ "tenThuoc": "Paracetamol 500mg", "lieuDung": "1 viên x 3 lần/ngày", "soLuong": 10 }] }`
- `danhGia` khi có: `{ "soSao": 5, "nhanXet": "Tận tình", "ngay": "..." }`

### Đặt lịch (bệnh nhân)
**`POST /lich-hen/xem-truoc`** và **`POST /lich-hen`** dùng cùng body:
```json
{
  "loai": "TAI_NHA", "bacSiId": 2, "dichVuId": 2, "hoSoId": 1,
  "thoiGianBatDau": "2026-12-28T02:00:00.000Z", "trieuChung": "Ho, sốt nhẹ",
  "khuVucId": 1, "diaChi": "Số 1 ngõ 2, Thái Hà", "hinhThucThanhToan": "TIEN_MAT"
}
```
- TU_VAN: bỏ `khuVucId`, `diaChi`; `hinhThucThanhToan` phải là `TRUC_TUYEN`. `trieuChung` tối đa 1000 ký tự.
- `xem-truoc` không bắt buộc `hinhThucThanhToan` → `{ "giaDichVu": 350000, "phiDiLai": 30000, "tongTien": 380000 }`
- `POST /lich-hen` → 201, chi tiết lịch, `trangThai: "CHO_XAC_NHAN"`. TRUC_TUYEN thì đã thanh toán giả lập xong trong cùng lời gọi.
- Lỗi: `KHUNG_GIO_TRUNG`, `KHUNG_GIO_KHONG_HOP_LE`, `KHU_VUC_KHONG_PHUC_VU`, `THANH_TOAN_KHONG_HOP_LE`.

### Danh sách
**`GET /lich-hen?trangThai=`** → `LichHen[]`, giờ hẹn mới nhất trước. Bệnh nhân: lịch mình đặt; bác sĩ: lịch của mình; quản trị: tất cả, lọc thêm `bacSiId`, `tuNgay`, `denNgay` (theo ngày hẹn). `trangThai` nhận một giá trị; bỏ trống là tất cả.

### Thao tác (đều trả chi tiết lịch sau khi đổi)
| Lời gọi | Ai | Body | Từ → đến |
|---|---|---|---|
| `POST /lich-hen/:id/xac-nhan` | Bác sĩ | `{ "linkMeet": "https://..." }`, tùy chọn; bỏ trống thì TU_VAN dùng link mặc định của bác sĩ | CHO_XAC_NHAN → DA_XAC_NHAN |
| `POST /lich-hen/:id/tu-choi` | Bác sĩ | `{ "lyDo" }` bắt buộc | CHO_XAC_NHAN → TU_CHOI |
| `POST /lich-hen/:id/dang-den` | Bác sĩ, TAI_NHA | không | DA_XAC_NHAN → DANG_DEN |
| `POST /lich-hen/:id/dang-kham` | Bác sĩ, TAI_NHA | không | DANG_DEN → DANG_KHAM |
| `POST /lich-hen/:id/ket-qua` | Bác sĩ | xem dưới | TAI_NHA: DANG_KHAM → HOAN_THANH; TU_VAN: DA_XAC_NHAN và đã đến giờ → HOAN_THANH |
| `POST /lich-hen/:id/huy` | Bệnh nhân | `{ "lyDo" }` bắt buộc | CHO_XAC_NHAN, DA_XAC_NHAN, TU_CHOI → DA_HUY |
| `POST /lich-hen/:id/danh-gia` | Bệnh nhân | `{ "soSao": 5, "nhanXet": "..." }` | chỉ HOAN_THANH |

Body kết quả: `{ "chanDoan": "...", "chiSo": { "huyetAp": "120/80", "mach": 78, "nhietDo": 36.8 }, "loiDan": "...", "donThuoc": [{ "tenThuoc", "lieuDung", "soLuong" }], "daThuTienMat": true }`. Chỉ `chanDoan` bắt buộc; từng chỉ số có thể `null`. TU_VAN: không gửi dòng thuốc nào. TIEN_MAT: phải có `daThuTienMat: true`.

**`GET /lich-hen/:id/xem-truoc-huy`** → `{ "tiLe": 0.5, "soTienHoan": 190000, "daThanhToan": true }`. `tiLe` là 1, 0.5 hoặc 0; chưa thanh toán thì `0`, `0`, `false`. Lịch đang TU_CHOI mà bệnh nhân tự hủy: luôn hoàn 50%, không xét giờ (chủ dự án chốt). Frontend **không tự tính** tỉ lệ. Đang DANG_DEN/DANG_KHAM: 409 `TRANG_THAI_DA_DOI`.

**`GET /lich-hen/:id/tin-nhan?truoc=120`** → 50 tin cũ hơn tin id 120 (bỏ `truoc`: 50 tin mới nhất), **cũ trước, mới sau**:
```json
[{ "id": 121, "lichHenId": 15, "nguoiGuiId": 11, "noiDung": "Chào bác sĩ", "thoiGianGui": "...", "daDoc": false }]
```
Xem được ở DA_XAC_NHAN, DANG_DEN, DANG_KHAM, HOAN_THANH; còn lại 403 `CHAT_CHUA_MO`. Chỉ bệnh nhân và bác sĩ của lịch, quản trị không xem chat.

## 5. Bác sĩ

- **`/lich-ranh`**: `GET` (của mình, từ hôm nay), `POST`, `PUT /:id`, `DELETE /:id`. Đối tượng `{ "id": 1, "ngay": "2026-12-28", "gioBatDau": "08:00", "gioKetThuc": "12:00" }`. Khung đã có lịch hẹn: 409 `DANG_DUOC_SU_DUNG`. Chồng khung rảnh khác của mình: 409 `DA_TON_TAI` **[bổ sung]**.
- **`PUT /bac-si/toi`** `{ "gioiThieu", "zalo", "linkMeet" }` → đối tượng `nguoiDung` như `GET /auth/toi`.

## 6. Quản trị (`QUAN_TRI`)

- **`GET /quan-tri/tai-khoan?vaiTro=&trangThai=`** → `[{ "id", "hoTen", "soDienThoai", "email", "vaiTro", "trangThai", "ngayTao", "bacSi": null }]`. `bacSi` với bác sĩ: như mục 2, thêm `"coAnhChungChi": true`. `trangThai` là trạng thái tài khoản; lọc CHO_DUYET làm ở frontend.
- **`GET /quan-tri/bac-si/:id/anh-chung-chi`** → tệp ảnh, cần token **[bổ sung]**. Không đặt thẳng vào `<img src>`: tải bằng `fetch` có token, rồi `URL.createObjectURL`.
- **`POST /quan-tri/bac-si/:id/duyet`** · **`/tu-choi`** `{ "lyDo" }` · **`POST /quan-tri/tai-khoan/:id/khoa`** · **`/mo-khoa`** → đối tượng tài khoản. Tự khóa mình: 403 `KHONG_CO_QUYEN`.
- **`/quan-tri/chuyen-khoa`** `{ ten, moTa }`, **`/quan-tri/dich-vu`** `{ chuyenKhoaId, ten, loai, gia, dangApDung }`, **`/quan-tri/khu-vuc`** `{ tenQuan, phiDiLai, dangHoatDong }`: `GET` (cả mục đã ngừng), `POST`, `PUT /:id`, `DELETE /:id`. `thoiLuongPhut` máy chủ tự đặt theo loại (30/60). Đang được dùng thì xóa báo 409: gợi ý "Ngừng áp dụng".
- **`POST /quan-tri/lich-hen/:id/doi-bac-si`** `{ "bacSiId" }` (TU_CHOI → CHO_XAC_NHAN) · **`POST /quan-tri/lich-hen/:id/huy`** `{ "lyDo" }` (CHO_XAC_NHAN, DA_XAC_NHAN, TU_CHOI → DA_HUY, hoàn 100% nếu đã thanh toán) → chi tiết lịch.
- **`GET /quan-tri/thong-ke?nam=2026`** (luôn đủ 7 trạng thái và 12 tháng):
```json
{
  "nam": 2026,
  "soLichTheoTrangThai": { "CHO_XAC_NHAN": 2, "DA_XAC_NHAN": 1, "TU_CHOI": 1, "DANG_DEN": 0, "DANG_KHAM": 0, "HOAN_THANH": 5, "DA_HUY": 1 },
  "doanhThuTheoThang": [{ "thang": 1, "doanhThu": 0 }, { "thang": 2, "doanhThu": 0 }],
  "topBacSi": [{ "id": 2, "hoTen": "BS. Nguyễn Văn An", "tenChuyenKhoa": "Nội khoa", "diemDanhGia": 4.5 }]
}
```

## 7. Thông báo

- **`GET /thong-bao`** (50 mới nhất) → `[{ "id": 9, "noiDung": "Bác sĩ đã xác nhận lịch #15", "lienKet": "/lich-hen/15", "daDoc": false, "thoiGian": "..." }]`
- **`POST /thong-bao/:id/da-doc`**, **`POST /thong-bao/da-doc-tat-ca`** → 204

`lienKet` là đường dẫn trong frontend, máy chủ chỉ dùng bốn dạng. Frontend **phải có đúng** các route này **[bổ sung]**: `/lich-hen/:id` (dùng chung mọi vai trò), `/lich-hen/:id/chat`, `/quan-tri/tai-khoan`, `/`.

## 8. Socket.IO

`io(URL, { auth: { token } })`. Token sai: sự kiện `connect_error`, `message` là `CHUA_DANG_NHAP`. Mỗi lần kết nối lại phải gửi lại `vao-phong`.

| Hướng | Sự kiện | Dữ liệu | Ack |
|---|---|---|---|
| gửi | `vao-phong` | `{ "maLich": 15 }` | `{ "ok": true }` |
| gửi | `gui-tin` | `{ "maLich": 15, "noiDung": "..." }` (1 đến 1000 ký tự) | `{ "ok": true, "tinNhan": {...} }` |
| gửi | `roi-phong` **[bổ sung]** | `{ "maLich": 15 }`, gọi khi rời trang chat, nếu không sẽ không nhận được thông báo "Tin nhắn mới" | `{ "ok": true }` |
| gửi | `da-xem` | `{ "maLich": 15 }` | `{ "ok": true }` |
| nhận | `tin-moi` | đối tượng tin nhắn như mục 4 | |
| nhận | `thong-bao` | đối tượng thông báo như mục 7 | |

Ack lỗi: `{ "ok": false, "maLoi": "CHAT_CHUA_MO", "thongBao": "..." }`. `tin-moi` gửi tới **cả người gửi**: lọc trùng theo `id`. Lịch HOAN_THANH: không `vao-phong` được, chỉ đọc lịch sử qua REST.

## 9. Tài khoản mẫu (mật khẩu chung `123456`)

| SĐT | Vai trò |
|---|---|
| 0900000001 | Quản trị viên |
| 0900000002 đến 0900000005 | Bác sĩ đã duyệt: Nội khoa, Nhi khoa, Da liễu, Tai Mũi Họng |
| 0900000006 | Bác sĩ CHO_DUYET |
| 0900000011, 0900000012 | Bệnh nhân |
