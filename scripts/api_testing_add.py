"""Add one week of API testing status to qa.json.

Usage (qa.json must exist: run scripts/unseal_dashboard.mjs first, and
scripts/seal_dashboard.mjs afterwards):
    python scripts/api_testing_add.py api-testing.json

The input file holds one week:
    {"weekStart": "2026-01-05", "weekEnd": "2026-01-09", "rows": [
      {"resource": "Name", "project": "Project", "designed": 0, "reviewed": 0,
       "executed": 0, "defectsLogged": 0, "defectsClosed": 0,
       "defectsReopen": 0, "defectsRejected": 0}]}

Adding a week that is already there replaces it. The input file has names in
it, so keep it out of the repo (it is public). Totals are added up by the page.
"""
import argparse
import datetime as dt
import json
import sys

from qa_import import dump

NUMBERS = ["designed", "reviewed", "executed", "defectsLogged", "defectsClosed", "defectsReopen", "defectsRejected"]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("week")
    ap.add_argument("--qa", default="qa.json")
    a = ap.parse_args()
    with open(a.week, encoding="utf-8") as f:
        src = json.load(f)
    start, end = (dt.date.fromisoformat(src[k]).isoformat() for k in ("weekStart", "weekEnd"))
    if end < start:
        sys.exit("weekEnd is before weekStart")
    rows = []
    for r in src["rows"]:
        row = {"resource": r["resource"].strip(), "project": r["project"].strip()}
        for k in NUMBERS:
            v = r.get(k, 0)
            if isinstance(v, bool) or not isinstance(v, (int, float)) or v < 0:
                sys.exit("%s / %s: %s must be a number, found %r" % (row["resource"], row["project"], k, v))
            row[k] = v
        rows.append(row)

    with open(a.qa, encoding="utf-8") as f:
        doc = json.load(f)
    weeks = [w for w in doc.get("apiTesting", []) if w["weekStart"] != start]
    weeks.append({"weekStart": start, "weekEnd": end, "rows": rows})
    doc["apiTesting"] = sorted(weeks, key=lambda w: w["weekStart"])
    with open(a.qa, "w", encoding="utf-8") as f:
        f.write(dump(doc))
    print("Saved %d API testing rows for %s to %s (%d week(s) in total)" % (len(rows), start, end, len(weeks)))


if __name__ == "__main__":
    main()
