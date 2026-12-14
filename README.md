# JobNet – Nền tảng Tuyển dụng & Gợi ý Việc làm Thông minh

Đồ án tốt nghiệp – Học viện Công nghệ Bưu chính Viễn thông (PTIT), Khoa CNTT1.  
**Nhóm thực hiện:** Nguyễn Mạnh Tuấn (B22DCCN760) · Nguyễn Duy Hà (B22DCCN256) — **GVHD:** Vũ Văn Thỏa.

---

## 1. Tổng quan & Kiến trúc hệ thống

**JobNet** là nền tảng kết nối việc làm hướng tới doanh nghiệp vừa & nhỏ (SME) và ứng viên, hỗ trợ song ngữ **Tiếng Việt / Tiếng Anh (`VI / EN`)**, tích hợp:
- **Tìm kiếm & Gợi ý việc làm:** Elasticsearch (`asciifolding`, tự fallback MongoDB khi offline).
- **Thuật toán chấm điểm độ phù hợp 105 điểm (9 tiêu chí):** Tính năm kinh nghiệm theo *Merge Intervals*, hỗ trợ nhà tuyển dụng gói Pro tùy chỉnh trọng số chuẩn hóa về 105 điểm bằng *Largest Remainder*.
- **Quản lý CV & Xuất PDF:** 3 mẫu CV in A4 (*Hiện đại, Cổ điển, Tối giản*), chia sẻ link công khai, xuất PDF bằng Puppeteer.
- **Trợ lý AI Tư vấn Nghề nghiệp (Flask + LLM):** Ưu tiên **Google Gemini (`gemini-2.5-flash`)** (hỗ trợ cả khóa AI Studio `AIza...` và Vertex AI Express `AQ....`), tự động dự phòng sang **Groq (`openai/gpt-oss-120b`)**, đọc ngữ cảnh CV & điểm 105đ của người đang chat, nhớ hội thoại nhiều lượt và lưu lịch sử.
- **Thanh toán gói Premium qua VNPay:** Trang Checkout 2 cột chọn phương thức/ngân hàng, xác thực chữ ký số `HMAC-SHA512`, biên lai điện tử (hỗ trợ in PDF), webhook IPN, và **tự động thu hồi lượt đăng còn dư của đúng gói đã hết hạn** (`@Cron` định kỳ mỗi giờ + quét tức thì).
- **Phân tích thị trường việc làm:** Web Crawler (Scrapy) + phân loại 8 nhóm ngành chuẩn bằng **TF-IDF & Cosine Similarity**, thống kê lương trung bình/trung vị, kỹ năng hot và xu hướng 14 ngày (kèm hồi quy tuyến tính OLS).
- **Thông báo đa kênh:** Chuông thông báo trong ứng dụng (`notifications`) + Email Digest tự động mỗi ngày.

```text
Next.js (3000) ──HTTP──► NestJS API (4000) ──► MongoDB (27017 / Atlas, 20 collections)
                                │────────────► Elasticsearch (9200, optional)
                                │────────────► MinIO (9000 / 9001, optional)
                                │────────────► VNPay Sandbox / SMTP Mail (optional)
                                └──HTTP──────► Flask Chatbot (8000) ──► Gemini / Groq LLM
Scrapy Crawler ────────► MongoDB (scraped_jobs) ──► aggregate ──► market_insights
```

| Thư mục | Công nghệ chính | Vai trò | Cổng mặc định |
|---|---|---|---|
| `frontend/` | Next.js 14 (App Router), TypeScript, Ant Design 5, Recharts, Redux Toolkit, TanStack Query | Giao diện Ứng viên, Nhà tuyển dụng, Quản trị viên (31 routes, song ngữ VI/EN) | `3000` |
| `backend/` | NestJS 10, TypeScript, Mongoose, Passport JWT, Schedule, Swagger, Puppeteer, Nodemailer | REST API trung tâm, nghiệp vụ, thuật toán 105đ, VNPay, xuất CV PDF | `4000` |
| `chatbot/` | Python 3, Flask, `httpx`, OpenAI SDK, PyMongo | Dịch vụ Trợ lý AI tư vấn nghề nghiệp & tìm việc tự nhiên | `8000` |
| `crawler/` | Python 3, Scrapy, PyMongo | Thu thập tin công khai, phân loại ngành TF-IDF & tổng hợp chỉ số thị trường | – |
| `infra/` | Docker Compose | Đóng gói MongoDB 7, Elasticsearch 8.13, Kibana (`5601`), MinIO (`9000`/`9001`) | – |
| `docs/` | Markdown | Tài liệu CSDL (`SCHEMA.md`), API (`API.md`), phân công & quy ước Git | – |

---

## 2. Yêu cầu môi trường

Trước khi bắt đầu, máy tính cần cài sẵn:
- **Git**
- **Node.js** `>= 20.x` và **npm** `>= 10.x` (kiểm tra bằng `node -v && npm -v`)
- **Python** `>= 3.10` và **pip** *(dùng cho `chatbot/` và `crawler/`, kiểm tra bằng `python3 --version`)*
- **Một trong hai lựa chọn CSDL:**
  - **Docker Desktop** *(khuyên dùng — bật đồng bộ MongoDB + Elasticsearch + MinIO bằng 1 lệnh)*, **HOẶC**
  - **MongoDB Community Server** cài trực tiếp trên máy (cổng `27017`) / chuỗi kết nối **MongoDB Atlas**.

---

## 3. Hướng dẫn cài đặt & Chạy từ đầu tới cuối

Thực hiện lần lượt 7 bước sau để chạy ổn định toàn bộ dự án trên máy mới:

### Bước 1: Clone mã nguồn

```bash
git clone <URL_REPOSITORY_CUA_BAN> jobnet-platform
cd jobnet-platform
```

### Bước 2: Khởi tạo file cấu hình môi trường (`.env`)

Dự án chỉ sử dụng **2 file biến môi trường**:
1. `.env` ở thư mục gốc *(dùng chung cho `infra`, `backend`, `chatbot`, `crawler`)*
2. `frontend/.env.local` *(dành cho Next.js Frontend)*

**Trên macOS / Linux:**
```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local
```

**Trên Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
Copy-Item frontend\.env.example frontend\.env.local
```

> **Lưu ý khi chỉnh `.env`:**
> - Nếu chạy hạ tầng bằng **Docker Compose** (Bước 3 – Cách A): giữ nguyên `MONGO_URI=mongodb://admin:change_me@localhost:27017/jobnet?authSource=admin`.
> - Nếu chạy **MongoDB cài cục bộ không mật khẩu** (Bước 3 – Cách B): sửa thành `MONGO_URI=mongodb://localhost:27017/jobnet`.
> - Nếu dùng **MongoDB Atlas**: dán chuỗi `mongodb+srv://...` vào `MONGO_URI`.
> - Đổi `JWT_SECRET` sang chuỗi bí mật bất kỳ.
> - Các khóa bên thứ ba (`GEMINI_API_KEY`, `GROQ_API_KEY`, `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `MAIL_USER`, `MAIL_PASS`) có thể để trống khi mới chạy thử — hệ thống có sẵn cơ chế fallback an toàn (xem Mục 7).

### Bước 3: Khởi động hạ tầng CSDL

- **Cách A – Dùng Docker Compose (Khuyên dùng):**
  Mở Docker Desktop trước, sau đó chạy:
  ```bash
  cd infra
  docker compose --env-file ../.env up -d
  cd ..
  ```
  Kiểm tra container đang chạy: `docker compose -f infra/docker-compose.yml ps` (MongoDB `27017`, Elasticsearch `9200`, Kibana `5601`, MinIO `9000`/`9001`).

- **Cách B – Không dùng Docker (MongoDB cục bộ hoặc MongoDB Atlas):**
  Đảm bảo dịch vụ MongoDB đang bật và `MONGO_URI` trong `.env` đã trỏ đúng. Backend sẽ tự động fallback tìm kiếm sang MongoDB và lưu file upload vào `backend/uploads/`.

### Bước 4: Cài đặt thư viện Node.js (Backend & Frontend)

Tại thư mục gốc `jobnet-platform`:
```bash
npm run install:all
```
*(Tương đương cài `node_modules` cho cả `backend/` và `frontend/`.)*

### Bước 5: Cài đặt môi trường Python cho Chatbot AI

**Trên macOS / Linux:**
```bash
cd chatbot
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
deactivate
cd ..
```

**Trên Windows (PowerShell):**
```powershell
cd chatbot
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
deactivate
cd ..
```

> *(Nếu bỏ qua Bước 5, ứng dụng web vẫn chạy bình thường với `npm run dev:app` hoặc `npm run dev`, Chatbot sẽ tự chuyển sang bộ tìm kiếm dự phòng của Backend.)*

### Bước 6: Khởi tạo dữ liệu mẫu (Seed Database)

Chạy **1 lần đầu** để tạo tài khoản mẫu (Ứng viên, Nhà tuyển dụng, Quản trị viên), danh mục nghề nghiệp, công ty, tin tuyển dụng, gói Premium và dữ liệu thị trường mẫu:

```bash
npm run seed
```

### Bước 7: Khởi động toàn bộ hệ thống bằng 1 lệnh

Tại thư mục gốc `jobnet-platform`:

```bash
npm run dev
```

Script `scripts/dev.mjs` sẽ tự động:
1. Giải phóng các tiến trình treo trên cổng `3000`, `4000`, `8000` (nếu còn sót từ lần chạy trước).
2. Khởi chạy song song **Backend NestJS (`4000`)**, **Frontend Next.js (`3000`)** và **Flask Chatbot (`8000`)**.
3. Biên dịch sẵn các trang chính của Next.js ở chế độ nền (log báo `Đã biên dịch sẵn 24/24 trang`) để thao tác chuyển trang mượt ngay từ lần bấm đầu tiên.

**Các đường dẫn kiểm tra sau khi khởi động xong:**
- **Ứng dụng Web (Frontend):** http://localhost:3000
- **Tài liệu API (Swagger UI):** http://localhost:4000/api/docs
- **Backend Health Check:** http://localhost:4000/api/health
- **Chatbot Health Check:** http://localhost:8000/health

> **Lệnh tiện ích khác:**
> - Chỉ chạy Backend + Frontend (không bật Chatbot): `npm run dev:app`
> - Tắt biên dịch nền để tiết kiệm CPU: `node scripts/dev.mjs --no-warmup`
> - Nhấn `Ctrl + C` một lần trong terminal để dừng sạch toàn bộ services.

---

## 4. Chạy Web Crawler & Tổng hợp dữ liệu thị trường (Tùy chọn)

Khi muốn tự thu thập thêm dữ liệu việc làm công khai và tính lại chỉ số thị trường (`market_insights`):

```bash
cd crawler
python3 -m venv .venv
source .venv/bin/activate          # Windows: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# (Tùy chọn) Điền danh sách URL công khai vào START_URLS trong file .env gốc
scrapy crawl public_jobs
python -m analytics.aggregate
deactivate
cd ..
```

*(Ngoài ra, Quản trị viên có thể bấm nút **Thu thập web ngoài & Xu hướng** hoặc **Tính lại snapshot** trực tiếp ngay trên trang `/admin/reports`.)*

---

## 5. Tài khoản mẫu & Thẻ kiểm thử VNPay Sandbox

Sau khi chạy `npm run seed`, mật khẩu chung cho cả 3 tài khoản mẫu là **`123456`**:

| Vai trò | Email | Mật khẩu | Các trang chính để trải nghiệm |
|---|---|---|---|
| **Ứng viên (Candidate)** | `candidate@jobnet.local` | `123456` | `/jobs`, `/companies`, `/recommended` (điểm 105đ), `/cv` (3 mẫu + PDF), `/applied`, `/saved`, `/chatbot`, `/market-insights` |
| **Nhà tuyển dụng (Employer)** | `employer@jobnet.local` | `123456` | `/employer/dashboard`, `/employer/jobs`, `/employer/jobs/new`, `/employer/candidates`, `/employer/suggestions` (105đ + Pro weights), `/employer/upgrade` |
| **Quản trị viên (Admin)** | `admin@jobnet.local` | `123456` | `/admin/reports` (KPI + Digest), `/admin/jobs-moderation`, `/admin/categories`, `/admin/users`, `/admin/packages` |

### Thẻ test khi thanh toán VNPay Sandbox (`/employer/upgrade` → `/employer/payment/checkout`)
Khi đã điền `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET` Sandbox trong `.env`, chọn ngân hàng **NCB** trên trang Checkout của JobNet để đi thẳng tới form nhập thẻ VNPay:
- **Ngân hàng:** `NCB`
- **Số thẻ:** `9704198526191432198`
- **Tên chủ thẻ:** `NGUYEN VAN A`
- **Ngày phát hành:** `07/15`
- **Mã OTP:** `123456`

---

## 6. Kiểm thử tự động & Build Production

### Chạy toàn bộ 35 Unit Tests (Backend · Chatbot · Crawler)

```bash
# 1. Backend (26 unit tests thuộc 8 suites)
npm test

# 2. Chatbot AI (5 unit tests)
python3 -m unittest discover -s chatbot/tests -v

# 3. Web Crawler & TF-IDF Analytics (4 unit tests)
python3 -m unittest discover -s crawler/tests -v
```

### Build & Chạy bản Production cục bộ

```bash
npm run build
npm --prefix backend run start:prod
npm --prefix frontend run start
```

### Triển khai trọn gói bằng Docker Compose (`--profile app`)

```bash
cp -n .env.example .env
cd infra
docker compose --env-file ../.env --profile app up -d --build
```

- Xem trạng thái & log: `docker compose ps` · `docker compose logs -f backend`
- Dừng dịch vụ (giữ dữ liệu): `docker compose down`
- Dừng và xóa toàn bộ dữ liệu volume: `docker compose down -v`

---

## 7. Cơ chế Fallback an toàn khi Dev (Không cần đủ khóa API vẫn chạy được)

| Thành phần | Biến môi trường trong `.env` | Hành vi mặc định khi để trống hoặc dịch vụ tắt |
|---|---|---|
| **Elasticsearch** | `ELASTICSEARCH_NODE` | Tự động chuyển sang tìm kiếm & gợi ý trực tiếp trên MongoDB (`engine: mongodb-fallback`) |
| **MinIO (S3)** | `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY` | Tự động lưu và phục vụ tệp tải lên tại `backend/uploads/` |
| **Email SMTP** | `MAIL_HOST`, `MAIL_USER`, `MAIL_PASS` | Không gây lỗi, in nội dung email ra log console (`DEV MAIL MOCK`) |
| **VNPay** | `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | Sinh URL thanh toán giả lập nội bộ (`mode: mock`) để test trọn luồng mua gói |
| **Chatbot LLM** | `GEMINI_API_KEY`, `GROQ_API_KEY` | Ưu tiên Gemini (`gemini-2.5-flash`) → dự phòng Groq (`openai/gpt-oss-120b`) → dự phòng rule-based & MongoDB |

---

## 8. Xử lý nhanh các sự cố thường gặp

1. **Lỗi không kết nối được MongoDB (`ECONNREFUSED 27017` hoặc lỗi auth):**
   - Kiểm tra Docker Desktop / dịch vụ MongoDB đã bật chưa.
   - Đối chiếu `MONGO_URI` trong `.env`: dùng Docker thì cần `admin:change_me@...authSource=admin`; dùng MongoDB cài chay không mật khẩu thì dùng `mongodb://localhost:27017/jobnet`.
2. **Lỗi cổng `3000` / `4000` / `8000` đang bị chiếm (`EADDRINUSE`):**
   - Chạy bằng `npm run dev` ở thư mục gốc — script `scripts/dev.mjs` đã tích hợp tự động giải phóng cổng bận trước khi khởi chạy.
3. **Chatbot báo `Chưa thấy chatbot/.venv`:**
   - Thực hiện lại **Bước 5** để tạo môi trường ảo `chatbot/.venv` và cài `requirements.txt`.
4. **Cài lại sạch từ đầu khi dữ liệu test bị rối:**
   - Chạy lại `npm run seed` (script seed an toàn theo cơ chế upsert/khởi tạo dữ liệu chuẩn).

---

## 9. Tài liệu nội bộ

- Thiết kế CSDL MongoDB: [`docs/SCHEMA.md`](docs/SCHEMA.md)
- Danh mục Endpoint chính: [`docs/API.md`](docs/API.md) *(xem đầy đủ và thử trực tiếp tại Swagger `/api/docs`)*
- Phân công thành viên: [`docs/OWNERSHIP.md`](docs/OWNERSHIP.md)
- Quy ước nhánh Git & Pull Request: [`docs/WORKFLOW.md`](docs/WORKFLOW.md)
