"""Phân loại ngành nghề bằng TF-IDF + Cosine Similarity và phân tích xu hướng (14-day share delta + OLS)."""
from __future__ import annotations

import math
import re
import unicodedata
from collections import Counter
from datetime import datetime, timedelta, timezone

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
            "informatik", "entwickler", "systemadministrator",
        ],
    ),
    (
        "Dữ liệu & Trí tuệ nhân tạo (AI)",
        [
            "data", "du lieu", "ai", "artificial intelligence", "machine learning", "deep learning",
            "tri tue nhan tao", "llm", "nlp", "computer vision", "data analyst", "data scientist",
            "data engineer", "data science", "ml engineer", "ai engineer", "datenanalyst", "ki",
            "business intelligence", "power bi", "tableau", "python", "big data",
            "spark", "etl", "analytics", "thong ke", "research scientist",
        ],
    ),
    (
        "Thiết kế & Sáng tạo (UI/UX)",
        [
            "design", "designer", "ui", "ux", "ui ux", "figma", "graphic", "thiet ke", "do hoa",
            "creative", "sang tao", "product design", "illustration", "motion", "video editor",
            "3d", "photoshop", "illustrator", "branding", "art director", "kien truc", "noi that",
            "mediengestalter", "grafik", "grafikdesign", "ux researcher",
        ],
    ),
    (
        "Marketing & Truyền thông",
        [
            "marketing", "digital marketing", "onlinemarketing", "online marketing", "seo", "sem",
            "content", "copywriter", "social media", "facebook ads", "google ads", "tiktok", "pr",
            "truyen thong", "thuong hieu", "brand", "growth", "performance", "ecommerce",
            "thuong mai dien tu", "livestream", "event", "writer", "freelance writer",
            "content creator", "kommunikation", "werbung", "media buyer",
        ],
    ),
    (
        "Kinh doanh & Bán hàng",
        [
            "sales", "kinh doanh", "ban hang", "business development", "bd", "account executive",
            "account manager", "account", "tu van", "consultant", "cham soc khach hang",
            "customer service", "customer success", "support", "telesales", "b2b", "b2c", "crm",
            "retail", "filialleiter", "bat dong san", "xuat nhap khau", "vertrieb", "verkauf",
            "kaufmann", "kaufmaennisch", "kaufman", "kaufmannisch", "kundenbetreuung",
            "kundenservice", "sachbearbeiter", "berater", "business analyst", "team leader",
        ],
    ),
    (
        "Tài chính, Kế toán & Kiểm toán",
        [
            "finance", "tai chinh", "finanz", "accounting", "ke toan", "kiem toan", "auditor",
            "tax", "thue", "banking", "ngan hang", "fintech", "credit", "credit analysis",
            "kreditsachbearbeiter", "investment", "dau tu", "financial analyst",
            "thu quy", "cong no", "chief accountant", "ke toan truong",
            "buchhaltung", "buchhalter", "steuer", "steuerfachangestellte", "controlling",
            "controller", "wirtschaftspruefer", "bilanzbuchhalter",
        ],
    ),
    (
        "Nhân sự, Hành chính & Biên phiên dịch",
        [
            "hr", "human resources", "nhan su", "tuyen dung", "recruiter", "recruitment",
            "personalmanager", "personalreferent", "personalwesen", "personalberatung",
            "rekrutierung", "talent acquisition", "c&b", "payroll", "hanh chinh", "admin", "tro ly",
            "assistant", "van phong", "office manager", "empfang", "sekretariat",
            "legal", "phap ly", "luat", "rechtsanwalt", "jurist",
            "interpreter", "translator", "phien dich", "thong dich",
            "korean", "japanese", "chinese", "tieng han", "tieng nhat", "tieng trung",
        ],
    ),
    (
        "Kỹ thuật, Xây dựng & Chuỗi cung ứng",
        [
            "xay dung", "cau duong", "thiet ke cau", "thiet ke xay dung", "bauingenieur",
            "bauleiter", "hochbau", "elektrotechnik", "projektleiter", "projektsteuerer",
            "projektmanagement", "werkstudent projektmanagement", "ingenieur", "maschinenbau",
            "versorgungstechnik", "haustechnik", "anlage", "fertigung", "techniker",
            "co khi", "dien", "dien tu", "tu dong hoa", "ky su",
            "thi cong", "cong trinh", "kien truc su", "giam sat", "vat tu", "mua hang",
            "einkauf", "procurement", "purchasing", "logistics", "logistik", "supply chain",
            "chuoi cung ung", "kho van", "warehouse", "operations", "san xuat", "produktion",
            "manufacturing", "qc", "phong thi nghiem", "qa qc",
        ],
    ),
]

FALLBACK_CATEGORY = "Ngành nghề khác"
STANDARD_CATEGORY_SET = {label for label, _ in INDUSTRY_TAXONOMY} | {FALLBACK_CATEGORY}

_STOP_CENTROID_UNIGRAMS = {
    "tieng", "truong", "cong", "cham", "soc", "noi", "that", "san", "xuat", "mua",
    "hang", "ban", "vat", "tu", "thu", "quy", "giam", "sat", "thi", "tin", "phan",
    "mem", "an", "toan", "mat", "bao", "kien", "truc", "su", "cau", "duong", "kho",
    "cung", "ung", "du", "lieu", "tri", "tue", "nhan", "tao", "tro", "ly", "hanh",
    "chinh", "phap", "phi", "phong", "thiet", "ke", "do", "hoa", "truyen", "thong",
    "hieu", "mai", "dien", "kinh", "doanh", "khach", "bat", "dong", "xay", "dung",
    "ky", "ngan", "kiem", "tai", "dau", "sang", "nghiem",
}

WINDOW_DAYS = 14
MIN_WINDOW_TOTAL = 10
MIN_CATEGORY_WINDOW_SAMPLES = 3


def normalize_vn(text: str | None) -> str:
    if not text:
        return ""
    lowered = str(text).lower().replace("ß", "ss")
    decomposed = unicodedata.normalize("NFD", lowered)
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
            if not norm_kw:
                continue
            tokens = [tok for tok in norm_kw.split(" ") if len(tok) >= 2]
            if len(tokens) == 1:
                counts[tokens[0]] += 2
            elif len(tokens) >= 2:
                counts[norm_kw] += 3
                for i in range(len(tokens) - 1):
                    counts[f"{tokens[i]} {tokens[i + 1]}"] += 2
                for tok in tokens:
                    if tok not in _STOP_CENTROID_UNIGRAMS:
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
        return FALLBACK_CATEGORY, 0.0

    q_counts = Counter(terms)
    q_vec: dict[str, float] = {}
    for term, tf in q_counts.items():
        if term in _IDF_WEIGHTS:
            q_vec[term] = (1.0 + math.log(tf)) * _IDF_WEIGHTS[term]

    if not q_vec:
        return FALLBACK_CATEGORY, 0.0

    q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0
    best_label = FALLBACK_CATEGORY
    best_score = 0.0

    for label, c_vec, c_norm in _INDUSTRY_CENTROIDS:
        dot = sum(w * c_vec.get(term, 0.0) for term, w in q_vec.items())
        sim = dot / (q_norm * c_norm)
        if sim > best_score:
            best_score = sim
            best_label = label

    if best_score < 0.04:
        return FALLBACK_CATEGORY, 0.0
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


def _add_days_iso(day_str: str, delta_days: int) -> str:
    dt = datetime.strptime(day_str, "%Y-%m-%d").replace(tzinfo=timezone.utc) + timedelta(days=delta_days)
    return dt.strftime("%Y-%m-%d")


def _parse_day_str(raw_dt) -> str | None:
    dt = raw_dt
    if isinstance(dt, str):
        try:
            dt = datetime.fromisoformat(dt.replace("Z", "+00:00"))
        except ValueError:
            dt = None
    if isinstance(dt, datetime):
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%d")
    return None


def compute_industry_trends_with_window(jobs: list[dict]) -> tuple[list[dict], list[dict], dict | None]:
    """Tổng hợp số lượng, tỷ trọng và xu hướng 14 ngày theo chênh lệch điểm phần trăm (shareDelta)."""
    total_jobs = len(jobs)
    if total_jobs == 0:
        return [], [], None

    resolved_jobs: list[dict] = []
    unique_day_set: set[str] = set()
    for j in jobs:
        stored_raw = (j.get("rawCategory") or "").strip()
        existing_cat = (j.get("category") or "").strip()
        raw_cat = stored_raw or (existing_cat if existing_cat and existing_cat not in STANDARD_CATEGORY_SET else "")
        cat = classify_industry(j.get("title") or "", raw_cat, j.get("skills") or [])[0]
        day_str = _parse_day_str(j.get("postedAt") or j.get("scrapedAt") or j.get("createdAt"))
        if day_str:
            unique_day_set.add(day_str)
        resolved_jobs.append({**j, "_cat": cat, "_day": day_str, "_src": (j.get("source") or "jobnet.local").strip()})

    sorted_days = sorted(unique_day_set)
    comparison_window: dict | None = None
    day_totals: Counter[str] = Counter()

    if sorted_days:
        anchor_date = sorted_days[-1]
        current_end = anchor_date
        current_start = _add_days_iso(anchor_date, -(WINDOW_DAYS - 1))
        previous_end = _add_days_iso(anchor_date, -WINDOW_DAYS)
        previous_start = _add_days_iso(anchor_date, -(WINDOW_DAYS * 2 - 1))

        prev_total = 0
        curr_total = 0
        for rj in resolved_jobs:
            d = rj["_day"]
            if not d:
                continue
            if previous_start <= d <= previous_end:
                prev_total += 1
            elif current_start <= d <= current_end:
                curr_total += 1
            if previous_start <= d <= current_end:
                day_totals[d] += 1

        comparison_window = {
            "windowDays": WINDOW_DAYS,
            "previousStart": previous_start,
            "previousEnd": previous_end,
            "currentStart": current_start,
            "currentEnd": current_end,
            "previousTotal": prev_total,
            "currentTotal": curr_total,
            "hasEnoughData": prev_total >= MIN_WINDOW_TOTAL and curr_total >= MIN_WINDOW_TOTAL,
            "method": "share_delta_14d",
        }

    window_active_days = (
        [d for d in sorted_days if comparison_window["previousStart"] <= d <= comparison_window["currentEnd"]]
        if comparison_window
        else []
    )

    by_category: dict[str, dict] = {}
    by_source: dict[str, dict] = {}

    for rj in resolved_jobs:
        cat = rj["_cat"]
        src = rj["_src"]
        entry = by_category.setdefault(
            cat,
            {
                "category": cat,
                "count": 0,
                "minSals": [],
                "maxSals": [],
                "skills": Counter(),
                "dayCounts": Counter(),
                "previousCount": 0,
                "currentCount": 0,
            },
        )
        entry["count"] += 1
        s_min = rj.get("salaryMin")
        s_max = rj.get("salaryMax")
        if isinstance(s_min, (int, float)) and s_min > 0:
            entry["minSals"].append(s_min)
        if isinstance(s_max, (int, float)) and s_max > 0:
            entry["maxSals"].append(s_max)
        for sk in rj.get("skills") or []:
            clean = str(sk).strip()
            if clean:
                entry["skills"][clean] += 1

        d = rj["_day"]
        if d:
            entry["dayCounts"][d] += 1
            if comparison_window:
                if comparison_window["previousStart"] <= d <= comparison_window["previousEnd"]:
                    entry["previousCount"] += 1
                elif comparison_window["currentStart"] <= d <= comparison_window["currentEnd"]:
                    entry["currentCount"] += 1

        src_entry = by_source.setdefault(src, {"source": src, "count": 0, "cats": Counter()})
        src_entry["count"] += 1
        src_entry["cats"][cat] += 1

    has_enough_data = bool(comparison_window and comparison_window["hasEnoughData"])
    trends: list[dict] = []

    for cat, info in by_category.items():
        cnt = info["count"]
        share = round((cnt / total_jobs) * 100, 1)
        series = [
            (info["dayCounts"].get(d, 0) / day_totals[d]) * 100 if day_totals[d] > 0 else 0.0
            for d in window_active_days
        ]
        slope = linear_regression_slope(series) if len(window_active_days) >= 3 else 0.0

        prev_cnt = info["previousCount"]
        curr_cnt = info["currentCount"]
        prev_share = (
            round((prev_cnt / comparison_window["previousTotal"]) * 100, 1)
            if has_enough_data and comparison_window and comparison_window["previousTotal"] > 0
            else None
        )
        curr_share = (
            round((curr_cnt / comparison_window["currentTotal"]) * 100, 1)
            if has_enough_data and comparison_window and comparison_window["currentTotal"] > 0
            else None
        )

        enough_cat = has_enough_data and (prev_cnt + curr_cnt) >= MIN_CATEGORY_WINDOW_SAMPLES
        share_delta = (
            round(curr_share - prev_share, 1)
            if enough_cat and prev_share is not None and curr_share is not None
            else None
        )
        growth = (
            round(((curr_share - prev_share) / prev_share) * 100, 1)
            if enough_cat and prev_cnt >= 2 and prev_share is not None and curr_share is not None and prev_share > 0
            else None
        )

        if not enough_cat:
            trend_label = "insufficient"
        elif share_delta is not None and (share_delta >= 2.0 or (share_delta >= 1.0 and slope >= 0.15)):
            trend_label = "rising"
        elif share_delta is not None and (share_delta <= -2.0 or (share_delta <= -1.0 and slope <= -0.15)):
            trend_label = "cooling"
        else:
            trend_label = "stable"

        trends.append(
            {
                "category": cat,
                "count": cnt,
                "sharePercent": share,
                "growthPercent": growth,
                "shareDelta": share_delta,
                "previousCount": prev_cnt,
                "currentCount": curr_cnt,
                "previousSharePercent": prev_share,
                "currentSharePercent": curr_share,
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
        top_cat = s_info["cats"].most_common(1)[0][0] if s_info["cats"] else FALLBACK_CATEGORY
        sources.append(
            {
                "source": src,
                "count": s_info["count"],
                "sharePercent": round((s_info["count"] / total_jobs) * 100, 1),
                "topCategory": top_cat,
            }
        )
    sources.sort(key=lambda r: -r["count"])
    return trends, sources, comparison_window


def compute_industry_trends(jobs: list[dict]) -> tuple[list[dict], list[dict]]:
    """Wrapper giữ tương thích trả về (category_trends, source_breakdown)."""
    trends, sources, _ = compute_industry_trends_with_window(jobs)
    return trends, sources
