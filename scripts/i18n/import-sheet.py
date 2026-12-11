"""
Puts the team's Khmer from the spreadsheet into the website's Khmer files.

    python3 scripts/i18n/import-sheet.py [path/to/sheet.xlsx]   # needs openpyxl

Reads every tab (Key, English, Khmer) and writes each filled-in Khmer cell to
the km.json of the key's namespace: "forum.no_discussions_found" goes to
app/features/forum/locales/km.json. Empty cells are skipped, so a partly
translated sheet is fine: those texts stay English. Checks that {{placeholders}}
and <tags> match the English, and reports the rows where they don't.
"""
import json
import re
import sys
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[2]
SHEET = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "i18n/true-khmer-ui-text-en-km.xlsx"


def locale_file(ns, lng):
    folder = ROOT / ("app/locales/common" if ns == "common" else f"app/features/{ns}/locales")
    return folder / f"{lng}.json"


def markers(text):
    return sorted(re.findall(r"\{\{\w+\}\}|</?\w+>|<br/>", text))


updates = {}
problems = []
for ws in load_workbook(SHEET, read_only=True).worksheets:
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row or not row[0]:
            continue
        key, english, khmer = (list(row) + [None, None, None])[:3]
        khmer = (khmer or "").strip() if isinstance(khmer, str) else khmer
        if not khmer:
            continue
        if markers(str(english or "")) != markers(str(khmer)):
            problems.append(f"{ws.title}: {key}: {{{{…}}}} or <…> differ from the English")
            continue
        ns, _, name = key.partition(".")
        updates.setdefault(ns, {})[name] = str(khmer)

for ns, messages in sorted(updates.items()):
    en_file, km_file = locale_file(ns, "en"), locale_file(ns, "km")
    english = json.loads(en_file.read_text()) if en_file.exists() else {}
    unknown = [k for k in messages if k not in english]
    for k in unknown:
        problems.append(f"{ns}.{k}: no such key in {en_file.relative_to(ROOT)}")
        messages.pop(k)
    current = json.loads(km_file.read_text()) if km_file.exists() else {}
    current.update(messages)
    km_file.parent.mkdir(parents=True, exist_ok=True)
    km_file.write_text(json.dumps(dict(sorted(current.items())), ensure_ascii=False, indent=2) + "\n")
    print(f"{km_file.relative_to(ROOT)}: {len(messages)} translated")

if problems:
    print(f"\n{len(problems)} rows skipped:")
    print("\n".join(problems))
