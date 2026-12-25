from flask import Blueprint, jsonify, request

from ..services.cv_parser import extract_text_from_cv_file, parse_cv_text
from ..services.extractor import extract_filters
from ..services.jd_parser import extract_text_from_jd_file, parse_jd_text
from ..services.job_search import get_market_summary, search_jobs
from ..services.llm import generate_reply

bp = Blueprint("chat", __name__)


@bp.post("/chat")
def chat():
    body = request.get_json(silent=True) or {}
    message = (body.get("message") or "").strip()
    history = body.get("history") or []
    lang = body.get("lang")
    if not message:
        return jsonify({"error": "message is required"}), 400

    filters = extract_filters(message, history=history)
    intent = filters.get("intent", "job_search")
    is_meta = bool(filters.get("is_meta_conversation"))
    is_topic_reset = bool(filters.get("is_topic_reset"))
    has_structured_criteria = bool(
        filters.get("skills")
        or filters.get("location")
        or filters.get("level")
        or filters.get("salary_min")
        or filters.get("category")
    )
    should_search_jobs = (
        not is_meta
        and intent == "job_search"
        and (not is_topic_reset or has_structured_criteria)
    )
    jobs = search_jobs(filters) if should_search_jobs else []
    market_summary = (
        get_market_summary()
        if (not is_meta and not is_topic_reset and intent in ("market_salary", "career_advice"))
        else ""
    )
    # Khi người dùng chủ động đổi chủ đề hoặc nêu rõ kỹ năng/ngành mới, bỏ lịch sử cũ để tránh nhiễu ngữ cảnh
    is_fresh_topic = is_topic_reset or (
        not is_meta
        and intent == "job_search"
        and bool(filters.get("skills") or filters.get("category"))
    )
    effective_history = [] if is_fresh_topic else history
    reply = generate_reply(
        message,
        jobs,
        effective_history,
        intent=intent,
        market_summary=market_summary,
        lang=lang,
        is_meta_conversation=is_meta,
        is_topic_reset=is_topic_reset and not has_structured_criteria,
    )

    return jsonify({"reply": reply, "filters": filters, "jobs": jobs})


@bp.post("/parse-jd")
def parse_jd():
    """Nhận file JD (.pdf, .docx, .txt, .md) hoặc raw text và bóc tách sang JSON cho form đăng tin."""
    raw_text = ""
    filename = "jd.txt"

    if "file" in request.files:
        uploaded = request.files["file"]
        filename = (uploaded.filename or "jd.txt").strip()
        content = uploaded.read()
        print(f"[PARSE-JD] received file={filename} size={len(content)}B", flush=True)
        if len(content) > 5 * 1024 * 1024:
            return jsonify({"error": "File JD vượt quá dung lượng tối đa 5MB"}), 400
        try:
            raw_text = extract_text_from_jd_file(filename, content)
            print(f"[PARSE-JD] extracted text len={len(raw_text)}", flush=True)
        except ValueError as exc:
            print(f"[PARSE-JD] extract error: {exc}", flush=True)
            return jsonify({"error": str(exc)}), 400
        except Exception as exc:
            print(f"[PARSE-JD] extract exception: {exc}", flush=True)
            return jsonify({"error": f"Không thể đọc file JD: {exc}"}), 400
    else:
        body = request.get_json(silent=True) or {}
        raw_text = (body.get("text") or "").strip()
        filename = (body.get("filename") or "jd.txt").strip()
        if len(raw_text) < 10:
            return jsonify({"error": "Vui lòng tải lên file JD (.pdf, .docx, .txt) hoặc nhập nội dung JD"}), 400

    parsed, mode = parse_jd_text(raw_text)
    print(f"[PARSE-JD] done mode={mode} title={parsed.get('title')!r}", flush=True)
    return jsonify({"filename": filename, "text": raw_text, "parsed": parsed, "mode": mode})


@bp.post("/parse-cv")
def parse_cv():
    """Nhận file CV (.pdf, .docx, .txt, .md) hoặc raw text và bóc tách sang JSON hồ sơ ứng viên."""
    raw_text = ""
    filename = "cv.txt"

    if "file" in request.files:
        uploaded = request.files["file"]
        filename = (uploaded.filename or "cv.txt").strip()
        content = uploaded.read()
        print(f"[PARSE-CV] received file={filename} size={len(content)}B", flush=True)
        if len(content) > 5 * 1024 * 1024:
            return jsonify({"error": "File CV vượt quá dung lượng tối đa 5MB"}), 400
        try:
            raw_text = extract_text_from_cv_file(filename, content)
            print(f"[PARSE-CV] extracted text len={len(raw_text)}", flush=True)
        except ValueError as exc:
            print(f"[PARSE-CV] extract error: {exc}", flush=True)
            return jsonify({"error": str(exc)}), 400
        except Exception as exc:
            print(f"[PARSE-CV] extract exception: {exc}", flush=True)
            return jsonify({"error": f"Không thể đọc file CV: {exc}"}), 400
    else:
        body = request.get_json(silent=True) or {}
        raw_text = (body.get("text") or "").strip()
        filename = (body.get("filename") or "cv.txt").strip()
        if len(raw_text) < 10:
            return jsonify({"error": "Vui lòng tải lên file CV (.pdf, .docx, .txt) hoặc nhập nội dung CV"}), 400

    parsed, mode = parse_cv_text(raw_text)
    print(f"[PARSE-CV] done mode={mode} skills={len(parsed.get('skills') or [])}", flush=True)
    return jsonify({"filename": filename, "text": raw_text, "parsed": parsed, "mode": mode})
