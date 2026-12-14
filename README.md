# JobNet – Hướng dẫn Cài đặt & Khởi chạy Dự án (Từ A–Z)

> **JobNet** là nền tảng tuyển dụng & gợi ý việc làm trực tuyến gồm 4 thành phần: **Frontend (Next.js – cổng `3000`)**, **Backend (NestJS – cổng `4000`)**, **Chatbot AI (Flask – cổng `8000`)** và **Web Crawler (Scrapy)**.

Tài liệu này hướng dẫn chi tiết cho **người mới hoàn toàn** sau khi `git clone` dự án về máy — chỉ cần làm đúng lần lượt từng bước bên dưới là có thể khởi chạy ổn định toàn bộ hệ thống.

---

## Bước 0: Cài đặt công cụ cần thiết trên máy

Trước khi chạy dự án, hãy đảm bảo máy đã cài sẵn các công cụ sau:

| Công cụ | Phiên bản yêu cầu | Lệnh kiểm tra trong Terminal |
|---|---|---|
| **Git** | Bất kỳ | `git --version` |
| **Node.js & npm** | Node.js `>= 20.x` | `node -v && npm -v` |
| **Python & pip** | Python `>= 3.10` | `python3 --version` *(Windows: `python --version`)* |
| **Cơ sở dữ liệu** | Chọn **1 trong 2**: **Docker Desktop** *(khuyên dùng)* **hoặc** **MongoDB** cài trực tiếp / MongoDB Atlas | `docker -v` |

---

## Bước 1: Clone dự án về máy

Mở Terminal (macOS/Linux) hoặc PowerShell (Windows) và chạy:

```bash
git clone https://github.com/b22dccn256/jobnet-platform.git
cd jobnet-platform
```

---

## Bước 2: Tạo và cấu hình 2 file biến môi trường (`.env`)

Dự án chỉ cần **đúng 2 file cấu hình**:
1. `.env` ở thư mục gốc *(dùng chung cho Docker, Backend, Chatbot, Crawler)*
2. `frontend/.env.local` *(dùng cho giao diện Next.js)*

### 2.1. Tạo 2 file từ bản mẫu

**macOS / Linux:**
```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local
```

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
Copy-Item frontend\.env.example frontend\.env.local
```

### 2.2. Kiểm tra nội dung `frontend/.env.local`

Đảm bảo file `frontend/.env.local` có đúng dòng sau:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

### 2.3. Chỉnh file `.env` ở thư mục gốc

- **Phần BẮT BUỘC kiểm tra:**
  - `JWT_SECRET`: đổi thành một chuỗi bí mật bất kỳ (VD: `jobnet_super_secret_key_2026`).
  - `MONGO_URI`: chọn **đúng 1 trong 3** tùy cách bạn chạy MongoDB ở Bước 3:
    ```env
    # Nếu dùng Docker Compose (Bước 3 - Cách A): giữ nguyên mặc định
    MONGO_URI=mongodb://admin:change_me@localhost:27017/jobnet?authSource=admin

    # Nếu dùng MongoDB cài cục bộ không mật khẩu (Bước 3 - Cách B):
    # MONGO_URI=mongodb://localhost:27017/jobnet

    # Nếu dùng MongoDB Atlas (Cloud):
    # MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/jobnet
    ```

- **Phần TÙY CHỌN (có thể để trống, hệ thống vẫn chạy bình thường nhờ cơ chế fallback):**
  - **Chatbot AI thông minh:** Điền `GEMINI_API_KEY=...` (lấy miễn phí tại https://aistudio.google.com/apikey) hoặc `GROQ_API_KEY=...`. *(Để trống thì Chatbot vẫn chạy bằng rule-based + truy vấn MongoDB).*
  - **Thanh toán VNPay Sandbox thật:** Điền `VNPAY_TMN_CODE=...` và `VNPAY_HASH_SECRET=...`. *(Để trống thì hệ thống tự chạy chế độ thanh toán mô phỏng nội bộ để test trọn luồng).*
  - **Gửi Email thật (SMTP Gmail):** Điền `MAIL_USER=...` và `MAIL_PASS=...` (App Password). *(Để trống thì email sẽ in ra log console, không gây lỗi).*

---

## Bước 3: Khởi động Cơ sở dữ liệu (MongoDB)

Chọn **1 trong 2 cách** sau:

### Cách A – Dùng Docker Compose *(Khuyên dùng — có đủ MongoDB, Elasticsearch, MinIO)*
1. Mở ứng dụng **Docker Desktop** và đợi Docker chạy xong.
2. Tại thư mục gốc `jobnet-platform`, chạy:
   ```bash
   cd infra
   docker compose --env-file ../.env up -d
   cd ..
   ```
3. Kiểm tra các container đã lên trạng thái `Up`:
   ```bash
   docker compose -f infra/docker-compose.yml ps
   ```

### Cách B – Không dùng Docker *(Chạy trực tiếp với MongoDB cục bộ hoặc MongoDB Atlas)*
- Bật dịch vụ MongoDB cục bộ tại cổng `27017` (hoặc đảm bảo IP đã được whitelist trên MongoDB Atlas) và chắc chắn `MONGO_URI` trong `.env` đã trỏ đúng.
- *(Khi không bật Elasticsearch/MinIO, Backend tự động chuyển tìm kiếm sang MongoDB và lưu file upload vào `backend/uploads/`).*

---

## Bước 4: Cài đặt thư viện (Node.js & Python)

### 4.1. Cài thư viện Backend & Frontend (Node.js)

Tại thư mục gốc `jobnet-platform`, chạy **1 lệnh duy nhất**:

```bash
npm run install:all
```

*(Lệnh này sẽ tự động cài `node_modules` cho cả `backend/` và `frontend/`.)*

### 4.2. Cài môi trường & thư viện cho Chatbot AI (Python)

**macOS / Linux:**
```bash
cd chatbot
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
deactivate
cd ..
```

**Windows (PowerShell):**
```powershell
cd chatbot
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
deactivate
cd ..
```

> **Mẹo cho Windows:** Nếu PowerShell báo lỗi chặn chạy script `Activate.ps1`, hãy chạy lệnh sau 1 lần rồi kích hoạt lại:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

---

## Bước 5: Nạp dữ liệu mẫu (Seed Database)

Chạy **1 lần đầu tiên** để khởi tạo tài khoản mẫu, danh mục nghề nghiệp, công ty, tin tuyển dụng, gói Premium và dữ liệu thị trường:

```bash
npm run seed
```

---

## Bước 6: Khởi chạy toàn bộ dự án

Tại thư mục gốc `jobnet-platform`, chạy:

```bash
npm run dev
```

Hệ thống sẽ tự động dọn cổng bận (nếu có) và khởi động song song cả 3 dịch vụ:
- **Frontend (Giao diện Web):** http://localhost:3000
- **Backend API & Swagger Docs:** http://localhost:4000/api/docs
- **Backend Health Check:** http://localhost:4000/api/health
- **Chatbot AI Health Check:** http://localhost:8000/health

> **Lưu ý khi chạy lần đầu:**
> - Đợi terminal hiện dòng `Ready in ...` của Frontend và `JobNet backend: http://localhost:4000/api/docs` của Backend rồi mở http://localhost:3000.
> - Script sẽ tự biên dịch sẵn các trang chính ở chế độ nền (`Đã biên dịch sẵn 24/24 trang`) để bạn bấm chuyển trang không bị trễ.
> - Nếu chỉ muốn chạy Backend + Frontend (không cần Chatbot): chạy `npm run dev:app`.
> - Nhấn `Ctrl + C` một lần trong terminal để dừng toàn bộ các dịch vụ.

---

## Bước 7: Đăng nhập & Trải nghiệm ngay theo 3 vai trò

Sau khi chạy `npm run seed`, tất cả tài khoản mẫu đều dùng chung mật khẩu **`123456`**:

| Vai trò | Email | Mật khẩu | Các màn hình chính |
|---|---|---|---|
| **Ứng viên (Candidate)** | `candidate@jobnet.local` | `123456` | `/jobs`, `/companies`, `/recommended`, `/cv`, `/applied`, `/saved`, `/chatbot`, `/market-insights` |
| **Nhà tuyển dụng (Employer)** | `employer@jobnet.local` | `123456` | `/employer/dashboard`, `/employer/jobs`, `/employer/jobs/new`, `/employer/candidates`, `/employer/suggestions`, `/employer/upgrade` |
| **Quản trị viên (Admin)** | `admin@jobnet.local` | `123456` | `/admin/reports`, `/admin/jobs-moderation`, `/admin/categories`, `/admin/users`, `/admin/packages` |

### Thẻ kiểm thử khi thanh toán VNPay Sandbox (`/employer/upgrade`)
Chọn ngân hàng **NCB** trên trang Checkout để vào thẳng form nhập thẻ test:
- **Ngân hàng:** `NCB`
- **Số thẻ:** `9704198526191432198`
- **Tên chủ thẻ:** `NGUYEN VAN A`
- **Ngày phát hành:** `07/15`
- **Mã OTP:** `123456`

---

## Các lệnh bổ sung (Tùy chọn)

### 1. Chạy kiểm thử tự động (Unit Tests)
```bash
npm test                                              # 26 unit tests Backend (8 suites)
python3 -m unittest discover -s chatbot/tests -v      # 5 unit tests Chatbot
python3 -m unittest discover -s crawler/tests -v      # 4 unit tests Crawler & TF-IDF
```

### 2. Chạy Web Crawler & Tổng hợp dữ liệu thị trường
```bash
cd crawler
python3 -m venv .venv
source .venv/bin/activate          # Windows: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
scrapy crawl public_jobs           # (Điền START_URLS trong .env nếu muốn cào nguồn ngoài)
python -m analytics.aggregate
deactivate
cd ..
```

### 3. Build & Chạy chế độ Production
```bash
npm run build
npm --prefix backend run start:prod
npm --prefix frontend run start
```

### 4. Chạy trọn gói bằng Docker Compose (`--profile app`)
```bash
cd infra
docker compose --env-file ../.env --profile app up -d --build
```
*(Dừng dịch vụ: `docker compose down` · Xóa cả dữ liệu volume: `docker compose down -v`.)*

---

## Xử lý nhanh lỗi thường gặp của người mới

| Triệu chứng / Lỗi | Nguyên nhân & Cách xử lý |
|---|---|
| `MongoServerSelectionError` / `ECONNREFUSED 27017` | MongoDB chưa bật hoặc `MONGO_URI` trong `.env` sai tài khoản. Bật lại Docker (`Bước 3`) hoặc kiểm tra lại `MONGO_URI`. |
| `Thiếu node_modules ở: backend, frontend` | Chưa cài thư viện Node.js. Chạy lại `npm run install:all` ở thư mục gốc. |
| `Chưa thấy chatbot/.venv` | Chưa tạo môi trường ảo Python cho Chatbot. Làm lại `Bước 4.2`. |
| `EADDRINUSE: address already in use :::3000` | Luôn khởi chạy bằng `npm run dev` ở thư mục gốc — script sẽ tự động dọn tiến trình chiếm cổng `3000 / 4000 / 8000`. |
| Giao diện báo *Không thể kết nối tới máy chủ* | Kiểm tra file `frontend/.env.local` đã có `NEXT_PUBLIC_API_URL=http://localhost:4000/api` và Backend đã chạy ở cổng `4000` chưa. |

---

## Cấu trúc thư mục & Tài liệu tham khảo

- `frontend/` – Giao diện Next.js 14 (App Router, TypeScript, Ant Design 5)
- `backend/` – API trung tâm NestJS 10 (Mongoose, JWT, Swagger, VNPay, Puppeteer)
- `chatbot/` – Dịch vụ Trợ lý AI Flask (Gemini / Groq LLM + PyMongo)
- `crawler/` – Web Crawler Scrapy & phân tích thị trường TF-IDF
- `infra/` – Cấu hình Docker Compose (MongoDB, Elasticsearch, Kibana, MinIO)
- `docs/` – Thiết kế CSDL ([`docs/SCHEMA.md`](docs/SCHEMA.md)), API ([`docs/API.md`](docs/API.md)), quy ước Git ([`docs/WORKFLOW.md`](docs/WORKFLOW.md))
