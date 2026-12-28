# KDAA Hospital

Ứng dụng web (PWA) tư vấn y tế và đặt lịch khám tại nhà. Đồ án Phân tích thiết kế hệ thống thông tin.
`API.md` mô tả đường dẫn, dữ liệu và mã lỗi.

## Chạy backend trên máy
Cần Node.js 20 trở lên và Docker Desktop đang mở.
```bash
docker compose up -d          # PostgreSQL 16, cổng 5433
cd backend
npm install
cp .env.example .env          # đổi JWT_SECRET
npm run db:reset              # tạo bảng và dữ liệu mẫu, XÓA dữ liệu cũ
npm run dev                   # http://localhost:4001
npm test                      # dùng CSDL riêng khamnha_test
```
Trước buổi báo cáo nên chạy lại `npm run db:reset`: các lịch mẫu 6, 8, 9 đặt theo giờ nạp (vừa đến giờ tư vấn, còn khoảng 3 giờ, còn khoảng 50 phút) và lịch 11 là khám tại nhà đúng hôm nạp. Nên nạp trong khoảng 07:00–17:00; ngoài giờ đó lịch 8 hoặc 9 dời sang chiều hôm sau.

## Xem CSDL bằng công cụ quản trị
Host `127.0.0.1`, port `5433`, user, mật khẩu và database đều là `khamnha`, tắt SSL. Dùng được với pgAdmin, DBeaver hoặc extension Database Client của VS Code.

## Biến môi trường
| Biến | Ở đâu | Ý nghĩa |
|---|---|---|
| `DATABASE_URL` | backend | Chuỗi kết nối PostgreSQL |
| `JWT_SECRET` | backend | Chuỗi bí mật ký token |
| `CLIENT_URL` | backend | Địa chỉ frontend, dùng cho CORS |
| `PORT` | backend | Mặc định 4001 |
| `VITE_API_URL` | frontend | Gốc backend, không kèm `/api`; trên máy để trống |

## Tài khoản mẫu (mật khẩu `123456`)
| Số điện thoại | Vai trò |
|---|---|
| 0900000001 | Quản trị viên |
| 0900000002, 03, 04, 05 | Bác sĩ Nội, Nhi, Da liễu, Tai Mũi Họng |
| 0900000006 | Bác sĩ chờ duyệt |
| 0900000011, 0900000012 | Bệnh nhân |

## Đưa lên mạng
1. **Neon:** tạo CSDL PostgreSQL 16. Trong `backend`, đặt `DATABASE_URL` của Neon rồi chạy `npm run db:init` một lần (báo lỗi nếu bảng đã có, không xóa gì).
2. **Render:** Web Service kiểu Docker, thư mục gốc `backend`; đặt `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`.
3. **Vercel:** thư mục gốc `frontend`; đặt `VITE_API_URL` là địa chỉ Render.

Ổ đĩa gói miễn phí của Render bị xóa mỗi lần triển khai lại, nên ảnh chứng chỉ đã tải lên sẽ mất.

Đây là bản demo. Trước khi có bệnh nhân thật cần làm lại phần bảo mật và tra quy định về dữ liệu sức khỏe.
