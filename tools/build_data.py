#!/usr/bin/env python3
"""Build data/app-data.json from `data/source/sheet_source.xlsx` + `data/source/lessons.json`.

Run: python tools/build_data.py
"""
import datetime as dt
import hashlib
import json
import re
import sys
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
XLSX = ROOT / "data" / "source" / "sheet_source.xlsx"
TG_JSON = ROOT / "data" / "source" / "lessons.json"
OUT = ROOT / "data" / "app-data.json"

CHANNEL = "abdkalrifaee"
SHEET_ID = "1ri8oWplcFZR_-DQxa0idv3DOBlYcPS7-aP7HfpK2xkM"
ACTIVE_MAX = "2026-12-13"
HORIZON = "2027-01-07"

SUBJECTS = [
    {"key": "tafsir", "name": "التفسير", "book": "كتاب تفسير آيات الأحكام",
     "has_plate": True, "color": "#2E7D6E"},
    {"key": "hadith", "name": "الحديث", "book": "كتاب طرح التثريب في شرح التقريب",
     "has_plate": True, "color": "#7A5A35"},
    {"key": "fikh", "name": "الفقه", "book": "كتاب فتح المعين بشرح قرَّة العين",
     "has_plate": True, "color": "#35618F"},
    {"key": "term", "name": "مصطلح الحديث", "book": "كتاب نزهة النظر في شرح نخبة الفكر",
     "has_plate": True, "color": "#5B6E4A"},
    {"key": "sufi", "name": "التصوف", "book": "كتاب التعرُّف لمذهب أهل التَّتصوف",
     "has_plate": True, "color": "#8C5A7A"},
    {"key": "nahw", "name": "النحو", "book": "كتاب الإعراب عن قواعد الإعراب",
     "has_plate": True, "color": "#9A7B33"},
    {"key": "usul", "name": "أصول الفقه", "book": "كتاب سلم الوصول إلى علم الأصول",
     "has_plate": False, "color": "#B4442F"},
]
SUBJ_BY_KEY = {s["key"]: s for s in SUBJECTS}
TG_SUBJECT_MAP = {
    "التفسير": "tafsir", "الحديث": "hadith", "الفقه": "fikh",
    "مصطلح الحديث": "term", "أصول الفقه": "usul", "التصوف": "sufi", "النحو": "nahw",
}
WEEKDAYS = {"الإثنين": "الاثنين", "الأثنين": "الاثنين", "الاثنين": "الاثنين"}
PROD_DEFAULTS = {
    "needs_edit": False, "edited": False, "uploaded": False, "published": False,
    "audio_published": False, "archived": False, "editor": "", "publisher": "",
    "archive_location": "", "status": "", "reel_ideas": False,
    "content_archive": False, "content_link": "", "has_lesson": False,
}
TRUE_WORDS = {"نعم", "تم", "صح", "true", "yes", "y", "1", "✔", "✓", "مونتاج", "جاهز"}

anomalies = []


# ---------------------------------------------------------------- helpers
DIACRITICS = re.compile(r"[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]")


def norm(text):
    """Normalize Arabic for book/plate comparison."""
    if text is None:
        return ""
    s = str(text)
    s = DIACRITICS.sub("", s)
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
    s = s.replace("ة", "ه").replace("ى", "ي")
    s = re.sub(r"\s+", " ", s).strip()
    if s.startswith("كتاب"):
        s = s[len("كتاب"):].strip()
    s = re.sub(r"([\u0621-\u064A])\1+", r"\1", s)
    return re.sub(r"\s+", " ", s)


PLATE_BY_NORM = {norm(s["book"]): s["book"] for s in SUBJECTS}


def canon_book(raw):
    if raw is None:
        return None
    raw = str(raw).strip()
    if not raw:
        return None
    key = norm(raw)
    if key in PLATE_BY_NORM:
        return PLATE_BY_NORM[key]
    for plate_key, plate_book in PLATE_BY_NORM.items():
        if len(key) >= 10 and key in plate_key:
            return plate_book
    return raw


def as_text(value):
    if value is None:
        return ""
    if isinstance(value, dt.datetime):
        return value.date().isoformat()
    return str(value).replace("\r", " ").strip()


def as_bool(value):
    if value is True:
        return True
    if value is False or value is None:
        return False
    if isinstance(value, (int, float)):
        return bool(value) and value > 0
    return str(value).strip().lower() in TRUE_WORDS


def as_int(value):
    """Sheet cell -> positive lesson number, or None."""
    if value is None:
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return int(value) if value and value > 0 else None
    text = str(value).strip()
    if not text or "لا يوجد" in text:
        return None
    digits = re.findall(r"\d+", text)
    if not digits:
        return None
    num = int(digits[-1])
    return num if num > 0 else None


def as_iso(value):
    if value is None:
        return None
    if isinstance(value, dt.datetime):
        return value.date().isoformat()
    if isinstance(value, dt.date):
        return value.isoformat()
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        try:
            return (dt.date(1899, 12, 30) + dt.timedelta(days=int(value))).isoformat()
        except Exception:
            return None
    text = str(value).strip()
    if not text:
        return None
    m = re.match(r"^(\d{4})-(\d{1,2})-(\d{1,2})", text)
    if m:
        return dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3))).isoformat()
    m = re.match(r"^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$", text)
    if m:
        return dt.date(int(m.group(3)), int(m.group(2)), int(m.group(1))).isoformat()
    return None


def fix_weekday(value, iso):
    text = as_text(value)
    text = WEEKDAYS.get(text, text)
    if not text and iso:
        try:
            idx = dt.date.fromisoformat(iso).weekday()
            text = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"][idx]
        except Exception:
            pass
    return text


def slot_subject(label, iso):
    """Infer a subject key from a detailed-sheet lesson label."""
    s = norm(label)
    if not s:
        return None
    if s.startswith("مصطلح") or "نخبه" in s:
        return "term" if iso <= "2026-08-17" else "usul"
    if s.startswith("اصول"):
        return "usul"
    if s.startswith("التصوف") or s.startswith("تصوف"):
        return "sufi"
    if s.startswith("النحو") or s.startswith("نحو"):
        return "nahw"
    if s.startswith("التفسير"):
        return "tafsir"
    if s.startswith("الحديث"):
        return "hadith"
    if s.startswith("الفقه"):
        return "fikh"
    return None


def get_sheet(wb, needle):
    for name in wb.sheetnames:
        if needle in name:
            return wb[name]
    raise SystemExit(f"missing sheet containing {needle!r}; have {wb.sheetnames}")


def cell(row, col):
    return row[col - 1] if col - 1 < len(row) else None


# ---------------------------------------------------------------- loaders
def main():
    wb = load_workbook(XLSX, data_only=True)

    # ---- sheet 1: daily plan
    ws1 = get_sheet(wb, "الورقة العلمية")
    rows = list(ws1.iter_rows(min_row=3, max_row=1000, max_col=11, values_only=True))
    cutoff = max(ACTIVE_MAX, HORIZON)
    days = {}
    sheet_rows_after_cutoff = 0
    last_day_no = 0
    for row in rows:
        iso = as_iso(row[3])  # D
        if not iso:
            continue
        if iso > cutoff:
            sheet_rows_after_cutoff += 1
            continue
        day_no = row[1]
        if isinstance(day_no, (int, float)) and not isinstance(day_no, bool):
            day_no = int(day_no)
        else:
            day_no = last_day_no + 1
        last_day_no = day_no
        lessons = []
        h_label = "term" if iso <= "2026-08-17" else ("usul" if iso >= "2026-08-19" else None)
        cols = [(5, "tafsir"), (6, "hadith"), (7, "fikh"), (8, h_label),
                (9, "sufi"), (10, "nahw")]
        for col, key in cols:
            raw = row[col - 1]
            no = as_int(raw)
            if no is None:
                continue
            if key is None:
                anomalies.append(f"{iso}: slot-H number {no} on transition gap day (dropped)")
                continue
            lessons.append({
                "subject": key, "no": no, "no_sheet": no, "book": None,
                "topic": None, "reciter": None, "url": None, "tg_id": None,
                "corrected": False, "in_sheet": True,
            })
        days[iso] = {
            "date": iso, "weekday": fix_weekday(row[2], iso), "day_no": day_no,
            "active": bool(lessons), "note": as_text(row[10]), "lessons": lessons,
        }

    # ---- sheet 2: production
    ws2 = get_sheet(wb, "متابعة الإنتاج")
    production = {}
    for row in ws2.iter_rows(min_row=10, max_row=1507, max_col=19, values_only=True):
        iso = as_iso(row[3])  # D
        if not iso:
            continue
        production[iso] = {
            "needs_edit": as_bool(row[4]), "edited": as_bool(row[5]),
            "uploaded": as_bool(row[6]), "published": as_bool(row[7]),
            "audio_published": as_bool(row[8]), "archived": as_bool(row[9]),
            "editor": as_text(row[10]), "publisher": as_text(row[11]),
            "archive_location": as_text(row[14]), "status": as_text(row[15]),
            "reel_ideas": as_bool(row[16]), "content_archive": as_bool(row[17]),
            "content_link": as_text(row[18]),
        }

    # ---- sheet 3: detailed slots
    ws3 = get_sheet(wb, "المتابعة التفصيلية")
    slots = {}
    malformed = []
    for row in ws3.iter_rows(min_row=7, max_row=1999, max_col=16, values_only=True):
        iso = as_iso(row[2])  # C
        if not iso:
            continue
        out = []
        for base in (3, 7, 11):  # D, H, L (0-based)
            label, edited, uploaded, published = row[base], row[base + 1], row[base + 2], row[base + 3]
            text = as_text(label)
            if not text or "لا يوجد" in text:
                continue
            key = slot_subject(text, iso)
            no = as_int(text)
            if key is None or no is None:
                malformed.append(f"{iso}: {text!r}")
                continue
            out.append({"subject": key, "no": no, "edited": as_bool(edited),
                        "uploaded": as_bool(uploaded), "published": as_bool(published)})
        slots[iso] = out

    # ---- sheet 4: sermons
    ws4 = get_sheet(wb, "خطب الجمعة")
    sermons = []
    sermon_skipped = 0
    for row in ws4.iter_rows(min_row=2, max_row=982, max_col=7):
        iso = as_iso(row[0].value)
        title = as_text(row[3].value)
        if not iso or not title:
            sermon_skipped += 1
            continue
        link = ""
        if row[5].hyperlink and row[5].hyperlink.target:
            link = row[5].hyperlink.target
        else:
            raw_link = as_text(row[5].value)
            link = raw_link if raw_link.startswith("http") else ""
        sermons.append({
            "date": iso, "month": as_text(row[1].value), "preacher": as_text(row[2].value),
            "title": title, "idea": as_text(row[4].value), "link": link,
            "axes": as_text(row[6].value),
        })
    sermons.sort(key=lambda x: x["date"])

    # ---- sheet 5: fatwas
    ws5 = get_sheet(wb, "أرشيف الفتاوى")
    fatwas = []
    fatwa_skipped = 0
    for row in ws5.iter_rows(min_row=6, max_row=1100, max_col=8):
        iso = as_iso(row[0].value)
        text = as_text(row[3].value)
        if not iso or not text:
            fatwa_skipped += 1
            continue
        link = ""
        if row[7].hyperlink and row[7].hyperlink.target:
            link = row[7].hyperlink.target
        else:
            raw_link = as_text(row[7].value)
            link = raw_link if raw_link.startswith("http") else ""
        fatwas.append({
            "date": iso, "no": as_text(row[1].value), "mufti": as_text(row[2].value),
            "text": text, "category": as_text(row[4].value),
            "subcategory": as_text(row[5].value), "summary": as_text(row[6].value),
            "link": link,
        })
    fatwas.sort(key=lambda x: x["date"])

    # ---- telegram lessons
    tg = json.loads(TG_JSON.read_text(encoding="utf-8"))
    tg_index = {}
    for item in tg:
        subject = TG_SUBJECT_MAP.get(as_text(item.get("subject")))
        iso = as_iso(item.get("date"))
        if not subject or not iso:
            continue
        entry = {
            "subject": subject, "no": item.get("lesson_no"),
            "book": canon_book(item.get("book")),
            "topic": item.get("topic") or None,
            "reciter": item.get("reciter") or None,
            "url": item.get("url") or None,
            "tg_id": item.get("id"), "corrected": bool(item.get("corrected")),
            "in_sheet": False, "_iso": iso,
        }
        tg_index.setdefault((iso, subject), []).append(entry)

    matched = 0
    for iso, day in days.items():
        for lesson in day["lessons"]:
            group = tg_index.get((iso, lesson["subject"]), [])
            hit = None
            for cand in group:
                if cand["no"] == lesson["no"] and not cand.get("_used"):
                    hit = cand
                    break
            if hit is None and len(group) == 1 and not group[0].get("_used"):
                hit = group[0]
            if hit is None:
                continue
            hit["_used"] = True
            matched += 1
            if hit["no"]:
                lesson["no"] = hit["no"]
            lesson.update({"book": hit["book"], "topic": hit["topic"],
                           "reciter": hit["reciter"], "url": hit["url"],
                           "tg_id": hit["tg_id"], "corrected": hit["corrected"]})

    unmatched_tg = 0
    for (iso, subject), group in sorted(tg_index.items()):
        for entry in group:
            if entry.get("_used"):
                continue
            if iso > cutoff:
                continue
            unmatched_tg += 1
            day = days.get(iso)
            if day is None:
                day = {"date": iso, "weekday": fix_weekday("", iso),
                       "day_no": None, "active": True, "note": "", "lessons": []}
                days[iso] = day
            if any(l["subject"] == subject for l in day["lessons"]):
                continue
            day["lessons"].append({
                "subject": subject, "no": entry["no"], "no_sheet": None,
                "book": entry["book"], "topic": entry["topic"],
                "reciter": entry["reciter"], "url": entry["url"],
                "tg_id": entry["tg_id"], "corrected": entry["corrected"],
                "in_sheet": False,
            })
            day["active"] = True

    # ---- books ranges per subject
    for subject in SUBJECTS:
        ranges = []
        entries = []
        for (iso, key), group in tg_index.items():
            if key != subject["key"]:
                continue
            for entry in group:
                if entry["book"]:
                    entries.append((iso, entry["book"]))
        entries.sort()
        for iso, book in entries:
            if ranges and ranges[-1]["name"] == book:
                continue
            if ranges:
                ranges[-1]["to"] = iso
            ranges.append({"from": iso, "to": None, "name": book})
        subject["books"] = ranges

    # ---- assemble days
    out_days = []
    for iso in sorted(days):
        day = days[iso]
        prod = dict(production.get(iso, PROD_DEFAULTS))
        has_lesson = bool(day["lessons"]) or ("يوجد" in prod.get("status", "")
                                             and "لا يوجد" not in prod.get("status", ""))
        prod["has_lesson"] = has_lesson
        prod["status"] = "يوجد درس" if has_lesson else "لا يوجد درس"
        out_days.append({
            "id": day["date"], "date": day["date"],
            "weekday": day["weekday"], "day_no": day["day_no"],
            "active": day["active"], "note": day["note"],
            "lessons": day["lessons"],
            "production": prod,
            "slots": slots.get(iso, []),
        })

    # ---- stable lesson ids (l-<date>-<subject>-<no>, suffix on repeat)
    lesson_ids_taken = set()
    for day in out_days:
        for lesson in day["lessons"]:
            number = lesson["no"] if lesson["no"] is not None else lesson.get("no_sheet")
            base_id = f"l-{day['date']}-{lesson['subject']}-{number}"
            lesson_id = base_id
            suffix = 2
            while lesson_id in lesson_ids_taken:
                lesson_id = f"{base_id}-{suffix}"
                suffix += 1
            lesson_ids_taken.add(lesson_id)
            lesson["id"] = lesson_id

    lessons_flat = []
    for day in out_days:
        for lesson in day["lessons"]:
            entry = {
                "id": lesson["id"], "date": day["date"],
                "weekday": day["weekday"], "day_no": day["day_no"],
            }
            entry.update(lesson)
            lessons_flat.append(entry)

    # ---- stable sermon / fatwa ids
    def with_ids(items, prefix, hash_field):
        taken = set()
        output = []
        for item in items:
            raw = as_text(item.get(hash_field))
            digest = hashlib.sha1(raw.encode("utf-8")).hexdigest()[:8]
            base_id = f"{prefix}-{item['date']}-{digest}"
            item_id = base_id
            suffix = 2
            while item_id in taken:
                item_id = f"{base_id}-{suffix}"
                suffix += 1
            taken.add(item_id)
            output.append({"id": item_id, **item})
        return output

    sermons = with_ids(sermons, "s", "title")
    fatwas = with_ids(fatwas, "f", "text")

    editors = []
    for iso in sorted(production):
        for key in ("editor", "publisher"):
            value = production[iso][key]
            if value and value not in editors:
                editors.append(value)

    active_dates = [d["date"] for d in out_days if d["active"]]
    date_min = out_days[0]["date"] if out_days else None
    date_max_active = max(active_dates) if active_dates else None

    data = {
        "meta": {
            "generated_at": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat(),
            "channel": CHANNEL, "sheet_id": SHEET_ID,
            "date_min": date_min, "date_max_active": date_max_active,
            "counts": {
                "days": len(out_days), "active_days": len(active_dates),
                "lessons": len(lessons_flat), "sermons": len(sermons),
                "fatwas": len(fatwas),
            },
        },
        "subjects": SUBJECTS,
        "editors": editors,
        "days": out_days,
        "lessons": lessons_flat,
        "sermons": sermons,
        "fatwas": fatwas,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=None, separators=(",", ":")),
                   encoding="utf-8")

    # ---- asserts
    failures = []
    try:
        reloaded = json.loads(OUT.read_text(encoding="utf-8"))
    except Exception as exc:  # pragma: no cover
        print(f"FAIL: json reload: {exc}")
        sys.exit(1)
    for day in reloaded["days"]:
        if not day.get("date") or not day.get("weekday") or day.get("day_no") is None:
            failures.append(f"bad day {day.get('date')}")
            break
        if day.get("id") != day["date"]:
            failures.append(f"bad day id {day.get('date')}")
            break
        if not isinstance(day["production"].get("has_lesson"), bool):
            failures.append(f"missing has_lesson {day['date']}")
            break
    all_lesson_ids = [l.get("id") for l in reloaded["lessons"]]
    if any(not lid for lid in all_lesson_ids):
        failures.append("lesson without id")
    if len(set(all_lesson_ids)) != len(all_lesson_ids):
        failures.append("duplicate lesson ids")
    if any(not s.get("id") for s in reloaded["sermons"]):
        failures.append("sermon without id")
    if len({s["id"] for s in reloaded["sermons"]}) != len(reloaded["sermons"]):
        failures.append("duplicate sermon ids")
    if any(not f.get("id") for f in reloaded["fatwas"]):
        failures.append("fatwa without id")
    if len({f["id"] for f in reloaded["fatwas"]}) != len(reloaded["fatwas"]):
        failures.append("duplicate fatwa ids")
    seen = set()
    for day in reloaded["days"]:
        for lesson in day["lessons"]:
            key = (day["date"], lesson["subject"])
            if key in seen:
                failures.append(f"duplicate lesson {key}")
            seen.add(key)
    if len(reloaded["lessons"]) < 690:
        failures.append(f"lessons {len(reloaded['lessons'])} < 690")
    if len(reloaded["sermons"]) < 55:
        failures.append(f"sermons {len(reloaded['sermons'])} < 55")
    if len(reloaded["fatwas"]) < 140:
        failures.append(f"fatwas {len(reloaded['fatwas'])} < 140")

    by_date = {d["date"]: d for d in reloaded["days"]}
    d1 = by_date.get("2025-10-12")
    if not d1 or not any(l["subject"] == "tafsir" and l["no"] == 1 for l in d1["lessons"]):
        failures.append("2025-10-12 missing tafsir 1")
    d2 = by_date.get("2026-08-19")
    if not d2 or not any(l["subject"] == "usul" and l["no"] == 1 for l in d2["lessons"]):
        failures.append("2026-08-19 missing usul 1")
    d3 = by_date.get("2026-12-06")
    for key, want in (("tafsir", 195), ("hadith", 195), ("fikh", 146)):
        if not d3 or not any(l["subject"] == key and l["no"] == want for l in d3["lessons"]):
            failures.append(f"2026-12-06 missing {key} {want}")

    # ---- summary
    per_subject = {}
    for lesson in reloaded["lessons"]:
        per_subject[lesson["subject"]] = per_subject.get(lesson["subject"], 0) + 1
    term_days = sum(1 for d in reloaded["days"] for l in d["lessons"] if l["subject"] == "term")
    usul_days = sum(1 for d in reloaded["days"] for l in d["lessons"] if l["subject"] == "usul")

    print("=== build summary ===")
    print(json.dumps(reloaded["meta"], ensure_ascii=False, indent=2))
    print("per-subject lessons:", json.dumps(per_subject, ensure_ascii=False))
    print(f"TG matched: {matched}  TG unmatched (kept): {unmatched_tg}  TG total: {len(tg)}")
    print(f"term lessons: {term_days}  usul lessons: {usul_days}")
    print(f"in_sheet=false lessons: {sum(1 for l in reloaded['lessons'] if not l['in_sheet'])}")
    print(f"editors: {len(editors)}  sheet1 rows after cutoff: {sheet_rows_after_cutoff}")
    print(f"malformed slot cells: {len(malformed)}  skipped sermon rows: {sermon_skipped}  "
          f"skipped fatwa rows: {fatwa_skipped}")
    for iso in ("2025-10-12", "2026-08-19", "2026-12-06"):
        if iso in by_date:
            print(iso, json.dumps(by_date[iso]["lessons"], ensure_ascii=False))
    print(f"file size: {OUT.stat().st_size / 1024:.0f} KB")

    if malformed:
        for line in malformed[:10]:
            print("malformed:", line)
    if failures:
        print("FAILURES:")
        for line in failures:
            print(" -", line)
        sys.exit(1)
    print("OK")


if __name__ == "__main__":
    main()
