"""Fetch a creator's latest uploads from the YouTube Data API v3 (metadata only).

Usage:
  YOUTUBE_API_KEY=... python3 pipeline/youtube_fetch.py --channel UCxxxxxxxx --max 25

Writes data/pipeline/videos_<channel>.json with id, title, description, duration,
publishedAt and thumbnails. Video files are never downloaded: the site plays videos
through YouTube's official embedded player, as YouTube's terms require.
Quota: about 1 unit per call (channels, playlistItems, videos), so a channel costs ~3 units.
"""
import argparse, json, os, re, sys, urllib.parse, urllib.request
from pathlib import Path

API = "https://www.googleapis.com/youtube/v3/"
OUT = Path(__file__).resolve().parent.parent / "data" / "pipeline"


def get(endpoint: str, **params) -> dict:
    params["key"] = os.environ["YOUTUBE_API_KEY"]
    with urllib.request.urlopen(API + endpoint + "?" + urllib.parse.urlencode(params), timeout=30) as r:
        return json.load(r)


def iso_duration(s: str) -> int:
    m = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", s or "")
    h, mi, se = (int(x or 0) for x in (m.groups() if m else (0, 0, 0)))
    return h * 3600 + mi * 60 + se


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--channel", required=True, help="YouTube channel id (UC...)")
    ap.add_argument("--max", type=int, default=25)
    a = ap.parse_args()
    if "YOUTUBE_API_KEY" not in os.environ:
        sys.exit("Set YOUTUBE_API_KEY (Google Cloud console > APIs > YouTube Data API v3).")

    ch = get("channels", part="contentDetails,snippet", id=a.channel)["items"][0]
    uploads = ch["contentDetails"]["relatedPlaylists"]["uploads"]
    items = get("playlistItems", part="contentDetails", playlistId=uploads, maxResults=min(a.max, 50))["items"]
    ids = [i["contentDetails"]["videoId"] for i in items]
    vids = get("videos", part="snippet,contentDetails", id=",".join(ids))["items"]
    out = [{
        "youtubeVideoId": v["id"], "channelId": a.channel, "channelTitle": ch["snippet"]["title"],
        "title": v["snippet"]["title"], "description": v["snippet"]["description"],
        "language": v["snippet"].get("defaultAudioLanguage") or v["snippet"].get("defaultLanguage"),
        "publishedAt": v["snippet"]["publishedAt"], "durationSec": iso_duration(v["contentDetails"]["duration"]),
    } for v in vids]
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"videos_{a.channel}.json"
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1))
    print(f"Wrote {len(out)} videos to {path}")


if __name__ == "__main__":
    main()
