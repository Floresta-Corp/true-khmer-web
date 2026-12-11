"""
Builds the workbook the team fills in with Khmer, from the extracted English.

    node scripts/i18n/extract.mjs
    python3 scripts/i18n/build-sheet.py   # needs openpyxl

-> i18n/true-khmer-ui-text-en-km.xlsx: one tab per feature with Key, English
and Khmer. Translators fill in only the yellow Khmer column; the Key is how
the Khmer goes back into the website.
"""
import json
import re
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

ROOT = Path(__file__).resolve().parents[2]
data = json.loads((ROOT / "i18n/extract/en.json").read_text())
OUT = ROOT / "i18n/true-khmer-ui-text-en-km.xlsx"

# (namespace, tab, priority, what it covers), in the order to translate.
SHEETS = [
    ("common", "Common", "1 - First", "Navbar, footer, menus, sign in / sign up, buttons and messages used everywhere"),
    ("home", "Home", "1 - First", "Home page"),
    ("forum", "Forum", "1 - First", "Forum: feed, posts, answers"),
    ("volunteer", "Volunteer", "1 - First", "Volunteer opportunities and applying"),
    ("blog", "Khmer Voices", "1 - First", "Khmer Voices (blog) reading pages"),
    ("myspace", "MySpace", "1 - First", "MySpace: profile, applications, Community Standing"),
    ("settings", "Settings", "1 - First", "Account settings, security, 2-step verification"),
    ("profile", "Profile", "1 - First", "Public profile page"),
    ("notifications", "Notifications", "1 - First", "Notifications page"),
    ("saved-items", "Saved items", "1 - First", "Saved items"),
    ("oauth", "Sign-in with apps", "1 - First", "Signing in to other apps with True Khmer"),
    ("error", "Errors", "1 - First", "Error pages"),
    ("workspace", "Workspace", "2 - Next", "Workspace: managing your posts, applicants, events and blogs"),
    ("community", "Community", "2 - Next", "Community page"),
    ("about", "About", "2 - Next", "About page"),
    ("contact", "Contact", "2 - Next", "Contact page"),
    ("campaign", "Campaign", "2 - Next", "Campaign pages"),
    ("partner-registration", "Partner registration", "2 - Next", "Partner registration form, incl. sector and job-title lists"),
    ("events", "Events", "3 - When switched on", "Events"),
    ("my-tickets", "My tickets", "3 - When switched on", "Event tickets"),
    ("launchpad", "Launchpad", "3 - When switched on", "Launchpad projects"),
    ("education", "Education", "3 - When switched on", "Education Center"),
    ("course-listing", "Course listing", "3 - When switched on", "Course lists"),
    ("my-classes", "My classes", "3 - When switched on", "A learner's classes"),
    ("course-builder", "Course builder", "3 - When switched on", "Creating a course"),
    ("course-manage", "Course manage", "3 - When switched on", "Managing a course"),
    ("legal", "Legal", "Separate review", "Terms of Service and Privacy Policy: needs legal review"),
]
missing = {m["ns"] for m in data} - {s[0] for s in SHEETS}
assert not missing, f"No tab for namespaces: {missing}"

FONT = "Arial"
HEAD_FILL = PatternFill("solid", start_color="1F3A68")
INPUT_FILL = PatternFill("solid", start_color="FFF2CC")
THIN = Side(style="thin", color="D9D9D9")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical="top")


def header(ws, cols):
    for i, title in enumerate(cols, 1):
        cell = ws.cell(row=1, column=i, value=title)
        cell.font = Font(name=FONT, bold=True, color="FFFFFF")
        cell.fill = HEAD_FILL
        cell.alignment = Alignment(vertical="center", wrap_text=True)
        cell.border = BORDER


def widths(ws, values):
    for i, w in enumerate(values):
        ws.column_dimensions[chr(ord("A") + i)].width = w


wb = Workbook()
wb.remove(wb.active)

# One tab per feature, in the order to translate: Key, English, Khmer.
for ns, tab, _priority, _covers in SHEETS:
    items = [m for m in data if m["ns"] == ns]
    if not items:
        continue
    sh = wb.create_sheet(tab)
    header(sh, ["Key", "English", "Khmer"])
    for r, m in enumerate(items, 2):
        for c, value in enumerate([m["key"], m["en"], None], 1):
            cell = sh.cell(row=r, column=c, value=value)
            cell.alignment = WRAP
            cell.border = BORDER
            cell.font = Font(name=FONT, size=10 if c == 1 else 11, color="595959" if c == 1 else "000000")
            if c == 3:
                cell.fill = INPUT_FILL
    widths(sh, (34, 60, 60))
    sh.freeze_panes = "B2"

wb.save(OUT)
print(f"{OUT.relative_to(ROOT)}: {len(data)} texts, {len(wb.sheetnames)} tabs")
