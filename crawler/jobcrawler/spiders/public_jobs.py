import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path

import scrapy
from dotenv import load_dotenv

from analytics.industry_classifier import classify_industry
from ..items import ScrapedJobItem

_CRAWLER_DIR = Path(__file__).resolve().parents[2]
load_dotenv(_CRAWLER_DIR.parent / ".env")
load_dotenv(_CRAWLER_DIR / ".env", override=True)

USD_TO_VND = 25_000

COMMON_SKILLS = [
    "Python",
    "TypeScript",
    "JavaScript",
    "NestJS",
    "Next.js",
    "NodeJS",
    "React",
    "Java",
    "Spring",
    "PHP",
    "Laravel",
    "Go",
    "C#",
    ".NET",
    "MongoDB",
    "PostgreSQL",
    "MySQL",
    "Elasticsearch",
    "Docker",
    "Kubernetes",
    "Redis",
    "AWS",
    "Scrapy",
    "Flask",
    "UI/UX",
    "Figma",
    "Marketing",
    "SEO",
    "Excel",
]


def parse_salary_vnd(raw: str | None) -> tuple[int | None, int | None]:
    """Chuẩn hóa chuỗi mức lương tiếng Việt/USD về khoảng (salaryMin, salaryMax) theo VND."""
    if not raw:
        return None, None

    text = raw.strip().lower()
    if any(k in text for k in ("thỏa thuận", "thoa thuan", "cạnh tranh", "canh tranh", "negotiable")):
        return None, None

    cleaned = text.replace(",", "").replace(".", "")
    numbers = [int(n) for n in re.findall(r"\d+", cleaned)]
    if not numbers:
        return None, None

    if "usd" in text or "$" in text:
        multiplier = USD_TO_VND
    elif "triệu" in text or "trieu" in text or re.search(r"\btr\b", text):
        multiplier = 1_000_000
    else:
        multiplier = 1 if numbers[0] >= 1_000_000 else 1_000_000

    vals = [n * multiplier for n in numbers[:2]]
    if len(vals) >= 2:
        low, high = min(vals[0], vals[1]), max(vals[0], vals[1])
        return low, high

    single = vals[0]
    if any(k in text for k in ("tới", "toi", "đến", "den", "up to", "max")):
        return None, single
    return single, None


def extract_skills_from_text(text: str | None) -> list[str]:
    if not text:
        return []
    lowered = text.lower()
    found = []
    for skill in COMMON_SKILLS:
        pattern = r"(?<!\w)" + re.escape(skill.lower()) + r"(?!\w)"
        if re.search(pattern, lowered):
            found.append(skill)
    return found


def parse_posted_at(raw: str | None) -> datetime | None:
    if not raw:
        return None
    try:
        dt = datetime.fromisoformat(raw.strip().replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return None


class PublicJobsSpider(scrapy.Spider):
    """Spider thu thập tin tuyển dụng công khai (Public JSON APIs + Schema.org JobPosting + CSS fallback)."""

    name = "public_jobs"

    DEFAULT_API_FEEDS = [
        "https://api.topdev.vn/td/v2/jobs?fields%5Bjob%5D=id,title,skills_str,job_types_str,salary,published,detail_url,company,addresses&page=1&limit=40",
        "https://remotive.com/api/remote-jobs?limit=40",
        "https://www.arbeitnow.com/api/job-board-api?page=1",
    ]

    def start_requests(self):
        env_urls = [u.strip() for u in os.getenv("START_URLS", "").split(",") if u.strip()]
        urls = env_urls or self.DEFAULT_API_FEEDS
        for url in urls:
            if "api.topdev.vn" in url:
                yield scrapy.Request(url, callback=self.parse_topdev_api, dont_filter=True)
            elif "remotive.com/api/remote-jobs" in url:
                yield scrapy.Request(url, callback=self.parse_remotive_api, dont_filter=True)
            elif "arbeitnow.com/api/job-board-api" in url:
                yield scrapy.Request(url, callback=self.parse_arbeitnow_api, dont_filter=True)
            else:
                yield scrapy.Request(url, callback=self.parse_list)

    def parse_topdev_api(self, response):
        payload = json.loads(response.text)
        for row in payload.get("data") or []:
            title = str(row.get("title") or "").strip()
            url = str(row.get("detail_url") or "").strip()
            if not title or not url:
                continue
            skills = [s.strip() for s in str(row.get("skills_str") or "").split(",") if s.strip()]
            if not skills:
                skills = extract_skills_from_text(title)
            sal = row.get("salary") or {}
            sal_min = sal.get("min_filter") if isinstance(sal, dict) else None
            sal_max = sal.get("max_filter") if isinstance(sal, dict) else None
            pub_date = (row.get("published") or {}).get("date") if isinstance(row.get("published"), dict) else None
            posted_at = None
            if isinstance(pub_date, str):
                m = re.match(r"^(\d{2})-(\d{2})-(\d{4})$", pub_date.strip())
                if m:
                    posted_at = datetime(int(m.group(3)), int(m.group(2)), int(m.group(1)), tzinfo=timezone.utc)
            item = ScrapedJobItem()
            item["source"] = "topdev.vn"
            item["sourceUrl"] = url
            item["title"] = title
            item["company"] = str((row.get("company") or {}).get("display_name") or "").strip()
            item["location"] = str((row.get("addresses") or {}).get("address_region_list") or "Việt Nam").strip()
            item["salaryMin"] = int(sal_min) if isinstance(sal_min, (int, float)) and sal_min > 0 else None
            item["salaryMax"] = int(sal_max) if isinstance(sal_max, (int, float)) and sal_max > 0 else None
            item["skills"] = skills
            item["category"] = classify_industry(title, "", skills)[0]
            item["postedAt"] = posted_at
            yield item

    def parse_remotive_api(self, response):
        payload = json.loads(response.text)
        for row in payload.get("jobs") or []:
            title = str(row.get("title") or "").strip()
            url = str(row.get("url") or "").strip()
            if not title or not url:
                continue
            skills = [str(t).strip() for t in (row.get("tags") or []) if str(t).strip()][:8] or extract_skills_from_text(title)
            sal_min, sal_max = parse_salary_vnd(str(row.get("salary") or ""))
            raw_cat = str(row.get("category") or "")
            item = ScrapedJobItem()
            item["source"] = "remotive.com"
            item["sourceUrl"] = url
            item["title"] = title
            item["company"] = str(row.get("company_name") or "").strip()
            item["location"] = str(row.get("candidate_required_location") or "Remote").strip()
            item["salaryMin"] = sal_min
            item["salaryMax"] = sal_max
            item["skills"] = skills
            item["category"] = classify_industry(title, raw_cat, skills)[0]
            item["postedAt"] = parse_posted_at(row.get("publication_date"))
            yield item

    def parse_arbeitnow_api(self, response):
        payload = json.loads(response.text)
        for row in payload.get("data") or []:
            title = str(row.get("title") or "").strip()
            url = str(row.get("url") or "").strip()
            if not title or not url:
                continue
            tags = [str(t).strip() for t in (row.get("tags") or []) if str(t).strip()]
            skills = extract_skills_from_text(title) or tags[:5]
            ts = row.get("created_at")
            posted_at = datetime.fromtimestamp(ts, tz=timezone.utc) if isinstance(ts, (int, float)) else None
            item = ScrapedJobItem()
            item["source"] = "arbeitnow.com"
            item["sourceUrl"] = url
            item["title"] = title
            item["company"] = str(row.get("company_name") or "").strip()
            item["location"] = str(row.get("location") or "Remote").strip()
            item["salaryMin"] = None
            item["salaryMax"] = None
            item["skills"] = skills
            item["category"] = classify_industry(title, " ".join(tags), skills)[0]
            item["postedAt"] = posted_at
            yield item

    def parse_list(self, response):
        links = response.css("a.job-link::attr(href), a[href*='/job']::attr(href)").getall()
        for href in links:
            yield response.follow(href, callback=self.parse_job)

        next_page = response.css("a[rel='next']::attr(href), a.next::attr(href)").get()
        if next_page:
            yield response.follow(next_page, callback=self.parse_list)

    def _extract_json_ld_job(self, response) -> dict | None:
        for raw in response.css("script[type='application/ld+json']::text").getall():
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                continue
            candidates = data if isinstance(data, list) else [data]
            for obj in candidates:
                if isinstance(obj, dict) and obj.get("@type") == "JobPosting":
                    return obj
        return None

    def parse_job(self, response):
        item = ScrapedJobItem()
        item["source"] = response.url.split("/")[2]
        item["sourceUrl"] = response.url

        ld = self._extract_json_ld_job(response)
        if ld:
            item["title"] = str(ld.get("title") or "").strip()
            org = ld.get("hiringOrganization") or {}
            item["company"] = str(org.get("name") or "").strip() if isinstance(org, dict) else ""
            loc = ld.get("jobLocation") or {}
            if isinstance(loc, list) and loc:
                loc = loc[0]
            addr = loc.get("address") if isinstance(loc, dict) else {}
            item["location"] = (
                str(addr.get("addressLocality") or addr.get("addressRegion") or "").strip()
                if isinstance(addr, dict)
                else ""
            )
            base_sal = ld.get("baseSalary") or {}
            sal_val = base_sal.get("value") if isinstance(base_sal, dict) else {}
            if isinstance(sal_val, dict):
                item["salaryMin"] = sal_val.get("minValue")
                item["salaryMax"] = sal_val.get("maxValue")
            else:
                item["salaryMin"], item["salaryMax"] = parse_salary_vnd(str(sal_val or ""))
            desc = str(ld.get("description") or "")
            raw_cat = str(ld.get("occupationalCategory") or "")
            item["skills"] = extract_skills_from_text(f"{item['title']} {desc}")
            item["category"] = classify_industry(item["title"], raw_cat, item["skills"])[0]
            item["postedAt"] = parse_posted_at(ld.get("datePosted"))
            yield item
            return

        title = response.css("h1::text").get(default="").strip()
        company = response.css(".company-name::text, [data-company]::text").get(default="").strip()
        location = response.css(".location::text, [data-location]::text").get(default="").strip()
        salary_raw = response.css(".salary::text, [data-salary]::text").get(default="").strip()
        tags = [t.strip() for t in response.css(".skill-tag::text, .tag::text").getall() if t.strip()]
        body_text = " ".join(response.css("body ::text").getall())

        sal_min, sal_max = parse_salary_vnd(salary_raw)
        item["title"] = title
        item["company"] = company
        item["location"] = location
        item["salaryMin"] = sal_min
        item["salaryMax"] = sal_max
        item["skills"] = tags or extract_skills_from_text(f"{title} {body_text[:2000]}")
        raw_cat = response.css(".category::text").get(default="").strip()
        item["category"] = classify_industry(title, raw_cat, item["skills"])[0]
        item["postedAt"] = parse_posted_at(response.css("time::attr(datetime)").get())
        yield item
