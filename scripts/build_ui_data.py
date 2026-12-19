#!/usr/bin/env python3
"""Generate ui/data-*.js (ringkas, ter-shard) dari raw/*.videos.jsonl
+ data/channels.json.

Format video: [video_id, channel_index, title, duration_sec, view_count, pos]
pos = urutan di channel-nya (0 = paling baru menurut urutan panen).
Urutan array global = round-robin antar channel (pos kecil dulu) supaya
beranda UI tercampur seperti feed, bukan blok satu channel.

Shard pertama kecil (6.000 video) agar beranda cepat tampil;
sisanya shard ~2,7 MB yang dimuat belakangan. Satu file 8,7 MB ditolak
GitHub dengan HTTP 413 saat push (terverifikasi 2026-12-19), dan shard
juga lebih ringan dimuat browser secara paralel.
"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIRST_SHARD = 6000  # cukup untuk beranda awal; sisanya dimuat belakangan oleh app.js
REST_SHARDS = 3

channels = json.loads((ROOT / "data/channels.json").read_text())["channels"]
per_channel = []
for idx, ch in enumerate(channels):
    path = ROOT / "raw" / f"{ch['slug']}.videos.jsonl"
    rows = []
    for pos, line in enumerate(path.read_text().splitlines()):
        if not line.strip():
            continue
        v = json.loads(line)
        rows.append([v["video_id"], idx, v["title"], v.get("duration_sec"),
                     v.get("view_count"), pos])
    per_channel.append(rows)
    channels[idx] = {
        "slug": ch["slug"], "name": ch["name"], "handle": ch["handle"],
        "url": ch["url"], "count": len(rows),
        "views": sum(r[4] or 0 for r in rows),
    }

videos = []
max_len = max(len(r) for r in per_channel)
for pos in range(max_len):
    for rows in per_channel:
        if pos < len(rows):
            videos.append(rows[pos])

ui = ROOT / "ui"
ui.mkdir(exist_ok=True)
for old in ui.glob("data*.js"):
    old.unlink()

rest = videos[FIRST_SHARD:]
per_shard = math.ceil(len(rest) / REST_SHARDS)
chunks = [videos[:FIRST_SHARD]] + [rest[i * per_shard:(i + 1) * per_shard]
                                   for i in range(REST_SHARDS)]
for i, chunk in enumerate(chunks):
    payload = json.dumps(chunk, ensure_ascii=False, separators=(",", ":"))
    head = ""
    if i == 0:
        head = ("window.__ANIMASI_CHANNELS__=" +
                json.dumps(channels, ensure_ascii=False,
                           separators=(",", ":")) + ";\n")
    out = ui / f"data-{i + 1}.js"
    out.write_text(head +
                   "(window.__ANIMASI_DB_PARTS__??=[]).push(" + payload + ");\n")
    print(f"shard {i + 1}: {len(chunk)} video -> {out} "
          f"({out.stat().st_size/1e6:.1f} MB)")
print(f"total {len(videos)} video, {len(channels)} channel")
