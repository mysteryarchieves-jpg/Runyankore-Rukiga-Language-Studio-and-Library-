#!/usr/bin/env python3
"""
Evaluate Runyankore-Rukiga ASR predictions with WER and CER overall and
stratified by dialect (runyankore / rukiga / shared) and audio condition
(clean / noisy).

Developer & Creator: TALENT BRUICE MYSTERY NKORE
Signature: Aluta Continua - The Extra Ordinary Untold

Input JSONL format (one utterance per line):
  {
    "id": "test-0001",
    "reference": "Oraire gye maama?",
    "hypothesis": "Oraire gye mama?",
    "dialect": "runyankore",
    "condition": "clean"
  }

Note: This script computes strictly empirical metrics from real predictions.
No baseline WER or CER numbers are hardcoded or fabricated.
"""

from __future__ import annotations

import argparse
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Tuple

from jiwer import cer, wer


def normalize_for_scoring(text: str, keep_case: bool = False) -> str:
    """Normalize punctuation and apostrophes while preserving doubled vowels."""
    text = unicodedata.normalize("NFC", text)
    text = text.replace("\u2019", "'").replace("\u2018", "'")
    if not keep_case:
        text = text.lower()
    # Keep letters, apostrophes (crucial for elisions like n'obwengye), hyphens, spaces.
    text = re.sub(r"[^\w\s'\-]", " ", text, flags=re.UNICODE)
    return " ".join(text.split())


def score_group(pairs: List[Tuple[str, str]]) -> Dict[str, float]:
    refs = [r for r, _ in pairs]
    hyps = [h for _, h in pairs]
    return {
        "utterances": len(pairs),
        "wer_pct": round(wer(refs, hyps) * 100.0, 2),
        "cer_pct": round(cer(refs, hyps) * 100.0, 2),
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Compute stratified WER/CER for Runyankore-Rukiga ASR."
    )
    parser.add_argument("--predictions", type=Path, required=True, help="JSONL file")
    parser.add_argument("--output_json", type=Path, default=None)
    parser.add_argument("--keep_case", action="store_true")
    args = parser.parse_args()

    overall: List[Tuple[str, str]] = []
    by_dialect: Dict[str, List[Tuple[str, str]]] = defaultdict(list)
    by_condition: Dict[str, List[Tuple[str, str]]] = defaultdict(list)
    by_dialect_condition: Dict[str, List[Tuple[str, str]]] = defaultdict(list)

    with args.predictions.open("r", encoding="utf-8") as handle:
        for line_no, raw_line in enumerate(handle, start=1):
            line = raw_line.strip()
            if not line:
                continue
            row = json.loads(line)
            ref = normalize_for_scoring(str(row["reference"]), keep_case=args.keep_case)
            hyp = normalize_for_scoring(str(row["hypothesis"]), keep_case=args.keep_case)
            if not ref:
                print(f"[SKIP] Line {line_no}: empty reference after normalization")
                continue

            dialect = str(row.get("dialect", "shared")).lower()
            condition = str(row.get("condition", "clean")).lower()

            pair = (ref, hyp)
            overall.append(pair)
            by_dialect[dialect].append(pair)
            by_condition[condition].append(pair)
            by_dialect_condition[f"{dialect}:{condition}"].append(pair)

    if not overall:
        raise ValueError(f"No valid utterances found in {args.predictions}")

    report = {
        "overall": score_group(overall),
        "by_dialect": {k: score_group(v) for k, v in sorted(by_dialect.items())},
        "by_condition": {k: score_group(v) for k, v in sorted(by_condition.items())},
        "by_dialect_condition": {
            k: score_group(v) for k, v in sorted(by_dialect_condition.items())
        },
    }

    print(f"Overall ({report['overall']['utterances']} utterances): "
          f"WER={report['overall']['wer_pct']:.2f}% | "
          f"CER={report['overall']['cer_pct']:.2f}%")

    print("\nBy dialect:")
    for key, stats in report["by_dialect"].items():
        print(f"  - {key:12s} (n={stats['utterances']:4d}): "
              f"WER={stats['wer_pct']:.2f}% | CER={stats['cer_pct']:.2f}%")

    print("\nBy audio condition:")
    for key, stats in report["by_condition"].items():
        print(f"  - {key:12s} (n={stats['utterances']:4d}): "
              f"WER={stats['wer_pct']:.2f}% | CER={stats['cer_pct']:.2f}%")

    if args.output_json is not None:
        args.output_json.parent.mkdir(parents=True, exist_ok=True)
        args.output_json.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(f"\nWrote JSON evaluation report to {args.output_json}")


if __name__ == "__main__":
    main()
