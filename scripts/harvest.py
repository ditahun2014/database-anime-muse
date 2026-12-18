#!/usr/bin/env python3
"""Panen raw animasi-db dari channel YouTube resmi.

Mode:
  verify    verifikasi handle -> channel_id + nama resmi, simpan tab playlists
  videos    panen daftar seluruh video via uploads playlist (UU...)
  stats     ringkasan jumlah raw per channel

Catatan teknis (teruji 2026-12-16):
- Tab /videos via yt-dlp sangat lambat (~30 dtk/video); uploads playlist
  (list=UU<channel_id tanpa UC>) cepat dan isinya sama: semua upload publik,
  urut terbaru dulu.
- Tab /playlists cepat, tapi playlist episode distributor sering TIDAK tampil
  di sana; jadi playlists hanya pelengkap, bukan sumber utama.
- Hanya metadata publik (flat). Tidak mengunduh video.

Pakai:
  .venv/bin/python scripts/harvest.py verify [--only slug]
  .venv/bin/python scripts/harvest.py videos [--only slug] [--limit N]
  .venv/bin/python scripts/harvest.py stats
"""
import argparse
import json
import re
import subprocess
import sys
import time
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHANNELS_FILE = ROOT / "data" / "channels.json"
RAW = ROOT / "raw"
YT_DLP = ROOT / ".venv" / "bin" / "yt-dlp"
SEP = "|||"
# Judul video bisa mengandung "|" (bahkan "||" di akhir judul, mis. Bilibili),
# jadi parse dari kedua ujung: id di awal, duration+views di akhir, judul greedy
# di tengah. Split polos akan menggeser kolom dan membuat panen crash.
LINE_RE = re.compile(r"^([^|]+)\|\|\|(.*)\|\|\|([^|]*)\|\|\|([^|]*)$")


def to_int(s):
    try:
        return None if s in ("NA", "") else int(float(s))
    except ValueError:
        return None


def load_channels():
    return json.loads(CHANNELS_FILE.read_text(encoding="utf-8"))


def save_channels(data):
    CHANNELS_FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def run_yt_dlp(args, timeout=120):
    cmd = [str(YT_DLP if YT_DLP.exists() else "yt-dlp"), "--no-warnings"] + args
    return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)


def verify(channels, only=None):
    RAW.mkdir(exist_ok=True)
    ok = fail = 0
    for ch in channels:
        if only and ch["slug"] != only:
            continue
        url = ch["url"] + "/playlists"
        try:
            res = run_yt_dlp(["--flat-playlist", "-J", url], timeout=90)
            if res.returncode != 0:
                raise RuntimeError(res.stderr.strip().splitlines()[-1][:160])
            d = json.loads(res.stdout)
        except Exception as e:  # noqa: BLE001 - laporkan, lanjut channel lain
            print(f"GAGAL {ch['handle']}: {e}")
            fail += 1
            continue
        ch["youtube_channel_id"] = d.get("channel_id") or ch["youtube_channel_id"]
        ch["name"] = d.get("channel") or ch["name"]
        ch["official_status"] = "handle-verified"
        ch["last_checked_at"] = date.today().isoformat()
        entries = d.get("entries") or []
        out = RAW / f"{ch['slug']}.playlists.jsonl"
        with out.open("w", encoding="utf-8") as f:
            for e in entries:
                f.write(json.dumps(
                    {"playlist_id": e.get("id"), "title": e.get("title"),
                     "url": e.get("url")}, ensure_ascii=False) + "\n")
        print(f"OK    {ch['handle']:<38} {ch['name']}  ({ch['youtube_channel_id']}, "
              f"{len(entries)} playlist di tab)")
        ok += 1
        time.sleep(1.5)  # jeda wajar antar channel
    print(f"Selesai verify: {ok} ok, {fail} gagal.")
    return ok, fail


def harvest_videos(channels, only=None, limit=None):
    RAW.mkdir(exist_ok=True)
    for ch in channels:
        if only and ch["slug"] != only:
            continue
        cid = ch.get("youtube_channel_id")
        if not cid:
            print(f"LEWAT {ch['handle']}: belum terverifikasi, jalankan mode verify dulu")
            continue
        uploads = "UU" + cid[2:]
        out = RAW / f"{ch['slug']}.videos.jsonl"
        known = set()
        if out.exists():
            for line in out.read_text(encoding="utf-8").splitlines():
                if line.strip():
                    known.add(json.loads(line)["video_id"])
        args = ["--flat-playlist",
                "--print", f"%(id)s{SEP}%(title)s{SEP}%(duration)s{SEP}%(view_count)s"]
        if limit:
            args += ["--playlist-end", str(limit)]
        args.append(f"https://www.youtube.com/playlist?list={uploads}")
        print(f"Panen {ch['handle']} (uploads {uploads}, sudah punya {len(known)}) ...",
              flush=True)
        proc = subprocess.Popen(
            [str(YT_DLP if YT_DLP.exists() else "yt-dlp"), "--no-warnings"] + args,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        new = seen = malformed = 0
        with out.open("a", encoding="utf-8") as f:
            for line in proc.stdout:
                m = LINE_RE.match(line.rstrip("\n"))
                if not m:
                    malformed += 1
                    continue
                vid, title, duration, views = m.groups()
                seen += 1
                if vid in known:
                    continue
                known.add(vid)
                f.write(json.dumps({
                    "video_id": vid, "channel_slug": ch["slug"], "title": title,
                    "duration_sec": to_int(duration),
                    "view_count": to_int(views),
                    "harvested_at": date.today().isoformat(),
                }, ensure_ascii=False) + "\n")
                f.flush()
                new += 1
        if malformed:
            print(f"  PERINGATAN {malformed} baris tidak terparse, dilewati")
        proc.wait()
        if proc.returncode != 0:
            err = proc.stderr.read().strip().splitlines()
            print(f"  PERINGATAN exit {proc.returncode}: {err[-1][:160] if err else ''}")
        print(f"  -> {seen} video terlihat, {new} baru, total tersimpan {len(known)}")
        time.sleep(2)


def stats(channels):
    total = 0
    for ch in channels:
        out = RAW / f"{ch['slug']}.videos.jsonl"
        n = sum(1 for _ in out.open(encoding="utf-8")) if out.exists() else 0
        total += n
        print(f"{ch['handle']:<40} {n:>7} video raw")
    print(f"{'TOTAL':<40} {total:>7}")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("mode", choices=["verify", "videos", "stats"])
    ap.add_argument("--only", help="slug channel tertentu")
    ap.add_argument("--limit", type=int, help="batasi N video terbaru (mode videos)")
    args = ap.parse_args()

    data = load_channels()
    channels = data["channels"]
    if args.mode == "verify":
        verify(channels, args.only)
        save_channels(data)
    elif args.mode == "videos":
        harvest_videos(channels, args.only, args.limit)
    else:
        stats(channels)


if __name__ == "__main__":
    sys.exit(main())
