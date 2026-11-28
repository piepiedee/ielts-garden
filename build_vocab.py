#!/usr/bin/env python3
"""
build_vocab.py — Offline Vocabulary JSON & Neural Audio Builder
================================================================
Converts CSV vocabulary packs into a compact relative-path `vocab.json`
plus studio-quality neural MP3 audio via `edge-tts` (GitHub Pages ready).

Supports:
  - 8-column IELTS pack: Skill,Unit,Word,IPA,POS,Definition,Paraphrase,Example
  - Generic 3-4 column CSV: Word,Definition,Example[,Unit]

Quick commands:
  1. Fast JSON-only refresh (no audio download):
       python build_vocab.py --no-audio

  2. Smoke test first (16 balanced cards + ~32 MP3s):
       python build_vocab.py --limit 16

  3. Full build (1,000 cards + 2,000 British neural MP3s, auto-resumes):
       python build_vocab.py
"""

from __future__ import annotations

import argparse
import asyncio
import csv
import datetime as dt
import hashlib
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

try:
    csv.field_size_limit(min(sys.maxsize, 10_000_000))
except OverflowError:
    csv.field_size_limit(1_000_000)

VOICE_PRESETS: Dict[str, str] = {
    "en": "en-GB-SoniaNeural",
    "de": "de-DE-KatjaNeural",
    "ja": "ja-JP-NanamiNeural",
}

ENCODINGS: Tuple[str, ...] = ("utf-8-sig", "utf-8", "gb18030", "cp1252", "latin-1")


def read_text_auto(path: Path) -> Tuple[str, str]:
    """Read text trying common UTF-8, Chinese (GB18030), and Windows encodings."""
    raw = path.read_bytes()
    for enc in ENCODINGS:
        try:
            return raw.decode(enc), enc
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace"), "utf-8-replace"


def detect_delimiter(lines: Sequence[str]) -> str:
    """Detect ',', '\\t', or ';' prioritizing the header line."""
    header = lines[0] if lines else ""
    candidates = ("\t", ";", ",")
    header_counts = {d: header.count(d) for d in candidates}
    best_header = max(candidates, key=lambda d: header_counts[d])
    if header_counts[best_header] >= 2:
        return best_header
    sample = "\n".join(lines[:10])
    return max(candidates, key=lambda d: sample.count(d))


def parse_csv_rows(path: Path) -> List[List[str]]:
    text, enc = read_text_auto(path)
    lines = [ln for ln in text.splitlines() if ln.strip()]
    if not lines:
        return []
    delim = detect_delimiter(lines)
    reader = csv.reader(lines, delimiter=delim)
    rows = [[cell.strip() for cell in row] for row in reader if any(c.strip() for c in row)]
    print(f"[CSV] Loaded {len(rows):,} rows from {path} (encoding={enc}, delim={delim!r})")
    return rows


def detect_columns(header: List[str]) -> Optional[Dict[str, int]]:
    """Map header column names to canonical field indices."""
    norm = [re.sub(r"[^a-z0-9]+", "", h.lower()) for h in header]
    aliases = {
        "level": {"skill", "level", "cefr", "jlpt", "band", "deck"},
        "unit": {"unit", "lesson", "einheit", "topic", "chapter", "theme"},
        "word": {"word", "headword", "term", "vocab", "vocabulary", "kanji"},
        "ipa": {"ipa", "phonetic", "pronunciation", "reading", "furigana", "kana"},
        "pos": {"pos", "partofspeech", "type", "grammar"},
        "def": {"definition", "def", "meaning", "translation", "gloss", "chinese", "english"},
        "para": {"paraphrase", "synonym", "synonyms", "upgrade"},
        "ex": {"example", "examplesentence", "sentence", "context"},
    }
    col_map: Dict[str, int] = {}
    for idx, name in enumerate(norm):
        for key, keys in aliases.items():
            if name in keys and key not in col_map:
                col_map[key] = idx
                break
    if "word" in col_map and "def" in col_map:
        return col_map
    return None


def stable_entry_id(level: str, word: str) -> str:
    """Create a stable deterministic ID so SRS progress survives CSV edits."""
    raw = f"{level.strip().lower()}|{word.strip().lower()}".encode("utf-8")
    return hashlib.md5(raw).hexdigest()[:10]


def audio_rel_path(audio_dir: str, voice: str, rate: str, text: str) -> Path:
    """Content-hashed safe relative path like audio/ab/abcdef123456.mp3."""
    payload = f"{voice}|{rate}|{text}".encode("utf-8")
    digest = hashlib.md5(payload).hexdigest()[:12]
    return Path(audio_dir) / digest[:2] / f"{digest}.mp3"


def clean_speech_text(text: str) -> str:
    """Normalize whitespace for consistent TTS synthesis."""
    return re.sub(r"\s+", " ", text or "").strip()


def load_entries(
    csv_paths: List[Path],
    default_level: Optional[str] = None,
) -> List[Dict[str, str]]:
    entries: List[Dict[str, str]] = []
    seen_ids: set[str] = set()

    for path in csv_paths:
        rows = parse_csv_rows(path)
        if not rows:
            continue
        col_map = detect_columns(rows[0])
        if col_map is not None:
            data_rows = rows[1:]
        else:
            # Generic 3-4 column fallback: Word | Definition | Example | [Unit]
            col_map = {"word": 0, "def": 1, "ex": 2, "unit": 3}
            data_rows = rows

        fallback_level = default_level or path.stem.replace("_vocab", "").title()

        for row in data_rows:
            def get_col(key: str) -> str:
                idx = col_map.get(key)
                if idx is None or idx >= len(row):
                    return ""
                return row[idx].strip()

            word = get_col("word")
            defn = get_col("def")
            if not word or not defn:
                continue

            level = get_col("level") or fallback_level or "Core"
            unit = get_col("unit") or "General"
            ipa = get_col("ipa")
            pos = get_col("pos")
            para = get_col("para")
            ex = get_col("ex")

            eid = stable_entry_id(level, word)
            if eid in seen_ids:
                # Disambiguate rare same-level homograph if ever present
                eid = stable_entry_id(f"{level}|{unit}|{len(entries)}", word)
            seen_ids.add(eid)

            entries.append(
                {
                    "id": eid,
                    "level": level,
                    "unit": unit,
                    "word": word,
                    "ipa": ipa,
                    "pos": pos,
                    "def": defn,
                    "para": para,
                    "ex": ex,
                }
            )
    return entries


def select_balanced_limit(entries: List[Dict[str, str]], limit: int) -> List[Dict[str, str]]:
    """Pick up to `limit` entries evenly across levels for quick smoke tests."""
    if limit <= 0 or limit >= len(entries):
        return entries

    buckets: Dict[str, List[Dict[str, str]]] = defaultdict(list)
    level_order: List[str] = []
    for e in entries:
        lv = e["level"]
        if lv not in buckets:
            level_order.append(lv)
        buckets[lv].append(e)

    picked: List[Dict[str, str]] = []
    idx = 0
    while len(picked) < limit:
        added_this_round = False
        for lv in level_order:
            if idx < len(buckets[lv]):
                picked.append(buckets[lv][idx])
                added_this_round = True
                if len(picked) >= limit:
                    break
        if not added_this_round:
            break
        idx += 1
    return picked


def discover_input_csvs(explicit_inputs: Optional[List[str]]) -> List[Path]:
    if explicit_inputs:
        paths = [Path(p) for p in explicit_inputs]
        missing = [str(p) for p in paths if not p.exists()]
        if missing:
            print(f"[ERROR] Input file(s) not found: {', '.join(missing)}")
            sys.exit(1)
        return paths

    default_ielts = Path("data/ielts_vocab.csv")
    if default_ielts.exists():
        return [default_ielts]

    ignored = {"review_excluded.csv", "ecdict.csv"}
    candidates: List[Path] = []
    for folder in (Path("data"), Path(".")):
        if not folder.exists():
            continue
        for p in sorted(folder.glob("*.csv")):
            if p.name.lower() in ignored or p.name.lower().startswith("batch_"):
                continue
            candidates.append(p)
        if candidates:
            return candidates

    print("[ERROR] No input CSV found. Pass --input path/to/file.csv")
    sys.exit(1)


def is_valid_mp3(path: Path) -> bool:
    return path.exists() and path.is_file() and path.stat().st_size >= 256


async def synthesize_batch(
    jobs: List[Tuple[Path, str]],
    voice: str,
    rate: str,
    concurrency: int,
) -> Tuple[int, int]:
    try:
        import edge_tts  # type: ignore
    except ImportError:
        print("[ERROR] `edge-tts` is not installed.")
        print("Install it first with:  pip install -U edge-tts")
        print("Or run JSON-only mode:  python build_vocab.py --no-audio")
        sys.exit(1)

    total = len(jobs)
    if total == 0:
        return (0, 0)

    sem = asyncio.Semaphore(max(1, concurrency))
    completed = 0
    failed = 0
    lock = asyncio.Lock()

    async def worker(out_path: Path, text: str) -> None:
        nonlocal completed, failed
        out_path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = out_path.with_suffix(".mp3.part")

        async with sem:
            ok = False
            last_err: Optional[Exception] = None
            for attempt in range(1, 4):
                try:
                    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
                    await comm.save(str(tmp_path))
                    if tmp_path.exists() and tmp_path.stat().st_size >= 256:
                        tmp_path.replace(out_path)
                        ok = True
                        break
                    raise RuntimeError("Generated MP3 was empty or too small")
                except Exception as exc:  # noqa: BLE001
                    last_err = exc
                    if tmp_path.exists():
                        tmp_path.unlink(missing_ok=True)
                    await asyncio.sleep(1.2 * attempt)

            async with lock:
                if ok:
                    completed += 1
                else:
                    failed += 1
                    print(f"\n[WARN] Failed TTS for {text[:45]!r}: {last_err}")
                done = completed + failed
                if done == total or done % 20 == 0:
                    pct = done * 100.0 / total
                    sys.stdout.write(
                        f"\r[TTS] {done}/{total} ({pct:5.1f}%) | ok={completed} fail={failed}"
                    )
                    sys.stdout.flush()

    tasks = [asyncio.create_task(worker(p, t)) for p, t in jobs]
    try:
        await asyncio.gather(*tasks)
    except BaseException:
        for t in tasks:
            t.cancel()
        raise
    finally:
        # Clean up any leftover partial downloads on interruption
        for out_path, _ in jobs:
            part = out_path.with_suffix(".mp3.part")
            if part.exists():
                part.unlink(missing_ok=True)
    print()
    return (completed, failed)


def infer_lang_from_voice(voice: str, explicit_lang: Optional[str]) -> str:
    if explicit_lang:
        return explicit_lang.lower()
    prefix = voice.split("-")[0].lower()
    if prefix in ("en", "de", "ja"):
        return prefix
    return "en"


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Build vocab.json + deduplicated neural MP3 audio for GitHub Pages."
    )
    parser.add_argument(
        "--input",
        nargs="+",
        help="Input CSV file(s). Defaults to data/ielts_vocab.csv if present.",
    )
    parser.add_argument(
        "--out-json",
        default="vocab.json",
        help="Output JSON path (default: vocab.json).",
    )
    parser.add_argument(
        "--audio-dir",
        default="audio",
        help="Output directory for hashed MP3s (default: audio).",
    )
    parser.add_argument(
        "--lang",
        choices=("en", "de", "ja"),
        help="Language preset (sets default voice if --voice is omitted).",
    )
    parser.add_argument(
        "--voice",
        help="edge-tts neural voice (default: en-GB-SoniaNeural).",
    )
    parser.add_argument(
        "--rate",
        default="+0%",
        help="edge-tts speaking rate, e.g. +0%% or -10%% (default: +0%%).",
    )
    parser.add_argument(
        "--title",
        default="IELTS 7.5 Tea Garden",
        help="Pack title stored in vocab.json metadata.",
    )
    parser.add_argument(
        "--level",
        help="Fallback level name when CSV has no Skill/Level column.",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=0,
        help="Smoke-test mode: build only N balanced entries (0 = all).",
    )
    parser.add_argument(
        "--no-audio",
        action="store_true",
        help="Skip TTS synthesis and refresh vocab.json quickly.",
    )
    parser.add_argument(
        "--concurrency",
        type=int,
        default=3,
        help="Parallel edge-tts requests (default: 3; keep low to avoid rate limits).",
    )
    args = parser.parse_args()

    voice = args.voice or VOICE_PRESETS.get(args.lang or "en", "en-GB-SoniaNeural")
    lang = infer_lang_from_voice(voice, args.lang)

    csv_paths = discover_input_csvs(args.input)
    all_entries = load_entries(csv_paths, default_level=args.level)
    if not all_entries:
        print("[ERROR] 0 valid entries loaded from CSV.")
        sys.exit(1)

    entries = select_balanced_limit(all_entries, args.limit)
    if args.limit > 0:
        print(f"[SMOKE TEST] Selected {len(entries)} balanced entries (--limit {args.limit}).")

    # Deduplicate audio jobs by MD5 path
    unique_jobs: Dict[Path, str] = {}
    pending_paths: List[Tuple[Dict[str, str], Optional[Path], Optional[Path]]] = []

    for e in entries:
        w_text = clean_speech_text(e["word"])
        ex_text = clean_speech_text(e["ex"])
        w_path = audio_rel_path(args.audio_dir, voice, args.rate, w_text) if w_text else None
        ex_path = audio_rel_path(args.audio_dir, voice, args.rate, ex_text) if ex_text else None

        if w_path and w_path not in unique_jobs:
            unique_jobs[w_path] = w_text
        if ex_path and ex_path not in unique_jobs:
            unique_jobs[ex_path] = ex_text

        pending_paths.append((e, w_path, ex_path))

    missing_jobs = [(p, t) for p, t in unique_jobs.items() if not is_valid_mp3(p)]
    cached_count = len(unique_jobs) - len(missing_jobs)
    print(
        f"[AUDIO] Unique clips needed: {len(unique_jobs):,} | "
        f"Already cached: {cached_count:,} | Missing: {len(missing_jobs):,}"
    )

    if not args.no_audio and missing_jobs:
        print(f"[TTS] Synthesizing {len(missing_jobs):,} clips with {voice} (concurrency={args.concurrency})...")
        try:
            ok_cnt, fail_cnt = asyncio.run(
                synthesize_batch(missing_jobs, voice=voice, rate=args.rate, concurrency=args.concurrency)
            )
            print(f"[TTS] Finished: {ok_cnt:,} generated, {fail_cnt:,} failed.")
        except KeyboardInterrupt:
            print("\n[INTERRUPTED] Progress saved safely! Re-run the same command to auto-resume.")
    elif args.no_audio:
        print("[SKIP] --no-audio enabled: skipping TTS synthesis (preserving cached audio links).")

    # Build final JSON entries (only attach audio paths that actually exist on disk)
    out_words: List[Dict[str, str]] = []
    levels_order: List[str] = []
    units_by_level: Dict[str, List[str]] = defaultdict(list)
    audio_linked = 0

    for e, w_path, ex_path in pending_paths:
        lv = e["level"]
        un = e["unit"]
        if lv not in levels_order:
            levels_order.append(lv)
        if un not in units_by_level[lv]:
            units_by_level[lv].append(un)

        w_rel = w_path.as_posix() if (w_path and is_valid_mp3(w_path)) else ""
        ex_rel = ex_path.as_posix() if (ex_path and is_valid_mp3(ex_path)) else ""
        if w_rel:
            audio_linked += 1
        if ex_rel:
            audio_linked += 1

        out_words.append(
            {
                "id": e["id"],
                "level": lv,
                "unit": un,
                "word": e["word"],
                "ipa": e["ipa"],
                "pos": e["pos"],
                "def": e["def"],
                "para": e["para"],
                "ex": e["ex"],
                "wordAudio": w_rel,
                "exAudio": ex_rel,
            }
        )

    out_json = Path(args.out_json)
    out_json.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "meta": {
            "version": 1,
            "lang": lang,
            "voice": voice,
            "title": args.title,
            "levels": levels_order,
            "units": {lv: units_by_level[lv] for lv in levels_order},
            "total": len(out_words),
            "generatedAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        },
        "words": out_words,
    }
    out_json.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    # Ensure GitHub Pages serves dotfiles/subfolders cleanly without Jekyll processing
    nojekyll = out_json.parent / ".nojekyll"
    nojekyll.touch(exist_ok=True)

    size_kb = out_json.stat().st_size / 1024.0
    print(f"[OK] Wrote {out_json} ({len(out_words):,} cards, {size_kb:.1f} KB, {audio_linked:,} MP3 links)")
    print(f"[OK] Verified {nojekyll} for GitHub Pages.")


if __name__ == "__main__":
    main()