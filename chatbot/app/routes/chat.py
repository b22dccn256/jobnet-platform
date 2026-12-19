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
    if not message:
        return jsonify({"error": "message is required"}), 400

    filters = extract_filters(message, history=history)
    intent = filters.get("intent", "job_search")
    is_meta = bool(filters.get("is_meta_conversation"))
    jobs = [] if is_meta else search_jobs(filters)
    market_summary = (
        get_market_summary()
        if (not is_meta and intent in ("market_salary", "career_advice"))
        else ""
    )
    reply = generate_reply(
        message,
        jobs,
        history,
        intent=intent,
        market_summary=market_summary,
        lang=lang,
        is_meta_conversation=is_meta,
    )

    return jsonify({"reply": reply, "filters": filters, "jobs": jobs})
