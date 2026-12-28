# KDAA Hospital

Hệ thống tư vấn y tế và đặt lịch khám tại nhà trên nền tảng di động. Đây là ứng dụng web chạy tốt trên điện thoại, cài được như app (PWA), và là sản phẩm demo của đồ án môn **Phân tích thiết kế hệ thống thông tin**.

## Chức năng chính

| Vai trò | Chức năng |
|---|---|
| Bệnh nhân | Quản lý hồ sơ người thân, tìm bác sĩ, đặt tư vấn trực tuyến hoặc khám tại nhà, nhắn tin với bác sĩ, hủy lịch và nhận hoàn tiền, xem kết quả khám, đánh giá |
| Bác sĩ | Quản lý lịch rảnh, xác nhận hoặc từ chối lịch, cập nhật trạng thái khám, nhắn tin, ghi kết quả và kê đơn |
| Quản trị viên | Duyệt bác sĩ, khóa tài khoản, quản lý chuyên khoa, dịch vụ và khu vực, xử lý lịch bị từ chối, xem thống kê |

Một lịch hẹn đi qua các trạng thái:

```
CHO_XAC_NHAN → DA_XAC_NHAN → (DANG_DEN → DANG_KHAM, chỉ khám tại nhà) → HOAN_THANH
Nhánh phụ: TU_CHOI, DA_HUY
```

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Frontend | React 18, Vite, TypeScript, React Router, PWA |
| Backend | Node.js, Express 5, TypeScript, Zod, JWT |
| Thời gian thực | Socket.IO (tin nhắn và thông báo) |
| Cơ sở dữ liệu | PostgreSQL 16, truy vấn SQL trực tiếp, không dùng ORM |

## Cấu trúc thư mục

```
backend/
  sql/              lược đồ 15 bảng và dữ liệu mẫu
  src/routes, controllers, services, repositories
  src/policies/     quy tắc khung giờ, bảng giá, hoàn tiền
  src/subsystems/   hai hệ thống con: thanh toán và thông báo
  src/socket/       nhắn tin thời gian thực
  tests/            kiểm thử quy tắc nghiệp vụ và API
frontend/src/
  shared/           thành phần và trang dùng chung
  benh_nhan/, bac_si/, quan_tri/   các trang theo vai trò
API.md              mô tả API, dữ liệu và mã lỗi
```

## Chạy trên máy

Cần Node.js 20 trở lên và Docker.

**1. Cơ sở dữ liệu và backend**
```bash
docker compose up -d       # PostgreSQL ở cổng 5433
cd backend
npm install
cp .env.example .env       # đổi JWT_SECRET thành một chuỗi ngẫu nhiên
npm run db:init            # tạo bảng và nạp dữ liệu mẫu
npm run dev                # http://localhost:4001
```

**2. Frontend**, ở một cửa sổ dòng lệnh khác
```bash
cd frontend
npm install
npm run dev                # http://localhost:5201
```

Mở http://localhost:5201 và đăng nhập bằng một tài khoản mẫu.

Muốn tạo lại dữ liệu mẫu từ đầu, chạy `npm run db:reset` trong `backend`. Lệnh này **xóa toàn bộ dữ liệu hiện có** và chỉ chạy được với cơ sở dữ liệu trên máy. Thời gian của các lịch hẹn mẫu được tính theo lúc nạp dữ liệu.

## Tài khoản mẫu

Dữ liệu mẫu là hư cấu. Mật khẩu chung: `123456`.

| Số điện thoại | Vai trò |
|---|---|
| 0900000001 | Quản trị viên |
| 0900000002 | Bác sĩ Nội khoa |
| 0900000003 | Bác sĩ Nhi khoa |
| 0900000004 | Bác sĩ Da liễu |
| 0900000005 | Bác sĩ Tai Mũi Họng |
| 0900000006 | Bác sĩ chờ duyệt |
| 0900000011, 0900000012 | Bệnh nhân |

## Kiểm thử

```bash
cd backend
npm test
```

Kiểm thử dùng cơ sở dữ liệu riêng `khamnha_test`, cần PostgreSQL ở bước trên đang chạy.

## Biến môi trường

| Biến | Phần | Ý nghĩa |
|---|---|---|
| `DATABASE_URL` | backend | Chuỗi kết nối PostgreSQL |
| `JWT_SECRET` | backend | Chuỗi bí mật ký token đăng nhập |
| `CLIENT_URL` | backend | Địa chỉ frontend, dùng cho CORS |
| `PORT` | backend | Cổng backend, mặc định 4001 |
| `VITE_API_URL` | frontend | Địa chỉ backend, không kèm `/api`; để trống khi chạy trên máy |

## Triển khai

1. **Neon:** tạo cơ sở dữ liệu PostgreSQL 16, đặt `DATABASE_URL` rồi chạy `npm run db:init` một lần trong `backend`.
2. **Render:** tạo Web Service kiểu Docker với thư mục gốc `backend`, đặt `DATABASE_URL`, `JWT_SECRET` và `CLIENT_URL`.
3. **Vercel:** chọn thư mục gốc `frontend`, đặt `VITE_API_URL` là địa chỉ backend.

Cần đổi mật khẩu của các tài khoản mẫu trước khi mở cho người khác truy cập.

## Giới hạn

- Thanh toán chỉ là giả lập, không phát sinh giao dịch thật.
- Gọi video thực hiện qua Google Meet hoặc Zalo, ngoài ứng dụng.
- Ảnh chứng chỉ lưu trên ổ đĩa của backend, nên có thể mất khi triển khai lại trên dịch vụ không có ổ đĩa cố định.
- Ứng dụng phục vụ học tập, chưa đủ điều kiện bảo mật và pháp lý để lưu dữ liệu sức khỏe thật.
