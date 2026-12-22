import io
import json
import logging
import re
import xml.etree.ElementTree as ET
import zipfile
import zlib

from .extractor import _extract_rule_fields, normalize
from .llm import _call_groq, _resolve_groq_config

logger = logging.getLogger(__name__)

ALLOWED_JD_EXTENSIONS = (".pdf", ".docx", ".txt", ".md")

JD_PARSE_PROMPT = (
    "Bạn là bộ bóc tách mô tả công việc (JD) cho hệ thống tuyển dụng JobNet.\n"
    "Hãy đọc văn bản JD và CHỈ trả về JSON hợp lệ (không thêm markdown thừa) theo đúng cấu trúc:\n"
    "{\n"
    '  "title": string | null,\n'
    '  "categoryHint": string | null,\n'
    '  "location": string | null,\n'
    '  "workMode": "onsite" | "remote" | "hybrid" | null,\n'
    '  "level": "intern" | "junior" | "middle" | "senior" | null,\n'
    '  "education": string | null,\n'
    '  "salaryMin": number | null,\n'
    '  "salaryMax": number | null,\n'
    '  "deadline": string | null,\n'
    '  "skills": string[],\n'
    '  "description": string | null,\n'
    '  "requirements": string | null,\n'
    '  "benefits": string | null\n'
    "}\n"
    "Quy tắc:\n"
    "- salaryMin và salaryMax phải quy đổi về số nguyên VND/tháng (ví dụ 20 triệu -> 20000000). Nếu thỏa thuận thì để null.\n"
    "- deadline theo định dạng YYYY-MM-DD nếu có.\n"
    "- Không tự bịa thông tin không xuất hiện trong JD; trường nào không có thì để null hoặc [].\n"
    "- Giữ ngôn ngữ gốc của nội dung mô tả/yêu cầu/quyền lợi."
)


def _extract_docx_text(content: bytes) -> str:
    """Trích xuất văn bản từ file .docx bằng thư viện chuẩn (zipfile + ElementTree)."""
    with zipfile.ZipFile(io.BytesIO(content)) as zf:
        if "word/document.xml" not in zf.namelist():
            raise ValueError("File .docx không hợp lệ (thiếu word/document.xml)")
        xml_bytes = zf.read("word/document.xml")

    root = ET.fromstring(xml_bytes)
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    paragraphs: list[str] = []
    for p in root.findall(".//w:p", ns):
        texts = [t.text for t in p.findall(".//w:t", ns) if t.text]
        line = "".join(texts).strip()
        if line:
            paragraphs.append(line)
    return "\n".join(paragraphs)


def _extract_pdf_literals_linear(data: bytes) -> list[str]:
    """Quét chuỗi (...) theo tuyến tính O(n), tuyệt đối không bị treo regex (ReDoS)."""
    results: list[str] = []
    n = len(data)
    i = 0
    while i < n:
        start = data.find(b"(", i)
        if start == -1:
            break
        buf = bytearray()
        j = start + 1
        depth = 1
        # Giới hạn độ dài 1 literal tránh quét quá xa khi gặp ngoặc lỗi
        limit = min(n, start + 4096)
        while j < limit and depth > 0:
            ch = data[j]
            if ch == 92 and j + 1 < limit:  # backslash escape
                nxt = data[j + 1]
                if nxt == ord("n"):
                    buf.append(10)
                elif nxt == ord("r"):
                    buf.append(32)
                elif nxt == ord("t"):
                    buf.append(9)
                else:
                    buf.append(nxt)
                j += 2
                continue
            if ch == 40:  # '('
                depth += 1
                buf.append(ch)
            elif ch == 41:  # ')'
                depth -= 1
                if depth > 0:
                    buf.append(ch)
            else:
                buf.append(ch)
            j += 1
        i = j
        if depth == 0 and buf:
            # Kiểm tra nhanh xem sau ')' có toán tử Tj hoặc nằm trong TJ hay không
            tail = data[j : j + 12].lstrip()
            if tail.startswith(b"Tj") or tail.startswith(b"TJ") or b"TJ" in tail or tail[:1] in (b"-", b"0", b"1", b"2", b"3", b"4", b"5", b"6", b"7", b"8", b"9", b"]"):
                try:
                    decoded = bytes(buf).decode("utf-8")
                except UnicodeDecodeError:
                    decoded = bytes(buf).decode("latin-1", errors="ignore")
                cleaned = "".join(c for c in decoded if c >= " " or c in "\n\t").strip()
                if cleaned:
                    results.append(cleaned)
    return results


def _extract_pdf_text_fallback(content: bytes) -> str:
    """Trích xuất văn bản cơ bản từ các luồng text (BT..ET) của PDF theo O(n)."""
    chunks: list[str] = []
    pos = 0
    stream_start_marker = b"stream"
    stream_end_marker = b"endstream"

    while True:
        s_idx = content.find(stream_start_marker, pos)
        if s_idx == -1:
            break
        if s_idx >= 3 and content[s_idx - 3 : s_idx] == b"end":
            pos = s_idx + 6
            continue
        data_start = s_idx + 6
        if content[data_start : data_start + 2] == b"\r\n":
            data_start += 2
        elif content[data_start : data_start + 1] in (b"\n", b"\r"):
            data_start += 1
        e_idx = content.find(stream_end_marker, data_start)
        if e_idx == -1:
            break
        pos = e_idx + 9

        raw_stream = content[data_start:e_idx].strip(b"\r\n")
        if not raw_stream or len(raw_stream) > 512_000:
            continue

        header_hint = content[max(0, s_idx - 250) : s_idx]
        if b"/Image" in header_hint:
            continue

        data = raw_stream
        try:
            data = zlib.decompress(raw_stream)
        except Exception:
            pass

        if b"BT" not in data or b"ET" not in data or len(data) > 1_000_000:
            continue

        chunks.extend(_extract_pdf_literals_linear(data))
        if len(chunks) > 5000:
            break
    return " ".join(chunks)


def _extract_pdf_text(content: bytes) -> str:
    try:
        import pypdf  # type: ignore

        reader = pypdf.PdfReader(io.BytesIO(content))
        pages = [page.extract_text() or "" for page in reader.pages]
        text = "\n".join(p.strip() for p in pages if p.strip())
        if text:
            return text
    except ImportError:
        pass
    except Exception as exc:
        logger.warning("pypdf extraction failed, trying fallback: %s", exc)

    return _extract_pdf_text_fallback(content)


def extract_text_from_jd_file(filename: str, content: bytes) -> str:
    lower = (filename or "").lower().strip()
    if not any(lower.endswith(ext) for ext in ALLOWED_JD_EXTENSIONS):
        raise ValueError("Chỉ hỗ trợ file .pdf, .docx, .txt hoặc .md")
    if not content:
        raise ValueError("File tải lên đang rỗng")

    if lower.endswith((".txt", ".md")):
        text = content.decode("utf-8", errors="replace").strip()
    elif lower.endswith(".docx"):
        text = _extract_docx_text(content).strip()
    else:
        text = _extract_pdf_text(content).strip()

    if not text or len(text) < 10:
        raise ValueError(
            "Không đọc được nội dung chữ từ file này (có thể là PDF dạng ảnh scan). "
            "Vui lòng dùng file .docx, .txt hoặc PDF có thể bôi đen chữ."
        )
    return text[:12000]


def _rule_based_jd_fallback(raw_text: str) -> dict:
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    title = lines[0][:120] if lines else None
    norm = normalize(raw_text)
    skills, location, level, salary_min, category_hint = _extract_rule_fields(norm)

    work_mode = None
    if any(k in norm for k in ("remote", "lam tu xa", "wfh", "tai nha")):
        work_mode = "remote"
    elif "hybrid" in norm or "linh hoat" in norm:
        work_mode = "hybrid"
    elif "onsite" in norm or "tai van phong" in norm:
        work_mode = "onsite"

    deadline = None
    d_match = re.search(r"\b(20\d{2}-\d{2}-\d{2})\b", raw_text)
    if d_match:
        deadline = d_match.group(1)
    else:
        d_vn = re.search(r"\b(\d{1,2})/(\d{1,2})/(20\d{2})\b", raw_text)
        if d_vn:
            day, month, year = int(d_vn.group(1)), int(d_vn.group(2)), int(d_vn.group(3))
            if 1 <= month <= 12 and 1 <= day <= 31:
                deadline = f"{year:04d}-{month:02d}-{day:02d}"

    salary_max = None
    range_match = re.search(
        r"(\d{1,3})\s*[-–~tođến]+\s*(\d{1,3})\s*(?:triệu|trieu|tr|m)\b",
        raw_text,
        flags=re.IGNORECASE,
    )
    if range_match:
        s1, s2 = int(range_match.group(1)), int(range_match.group(2))
        if 1 <= s1 <= s2 <= 300:
            salary_min = s1 * 1_000_000
            salary_max = s2 * 1_000_000

    return {
        "title": title,
        "categoryHint": category_hint,
        "location": location,
        "workMode": work_mode,
        "level": level,
        "education": None,
        "salaryMin": salary_min,
        "salaryMax": salary_max,
        "deadline": deadline,
        "skills": skills,
        "description": raw_text[:4000],
        "requirements": None,
        "benefits": None,
    }


def _sanitize_parsed_jd(data: dict, raw_text: str) -> dict:
    fallback = _rule_based_jd_fallback(raw_text)

    work_mode = data.get("workMode")
    if work_mode not in ("onsite", "remote", "hybrid"):
        work_mode = fallback["workMode"]

    level = data.get("level")
    if level not in ("intern", "junior", "middle", "senior"):
        level = fallback["level"]

    def _clean_int(val):
        if isinstance(val, bool) or val is None:
            return None
        try:
            n = int(round(float(val)))
            return n if n > 0 else None
        except (ValueError, TypeError):
            return None

    salary_min = _clean_int(data.get("salaryMin"))
    salary_max = _clean_int(data.get("salaryMax"))
    if salary_min is not None and salary_max is not None and salary_min > salary_max:
        salary_min, salary_max = salary_max, salary_min

    raw_skills = data.get("skills")
    if isinstance(raw_skills, list):
        skills = [str(s).strip() for s in raw_skills if str(s).strip()]
    else:
        skills = fallback["skills"]

    deadline = data.get("deadline")
    if not (isinstance(deadline, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", deadline.strip())):
        deadline = fallback["deadline"]
    else:
        deadline = deadline.strip()

    def _clean_str(val):
        if isinstance(val, str) and val.strip():
            return val.strip()
        return None

    return {
        "title": _clean_str(data.get("title")) or fallback["title"],
        "categoryHint": _clean_str(data.get("categoryHint")) or fallback["categoryHint"],
        "location": _clean_str(data.get("location")) or fallback["location"],
        "workMode": work_mode,
        "level": level,
        "education": _clean_str(data.get("education")),
        "salaryMin": salary_min if salary_min is not None else fallback["salaryMin"],
        "salaryMax": salary_max if salary_max is not None else fallback["salaryMax"],
        "deadline": deadline,
        "skills": skills or fallback["skills"],
        "description": _clean_str(data.get("description")) or fallback["description"],
        "requirements": _clean_str(data.get("requirements")),
        "benefits": _clean_str(data.get("benefits")),
    }


def parse_jd_text(raw_text: str) -> tuple[dict, str]:
    """Bóc tách JD thành JSON khớp JobEditorForm (ưu tiên Groq LLM, dự phòng rule-based)."""
    groq_key, _ = _resolve_groq_config()
    if not groq_key:
        return _rule_based_jd_fallback(raw_text), "fallback"

    try:
        raw = _call_groq(
            JD_PARSE_PROMPT,
            [{"role": "user", "content": f"Nội dung JD:\n\n{raw_text[:8000]}"}],
            temperature=0.0,
            timeout=10.0,
        )
        fence = re.search(r"\{.*\}", raw, flags=re.DOTALL)
        if not fence:
            return _rule_based_jd_fallback(raw_text), "fallback"
        parsed = json.loads(fence.group(0))
        if not isinstance(parsed, dict):
            return _rule_based_jd_fallback(raw_text), "fallback"
        return _sanitize_parsed_jd(parsed, raw_text), "llm"
    except Exception as exc:
        logger.warning("Groq failed in parse_jd_text: %s", exc)
        return _rule_based_jd_fallback(raw_text), "fallback"
