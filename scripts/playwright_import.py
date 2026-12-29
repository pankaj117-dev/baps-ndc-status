"""Add a Playwright automation update to qa.json from the QA team's tracker.

Usage (qa.json must exist: run scripts/unseal_dashboard.mjs first, and
scripts/seal_dashboard.mjs afterwards):
    python scripts/playwright_import.py "Playwright Automation Tracker – QA Team.xlsx" [--date 2026-12-29]

Reads only the "Project Summary" sheet, by column heading, and saves one
dated entry under qa.json "playwright". Running it again for the same date
replaces that entry; other dates and the weekly QA data are kept. A blank or
"-" cell is stored as null and shows as "–". The sheet's own Total row is
not read, because the page adds up the project rows itself.
"""
import argparse
import datetime as dt
import json
import re
import sys

import openpyxl

SHEET = "Project Summary"
# qa.json key -> accepted headings (current title first, then the older one)
COLUMNS = {
    "total": ("Total", "End to End/Regression TCs"),
    "designed": ("Designed", "Total Designed"),
    "pending": ("Pending", "Total Design Pending"),
    "executed": ("Executed", "Total Executed"),
    "passed": ("Pass",),
    "failed": ("Failed",),
}


def norm(v):
    return re.sub(r"\s+", " ", "" if v is None else str(v)).strip()


def number(v, where):
    if v is None or norm(v) in ("", "-", "–"):
        return None
    try:
        f = float(v)
    except ValueError:
        sys.exit("%s: expected a number, found %r" % (where, v))
    return int(f) if f.is_integer() else f


def read_rows(path):
    wb = openpyxl.load_workbook(path, data_only=True)
    if SHEET not in wb.sheetnames:
        sys.exit("No '%s' sheet in %s" % (SHEET, path))
    rows = list(wb[SHEET].iter_rows(values_only=True))
    head = next((i for i, r in enumerate(rows) if "Project" in map(norm, r)), None)
    if head is None:
        sys.exit("No 'Project' heading in '%s'" % SHEET)
    heads = [norm(v) for v in rows[head]]
    cols = {k: next((heads.index(n) for n in names if n in heads), None) for k, names in COLUMNS.items()}
    missing = [COLUMNS[k][0] for k, i in cols.items() if i is None]
    if missing:
        sys.exit("Missing columns in '%s': %s" % (SHEET, ", ".join(missing)))
    pcol = heads.index("Project")

    out = []
    for r in rows[head + 1:]:
        if any(norm(v).lower() == "total" for v in r[: pcol + 1]):
            break
        project = norm(r[pcol])
        if not project:
            continue
        row = {"project": project}
        for key, i in cols.items():
            row[key] = number(r[i], "%s / %s" % (project, heads[i]))
        out.append(row)
    if not out:
        sys.exit("No project rows found in '%s'" % SHEET)
    if all(r[k] is None for r in out for k in COLUMNS):
        sys.exit("All counts are empty. Open the tracker in Excel, save it, and try again.")
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("xlsx")
    ap.add_argument("--date", default=dt.date.today().isoformat(), help="date of the update, YYYY-MM-DD (default today)")
    ap.add_argument("--qa", default="qa.json")
    a = ap.parse_args()
    date = dt.date.fromisoformat(a.date).isoformat()
    rows = read_rows(a.xlsx)

    with open(a.qa, encoding="utf-8") as f:
        doc = json.load(f)
    updates = [u for u in doc.get("playwright", []) if u["date"] != date]
    doc["playwright"] = sorted(updates + [{"date": date, "rows": rows}], key=lambda u: u["date"])

    from qa_import import dump
    with open(a.qa, "w", encoding="utf-8") as f:
        f.write(dump(doc))
    print("Saved %d projects for %s (%d update(s) in total)" % (len(rows), date, len(doc["playwright"])))


if __name__ == "__main__":
    main()
