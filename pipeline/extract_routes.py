"""Turn video metadata into a proposed route (ordered stops) for editors to review.

Steps, as in the product plan:
  1. Parse chapter timestamps from the description ("02:15 Giant Panda Base").
  2. Optionally ask Claude to read title + description + chapters and return the
     ordered stops as structured JSON (set ANTHROPIC_API_KEY, or run `ant auth login`).
  3. Match each stop to the POI library by name and aliases (the site's MongoDB `pois`
     collection; set MONGODB_URI).
  4. Write pending stops to data/pipeline/stops_pending.json. Nothing is published
     until an editor approves it (reviewStatus stays "pending").

Usage:
  python3 pipeline/extract_routes.py --demo --dry-run          # no keys needed
  python3 pipeline/extract_routes.py --videos data/pipeline/videos_UCxxx.json --llm
"""
import argparse, difflib, json, re, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_pois() -> list[dict]:
    """Read the POI library from the site's MongoDB (database "travelhub", collection "pois")."""
    import os
    from pymongo import MongoClient
    uri = os.environ.get("MONGODB_URI")
    if not uri:
        raise SystemExit("MONGODB_URI is not set: the POI library lives only in MongoDB.")
    with MongoClient(uri) as client:
        return list(client["travelhub"]["pois"].find({}, {"_id": 0}))


POIS = load_pois()
CHAPTER = re.compile(r"^\s*\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*[-–—:|]?\s*(.+?)\s*$")

DEMO = {
    "youtubeVideoId": "DEMO", "title": "48 hours in Chengdu",
    "description": "Our first trip to Sichuan!\n\n0:00 Intro\n1:20 Giant Panda Base early morning\n"
                   "6:45 People's Park teahouse (人民公园)\n11:30 Kuanzhai Alley\n15:10 Wenshu Monastery\n"
                   "19:40 Hotpot dinner near Chunxi Road\n24:00 Thanks for watching",
    "durationSec": 1458,
}


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode() or s
    return re.sub(r"[^a-z0-9一-鿿 ]+", " ", s.lower()).strip()


def to_sec(t: str) -> int:
    parts = [int(p) for p in t.split(":")]
    return sum(p * 60 ** i for i, p in enumerate(reversed(parts)))


def parse_chapters(desc: str) -> list[dict]:
    out = []
    for line in desc.splitlines():
        m = CHAPTER.match(line)
        if m:
            out.append({"startSec": to_sec(m.group(1)), "name": m.group(2)})
    return out


def match_poi(name: str):
    """Return (poi, confidence). Exact alias/zh hits score 0.95; fuzzy hits use difflib's ratio."""
    n = norm(name)
    best, score = None, 0.0
    for p in POIS:
        keys = [p["name"]["en"], p["zh"], *p.get("aliases", [])]
        for k in keys:
            nk = norm(k)
            if not nk:
                continue
            if nk in n or k in name:
                s = 0.95
            else:
                s = difflib.SequenceMatcher(None, nk, n).ratio()
            if s > score:
                best, score = p, s
    return (best, round(score, 2)) if score >= 0.6 else (None, round(score, 2))


# Structured output schema for the Claude call.
STOP_SCHEMA = {
    "type": "object",
    "properties": {"stops": {"type": "array", "items": {
        "type": "object",
        "properties": {
            "place": {"type": "string", "description": "Place name as a traveler would search it, in English"},
            "placeZh": {"type": "string", "description": "Chinese name if known, else empty"},
            "city": {"type": "string"},
            "startSec": {"type": "integer", "description": "Second in the video where this place starts, or -1 if unknown"},
            "note": {"type": "string", "description": "One sentence on what the creator does there"},
        },
        "required": ["place", "placeZh", "city", "startSec", "note"], "additionalProperties": False,
    }}},
    "required": ["stops"], "additionalProperties": False,
}

PROMPT = """You map travel videos about China onto real places.
Read the video's title, description and chapter list below. List the real places the
creator visits, in the order they appear in the video. Skip intros, outros, sponsor
segments and generic scenes (\"street food\", \"hotel room\") unless a named place is given.
Use chapter times for startSec when they match a place; otherwise -1.

<video>
{video}
</video>"""


def llm_stops(video: dict, model: str) -> list[dict]:
    import anthropic  # pip install anthropic

    client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY or an `ant auth login` profile
    payload = json.dumps({k: video.get(k) for k in ("title", "description", "durationSec")}, ensure_ascii=False)
    resp = client.beta.messages.create(
        model=model,
        max_tokens=16000,
        output_config={"effort": "medium", "format": {"type": "json_schema", "schema": STOP_SCHEMA}},
        # If a safety classifier declines, the API re-runs the request on a recommended fallback model.
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
        messages=[{"role": "user", "content": PROMPT.format(video=payload)}],
    )
    if resp.stop_reason == "refusal":
        print(f"  declined: {getattr(resp.stop_details, 'category', None)}")
        return []
    text = next(b.text for b in resp.content if b.type == "text")
    return [{"startSec": s["startSec"] if s["startSec"] >= 0 else None, "name": s["place"],
             "nameZh": s["placeZh"], "note": s["note"]} for s in json.loads(text)["stops"]]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--videos", help="JSON from youtube_fetch.py")
    ap.add_argument("--demo", action="store_true", help="use a built-in example video")
    ap.add_argument("--llm", action="store_true", help="ask Claude to extract stops (needs credentials)")
    ap.add_argument("--model", default="claude-opus-5-5")
    ap.add_argument("--dry-run", action="store_true", help="print results, write nothing")
    a = ap.parse_args()
    videos = [DEMO] if a.demo else json.loads(Path(a.videos).read_text())

    pending = []
    for v in videos:
        print(f"\n{v['title']}")
        raw = llm_stops(v, a.model) if a.llm else parse_chapters(v.get("description", ""))
        seq = 0
        for s in raw:
            poi, conf = match_poi(s["name"] + " " + s.get("nameZh", ""))
            mark = f"{poi['id']} ({conf})" if poi else f"UNMATCHED ({conf}) - needs geocoding or a new POI"
            print(f"  {s.get('startSec')!s:>5}s  {s['name'][:40]:40}  -> {mark}")
            if not poi:
                continue
            seq += 1
            pending.append({
                "videoId": v["youtubeVideoId"], "poiId": poi["id"], "seq": seq, "startSec": s.get("startSec"),
                "note": {"en": s["note"]} if s.get("note") else None, "legToNext": None,
                "source": "llm" if a.llm else "chapters", "confidence": conf, "reviewStatus": "pending",
            })
    if a.dry_run:
        print(f"\n{len(pending)} stops matched (dry run, nothing written).")
        return
    out = ROOT / "data/pipeline/stops_pending.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(pending, ensure_ascii=False, indent=1))
    print(f"\nWrote {len(pending)} pending stops to {out}")


if __name__ == "__main__":
    main()
