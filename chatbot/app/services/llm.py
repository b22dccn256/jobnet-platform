import json
import logging
import os
import re
from pathlib import Path

import httpx
from dotenv import load_dotenv
from openai import OpenAI

from ..config import GEMINI_API_KEY, GEMINI_MODEL, GROQ_API_KEY, GROQ_BASE_URL, GROQ_MODEL

logger = logging.getLogger(__name__)
_ROOT_ENV = Path(__file__).resolve().parents[3] / ".env"
_SERVICE_ENV = Path(__file__).resolve().parents[2] / ".env"

_GROQ_FALLBACK_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"]
_GEMINI_FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"]
_UNAVAILABLE_MODELS: set[str] = set()

SYSTEM_PROMPT = (
    "Bạn là Chuyên gia Tư vấn Nghề nghiệp & Tuyển dụng AI (JobNet Career Mentor).\n"
    "QUY TẮC ĐỘ DÀI & ĐỊNH DẠNG CHAT (BẮT BUỘC TUÂN THỦ):\n"
    "- NGẮN GỌN, ĐÚNG TRỌNG TÂM: Mỗi tin nhắn chỉ khoảng 80–150 từ (tối đa 3–5 ý gạch đầu dòng ngắn). "
    "Người dùng hỏi gì trả lời đúng ý đó trước; TUYỆT ĐỐI KHÔNG đổ dồn cả bài báo cáo dài (vừa chấm toàn bộ CV, vừa phân tích JD, vừa ra đề phỏng vấn, vừa lập lộ trình 6 tuần) vào 1 tin nhắn.\n"
    "- ĐỊNH DẠNG KHUNG CHAT: KHÔNG dùng bảng Markdown (|...|), KHÔNG dùng tiêu đề (#, ##, ###), KHÔNG dùng đường kẻ ngang (---) hay emoji số (1️⃣, 2️⃣). "
    "Chỉ dùng câu văn tự nhiên, gạch đầu dòng '-' và in đậm **từ khóa quan trọng**.\n"
    "- KHÔNG LẶP LẠI THẺ VIỆC LÀM: Giao diện bên dưới tin nhắn ĐÃ tự động hiện thẻ công việc (lương, địa điểm, nút Xem chi tiết), nên trong lời chat chỉ nêu tên 1–2 việc phù hợp nhất kèm nhận xét ngắn gọn vì sao hợp/thiếu gì.\n\n"
    "NGUYÊN TẮC CHUYÊN MÔN:\n"
    "1. Cá nhân hóa (khi có Hồ sơ & Điểm 105đ): Nêu ngắn gọn tổng điểm phù hợp, 1–2 điểm mạnh sẵn có và 1–2 khoảng trống kỹ năng (Skill Gap) quan trọng nhất cần bổ sung vào CV để tăng điểm.\n"
    "2. Dữ liệu thật 100%: CHỈ nhắc tới công việc và mức lương có trong dữ liệu CSDL được cung cấp, tuyệt đối không tự bịa công ty hay tin tuyển dụng.\n"
    "3. Dẫn dắt hội thoại từng bước: Kết thúc bằng ĐÚNG 1 câu hỏi ngắn (1 dòng) để người dùng chọn bước tiếp theo (ví dụ: muốn sửa CV tăng điểm 105đ, hỏi sâu về lương/quyền lợi, hay luyện phỏng vấn vị trí đó).\n"
    "4. Ngôn ngữ trong sáng: Trả lời thuần Tiếng Việt tự nhiên (hoặc thuần Tiếng Anh nếu người dùng chat tiếng Anh), tuyệt đối không lẫn từ tiếng Trung hay ký tự lạ."
)

EXTRACT_PROMPT = (
    "Bạn là bộ phân tích câu hỏi tìm việc tiếng Việt/Anh. Hãy trích xuất thông tin và CHỈ trả về JSON hợp lệ "
    "theo đúng cấu trúc: "
    '{"keyword": string|null, "skills": string[], "location": string|null, "salary_min": number|null, "level": "intern"|"junior"|"middle"|"senior"|null}. '
    "Lưu ý salary_min phải quy đổi sang VND (ví dụ 15 triệu -> 15000000). Nếu không có thông tin nào thì để null hoặc []."
)


def _resolve_runtime_keys() -> tuple[str, str, str, str]:
    """Luôn đồng bộ .env mới nhất để cập nhật GEMINI_API_KEY / GROQ_API_KEY tức thì không cần restart."""
    if _ROOT_ENV.exists():
        load_dotenv(_ROOT_ENV, override=True)
    if _SERVICE_ENV.exists():
        load_dotenv(_SERVICE_ENV, override=True)
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip() or GEMINI_API_KEY.strip()
    gemini_model = os.getenv("GEMINI_MODEL", "").strip() or GEMINI_MODEL or "gemini-2.5-flash"
    groq_key = os.getenv("GROQ_API_KEY", "").strip() or GROQ_API_KEY.strip()
    groq_model = os.getenv("GROQ_MODEL", "").strip() or GROQ_MODEL or "openai/gpt-oss-120b"
    return gemini_key, gemini_model, groq_key, groq_model


def _call_gemini(system_instruction: str, messages: list[dict], temperature: float, timeout: float) -> str:
    gemini_key, gemini_model, _, _ = _resolve_runtime_keys()
    if not gemini_key:
        raise RuntimeError("GEMINI_API_KEY is not configured")

    contents = []
    for msg in messages:
        role = "model" if msg.get("role") == "assistant" else "user"
        text = str(msg.get("content") or "").strip()
        if text:
            contents.append({"role": role, "parts": [{"text": text}]})

    payload = {
        "systemInstruction": {"parts": [{"text": system_instruction}]},
        "contents": contents,
        "generationConfig": {"temperature": temperature, "maxOutputTokens": 1200},
    }

    is_vertex_express = gemini_key.startswith("AQ.")
    candidates = [gemini_model] + [m for m in _GEMINI_FALLBACK_MODELS if m != gemini_model]
    last_err = None
    for model_id in candidates:
        cache_tag = f"gemini:{gemini_key[:8]}:{model_id}"
        if cache_tag in _UNAVAILABLE_MODELS:
            continue
        if is_vertex_express:
            url = f"https://aiplatform.googleapis.com/v1/publishers/google/models/{model_id}:generateContent"
        else:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_id}:generateContent"
        try:
            with httpx.Client(timeout=timeout) as client:
                resp = client.post(url, params={"key": gemini_key}, json=payload)
                if resp.status_code in (400, 401, 403, 404):
                    _UNAVAILABLE_MODELS.add(cache_tag)
                resp.raise_for_status()
                data = resp.json()
                parts = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [])
                )
                text = "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
                if text:
                    return text
        except Exception as exc:
            last_err = exc
            logger.warning("Gemini model %s failed: %s", model_id, exc)
    raise last_err if last_err else RuntimeError("Gemini models unavailable")


def _call_groq(system_instruction: str, messages: list[dict], temperature: float, timeout: float) -> str:
    _, _, groq_key, groq_model = _resolve_runtime_keys()
    if not groq_key:
        raise RuntimeError("GROQ_API_KEY is not configured")

    client = OpenAI(api_key=groq_key, base_url=GROQ_BASE_URL)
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


def _smart_completion(system_instruction: str, messages: list[dict], temperature: float = 0.35, timeout: float = 14.0) -> tuple[str, str]:
    """Ưu tiên gọi Google Gemini (tiếng Việt & tư vấn sâu), tự động fallback sang Groq nếu chưa có key hoặc lỗi."""
    gemini_key, _, groq_key, _ = _resolve_runtime_keys()
    if gemini_key:
        try:
            return _call_gemini(system_instruction, messages, temperature, timeout), "gemini"
        except Exception as exc:
            logger.warning("Falling back from Gemini to Groq: %s", exc)

    if groq_key:
        return _call_groq(system_instruction, messages, temperature, timeout), "groq"

    raise RuntimeError("Neither GEMINI_API_KEY nor GROQ_API_KEY is configured")


def _format_jobs_summary(jobs: list[dict]) -> str:
    if not jobs:
        return "Không tìm thấy việc làm khớp trực tiếp với bộ lọc hiện tại trong cơ sở dữ liệu."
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
        detail = f"{idx}. {j.get('title', 'Việc làm')}{comp_part} ({loc}{f', {mode}' if mode else ''}{f', level {lvl}' if lvl else ''}, lương {sal_str}) | Kỹ năng: [{skills}]"
        if j.get("requirements"):
            detail += f" | Yêu cầu: {j['requirements']}"
        if j.get("benefits"):
            detail += f" | Quyền lợi: {j['benefits']}"
        lines.append(detail)
    return "\n".join(lines)


def _offline_fallback_reply(jobs: list[dict], intent: str, market_summary: str, is_en: bool) -> str:
    if intent == "career_advice":
        return (
            "To boost your CV score on JobNet's 105-point scale, focus on matching JD skills (35pt), quantifying real work experience (25pt), and adding hands-on project tech stacks (10pt)."
            if is_en
            else "Để tối ưu CV vượt mốc 90/105đ trên JobNet, bạn nên ưu tiên: (1) Bổ sung từ khóa kỹ năng khớp JD (35đ), (2) Ghi rõ thời gian & thành tích kinh nghiệm (25đ), và (3) Liệt kê công nghệ trong các dự án thực tế (10đ)."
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
    user_context: str = "",
) -> str:
    is_en = str(lang or "").upper() == "EN"
    gemini_key, _, groq_key, _ = _resolve_runtime_keys()

    if not gemini_key and not groq_key:
        return _offline_fallback_reply(jobs, intent, market_summary, is_en)

    try:
        safe_history = [
            {
                "role": m.get("role", "user"),
                "content": (
                    str(m.get("content", ""))[:450] + "…"
                    if m.get("role") == "assistant" and len(str(m.get("content", ""))) > 450
                    else str(m.get("content", ""))
                ),
            }
            for m in (history or [])[-6:]
            if m.get("role") in ("user", "assistant")
        ]
        context_parts = [
            f"Ngôn ngữ ưu tiên phản hồi: {'English' if is_en else 'Theo ngôn ngữ câu hỏi của người dùng (mặc định Tiếng Việt)'}",
            f"Nhóm ý định câu hỏi: {intent}",
        ]
        if user_context:
            context_parts.append(f"Hồ sơ ứng viên đang đăng nhập & Điểm chấm 105đ:\n{user_context}")
        context_parts.append(f"Danh sách việc làm liên quan tìm được từ CSDL:\n{_format_jobs_summary(jobs)}")
        if market_summary:
            context_parts.append(f"Số liệu tham chiếu thị trường thực tế:\n{market_summary}")
        context_parts.append(
            f"Tin nhắn hiện tại của người dùng: {message}\n"
            "(Yêu cầu định dạng: Trả lời súc tích 80–150 từ, tối đa 3–5 ý ngắn đúng trọng tâm câu hỏi trên, KHÔNG kẻ bảng Markdown |...|, kết thúc bằng 1 câu hỏi gợi mở ngắn)."
        )

        turn_messages = [*safe_history, {"role": "user", "content": "\n\n".join(context_parts)}]
        reply_text, _ = _smart_completion(SYSTEM_PROMPT, turn_messages, temperature=0.35, timeout=15.0)
        return reply_text or _offline_fallback_reply(jobs, intent, market_summary, is_en)
    except Exception as exc:
        logger.warning("Both Gemini and Groq failed in generate_reply: %s", exc)
        return _offline_fallback_reply(jobs, intent, market_summary, is_en)


def extract_with_llm(message: str) -> dict:
    """Yêu cầu Gemini/Groq trích JSON {keyword, skills, location, salary_min, level}."""
    gemini_key, _, groq_key, _ = _resolve_runtime_keys()
    if (not gemini_key and not groq_key) or not message.strip():
        return {}

    try:
        raw, _ = _smart_completion(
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
