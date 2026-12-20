#!/usr/bin/env python3
"""Fetch large embedded content at CI build time.

The ~200 MB of tafsir/hadith JSON and adhan/recitation MP3s cannot be
uploaded through the GitHub web UI, so CI regenerates them here, before
XcodeGen runs, and the IPA still embeds the full content.

Outputs (relative to athar-app/):
  Athar/Resources/Content/tafsir-{jalalayn,waseet,baghawi,qurtubi}.json
      JSON array of 6236 strings, one per ayah in mushaf order.
      Source: https://api.alquran.cloud/v1/quran/ar.<edition>
  Athar/Resources/Content/hadith-{bukhari,muslim}.json
      JSON array of [number:int, book:int, text] rows, empty texts dropped
      (bukhari 7580, muslim 7360).
      Source: https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-<book>.json
  Athar/Resources/Content/hadith-riyad.json
      JSON array of 1896 [number:int, bookLabel, text] rows in sunnah.com
      order (Miscellany first, then books 1-19, renumbered 1..1896).
      Source: https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/other_books/riyad_assalihin.json
  Athar/Resources/Audio/adhan-{1..4}.mp3
      Source: https://www.islamcan.com/audio/adhan/azan<i>.mp3
  Athar/Resources/Audio/recitation-alafasy-<surah>.mp3
      Surahs 1, 36, 55, 56, 67, 78-114 (42 files).
      Source: https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/<surah>.mp3

Existing valid files are skipped. Any missing/invalid file that cannot be
fetched and verified makes the script exit non-zero (fail loudly) so CI
never silently ships an IPA without the embedded content.

Usage: python3 scripts/fetch-content.py [--dry-run] [--force]
  --dry-run  HEAD-check every source URL and report what would be fetched;
             writes nothing.
  --force    re-download even if a valid local copy exists.
"""

import argparse
import concurrent.futures
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT_DIR = os.path.join(ROOT, "Athar", "Resources", "Content")
AUDIO_DIR = os.path.join(ROOT, "Athar", "Resources", "Audio")
USER_AGENT = "AtharApp-CI/1.0 (+https://github.com/nooralawwaleen/athar)"
RETRIES = 4
MIN_MP3_BYTES = 100_000

TAFSIR_EDITIONS = {
    "tafsir-jalalayn.json": "ar.jalalayn",
    "tafsir-waseet.json": "ar.waseet",
    "tafsir-baghawi.json": "ar.baghawi",
    "tafsir-qurtubi.json": "ar.qurtubi",
}
TAFSIR_COUNT = 6236

HADITH_API = {  # filename -> (edition, expected rows after dropping empty)
    "hadith-bukhari.json": ("ara-bukhari", 7580),
    "hadith-muslim.json": ("ara-muslim", 7360),
}
RIYAD_URL = (
    "https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main"
    "/db/by_book/other_books/riyad_assalihin.json"
)
RIYAD_COUNT = 1896

ADHAN_URLS = {
    f"adhan-{i}.mp3": f"https://www.islamcan.com/audio/adhan/azan{i}.mp3"
    for i in range(1, 5)
}
RECITATION_SURAHS = [1, 36, 55, 56, 67] + list(range(78, 115))
RECITATION_URLS = {
    f"recitation-alafasy-{n}.mp3":
        f"https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/{n}.mp3"
    for n in RECITATION_SURAHS
}


def log(msg):
    print(f"[fetch-content] {msg}", flush=True)


def fetch_bytes(url, timeout=120):
    last = None
    for attempt in range(1, RETRIES + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                if resp.status != 200:
                    raise OSError(f"HTTP {resp.status}")
                return resp.read()
        except Exception as exc:  # noqa: BLE001 - retry then fail loudly
            last = exc
            log(f"  attempt {attempt}/{RETRIES} failed for {url}: {exc}")
            if attempt < RETRIES:
                time.sleep(2 ** attempt)
    raise RuntimeError(f"could not download {url}: {last}")


def head_ok(url):
    try:
        req = urllib.request.Request(
            url, method="HEAD", headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.status, resp.headers.get("Content-Length")
    except Exception as exc:  # noqa: BLE001
        return None, str(exc)


def atomic_write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "wb") as fh:
        fh.write(data)
    os.replace(tmp, path)


def valid_json_rows(path, expected, row_check):
    try:
        with open(path, encoding="utf-8") as fh:
            rows = json.load(fh)
        return (isinstance(rows, list) and len(rows) == expected
                and all(row_check(r) for r in rows))
    except Exception:  # noqa: BLE001
        return False


def valid_mp3(path):
    try:
        if os.path.getsize(path) < MIN_MP3_BYTES:
            return False
        with open(path, "rb") as fh:
            head = fh.read(8192)
        # ID3 tag or an MPEG frame sync (0xFF 0xEx/0xFx) near the start;
        # some sources (islamcan azan2) pad the file with leading zeros.
        if head[:3] == b"ID3":
            return True
        return any(head[i] == 0xFF and head[i + 1] & 0xE0 == 0xE0
                   for i in range(len(head) - 1))
    except OSError:
        return False


# --- generators: each returns the exact bytes to write ---------------------

def gen_tafsir(edition):
    url = f"https://api.alquran.cloud/v1/quran/{edition}"
    payload = json.loads(fetch_bytes(url))
    texts = [ayah["text"]
             for surah in payload["data"]["surahs"]
             for ayah in surah["ayahs"]]
    if len(texts) != TAFSIR_COUNT or not all(isinstance(t, str) for t in texts):
        raise RuntimeError(f"{edition}: expected {TAFSIR_COUNT} texts, got {len(texts)}")
    return json.dumps(texts, ensure_ascii=False).encode("utf-8")


def gen_hadith_api(edition, expected):
    url = (f"https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1"
           f"/editions/{edition}.json")
    payload = json.loads(fetch_bytes(url))
    rows = []
    for h in payload["hadiths"]:
        text = h.get("text") or ""
        if not text.strip():
            continue
        # hadithnumber may be fractional (e.g. 402.2); FullContent.swift
        # decodes Int, so store the integer part.
        number = int(float(h["hadithnumber"]))
        rows.append([number, int(h["reference"]["book"]), text])
    if len(rows) != expected:
        raise RuntimeError(f"{edition}: expected {expected} rows, got {len(rows)}")
    return json.dumps(rows, ensure_ascii=False).encode("utf-8")


def gen_riyad():
    payload = json.loads(fetch_bytes(RIYAD_URL))
    chapters = {int(c["id"]): c for c in payload["chapters"]}
    rows, number = [], 0
    # sunnah.com order: Miscellany (chapter 0) first, then books 1..19.
    # The source's idInBook is offset for chapter 0, so renumber 1..1896.
    for cid in [0] + list(range(1, 20)):
        chapter = chapters[cid]
        label = (f"{chapter['english']} {chapter['arabic']}" if cid == 0
                 else f"{cid} {chapter['english']} {chapter['arabic']}")
        hadiths = sorted(
            (h for h in payload["hadiths"] if int(h["chapterId"]) == cid),
            key=lambda h: int(h["idInBook"]))
        for h in hadiths:
            number += 1
            text = re.sub(r"\s+", " ", h["arabic"].replace("\u200f", "")).strip()
            rows.append([number, label, text])
    if len(rows) != RIYAD_COUNT:
        raise RuntimeError(f"riyad: expected {RIYAD_COUNT} rows, got {len(rows)}")
    return json.dumps(rows, ensure_ascii=False).encode("utf-8")


# --- job table ---------------------------------------------------------------

def jobs():
    """(path, source_url, validator, producer) for every required file."""
    out = []
    for name, edition in TAFSIR_EDITIONS.items():
        out.append((
            os.path.join(CONTENT_DIR, name),
            f"https://api.alquran.cloud/v1/quran/{edition}",
            lambda p: valid_json_rows(p, TAFSIR_COUNT, lambda r: isinstance(r, str)),
            lambda e=edition: gen_tafsir(e),
        ))
    for name, (edition, expected) in HADITH_API.items():
        out.append((
            os.path.join(CONTENT_DIR, name),
            f"https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/{edition}.json",
            lambda p, n=expected: valid_json_rows(
                p, n, lambda r: isinstance(r, list) and len(r) == 3
                and isinstance(r[0], int) and isinstance(r[2], str) and r[2].strip()),
            lambda e=edition, n=expected: gen_hadith_api(e, n),
        ))
    out.append((
        os.path.join(CONTENT_DIR, "hadith-riyad.json"),
        RIYAD_URL,
        lambda p: valid_json_rows(
            p, RIYAD_COUNT,
            lambda r: isinstance(r, list) and len(r) == 3
            and isinstance(r[0], int) and isinstance(r[1], str)
            and isinstance(r[2], str) and r[2].strip()),
        gen_riyad,
    ))
    for name, url in {**ADHAN_URLS, **RECITATION_URLS}.items():
        out.append((
            os.path.join(AUDIO_DIR, name), url, valid_mp3,
            lambda u=url: fetch_bytes(u, timeout=300),
        ))
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true",
                        help="HEAD-check sources, write nothing")
    parser.add_argument("--force", action="store_true",
                        help="re-download even if a valid local copy exists")
    args = parser.parse_args()

    all_jobs = jobs()
    log(f"{len(all_jobs)} required files "
        f"({len(TAFSIR_EDITIONS)} tafsir, {len(HADITH_API) + 1} hadith, "
        f"{len(ADHAN_URLS)} adhan, {len(RECITATION_URLS)} recitation)")

    if args.dry_run:
        failures = 0
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(lambda j: (j, head_ok(j[1])), all_jobs))
        for (path, url, validator, _), (status, length) in results:
            state = "present+valid" if validator(path) else "MISSING/invalid"
            ok = status == 200
            failures += 0 if ok else 1
            log(f"{'OK ' if ok else 'FAIL'} HEAD {status} len={length} "
                f"{os.path.basename(path)} [{state}] {url}")
        if failures:
            log(f"DRY-RUN FAILED: {failures} source(s) unreachable")
            return 1
        log("dry-run OK: all sources reachable, nothing written")
        return 0

    todo = []
    for path, url, validator, producer in all_jobs:
        if not args.force and validator(path):
            log(f"skip (valid) {os.path.relpath(path, ROOT)}")
        else:
            todo.append((path, url, validator, producer))
    log(f"{len(todo)} file(s) to fetch, {len(all_jobs) - len(todo)} skipped")

    def run(job):
        path, url, validator, producer = job
        data = producer()
        atomic_write(path, data)
        if not validator(path):
            raise RuntimeError(f"{path} failed validation after download from {url}")
        return path, len(data)

    failures = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(run, job): job for job in todo}
        for future in concurrent.futures.as_completed(futures):
            path = futures[future][0]
            try:
                done_path, size = future.result()
                log(f"fetched {os.path.relpath(done_path, ROOT)} ({size:,} bytes)")
            except Exception as exc:  # noqa: BLE001
                failures.append((path, exc))
                log(f"FAILED {os.path.relpath(path, ROOT)}: {exc}")

    # Final verification of every required file, fetched or skipped.
    missing = [p for p, _, v, _ in all_jobs if not v(p)]
    if failures or missing:
        for path in missing:
            log(f"MISSING/INVALID after fetch: {os.path.relpath(path, ROOT)}")
        log("FAILED: embedded content incomplete; refusing to build without it")
        return 1
    total = sum(os.path.getsize(p) for p, _, _, _ in all_jobs)
    log(f"all {len(all_jobs)} files present and valid ({total:,} bytes total)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
