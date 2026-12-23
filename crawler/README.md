# Crawler & Market Analytics

Module thu thập tin tuyển dụng **công khai** vào collection `scraped_jobs` trên MongoDB bằng **Scrapy**, sau đó tổng hợp dữ liệu (lương trung bình, kỹ năng hot, xu hướng ngành) vào collection `market_insights`.

> **Quy tắc bắt buộc:** Tuân thủ `robots.txt` (`ROBOTSTXT_OBEY = True`), giới hạn tốc độ crawl, không thu thập dữ liệu cá nhân, và kiểm tra điều khoản của trang nguồn trước khi cào.

## Cấu trúc thư mục

```text
crawler/
├── analytics/
│   ├── aggregate.py            # Tổng hợp dữ liệu từ scraped_jobs -> market_insights
│   └── industry_classifier.py  # Phân loại ngành nghề
├── jobcrawler/
│   ├── items.py                # Định nghĩa schema item
│   ├── pipelines.py            # Pipeline lưu dữ liệu vào MongoDB
│   ├── settings.py             # Cấu hình Scrapy
│   └── spiders/
│       └── public_jobs.py      # Spider cào tin tuyển dụng công khai
├── tests/
│   └── test_crawler.py
├── Dockerfile
├── requirements.txt
└── scrapy.cfg
```

## Yêu cầu & Biến môi trường

Điền các biến cần thiết trong file `.env` ở thư mục gốc dự án:

- `MONGO_URI`: Chuỗi kết nối MongoDB (ví dụ: `mongodb://localhost:27017/jobnet`).
- `START_URLS`: Danh sách URL khởi tạo cho spider `public_jobs`.

## Hướng dẫn chạy

### 1. Cài đặt dependencies & chạy local

```bash
cd crawler
pip install -r requirements.txt

# Bước 1: Cào dữ liệu tin tuyển dụng
scrapy crawl public_jobs

# Bước 2: Tổng hợp dữ liệu thị trường
python -m analytics.aggregate
```

### 2. Chạy bằng Docker

```bash
docker build -t jobnet-crawler ./crawler
docker run --env-file .env jobnet-crawler
```

### 3. Chạy test

```bash
cd crawler
pytest
```
