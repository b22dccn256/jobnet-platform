import os
import sys
import types
import unittest

CRAWLER_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if CRAWLER_ROOT not in sys.path:
    sys.path.insert(0, CRAWLER_ROOT)

# Allow pure helper tests to run without requiring Scrapy/dotenv/pymongo installed globally.
if "dotenv" not in sys.modules:
    fake_dotenv = types.ModuleType("dotenv")
    fake_dotenv.load_dotenv = lambda *args, **kwargs: None
    sys.modules["dotenv"] = fake_dotenv

if "scrapy" not in sys.modules:
    fake_scrapy = types.ModuleType("scrapy")

    class _DummySpider:
        pass

    class _DummyItem(dict):
        pass

    fake_scrapy.Spider = _DummySpider
    fake_scrapy.Item = _DummyItem
    fake_scrapy.Field = lambda *args, **kwargs: None
    sys.modules["scrapy"] = fake_scrapy

from analytics.industry_classifier import (  # noqa: E402
    classify_industry,
    compute_industry_trends,
    compute_industry_trends_with_window,
)
from jobcrawler.spiders.public_jobs import (  # noqa: E402
    extract_skills_from_text,
    parse_posted_at,
    parse_salary_vnd,
)


class CrawlerHelpersTest(unittest.TestCase):
    def test_parse_salary_vnd_variants(self):
        self.assertEqual(parse_salary_vnd("15 - 25 triệu"), (15_000_000, 25_000_000))
        self.assertEqual(parse_salary_vnd("Tới 30tr"), (None, 30_000_000))
        self.assertEqual(parse_salary_vnd("1000 - 1500 USD"), (25_000_000, 37_500_000))
        self.assertEqual(parse_salary_vnd("Thỏa thuận"), (None, None))

    def test_extract_skills_and_dates(self):
        skills = extract_skills_from_text("Yêu cầu Python, Flask, Docker và MongoDB")
        self.assertEqual(skills, ["Python", "MongoDB", "Docker", "Flask"])
        self.assertIsNotNone(parse_posted_at("2026-11-23T10:00:00Z"))
        self.assertIsNone(parse_posted_at("invalid-date"))

    def test_tfidf_industry_classifier_and_trends(self):
        cat_it, conf_it = classify_industry("Senior Backend NestJS Developer", "", ["TypeScript", "Docker"])
        self.assertEqual(cat_it, "Công nghệ thông tin & Phần mềm")
        self.assertGreater(conf_it, 0.05)

        cat_fin, _ = classify_industry("Trưởng Phòng Tài Chính Kế Toán", "Accounting", [])
        self.assertEqual(cat_fin, "Tài chính, Kế toán & Kiểm toán")

        cat_eng, _ = classify_industry("Chuyên Viên Thiết Kế Cầu Đường", "", [])
        self.assertEqual(cat_eng, "Kỹ thuật, Xây dựng & Chuỗi cung ứng")

        trends, sources = compute_industry_trends([
            {"title": "Backend Dev", "category": cat_it, "skills": ["NestJS"], "source": "topdev.vn", "postedAt": "2026-11-25T00:00:00Z"},
            {"title": "Frontend Dev", "category": cat_it, "skills": ["React"], "source": "remotive.com", "postedAt": "2026-11-29T00:00:00Z"},
            {"title": "Kế toán trưởng", "category": cat_fin, "skills": [], "source": "topdev.vn", "postedAt": "2026-11-29T00:00:00Z"},
        ])
        self.assertEqual(trends[0]["category"], "Công nghệ thông tin & Phần mềm")
        self.assertEqual(trends[0]["count"], 2)
        self.assertEqual(round(sum(t["sharePercent"] for t in trends), 1), 100.0)
        self.assertEqual(sources[0]["source"], "topdev.vn")
        self.assertEqual(sources[0]["count"], 2)
        # Chỉ có 3 mẫu -> chưa đủ dữ liệu so sánh 14 ngày
        self.assertEqual(trends[0]["trend"], "insufficient")
        self.assertIsNone(trends[0]["shareDelta"])
        self.assertIsNone(trends[0]["growthPercent"])

    def test_14d_share_delta_and_insufficient_guard(self):
        jobs = []
        # Kỳ trước (14 ngày trước): 10 tin (5 IT = 50%, 5 Sales = 50%)
        for i in range(5):
            jobs.append({"title": "Backend Engineer", "skills": ["TypeScript"], "postedAt": f"2026-11-{10 + (i % 5):02d}T00:00:00Z"})
            jobs.append({"title": "B2B Sales Executive", "skills": ["Sales"], "postedAt": f"2026-11-{10 + (i % 5):02d}T00:00:00Z"})
        # Kỳ hiện tại (14 ngày gần nhất): 20 tin (8 IT = 40% -> -10 đ%, 12 Sales = 60% -> +10 đ%)
        for i in range(8):
            jobs.append({"title": "Frontend React Developer", "skills": ["React"], "postedAt": f"2026-11-{24 + (i % 5):02d}T00:00:00Z"})
        for i in range(12):
            jobs.append({"title": "Account Manager Sales", "skills": ["CRM"], "postedAt": f"2026-11-{24 + (i % 5):02d}T00:00:00Z"})

        trends, _, window = compute_industry_trends_with_window(jobs)
        self.assertIsNotNone(window)
        self.assertTrue(window["hasEnoughData"])
        self.assertEqual(window["previousTotal"], 10)
        self.assertEqual(window["currentTotal"], 20)

        by_cat = {t["category"]: t for t in trends}
        self.assertEqual(by_cat["Kinh doanh & Bán hàng"]["trend"], "rising")
        self.assertEqual(by_cat["Kinh doanh & Bán hàng"]["shareDelta"], 10.0)
        self.assertEqual(by_cat["Công nghệ thông tin & Phần mềm"]["trend"], "cooling")
        self.assertEqual(by_cat["Công nghệ thông tin & Phần mềm"]["shareDelta"], -10.0)


if __name__ == "__main__":
    unittest.main()
