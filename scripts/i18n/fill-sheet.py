"""
Puts draft Khmer into the workbook's Khmer column for the team to review.

    python3 scripts/i18n/fill-sheet.py DRAFT_DIR   # needs openpyxl

DRAFT_DIR holds one <namespace>.json per feature (key -> Khmer, keys without
the namespace prefix). A draft whose {{placeholders}} or <tags> differ from
the English is left out, so the cell stays empty for a person to fill.
Cells that already hold Khmer are kept: a reviewer's work is never overwritten.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[2]
SHEET = ROOT / "i18n/true-khmer-ui-text-en-km.xlsx"
PLACEHOLDER = re.compile(r"\{\{\s*[\w.]+\s*\}\}")
TAG = re.compile(r"</?\w+\s*/?>")


def markup(text):
    return Counter(re.sub(r"\s", "", m) for p in (PLACEHOLDER, TAG) for m in p.findall(text))


def same_markup(en, km):
    return markup(en) == markup(km)


drafts_dir = Path(sys.argv[1])
drafts = {p.stem: json.loads(p.read_text()) for p in drafts_dir.glob("*.json")}

wb = load_workbook(SHEET)
filled, kept, missing, bad = 0, 0, [], []
for ws in wb:
    for row in ws.iter_rows(min_row=2):
        key, en, km = row[0].value, row[1].value, row[2]
        if not key:
            continue
        if km.value:
            kept += 1
            continue
        ns, _, short = key.partition(".")
        draft = drafts.get(ns, {}).get(short)
        if not draft or not draft.strip():
            missing.append(key)
        elif not same_markup(en, draft):
            bad.append(key)
        else:
            km.value = draft.strip()
            filled += 1

wb.save(SHEET)
print(f"filled {filled}, kept {kept} already filled, missing {len(missing)}, markup mismatch {len(bad)}")
for key in (missing + bad)[:40]:
    print("  ", key)
