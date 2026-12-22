from datetime import datetime, timezone
import re
from pymongo import MongoClient

from ..config import MONGO_URI
from .extractor import clean_keyword_tokens

_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
_db = _client.get_default_database()

CATEGORY_TITLE_PATTERNS: dict[str, str] = {
    "it": r"\b(?:it|dev|developer|engineer|backend|frontend|fullstack|full-stack|software|mobile|devops|qa|tester|data|ai|ml|cloud|sysadmin)\b|lập trình|phần mềm|công nghệ thông tin|cntt",
    "design": r"\b(?:design|designer|ui|ux|graphic|figma)\b|thiết kế",
    "accounting": r"\b(?:accountant|accounting|finance|audit)\b|kế toán|tài chính|kiểm toán",
    "hr": r"\b(?:hr|human resource|recruiter|talent)\b|nhân sự|tuyển dụng",
    "sales": r"\b(?:sales|business development|b2b|b2c)\b|kinh doanh|bán hàng",
    "marketing": r"\b(?:marketing|seo|content|digital|social media)\b|truyền thông",
}

CATEGORY_SKILLS_MAP: dict[str, list[str]] = {
    "it": [
        "TypeScript",
        "JavaScript",
        "NestJS",
        "Next.js",
        "NodeJS",
        "React",
        "React Native",
        "Vue",
        "Angular",
        "Flutter",
        "Python",
        "Flask",
        "Django",
        "FastAPI",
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
        "DevOps",
        "CI/CD",
        "SQL",
        "Machine Learning",
        "Data",
        "Tester",
        "QA",
    ],
    "design": ["Figma", "UI/UX"],
    "marketing": ["Marketing", "SEO", "Content Marketing"],
    "sales": ["Sales", "CRM"],
}


def has_meaningful_filters(filters: dict) -> bool:
    """Chỉ truy vấn việc làm khi có ít nhất 1 tiêu chí lọc rõ ràng."""
    if filters.get("skills"):
        return True
    if filters.get("location"):
        return True
    if filters.get("level") in ("intern", "junior", "middle", "senior"):
        return True
    salary_min = filters.get("salary_min")
    if isinstance(salary_min, (int, float)) and salary_min > 0:
        return True
    if filters.get("category"):
        return True
    keyword = (filters.get("keyword") or "").strip()
    return bool(clean_keyword_tokens(keyword))


def build_mongo_query(filters: dict, now: datetime | None = None) -> dict:
    """Xây dựng bộ lọc MongoDB cho collection `jobs` đã duyệt và còn hạn nộp hồ sơ."""
    current_time = now or datetime.now(timezone.utc)
    and_clauses: list[dict] = [
        {"status": "approved"},
        {
            "$or": [
                {"deadline": {"$exists": False}},
                {"deadline": None},
                {"deadline": {"$gte": current_time}},
            ]
        },
    ]

    skills = filters.get("skills") or []
    if skills:
        skill_patterns = [re.compile(f"^{re.escape(str(s))}$", re.IGNORECASE) for s in skills if s]
        if skill_patterns:
            and_clauses.append({"skills": {"$in": skill_patterns}})

    location = filters.get("location")
    if location:
        if str(location).lower() == "remote":
            and_clauses.append(
                {"$or": [{"workMode": "remote"}, {"location": {"$regex": "remote", "$options": "i"}}]}
            )
        else:
            and_clauses.append({"location": {"$regex": re.escape(str(location)), "$options": "i"}})

    level = filters.get("level")
    if level in ("intern", "junior", "middle", "senior"):
        and_clauses.append({"level": level})

    salary_min = filters.get("salary_min")
    if isinstance(salary_min, (int, float)) and salary_min > 0:
        and_clauses.append(
            {
                "$or": [
                    {"salaryMax": {"$gte": salary_min}},
                    {"salaryMin": {"$gte": salary_min}},
                ]
            }
        )

    category = filters.get("category")
    if category and category in CATEGORY_TITLE_PATTERNS:
        pattern = re.compile(CATEGORY_TITLE_PATTERNS[category], re.IGNORECASE)
        cat_or: list[dict] = [{"title": pattern}]
        cat_skills = CATEGORY_SKILLS_MAP.get(category) or []
        if cat_skills:
            cat_or.append(
                {"skills": {"$in": [re.compile(f"^{re.escape(s)}$", re.IGNORECASE) for s in cat_skills]}}
            )
        and_clauses.append({"$or": cat_or})

    # Nếu chưa có tiêu chí có cấu trúc thì tìm kiếm từ khóa sạch (đã bỏ stopword) trên title / skills
    keyword = (filters.get("keyword") or "").strip()
    if keyword and not skills and not location and not level and not salary_min and not category:
        tokens = clean_keyword_tokens(keyword)
        if tokens:
            regex_pattern = "|".join(re.escape(t) for t in tokens)
            and_clauses.append(
                {
                    "$or": [
                        {"title": {"$regex": regex_pattern, "$options": "i"}},
                        {"skills": {"$regex": regex_pattern, "$options": "i"}},
                    ]
                }
            )

    return {"$and": and_clauses}


def _score_job(doc: dict, filters: dict) -> float:
    """Chấm điểm ưu tiên đơn giản để đưa các tin khớp sát nhất lên đầu top 5."""
    score = 0.0
    wanted_skills = {str(s).lower() for s in (filters.get("skills") or []) if s}
    job_skills = {str(s).lower() for s in (doc.get("skills") or []) if s}
    if wanted_skills and job_skills:
        matched = len(wanted_skills & job_skills)
        score += min(60.0, matched * 15.0)
        if matched == len(wanted_skills):
            score += 10.0

    wanted_loc = str(filters.get("location") or "").lower()
    job_loc = str(doc.get("location") or "").lower()
    job_mode = str(doc.get("workMode") or "").lower()
    if wanted_loc:
        if wanted_loc == "remote" and (job_mode == "remote" or "remote" in job_loc):
            score += 15.0
        elif wanted_loc in job_loc:
            score += 15.0

    wanted_level = str(filters.get("level") or "").lower()
    if wanted_level and str(doc.get("level") or "").lower() == wanted_level:
        score += 10.0

    wanted_sal = filters.get("salary_min")
    sal_max = doc.get("salaryMax") or 0
    sal_min = doc.get("salaryMin") or 0
    if isinstance(wanted_sal, (int, float)) and wanted_sal > 0:
        if sal_max >= wanted_sal or sal_min >= wanted_sal:
            score += 10.0
    if sal_min or sal_max:
        score += 3.0

    created = doc.get("createdAt")
    if isinstance(created, datetime):
        score += created.timestamp() / 1e12
    return score


def search_jobs(filters: dict, limit: int = 5, db=None) -> list[dict]:
    """Truy vấn collection `jobs` (chỉ tin đã duyệt, còn hạn), xếp hạng theo độ khớp kèm tên công ty."""
    if not has_meaningful_filters(filters):
        return []
    target_db = db if db is not None else _db
    query = build_mongo_query(filters)
    projection = {
        "title": 1,
        "company": 1,
        "location": 1,
        "workMode": 1,
        "level": 1,
        "education": 1,
        "salaryMin": 1,
        "salaryMax": 1,
        "skills": 1,
        "requirements": 1,
        "benefits": 1,
        "description": 1,
        "createdAt": 1,
    }
    fetch_cap = max(limit * 4, 20)

    try:
        docs = list(target_db.jobs.find(query, projection).limit(fetch_cap))
        # Nếu lọc quá chặt ra 0 tin, nới lỏng dần có kiểm soát (ưu tiên giữ category, skills, level)
        if not docs and filters.get("salary_min"):
            no_salary = {**filters, "salary_min": None}
            docs = list(target_db.jobs.find(build_mongo_query(no_salary), projection).limit(fetch_cap))
        if not docs and filters.get("level") and (filters.get("skills") or filters.get("category")):
            no_level = {**filters, "salary_min": None, "level": None}
            docs = list(target_db.jobs.find(build_mongo_query(no_level), projection).limit(fetch_cap))
        if not docs and filters.get("skills"):
            relaxed_skills = {"skills": filters["skills"]}
            if filters.get("category"):
                relaxed_skills["category"] = filters["category"]
            docs = list(target_db.jobs.find(build_mongo_query(relaxed_skills), projection).limit(fetch_cap))

        docs.sort(key=lambda d: _score_job(d, filters), reverse=True)
        docs = docs[:limit]

        company_ids = list({doc["company"] for doc in docs if doc.get("company")})
        company_map: dict[str, str] = {}
        if company_ids:
            for comp in target_db.companies.find({"_id": {"$in": company_ids}}, {"name": 1}):
                company_map[str(comp["_id"])] = comp.get("name", "")

        results = []
        for doc in docs:
            comp_id = str(doc["company"]) if doc.get("company") else None
            results.append(
                {
                    "_id": str(doc["_id"]),
                    "title": doc.get("title", ""),
                    "companyId": comp_id,
                    "companyName": company_map.get(comp_id or "", ""),
                    "location": doc.get("location"),
                    "workMode": doc.get("workMode"),
                    "level": doc.get("level"),
                    "education": doc.get("education"),
                    "salaryMin": doc.get("salaryMin"),
                    "salaryMax": doc.get("salaryMax"),
                    "skills": doc.get("skills") or [],
                    "requirements": (doc.get("requirements") or "")[:280],
                    "benefits": (doc.get("benefits") or "")[:220],
                }
            )
        return results
    except Exception:
        return []


def get_market_summary(db=None) -> str:
    """Lấy tóm tắt dữ liệu thị trường (lương & kỹ năng nổi bật) để AI trả lời có dẫn chứng."""
    target_db = db if db is not None else _db
    if target_db is None:
        return ""
    try:
        salary_rows = list(
            target_db.scraped_jobs.aggregate(
                [
                    {"$match": {"salaryMin": {"$gte": 3_000_000, "$lte": 200_000_000}, "salaryMax": {"$gte": 3_000_000, "$lte": 200_000_000}}},
                    {"$group": {"_id": "$category", "avgMin": {"$avg": "$salaryMin"}, "avgMax": {"$avg": "$salaryMax"}, "count": {"$sum": 1}}},
                    {"$sort": {"count": -1}},
                    {"$limit": 5},
                ]
            )
        )
        skill_rows = list(
            target_db.scraped_jobs.aggregate(
                [
                    {"$unwind": "$skills"},
                    {"$group": {"_id": "$skills", "count": {"$sum": 1}}},
                    {"$sort": {"count": -1}},
                    {"$limit": 8},
                ]
            )
        )
        parts = []
        if salary_rows:
            sal_txt = "; ".join(
                f"{r.get('_id') or 'Khác'}: {round((r.get('avgMin') or 0)/1e6)}-{round((r.get('avgMax') or 0)/1e6)}M VND ({r.get('count')} tin)"
                for r in salary_rows
            )
            parts.append(f"Mức lương TB theo ngành: {sal_txt}")
        if skill_rows:
            sk_txt = ", ".join(f"{r.get('_id')} ({r.get('count')})" for r in skill_rows if r.get("_id"))
            parts.append(f"Kỹ năng được tuyển nhiều: {sk_txt}")
        return "\n".join(parts)
    except Exception:
        return ""
