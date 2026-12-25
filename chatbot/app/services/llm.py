import json
import logging
import os
import re
from pathlib import Path

from dotenv import load_dotenv
from openai import OpenAI

from ..config import GROQ_API_KEY, GROQ_BASE_URL, GROQ_MODEL

logger = logging.getLogger(__name__)
_ROOT_ENV = Path(__file__).resolve().parents[3] / ".env"
_SERVICE_ENV = Path(__file__).resolve().parents[2] / ".env"

# Ưu tiên mô hình LLaMA 3.3 70B theo cấu hình báo cáo, kèm model Groq dự phòng nếu tài khoản bị giới hạn quyền.
_GROQ_FALLBACK_MODELS = [
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
]
_UNAVAILABLE_MODELS: set[str] = set()

SYSTEM_PROMPT = (
    "Bạn là Trợ lý AI Tìm việc & Cố vấn Nghề nghiệp thông minh của nền tảng tuyển dụng JobNet.\n"
    "Phong cách trả lời: tự nhiên, thực tế, chủ động và ngắn gọn (khoảng 75–135 từ).\n"
    "Quy tắc bắt buộc:\n"
    "1. CHỈ giới thiệu các công việc có thật trong danh sách dữ liệu được cung cấp; tuyệt đối không tự bịa tên công ty hay tin tuyển dụng.\n"
    "2. Khi có việc phù hợp: nêu nhanh 1–2 vị trí nổi bật nhất kèm **lý do khớp** (kỹ năng trùng, địa điểm/remote, mức lương); không lặp lại nguyên văn cả thẻ việc làm vì giao diện đã hiển thị thẻ ngay bên dưới.\n"
    "3. Khi người dùng yêu cầu dịch, giải thích lại, tóm tắt hoặc nói tiếp về câu trả lời trước đó (ví dụ 'giải thích bằng tiếng Việt đi'): HÃY DỰA TRỰC TIẾP VÀO LỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ để trả lời đúng yêu cầu, tuyệt đối không báo 'không tìm thấy việc làm'.\n"
    "4. Khi người dùng hỏi chi tiết JD, so sánh vị trí, hỏi lương hay cách chuẩn bị phỏng vấn: dựa trực tiếp vào mục Yêu cầu, Quyền lợi và Số liệu thị trường được cung cấp để tư vấn sát thực tế.\n"
    "5. Định dạng gọn đẹp cho khung chat: dùng câu ngắn, gạch đầu dòng '-' và in đậm **từ khóa**; KHÔNG dùng bảng Markdown (|...|), KHÔNG dùng tiêu đề lớn (#, ##) hay ký tự ngoại ngữ lạ.\n"
    "6. Kết thúc bằng ĐÚNG 1 câu hỏi gợi mở ngắn (1 dòng) để dẫn dắt bước tiếp theo.\n"
    "7. Trả lời đúng ngôn ngữ người dùng đang yêu cầu hoặc sử dụng (ưu tiên yêu cầu rõ ràng trong tin nhắn như 'tiếng Việt' / 'English')."
)

EXTRACT_PROMPT = (
    "Bạn là bộ phân tích câu hỏi tìm việc tiếng Việt/Anh. Hãy trích xuất thông tin và CHỈ trả về JSON hợp lệ "
    "theo đúng cấu trúc: "
    '{"keyword": string|null, "skills": string[], "location": string|null, "salary_min": number|null, "level": "intern"|"junior"|"middle"|"senior"|null}. '
    "Lưu ý salary_min phải quy đổi sang VND (ví dụ 15 triệu -> 15000000). Nếu không có thông tin nào thì để null hoặc []."
)


def _resolve_groq_config() -> tuple[str, str]:
    """Đọc lại biến môi trường Groq để nhận cập nhật mới nếu người dùng chỉnh .env."""
    if _ROOT_ENV.exists():
        load_dotenv(_ROOT_ENV, override=True)
    if _SERVICE_ENV.exists():
        load_dotenv(_SERVICE_ENV, override=True)
    groq_key = os.getenv("GROQ_API_KEY", "").strip() or GROQ_API_KEY.strip()
    groq_model = os.getenv("GROQ_MODEL", "").strip() or GROQ_MODEL or "llama-3.3-70b-versatile"
    return groq_key, groq_model


def _call_groq(system_instruction: str, messages: list[dict], temperature: float, timeout: float) -> str:
    groq_key, groq_model = _resolve_groq_config()
    if not groq_key:
        raise RuntimeError("GROQ_API_KEY is not configured")

    client = OpenAI(api_key=groq_key, base_url=GROQ_BASE_URL, max_retries=0)
    full_messages = [{"role": "system", "content": system_instruction}, *messages]
    candidates = [groq_model] + [m for m in _GROQ_FALLBACK_MODELS if m != groq_model]
    last_err = None
    for model_id in candidates:
        cache_tag = f"groq:{groq_key[:8]}:{model_id}"
        if cache_tag in _UNAVAILABLE_MODELS:
            continue
        try:
            res = client.chat.completions.create(
                model=model_id,
                messages=full_messages,
                temperature=temperature,
                timeout=timeout,
            )
            text = (res.choices[0].message.content or "").strip()
            if text:
                return text
        except Exception as exc:
            err_str = str(exc)
            if "404" in err_str or "model_not_found" in err_str or "401" in err_str:
                _UNAVAILABLE_MODELS.add(cache_tag)
            last_err = exc
            logger.warning("Groq model %s failed: %s", model_id, exc)
    raise last_err if last_err else RuntimeError("No Groq model succeeded")


def _format_jobs_summary(jobs: list[dict], detailed: bool = False) -> str:
    if not jobs:
        return "Không tìm thấy việc làm khớp với tiêu chí hiện tại trong cơ sở dữ liệu."
    lines = []
    for idx, j in enumerate(jobs[:5], start=1):
        sal_min = j.get("salaryMin")
        sal_max = j.get("salaryMax")
        if sal_min and sal_max:
            sal_str = f"{round(sal_min / 1_000_000)}-{round(sal_max / 1_000_000)} triệu VND"
        elif sal_min:
            sal_str = f"từ {round(sal_min / 1_000_000)} triệu VND"
        else:
            sal_str = "thỏa thuận"
        loc = j.get("location") or "chưa rõ địa điểm"
        mode = j.get("workMode") or ""
        lvl = j.get("level") or ""
        skills = ", ".join(j.get("skills") or [])
        company = j.get("companyName") or ""
        comp_part = f" tại {company}" if company else ""
        meta = loc
        if mode:
            meta += f", {mode}"
        if lvl:
            meta += f", {lvl}"
        line = f"{idx}. {j.get('title', 'Việc làm')}{comp_part} ({meta}, lương {sal_str}) | Kỹ năng: {skills}"
        if detailed:
            if j.get("requirements"):
                line += f" | Yêu cầu: {j['requirements']}"
            if j.get("benefits"):
                line += f" | Quyền lợi: {j['benefits']}"
        lines.append(line)
    return "\n".join(lines)


def _offline_fallback_reply(jobs: list[dict], intent: str, market_summary: str, is_en: bool) -> str:
    if intent == "career_advice":
        return (
            "To boost your CV score on JobNet's 105-point scale, focus on matching JD skills (35pt), quantifying work experience (25pt), and adding project tech stacks (10pt)."
            if is_en
            else "Để tối ưu CV vượt mốc 90/105đ trên JobNet, bạn nên ưu tiên: (1) Bổ sung từ khóa kỹ năng khớp JD (35đ), (2) Ghi rõ thời gian & kinh nghiệm thực tế (25đ), và (3) Liệt kê công nghệ trong các dự án cá nhân (10đ)."
        )
    if intent == "market_salary" and market_summary:
        return market_summary
    if not jobs:
        return (
            "No matching jobs found right now. Try broadening your skills, location, or salary filter."
            if is_en
            else "Hiện chưa tìm thấy việc làm phù hợp. Bạn thử tìm theo kỹ năng phổ biến như TypeScript, React, Python hoặc chọn địa điểm khác nhé."
        )
    prefix = f"Found {len(jobs)} matching job(s):" if is_en else f"Tìm thấy {len(jobs)} việc làm phù hợp:"
    return f"{prefix}\n{_format_jobs_summary(jobs)}"


def generate_reply(
    message: str,
    jobs: list[dict],
    history: list[dict],
    intent: str = "job_search",
    market_summary: str = "",
    lang: str | None = None,
    is_meta_conversation: bool = False,
    is_topic_reset: bool = False,
) -> str:
    msg_lower = message.lower()
    if any(k in msg_lower for k in ("tiếng việt", "tieng viet", "vietnamese")):
        is_en = False
        lang_hint = "BẮT BUỘC trả lời hoàn toàn bằng Tiếng Việt"
    elif any(k in msg_lower for k in ("tiếng anh", "tieng anh", "in english")):
        is_en = True
        lang_hint = "MUST reply completely in English"
    else:
        is_en = str(lang or "").upper() == "EN"
        lang_hint = "English" if is_en else "Tiếng Việt (hoặc theo ngôn ngữ của câu hỏi)"

    if is_topic_reset and not jobs:
        return (
            "Got it! Let's start fresh. What new role, skills, location, or salary range would you like to look for?"
            if is_en
            else "Đã rõ! Mình chuyển sang tìm kiếm mới nhé. Bạn đang muốn tìm vị trí, ngành nghề, kỹ năng, địa điểm hay mức lương nào?"
        )

    groq_key, _ = _resolve_groq_config()

    if not groq_key:
        return _offline_fallback_reply(jobs, intent, market_summary, is_en)

    try:
        safe_history = [
            {
                "role": m.get("role", "user"),
                "content": str(m.get("content", ""))[:1500 if m.get("role") == "assistant" else 500],
            }
            for m in (history or [])[-6:]
            if m.get("role") in ("user", "assistant")
        ]
        if is_meta_conversation:
            context_parts = [
                f"Yêu cầu ngôn ngữ: {lang_hint}",
                "Ngữ cảnh: Người dùng đang yêu cầu dịch, giải thích lại hoặc trao đổi tiếp về câu trả lời ngay trước đó trong lịch sử hội thoại (KHÔNG phải tìm kiếm việc làm mới).",
                f"Tin nhắn hiện tại của người dùng: {message}",
            ]
        else:
            context_parts = [
                f"Yêu cầu ngôn ngữ: {lang_hint}",
                f"Ý định câu hỏi: {intent}",
                f"Danh sách việc làm thật (đã xếp hạng theo độ khớp) từ MongoDB:\n{_format_jobs_summary(jobs, detailed=True)}",
            ]
            if market_summary:
                context_parts.append(f"Số liệu tham chiếu thị trường:\n{market_summary}")
            context_parts.append(f"Câu hỏi của người dùng: {message}")

        turn_messages = [*safe_history, {"role": "user", "content": "\n\n".join(context_parts)}]
        reply_text = _call_groq(SYSTEM_PROMPT, turn_messages, temperature=0.3, timeout=14.0)
        return reply_text or _offline_fallback_reply(jobs, intent, market_summary, is_en)
    except Exception as exc:
        logger.warning("Groq failed in generate_reply: %s", exc)
        return _offline_fallback_reply(jobs, intent, market_summary, is_en)


def extract_with_llm(message: str) -> dict:
    """Cơ chế dự phòng: gọi Groq LLaMA 3.3 trích xuất JSON {keyword, skills, location, salary_min, level}."""
    if is_topic_reset and not jobs:
        return (
            "Got it! Let's start fresh. What new role, skills, location, or salary range would you like to look for?"
            if is_en
            else "Đã rõ! Mình chuyển sang tìm kiếm mới nhé. Bạn đang muốn tìm vị trí, ngành nghề, kỹ năng, địa điểm hay mức lương nào?"
        )

    groq_key, _ = _resolve_groq_config()
    if not groq_key or not message.strip():
        return {}

    try:
        raw = _call_groq(
            EXTRACT_PROMPT,
            [{"role": "user", "content": message}],
            temperature=0.0,
            timeout=10.0,
        )
        fence = re.search(r"\{.*\}", raw, flags=re.DOTALL)
        if not fence:
            return {}
        parsed = json.loads(fence.group(0))
        if not isinstance(parsed, dict):
            return {}
        return {
            "keyword": parsed.get("keyword"),
            "skills": parsed.get("skills") if isinstance(parsed.get("skills"), list) else [],
            "location": parsed.get("location"),
            "salary_min": parsed.get("salary_min") if isinstance(parsed.get("salary_min"), (int, float)) else None,
            "level": parsed.get("level"),
        }
    except Exception:
        return {}
