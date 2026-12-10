# Bank Notice

Nhận thông báo biến động số dư từ điện thoại, lưu vào database, gửi sang Telegram và xem lại, lọc, thống kê trên web.

```
Điện thoại  →  Web trên Vercel  →  Database Postgres
                    ↓
        Telegram (tin báo + menu lọc)
```

## Tính năng

- Nhận thông báo từ app ngân hàng và ví điện tử, tự tách số tiền, chiều tiền, số dư, nội dung. Mẫu lạ do AI đọc rồi được học lại.
- Bỏ qua mã OTP, quảng cáo và tin của chính bot.
- Gửi tin sang Telegram, có logo ngân hàng, tổng thu chi trong ngày và mẫu tin chỉnh được.
- Bot Telegram có bàn phím lọc và hiểu câu gõ tự nhiên, ví dụ `vào hôm qua`, `ra tháng này trên 500k`, `chưa ghi hôm nay`.
- Web có đăng nhập bằng mật khẩu, lọc theo ngày, chiều tiền, ngân hàng, chưa ghi thu chi, tìm kiếm, biểu đồ dòng tiền, xuất CSV, giao diện sáng hoặc tối.
- Chọn nhiều giao dịch (giữ hoặc Shift+nhấp) để đánh dấu đã ghi, xuất CSV hoặc xóa hàng loạt.
- Trình duyệt giữ một bản sao dữ liệu (IndexedDB) nên các bộ lọc chạy ngay, không chờ mạng.
- Cập nhật tức thì khi có giao dịch mới (Supabase Realtime, không bắt buộc).
- Cài được như ứng dụng trên điện thoại (PWA).

## Cấu trúc

```
api/handler.js        mọi API, Vercel gọi qua /api/<tên>
lib/core.js           database, đọc thông báo, AI, gửi Telegram
lib/filter.js         hiểu câu lọc và dựng điều kiện truy vấn
lib/tgmenu.js         menu và lệnh của bot Telegram
public/               giao diện web (index.html, app.js, style.css, sw.js, guide.html)
scripts/dev.js        chạy thử trên máy
vercel.json           cấu hình Vercel và lịch dọn dẹp
```

## Triển khai (khoảng 15 phút)

### 1. Chuẩn bị

| Cần có | Dùng để |
|---|---|
| Tài khoản GitHub | Lưu code |
| Tài khoản Vercel | Chạy web |
| Database Postgres (Supabase hoặc Neon) | Lưu giao dịch |
| Bot Telegram | Nhắn `@BotFather`, gõ `/newbot`, lưu token |
| Khóa Gemini (không bắt buộc) | Đọc mẫu thông báo lạ và ghép logo ngân hàng, lấy ở Google AI Studio |

### 2. Đưa code lên GitHub

Kiểm tra `.gitignore` có dòng `.env.local` trước khi đẩy để không lộ mật khẩu.

```bash
git init
git add .
git commit -m "first commit"
git remote add origin https://github.com/<tên-bạn>/<tên-repo>.git
git branch -M main
git push -u origin main
```

### 3. Tạo database

Tạo project trên Supabase hoặc Neon, copy **Connection string** (Supabase: chọn **Transaction pooler**). Các bảng được tạo tự động ở lần chạy đầu. Nếu mật khẩu có `#` hoặc `@`, đổi thành `%23` và `%40` trong chuỗi kết nối.

### 4. Deploy lên Vercel

1. **Add New → Project**, chọn repository vừa đẩy.
2. **Framework Preset**: chọn **Other**.
3. Nhập các biến ở bước 5 vào **Environment Variables**.
4. Bấm **Deploy**.

Nên đặt vùng chạy hàm gần database (ví dụ `"regions": ["sin1"]` trong `vercel.json` nếu database ở Singapore) để giảm độ trễ.

### 5. Biến môi trường

Bắt buộc:

| Biến | Giá trị |
|---|---|
| `DATABASE_URL` | Chuỗi kết nối ở bước 3 (cũng nhận `POSTGRES_URL`) |
| `ADMIN_PASSWORD` | Mật khẩu đăng nhập web |
| `INGEST_KEY` | Chuỗi dài ngẫu nhiên cho điện thoại. Nhiều máy dùng nhiều khóa, cách nhau bằng dấu phẩy |
| `TELEGRAM_BOT_TOKEN` | Token từ BotFather |

Nên có:

| Biến | Giá trị |
|---|---|
| `AI_API_KEY` | Khóa Gemini (cũng nhận `GEMINI_API_KEY`) |
| `SESSION_SECRET` | Chuỗi ngẫu nhiên bảo vệ phiên đăng nhập. Đổi giá trị này hoặc `ADMIN_PASSWORD` sẽ đăng xuất mọi phiên |
| `CRON_SECRET` | Chuỗi ngẫu nhiên, cần cho việc dọn dẹp mỗi đêm |

Tùy chọn:

| Biến | Giá trị |
|---|---|
| `TELEGRAM_CHAT_ID` | Chat ID mặc định khi Cài đặt để trống, nhiều ID cách nhau bằng dấu phẩy |
| `RETENTION_DAYS` | Tự xóa dữ liệu cũ hơn số ngày này, bỏ trống là giữ mãi |
| `DB_LIMIT_MB` | Dung lượng database để hiện thanh dung lượng |
| `DB_SSL` | `off` nếu database không dùng SSL |
| `AI_MODEL`, `AI_BASE_URL` | Đổi model hoặc nhà cung cấp AI |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Hiện giao dịch mới tức thì |

Thêm hoặc sửa biến xong phải vào **Deployments → Redeploy** mới có tác dụng.

### 6. Nối Telegram

Mở `https://<tên-project>.vercel.app`, đăng nhập bằng `ADMIN_PASSWORD` (ô tên đăng nhập điền gì cũng được), rồi:

1. Vào **Telegram**, bấm **Cài menu bot**. Chỉ bấm trên bản đã deploy, không bấm khi chạy trên máy.
2. Nhắn bất kỳ cho bot, bot trả lời kèm Chat ID.
3. Dán vào ô **Chat ID** và bấm **Lưu**. ID nhóm bắt đầu bằng dấu `-`.
4. Bấm **Gửi tin thử**.

Lệnh có sẵn: `/menu` `/homnay` `/homqua` `/tuan` `/thang` `/help`.

### 7. Cài điện thoại

**iPhone** (cần iOS có trình kích hoạt theo thông báo trong Phím tắt):

1. Mở **Phím tắt**, tạo tự động hóa mới, chọn **Khi tôi nhận được thông báo từ**.
2. Chọn các app cần theo dõi (Techcombank, VCB Digibank, MoMo, VPBank NEO, MyVIB…).
3. Thêm tác vụ **Lấy nội dung của URL**, nhập `https://<tên-project>.vercel.app/api/ingest`.
4. Phương thức **POST**. Tiêu đề thêm `x-api-key` với giá trị là `INGEST_KEY`.
5. Yêu cầu nội dung chọn **JSON**, thêm ba trường văn bản:

| Trường | Biến chọn từ thông báo |
|---|---|
| `title` | Tiêu đề |
| `body` | Nội dung |
| `device` | Ứng dụng |

6. Đặt tự động hóa chạy ngay, không hỏi trước. Tên app trong `device` cũng được dùng làm tên ngân hàng.

**Android hoặc công cụ khác**: dùng Tasker hoặc MacroDroid gửi POST tới cùng địa chỉ, kèm header `x-api-key`. JSON cần `text`, `body` hoặc `title`, nên có thêm `bank`.

**Gửi thử:**

```bash
curl -X POST "https://<tên-project>.vercel.app/api/ingest" \
  -H "x-api-key: <INGEST_KEY>" \
  -H "content-type: application/json" \
  -d '{"bank":"Test","text":"+ VND 10,000 Tài khoản: 123456 Số dư: VND 50,000 test"}'
```

`"ok":true` là đã lưu. OTP và quảng cáo bị bỏ qua, tin không đọc được nằm ở mục **Thông báo**. Cả hai trường hợp đó trả về `"ok":false`.

## Chạy trên máy

```bash
vercel env pull .env.local --environment=production
npm run dev
```

Mở `http://localhost:3000`. Cách khác là copy `.env.example` thành `.env.local` và tự điền giá trị. Lưu ý: nếu `DATABASE_URL` trỏ vào database thật thì mọi thao tác ghi, xóa đều tác động vào dữ liệu thật. `scripts/dev.js` chặn nút **Cài menu bot** để không đặt nhầm webhook về `localhost`. Sửa file trong `public/` chỉ cần tải lại trang, sửa `api/` hoặc `lib/` cần khởi động lại.

## Vận hành

- **Dọn dẹp mỗi đêm**: lúc 3 giờ sáng (giờ Việt Nam) hệ thống đọc lại tin chưa đọc được và xóa dữ liệu quá hạn. Cần `CRON_SECRET`. Gói miễn phí của Vercel chỉ cho chạy mỗi ngày một lần.
- **Logo ngân hàng**: AI ghép tên app với danh sách VietQR và lưu vào bảng `bn_logo`. Muốn ghép lại, xóa dòng của ngân hàng đó trong `bn_logo` rồi mở lại web.
- **Bản sao trong trình duyệt**: lần mở đầu tiên tải toàn bộ giao dịch về máy, các lần sau chỉ kéo phần mới. Ô tìm kiếm vẫn gọi server.
- **Cập nhật code**: `git add .`, `git commit -m "..."`, `git push`. Vercel tự deploy.

## Gặp lỗi

| Hiện tượng | Cách xử lý |
|---|---|
| Sai mật khẩu | Kiểm tra `ADMIN_PASSWORD` rồi Redeploy. Sai 5 lần bị khóa 15 phút |
| Máy chủ lỗi, HTTP 500 | Xem **Logs** trên Vercel, thường do `DATABASE_URL` thiếu hoặc sai |
| Không kết nối được database | Dùng chuỗi pooler, mã hóa ký tự đặc biệt, thử `DB_SSL=off` |
| Điện thoại báo 401 | `x-api-key` không khớp `INGEST_KEY` |
| Telegram không có tin | Bấm **Kiểm tra bot**, xem lại Chat ID và công tắc **Gửi tin khi có giao dịch** |
| Tin cứ ở "Chưa đọc được" | Kiểm tra `AI_API_KEY`, xem lỗi AI trong Logs |
| Ngân hàng không có logo | Kiểm tra `AI_API_KEY`, tìm dòng `[logo]` hoặc `[ai:logo]` trong Logs |
| Không dọn dẹp ban đêm | Thiếu `CRON_SECRET` |
| Có nút ngân hàng lạ như `#Telegram` | Là dữ liệu cũ do bot đọc nhầm tin của chính nó. Xóa bằng `delete from bn_tx where bank in ('Telegram','Telegram X','Telegram Web');` |

---

By Huynh Tran Tuan Kiet · © 2026 · Bảo lưu mọi quyền
