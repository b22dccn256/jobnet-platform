import re
import unicodedata

from .llm import extract_with_llm


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn").replace("đ", "d")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s+#.]", " ", text)).strip()


KNOWN_SKILLS = [
    ("typescript", "TypeScript"),
    ("javascript", "JavaScript"),
    ("nestjs", "NestJS"),
    ("nextjs", "Next.js"),
    ("next.js", "Next.js"),
    ("nodejs", "NodeJS"),
    ("node.js", "NodeJS"),
    ("react native", "React Native"),
    ("react", "React"),
    ("vue", "Vue"),
    ("angular", "Angular"),
    ("flutter", "Flutter"),
    ("python", "Python"),
    ("flask", "Flask"),
    ("django", "Django"),
    ("fastapi", "FastAPI"),
    ("scrapy", "Scrapy"),
    ("java", "Java"),
    ("spring", "Spring"),
    ("php", "PHP"),
    ("laravel", "Laravel"),
    ("golang", "Go"),
    ("c#", "C#"),
    (".net", ".NET"),
    ("dotnet", ".NET"),
    ("mongodb", "MongoDB"),
    ("postgresql", "PostgreSQL"),
    ("mysql", "MySQL"),
    ("elasticsearch", "Elasticsearch"),
    ("docker", "Docker"),
    ("kubernetes", "Kubernetes"),
    ("redis", "Redis"),
    ("aws", "AWS"),
    ("devops", "DevOps"),
    ("ci/cd", "CI/CD"),
    ("sql", "SQL"),
    ("machine learning", "Machine Learning"),
    ("data analyst", "Data"),
    ("power bi", "Power BI"),
    ("excel", "Excel"),
    ("tester", "Tester"),
    ("qa", "QA"),
    ("marketing", "Marketing"),
    ("seo", "SEO"),
    ("content", "Content Marketing"),
    ("sales", "Sales"),
    ("crm", "CRM"),
    ("figma", "Figma"),
    ("ui/ux", "UI/UX"),
]

LOCATION_ALIASES = [
    ("ha noi", "Hà Nội"),
    ("hanoi", "Hà Nội"),
    ("cau giay", "Hà Nội"),
    ("thanh xuan", "Hà Nội"),
    ("dong da", "Hà Nội"),
    ("ba dinh", "Hà Nội"),
    ("hoan kiem", "Hà Nội"),
    ("nam tu liem", "Hà Nội"),
    ("ho chi minh", "Hồ Chí Minh"),
    ("tp hcm", "Hồ Chí Minh"),
    ("tphcm", "Hồ Chí Minh"),
    ("sai gon", "Hồ Chí Minh"),
    ("thu duc", "Hồ Chí Minh"),
    ("binh thanh", "Hồ Chí Minh"),
    ("tan binh", "Hồ Chí Minh"),
    ("quan 1", "Hồ Chí Minh"),
    ("quan 7", "Hồ Chí Minh"),
    ("hcm", "Hồ Chí Minh"),
    ("da nang", "Đà Nẵng"),
    ("hai phong", "Hải Phòng"),
    ("can tho", "Cần Thơ"),
    ("remote", "Remote"),
    ("tu xa", "Remote"),
    ("tai nha", "Remote"),
    ("wfh", "Remote"),
    ("work from home", "Remote"),
]

LEVEL_ALIASES = [
    ("thuc tap", "intern"),
    ("intern", "intern"),
    ("chua co kinh nghiem", "intern"),
    ("sinh vien", "intern"),
    ("moi ra truong", "junior"),
    ("fresher", "junior"),
    ("junior", "junior"),
    ("1 nam", "junior"),
    ("middle", "middle"),
    ("mid", "middle"),
    ("2 nam", "middle"),
    ("3 nam", "middle"),
    ("senior", "senior"),
    ("truong nhom", "senior"),
    ("tech lead", "senior"),
    ("5 nam", "senior"),
]

CATEGORY_ALIASES = [
    ("cong nghe thong tin", "it"),
    ("cong nghe phan mem", "it"),
    ("ky thuat phan mem", "it"),
    ("phan mem", "it"),
    ("lap trinh", "it"),
    ("software", "it"),
    ("developer", "it"),
    ("cntt", "it"),
    ("tech", "it"),
    ("it", "it"),
    ("thiet ke", "design"),
    ("designer", "design"),
    ("ke toan", "accounting"),
    ("tai chinh", "accounting"),
    ("kiem toan", "accounting"),
    ("nhan su", "hr"),
    ("tuyen dung", "hr"),
    ("hr", "hr"),
    ("kinh doanh", "sales"),
    ("ban hang", "sales"),
    ("marketing", "marketing"),
    ("truyen thong", "marketing"),
]

KEYWORD_STOPWORDS = {
    "cong",
    "viec",
    "tim",
    "can",
    "muon",
    "kiem",
    "luong",
    "muc",
    "trieu",
    "tr",
    "cu",
    "nghin",
    "ngan",
    "tu",
    "tren",
    "duoi",
    "khoang",
    "tai",
    "cho",
    "va",
    "voi",
    "cua",
    "mot",
    "den",
    "nhung",
    "cac",
    "nay",
    "kia",
    "khong",
    "co",
    "la",
    "duoc",
    "nhe",
    "nha",
    "giup",
    "minh",
    "toi",
    "anh",
    "em",
    "ban",
    "job",
    "jobs",
    "work",
    "find",
    "looking",
    "for",
    "salary",
    "intern",
    "internship",
    "thuc",
    "tap",
    "fresher",
    "junior",
    "middle",
    "senior",
}


def clean_keyword_tokens(norm_text: str) -> list[str]:
    """Lọc bỏ stopword, số tiền và từ quá ngắn để dựng keyword tìm kiếm sạch hơn."""
    tokens = []
    for token in (norm_text or "").split():
        if token.isdigit():
            continue
        if token in KEYWORD_STOPWORDS:
            continue
        if len(token) < 2:
            continue
        if token not in tokens:
            tokens.append(token)
    return tokens[:4]


def _extract_salary_min(norm_text: str) -> int | None:
    # Bắt các mẫu: "15 trieu", "15tr", "15m", "luong 20 cu"
    m = re.search(r"(\d{1,3})\s*(?:trieu|tr|m|cu)\b", norm_text)
    if m:
        amount = int(m.group(1))
        if 1 <= amount <= 300:
            return amount * 1_000_000
    # Hỗ trợ cả mức lương theo giờ/ngày dạng "25 nghin", "30k" (ví dụ Mục 1.2.1)
    k = re.search(r"(\d{1,4})\s*(?:nghin|ngan|k)\b", norm_text)
    if k:
        amount_k = int(k.group(1))
        if 10 <= amount_k <= 9999:
            return amount_k * 1_000
    return None


def _extract_rule_fields(
    norm_text: str,
) -> tuple[list[str], str | None, str | None, int | None, str | None]:
    padded = f" {norm_text} "
    skills: list[str] = []
    for key, canonical in KNOWN_SKILLS:
        if f" {key} " in padded or (len(key) >= 4 and key in norm_text):
            if canonical not in skills:
                skills.append(canonical)

    location = None
    for alias, canonical in LOCATION_ALIASES:
        if f" {alias} " in padded:
            location = canonical
            break

    level = None
    for alias, canonical in LEVEL_ALIASES:
        if f" {alias} " in padded:
            level = canonical
            break

    category = None
    for alias, canonical in CATEGORY_ALIASES:
        if f" {alias} " in padded:
            category = canonical
            break

    salary_min = _extract_salary_min(norm_text)
    return skills, location, level, salary_min, category


META_CONVERSATION_HINTS = (
    "tieng viet",
    "tieng anh",
    "dich sang",
    "dich lai",
    "dich giup",
    "giai thich",
    "tom tat",
    "noi ro hon",
    "ngan gon hon",
    "noi lai",
    "viet lai",
    "translate",
    "in vietnamese",
    "in english",
    "explain",
    "summarize",
    "cam on",
    "thank",
    "xin chao",
    "hello",
    "hi ",
)

CONVERSATIONAL_FOLLOWUP_HINTS = (
    "phan dau",
    "phan 1",
    "phan 2",
    "phan 3",
    "muc 1",
    "muc 2",
    "cach 1",
    "cach 2",
    "dau tien",
    "tiep theo",
    "chi tiet hon",
    "ro hon",
    "giup minh",
    "giup anh",
    "ok",
    "dong y",
    "duoc do",
    "first one",
    "second one",
    "yes",
    "sure",
)

TOPIC_RESET_HINTS = (
    "viec khac",
    "cong viec khac",
    "nganh khac",
    "vi tri khac",
    "doi chu de",
    "doi nganh",
    "chuyen sang",
    "khong phai viec nay",
    "khong phai nganh nay",
    "bo qua cai cu",
    "bo qua lich su",
    "tim cai khac",
    "tim nganh khac",
    "other job",
    "different job",
    "another job",
    "another role",
    "new topic",
    "change topic",
)


def extract_filters(message: str, history: list[dict] | None = None) -> dict:
    """Trích vị trí, kỹ năng, địa điểm, lương, cấp độ (hỗ trợ kế thừa ngữ cảnh hội thoại nhiều lượt)."""
    norm_text = normalize(message)
    skills, location, level, salary_min, category = _extract_rule_fields(norm_text)
    intent = detect_intent(
        norm_text,
        skills=skills,
        location=location,
        salary_min=salary_min,
        level=level,
        category=category,
    )

    is_topic_reset = any(h in norm_text for h in TOPIC_RESET_HINTS)

    is_meta_conversation = bool(
        not is_topic_reset
        and not skills
        and not location
        and not salary_min
        and not level
        and not category
        and any(h in f"{norm_text} " for h in META_CONVERSATION_HINTS)
    )

    is_conversational_reply = bool(
        is_meta_conversation
        or (
            not is_topic_reset
            and history
            and not skills
            and not location
            and not salary_min
            and not level
            and not category
            and (
                len(norm_text.split()) <= 5
                or any(h in norm_text for h in CONVERSATIONAL_FOLLOWUP_HINTS)
            )
        )
    )
    if is_conversational_reply and intent == "job_search":
        intent = "career_advice"

    # Kế thừa ngữ cảnh từ các câu hỏi gần nhất của user nếu câu hiện tại là câu hỏi nối tiếp
    if not is_topic_reset and history and (not skills or not location or not category):
        recent_user_msgs = [
            str(m.get("content") or "")
            for m in reversed(history[-6:])
            if m.get("role") == "user" and m.get("content")
        ][:3]
        is_followup = (
            is_conversational_reply
            or any(
                kw in norm_text
                for kw in (
                    "viec so",
                    "viec dau",
                    "viec thu",
                    "vi tri nay",
                    "vi tri do",
                    "cong viec nay",
                    "con luong",
                    "neu luong",
                    "con remote",
                    "lam remote",
                    "ung tuyen",
                    "yeu cau gi",
                    "quyen loi",
                    "first job",
                    "second job",
                    "this role",
                    "what about",
                )
            )
            or (bool(salary_min or location or level) and not skills and not category)
        )

        if is_followup:
            for prev_msg in recent_user_msgs:
                p_skills, p_loc, p_lvl, _, p_cat = _extract_rule_fields(normalize(prev_msg))
                if not skills and p_skills:
                    skills = p_skills
                if not location and p_loc:
                    location = p_loc
                if not level and p_lvl:
                    level = p_lvl
                if not category and p_cat:
                    category = p_cat
                if skills and location:
                    break

    clean_tokens = [] if (is_conversational_reply or is_topic_reset) else clean_keyword_tokens(norm_text)
    result = {
        "keyword": " ".join(clean_tokens),
        "skills": skills,
        "location": location,
        "salary_min": salary_min,
        "level": level,
        "category": category,
        "intent": intent,
        "is_meta_conversation": is_meta_conversation,
        "is_topic_reset": is_topic_reset,
    }

    # Nếu rule-based không trích được tiêu chí cụ thể nào và đang tìm việc mới thì nhờ LLM phân tích thêm
    if (
        not is_conversational_reply
        and not is_topic_reset
        and not skills
        and not location
        and not salary_min
        and not level
        and not category
        and result["intent"] == "job_search"
    ):
        llm_data = extract_with_llm(message)
        if llm_data:
            if llm_data.get("skills"):
                result["skills"] = llm_data["skills"]
            if llm_data.get("location"):
                result["location"] = llm_data["location"]
            if llm_data.get("salary_min"):
                result["salary_min"] = llm_data["salary_min"]
            if llm_data.get("level") in ("intern", "junior", "middle", "senior"):
                result["level"] = llm_data["level"]
            if llm_data.get("keyword"):
                result["keyword"] = " ".join(clean_keyword_tokens(normalize(str(llm_data["keyword"]))))

    return result


CAREER_ADVICE_HINTS = (
    "sua cv",
    "viet cv",
    "toi uu cv",
    "cai thien cv",
    "phong van",
    "interview",
    "resume",
    "cv",
    "105",
    "lo trinh",
    "roadmap",
    "nen hoc gi",
    "ky nang nao",
    "advice",
    "tips",
)

MARKET_INSIGHT_HINTS = (
    "thi truong",
    "xu huong",
    "trend",
    "muc luong trung binh",
    "mat bang luong",
    "average salary",
    "salary range",
    "nganh nao hot",
    "ky nang hot",
    "market insight",
)


def detect_intent(
    norm_text: str,
    skills: list[str] | None = None,
    location: str | None = None,
    salary_min: int | None = None,
    level: str | None = None,
    category: str | None = None,
) -> str:
    """Phân loại ý định câu hỏi: job_search | market_salary | career_advice."""
    if any(h in norm_text for h in MARKET_INSIGHT_HINTS):
        return "market_salary"
    if any(h in norm_text for h in CAREER_ADVICE_HINTS):
        # Nếu câu hỏi vừa nêu rõ tìm việc kèm địa điểm/lương thì vẫn ưu tiên job_search
        if not (location or salary_min) and not ("tim viec" in norm_text or "find job" in norm_text):
            return "career_advice"
    if skills or location or salary_min or level or category:
        return "job_search"
    return "job_search"
