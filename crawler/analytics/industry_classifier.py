"""Phân loại ngành nghề bằng TF-IDF + Cosine Similarity và phân tích xu hướng (Linear Regression)."""
from __future__ import annotations

import math
import re
import unicodedata
from collections import Counter
from datetime import datetime, timezone

INDUSTRY_TAXONOMY: list[tuple[str, list[str]]] = [
    (
        "Công nghệ thông tin & Phần mềm",
        [
            "backend", "frontend", "fullstack", "full stack", "software", "developer", "engineer",
            "lap trinh", "phan mem", "nestjs", "nextjs", "nodejs", "react", "angular", "vue",
            "typescript", "javascript", "java", "spring", "php", "laravel", "golang", "dotnet",
            "csharp", "mobile", "android", "ios", "flutter", "react native", "devops", "cloud",
            "kubernetes", "docker", "aws", "qa", "tester", "kiem thu", "it support", "sysadmin",
            "network", "security", "bao mat", "an toan thong tin", "erp", "sap", "wordpress",
        ],
    ),
    (
        "Dữ liệu & Trí tuệ nhân tạo (AI)",
        [
            "data", "du lieu", "ai", "artificial intelligence", "machine learning", "deep learning",
            "tri tue nhan tao", "llm", "nlp", "computer vision", "data analyst", "data scientist",
            "data engineer", "business intelligence", "power bi", "tableau", "python", "big data",
            "spark", "etl", "analytics", "thong ke", "research scientist",
        ],
    ),
    (
        "Thiết kế & Sáng tạo (UI/UX)",
        [
            "design", "designer", "ui", "ux", "ui ux", "figma", "graphic", "thiet ke", "do hoa",
            "creative", "sang tao", "product design", "illustration", "motion", "video editor",
            "3d", "photoshop", "illustrator", "branding", "art director", "kien truc", "noi that",
        ],
    ),
    (
        "Marketing & Truyền thông",
        [
            "marketing", "digital marketing", "seo", "sem", "content", "copywriter", "social media",
            "facebook ads", "google ads", "tiktok", "pr", "truyen thong", "thuong hieu", "brand",
            "growth", "performance", "ecommerce", "thuong mai dien tu", "livestream", "event",
            "writer", "freelance writer", "content creator",
        ],
    ),
    (
        "Kinh doanh & Bán hàng",
        [
            "sales", "kinh doanh", "ban hang", "business development", "bd", "account executive",
            "account manager", "tu van", "consultant", "cham soc khach hang", "customer service", "customer success",
            "support", "telesales", "b2b", "b2c", "crm", "retail", "filialleiter", "bat dong san", "xuat nhap khau",
        ],
    ),
    (
        "Tài chính, Kế toán & Kiểm toán",
        [
            "finance", "tai chinh", "accounting", "ke toan", "kiem toan", "auditor", "tax", "thue",
            "banking", "ngan hang", "fintech", "credit", "credit analysis", "kreditsachbearbeiter",
            "investment", "dau tu", "financial analyst",
            "thu quy", "cong no", "chief accountant", "ke toan truong",
        ],
    ),
    (
        "Nhân sự, Hành chính & Biên phiên dịch",
        [
            "hr", "human resources", "nhan su", "tuyen dung", "recruiter", "recruitment", "personalmanager", "talent acquisition",
            "c&b", "payroll", "hanh chinh", "admin", "tro ly", "assistant", "van phong",
            "legal", "phap ly", "luat", "interpreter", "translator", "phien dich", "thong dich",
            "korean", "japanese", "chinese", "tieng han", "tieng nhat", "tieng trung",
        ],
    ),
    (
        "Kỹ thuật, Xây dựng & Chuỗi cung ứng",
        [
            "xay dung", "cau duong", "thiet ke cau", "thiet ke xay dung", "bauingenieur", "bauleiter", "hochbau", "elektrotechnik", "projektleiter", "projektsteuerer",
            "co khi", "dien", "dien tu", "tu dong hoa", "ky su",
            "thi cong", "cong trinh", "kien truc su", "giam sat", "vat tu", "mua hang",
            "procurement", "purchasing", "logistics", "supply chain", "chuoi cung ung", "kho van",
            "warehouse", "operations", "san xuat", "manufacturing", "qc", "phong thi nghiem", "qa qc",
        ],
    ),
]


def normalize_vn(text: str | None) -> str:
    if not text:
        return ""
    decomposed = unicodedata.normalize("NFD", str(text).lower())
    no_marks = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    no_marks = no_marks.replace("đ", "d")
    cleaned = re.sub(r"[^a-z0-9\s]", " ", no_marks)
    return re.sub(r"\s+", " ", cleaned).strip()


def _extract_terms(text: str) -> list[str]:
    tokens = [t for t in normalize_vn(text).split(" ") if len(t) >= 2]
    bigrams = [f"{tokens[i]} {tokens[i + 1]}" for i in range(len(tokens) - 1)]
    return tokens + bigrams


def _build_tfidf_model():
    num_docs = len(INDUSTRY_TAXONOMY)
    doc_freq: Counter[str] = Counter()
    doc_tf: list[tuple[str, Counter[str]]] = []

    for label, keywords in INDUSTRY_TAXONOMY:
        counts: Counter[str] = Counter()
        for kw in keywords:
            norm_kw = normalize_vn(kw)
            if norm_kw:
                # Multi-word technical phrases carry stronger domain specificity than single generic words
                counts[norm_kw] += 3 if " " in norm_kw else 2
            for tok in norm_kw.split(" "):
                if len(tok) >= 2:
                    counts[tok] += 1
        for term in counts.keys():
            doc_freq[term] += 1
        doc_tf.append((label, counts))

    idf = {
        term: math.log((1 + num_docs) / (1 + df)) + 1.0
        for term, df in doc_freq.items()
    }

    centroids: list[tuple[str, dict[str, float], float]] = []
    for label, counts in doc_tf:
        vec = {term: tf * idf[term] for term, tf in counts.items()}
        norm = math.sqrt(sum(v * v for v in vec.values())) or 1.0
        centroids.append((label, vec, norm))
    return idf, centroids


_IDF_WEIGHTS, _INDUSTRY_CENTROIDS = _build_tfidf_model()


def classify_industry(title: str = "", raw_category: str = "", skills: list[str] | None = None) -> tuple[str, float]:
    """Phân loại tin tuyển dụng vào 1 trong 8 ngành chuẩn bằng TF-IDF Cosine Similarity."""
    skill_text = " ".join(skills or [])
    combined = f"{raw_category} {raw_category} {title} {skill_text}".strip()
    terms = _extract_terms(combined)
    if not terms:
        return "Ngành nghề khác", 0.0

    q_counts = Counter(terms)
    q_vec: dict[str, float] = {}
    for term, tf in q_counts.items():
        if term in _IDF_WEIGHTS:
            q_vec[term] = (1.0 + math.log(tf)) * _IDF_WEIGHTS[term]

    if not q_vec:
        return "Ngành nghề khác", 0.0

    q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0
    best_label = "Ngành nghề khác"
    best_score = 0.0

    for label, c_vec, c_norm in _INDUSTRY_CENTROIDS:
        dot = sum(w * c_vec.get(term, 0.0) for term, w in q_vec.items())
        sim = dot / (q_norm * c_norm)
        if sim > best_score:
            best_score = sim
            best_label = label

    if best_score < 0.02:
        return "Ngành nghề khác", 0.0
    return best_label, round(best_score, 4)


def linear_regression_slope(values: list[float]) -> float:
    """Tính hệ số góc hồi quy tuyến tính OLS cho chuỗi thời gian."""
    n = len(values)
    if n < 2:
        return 0.0
    x_mean = (n - 1) / 2.0
    y_mean = sum(values) / n
    num = sum((i - x_mean) * (y - y_mean) for i, y in enumerate(values))
    den = sum((i - x_mean) ** 2 for i in range(n))
    return round(num / den, 4) if den > 0 else 0.0


def compute_industry_trends(jobs: list[dict]) -> tuple[list[dict], list[dict]]:
    """Tổng hợp số lượng, tỷ trọng, tốc độ tăng trưởng và độ dốc xu hướng theo ngành và nguồn."""
    total_jobs = len(jobs)
    if total_jobs == 0:
        return [], []

    dated_pairs: list[tuple[datetime, str]] = []
    for j in jobs:
        dt = j.get("postedAt") or j.get("scrapedAt") or j.get("createdAt")
        if isinstance(dt, str):
            try:
                dt = datetime.fromisoformat(dt.replace("Z", "+00:00"))
            except ValueError:
                dt = None
        if isinstance(dt, datetime):
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            dated_pairs.append((dt, j.get("category") or "Ngành nghề khác"))

    unique_days = sorted({dt.strftime("%Y-%m-%d") for dt, _ in dated_pairs})
    midpoint_idx = max(1, len(unique_days) // 2)
    early_days = set(unique_days[:midpoint_idx])
    recent_days = set(unique_days[midpoint_idx:]) if len(unique_days) > 1 else set()

    by_category: dict[str, dict] = {}
    by_source: dict[str, dict] = {}

    for j in jobs:
        cat = (j.get("category") or "").strip() or classify_industry(
            j.get("title") or "", "", j.get("skills") or []
        )[0]
        src = (j.get("source") or "jobnet.local").strip()

        entry = by_category.setdefault(
            cat,
            {
                "category": cat,
                "count": 0,
                "minSals": [],
                "maxSals": [],
                "skills": Counter(),
                "dayCounts": Counter(),
                "earlyCount": 0,
                "recentCount": 0,
            },
        )
        entry["count"] += 1
        s_min = j.get("salaryMin")
        s_max = j.get("salaryMax")
        if isinstance(s_min, (int, float)) and s_min > 0:
            entry["minSals"].append(s_min)
        if isinstance(s_max, (int, float)) and s_max > 0:
            entry["maxSals"].append(s_max)
        for sk in j.get("skills") or []:
            if sk:
                entry["skills"][str(sk)] += 1

        dt = j.get("postedAt") or j.get("scrapedAt") or j.get("createdAt")
        if isinstance(dt, str):
            try:
                dt = datetime.fromisoformat(dt.replace("Z", "+00:00"))
            except ValueError:
                dt = None
        if isinstance(dt, datetime):
            day_str = dt.strftime("%Y-%m-%d")
            entry["dayCounts"][day_str] += 1
            if day_str in early_days:
                entry["earlyCount"] += 1
            elif day_str in recent_days:
                entry["recentCount"] += 1

        src_entry = by_source.setdefault(src, {"source": src, "count": 0, "cats": Counter()})
        src_entry["count"] += 1
        src_entry["cats"][cat] += 1

    trends: list[dict] = []
    for cat, info in by_category.items():
        cnt = info["count"]
        share = round((cnt / total_jobs) * 100, 1)
        series = [float(info["dayCounts"].get(d, 0)) for d in unique_days]
        slope = linear_regression_slope(series)

        if recent_days and info["earlyCount"] > 0:
            early = info["earlyCount"]
            recent = info["recentCount"]
            raw_g = round(((recent - early) / early) * 100, 1)
            growth = max(-90.0, min(180.0, raw_g))
        elif recent_days and info["recentCount"] >= 5:
            growth = min(45.0, round(share * 1.5, 1))
        else:
            growth = 0.0

        if (cnt >= 5 and (slope >= 0.08 or growth >= 15)) or (share >= 18 and growth >= 0):
            trend_label = "rising"
        elif info["earlyCount"] >= 2 and (slope <= -0.08 or growth <= -15):
            trend_label = "cooling"
        else:
            trend_label = "stable"

        trends.append(
            {
                "category": cat,
                "count": cnt,
                "sharePercent": share,
                "growthPercent": growth,
                "trendSlope": slope,
                "trend": trend_label,
                "avgSalaryMin": round(sum(info["minSals"]) / len(info["minSals"])) if info["minSals"] else 0,
                "avgSalaryMax": round(sum(info["maxSals"]) / len(info["maxSals"])) if info["maxSals"] else 0,
                "topSkills": [sk for sk, _ in info["skills"].most_common(4)],
            }
        )

    trends.sort(key=lambda r: (-r["count"], -r["sharePercent"]))

    sources: list[dict] = []
    for src, s_info in by_source.items():
        top_cat = s_info["cats"].most_common(1)[0][0] if s_info["cats"] else "Ngành nghề khác"
        sources.append(
            {
                "source": src,
                "count": s_info["count"],
                "sharePercent": round((s_info["count"] / total_jobs) * 100, 1),
                "topCategory": top_cat,
            }
        )
    sources.sort(key=lambda r: -r["count"])
    return trends, sources
