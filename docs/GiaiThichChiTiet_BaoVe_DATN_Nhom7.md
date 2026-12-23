# Giải thích Chi tiết Từ Mã nguồn đến Báo cáo – Ôn tập Bảo vệ ĐATN (Nhóm 7 – JobNet)

> Tài liệu này giải thích chi tiết từng mục trong [OnTap_BaoVe_DATN_Nhom7.md](file:///c:/jobnet-platform/docs/OnTap_BaoVe_DATN_Nhom7.md), đối chiếu trực tiếp với mã nguồn trong dự án `jobnet-platform` và nội dung báo cáo để phục vụ trả lời hội đồng.
>
> - **[CẦN THUỘC]**: Con số, tên công nghệ/mô hình, tên file/endpoint, quy ước thống nhất.
> - **[CẦN HIỂU]**: Luồng xử lý từ Frontend → Backend → Database/Service, cơ chế fallback, lý do kỹ thuật.

---

## PHẦN 1: GIẢI THÍCH CÁC NỘI DUNG CHUNG CẢ NHÓM

### 1.1. Kiến trúc tổng thể & Hạ tầng (`infra/`)
- **[CẦN THUỘC]** Hệ thống gồm 4 thành phần chính:
  1. **Frontend**: Next.js + Ant Design (`frontend/`).
  2. **Backend API**: NestJS (`backend/`).
  3. **Chatbot Service**: Python Flask + Groq (`llama-3.3-70b-versatile`) + PyMongo (`chatbot/`).
  4. **Crawler & Phân tích thị trường**: Python Scrapy + Scikit-learn TF-IDF (`crawler/`).
- **[CẦN THUỘC]** **Cơ sở dữ liệu & Hạ tầng**:
  - **MongoDB**: Lưu trữ dữ liệu chính.
  - **Elasticsearch + Kibana**: Tìm kiếm và gợi ý từ khóa tiếng Việt.
  - **MinIO**: Lưu trữ đối tượng (CV, ảnh đại diện, ảnh công ty).
- **[CẦN THUỘC]** **Trạng thái Production (Mục 3.2.5 báo cáo)**:
  - Thiết kế triển khai lên môi trường thực tế trong báo cáo là **thiết kế đề xuất**, hệ thống **chưa vận hành trên máy chủ thật** (chỉ chạy qua Docker Compose ở local/demo).

### 1.2. Thuật toán Gợi ý & Chấm điểm 9 tiêu chí (`recommendation`)
- **Mã nguồn liên quan**:
  - `backend/src/modules/recommendation/recommendation.service.ts`
  - `backend/src/modules/recommendation/scoring-weights.util.ts`
  - `backend/src/modules/recommendation/recommendation.controller.ts`
- **[CẦN THUỘC]** **Cấu trúc điểm**:
  - Gồm **9 tiêu chí** đánh giá độ phù hợp giữa Ứng viên và Tin tuyển dụng.
  - Tổng điểm tối đa chuẩn hóa là **105 điểm**.
- **[CẦN HIỂU]** **Phần kế thừa vs Phần tự mở rộng (so với đồ án nhóm 5)**:
  - **Kế thừa**: Bộ khung **9 tiêu chí** chấm điểm và **ngưỡng phân loại** mức độ phù hợp.
  - **Tự mở rộng**:
    1. Cho phép Nhà tuyển dụng **gói Pro** tùy chỉnh trọng số các tiêu chí theo nhu cầu tuyển dụng.
    2. **Chuẩn hóa phần dư lớn nhất (Largest Remainder Method)** để đảm bảo tổng trọng số sau khi tùy chỉnh luôn chuẩn xác về **105 điểm** (tránh sai số làm tròn số thực).
    3. Giải thích được lý do chọn phương pháp này: công bằng, giữ nguyên tỷ lệ tương đối giữa các tiêu chí và đảm bảo tổng điểm cố định.
- **[CẦN HIỂU]** **Tích hợp chéo Tuấn – Hà**:
  - Tuấn viết hàm chấm điểm dùng chung trong `recommendation.service.ts`.
  - Hà gọi hàm này để tính điểm cho từng tin tuyển dụng đối với hồ sơ ứng viên hiện tại và hiển thị kết quả lên trang `/recommended`.

### 1.3. Luồng Thông báo (`notifications`) & Email (SMTP)
- **Mã nguồn liên quan**:
  - `backend/src/modules/notifications/notifications.service.ts`
  - `backend/src/modules/notifications/notifications.controller.ts`
  - `backend/src/modules/notifications/schemas/notification.schema.ts`
- **[CẦN HIỂU]** **Cách hoạt động**:
  - Hà xây dựng `NotificationsService` để tạo và lưu thông báo vào MongoDB.
  - Tuấn gọi `NotificationsService` từ các module của mình khi có sự kiện:
    - Ứng viên nộp đơn mới (báo cho NTD).
    - NTD đổi trạng thái hồ sơ (báo cho Ứng viên).
    - Admin duyệt/từ chối tin tuyển dụng (báo cho NTD).
- **[CẦN THUỘC]** **Cơ chế nhận thông báo**:
  - Trên giao diện web: **Polling mỗi 30 giây** gọi API lấy thông báo chưa đọc.
  - Qua Email: **Cron job lúc 8 giờ sáng** hằng ngày quét việc làm mới phù hợp và gọi dịch vụ **SMTP** (do Tuấn cấu hình, có fallback ghi log ra console nếu chưa cấu hình SMTP thật).

### 1.4. Kiến thức chéo cơ bản Hà cần nắm về phần của Tuấn
- **Thanh toán VNPay Sandbox** (`backend/src/modules/payments/payments.service.ts`):
  - **[CẦN THUỘC]** Dùng thuật toán ký **HMAC-SHA512** để tạo chữ ký bảo mật (`vnp_SecureHash`).
  - **[CẦN HIỂU]** Luồng 2 bước:
    1. **Return URL**: Người dùng thanh toán xong trên cổng VNPay được chuyển hướng về frontend để hiển thị kết quả.
    2. **IPN (Instant Payment Notification)**: VNPay gọi ngầm server-to-server về backend để xác nhận giao dịch. Backend kiểm tra chữ ký, **đối chiếu số tiền**, kiểm tra trạng thái đơn hàng để **không kích hoạt lặp** gói Pro nếu IPN gọi lại nhiều lần.
- **Kiểm duyệt tin tuyển dụng**:
  - Admin vào `/admin/jobs-moderation` để duyệt hoặc từ chối tin mới đăng; khi có kết quả sẽ gọi `NotificationsService` báo cho NTD.

---

## PHẦN 2: GIẢI THÍCH CHI TIẾT PHẦN CỦA HÀ (TỪ MÃ NGUỒN ĐẾN BÁO CÁO)

### 2.1. Tìm kiếm Elasticsearch & Cơ chế Fallback (`search`)
- **Mã nguồn liên quan**: `backend/src/modules/search/search.service.ts`, `search.controller.ts`.
- **[CẦN THUỘC]** **Analyzer `vn_folding`**:
  - Được cấu hình trong Elasticsearch để chuẩn hóa tiếng Việt (bỏ dấu, chuyển chữ thường), giúp người dùng gõ `"lap trinh vien"` vẫn tìm ra `"Lập trình viên"`.
- **[CẦN HIỂU] + [CẦN THUỘC]** **Cơ chế Fallback sang MongoDB**:
  - Khi người dùng tìm kiếm ở `/jobs`, `SearchService` gọi Elasticsearch trước.
  - Nếu Elasticsearch **gặp lỗi kết nối** hoặc **thời gian phản hồi > 1,5 giây**, hệ thống tự động chuyển (fallback) sang truy vấn trực tiếp **MongoDB** (dùng regex/text search) để đảm bảo người dùng luôn nhận được kết quả, không bị treo trang.

### 2.2. Lưu trữ File với MinIO & Fallback (`storage`)
- **Mã nguồn liên quan**: `backend/src/modules/storage/storage.service.ts`, `storage.controller.ts`.
- **[CẦN THUỘC]** **Đối tượng lưu trữ**: File CV (PDF), ảnh đại diện ứng viên, logo/ảnh công ty.
- **[CẦN HIỂU]** **Cơ chế Fallback**:
  - Ưu tiên upload lên **MinIO** (S3-compatible object storage).
  - Nếu MinIO lỗi hoặc chưa khởi động, hệ thống tự động lưu file vào **thư mục cục bộ** trên server để không làm gián đoạn luồng nộp CV hoặc cập nhật hồ sơ.

### 2.3. Hồ sơ Ứng viên & Xuất CV PDF (`profile/*`)
- **Mã nguồn liên quan**:
  - Các module con trong `backend/src/modules/profile/`: `educations`, `courses`, `health`, `languages`, `projects`, `work-experiences`, `other-info`.
  - Module CV: `backend/src/modules/profile/cv/cv.service.ts`, `cv-html.template.ts`, `cv.controller.ts`.
- **[CẦN HIỂU]** **Quy trình xuất PDF bằng Puppeteer**:
  1. Người dùng chọn mẫu/dữ liệu CV tại `/cv`.
  2. Backend lấy toàn bộ dữ liệu từ các bảng `profile/*` đổ vào template HTML (`cv-html.template.ts`).
  3. **Puppeteer** (trình duyệt Chromium chạy ngầm headless) render trang HTML đó thành file **PDF** chuẩn bố cục và trả về cho người dùng tải xuống hoặc chia sẻ qua link.

### 2.4. Chatbot AI (`chatbot/`)
- **Mã nguồn liên quan**:
  - Flask: `chatbot/app/routes/chat.py`, `chatbot/app/services/llm.py`, `job_search.py`, `extractor.py`, `jd_parser.py`.
  - NestJS: module `chatbot` gọi sang Flask và lưu/xóa lịch sử trong collection `chat_messages`.
  - Test: `chatbot/tests/test_chatbot.py` (**5 test**).
- **[CẦN THUỘC]** **Stack công nghệ**: **Flask** + **Groq API** (mô hình `llama-3.3-70b-versatile`) + **PyMongo**.
- **[CẦN HIỂU]** **Luồng xử lý một câu hỏi**:
  1. Ứng viên nhắn tin tại `/chatbot` (Frontend) → gửi lên NestJS Backend.
  2. NestJS lưu tin nhắn user vào `chat_messages` và gọi API sang **Flask**.
  3. Flask dùng `extractor.py` trích xuất ý định/từ khóa (kỹ năng, địa điểm, mức lương...), dùng `job_search.py` truy vấn việc làm phù hợp từ MongoDB qua **PyMongo**.
  4. Flask đưa ngữ cảnh việc làm + câu hỏi vào **Groq (`llama-3.3-70b-versatile`)** để sinh câu trả lời tự nhiên, trả về NestJS → lưu câu trả lời vào `chat_messages` → hiển thị lên Frontend.

### 2.5. Crawler & Phân tích Thị trường (`crawler/`)
- **Mã nguồn liên quan**:
  - Thư mục `crawler/` (Scrapy spiders, pipeline phân loại & thống kê).
  - Test: `crawler/tests` (**4 test**).
  - Backend API: `scraped-jobs`, `market-insights`.
  - Frontend: `/market-insights`.
- **[CẦN THUỘC]** **3 nguồn cào dữ liệu bằng Scrapy**: **TopDev**, **Remotive**, **Arbeitnow**.
- **[CẦN THUỘC]** **Con số thống kê**: **310 tin** tuyển dụng (cần nhớ để đối chiếu với báo cáo).
- **[CẦN HIỂU]** **Phân loại ngành nghề bằng TF-IDF + Cosine Similarity**:
  - **TF-IDF**: Chuyển tiêu đề và mô tả công việc thành vector trọng số từ khóa (từ xuất hiện nhiều trong tin đó nhưng ít xuất hiện ở các tin khác sẽ có trọng số cao).
  - **Cosine Similarity**: Tính góc (độ tương đồng) giữa vector của tin tuyển dụng với vector đặc trưng của từng ngành nghề → gán tin vào ngành có độ tương đồng cao nhất.
- **[CẦN THUỘC] + [CẦN HIỂU]** **Phân tích xu hướng & Lương**:
  - So sánh số lượng tin theo **hai kỳ 14 ngày** (14 ngày gần nhất so với 14 ngày trước đó) để tính tỷ lệ tăng/giảm nhu cầu tuyển dụng.
  - Tính **lương trung bình (mean)** và **lương trung vị (median)** (lương trung vị giúp tránh bị lệch bởi các tin lương quá cao hoặc quá thấp bất thường).

### 2.6. Frontend & Đa ngôn ngữ (`frontend/`)
- **[CẦN THUỘC]** **Các trang Xác thực**: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`.
- **[CẦN THUỘC]** **Các trang Ứng viên**: `/jobs`, `/companies`, `/recommended`, `/cv`, `/applied`, `/saved`, `/chatbot`, `/market-insights`.
- **[CẦN HIỂU]** **Đa ngôn ngữ (`LanguageProvider`)**:
  - Dùng React Context (`LanguageProvider`) bọc toàn bộ ứng dụng, lưu trạng thái ngôn ngữ (`vi` / `en`) để chuyển đổi tức thì giao diện giữa tiếng Việt và tiếng Anh.

---

## PHẦN 3: CÂU HỎI HỘI ĐỒNG THƯỜNG HỎI & CÁCH TRẢ LỜI NHANH

1. **Tại sao lại dùng Elasticsearch mà không tìm trực tiếp trên MongoDB?**
   - *Trả lời*: Elasticsearch hỗ trợ tìm kiếm toàn văn (full-text search) nhanh hơn và có analyzer `vn_folding` xử lý tốt tiếng Việt có dấu/không dấu. Tuy nhiên, để hệ thống ổn định, nhóm vẫn thiết kế cơ chế fallback tự động về MongoDB nếu Elasticsearch lỗi hoặc chậm quá **1,5 giây**.
2. **Tại sao xuất CV lại dùng Puppeteer?**
   - *Trả lời*: Puppeteer dùng nhân Chromium để render trực tiếp HTML/CSS thành PDF, giúp giao diện CV xuất ra giống hệt bản xem trước trên web, dễ căn chỉnh bố cục hơn so với vẽ PDF thủ công bằng code.
3. **Crawler phân loại ngành nghề như thế nào?**
   - *Trả lời*: Dùng **TF-IDF** để trích xuất đặc trưng văn bản từ tiêu đề/mô tả tin tuyển dụng và dùng **Cosine Similarity** để so khớp với từ khóa các ngành nghề.
4. **Hệ thống đã deploy lên server thật chưa?**
   - *Trả lời*: Chưa. Phần triển khai production ở mục 3.2.5 là thiết kế đề xuất; hiện tại hệ thống chạy đóng gói qua Docker Compose phục vụ kiểm thử và demo.
