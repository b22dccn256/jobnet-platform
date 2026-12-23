# Tài liệu Ôn tập Bảo vệ Đồ án Tốt nghiệp – Nhóm 7 (JobNet)

> **Quy ước ghi chú khi học:**
> - **[CẦN THUỘC]**: Các con số, tên công nghệ/mô hình, endpoint, tiêu chí, hoặc các điểm đã thống nhất giữa 2 thành viên (hội đồng hay hỏi trực diện).
> - **[CẦN HIỂU]**: Luồng hoạt động, kiến trúc, cơ chế fallback/xử lý lỗi, và lý do lựa chọn phương pháp (để trả lời các câu hỏi "tại sao", "hoạt động như thế nào").

---

## PHẦN 1: NỘI DUNG CẢ 2 THÀNH VIÊN PHẢI NẮM RÕ

### 1.1. Thông tin chung & Các điểm đã thống nhất
- **[CẦN THUỘC]** **Tên đề tài**: Xây dựng hệ thống hỗ trợ tìm kiếm việc làm trực tuyến (**JobNet**) – Nhóm 7.
- **[CẦN THUỘC]** **Thành viên & Tỷ lệ đóng góp**:
  - Nguyễn Mạnh Tuấn – `B22DCCN760` (Nhóm trưởng) – **50%**.
  - Nguyễn Duy Hà – `B22DCCN256` – **50%**.
- **[CẦN THUỘC]** **Trạng thái triển khai thực tế (Production)**:
  - Phần triển khai lên môi trường thực tế ở **mục 3.2.5** của báo cáo là **thiết kế đề xuất**, hệ thống hiện **chưa vận hành trên máy chủ thật**.
- **[CẦN THUỘC]** **Dịch vụ Email**: Dùng chung **SMTP** (có cơ chế dự phòng ghi log ra console khi chưa cấu hình/lỗi).
- **[CẦN THUỘC]** **Cấu hình mô hình Chatbot**: Thống nhất dùng `llama-3.3-70b-versatile` theo báo cáo (nếu cấu hình thực tế khác thì phải sửa báo cáo cho khớp trước khi demo).

### 1.2. Các điểm tích hợp chéo giữa Tuấn và Hà
- **[CẦN HIỂU]** **Việc làm gợi ý cho ứng viên (`/recommended`)**:
  - Tuấn viết hàm chấm điểm dùng chung (trong module `recommendation`).
  - Hà gọi hàm này từ backend để tính điểm phù hợp và hiển thị danh sách việc làm gợi ý lên trang `/recommended`.
- **[CẦN HIỂU]** **Sinh thông báo (`notifications`)**:
  - Hà xây dựng service `notifications`.
  - Tuấn gọi service này khi phát sinh sự kiện từ luồng NTD/Admin: có đơn ứng tuyển mới, đổi trạng thái hồ sơ, hoặc có kết quả kiểm duyệt tin.
- **[CẦN HIỂU]** **Trang khách & Đa ngôn ngữ (`LanguageProvider`)**:
  - Hà xây dựng `LanguageProvider` (song ngữ Việt/Anh) và các trang công khai dành cho khách.
  - Tuấn hỗ trợ giao diện khách khi cần và tự bổ sung bản dịch Việt/Anh cho các màn hình `employer` và `admin`.
- **[CẦN THUỘC]** **Phạm vi Unit Test**:
  - Tuấn phụ trách: `phase1`, `phase3`.
  - Hà phụ trách: `phase2`, `phase4` và test Python (`chatbot/tests` gồm **5 test**, `crawler/tests` gồm **4 test**).

### 1.3. Phần kế thừa và phần tự mở rộng (so với đồ án nhóm 5)
- **[CẦN THUỘC]** **Phần kế thừa**:
  - Bảng **9 tiêu chí** chấm điểm.
  - Ngưỡng phân loại.
- **[CẦN THUỘC] + [CẦN HIỂU]** **Phần tự mở rộng**:
  - Tùy chỉnh trọng số cho **gói Pro**.
  - Chuẩn hóa tổng điểm **105** (sử dụng phương pháp **chuẩn hóa phần dư lớn nhất**).
  - **[CẦN HIỂU]** Giải thích được lý do lựa chọn phương pháp chuẩn hóa và trọng số này khi hội đồng hỏi.

### 1.4. Kiến thức chéo cơ bản của thành viên còn lại
- **Hà cần nắm phần của Tuấn (mức cơ bản)**:
  - **[CẦN THUỘC]** Thuật toán chấm điểm **9 tiêu chí**, tổng **105 điểm**, có tùy chỉnh trọng số gói Pro.
  - **[CẦN HIỂU]** Luồng **kiểm duyệt tin tuyển dụng** của Admin (`/admin/jobs-moderation`).
  - **[CẦN HIỂU] + [CẦN THUỘC]** Luồng **thanh toán VNPay Sandbox**: ký **HMAC-SHA512**, xử lý **Return URL** và **IPN**, đối chiếu số tiền, đảm bảo **không kích hoạt lặp** gói dịch vụ.
- **Tuấn cần nắm phần của Hà (mức cơ bản)**:
  - **[CẦN HIỂU]** Luồng hoạt động **Chatbot AI** (Flask + Groq + PyMongo).
  - **[CẦN HIỂU]** Cách phân loại ngành nghề bằng **TF-IDF và Cosine**.
  - **[CẦN THUỘC]** Phân tích **xu hướng** theo **hai kỳ 14 ngày** và con số thống kê **310 tin**.

---

## PHẦN 2: NỘI DUNG CHI TIẾT CỦA RIÊNG HÀ PHẢI NẮM

### 2.1. Phân tích, thiết kế & Cơ sở dữ liệu
- **[CẦN HIỂU]** Đặc tả yêu cầu cho 2 luồng chính: **Ứng viên** và **Chatbot AI**.
- **[CẦN THUỘC] + [CẦN HIỂU]** Thiết kế CSDL MongoDB cho các nhóm thực thể phụ trách:
  - Nhóm hồ sơ/CV (`profile/*`: học vấn, khóa học, sức khỏe, ngoại ngữ, dự án, kinh nghiệm, thông tin khác).
  - Nhóm tương tác ứng viên: lưu việc làm (`job-likes`), theo dõi công ty (`company-follows`), nộp và theo dõi đơn (`applications`).
  - Nhóm thông báo (`notifications`).
  - Nhóm lịch sử hội thoại (`chat_messages`).
  - Nhóm dữ liệu cào (`scraped-jobs`) và phân tích thị trường (`market-insights`).

### 2.2. Hạ tầng Tìm kiếm, Lưu trữ & AI/Data
- **Elasticsearch (`search`)**:
  - **[CẦN THUỘC]** Sử dụng analyzer `vn_folding` (hỗ trợ tìm kiếm tiếng Việt không dấu/có dấu) và chức năng gợi ý tìm kiếm.
  - **[CẦN THUỘC] + [CẦN HIỂU]** Cơ chế **Fallback**: Tự động chuyển sang truy vấn **MongoDB** khi Elasticsearch gặp lỗi hoặc thời gian phản hồi vượt quá **1,5 giây**.
- **Lưu trữ (`storage`)**:
  - **[CẦN THUỘC]** Dùng **MinIO** để lưu trữ file CV, ảnh đại diện, ảnh công ty.
  - **[CẦN HIỂU]** Cơ chế dự phòng: Tự động chuyển sang **lưu cục bộ** nếu MinIO không khả dụng.
- **Chatbot AI (`chatbot/`)**:
  - **[CẦN THUỘC]** Công nghệ: **Flask** + **Groq** (mô hình `llama-3.3-70b-versatile`) + **PyMongo**.
  - **[CẦN HIỂU]** Luồng xử lý: NestJS nhận request từ frontend → gọi sang Flask → Flask xử lý với Groq/PyMongo → NestJS lưu/xóa lịch sử vào `chat_messages`.
- **Crawler & Phân tích dữ liệu (`crawler/`)**:
  - **[CẦN THUỘC]** Dùng **Scrapy** để cào dữ liệu từ **3 nguồn**: **TopDev**, **Remotive**, **Arbeitnow**.
  - **[CẦN HIỂU]** Phân loại ngành nghề: Dùng **TF-IDF** để vector hóa văn bản tin tuyển dụng và **Cosine Similarity** để đo độ tương đồng và gán nhãn ngành.
  - **[CẦN THUỘC] + [CẦN HIỂU]** Phân tích thị trường:
    - So sánh xu hướng theo **hai kỳ 14 ngày**.
    - Tính toán **lương trung bình** và **lương trung vị**.

### 2.3. Backend API (NestJS)
- **`profile/*`**:
  - **[CẦN HIỂU]** Quản lý đầy đủ thông tin hồ sơ ứng viên (học vấn, khóa học, sức khỏe, ngoại ngữ, dự án, kinh nghiệm, thông tin khác).
  - **[CẦN THUỘC] + [CẦN HIỂU]** Tạo CV, xuất file **PDF bằng Puppeteer**, và tính năng chia sẻ CV.
- **Tương tác ứng viên**:
  - **[CẦN HIỂU]** `applications` (phía ứng viên): nộp hồ sơ và theo dõi trạng thái hồ sơ đã nộp.
  - **[CẦN HIỂU]** `job-likes` (lưu/bỏ lưu việc làm) và `company-follows` (theo dõi/hủy theo dõi công ty).
- **`notifications`**:
  - **[CẦN THUỘC]** Thông báo trong ứng dụng dùng cơ chế **polling mỗi 30 giây**.
  - **[CẦN THUỘC]** Cron job gửi email việc làm mới vào lúc **8 giờ sáng** hằng ngày (gọi sang dịch vụ mail SMTP của Tuấn).
- **Việc làm gợi ý (`/recommended`)**:
  - **[CẦN HIỂU]** Gọi hàm chấm điểm dùng chung của Tuấn để tính độ phù hợp giữa hồ sơ ứng viên và tin tuyển dụng, trả về danh sách gợi ý.
- **`chatbot`, `scraped-jobs`, `market-insights`**:
  - **[CẦN HIỂU]** Các endpoint kết nối với service Flask (Chatbot), trả dữ liệu việc làm đã cào và dữ liệu thống kê thị trường.

### 2.4. Frontend (Next.js / Ant Design)
- **[CẦN THUỘC]** **Các route Xác thực**:
  - `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`.
- **[CẦN THUỘC]** **Các route Ứng viên**:
  - `/jobs` (tìm kiếm việc làm), `/companies` (danh sách công ty), `/recommended` (việc làm gợi ý), `/cv` (tạo/quản lý/xuất CV), `/applied` (việc đã nộp), `/saved` (việc đã lưu), `/chatbot` (trợ lý AI), `/market-insights` (xu hướng thị trường).
- **[CẦN HIỂU]** **Đa ngôn ngữ & Trang khách**:
  - Cách hoạt động của `LanguageProvider` (chuyển đổi Việt/Anh toàn cục).
  - Các trang công khai dành cho khách: trang chủ, chi tiết tin tuyển dụng, danh sách công ty.

### 2.5. Kiểm thử, Báo cáo & Demo
- **[CẦN THUỘC]** **Số liệu kiểm thử**:
  - Unit test NestJS: `phase2`, `phase4`.
  - Test Python: `chatbot/tests` (**5 test**), `crawler/tests` (**4 test**).
- **[CẦN HIỂU]** **Kịch bản Demo**: Nắm chắc luồng thao tác mượt mà cho phần **Ứng viên** (tìm kiếm, lọc, xem chi tiết, nộp đơn, tạo & xuất PDF CV, nhận gợi ý `/recommended`) và **Chatbot AI**.

---

## PHẦN 3: CHECKLIST ÔN TẬP NHANH TRƯỚC GIỜ BẢO VỆ

- [ ] Thuộc tên mô hình Chatbot (`llama-3.3-70b-versatile`) và 3 nguồn cào dữ liệu (`TopDev`, `Remotive`, `Arbeitnow`).
- [ ] Thuộc các con số: **9 tiêu chí**, **105 điểm**, **1,5 giây** (fallback Elasticsearch), **30 giây** (polling thông báo), **8 giờ sáng** (cron email), **14 ngày** (xu hướng), **310 tin**, **5 test** chatbot, **4 test** crawler.
- [ ] Giải thích trôi chảy cơ chế fallback của Elasticsearch → MongoDB và MinIO → lưu cục bộ.
- [ ] Giải thích được cách hoạt động của TF-IDF + Cosine trong phân loại ngành và Puppeteer trong xuất PDF CV.
- [ ] Nắm rõ phần kế thừa vs phần tự mở rộng so với nhóm 5 (trọng số gói Pro, chuẩn hóa phần dư lớn nhất).
- [ ] Nắm được ở mức cơ bản luồng VNPay Sandbox (HMAC-SHA512, Return URL, IPN) và kiểm duyệt tin của Tuấn.
