# Bank Notice

Nhận thông báo biến động số dư từ điện thoại, lưu vào database, gửi sang Telegram và xem lại trên web.

```
Điện thoại ──▶ Web trên Vercel ──▶ Database
                     ├──▶ Telegram (tin nhắn, menu lọc)
                     └──▶ Trang web (xem, tìm kiếm, thống kê)
```

Cài đặt mất khoảng 15 phút: [Chuẩn bị](#1-chuẩn-bị) → [Đưa code lên](#2-đưa-code-lên-github) → [Database](#3-tạo-database) → [Deploy](#4-deploy-lên-vercel) → [Telegram](#6-nối-telegram) → [Điện thoại](#7-cài-điện-thoại).

## 1. Chuẩn bị

| Cần có | Dùng để |
|---|---|
| Tài khoản GitHub | Lưu code |
| Tài khoản Vercel | Chạy web |
| Database Postgres (Supabase hoặc Neon) | Lưu giao dịch |
| Bot Telegram | Nhắn `@BotFather`, gõ `/newbot`, lưu lại token |
| Khóa Gemini (không bắt buộc) | Đọc các mẫu thông báo lạ, lấy ở Google AI Studio |

## 2. Đưa code lên GitHub

> **Lưu ý:** kiểm tra `.gitignore` có dòng `.env.local` trước khi đẩy, để không lộ mật khẩu.

Tạo một repository trống, rồi chạy trong thư mục dự án:

```bash
git init
git add .
git commit -m "first commit"
git remote add origin https://github.com/<tên-bạn>/<tên-repo>.git
git branch -M main
git push -u origin main
```

## 3. Tạo database

Tạo project trên Supabase hoặc Neon, rồi copy **Connection string** (Supabase: chọn **Transaction pooler**). Bảng được tạo tự động ở lần chạy đầu.

Nếu mật khẩu có `#` hoặc `@`, đổi thành `%23` và `%40` trong chuỗi kết nối.

## 4. Deploy lên Vercel

1. Chọn **Add New → Project**, chọn repository vừa đẩy.
2. Ở **Framework Preset**, chọn **Other**.
3. Nhập các biến ở bước 5 vào **Environment Variables**.
4. Bấm **Deploy**.

## 5. Biến môi trường

Bắt buộc:

| Tên biến | Giá trị |
|---|---|
| `DATABASE_URL` | Chuỗi kết nối ở bước 3 (cũng nhận `POSTGRES_URL`) |
| `ADMIN_PASSWORD` | Mật khẩu đăng nhập web |
| `INGEST_KEY` | Chuỗi dài, ngẫu nhiên cho điện thoại. Nhiều máy có thể dùng nhiều khóa, cách nhau bằng dấu phẩy |
| `TELEGRAM_BOT_TOKEN` | Token từ BotFather |

Nên có:

| Tên biến | Giá trị |
|---|---|
| `AI_API_KEY` | Khóa Gemini (cũng nhận `GEMINI_API_KEY`) |
| `SESSION_SECRET` | Chuỗi ngẫu nhiên bảo vệ phiên đăng nhập. Đổi giá trị này hoặc `ADMIN_PASSWORD` sẽ đăng xuất mọi phiên |
| `CRON_SECRET` | Chuỗi ngẫu nhiên, cần cho việc dọn dẹp mỗi đêm |

Tùy chọn:

| Tên biến | Giá trị |
|---|---|
| `TELEGRAM_CHAT_ID` | Chat ID mặc định, dùng khi Cài đặt để trống. Nhiều ID cách nhau bằng dấu phẩy |
| `RETENTION_DAYS` | Tự xóa dữ liệu cũ hơn số ngày này. Bỏ trống là giữ mãi |
| `DB_LIMIT_MB` | Dung lượng database, để hiện thanh dung lượng |
| `DB_SSL` | `off` nếu database không dùng SSL |
| `AI_MODEL`, `AI_BASE_URL` | Đổi model hoặc nhà cung cấp AI |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Hiện giao dịch mới tức thì |

> **Lưu ý:** thêm hoặc sửa biến xong phải vào **Deployments → Redeploy** thì mới có tác dụng.

## 6. Nối Telegram

Mở `https://<tên-project>.vercel.app` và đăng nhập bằng `ADMIN_PASSWORD` (ô tên đăng nhập điền gì cũng được). Sau đó:

1. Vào **Cài đặt → Telegram**, bấm **Cài menu bot**.
2. Nhắn bất kỳ cho bot. Bot trả lời kèm Chat ID.
3. Dán vào ô **Chat ID** rồi bấm **Lưu**. ID nhóm bắt đầu bằng dấu `-`.
4. Bấm **Gửi tin thử**.

Từ đó bạn có thể lọc giao dịch ngay trong Telegram:

| Gõ | Kết quả |
|---|---|
| `vào hôm qua` | Tiền vào hôm qua |
| `ra tháng này trên 500k` | Tiền ra tháng này, từ 500.000 ₫ |
| `techcombank 30 ngày` | Một ngân hàng trong 30 ngày |
| `từ 1/12 đến 5/12 tiền nhà` | Khoảng ngày kèm từ khóa |
| `"nguyen van a"` | Tìm nguyên văn |

Lệnh có sẵn: `/menu`, `/homnay`, `/homqua`, `/tuan`, `/thang`, `/help`.

## 7. Cài điện thoại

### iPhone: tự động hóa trong Phím tắt

> **Yêu cầu:** iOS 27 trở lên. Các bản cũ hơn không có trình kích hoạt thông báo.

1. Mở **Phím tắt**, tạo tự động hóa mới, chọn **Khi tôi nhận được thông báo từ**.
2. Chọn các app cần theo dõi, ví dụ Techcombank, VCB Digibank, MoMo, VPBank NEO, MyVIB.
3. Thêm tác vụ **Lấy nội dung của URL**, nhập `https://<tên-project>.vercel.app/api/ingest`.
4. Mở rộng tác vụ, đặt **Phương thức** là `POST`.
5. Ở **Tiêu đề**, thêm `x-api-key` với giá trị là khóa `INGEST_KEY` của bạn.
6. Ở **Yêu cầu nội dung**, chọn `JSON` và thêm ba trường văn bản theo bảng dưới.
7. Kiểm tra tự động hóa được đặt chạy ngay, không cần hỏi trước.

<p align="center">
  <img src="public/guide/shortcut-1.webp" width="30%" alt="Màn hình Tự động hóa trong Phím tắt">
  <img src="public/guide/shortcut-2.webp" width="30%" alt="Tự động hóa Khi tôi nhận được thông báo từ các app ngân hàng">
  <img src="public/guide/shortcut-3.webp" width="30%" alt="Tác vụ Lấy nội dung của URL: POST, x-api-key, JSON title, body, device">
</p>

| Trường | Chọn biến từ thông báo |
|---|---|
| `title` | Tiêu đề |
| `body` | Nội dung |
| `device` | Ứng dụng |

Tên app trong `device` cũng được dùng làm tên ngân hàng, nên không cần thêm trường `bank`.

### Android hoặc công cụ khác

Dùng Tasker hoặc MacroDroid gửi POST đến cùng địa chỉ, kèm header `x-api-key`. Nội dung JSON cần `text`, `body` hoặc `title`; nên có `bank`.

### Gửi thử

Thử bằng lệnh:

```bash
curl -X POST "https://<tên-project>.vercel.app/api/ingest" \
  -H "x-api-key: <INGEST_KEY>" \
  -H "content-type: application/json" \
  -d '{"bank":"Test","text":"+ VND 10,000 Tài khoản: 123456 Số dư: VND 50,000 test"}'
```

`"ok":true` là giao dịch đã được lưu. Mã OTP và quảng cáo được bỏ qua; tin không đọc được nằm ở tab **Chưa đọc được**. Cả hai trường hợp này trả về `"ok":false`.

## Vận hành

**Dọn dẹp mỗi đêm.** Lúc 3 giờ sáng (giờ Việt Nam), hệ thống đọc lại tin chưa đọc được và xóa dữ liệu quá hạn. Cần `CRON_SECRET`. Gói miễn phí của Vercel chỉ cho chạy mỗi ngày một lần, đừng đặt lịch dày hơn trong `vercel.json`.

**Cập nhật code.** Vercel tự deploy sau mỗi lần đẩy:

```bash
git add .
git commit -m "mô tả thay đổi"
git push
```

**Chạy trên máy.** Copy `.env.example` thành `.env.local`, điền giá trị, chạy `node dev.js`, mở cổng 3000.

## Gặp lỗi

| Hiện tượng | Cách xử lý |
|---|---|
| Sai mật khẩu | Kiểm tra `ADMIN_PASSWORD` và Redeploy. Sai 5 lần bị khóa 15 phút |
| Máy chủ lỗi, HTTP 500 | Xem **Logs** trên Vercel, thường do `DATABASE_URL` thiếu hoặc sai |
| Không kết nối được database | Dùng chuỗi pooler, mã hóa ký tự đặc biệt, thử `DB_SSL=off` nếu database không có SSL |
| Điện thoại bị báo 401 | `x-api-key` không khớp `INGEST_KEY` |
| Telegram không có tin | Bấm **Kiểm tra bot**, xem lại Chat ID và công tắc **Gửi tin khi có giao dịch** |
| Tin cứ ở "Chưa đọc được" | Kiểm tra `AI_API_KEY`, xem lỗi AI trong Logs |
| Không dọn dẹp ban đêm | Thiếu `CRON_SECRET` |
