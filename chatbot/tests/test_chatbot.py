import os
import sys
import types
import unittest

CHATBOT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if CHATBOT_ROOT not in sys.path:
    sys.path.insert(0, CHATBOT_ROOT)

# Allow running unit tests cleanly even before optional pip packages are installed into a venv.
if "flask" not in sys.modules:
    fake_flask = types.ModuleType("flask")
    fake_flask.Flask = lambda *args, **kwargs: None
    sys.modules["flask"] = fake_flask

if "flask_cors" not in sys.modules:
    fake_cors = types.ModuleType("flask_cors")
    fake_cors.CORS = lambda *args, **kwargs: None
    sys.modules["flask_cors"] = fake_cors

if "dotenv" not in sys.modules:
    fake_dotenv = types.ModuleType("dotenv")
    fake_dotenv.load_dotenv = lambda *args, **kwargs: None
    sys.modules["dotenv"] = fake_dotenv

if "openai" not in sys.modules:
    fake_openai = types.ModuleType("openai")

    class _DummyOpenAI:
        def __init__(self, *args, **kwargs):
            pass

    fake_openai.OpenAI = _DummyOpenAI
    sys.modules["openai"] = fake_openai

if "pymongo" not in sys.modules:
    fake_pymongo = types.ModuleType("pymongo")

    class _DummyClient:
        def __init__(self, *args, **kwargs):
            pass

        def get_default_database(self):
            return None

    fake_pymongo.MongoClient = _DummyClient
    sys.modules["pymongo"] = fake_pymongo

from app.services.extractor import clean_keyword_tokens, detect_intent, extract_filters  # noqa: E402
from app.services.job_search import build_mongo_query, has_meaningful_filters, search_jobs  # noqa: E402
from app.services.llm import generate_reply  # noqa: E402


class ChatbotServicesTest(unittest.TestCase):
    def test_extract_filters_parses_skills_location_level_and_salary(self):
        filters = extract_filters("Tìm việc Junior NestJS và TypeScript tại Hà Nội lương từ 15 triệu")
        self.assertIn("NestJS", filters["skills"])
        self.assertIn("TypeScript", filters["skills"])
        self.assertEqual(filters["location"], "Hà Nội")
        self.assertEqual(filters["level"], "junior")
        self.assertEqual(filters["salary_min"], 15_000_000)

        hourly = extract_filters("tìm việc part-time phục vụ lương trên 25 nghìn một giờ")
        self.assertEqual(hourly["salary_min"], 25_000)

    def test_build_mongo_query_includes_approved_and_filters(self):
        query = build_mongo_query(
            {
                "keyword": "nestjs",
                "skills": ["NestJS"],
                "location": "Hà Nội",
                "level": "junior",
                "salary_min": 15_000_000,
            }
        )
        clauses = query["$and"]
        self.assertIn({"status": "approved"}, clauses)
        self.assertTrue(
            any(
                "$or" in c and any("deadline" in sub for sub in c["$or"])
                for c in clauses
            )
        )
        self.assertTrue(any("skills" in c for c in clauses))
        self.assertTrue(any("location" in c for c in clauses))
        self.assertIn({"level": "junior"}, clauses)

    def test_generate_reply_fallback_without_groq_key(self):
        reply = generate_reply(
            "Tìm việc Python",
            [
                {
                    "title": "Python Developer",
                    "companyName": "SME Việt",
                    "location": "Hà Nội",
                    "salaryMin": 15_000_000,
                    "salaryMax": 25_000_000,
                    "skills": ["Python", "Flask"],
                }
            ],
            [],
        )
        self.assertIn("Python Developer", reply)
        self.assertIn("SME Việt", reply)

    def test_detect_intent_and_bilingual_advisory(self):
        self.assertEqual(detect_intent("lam sao toi uu cv vuot 105 diem"), "career_advice")
        self.assertEqual(detect_intent("xu huong muc luong trung binh nganh IT"), "market_salary")
        self.assertEqual(
            detect_intent("tim viec react tai ha noi", skills=["React"], location="Hà Nội"),
            "job_search",
        )
        en_reply = generate_reply("How to improve my CV?", [], [], intent="career_advice", lang="EN")
        self.assertIn("105-point", en_reply)

    def test_multiturn_context_inherits_previous_skills_and_location(self):
        history = [{"role": "user", "content": "Tìm việc React tại Hà Nội"}]
        followup = extract_filters("Còn lương từ 20 triệu thì sao?", history=history)
        self.assertIn("React", followup["skills"])
        self.assertEqual(followup["location"], "Hà Nội")
        self.assertEqual(followup["salary_min"], 20_000_000)

    def test_extract_filters_understands_it_category_and_typo_salary(self):
        filters = extract_filters("công việc IT lương 12 triêu, intern")
        self.assertEqual(filters["category"], "it")
        self.assertEqual(filters["level"], "intern")
        self.assertEqual(filters["salary_min"], 12_000_000)
        self.assertEqual(filters["intent"], "job_search")
        self.assertFalse(filters["is_meta_conversation"])

    def test_clean_keyword_tokens_strips_stopwords(self):
        self.assertEqual(clean_keyword_tokens("cong viec it luong 12 trieu intern"), ["it"])
        self.assertEqual(clean_keyword_tokens("tim viec luong 15 trieu"), [])

    def test_empty_filters_return_no_jobs(self):
        self.assertFalse(has_meaningful_filters({"keyword": "cong viec"}))
        self.assertEqual(search_jobs({"keyword": "tim viec"}), [])

    def test_build_mongo_query_filters_by_it_category(self):
        query = build_mongo_query({"category": "it", "level": "intern", "salary_min": 12_000_000})
        clauses = query["$and"]
        self.assertIn({"level": "intern"}, clauses)
        self.assertTrue(
            any(
                "$or" in c and any("title" in sub or "skills" in sub for sub in c["$or"])
                for c in clauses
            )
        )


if __name__ == "__main__":
    unittest.main()
