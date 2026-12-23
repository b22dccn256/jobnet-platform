# Chatbot Service

Dịch vụ AI Chatbot cho nền tảng **JobNet**, xây dựng bằng **Flask**, kết nối **MongoDB** và **Groq API** (tương thích OpenAI SDK) để hỗ trợ tìm kiếm việc làm, tư vấn nghề nghiệp, thống kê thị trường lương và bóc tách JD tự động.

## Tính năng chính

- **`POST /chat`**: Phân tích ý định người dùng (tìm việc, hỏi lương/thị trường, tư vấn nghề nghiệp), trích xuất bộ lọc tìm kiếm việc làm từ MongoDB và sinh câu trả lời bằng LLM.
- **`POST /parse-jd`**: Nhận file JD (`.pdf`, `.docx`, `.txt`, `.md`, tối đa 5MB) hoặc văn bản thô, bóc tách thành dữ liệu JSON có cấu trúc phục vụ form đăng tin tuyển dụng.

## Cấu trúc thư mục

```text
chatbot/
├── app/
│   ├── __init__.py
│   ├── config.py          # Cấu hình biến môi trường (MongoDB, Groq)
│   ├── routes/
│   │   └── chat.py        # Endpoints /chat và /parse-jd
│   └── services/
│       ├── extractor.py   # Trích xuất intent & filter từ hội thoại
│       ├── jd_parser.py   # Đọc file JD & bóc tách thông tin
│       ├── job_search.py  # Truy vấn việc làm & tổng hợp thị trường
│       └── llm.py         # Gọi Groq/OpenAI API sinh phản hồi
├── tests/
│   └── test_chatbot.py
├── Dockerfile
├── requirements.txt
└── run.py
```

## Yêu cầu & Biến môi trường

Cấu hình trong file `.env` ở thư mục gốc dự án (hoặc truyền trực tiếp qua biến môi trường):

| Biến | Mặc định | Mô tả |
| --- | --- | --- |
| `MONGO_URI` | `mongodb://localhost:27017/jobnet` | Chuỗi kết nối MongoDB |
| `GROQ_API_KEY` | `""` | API key của Groq |
| `GROQ_BASE_URL` | `https://api.groq.com/openai/v1` | Base URL cho OpenAI-compatible client |
| `GROQ_MODEL` | `llama-3.3-70b-versatile` | Tên model LLM sử dụng |
| `CHATBOT_PORT` / `PORT` | `8000` | Cổng chạy server |

## Hướng dẫn chạy

### 1. Chạy local

```bash
cd chatbot
python -m venv .venv
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r requirements.txt
python run.py
```

Server mặc định chạy tại `http://0.0.0.0:8000`.

### 2. Chạy bằng Docker

```bash
docker build -t jobnet-chatbot ./chatbot
docker run -p 8000:8000 --env-file .env jobnet-chatbot
```

### 3. Chạy test

```bash
cd chatbot
pytest
```
