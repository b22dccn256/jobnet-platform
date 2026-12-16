"""Tổng hợp scraped_jobs (hoặc fallback jobs đã duyệt) -> market_insights.

Chạy: python -m analytics.aggregate
"""
import os
from datetime import datetime, timezone
from pathlib import Path
from statistics import median

from dotenv import load_dotenv
from pymongo import MongoClient

from .industry_classifier import compute_industry_trends_with_window

_CRAWLER_DIR = Path(__file__).resolve().parents[1]
load_dotenv(_CRAWLER_DIR.parent / ".env")
load_dotenv(_CRAWLER_DIR / ".env", override=True)


def _format_salary_rows(rows: list[dict]) -> list[dict]:
    formatted = []
    for r in rows:
        mins = [x for x in (r.get("minValues") or []) if isinstance(x, (int, float))]
        maxs = [x for x in (r.get("maxValues") or []) if isinstance(x, (int, float))]
        avg_min = round(r.get("avgMin") or 0)
        avg_max = round(r.get("avgMax") or 0)
        formatted.append(
            {
                "_id": r.get("_id") or "Khác",
                "avgMin": avg_min,
                "avgMax": avg_max,
                "medianMin": round(median(mins)) if mins else avg_min,
                "medianMax": round(median(maxs)) if maxs else avg_max,
                "count": r.get("count", 0),
            }
        )
    return formatted


def aggregate_market_insights(db) -> dict:
    now = datetime.now(timezone.utc)
    period = now.strftime("%Y-%m")

    has_scraped = db.scraped_jobs.count_documents({}) > 0
    if has_scraped:
        source_col = db.scraped_jobs
        salary_pipeline = [
            {
                "$match": {
                    "salaryMin": {"$gte": 3_000_000, "$lte": 200_000_000},
                    "salaryMax": {"$gte": 3_000_000, "$lte": 200_000_000},
                }
            },
            {
                "$group": {
                    "_id": {"$ifNull": ["$category", "Ngành nghề khác"]},
                    "avgMin": {"$avg": "$salaryMin"},
                    "avgMax": {"$avg": "$salaryMax"},
                    "minValues": {"$push": "$salaryMin"},
                    "maxValues": {"$push": "$salaryMax"},
                    "count": {"$sum": 1},
                }
            },
            {"$sort": {"count": -1}},
        ]
        skills_pipeline = [
            {"$unwind": "$skills"},
            {"$group": {"_id": "$skills", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 20},
        ]
        demand_pipeline = [
            {"$match": {"postedAt": {"$ne": None}}},
            {
                "$group": {
                    "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$postedAt"}},
                    "count": {"$sum": 1},
                }
            },
            {"$sort": {"_id": 1}},
        ]
        raw_docs = list(source_col.find({}, {"title": 1, "category": 1, "rawCategory": 1, "skills": 1, "salaryMin": 1, "salaryMax": 1, "source": 1, "postedAt": 1, "scrapedAt": 1}))
        source_name = "scraped_jobs"
    else:
        source_col = db.jobs
        salary_pipeline = [
            {
                "$match": {
                    "status": "approved",
                    "salaryMin": {"$gte": 3_000_000, "$lte": 200_000_000},
                    "salaryMax": {"$gte": 3_000_000, "$lte": 200_000_000},
                }
            },
            {
                "$lookup": {
                    "from": "categories",
                    "localField": "category",
                    "foreignField": "_id",
                    "as": "catInfo",
                }
            },
            {"$unwind": {"path": "$catInfo", "preserveNullAndEmptyArrays": True}},
            {
                "$group": {
                    "_id": {"$ifNull": ["$catInfo.name", "Ngành nghề khác"]},
                    "avgMin": {"$avg": "$salaryMin"},
                    "avgMax": {"$avg": "$salaryMax"},
                    "minValues": {"$push": "$salaryMin"},
                    "maxValues": {"$push": "$salaryMax"},
                    "count": {"$sum": 1},
                }
            },
            {"$sort": {"count": -1}},
        ]
        skills_pipeline = [
            {"$match": {"status": "approved"}},
            {"$unwind": "$skills"},
            {"$group": {"_id": "$skills", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 20},
        ]
        demand_pipeline = [
            {"$match": {"status": "approved", "createdAt": {"$ne": None}}},
            {
                "$group": {
                    "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$createdAt"}},
                    "count": {"$sum": 1},
                }
            },
            {"$sort": {"_id": 1}},
        ]
        cat_map = {c["_id"]: c.get("name", "Ngành nghề khác") for c in db.categories.find({}, {"name": 1})}
        raw_docs = [
            {
                "title": d.get("title"),
                "category": cat_map.get(d.get("category"), "Ngành nghề khác"),
                "skills": d.get("skills") or [],
                "salaryMin": d.get("salaryMin"),
                "salaryMax": d.get("salaryMax"),
                "source": "jobnet.local",
                "postedAt": d.get("createdAt"),
            }
            for d in source_col.find({"status": "approved"})
        ]
        source_name = "jobs"

    salary = _format_salary_rows(list(source_col.aggregate(salary_pipeline)))
    skills = list(source_col.aggregate(skills_pipeline))
    demand = list(source_col.aggregate(demand_pipeline))
    category_trends, source_breakdown, comparison_window = compute_industry_trends_with_window(raw_docs)
    total_analyzed = len(raw_docs)
    iso_year, iso_week, _ = now.isocalendar()
    week_period = f"{iso_year}-W{iso_week:02d}"

    for insight_type, data in (
        ("salary_by_category", salary),
        ("hot_skills", skills),
        ("demand_trend", demand),
        ("category_trends", category_trends),
        ("source_breakdown", source_breakdown),
        ("trend_window", comparison_window),
    ):
        db.market_insights.update_one(
            {"type": insight_type, "period": period},
            {"$set": {"data": data, "generatedAt": now}},
            upsert=True,
        )

    db.market_insights.update_one(
        {"type": "weekly_snapshot", "period": week_period},
        {
            "$set": {
                "data": {
                    "capturedAt": now.isoformat(),
                    "totalAnalyzedJobs": total_analyzed,
                    "comparisonWindow": comparison_window,
                    "categoryShares": [
                        {
                            "category": c["category"],
                            "count": c["count"],
                            "sharePercent": c["sharePercent"],
                        }
                        for c in category_trends
                    ],
                },
                "generatedAt": now,
            }
        },
        upsert=True,
    )

    return {
        "source": source_name,
        "period": period,
        "categories": len(category_trends) or len(salary),
        "skills": len(skills),
        "days": len(demand),
        "sources": len(source_breakdown),
    }


def main():
    client = MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017/jobnet"))
    try:
        db = client.get_default_database()
        summary = aggregate_market_insights(db)
        print(
            f"Done ({summary['source']}, {summary['period']}): "
            f"{summary['categories']} categories, {summary['skills']} skills, "
            f"{summary['days']} days, {summary['sources']} sources"
        )
    finally:
        client.close()


if __name__ == "__main__":
    main()
