import json
import logging
import re

from .extractor import _extract_rule_fields, normalize
from .jd_parser import extract_text_from_jd_file
from .llm import _call_groq, _resolve_groq_config

logger = logging.getLogger(__name__)

CV_PARSE_PROMPT = (
    "Bạn là bộ bóc tách hồ sơ ứng viên (CV) cho nền tảng tuyển dụng JobNet.\n"
    "Hãy đọc văn bản CV và CHỈ trả về JSON hợp lệ (không thêm markdown thừa) theo đúng cấu trúc:\n"
    "{\n"
    '  "fullName": string | null,\n'
    '  "phone": string | null,\n'
    '  "address": string | null,\n'
    '  "website": string | null,\n'
    '  "bio": string | null,\n'
    '  "desiredTitle": string | null,\n'
    '  "desiredLevel": "intern" | "junior" | "middle" | "senior" | null,\n'
    '  "desiredLocation": string | null,\n'
    '  "desiredSalaryMin": number | null,\n'
    '  "skills": string[],\n'
    '  "workExperiences": [\n'
    '    {"company": string, "position": string, "startDate": "YYYY-MM-DD"|null, "endDate": "YYYY-MM-DD"|null, "description": string}\n'
    "  ],\n"
    '  "educations": [\n'
    '    {"school": string, "major": string, "degree": string, "startDate": "YYYY-MM-DD"|null, "endDate": "YYYY-MM-DD"|null}\n'
    "  ],\n"
    '  "projects": [\n'
    '    {"name": string, "technologies": string[], "description": string, "url": string|null}\n'
    "  ],\n"
    '  "languages": [\n'
    '    {"name": string, "level": string}\n'
    "  ]\n"
    "}\n"
    "Quy tắc:\n"
    "- Nếu ngày chỉ có năm-tháng (vd 2023-06 hoặc 06/2023) thì đổi sang YYYY-MM-01; chỉ có năm (vd 2022) thì đổi sang YYYY-01-01; 'Hiện tại'/'Present' thì endDate là null.\n"
    "- desiredSalaryMin quy đổi về số nguyên VND/tháng nếu CV có nêu, không có thì để null.\n"
    "- Không tự bịa thông tin không có trong CV; trường nào thiếu thì để null hoặc []."
)


def _normalize_iso_date(raw) -> str | None:
    if not isinstance(raw, str):
        return None
    val = raw.strip()
    if not val or val.lower() in ("present", "now", "current", "hiện tại", "hien tai"):
        return None
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", val):
        return val
    m_ym = re.fullmatch(r"(\d{4})[-/](\d{1,2})", val)
    if m_ym:
        y, mo = int(m_ym.group(1)), int(m_ym.group(2))
        if 1970 <= y <= 2100 and 1 <= mo <= 12:
            return f"{y:04d}-{mo:02d}-01"
    m_my = re.fullmatch(r"(\d{1,2})[-/](\d{4})", val)
    if m_my:
        mo, y = int(m_my.group(1)), int(m_my.group(2))
        if 1970 <= y <= 2100 and 1 <= mo <= 12:
            return f"{y:04d}-{mo:02d}-01"
    m_y = re.fullmatch(r"(\d{4})", val)
    if m_y:
        y = int(m_y.group(1))
        if 1970 <= y <= 2100:
            return f"{y:04d}-01-01"
    return None


def _clean_str(val, max_len: int = 1000) -> str | None:
    if isinstance(val, str) and val.strip():
        return val.strip()[:max_len]
    return None


def _rule_based_cv_fallback(raw_text: str) -> dict:
    norm = normalize(raw_text)
    skills, location, level, salary_min, _ = _extract_rule_fields(norm)

    phone_match = re.search(r"(?:\+84|0)(?:[\s.\-]?\d){8,10}", raw_text)
    phone = re.sub(r"[\s.\-]", "", phone_match.group(0)) if phone_match else None

    url_match = re.search(r"https?://[^\s,;)>\]]+", raw_text)
    website = url_match.group(0) if url_match else None

    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    first_line = lines[0][:80] if lines else None
    bio = " ".join(lines[:4])[:500] if lines else None

    return {
        "fullName": first_line if first_line and len(first_line.split()) <= 6 else None,
        "phone": phone,
        "address": location,
        "website": website,
        "bio": bio,
        "desiredTitle": None,
        "desiredLevel": level,
        "desiredLocation": location,
        "desiredSalaryMin": salary_min,
        "skills": skills,
        "workExperiences": [],
        "educations": [],
        "projects": [],
        "languages": [],
    }


def _sanitize_parsed_cv(data: dict, raw_text: str) -> dict:
    fallback = _rule_based_cv_fallback(raw_text)

    level = data.get("desiredLevel")
    if level not in ("intern", "junior", "middle", "senior"):
        level = fallback["desiredLevel"]

    raw_sal = data.get("desiredSalaryMin")
    salary_min = None
    if not isinstance(raw_sal, bool) and raw_sal is not None:
        try:
            n = int(round(float(raw_sal)))
            if n > 0:
                salary_min = n
        except (ValueError, TypeError):
            pass
    if salary_min is None:
        salary_min = fallback["desiredSalaryMin"]

    raw_skills = data.get("skills")
    skills: list[str] = []
    if isinstance(raw_skills, list):
        seen = set()
        for s in raw_skills:
            clean = str(s).strip()
            if clean and clean.lower() not in seen:
                seen.add(clean.lower())
                skills.append(clean[:60])
    if not skills:
        skills = fallback["skills"]

    work_exps = []
    for item in (data.get("workExperiences") or [])[:15]:
        if not isinstance(item, dict):
            continue
        company = _clean_str(item.get("company"), 150)
        position = _clean_str(item.get("position"), 150)
        if not company and not position:
            continue
        work_exps.append(
            {
                "company": company or "Công ty",
                "position": position or "Nhân viên",
                "startDate": _normalize_iso_date(item.get("startDate")),
                "endDate": _normalize_iso_date(item.get("endDate")),
                "description": _clean_str(item.get("description"), 1500) or "",
            }
        )

    educations = []
    for item in (data.get("educations") or [])[:10]:
        if not isinstance(item, dict):
            continue
        school = _clean_str(item.get("school"), 180)
        major = _clean_str(item.get("major"), 150)
        degree = _clean_str(item.get("degree"), 120)
        if not school and not major:
            continue
        educations.append(
            {
                "school": school or "",
                "major": major or "",
                "degree": degree or "Đại học",
                "startDate": _normalize_iso_date(item.get("startDate")),
                "endDate": _normalize_iso_date(item.get("endDate")),
            }
        )

    projects = []
    for item in (data.get("projects") or [])[:10]:
        if not isinstance(item, dict):
            continue
        name = _clean_str(item.get("name"), 160)
        if not name:
            continue
        techs = (
            [str(t).strip()[:50] for t in item.get("technologies") if str(t).strip()]
            if isinstance(item.get("technologies"), list)
            else []
        )
        projects.append(
            {
                "name": name,
                "technologies": techs[:15],
                "description": _clean_str(item.get("description"), 1200) or "",
                "url": _clean_str(item.get("url"), 300) or "",
            }
        )

    languages = []
    for item in (data.get("languages") or [])[:10]:
        if not isinstance(item, dict):
            continue
        name = _clean_str(item.get("name"), 80)
        if not name:
            continue
        languages.append(
            {
                "name": name,
                "level": _clean_str(item.get("level"), 80) or "Trung cấp",
            }
        )

    return {
        "fullName": _clean_str(data.get("fullName"), 120) or fallback["fullName"],
        "phone": _clean_str(data.get("phone"), 30) or fallback["phone"],
        "address": _clean_str(data.get("address"), 200) or fallback["address"],
        "website": _clean_str(data.get("website"), 250) or fallback["website"],
        "bio": _clean_str(data.get("bio"), 1000) or fallback["bio"],
        "desiredTitle": _clean_str(data.get("desiredTitle"), 140),
        "desiredLevel": level,
        "desiredLocation": _clean_str(data.get("desiredLocation"), 120) or fallback["desiredLocation"],
        "desiredSalaryMin": salary_min,
        "skills": skills,
        "workExperiences": work_exps,
        "educations": educations,
        "projects": projects,
        "languages": languages,
    }


def extract_text_from_cv_file(filename: str, content: bytes) -> str:
    return extract_text_from_jd_file(filename, content)


def parse_cv_text(raw_text: str) -> tuple[dict, str]:
    """Bóc tách file CV thành JSON khớp các bảng hồ sơ ứng viên (ưu tiên Groq LLM, dự phòng rule-based)."""
    groq_key, _ = _resolve_groq_config()
    if not groq_key:
        return _rule_based_cv_fallback(raw_text), "fallback"

    try:
        raw = _call_groq(
            CV_PARSE_PROMPT,
            [{"role": "user", "content": f"Nội dung CV:\n\n{raw_text[:8000]}"}],
            temperature=0.0,
            timeout=12.0,
        )
        fence = re.search(r"\{.*\}", raw, flags=re.DOTALL)
        if not fence:
            return _rule_based_cv_fallback(raw_text), "fallback"
        parsed = json.loads(fence.group(0))
        if not isinstance(parsed, dict):
            return _rule_based_cv_fallback(raw_text), "fallback"
        return _sanitize_parsed_cv(parsed, raw_text), "llm"
    except Exception as exc:
        logger.warning("Groq failed in parse_cv_text: %s", exc)
        return _rule_based_cv_fallback(raw_text), "fallback"
