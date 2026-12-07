from flask import Blueprint, jsonify, request

from ..services.extractor import extract_filters
from ..services.job_search import get_market_summary, search_jobs
from ..services.llm import generate_reply

bp = Blueprint("chat", __name__)


@bp.post("/chat")
def chat():
    body = request.get_json(silent=True) or {}
    message = (body.get("message") or "").strip()
    history = body.get("history") or []
    lang = body.get("lang")
    user_context = (body.get("userContext") or "").strip()
    if not message:
        return jsonify({"error": "message is required"}), 400

    filters = extract_filters(message, history=history)  # 1) rule-based + multi-turn context + LLM
    intent = filters.get("intent", "job_search")
    has_job_criteria = bool(
        filters.get("skills")
        or filters.get("location")
        or filters.get("salary_min")
        or filters.get("level")
    )
    jobs = search_jobs(filters)                          # 2) truy vấn MongoDB (có JD chi tiết + nới lỏng)
    ui_jobs = jobs if (intent == "job_search" or has_job_criteria) else []
    market_summary = get_market_summary()                # 3) số liệu thị trường thực tế để tư vấn lương/kỹ năng
    reply = generate_reply(
        message,
        jobs,
        history,
        intent=intent,
        market_summary=market_summary,
        lang=lang,
        user_context=user_context,
    )

    return jsonify({"reply": reply, "filters": filters, "jobs": ui_jobs})
