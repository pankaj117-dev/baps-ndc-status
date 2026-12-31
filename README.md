# BAPS NDC · Program Status

A single-page status dashboard for the BAPS NDC project portfolio, replacing the
weekly slide-deck review. Built as a static site — no backend, no build step —
so any PM can update it by editing one JSON file and pushing.

**Live site:** `https://pankaj117-dev.github.io/baps-ndc-status/` (GitHub Pages on `main`).

The page asks for a shared password. The four JSON files are encrypted into
`vault/*.bin` and are not served as plaintext. The password lives in
`.dashboard-password` on your machine (gitignored), never in the repo. After
editing the JSON, run `node scripts/seal_dashboard.mjs` and commit `vault/`.
A fresh checkout restores the JSON with `node scripts/unseal_dashboard.mjs`.
Git history from before the vault still contains the old plaintext.

## Summary tab (2026-11-19)

**Summary** is the first tab and opens by default. It shows the *Project Status
Summary* for the start of the NDC call: Red / Amber / Green counts and one
row per active project, with columns # · Project · Last State · Current State ·
State Change Notes · Go-Live / Hypercare · Stage. Nothing is stored for it.
Everything comes from what PMs already enter through the Weekly Update form:

- **Current State** uses the same effective status as the cards (delay days,
  `usePmStatus`, `behindSchedule`, Non-Recoverable).
- **Last State** applies that rule to the latest `history.json` snapshot from
  the previous Monday-Sunday week.
- **State Change Notes** is *Reason for status change*. It's shown when the
  status changed or isn't Green; otherwise `-`.
- **Go-Live / Hypercare** is the go-live date (`TBD` when not set, as on the
  cards), plus the Hypercare stage's planned end while the project is in
  Hypercare.
- **Stage** is the stage label, or else the pipeline stage.

A value a PM still has to enter shows a **⚠ chip** (e.g. *⚠ Reason
missing*). Hovering over it names the Weekly Update form field to fill in, and
the header counts the open items. Closed (`closedOn`) and finished
(`stageComplete`) projects are left out, unless `summaryInclude` keeps one
listed; `summaryInclude: false` leaves any project off the summary (it still
shows on the other tabs). Rows run worst status first, then
the ones that changed; `summaryPosition` (1-based) pins a row to a slot.
The Project/PM filter bar applies, and clicking a
project opens its details. The code is in `summary.js` / `summary.css`.
`app.js` shares its data, filters and helpers as `window.NDC` and fires
`ndc:render` when they change.

## Feedback tab (2026-12-30)

**Feedback** (after Dependencies) lists the feedback from every project in one
place, newest first. It reads the same `notes.json` entries as each project's
own Feedback section, so nothing is stored for it, and a row looks and works
the same in both places, including *Mark resolved*. The Project and PM filters
apply. **Status** (Open / In progress / On hold / Completed) and the search box
are for this tab only. Several statuses can be on at once; it opens with Open
and In progress on, so the others are hidden until they are switched on.
A note can also have `source`, `workStatus: "On hold"` and `actions`, a list of
`{ text, owner, eta }`; an `eta` date in the past reads *overdue*. Search looks in the feedback text, project, PM, who raised it,
mitigation, progress, next steps and resolution. Notes typed under *Notes from
the call* stay in that person's browser and are not listed. The code is in
`feedback.js` / `feedback.css`.

## QA tab (2026-11-18)

The **QA** tab (after Team Performance) shows the weekly *QA Status —
Resource-wise* table: one row per resource and project, with User Stories,
Test Cases (Designed / Modified / Executed), Defects (Logged / Closed /
Reopen / Rejected) and Leave, plus a computed **Total (all resources)** row.

Data lives in `qa.json`, one entry per week under `weeks`:

```json
{ "weekStart": "2026-10-26", "weekEnd": "2026-10-30",
  "rows": [ { "resource": "Ankur Shah", "project": "MyBKY",
              "userStories": 0, "tcDesigned": 0, "tcModified": 0, "tcExecuted": 94,
              "defectsLogged": 9, "defectsClosed": 20, "defectsReopen": 6,
              "defectsRejected": 0, "leave": 0 } ] }
```

**Two views (2026-11-18)**, both following the Week dropdown:
**Resource-wise** is the table above. **Project-wise** shows KPI tiles for the
week (TC Modified / Designed / Executed, Defects Logged / Closed / Reopen /
Rejected) and a grouped bar chart per project (TC Designed, TC Modified,
TC Executed, Defects Logged), adding up each project's rows. Hover a project
for its numbers, and use "Show as table" to see the chart's data as a table.

**Source: `QA_Daily_Task.xlsx` (2026-11-18).** `qa.json` is generated from
the **Task_Details** sheet of the QA team's daily task workbook, from
1-Aug-2026 on:

```bash
pip install openpyxl
python scripts/qa_import.py QA_Daily_Task.xlsx --from 2026-08-01 --to 2026-11-18
```

Rows are grouped into Monday-Sunday weeks, the same as the weekly QA deck,
so Saturday work counts in its week. Each week is labelled Mon-Fri and
clipped to the date range, so the first week reads 01-Aug to 02-Aug and a
partial current week ends on the `--to` date. Columns used: Total Requirement.
(User Stories), Total TC Designed, Total TC Modify, Total TC Executed, Total
Defect logged, Closed, Reopen, Reject by Dev (Rejected), and the free-text
Leave column (full day = 1, half day = 0.5, hour-level notes = 0). Spelling
variants of names merge (MYBKY / My Bky -> MyBKY, Walle -> WFS, and so on).
To update, re-run the script on the latest workbook with a new `--to`
date. The full mapping is in the script's header.

**Test Automation view (2026-12-29).** The third switch, **Test Automation**
(Playwright runs), shows
automation status per project: Total, Designed, Pending, Executed, Pass and
Failed, with totals and an **Update** dropdown for earlier
dates. The data sits in `qa.json` under `playwright`, one entry per date, and
comes from the **Project Summary** sheet of the QA team's *Playwright
Automation Tracker* workbook:

```bash
node scripts/unseal_dashboard.mjs
python scripts/playwright_import.py "Playwright Automation Tracker – QA Team.xlsx" --date 2026-12-29
node scripts/seal_dashboard.mjs
```

Re-running a date replaces it, and `qa_import.py` keeps these entries. Totals
add up every project row, so they can differ from the sheet's own Total row
when its formula misses a project.

**Test Automation layout (2026-12-29).** Made for management: overall % passing and
how many projects need attention, then one row per project, worst first, with
Total, Designed, Pending, Executed, Pass and Failed beside a progress bar
(passed, failed, no result yet, not designed) and what is left. Status is by %
of all test cases passing: On track 90%+, Watch 60-89%, Needs attention below
60%, the limits in the tracker's legend. Nothing extra is stored.

**API Testing view (2026-12-29).** The fourth switch, **API Testing**, is the
weekly API table: one row per resource and project with API TC Designed /
Reviewed / Executed and Defects Logged / Closed / Reopen / Rejected, plus a
total row and its own Week dropdown. The data sits in `qa.json` under
`apiTesting`. Add a week with `python scripts/api_testing_add.py
api-testing.json` between the unseal and seal steps above; the input format is
in the script's header. That file has names in it, so it is gitignored.

The tab opens on the latest week, and a **Week** dropdown shows earlier
ones. Totals are never stored. The page adds them up. The rendering is in
`qa.js` and the styles in `qa.css`, kept out of `app.js`. The global
Project/PM bar hides on this tab, because QA project names (ASM, WFS, BMM…)
don't match the dashboard's project list.

## Global filter bar

A **"🔎 Project" dropdown** sits right under the tab bar, visible on every
tab, next to a **"PM" dropdown** and a **"Team" dropdown**. Pick any
combination and Program Status, Grid, Hawk-eye, Status History, and
Dependencies (which includes the escalations rollup) all narrow down to match (the
metrics row recomputes for the filtered set too). Clear any one with its
✕ button to see everything again. These global filters replace the old
per-tab Team/Status/PM filter rows — one filter bar, same effect everywhere.

- **Project / PM** — the usual "just show me one project" / "just show me
  one PM's projects" filters.
- **Team** — filters to projects that have a dependency owned by another
  team (DevOps, BAPS ID Team, SSO Team, etc. — populated from whatever's
  actually been entered on each open dependency's `team` field, see the Data
  model section). Handy for someone on one of those teams to jump straight
  to "which of these projects need something from me" without scanning
  every card.

**Filter bar hides controls that don't do anything on the active tab
(2026-09-30).** The bar used to say "Applies to every tab" unconditionally,
but that wasn't actually true:
- **Status History** (Tab 4) filters only by Project/PM (`renderStatusHistory`
  never reads the team filter) — picking a team there silently did nothing.
  The **Team** dropdown, its separator, and the hint text are now hidden on
  this tab; the hint changes to explain Project/PM still apply.
- **Team Performance** (Tab 6) is a disconnected placeholder stub with no
  data wired up at all yet — none of the three filters can affect it, so the
  **entire filter bar** hides on this tab.
On every other tab (Program Status, Grid, Hawk-eye, Dependencies) all three
filters genuinely apply, so the bar — and the "Applies to every tab" hint —
look exactly as before.

**Grid Total is the go-live slip, not the sum of stage slips (2026-11-05).**
The Total cell and the Portfolio total add `delayDays` only. A stage can
slip while the next one starts in parallel, and the launch can still hold:
MyBKY Phase 1 shows its stage chips and "on plan" overall (launched 1 Oct,
ahead of the 5 Oct plan). GMS 1.4's launch held 12 Oct, so its overall is
also on plan; the hotfix slip stays on that stage. Pledge 1.x is +3,
EMM is +3, SPM is +6.

**Grid stage delay is against the original end (2026-11-05).** A done
stage's red `+Nd` chip, and the completion variance in the stage popup,
count weekdays from `initialEnd` to `latestEnd`. They used to compare
against the revised end, so a stage that finished on its revised date
showed no delay: MyBKY UAT (+15, original end 9 Sep, finished 30 Sep)
and Development (+25, original end 17 Aug, finished 21 Sep).

**Team dropdown is only on Dependencies (2026-11-05).** Project and PM
still apply on every tab except Team Performance. The Team dropdown is
hidden everywhere else, and a team picked on Dependencies no longer
narrows Program Status, Grid, or Hawk-eye. Switching back to Dependencies
applies it again.

**Hawk-eye shows every stage block on one row per project (2026-11-04,
superseded same day — see the two-row Planned/Actual note below).**
Follow-up to the two-bar Planned/Actual collapse: "I want to see every
stage and every block but in one row." Each project was one row, every
stage its own block at its real (latest/actual) start and end. This
collapsed Planned and Actual into a single block per stage with a red
overrun tail, which turned out to read as "what even is this" — the user
actually wanted Planned and Actual as two separate, comparable rows (next
note). Superseded, but `hawkeyeStageBlocks()` (the Actual-side block
builder: dates, short codes, done/current/future coloring, overrun
flagging) is still the foundation the current design builds on.

**Hawk-eye uses the full panel width, every zoom (2026-11-04).** Quarter
view used to render at a fixed, narrow `pxPerDay` regardless of how wide
the panel actually was, leaving a lot of dead white space and several
projects' stage blocks squeezed down to nothing ("No stage plan dates to
plot yet" even though the data was there — confirmed with a headless-DOM
dump, this was a width bug, not a data bug). `pxPerDay` is now
`Math.max(zoom.pxPerDay, availableWidth / spanDays)` — Quarter stretches
to fill whatever space the panel has; Month keeps its denser fixed scale
so it can still scroll. The Quarter/Month toggle moved to sit directly
above the (now full-width) chart instead of floating in a
`justify-content: space-between` toolbar far from it. Also fixed: Hawk-eye
measured `board.clientWidth` as 0 while its tab was still `display:none`
on first load — switched to re-rendering on tab activation
(`requestAnimationFrame(() => renderHawkeye())` in the tab-click handler)
so the width is measured once the tab is actually visible.

**Hawk-eye is two rows per project — Planned, then Actual with any delay
in red (2026-11-04).** Replaces the one-row design above after direct
feedback ("what is thiss!!!! This is not what I want") plus a concrete
worked example from the Stage Dates reference table: *"UAT planned would
show a block start 18-Aug-2026 and end 09-Sep-2026 and actual row would
show same start and end would be 30-Sep-2026 with the 15 days showing the
block in red as delay."* Each project now gets:
- A **Planned** row — every stage with a recorded baseline
  (`stagePlan[stage].initialStart`/`initialEnd`) gets its own block at
  those dates (`hawkeyeStagePlannedBlocks`). Plain dashed outline, no
  color-coding or red — it's just the baseline. A project with no
  baseline on record skips this row entirely (e.g. SPM) rather than
  guessing one.
- An **Actual** row — the same stage set (reuses `hawkeyeStageBlocks()`
  unchanged) at the latest/actual dates, with the done/current/future
  coloring and the red overrun segment from that stage's own planned end
  to its actual end, exactly as before.

Both rows share one horizontal scale/scroll per project. Each row is a
single line: stages that overlap in calendar time sit next to each other
inside that shared window (`layoutHawkeyeSideBySide`), instead of
stepping down onto extra lines. The window is not stretched and later
stages are not pushed past their own dates, so when Planned and Actual
end on the same day the two rows end on the same pixel. The red delay is
still the right-hand share of that stage's own block. Each red stretch has a label under it with the stage and the weekday count (`DEV +25d`). Quarter is drawn at 1.5× the fit-to-panel scale, with taller blocks, so
it scrolls a little and the labels are readable. Half year (same toggle)
shrinks that back so the span fits the panel. Row labels ("Planned"/
"Actual") stay sticky on the left while scrolling sideways.

**Hawk-eye gives every stage its own shared column, and shows time saved
too (2026-11-04).** Follow-up: *"put columns for the same stages — Req
shows up in one column for both planned and actual, just the two rows
show one was planned for longer and one finished sooner — I do want to
see how much time we saved along with delays too, and above show months
in the view."* Three changes:
- **Shared columns.** Each stage's column spans the UNION of its planned
  and actual start/end (`computeHawkeyeStageColumns`) — wide enough for
  whichever ran longer — computed once from both rows together, so the
  same stage always lands at the same x position in the Planned row and
  the Actual row. Stages that overlap each other in that unioned window
  (UAT through VAPT) still pack side by side inside it, same as before;
  that packing is also now shared, so a cluster's boundaries don't shift
  between rows. A stage's own bar (`assignHawkeyeColumnPositions`) is
  placed inside its column proportional to its real dates — the shorter
  side visibly doesn't reach the column's far edge.
- **Time saved, not just delay.** When Actual finishes before Planned,
  the leftover share of the column — past Actual's own bar, up to where
  Planned expected it to end — is a dashed green ghost (mirrors the red
  overrun ghost, just the other direction), with a `CODE −Xd` label
  (weekdays, same `businessDaysBetweenIso` the rest of the dashboard
  uses). Legend got a matching "Time saved" entry. No project's data has
  a saved stage at the moment, but the mechanic is symmetric with delay
  and verified with a synthetic case.
- **Months, every zoom.** The header above the chart now always marks
  real months (`Jan '26`, `Feb '26`, …) regardless of which Half year /
  Quarter / Month button is active — those only change how much calendar
  fits the panel (`pxPerDay`), not what the axis itself marks.

**Hawk-eye Roadmap view (2026-11-05).** Hawk-eye opens on **Roadmap**,
the month grid from the PMO's "2026 New Development Project Planned
Schedule" sheet (`buildHawkeyeRoadmap`): one column per month, each
project with a **Planned** row and an **Actual** row, and the stages
running that month as coloured chips (REQ, DSGN, DEV, UAT, VAPT, LOAD,
ROLLOUT, HC). On Actual, a stage still running after its planned end is
red, and the month it finished shows the weekday slip (`DEV +25d`) or the
time saved. The project column shows go-live and the overall go-live
delay only. **Timeline** puts each stage in one shared column (`layoutHawkeyeProjectRows`), so the planned block sits directly above the actual one, with Half year /
Quarter / Month zoom back (Quarter is the default and opens with today
in view). Every project starts collapsed; the Ladder and per-project
zoom switches are gone.

**Expand a project on Hawk-eye (2026-11-05).** The shared chart stays
compact, but each project now has an **Expand** toggle next to its name
(plus **Expand all** / **Collapse all** above the chart). An expanded
project gets its own calendar, fitted to just that project's dates, in a
panel pinned to the visible width (`buildHawkeyeFocusPanel`): taller
blocks with the full stage name and dates, delay and time-saved pills
with full stage names, and its own Fit / 2× / 4× zoom. Which projects are
open is remembered in this browser (`localStorage`,
`baps-ndc-hawkeye-expanded`). Delay and time-saved pills on every row now
drop to a second line when they'd cover each other, instead of being
pushed far to the right.

**Hawk-eye Ladder layout, trialled on SPM (2026-11-05).** SPM's TDD ran
20 weekdays late (to 29-Oct), but Development, Load Testing, UAT, VAPT and
Go-Live each started on their planned day, so they overlap TDD in real
time. Side by side forced them to wait behind it. An expanded project now
has a **Side by side / Ladder** switch (`layoutHawkeyeLadder`): in Ladder
the Actual row draws every stage on its real dates and a stage that
overlaps one already placed steps down to the next lane, each lane
carrying its own delay count. The Planned row stays one line, because
that is the plan as it was drawn up. Gaps are kept; empty space means the dates leave that time
empty, and a weekend between two stages in one lane is not a gap. Any
project whose actual stages overlap in time opens in Ladder
(`hawkeyeStagesOverlap`): WebNext 2.0, Pledge 1.x, EMM, MyBKY Phase 1,
myBKY 2A, myMandir 1B, GMS 1.4, SSO V2 and SPM. myMandir 1C does not
overlap, so it stays one line. The Side by side / Ladder switch still
overrides that per project and the choice is remembered in this browser.
The shared chart keeps Planned on one line. Actual uses the ladder, so a
stage that overlaps another steps down instead of being pushed off its date.

**Hawk-eye blocks run through the end of their last day (2026-11-05).**
A stage ending on the 15th and the next starting on the 16th used to show
a one-day gap, because a block stopped at the start of its end date. Blocks
now run to the start of the next day, a weekend between two stages is
closed, and stages that run in parallel sit flush against each other. Any
gap that is still drawn is a gap in `stagePlan` itself: at least one
working day between a stage's `initialEnd` and the next stage's
`initialStart`. Those come from the stage sheets and are not filled in
(SPM Rollout 22-Oct to Hypercare 01-Nov; SPM Requirements 20-Mar to
Tech. Design 16-Sep; SSO V2 VAPT to Load to Rollout; and a few one- to
three-day ones on WebNext 2.0, Pledge 1.x, myBKY 2A, myMandir 1B).

**Each Hawk-eye row sits on its own dates (2026-11-04).** The shared
column above opened a hole in the Planned row whenever a stage ran long:
Development's column grew out to the delayed finish, and the next stage
was drawn after that, so Planned showed an empty stretch the plan never
had (MyBKY Phase 1: Development was planned to end 17 Aug and UAT to
start 18 Aug). Planned and Actual are now placed separately
(`computeHawkeyeStageColumns` once per row). The plan starts when it was
planned — earlier — and the overrun stays on the Actual row, in red. A
stage that finished early still extends its Actual column to the planned
end so the green time-saved tail has room. Stages that really did overlap
on that row still sit side by side.

The now-unused flat-whole-project Planned/Actual functions from the
2-bar design two iterations ago (`stagePlannedLaneBlocks`,
`projectOverallTimeline`, `plannedActualExtentPx`,
`buildPlannedActualRow`, and their `.hawkeye-pa-*` CSS) were removed as
dead code along with this change, since the per-stage two-row design
replaces what they were for.

**Status History tab removed (2026-11-04).** The portfolio-wide Status
History tab is gone. A project's own date-change log is still on its
Timeline tab, and each project card still shows its most recent status or
date change. The filter bar no longer has a Status History exception, so
Project, PM, and Team apply on every tab except Team Performance, where
the whole bar stays hidden.

## Why this exists

The weekly 90-minute leadership review used a slide per project with wildly
inconsistent formats, no shared sense of "how far along is this really,"
and no single place to see dependencies/risks across the whole portfolio.
This dashboard gives every PM the same template and gives leadership one page
to scan instead of a 15-slide deck.

## Tab 1 — Program Status (live today)

- **Metrics row** — auto-computed rollup: on-track / at-risk / critical counts,
  average delay, total open risks.
- **Project cards** — the primary view, front and center: one card per
  project with status, progress bar, **current Stage** (the same canonical
  pipeline stage driving the Grid / Hawk-eye / Stage-gate timeline tabs,
  plus that stage's own target completion date when `stagePlan` has one —
  the free-text `phase` description, when present, is kept as a smaller
  detail line underneath it, e.g. "Regression / Performance / Security /
  UAT"), next milestone (name + date), go-live date, delay, and expandable
  dependencies / sprint status
  (completed, in progress, next plan) / risks. Every risk and dependency in
  the detail view is paired with its mitigation plan / impact, and any delay
  requires a stated impact — items missing one are flagged in amber so it's
  obvious what still needs to be filled in. Cards also show a **fast-follow
  badge** whenever a project is live/in-production but still has items left
  to close it out (see below). Filter chips narrow the grid to on-track /
  at-risk / critical / non-recoverable, plus a **PM filter dropdown** to
  show only one person's projects.
- **Badges jump straight to their source (2026-09-30, updated 2026-09-30
  once the detail view went tabbed — see below)** — the dependencies /
  risks / follow-ups / escalated count badges on each card now open the
  project's full detail view, switched to whichever **tab** contains that
  section (`detail-deps-section` / `detail-risks-section` /
  `detail-followups-section` / `detail-escalations-section` → the
  "Dependencies & Risks" or "Follow-ups" tab, per `DETAIL_SECTION_TAB_MAP`)
  and scrolled to it, instead of just opening the detail view at the top
  and making you scroll to find it. The informational-only badges
  (fast-follow, scope cut, time-saved) aren't clickable — there's no
  separate section for those to jump to. Clicking a badge doesn't also
  trigger the whole card's own click (which opens the detail view on its
  default tab, unscrolled); a follow-ups badge showing 0 falls back to
  the plain "open at top" behavior since there's nothing to jump to (the
  Follow-ups tab itself still exists and shows "No open follow-ups").
- **Recent change glimpse** — right under the owner line, a small pill row
  shows that project's single most recent status change (e.g. "AT RISK →
  CRITICAL") or go-live/milestone date shift (e.g. "📅 Go-Live moved Sep 16 →
  Oct 5, +19 days"), whichever happened later — same underlying data as the
  **Status History** tab (Tab 4) and this project's own detail view's
  **Week-over-week changes** / **Schedule timeline**, just collapsed to
  "what changed last" so you don't have to open either to see it. Only
  shows up once a project has at least one recorded history snapshot (new
  projects with no history yet show nothing here).

**Clarified: schedule-shift log entries don't sum to a total
(2026-09-30).** A user looking at a stage detail modal's "Schedule shifts
(auto-detected)" log and its "Stage delay" / "Project cumulative" metric
cards above it reasonably asked whether the numbers "added up." They
don't, by design, and that wasn't previously explained anywhere on
screen:
- **The schedule-shift log is a per-event list, not a running total.**
  Each row's `+Nd` is only that one row's own delta. Two different
  tracked dates — **Go-Live** and the **next-milestone target** — are
  interleaved in the same list, so summing every visible row mixes two
  unrelated fields. Even summing just the milestone rows isn't clean: the
  milestone's label itself sometimes gets reworded as scope gets refined
  (confirmed in real data — myBKY 2A's tracked label went "TDD" → "
  Requirement completion + Sprint1 TDD submission & approval" → "
  Requirement + TDD" → "Requirements completion" over 5 weeks), so
  consecutive rows aren't always "the same date slipping again." Also,
  the very first jump from a project's original target (`originalGoLive`
  in `data.json`) to whatever its Go-Live was on the *first* tracked
  weekly snapshot never gets logged as an event at all (there's no prior
  snapshot to diff against) — so even summing only the Go-Live rows can
  under-count the true total slip since `originalGoLive`.
- **"Stage delay" / "Project cumulative" come from a completely different
  calculation** — real elapsed calendar days a project has spent in a
  stage versus that stage's fixed SLA (`cumulativeStageOverageDays()` /
  `computeStageSegments()`), entirely independent of how many times a
  target date got re-planned. Verified against real data: myBKY 2A's
  Requirements stage started 2026-06-12 (`stagePlan.Requirements.
  initialStart`), today is 2026-09-30 (~110 elapsed days), SLA is 10 days
  → `110 - 10 = 100d`, exactly matching what's on screen. It only happens
  to equal "Project cumulative" too because Requirements is the only
  stage this project has been through so far — not because one total
  feeds the other.

Added a short note directly under the schedule-shift log (only when it
has entries) spelling out that it's per-event, that Go-Live/milestone
shifts are separate tracked fields, and that none of it feeds the
Stage delay / Project cumulative figures.

**"Date change log" collapsed by default (2026-09-30).** Inside a
project's full detail view, the Schedule timeline's Date change log used
to always render fully expanded — some projects have 5+ CR/date-shift
entries, which was one of the bigger single contributors to the detail
view feeling too long/dense. It's now collapsed by default under a
"Date change log · N entries" header; click it to expand in place. Scoped
to just this one section for now — the stage detail modal's own
"Schedule shifts (auto-detected)" panel (a filtered subset of the same
data, scoped to one stage) still renders fully expanded, since it's
usually only 0-2 entries and wasn't the thing making the page feel dense.

**Stage-gate timeline rebuilt as a visual, Hawk-eye-style timeline
(2026-09-30).** The "Stage-gate" tab used to be a flat list of rows (one
per stage, text-only: stage name, date range, day-count/SLA) — a user
asked for it to "look the same way it shows up in Hawk-eye, but better
with dates so it's easy to see." Replaced with `buildStageGateTimeline()`:
a single-project version of the cross-project Hawk-eye visual (same
language — blocks on a real date axis, colored by status, dashed for
not-yet-reached stages, a "Today" line, a 5-item color legend above it,
click-through to each stage's detail) with two things Hawk-eye itself
can't afford once it's showing every project at once:
- **Every future stage is positioned by its own real date**, not
  squeezed into a fixed-size chip strip off to the side — there's only
  one row to make room for here, so a not-yet-reached stage's planned/
  potential target literally sits where it falls on the calendar, same
  axis as the done/current stages before it.
- **Every block's real date range + day-count/SLA is written out
  directly underneath it** (two staggered vertical caption tiers so
  short, back-to-back stages don't overlap each other's text), instead
  of requiring a hover — that was the explicit "easy to see" ask, and the
  one thing Hawk-eye's hover-only tooltips don't give you.

Done/current day-counts and "since before tracking"/"→ now" wording still
come from the exact same `computeStageSegments()` the old flat list used
(real elapsed days) — `buildHawkeyeBlocks()`'s own current-stage `end` is
deliberately padded out to at least that stage's SLA for the block's
*visual* width (so it reads as "expected to land around here" even
mid-stage, same as Hawk-eye), which would've overstated real elapsed time
if used for the day-count text too, so the two are sourced separately.
Horizontally scrollable (own `.stagegantt-scroll` wrapper, not reusing
Hawk-eye's shared multi-project scroll track) since a project's full
done→current→future span can run longer than the panel is wide. The
`stage-gate-timeline-section` anchor id (used by jump-links/"Click a
Stage-gate timeline row" entry points) stayed in place on the wrapping
container, so nothing else needed to change.

Verified headlessly against all 15 real projects in `data.json` (fake-DOM
Node harness): every project renders one block + one caption per pipeline
stage with matching counts, zero negative/clipped block positions, the
5-item legend is always present, the jump-link anchor still exists, and
clicking a block correctly opens that stage's detail modal. Spot-checked
the two outlier projects from an earlier round (`MyBKY (Phase 1)`,
`myBKY 2A`) — their caption text matches the previously-verified overage
math exactly (`229d - 10d SLA = 219d over`; `110d - 10d SLA = 100d over`).

**Fix: caption text was overlapping into unreadable garbage on projects
with several short, back-to-back future stages (2026-09-30).** The first
cut of this used a fixed 2-tier vertical stagger (alternate captions
between two rows) to keep adjacent captions from writing over each other
— that's nowhere near enough once a project has 5+ future stages with
short SLAs (VAPT/Rollout at 5 days each, etc.): their blocks land only a
few px apart on the real date axis, but each caption's text (stage name +
full date range + day-count/SLA) needs ~70-200px of width, so captions 2
rows apart still collided constantly. Replaced the tier stagger with real
collision avoidance: the same forward block-placement pass that already
pushes each block's `left` right past the previous block (`cursorPx`) now
also measures each caption's actual text width (longest of its three
lines × a per-character px estimate for that line's font) and reserves
`max(block width, caption width)` of horizontal room per stage, so every
caption sits in a single row, always directly under its own block,
guaranteed never to overlap its neighbors. The tradeoff: two
calendar-adjacent stages with long captions now get visually spread a
little further apart than their literal dates would place them — judged
a much better outcome than genuinely unreadable overlapping text.
Re-verified against all 15 real projects with an explicit
bounding-box-overlap check (not just "did it render") — zero collisions
across the board, including the previously-worst case (projects with 7-8
future pipeline stages).

**Fix: the caption-collision fix above introduced a worse bug — every
block collapsed to a same-size tiny dot (2026-09-30).** Reserving extra
horizontal room per caption pushes a block's `left` to the right of where
its real date would otherwise place it. The block-width line was
computing width as `end - left` using that already-shifted `left`
instead of the block's own un-shifted start — so once a caption (e.g.
Requirements' `"since before tracking, Aug 31 → Sep 22" / "≥22d / SLA
10d"`) needed more width than its real ~22-day date span, the shift it
caused made every stage *after* it compute a negative `end - left` and
floor out at `MIN_BLOCK_PX` (10px). The result cascaded through the whole
row: the current stage rendered as a near-circle instead of a wide pill,
and every future stage — regardless of whether its real duration was 5
days or 30 — rendered as the same tiny dashed dot. All relative-duration
information (the entire point of a timeline) was gone.

Fixed by computing each block's width from its own real `start`/`end`
*before* any rightward shift, then shifting only `left` to make room for
captions — width and position are now independent, so a block's visual
size always reflects its real date span regardless of how far it got
pushed to avoid a caption collision. Added a regression check to the
verification harness (flags it if 3+ blocks in a row are pinned at the
10px floor, which is the collapse signature, as opposed to a project
genuinely having several back-to-back 1-2 day stages) in addition to the
existing caption-overlap check — both pass clean on all 15 real projects;
widths now visibly vary per project (e.g. `MyBKY (Phase 1)`'s long-overrun
stages render at 1374/762/1062px vs. a healthy project's 30px future
stages).

**"Stage dates" table added below the timeline + timeline rebuilt to fit
without horizontal scrolling (2026-11-03).** Two explicit asks from a
screenshot of a reference spreadsheet ("Stage Dates": Stage/Start/End/
Delay (Days) columns, a revised date in red under the original wherever
the plan slipped): "I want this view in the stage-gate view - all the
info below the timeline horizontal view" and "the horizontal view should
be visible in one view not scroll."

1. **New `buildStageDatesTable()`**, rendered directly below the
   timeline (and above "Who leads each stage"). Lists all 9 canonical
   `PIPELINE_STAGES` as rows; Start/End show that stage's `stagePlan`
   baseline (`initialStart`/`initialEnd`) with its current plan
   (`latestStart`/`latestEnd`) underneath in red whenever the two
   differ; "Delay (Days)" is the shift in the planned COMPLETION date
   specifically (`latestEnd - initialEnd`), shown as a red `+Xd` chip
   when the plan slipped or a green `-Xd` chip when it was pulled in. A
   stage with no `stagePlan` entry on record gets a dashed "—" row
   rather than being omitted. Deliberately a *plan-vs-plan* table (how
   has this stage's own committed date moved since baseline) — distinct
   from the Grid tab's per-stage delay chips (added 2026-11-04, see Tab
   2) which compare real/actual duration against plan, and distinct
   from the timeline above it (which shows real elapsed days).

2. **`buildStageGateTimeline()` rewritten from fixed-pixel to
   percentage layout.** The previous version (see the two fix entries
   above) deliberately widened its virtual canvas to reserve guaranteed
   non-overlapping horizontal room for each caption's text — which is
   exactly what forced the `.stagegantt-scroll` wrapper's horizontal
   scrollbar on any project whose captions didn't all fit a ~900px
   target width. Every block's `left`/`width` is now a percent of the
   chart's date span instead of a pixel value, so the chart fills
   whatever width its container actually has, on any screen, with no
   scroll container needed (`overflow-x: hidden`, `.stagegantt-inner`
   at `width: 100%`). The sequential "push right to avoid collision"
   pass still runs, but now only fires on a genuine calendar-date
   overlap between two stages (the same backfilled-stagePlan-dates
   quirk noted on `computeStageSegments` — several real projects have
   it), never for caption-width reasons; if that overlap-avoidance ever
   pushes the running total past 100%, every block's position/width is
   rescaled down by the same factor so the whole chart still ends at
   exactly 100% — verified this triggers for 7 of the 10 visible
   projects (their stages do genuinely overlap in calendar time) and
   all 10 render with `left% + width% <= 100%` on every block.
   Captions lost their pixel-exact non-overlap guarantee as a result —
   mitigated with `white-space: normal` (wrapping instead of a fixed
   width) and the existing 2-row vertical stagger between neighboring
   captions; the block's own `title` tooltip now always carries the
   full caption text regardless of how cramped the on-screen caption
   looks. The "Today" line and quarter gridlines moved from px to %
   the same way. Removed the old default-scroll-to-today
   `requestAnimationFrame` call — nothing to scroll to anymore.

Verified headlessly against all 10 visible real projects: every block's
rendered `left% + width%` stays at or under 100% (several needed the new
rescale step — `MyBKY (Phase 1)` was pushing to 172% pre-rescale,
`myBKY 2A` to 151%, `GMS 1.4` to 126% — all now exactly 100.00%), and the
new Stage Dates table renders the expected baseline/revised dates and
delay chips for `MyBKY (Phase 1)` (e.g. Development `+35d`, UAT `+12d`,
VAPT `+8d`).

**Removed the per-project calendar/Gantt from the Schedule tab
(2026-09-30).** The Schedule tab used to show a small calendar/Gantt
visualization (`buildSingleProjectGantt()` — month gridlines, a "Today"
line, Original/Go-Live/milestone markers, a dashed slip-line between
original and current Go-Live) above the Date change log. Removed
entirely, for every project — not just the one it was requested on, since
it was the same shared component everywhere. The Schedule tab is now just
the heading, a one-line description, and the Date change log (collapsible
when it has 1+ entries). Deleted the now-fully-unused
`buildSingleProjectGantt()` / `ganttLabelEdgeStyle()` functions and all
`.project-gantt*` CSS (no other call sites existed). Verified headlessly
against all 15 real projects: the Schedule tab panel no longer contains
any `.project-gantt` element, and the `detailScheduleSection` container
still renders its heading + subhead + Date change log (3 children) with
nothing broken.

**Tab order + default tab (2026-09-30).** Reordered to **Schedule,
Week-over-week, Stage-gate, Dependencies & Risks, Follow-ups, Feedback**
(was Stage-gate first). **Schedule is now the default tab that opens**
instead of Stage-gate — purely a `DETAIL_TABS` array reorder (`i === 0`
in that array drives both which button starts `.is-active` and which
panel does), no functional changes to any tab's content. Jump-links
(badges, Hawk-eye chips, Stage-gate timeline rows) are unaffected — they
still explicitly activate whichever tab their target section lives in via
`DETAIL_SECTION_TAB_MAP`, regardless of display order.

**Week-over-week changes split into its own tab (2026-09-30, follow-up to
the tabbing below).** The week-picker + its live snapshot preview used to
share the "Dependencies & Risks" tab, since picking a week only makes
sense right next to the content it updates. Split into **6 tabs** now
(added **Week-over-week**) because a user wanted to view/click them
independently rather than always scrolling past one to reach the other:
- **"Dependencies & Risks"** is now purely the **live, current** data —
  no time-travel, no week-picker — interactive (real jump-link ids,
  `+ Add a Dependency` / `+ Report a Risk` links, edit/escalate/resolve
  actions). This is where every badge/jump-link still lands.
- **"Week-over-week"** has its own changelog list + its own, separate
  snapshot preview that updates when you click a week. It defaults to
  showing the latest week (same data "Dependencies & Risks" already
  shows), but **always renders read-only** — plain paired lists, no ids,
  no add-links — even when the latest week is selected, since this tab is
  explicitly a historical viewer, not a second place to make live edits.

`renderSnapshotSections()` now takes an `opts.readOnly` flag so it can be
called twice (once per tab) without colliding: the two calls would
otherwise both try to render `id="detail-deps-section"` /
`id="detail-risks-section"` / `id="detail-escalations-section"` into the
DOM at the same time, and duplicate ids break jump-links (`getElementById`
only ever finds one of them). Only the live "Dependencies & Risks" call
gets those ids now; the Week-over-week tab's copy omits them entirely.

Verified headlessly against all 15 real projects in `data.json` (fake-DOM
Node harness, with an id-registry check this time specifically to catch
duplicate ids): every project renders exactly 6 tabs/panels, zero
duplicate ids anywhere in the rendered tree (both before and after
clicking an older week in the new tab), and a jump-link to
`detail-risks-section` still correctly lands on the "Dependencies & Risks"
tab (not "Week-over-week," which no longer has that id at all).

**Project detail view is now tabbed (2026-09-30).** The full detail view
(opened by clicking a card, badge, Hawk-eye row/chip, or a Stage-gate
timeline row) used to be one long flat stack of `<h3>` sections —
Stage-gate timeline, Delay recovery, Time saved, Open follow-ups,
Fast-follow items, Progress over time, Schedule timeline, Dependencies,
Weekly Status, Risks/blockers, Escalations, Week-over-week changes,
Feedback history — meaning you had to scroll past everything you didn't
care about to reach the one thing you actually clicked in for. The
project name, status pill, PM, progress bar, and top-line facts (current
stage, next milestone, go-live, delay) still always show at the top, but
everything below that is now click-to-switch tabs (originally five; see
the "Week-over-week changes split into its own tab" note above — now six):
- **Stage-gate** (default tab) — the Stage-gate timeline, plus Delay
  recovery / Time saved / Fast-follow items when applicable.
- **Dependencies & Risks** — Escalations, Dependencies, Weekly Status
  (sprint completed/in-progress/next), and Risks/blockers for the live,
  current snapshot. (Originally also held the "Week-over-week changes"
  week-picker; that moved to its own tab — see above.)
- **Follow-ups** — Open follow-ups. Always present (with a "No open
  follow-ups" message) rather than only existing when non-empty, so the
  tab strip stays the same shape for every project and a "0 follow-ups"
  jump-link always has somewhere to land.
- **Schedule** — Progress-over-time trend chart and the (now-collapsible,
  see above) Date change log. (Originally also had a per-project
  calendar/Gantt here; removed — see "Removed the per-project
  calendar/Gantt" note above.)
- **Feedback** — Full feedback history.

Every existing anchor id (`stage-gate-timeline-section`,
`detail-deps-section`, `detail-risks-section`, `detail-escalations-section`,
`detail-followups-section`) still exists inside its respective panel
unchanged, so card-badge jump-links and any other direct link keep
working exactly as before — `openProjectDetail()` now just switches to the
right tab first (`DETAIL_SECTION_TAB_MAP` → `activateDetailTab()`) before
scrolling to the anchor, since `scrollIntoView()` on an element inside a
still-hidden (`display: none`) tab panel is a no-op. Tab switching is a
pure class toggle (`.detail-tab-btn.is-active` / `.detail-tab-panel
.is-active`) with no re-fetch or re-render, so it's instant either way.

Verified headlessly against every real project in `data.json` (a Node
harness with a minimal fake DOM, since no browser automation is available
in this environment): for all 15 projects, exactly 5 tab buttons / 5
panels render, exactly one of each is marked active at a time, the active
button and active panel always agree on which tab, and every jump-link
section id correctly activates its mapped tab with the target actually
receiving a `scrollIntoView()` call.

**Two new tabs + three new sections, grounded in a governance playbook
deck (2026-10-15).** A user shared an "IT Application Development Project
Management" slide deck describing a stage-gate process standard — in
particular, slide 15's "five logs every project maintains" (Change log,
Delay log, Decision log, Risk log, Issue log) and slide 13's Go-Live
approval package. Before building anything, I checked `data.json`'s
actual schema and found Risk log (`risks`) and a partial Delay log
(auto-detected shift log + freeform `delayNote`/`delayMitigation`/
`delayTradeoffs` text) already existed, but **Change log and Decision log
did not exist as structured data anywhere** — CRs were previously only
ever mentioned informally inside `delayTradeoffs` free text (e.g. "3 CRs
already approved — CR1 added 10 working days..."). Five new empty array
fields were added to all 15 projects so nothing broke: `changeRequests`,
`decisions`, `goLiveChecklist`, `delayItemLog`, `features`.

**Near-miss worth flagging:** the obvious name for the new narrative
delay log was `delayLog` — but that name is already taken by a
pre-existing, differently-shaped field (per-stage incident log:
`{id, date, stage, reason, team, member, days}`, append-only via
`delayLogSeq`, feeding the stage detail modal's Delay Analysis/Delay Log
tabs). Caught this before shipping by reading the Data model section
below and grepping `app.js` for existing `.delayLog` usages — reusing the
name would have silently corrupted that feature the first time either
field got real data (two incompatible shapes writing through the same
key). Named the new field `delayItemLog` instead; `MyBKY (Phase 1)`'s
pre-existing (empty) `delayLog` field was restored after an intermediate
rename-based script transiently removed it.

- **Change & Decisions** (new tab, after Stage-gate) — two structured
  logs: a **Change Request Log** (`buildChangeRequestLog()`) and a
  **Decision Log** (`buildDecisionLog()`). Both render a clean empty
  state ("No change requests logged yet" / "No decisions logged yet")
  since every project's new fields start empty — populating them with
  real entries is left to whoever maintains `data.json`. A "Five logs
  every project maintains" banner (see below, now clickable) sits above
  both. Both rebuilt (2026-10-15, per
  explicit request after seeing the deck's own "Decision Metrix" and
  "Change Request" table screenshots — slide 19, the same "these and the
  last two are templates on how things should be added" request that
  confirmed the wide-table pattern for every log in this file) as real
  `<table>`s with every column shown distinctly instead of merged into
  shared cells:
  - **Change Request Log**: Change Request, Description, Submitted
    Date, By Whom, Action Item, "Approved for current phase / Moved to
    next phase", Impact — 7 columns.
  - **Decision Log**: Decision, Description, Date Taken, By Whom — 4
    columns (Description used to be merged under the Decision title).
- **Features — removed, then restored, same day (2026-10-15).** A
  "Features" tab (every feature/capability as its own row, with the same
  7 KPI cards the deck's MyBKY example used) was built, shared for
  review, and explicitly pulled ("dont know if we need features") before
  it had even been approved. Following this file's existing
  `milestones`-field precedent for deprecating without deleting,
  `buildFeatureTracker()`/`buildFeatureKpis()` and `data.json`'s
  `features: []` field were left in place, unused — only the tab button,
  its panel, and its `DETAIL_SECTION_TAB_MAP` entry were removed. A few
  turns later, explicitly restored ("Also bring the features back -
  lets keep those") — same functions, same data field, untouched the
  whole time; only the tab wiring needed reinstating. Net effect: the
  Features tab exists in the final build after all, same as before this
  whole back-and-forth. Then audited against the deck's live MyBKY
  example (slide 20) — "anything missing?" — and brought to parity:
  table rebuilt onto the shared `.wide-log-*` scaffolding with the
  deck's own 7 columns (SP, Type, Feature/Capability, Status, Notes,
  Planned/Actual, Delay Reason) instead of merging Notes/Delay Reason
  under the feature name; KPI cards gained a computed subtitle
  (`featureKpiSubtitle()` — the shared `notes`/`delayReason` text if
  every item in that bucket agrees on one, else the distinct sprint
  numbers involved, since there's no dedicated field for this); and the
  deck's own 2-bullet "Reference Note" disclaimer (what Planned/Actual
  dates measure, what's still outstanding before Go-Live) was added
  below the table, static/generic rather than per-project data.
- **Go-Live readiness checklist** (new section inside the existing
  **Stage-gate** tab, below the timeline) — the fixed 7-item "Go-Live -
  Approval Package" from slide 13 (SIT, Regression Testing, UAT, Cyber
  Security Testing, Performance Load Testing, Change Management, RGC
  Approval), via `buildGoLiveChecklist()` / the `GOLIVE_CHECKLIST_ITEMS`
  constant. `p.goLiveChecklist` only needs to list items that have moved
  off "Not started" — anything missing defaults to "Not started," so this
  cost zero data entry for any existing project while still being
  immediately usable once someone starts filling it in.
- **"Who leads each stage" reference** (new static panel inside the
  **Stage-gate** tab, next to the color legend) — `buildRaciReference()` /
  the `RACI_STAGES` constant, from slides 6/11/12's track-ownership
  model (BA leads Requirements, PM leads Planning & Production
  Readiness, Architecture leads Design, Development leads Development,
  QA leads Testing, Cyber Security leads Security Validation, DevOps
  leads Deployment). Deliberately kept the playbook's own stage names
  (not force-mapped onto this dashboard's 9 `PIPELINE_STAGES`) since the
  two models are close but not identical — relabeling them would imply a
  false precision the deck never claimed.
- **Delay (new consolidated tab, 2026-10-15)** — a user explicitly asked
  to pull delay content out of the Schedule tab into "its own tab with
  Logs — things that show up when I click on the grid," so instead of
  needing to click a Grid cell to see one stage's delay breakdown, this
  tab aggregates everything delay-related, project-wide, in one place:
  - A **"Five logs every project maintains"** banner at the top (see
    below, now clickable) — **removed 2026-10-16**, see the dedicated
    note further down for why.
  - **Schedule timeline** (moved here from the Schedule tab, same
    `detailScheduleSection` id/content, unchanged) — the auto-detected
    Go-Live/milestone date-move log.
  - **Reported delay log** (moved here from the Schedule tab,
    `buildDelayLogTable()`, reading `delayItemLog` — see the near-miss
    note above for why it's not called `delayLog`): the narrative
    companion to the auto-detected log above — root cause, who's
    responsible, what action was taken, and open/closed status. Rebuilt
    (2026-10-15) as a real, horizontally-scrollable `<table>` with all 11
    columns from the deck's own sample Delay Log table, shown
    side-by-side rather than merged into fewer card-style cells: Delayed
    Item, Description, Reported Date, Impacted Phase, Impact
    (Time/Cost/Scope), Root Cause, Responsible, Action Item, Action
    Taken, Status, Closure Remarks. The first version of this table
    condensed several of these into shared cells and never displayed
    Reported Date at all — caught after the user shared the deck's actual
    table screenshot.
  - **Delay attribution (all stages)** — `buildStageAnalysisPanel()`,
    the exact same team/member/reason breakdown the stage detail modal
    shows for one stage at a time (reached by clicking a Grid cell),
    now called with the project's full, unfiltered `delayLog` so it
    covers every stage at once.
  - **Delay log entries (all stages)** — the stage detail modal's
    searchable/sortable "Manually reported delay log" table, extracted
    into its own `buildManualDelayLogSearchTable()` function (so it can
    be reused here without double-rendering the auto-shift section
    above it) and called with the same unfiltered `delayLog`. A new
    "Stage" column was added to this table so project-wide rows (which
    now span different stages) are still distinguishable — a harmless,
    always-the-same-value column when this same function renders inside
    the single-stage modal.
  - `DETAIL_SECTION_TAB_MAP["detailScheduleSection"]` now correctly
    points to `"delay"`. (This id wasn't actually a key in that map
    before this change, despite the Grid tab's "click a project name"
    handler jumping to it — meaning that click likely silently fell
    back to the map's `"stagegate"` default instead of landing on
    Schedule. Fixed as a side effect of this move.)
- **"Five logs every project maintains" banner** (`buildFiveLogsBanner()`
  / `FIVE_LOGS` constant, **removed 2026-10-16** — see the dedicated note
  further down) — originally a faithful SVG/CSS reproduction of slide
  15's 5-icon graphic (Change/Delay/Decision/Risk/Issue log), not an
  embedded raster image (consistent with the rest of this dashboard).
  Shown on both the Change & Decisions tab and the new Delay tab.
  **Made clickable, 2026-10-15** ("I like this - why not just make
  these clicable where things show and just nothing if its empty"):
  each `FIVE_LOGS` entry carried a `sectionId` (where that log's
  content actually lives) and a `count(p)` function (how many entries
  the current project has for it) — an icon was only clickable when
  `count(p) > 0` for the project currently open, otherwise genuinely
  inert (dimmed, no listener, not just visually disabled). Superseded
  entirely once the icon-tile strip above these tabs started covering
  the same 5 destinations (see "'Five logs' banner removed" below).

Final tab order: Schedule → Delay → Week-over-week → Stage-gate → Change
& Decisions → Features → Dependencies & Risks → Follow-ups → Feedback (9
tabs total, up from 6 pre-deck — Features was added, removed, and
restored, all the same day, netting out to +2 tabs overall: Delay +
Features; the 9th, Follow-ups, predates this whole deck-driven round).

**Shrunk to icon-only buttons, then to a labeled list, both 2026-10-16.**
First shrunk to icon-only square buttons ("this is a lot of tabs - can
we shrink them - and just put icons for them that people can click and
go to"): each `DETAIL_TABS` entry gained an `icon` (a single
emoji/glyph — 📅 ⏳ 📈 🧭 ⇄ ✨ ⚠ 🔁 💬, in tab order), with the full
label surviving only as a `title` tooltip on hover. Minutes later,
changed again ("I want to see how we can view all the things in the
list and then details can be found when they click on things - so all
the icons show in the list") — the tooltip-only label didn't satisfy
"see all the things in the list" at a glance, so the strip became a
vertical list instead: each row now shows the icon AND the full label
side by side, one row per tab, click anywhere on the row to jump to
that section. Same `.detail-tab-btn`/`.detail-tab-panel` classes and
`activateDetailTab()` switching logic throughout both changes — only
the markup (icon span + label span) and CSS (horizontal icon-only strip
→ vertical bordered list) changed. Where a couple of the icons double up
with icons already used elsewhere (Delay ⏳ matches the Five Logs
banner's Delay log icon; Change & Decisions ⇄ and Dependencies & Risks
⚠ likewise match the banner's Change log and Risk log icons) that's
intentional — those tabs house exactly that content.

**Rebuilt into a single-open accordion, same day (2026-10-16) — the tab
list and the "Weekly status report" widget merged into one.** The
labeled-list version above lasted only a few minutes before a user,
looking at both the tab list and the Weekly Status Report widget above
it side by side, said: *"these are duplicates - all the top should just
link to the icons... merge the top with the icons and just have icons
with 1 row info and when I click on them things expand below to show
all the details."* Confirmed via follow-up questions: single-open
accordion (opening one row collapses any other open row), all rows
start collapsed, and jump-links auto-expand + scroll to the right row.

- Each row was a clickable header (icon + label + a one-line **teaser**
  + a chevron that rotates 90° when open) plus its `.detail-tab-panel`
  body nested directly underneath, collapsed by default. The 9 panels
  (`stagegatePanel`, `depsRisksPanel`, etc.) and their internal content
  were completely unchanged from the tab-list version — only how
  they're shown/hidden and where they live in the DOM changed.

**Rebuilt again, same day, into a HORIZONTAL icon-tile strip.** Minutes
later a user, pointing at the vertical accordion's icon+label rows next
to a screenshot of the Five Logs banner, said: *"make these horizontal
and I want icons like these (second image) horizontally."* The 9
`.detail-tab-tile` buttons now sit side by side in a wrapping flex row
— each one a circular icon badge above its label above its one-line
teaser, deliberately styled to match `.five-logs-item`/`.five-logs-icon`
(same 34px circle, soft-accent default fill, solid-accent fill +
card background/shadow when selected) so the two icon strips in this
view read as one visual language. Structurally this meant splitting
tiles and panels into two separate flat sibling lists instead of one
nested accordion row per tab — a tile and a panel no longer live next
to each other in the DOM, since there's no room for a panel to expand
directly under a tile once tiles sit side by side:
- `.detail-tabs-h` (`role="list"`) holds the 9 `.detail-tab-tile`
  buttons, each with a `.detail-tab-tile-icon` circle, a
  `.detail-tab-tile-label`, and a `.detail-tab-tile-teaser` (reusing the
  exact same `tabTeaser()` output as before — Schedule's mini progress
  bar included, just shrunk further to fit under a 96px-wide tile).
- `.detail-tab-panels` holds the 9 `.detail-tab-panel` divs as flat
  siblings, below the whole tile strip. The panels and their internal
  content are completely unchanged from both prior versions.
- `activateDetailTab(root, tabId)` (same signature) now toggles
  `.detail-tab-tile`s and `.detail-tab-panel`s as two separate
  `querySelectorAll` passes matched by `data-tab`, instead of walking
  nested accordion rows — same single-open / all-collapsed-by-default
  behavior, same jump-link auto-expand (`openProjectDetail` still
  scrolls straight to the target anchor inside whichever panel just
  got activated).
- **`tabTeaser(tabId, p)`** (new) computes each row's one-line summary —
  deliberately a count or status, never a content preview, so a row
  never grows past one line no matter how much data a project has
  ("share high level delay counts or details... when the user clicks on
  it - it shows all the delay logs things that are present"):
  - **Schedule** — the Progress bar + percentage itself (*"schedule
    should show progress"*), via `.detail-tab-btn-progress` (a shrunk
    version of the same `.progress-track`/`.progress-fill` markup used
    everywhere else). Expanding Schedule now also shows the full
    Current Stage/Next Milestone/Go-Live/Status fact list
    (`buildProgressFactsList(p)`, moved in from the deleted Weekly
    Status Report widget's old Progress row) above the existing
    Milestones list and Progress-over-time trend graph.
  - **Delay** — status ("On schedule" / "+N days") plus a count of
    logged delay-log entries (`delayItemLog.length + delayLog.length`,
    the same count `FIVE_LOGS` already used for the Five Logs banner's
    Delay icon).
  - **Week-over-week** — count of weekly snapshots logged (or "No
    history logged yet").
  - **Stage-gate** — current stage name + its target date (reuses
    `currentStageTargetDate()`).
  - **Change & Decisions** — "N change requests · M decisions".
  - **Features** — "X of Y features done" (or "No features tracked
    yet").
  - **Dependencies & Risks** — "N risks · M dependencies · K issues"
    (merging what used to be three separate Weekly Status Report rows
    — Risks, Issues, Dependencies — into one row's teaser, since they
    all expand into the same panel anyway).
  - **Follow-ups** — count of open follow-ups (`openNotesFor(p.id)`).
  - **Feedback** — count of feedback entries logged for the project.
- `activateDetailTab(root, tabId)` (same name, rewritten body): opens
  the row matching `tabId`, closes every other row, and toggles each
  row's panel `.is-active` state to match — pass a falsy `tabId` to
  collapse everything. The click handler on each header computes
  whether the row *will* open (i.e. it's currently closed) before
  calling this, so clicking an already-open row's header toggles it
  closed instead of doing nothing.
- `openProjectDetail(id, focusSectionId)` (jump-links from card badges,
  etc.) is unchanged — it already called `activateDetailTab(root,
  DETAIL_SECTION_TAB_MAP[focusSectionId])` before scrolling, which maps
  perfectly onto "auto-expand the right row, close everything else."
- `buildWeeklyStatusReport()` and its helpers were deleted outright (see
  the superseded note above) rather than kept as dead code.

Verified two ways, re-run after the horizontal-tile rebuild too: (1)
headlessly against all 15 real projects — exactly 9 tiles in the
documented order, all starting collapsed (`aria-expanded="false"`, no
matching panel `.is-active`), every tile's teaser non-empty, the
Schedule tile's teaser specifically rendering the mini progress bar
(not plain text), `activateDetailTab()` opening exactly one tile +
its matching panel and closing/deactivating the rest (and collapsing
everything when passed a falsy tabId), every jump-linkable anchor id
present and inside the right panel, the Current Stage/.../Status fact
list appearing exactly once in the entire detail root (inside the
Schedule panel, not duplicated), no leftover `.weekly-report` nodes
anywhere, no duplicate DOM ids, and the stage detail modal's Delay
Analysis/Delay Log (reached via Grid cell click) still rendering
unchanged; (2) against synthetic populated data (a project temporarily
given real-shaped CR/decision/delay-log/RAID/feature entries, not
committed to `data.json`) — confirmed every tile's teaser reflects the
synthetic counts correctly (e.g. "3 risks · 1 dependency · 1 issue",
"1 of 3 features done"), CR
approval-status badges and Go-Live checklist completion counting still
render correctly inside their now-nested panels, and
`openProjectDetail(id, "raid-log-section")` auto-expands the
Dependencies & Risks row (and only that row) before scrolling.

**Current-stage overview card, embedded in the Stage-gate panel
(2026-10-16).** A user shared a screenshot of the per-stage detail
modal's Overview tab (opened by clicking a stage cell in the Grid tab —
Start Date / Completion Date boxes with initial/latest/actual dates and
a variance pill, a Stage Progress bar, and 3 KPI cards for stage
duration / log entries / project delay) and asked: *"I want this image
view in the details too - wherever it make sense."* Confirmed via
follow-up questions: embed it for the **current stage only**, inside
the **Stage-gate** panel, above the existing stage-gate timeline — and
keep the Schedule panel's existing Current Stage/Next Milestone/
Go-Live/Status facts list exactly as-is rather than replacing it with
this (the two serve different purposes: Schedule's facts list is a
compact one-paragraph summary across the whole project; this card is a
richer, stage-scoped breakdown with real planned-vs-actual date
tracking).
- New `buildCurrentStageOverviewCard(p)` computes the same inputs
  `buildStageDetail(p, stage)` already computes for the modal (stage
  segment from `computeStageSegments()`, elapsed days, `stagePlan`
  entry, `stageDelayLog()` entries) for `p.stage` specifically, then
  calls the exact same `buildStageOverviewPanel()` the modal's Overview
  tab uses — so the date boxes, progress bar, and KPI cards are
  pixel-for-pixel the same rendering code, not a reimplementation.
  Wrapped in a `.current-stage-card` with a kicker ("CURRENT STAGE · N
  OF 9") + the stage name as a title, and a "View full stage history →"
  line underneath that leads to the real per-stage modal
  (`openStageDetail`) for anyone who wants the modal's other 3 tabs
  (Date History, Delay Analysis, Delay Log) — this card is an
  at-a-glance summary, not a replacement for that drill-down.
- Returns `null` (renders nothing, no "Current stage" heading either)
  for a project with no valid current stage on record — i.e. `p.stage`
  unset or not one of the 9 `PIPELINE_STAGES` (the "Unstaged" case).
  Every one of the 15 real projects has a valid stage today, so this
  path is only exercised by a synthetic test.

**Whole card made clickable, same day.** Originally only the small
"View full stage history →" link opened the per-stage modal — a user
clicked one of the date boxes/KPI cards expecting that to work too:
*"when i click on the boxes the top pop up shows up anyways. make it
such a way that people know they can click on it."* Confirmed via
follow-up questions: the **entire card** became one click target
(not just the 3 KPI boxes), with a **hover cursor + border/shadow
highlight** as the "you can click this" signal. The card itself now
carries `role="button"`, `tabindex="0"`, and both `click`/`keydown`
(Enter/Space) listeners calling `openStageDetail(p.id, stage)`; the
"View full stage history →" text became a plain non-interactive
`<span>` (no listener of its own — the surrounding card handles the
click, so there's exactly one way this action gets triggered, not two
competing handlers that could double-render the modal).

Verified: all 15 real projects render exactly one `.current-stage-card`
inside the Stage-gate panel, titled with that project's actual
`p.stage` value, containing the reused `.stagedetail-datebox-row`/
`.stagedetail-stat-row` structure, correct `role="button"`/
`tabindex="0"`/click-listener attributes on the card itself (and
confirmed the "View full stage history" text has **no** listener of
its own), and — invoking that click listener directly — the real
per-stage modal (`#stageDetailContent`) actually gets populated with
that project's current stage; a synthetic unstaged project
(`stage: "Unstaged"`) renders zero cards and
`buildCurrentStageOverviewCard()` returns `null` directly, confirmed
both via a direct function call and via the full `buildProjectDetail()`
render.

**Current-stage overview card removed; Stage-gate timeline boxes no
longer clickable (2026-10-16, later the same day).** Looking at a
screenshot of the above card together with the Stage-gate timeline
below it, a user said: *"I don't need the top thing and the pop up
that happens when I click the boxes in the timeline view."*
- `buildCurrentStageOverviewCard(p)` and its call site in
  `buildProjectDetail()` were deleted outright (not deprecated-in-place
  — nothing else called it, unlike `milestones`/`features`), along with
  all `.current-stage-card*` CSS. `buildStageOverviewPanel()` itself
  stays — the per-stage modal (`buildStageDetail`/`openStageDetail`) is
  its only remaining caller.
- `buildStageGateTimeline()`'s blocks (`.stagegantt-block`) dropped
  `data-project-id`/`data-stage`/`role="button"`/`tabindex="0"` and
  their click/keydown listeners — they're purely visual now, same
  colors/captions/legend/today-line/scroll behavior as before, just no
  longer open `openStageDetail()` on click. `.stagegantt-block`'s
  `cursor: pointer` and `:hover` box-shadow were removed from the CSS
  to match. Scoped narrowly to this one timeline — the Grid tab and
  Hawk-eye tab's own stage-cell/chip click-throughs to the same
  `openStageDetail()` modal (a different feature the user didn't
  mention) are untouched; the modal itself still works from those.
- Verified: all 15 real projects render zero `.current-stage-card`
  nodes in the Stage-gate panel; every `.stagegantt-block` has no
  `role`/`tabindex` attribute and no click listener; the Grid-tab/
  Hawk-eye-tab stage-detail-modal regression check still passes
  unchanged, confirming the shared `openStageDetail()` function and
  modal weren't broken for the entry points that still use them.

**Stage-gate timeline boxes made clickable again, same day.** Looking
at a screenshot of the now-non-clickable timeline, a user said: *"I
want to click on this - and make it such a way people know they can
click on it."* `.stagegantt-block` got `data-project-id`/`data-stage`
back plus `role="button"`, `tabindex="0"`, a `title`/`aria-label`
spelling out what clicking does, and click/keydown (Enter/Space)
listeners calling `openStageDetail()` again — same function the Grid
and Hawk-eye tabs already used, so this didn't duplicate any modal
logic. CSS affordance: `cursor: pointer` plus a `:hover`/
`:focus-visible` accent-colored box-shadow ring, same visual language
as the current-stage card's click affordance had (before that card was
removed) and the detail accordion tiles already use. Verified: every
`.stagegantt-block` across all 15 real projects has `role="button"`,
`tabindex="0"`, and a click listener; invoking that listener directly
on the current stage's block populates the real per-stage modal with
that project's current stage, same regression pattern used for the
(now-removed) current-stage card's own click check.

**Timeline caption cleanup, same day — "the timeline needs to be
cleaner too."** Each block's caption used to be 3 stacked lines (stage
name, then date range, then day-count, in 3 different weights/colors).
The date range and day-count are now merged into one line ("Sep 17 →
now  ·  29d"), so every caption is 2 lines instead of 3 — layout-
collision math (`capWidth`) now measures the width of that merged
string directly rather than taking the max of the two separate strings,
so blocks still never collide. The merged line also dropped to a single
quieter weight/color (`font-weight: 500`, `--ink-faint`) instead of the
old mixed bold-dark-days/plain-faint-date look, except the "plan
passed, not yet reported started" overdue case, which stays bold red
for emphasis. `.stagegantt-track`'s reserved height shrank from 76px to
68px to match. `.stagegantt-caption-date` (now-unused CSS class) was
removed.

**Persistent "clickable" shadow, same day — "can you make those boxes
easy to know you can click on them."** The hover-only cursor/ring added
earlier that same day isn't visible without hovering — nothing told
you *before* you tried. `.stagegantt-block` now carries a RESTING
box-shadow (`0 2px 5px rgba(30, 41, 59, 0.16)`) at all times, same idea
as `.btn-primary`'s always-on colored shadow elsewhere in the
dashboard, so every box reads as a raised, clickable button even
before you touch it; hover/focus still adds a stronger accent ring plus
a small upward lift (`translateY(-1px)`), matching the lift effect
`.btn-ghost`/`.btn-primary` already use on hover.

**"Today" line bug fix, same day — "the timeline does not look correct
the today is after the 27th of Oct?"** A screenshot showed the "Today"
line sitting visually to the LEFT of the current ("Tech. Design")
block, even though its own caption read "Sep 17 → now · 29d" — i.e.
today (Oct 16) is unambiguously inside that block's real date range,
not before it. Root cause: `buildStageGateTimeline()`'s "Today" line
was positioned by a RAW, independently-computed `xPx(todayIso)` pixel
position, while every BLOCK's rendered position goes through the
collision-avoiding `cursorPx` shift described above (each block gets
pushed right far enough to leave room for its own caption's real pixel
width). On a project with a long overall span, `PX_PER_DAY` compresses
heavily, so a caption's fixed pixel width can represent many "virtual
days" of shift — the current block had been pushed well to the right
of its own true calendar position by the previous (Requirements)
block's long caption, while the Today line kept using the unshifted
raw date position, landing to its left. Fixed by anchoring the Today
line to the CURRENT block's own rendered right edge
(`currentPlaced.left + currentPlaced.width`) instead of a raw date
calculation — correct by construction, since `buildHawkeyeBlocks()`
already defines the current stage's `end` as `today`, whatever shift
has or hasn't been applied to get there. Verified with a dedicated
check across all 15 real projects: the Today line's pixel position now
exactly matches the current block's right edge (within rounding) for
every one, and is never left of that block's own start.

**"Five logs" banner removed; icon-tile strip now a single row
(2026-10-16).** With the horizontal icon-tile strip now covering all 9
destinations up top, a user looked at the Change & Decisions tile
expanded (teaser: "0 change requests · 0 decisions") with the old
"Five logs" banner showing underneath it and pointed out: *"changes and
decisions and risk too and then the icon below takes them to risks
again - don't need duplicates. And I want all icons in one row."*
- **Banner removed outright.** Every single one of its 5 icons had
  become a duplicate of a tile already in the main strip — Change log
  and Decision log duplicated the very "Change & Decisions" tile the
  banner lived inside (clicking either just scrolled within the same
  already-open panel), Risk log and Issue log duplicated "Dependencies
  & Risks," Delay log duplicated "Delay." `buildFiveLogsBanner()` and
  the `FIVE_LOGS` constant were deleted outright (not kept as dead
  code), along with both call sites (`changeDecisionsPanel`/
  `delayPanel`) and all `.five-logs-*` CSS.
- **Icon-tile strip forced into one row.** `.detail-tabs-h` switched
  from `flex-wrap: wrap` (which let 9 tiles spill onto a second row of
  3 at typical widths) to `flex-wrap: nowrap` with each
  `.detail-tab-tile` set to `flex: 1 1 0; min-width: 82px` — tiles
  shrink evenly to fit the available width instead of wrapping.
  `overflow-x: auto` on the strip is a safety net for very narrow
  viewports where even the `min-width` floor can't fit all 9 (scrolls
  horizontally instead of wrapping).

Verified: all 15 real projects' Change & Decisions and Delay panels
confirmed to no longer contain any `.five-logs-banner` node (both via
the real-project loop and a repeat check against the synthetic
populated-data project), and the tile strip container still carries
`.detail-tabs-h` (now `flex-wrap: nowrap` per the stylesheet) with all
9 tiles present and correctly ordered.

**"Weekly status report" summary widget — superseded, 2026-10-16.** For
about an hour this session there was a standalone 6-row widget
(`buildWeeklyStatusReport()`, Progress/Risks/Issues/Decisions/
Dependencies/Upcoming milestones) sitting above the tab list, built per
slide 15 of the governance deck. It went through two rounds of fixes
(Issues no longer blending with Risks; Progress gaining the full
Current Stage/Next Milestone/Go-Live/Status fact list) before a user
pointed out it now duplicated the tab list right below it and asked for
the two to merge into one — see "Single-open accordion" below for what
replaced it. `buildWeeklyStatusReport()`/`weeklyReportRow()`/
`weeklyReportTeaser()` were deleted outright (not deprecated-in-place
like the `milestones`/`features` fields elsewhere in this file) since
nothing else referenced them.

**Grid card "Current Stage" clamped to 2 lines (2026-10-16).** A
project's optional free-text `phase` field is meant to be a short
secondary detail (e.g. `Pledge – 1.0`'s `"Hypercare (90% complete)"`),
but nothing stopped it from being much longer — `Pledge - 1.x`'s `phase`
is an audit-trail-style rationale paragraph (why its stage was advanced,
dated, with a caveat about unconfirmed reports), and on the Grid card
that blew the card's height way out, making it feel cluttered ("there is
a lot of info in current state - this card needs to be clean and
clear"). Fixed with CSS only — `.phase-fact-detail` is now clamped to 2
lines with an ellipsis on the Grid card specifically
(`.card-facts:not(.detail-facts)`, so the full, un-clamped detail view
is unaffected), and the full text is still available via a native
`title` tooltip on hover so nothing is actually lost, just hidden until
you ask for it.

**"Delay" fact relabeled to "Status" (2026-10-16).** A user pointed at
this row showing "On schedule" under the label "Delay" and flagged
`delay = Status` — the value here has always been a status-like signal
("On schedule" or "+N days"), so a label of "Delay" read oddly when
there wasn't one. Relabeled the `dt` from "Delay" to "Status" in both
places it appears (the Grid card's fact list and
`buildProgressFactsList()`); the underlying `p.delayDays`/`isLate` logic,
CSS classes (`delay-flag`/`is-late`/`is-ontime`), and the separate
"Impact of delay" row (only shown when late) are all unchanged — this
was a label-only fix (note: this fact row now lives inside the Schedule
accordion row, not a separate "Weekly status report" widget — see
"Single-open accordion" below).

**`milestones` field revived (2026-10-15).** This field existed in the
schema/README since 2026-09-30 (documented as "CURRENTLY UNUSED... left
in as-is in case a future feature wants it back") but, on inspection, had
actually never been added to any of the 15 projects in `data.json` — the
README's claim that it was "left in the sample data" was stale. Added
`milestones: []` to all 15 projects to back the Schedule tab's
Milestones section (and, briefly, the now-superseded Weekly Status
Report widget's "Upcoming milestones" row).

**RAID Log, added to the Dependencies & Risks tab (2026-10-15).** A user
shared slide 18's sample table (same "Weekly Status Updates" slide series
the Delay Log table came from) — Risks, Assumptions, Issues, Dependencies
consolidated into one log: Item, Description, Reported Date, Action
Item, Targeted Completion Date, Responsible, Status, Closure Remarks.
This dashboard already had separate `risks`/`dependencies`/`escalations`
fields feeding their own sections, none shaped like this table and none
able to track **Assumptions** at all — so this is a genuinely new,
separate `raidLog` field (`buildRaidLogTable()`), appended below the
existing Dependencies/Risks/Escalations sections rather than replacing
them: those stay as the structured per-category views, RAID Log is the
single-table rollup across all four categories. Reuses the shared
wide-table scaffolding (`.wide-log-table-scroll` / `.wide-log-full-table`
— renamed generic the same day once the Change Request and Decision
logs were rebuilt onto it too), plus its own per-row **Type** pill
(Risk/Assumption/Issue/Dependency) —
the deck's own sample table has no such column, added anyway per
explicit request, since without it "RAID" is just a label with no way
to tell which letter a given row actually is. Verified against synthetic
data (an Assumption and a Resolved Issue entry, not committed to
`data.json`) — confirmed all 9 columns and type-pill styling render
correctly.

## Tab 2 — Grid (live)

A portfolio-wide matrix: every project as a row, every pipeline stage as a
column (Proposal → Requirements → Tech. Design → Estimate & Planning →
Development → UAT → VAPT → Rollout → Hypercare — 9 canonical stages). One
glance shows exactly where every project sits relative to every other
project, not just relative to its own lane.

**KPI strip** at the top (respects the global Project/PM/Team filters, same
as everything else):
- **Active Projects** — count in view, plus how many PMs that spans.
- **Stages Over SLA** — how many projects' *current* stage is past its SLA
  right now (the "needs escalation" number).
- **Cumulative SLA Overage** — total days over SLA, summed across *every*
  stage segment of *every* project in view (not just current stages) — the
  full stage-gate picture, including stages a project has already moved
  past.
- **In Hypercare** — how many are live, post go-live.

**"Cumulative Delay by Project" donut chart (2026-09-30)** sits right below
the KPI strip — the same total as the **Cumulative SLA Overage** KPI above
it, broken down by *which* projects are contributing to it instead of one
summed number. Only projects with overage > 0 get a slice (biggest
contributor first, clockwise from 12 o'clock); if nothing's over SLA across
the filtered set, it shows a "🎉 nothing over SLA" empty state instead of an
empty ring. Click a project in the legend to jump straight to its
Stage-gate timeline. Built on a new reusable `buildDonutChart()` — the same
component now also renders the stage detail modal's **Delay Analysis** tab
(see Tab 2's stage detail section below): the By Team / By Member / By
Reason breakdowns there used to be text-only bar lists; each now gets an
actual donut above its bar list too, matching the internal
admin-dashboard-mockup look those bar lists were already modeled on but
never got the visual chart for.

**Each column header** also shows that stage's SLA (e.g. "SLA 10d").

**Each cell:**
- **Green, "✓ Xd" + a date range** — that stage is done, on time. The date
  range is the actual start → end for that stage (from the same stage-gate
  reconstruction used in the per-project Stage-gate timeline).
- **Green→red, "✓ Xd" + "+Xd over SLA"** — that stage is done, but blew its
  own SLA back when the project was in it. This is tracked per-stage, so a
  project doing fine today can still show a past stage that ran long — the
  history isn't lost once a project moves on.
- **Highlighted cell** (the project's *current* stage) — blue/neutral if
  within SLA, amber if approaching (≥80% of SLA), red and bold if over SLA,
  with "Xd" and "SLA Xd · +Xd over" shown directly in the cell.
- **Grey "—" cell** — stage not reached yet.

**"Portfolio total" row (2026-10-04)** — a bolded summary row pinned right
under the column headers, before any project rows, answering "how much has
each stage-gate cost me overall, across every project that's been through
it?" (a user asked for exactly this, aggregated per stage-gate column
rather than per project). Each cell shows the total real elapsed days spent
in that stage summed across every project that's reached it, plus — if any
of them went over — the combined SLA overage ("+Xd over, combined"); a
grey "—" if no visible project has reached that stage yet. Built from
`computeStageCostTotals()`, which sums the exact same per-project
`computeStageSegments()` output each individual cell above it is built
from, so the totals row and the column of cells beneath it always
reconcile. Visually distinguished from project rows with a bolder bottom
border and a tinted name cell, and intentionally not clickable (it's a
sum across projects, not a single project's cell) — hover/focus styles are
suppressed on it for that reason.

Verified against a fully independent re-derivation (summing raw
`computeStageSegments()` output directly, bypassing both the totals-row
code and the grid-cell rendering) for all 9 stage columns against the real
portfolio — every column's total days, overage, and project count matched
exactly (e.g. Requirements: 545d total / 475d over across 7 projects;
Development: 316d / 212d across 5; the two most expensive stage-gates in
the current portfolio).

Click a project name to open its full detail view, scrolled straight to its
**Schedule timeline** section (the Grid tab is fundamentally a scheduling /
"what moved" view, so that's the more relevant landing spot). Click an
individual stage cell to open that exact stage's detail modal directly
(Overview / Date History / Delay Analysis / Delay Log) — the same modal and
`openStageDetail(projectId, stage)` call used when clicking a row in the
per-project Stage-gate timeline, so a cell click here has the identical
effect.

**Shared stage-gate computation.** The Grid tab, Hawk-eye, and each
project's **Stage-gate timeline** (in the detail modal) all use the same
primitives — `computeStageSegments`, `stageSlaDays`, `stageFlagLevel`,
`currentStageInfo`, and `cumulativeStageOverageDays` — so they never
disagree on durations, SLA flags, or cumulative overage. "Days in stage" is
reconstructed from weekly history snapshots (calendar days, not business
days); the first segment a project was ever seen in is marked with "≥"
since we don't know how long it was in that stage before tracking began.
SLAs per stage live in `data.json`'s top-level `stageSlaDays` (defaults:
Proposal 7d, Requirements 10d, Tech. Design 10d, Estimate & Planning 5d,
Development 30d, UAT 14d, VAPT 5d, Rollout 5d, Hypercare 21d).

**`pledge-1a`'s Go-Live direction was backwards (2026-11-03).** A user
pointed at the card's "Go-Live: Nov 6, 2026 → Oct 29, 2026" (reads as a
7-day pull-in) and said it should read Oct → Nov instead. First check
(the Date change log's weekly history) actually *disagreed* with the
user — 7 straight weeks of ingested data consistently said baseline
Nov 6 → pulled in to Oct 29 — so rather than guess, asked the user to
confirm which was right given that conflict, and to decide whether GMS
1.4 (which showed the same backwards pattern) was worth digging into
too. Confirmed: the PM had entered it backwards in a weekly submission
back on 2026-09-15, and it had simply never been caught since (amber/
"at risk" status was the tell — a genuine 7-day pull-in doesn't usually
look like that). Fixed `data.json`'s live `goLive`/`originalGoLive`
*and* swapped the same two values across every `history.json` weekly
snapshot for `pledge-1a` (not just the live record) — the per-project
**Date change log** (`computeScheduleShifts`) diffs `goLive` week over
week straight from history, so leaving old snapshots backwards would've
kept showing the Sep 15 shift as a pull-in instead of the real 8-day
slip it actually was. Verified headlessly: the card now reads
"Oct 29, 2026 → Nov 6, 2026", and the Sep 15 shift event now reads
"Oct 29, 2026 → Nov 6, 2026" (a delay), not the reverse.

**GMS 1.4 — investigated the same backwards pattern, found no bug.** It
also shows `originalGoLive` (Oct 19) later than `goLive` (Oct 12), which
first looked doubly suspicious alongside `delayDays: 4`. Turned out to
be a false alarm: GMS 1.4 is already in **Hypercare** (it already went
live, 7 days early — a real, stable-for-8-weeks pull-in, not a bug), and
that `delayDays: 4` / its `delayNote` ("Hotfix deployment moved from
Nov 8 to Nov 18...") is about a separate, later post-launch hotfix
milestone — nothing to do with the go-live date at all. Left untouched.

**MyBKY (Phase 1) stage dates taken from the plan, all views (2026-11-04):**
per explicit request ("the hypercare started on 6th of Oct — update all of
these dates from the screenshot across the tabs and all the cards"). Set
`stageDatesFromPlan: true` on `mybky-phase1`, the same flag GMS 1.4 already
uses: `computeStageSegments()` then returns `stageSegmentsFromPlan()`, so the
Grid tab, the Stage-gate timeline, and the stage detail modal's "Actual"
dates all read straight from `stagePlan`'s latest dates instead of being
reconstructed from the weekly snapshots. That reconstruction is what had
Hypercare starting Oct 5 (the snapshot where the stage flipped) even though
the plan — and the PM's stage table — says Oct 6, and it's the same reason
the Grid's per-stage delay chips were reading negative (the snapshot-derived
durations can't represent the overlapping UAT/VAPT windows). With the plan
as the source, Hypercare's actual start is Oct 6 and each stage's actual
range matches its own revised plan. A hard refresh picks it up — it's a data
change, no code or cache-bust bump.

**Open-item counts in the progress facts panel (2026-11-04):** per explicit
request ("this is what I want to see in the second image section") — the
three badges the project card shows (open dependencies / open risks /
follow-ups) now also appear as an "Open items" row in the detail view's
progress facts list (`buildProgressFactsList()`), right under Status. Same
counts (`countOpenDependencies`, `countOpenRisks`, `openNotesFor`) and same
coloring as the card: the risks badge highlights red only when there's at
least one open risk, follow-ups highlight only when there's at least one.
So for MyBKY Phase 1, whose 5 risks were all closed in the Nov 2 update,
this row reads "0 dependencies · 0 risks · 0 follow-ups". Change requests
were added to the same row later the same day ("CRs should be here too") —
the logged `changeRequests` count, on the card badge and in this row.
MyBKY Phase 1 reads "8 CRs". The badge highlights only when a CR is still
unapproved; clicking it opens the Change Request Log.

**Open-items badges show total counts, colored green/amber/red, and all
jump to their section (2026-11-04).** Follow-up to the row above, per
explicit report ("why are the risk and dependencies not showing up and all
the button should link to the icon when clicked and show in red, yellow
and green if things have resolved or in progress or red if nothing has
been done"). The dependencies/risks/follow-ups/CR badges used to count
OPEN items only, so MyBKY Phase 1 — whose 6 dependencies and 5 risks are
all resolved — read "0 dependencies · 0 risks," as if nothing had ever
been logged. Fixed by:
- `dependencyCounts()`, `riskCounts()`, `followupCounts()`, `crCounts()` —
  each returns `{ total, resolved }` for its project, counting every
  logged item (not just open ones).
- `openItemTone(total, resolved)` — green when `resolved === total` (and
  `total > 0`), red when `resolved === 0`, amber in between, no color when
  `total === 0` (nothing logged isn't "nothing done," there's nothing to
  report). `changeRequestBadge()` now uses the same scale (an approved CR
  counts as resolved via `crStatusClass`), replacing its old flat-amber
  "any CR at all" styling.
- `openItemBadge(counts, singular, plural, focusSectionId, opts)` — one
  badge builder shared by the project card and the detail view's Open
  items row. Always a clickable jump link now (previously the
  dependencies/follow-ups badges in the Open items row weren't clickable
  at all): `opts.jump: true` (card) sets `data-focus-section` and relies on
  the existing `.badge.is-jump-link` wiring scoped to `.card`; without it
  (already inside an open detail view) the badge wires its own click to
  switch tabs and scroll to the section, the same split
  `changeRequestBadge()` already used for the Change Request Log.
- MyBKY Phase 1 now reads "6 dependencies" and "5 risks," both green,
  alongside "0 follow-ups" (no color — none logged) and "8 CRs" (amber —
  some still unapproved). `countOpenDependencies()`/`countOpenRisks()`
  still exist unchanged for the portfolio-level "open" rollups (the global
  metrics strip, the Dependencies tab's "has open work" filter) — only the
  per-project badges switched to total counts.

**Progress-over-time chart shows one point per calendar week (2026-11-04):**
extra PM updates in the same Monday–Sunday week collapse to one point, the
latest snapshot that week. The axis is labeled with that Monday, not the
date of the PR. MyBKY Phase 1 no longer shows Oct 5 and Oct 6, or Nov 2 and
Nov 3, as separate dots. The date-change log still keeps every snapshot.

**Go-Live date moved into the Milestones section (2026-11-04):** per
explicit request ("milestone should be below under the milestone"), right
after the single-date change above. `buildProgressFactsList()` no longer
renders a "Go-live" row at all — it's now its own pinned row
(`.milestones-golive`) at the top of the Schedule tab's Milestones
section, ahead of the rest of the `p.milestones` log (or the "No
milestones logged yet" empty state). Still a single date, still the
current committed `goLive`.

**Reversed the same day:** "the go live should be in the top box the
milestone should be below under milestone." Go-Live is back in the
facts box (`buildProgressFactsList`, single date). The next milestone
(`p.nextMilestone`) is listed under the Milestones heading, merged into
the logged list when it isn't already a row, so a project with only a
next milestone no longer shows "No milestones logged yet." The pinned
`.milestones-golive` row and its CSS are gone.

**Go-Live fact row shows a single date, all projects (2026-11-04):** per
explicit request ("Go Live should just be 1 date - check and update for all
projects"). `buildProgressFactsList()`'s "Go-live" row previously rendered
`originalGoLive → goLive` whenever the two differed (8 projects: webnext-2,
pledge-1a, emm, mybky-phase1, mybky-phase2, mymandir, gms, spm). Now it
always renders just `goLive` — the current committed date. The history of
how that date moved is unaffected: the Date change log and Status History
tab both diff `goLive` week-over-week from `history.json` snapshots
directly, not from `originalGoLive`, so nothing there changes.
`originalGoLive` is left in `data.json` untouched (nothing else reads it —
confirmed via a repo-wide search before making this change).

**"Recovery note" under the Stage Dates table (2026-11-04):** per explicit
request ("below this allow the PMs to type a message on how they were able
to catch up and finish ontime regardless of all the delays (so show the
total delays = 0)"). `buildRecoveryNote(p)` renders right below the Stage
Dates table — a green "Total delay: 0" chip (from the same `p.delayDays`
every other "on schedule" surface in the app uses, so it can't disagree
with the rest of the dashboard) plus a textarea for the PM's own
explanation of how the team recovered the time the table above shows as
per-stage slips. Only shown when `delayDays === 0`; a project that's still
behind doesn't get a "how we caught up" prompt at all.

The typed note is saved to `localStorage` (key `baps-ndc-recovery-note:<projectId>`,
debounced ~400ms after typing stops, with a small "Saving…/Saved" status
line) and mirrored onto `p.recoveryNote` in memory for the rest of the
session. This dashboard has no write-back to `data.json` — that file is the
ingested source of truth, updated only through the weekly-update pipeline —
so a note lives in that browser until it's promoted into `data.json`'s
`recoveryNote` field by hand (or a future pipeline change) to become
permanent and visible to everyone else. `recoveryNote` added to
`mybky-phase1` in `data.json` (empty) as the first project to use it.

**"Who leads each stage" (RACI) and "Go-Live readiness" checklist removed,
all projects (2026-11-04):** per explicit request ("also remove these for
all projects"), after seeing both sections still showing their fully-
static/zeroed-out defaults. Both were fixed-playbook reference content
(`RACI_STAGES`, `GOLIVE_CHECKLIST_ITEMS`), not project-specific data —
`buildRaciReference()`/`buildGoLiveChecklist()` and their constants were
deleted outright from app.js (nothing else called them), along with the
`.raci-ref`/`.raci-ref-table`/`.raci-ref-row`/`.raci-ref-stage`/
`.raci-ref-lead`/`.raci-ref-with` and `.golive-checklist-*` CSS (kept
`.raci-ref-head` — still used by the "Stage dates" heading just above
where this section used to sit) and the now-dead
`"golive-checklist-section"` jump-link entry in `DETAIL_SECTION_TAB_MAP`.
`p.goLiveChecklist` stays in data.json/README as an unused field, same
precedent as `features`/`milestones` elsewhere in this file, in case it's
revived later.

**MyBKY (Phase 1) dependencies/risks now link to their pipeline stage
(2026-11-04):** per explicit request ("add the actual ... dependencies and
risks - so that I can click on them and they will land on the details in
the icon page"). Added a `stage` field (optional, any `PIPELINE_STAGES`
name) to each `dependencies`/`risks` item; inferred per-item for every one
of MyBKY (Phase 1)'s 6 dependencies and 5 risks from its own text (e.g.
RISK-101 explicitly says "VAPT sign-off" → `VAPT`; DEP-103/104's due dates
land exactly on VAPT's own `latestEnd` → `VAPT`; SSO/MIS account-creation
items needed for testing → `UAT`; production-integration-key/end-user-
account items → `Rollout`). Change Requests were explicitly left out of
this pass — `changeRequests` stays `[]` for every project, including this
one, until real CR content is provided.

In `dependencyListItems()`/`riskListItems()`: a row with a `stage` tag now
shows a small green "`STAGE →`" pill and, when clicked, opens that stage's
own detail popup (`openStageDetail` — the same one opened from a Grid-tab
or Stage-gate-timeline stage cell) instead of the item's own detail modal.
Untagged items (every other project, for now) keep the old behavior
(`openItemDetail`) unchanged. The item's own fields (team, priority, due
date, mitigation, Update/Escalate/Resolve actions) are unaffected — those
were already rendered inline in the row itself, not exclusive to the now-
bypassed item-detail modal, so nothing is actually lost by this.

**Resolved risks and dependencies stay visible (2026-11-04).** The
Dependencies & Risks tile counted every logged item (`5 risks · 6
dependencies`) while the lists underneath dropped anything with
`resolved: true`, so a project whose items were all closed looked empty.
Those rows now render, with a green Resolved badge, and the tile says
"5 risks resolved · 6 dependencies resolved" when none are still open.
The Open items row still counts only what is open.

**Delay figures now count weekdays only (2026-11-04):** per explicit
request, every DELAY/variance figure in the app (not plain elapsed-day
counts) now excludes weekends. Added `businessDaysBetweenIso(aIso, bIso)`
next to `daysBetweenIso` and switched three call sites to it:
- Stage Dates table's "Delay (Days)" chip (`buildStageDatesTable`) —
  `latestEnd` vs `initialEnd`.
- Grid tab's per-stage "+Xd over its own plan" / "-Xd pulled up" chip
  (`stagePlanDelayDays`) — actual stage duration vs its own planned
  duration, both recomputed in business days (the plain `✓ 35d` actual-
  duration label shown next to it is untouched — that's a duration, not a
  delay).
- Stage-detail modal's "Xd late" / "Xd early" variance label
  (`dateVarianceCell`).

Deliberately left as calendar days: lifecycle age, a stage's raw actual
duration, and every "this date moved/shifted by Xd" schedule-change log
(`computeScheduleShifts`, `stagePlanRevisions`, the Date change log,
Status History tab) — those describe calendar distance between two plan
dates, not accrued workday delay, so weekends still count there.

Confirms the earlier "NC27 Hub Phase 1" spreadsheet comparison above: its
own Delay (Days) column (25 / 15 / 6 for Development / UAT / VAPT) didn't
match this app's calendar-day math at the time, but matches **exactly**
once business days are used — the spreadsheet was counting weekdays all
along.

**Delay tab consolidated to pre-load from the Schedule timeline (2026-11-04):**
per explicit request ("consolidate - just pre-load the logs and they
should show according to the timeline the delays on the right should
only show if they are going over planned dates"), after a portfolio-wide
audit found `p.delayLog` is `[]` for **every** project (so "Delay
attribution (all stages)" and "Delay log entries (all stages)" were
always empty everywhere) and `p.delayItemLog` is only populated for GMS
(2 entries) — so "Reported delay log (root cause & ownership)" showed
its "No delay log entries recorded yet." placeholder for the other 14.
Three changes, all in app.js:

1. `renderScheduleTimeline()`'s Date change log: the right-hand
   `.schedule-timeline-delta` chip ("+32 days", "-4 days", "No change in
   days") now only renders when `deltaDays > 0` — a genuine overrun past
   the date being compared against. A pull-forward or no-change entry
   still shows its own row (it's still "every time the date moved"), just
   with no chip, instead of a green/neutral badge implying it's worth
   flagging the same way an overrun is.
2. New `projectAutoDelayLogEntries(p)` maps `projectAutoScheduleShifts(p)`
   — the function the stage detail modal's "Schedule shifts
   (auto-detected)" section already uses, already filtered to
   `deltaDays > 0` — into the `{id, date, stage, reason, team, member,
   days}` shape `buildStageAnalysisPanel()`/`buildManualDelayLogSearchTable()`
   expect (`team`/`member` left `null`, falling back to the existing
   "Unlabeled" grouping — a date-move event has no owner to attribute).
   "Delay attribution"/"Delay log entries" now use this whenever
   `p.delayLog` is empty, instead of defaulting to an empty array. For
   MyBKY (Phase 1) this surfaces its 4 real overruns (Project Closure
   +32d, Go-Live +19d, UAT/VAPT/Load +7d, Go-Live +10d — the same 68
   days total the Date change log's chips now show) instead of nothing.
   `buildManualDelayLogSearchTable()`'s table now also defaults to the
   same newest-first order the Schedule timeline uses (previously always
   re-sorted by day-count on load) — clicking its "Days" header still
   switches to sorting by magnitude, same as before — and its cell/search
   text falls back to "—"/empty instead of the literal string
   `"null"` for the auto-loaded rows' unset `member`/`team`/`reason`.
3. "Reported delay log (root cause & ownership)" (`buildDelayLogTable`,
   consumes `p.delayItemLog`) is now only rendered when
   `(p.delayItemLog || []).length` — its Responsible/Status/Action
   columns are real human-tracked fields that can't be honestly
   synthesized from a date diff, so rather than fabricate them or show
   the section perpetually empty, it's hidden outright for the 14
   projects without real entries and still shows for GMS, unchanged.

Verified headlessly (Node + CDP screenshots) for MyBKY (Phase 1): the
Oct 5→Oct 1 Go-Live pull-in and the Sep 9→Sep 9 UAT completion "no
change" row lost their chips; the other 4 rows kept theirs; "Reported
delay log" disappeared; "Delay attribution"/"Delay log entries" filled
in with those same 4 events. GMS, the one project with real
`delayItemLog` entries, still shows "Reported delay log" unchanged.

**Date movements are no longer labeled as delays (2026-11-04).** The
Date change log keeps later target moves as neutral “days moved” chips.
It does not color or total them as delays because a revised target can
still be within the approved stage plan (for example, Hypercare ending
Nov 6). Red delay figures come only from the source-of-truth Stage Dates
planned-end versus actual-end calculation.

**Planned vs actual follows the Stage Dates spreadsheet (2026-11-04).**
MyBKY Phase 1's stage list is that sheet: Requirement, TDD, Development & QA,
UAT, VAPT, Load, Go-Live, Hypercare. The Stage dates table and the Delay
tab both show planned end, actual end, and weekday delay. The chart is that
delay column (Development & QA 25, UAT 15, VAPT 6, Load 3). The headline
stays "On time" because Go-Live and Hypercare did not slip.

**MyBKY (Phase 1) stage dates corrected against source spreadsheet (2026-11-03):**
the PM's "NC27 Hub Phase 1" Stage Dates tracker (the source of truth for this
project) didn't match `mybky-phase1`'s `stagePlan` in a few spots. Fixed in
both `data.json` (live) and every weekly `history.json` snapshot that carries
a `stagePlan` for this project (so `stagePlanRevisions()`'s per-stage
revision log stays consistent too, not just the live Stage Dates table):
- `Requirements.initialStart`/`.latestStart`: was `2025-11-08`, corrected to
  `2026-01-08` (over a year off — the `.initialEnd`/`.latestEnd` of
  `2026-06-25` were already correct).
- `UAT.latestEnd`: was `2026-09-21`, corrected to `2026-09-30` (the source
  spreadsheet's revised UAT completion date).
- `Hypercare.latestStart`: was `2026-10-02`, corrected to `2026-10-06`
  (matches `.initialStart` — the source spreadsheet shows no revision for
  Hypercare's start at all; the `2026-10-02` revision was spurious).

Everything else already matched: `Tech. Design`, `Development`'s dates
(including its `2026-09-21` revised end — left untouched, confirmed against
the spreadsheet), `VAPT`, and `Rollout` (which lines up exactly with the
spreadsheet's "Go-Live" row, `2026-09-16`→`2026-10-05` — that row is a stage
*window*, not this app's separate single-day `goLive` milestone field, which
was left alone). The spreadsheet's "Load" row has no equivalent in this
app's 9-stage `PIPELINE_STAGES` model, so it wasn't applied anywhere. The
spreadsheet's own "Delay (Days)" column doesn't always equal
`End − revised End` for its own rows (e.g. its Development row says 25 for a
17-Aug→21-Sep span, which is actually 35 days) — not copied in; this app's
delay chip is always derived live from the Start/End dates it stores, so it
stays internally consistent on its own.

**Data-accuracy pass (2026-09-30):** re-verified every `stagePlan` date
against the source deck (22-Sep-2026 review PDF) after suspiciously round
"+100d"-style overage numbers turned up on the Hawk-eye tab. Found and
fixed: (1) `webnext-2`'s `stage` was stuck on "Requirements" though the
deck said it was already complete — was accumulating fake elapsed-to-today
overage; (2) `mybky-phase1`'s `stagePlan.UAT` actually held VAPT's dates (no
VAPT entry existed at all) and `stage` was one stage behind what the deck's
own dependency notes described; (3) `baps-sso` had no `stagePlan.Development`
entry at all, so its overage calc silently fell back to "the first week we
happened to see it" instead of the deck's real (earlier) start date,
*under*-reporting the delay. `mymandir`'s `stagePlan.UAT`/`VAPT` were also
corrected (same swapped-dates issue) though not yet visible in the UI since
that project hasn't reached UAT yet. Lesson: a `stage` field is only as
trustworthy as it is kept in sync with `stagePlan`/history — a stage that's
actually complete but never advanced will make its overage grow forever
against "today" instead of stopping at its real end date.

Also fixed as part of the same pass: `baps-sso`'s `goLive` was stale leftover
data from before it was renamed to "SSO V2" (`2027-01-04` vs. the deck's
actual `02-Nov-2026 → 06-Nov-2026` Go-Live window — corrected to
`2026-11-06`), and `mymandir`'s `goLive` was off by one day (`2026-10-31` vs.
the deck's `2026-10-30`).

**Not verifiable against the 22-Sep-2026 deck:** `webnext` (plain),
`pledge` (Pledge – 1.0), `spm`, `bkms`, `mis`, `mysatsang-bapsid`, and
`mymandir-1c` don't have a section in that particular week's review — no
data in it to cross-check them against. `gms`'s Development/QA/UAT/VAPT
rows had a table structure that didn't survive the deck's PDF text
extraction cleanly (line-wrapped multi-value cells with no reliable column
separators) and GMS's own deck also uses a bespoke stage list ("QA" as its
own row, separate from "Development") that doesn't map 1:1 onto this
dashboard's canonical 9 stages — left as-is rather than guessing. The
deck's "SPM 1A (Dashboard – One Screen)" section also doesn't match the
existing `spm` project's state (SPM 1A's own plan hasn't even started TDD
yet, while `spm` is already in Hypercare from an earlier release) — it's
very likely SPM 1A needs to be tracked as its own new project rather than
merged into `spm`, but that's a scope decision, not something to silently
assume.

**Hidden (not deleted) projects (2026-09-30):** cross-checked both the
15-Sep-2026 and 22-Sep-2026 weekly decks — `webnext` (plain "WebNext"),
`pledge` (plain "Pledge – 1.0"), `bkms`, `mis`, and `mysatsang-bapsid` don't
have an individual project status section in *either* week (not just a
one-week fluke). Set `hidden: true` on each (plus a `hiddenNote` explaining
why) rather than removing them — they're excluded from `visibleProjects()`
and every filter dropdown (project/owner/team/feedback-form), but the
underlying record and history are untouched, so un-hiding is just flipping
the flag back if one of them shows up in a future deck. `mymandir-1c` and
`spm` were double-checked too — both do have a section in at least one of
the two decks, so they stayed visible.

**`pledge-1a` fully populated (2026-09-30):** this project had *no*
`stagePlan` at all despite the deck having a fully-dated 8-row table for it
(zero delays reported anywhere) — its Hawk-eye row was barely rendering
anything. Populated the full plan from the deck and advanced `stage` from
"Tech. Design" to "Development" (today's date falls inside the deck's own
un-delayed Development & QA window; there's no fresher report confirming
this actually happened on schedule, which is noted directly in the
project's `phase` field as a caveat).

That exposed a more general gap: `computeStageSegments()` closes out a
stage segment at "today" whenever the live `stage` has moved past the last
real weekly snapshot with no fresher snapshot to mark exactly when — which
is right when a transition was genuinely just reported, but wrong when
we're inferring an advance purely from `stagePlan`'s own forward dates
outrunning the last snapshot (as with `pledge-1a`: its last real snapshot
was 3+ weeks old). Added a correction: when that synthetic "today" boundary
had to be injected, and the closed-out stage has a real `stagePlan` end
date on record, use that instead of "today" for its segment end. This
doesn't fix an imprecise *start* date inherited from history (that would
require rewriting historical snapshots, which risks fabricating certainty
about what an earlier week's deck actually said — left alone) — only the
end.

**`track` field on dependencies/risks (SSO V2 only, 2026-09-30):** SSO V2's
source deck actually has two separate tables — "SSO V2 (Development)" and
"SSO V2 (Implementation)" (the app-onboarding rollout schedule) — each with
its own dependency/risk list, both merged into the single `baps-sso`
project record. Rather than splitting SSO V2 into two project cards (it
doesn't cleanly fit two Hawk-eye rows — the Implementation track's
`Phase 1/2/3 × Onboarding/Implementation/Review` structure doesn't map onto
the standard 9-stage pipeline at all), each dependency/risk that came from
one of these two tables has a `track: "Development" | "Implementation"`
field, rendered as a small amber tag next to the item (list row and the
item-detail modal). Optional on every project; only set where the source
deck actually had more than one such table to merge.

**Migrated from a 6-stage model (2026-09-29).** The pipeline used to be
Requirements → Design/Estimation → Development → QA/UAT → Production
Release → Hypercare/Post-Launch (6 stages); it's now the 9 above, splitting
Design/Estimation into Tech. Design + Estimate & Planning, QA/UAT into UAT
+ VAPT, renaming Production Release → Rollout and Hypercare/Post-Launch →
Hypercare, and adding a new Proposal stage before Requirements. Existing
`stagePlan`/`delayLog`/history data was migrated best-effort: old stage
names were mapped 1:1 onto whichever new stage carries the same dates
(Design/Estimation → Tech. Design, QA/UAT → UAT, Production Release →
Rollout, Hypercare/Post-Launch → Hypercare) — the newly-split-off stages
(Proposal, Estimate & Planning, VAPT) start with no historical data and
will only populate going forward as PMs report against them on the
weekly-update form.

The detail view's **Stage-gate timeline** lists every stage the project has
passed through (same segments as the Grid row). **Click any row** to open a
**stage detail modal** with four tabs (Overview, Date History, Delay
Analysis, Delay Log) — see `stagePlan` / `delayLog` in the Data model
section for how PMs feed planned dates and delay attribution via the
weekly-update form.

The **Delay Log** tab has two sections: manually-reported entries (from
`p.delayLog`, with a reason/team/member) come second; **"Schedule shifts
(auto-detected)"** comes first and needs no manual reporting at all — it's
the same Go-Live / milestone date-shift events as the Schedule timeline's
"Date change log" (see Tab 1), automatically attributed to whichever stage
the project was actually in when that shift happened (`stageAutoScheduleShifts`,
using each weekly snapshot's own `stage` field — not a guess from the
milestone's free-text label), and filtered to actual delays only (the date
moved LATER; "no change" and pulled-in/early shifts don't show up here).

This tab was adapted from
a "Project × Stage Status" grid concept the team liked in a separate
internal admin-dashboard mockup, rebuilt here using our own stage-gate SLA
data and the site's existing visual style instead of copying that mockup's
own design system.

**Fixed the "Total" column's day-math + added per-stage/project delay
chips (2026-11-04).** User report, from a screenshot of MyBKY (Phase 1): a
single stage cell said "229d" but the row's "Total" column said "629d" for
the same project, which "does not make sense," plus a request for (1) how
long the project has been running, (2) its total delay, and (3) where the
delays happened individually, with delay shown in red per block.

Root cause of the 229-vs-629 confusion: the Total column used to be
`segments.reduce((sum, seg) => sum + seg.days, 0)` — literally summing
every stage's own day-count (and the individual per-stage numbers really
do add up to exactly 629: 229+127+177+35+13+19+29). The per-stage math was
never wrong; the problem is that stages can *overlap* in real calendar
time — MyBKY (Phase 1)'s Requirements (Nov 8 → Jun 25) and Tech. Design
(Mar 9 → Jul 14) overlap by about 3.5 months, because earlier stages get
backfilled from `stagePlan` dates (see the backfill note on
`computeStageSegments`) without being cross-checked against the next
stage's real dates. Summing both stages in full double-counts that
overlap, so "Total" ends up bigger than the project has even existed —
629d of summed stage-time against a project that's only been running
~360 calendar days.

Fixed by changing what "Total" measures: it's now real calendar days from
the first stage's start to today (`daysBetweenIso(firstStart, today)`),
never inflated by overlapping segments — verified MyBKY (Phase 1) now
shows **"360d since Nov 8"** instead of "629d".

Also added, per the three explicit asks:
- **Per-stage delay chips**, red/green, inside each done or current stage
  cell — a new `stagePlanDelayDays(p, stage, seg)` compares that stage's
  real duration against *this project's own* `stagePlan` dates for that
  same stage (never a flat per-stage-name SLA constant — see the SLA-removal
  note above for why that approach was dropped). Positive shows red
  (`+Xd`, ran longer than its own plan); negative shows green (`-Xd`,
  "pulled up" — wrapped up ahead of its own plan). A still-open current
  stage only gets a chip once it's actually run past its own planned end
  date, not just for not being finished yet.
- **Total delay**, shown as a second line in the Total column
  (`+Xd delay` in red, or "on plan") — deliberately reuses the existing,
  PM-reported `p.delayDays` field (same number already on the project
  cards and Hawk-eye) instead of summing the new per-stage deltas into a
  second, possibly-disagreeing delay number.
- Legend updated with the two new red/green delay-chip swatches.

Verified headlessly against real data: MyBKY (Phase 1) → Total
"360d since Nov 8 / on plan" (its `delayDays` is 0), with a `+1d` chip on
UAT and a `-24d` chip on VAPT (an example of "where things were pulled
up"); myBKY 2A (`delayDays: 14`) → Total shows "144d since Jun 12 /
+14d delay", and its current stage (Requirements) cell shows a `+32d`
chip from running past its own `stagePlan` end date.

## Tab 3 — 🦅 Hawk-eye (live)

A cross-project **stage-gate calendar**: every project's Stage-gate
timeline stacked on one shared calendar — one lane per stage, sorted by
go-live date. See the last 2026-11-04 entry below ("Every project's
Stage-gate lanes") for the current design; the entries before it
describe earlier layouts it replaced.

- **Solid block, green** — a stage already completed, positioned at its
  real date range.
- **Solid block, blue/amber/red** — the project's *current* stage, colored
  by its SLA flag (on track / approaching / over). Sized to at least that
  stage's SLA even mid-stage, so it visually reads as "expected to land
  around here."
- **Dashed outlined chip strip** — every stage the project hasn't
  reached yet, grouped into one compact strip right after the current
  stage's block, in pipeline order. These are **not date-plotted on the
  board** — with 9 possible stages, chaining each remaining one
  individually by its own (often tiny, 5-14d) SLA width at a multi-month
  calendar zoom made them squeeze into unreadable, overlapping slivers, so
  they're rendered as fixed-size chips sized by content instead. Each
  chip's **hover tooltip and click-through do carry a potential target
  date**, though (see below) — the strip itself just isn't positioned by
  it.
- Any *dated* block (done/current) gets a small red **"+Xd"** appended to
  its label if that stage ran (or is running) over its own SLA.
- A per-row **"Xd cumulative delay"** line under each project's name sums
  the SLA overage across every stage it's been through — the per-project
  version of the Grid tab's portfolio-wide "Cumulative SLA Overage" KPI.
- A blue "Today" line runs through every row.
- The calendar plots the **full, real date range** — nothing is capped,
  clipped, or squeezed. It's laid out in real pixels-per-day and lives
  inside a horizontally scrollable panel (`.hawkeye-scroll-inner`), so a
  long-running outlier stage widens the *scrollable* area instead of
  squeezing every other project's activity into an unreadable sliver.
  The row-name/cumulative-delay label column stays pinned to the left
  edge (`position: sticky`) while you scroll. On load, the board
  auto-scrolls so "today" sits a comfortable distance from the left edge
  of the visible area rather than opening at the very start of the range.
- A **Month / Week zoom toggle** in the toolbar switches the whole board
  between two densities: **Month** (5px/day, quarter gridlines — the
  default) and **Week** (16px/day, weekly gridlines, Monday-anchored) for
  anyone who wants finer-grained precision at the cost of more scrolling.
- The future-stage chip strip (see below) always has enough room
  reserved after each row's last dated block — never overlapping or
  competing with it — because it's included in the same width
  computation as everything else on the board.

Click any row or block to open the full detail view, scrolled straight to
the Stage-gate timeline. Adapted from the same "Project States in Calendar"
concept in the internal admin-dashboard mockup mentioned in Tab 2, rebuilt
with our real stage-gate data instead of copying its design system.

**Header/gridlines: quarters, not months (2026-09-30).** The top header
row and the vertical gridlines behind the rows used to mark every
individual month (e.g. Jul/Aug/Sep/Oct/Nov/Dec 2026 — 6 labels competing
for space with the row content). At the calendar's ~130-167-day span,
that's overkill — chunked to quarter boundaries instead ("Q3 2026", "Q4
2026", ...), which is normally just 2-3 labels, leaving the row content
in the center of the board much more room to read clearly.

**Dashed "planned" chips made legible (2026-09-30).** The not-yet-reached
future-stage chip strip was rendered with a transparent background and a
very light border/text color (`var(--line-strong)` / `var(--ink-faint)`)
that nearly disappeared against the board's light background, especially
at the strip's small chip size. Chips now get a subtly tinted background,
a darker dashed border, and darker text (still visually distinct from the
solid done/current blocks, so the "this is a plan, not a real date range"
meaning is preserved) plus a slightly larger font/padding so the stage
codes are actually readable at a glance.

**Potential target dates for upcoming stages (2026-09-30).** Future
(not-yet-reached) stage chips used to say only "planned, not started" on
hover, with no date at all — `buildHawkeyeBlocks()`'s SLA-chain estimate
for each future stage existed internally (used to size the placeholder
chip strip) but was never surfaced. Now:
- **Hovering** a future chip in Hawk-eye shows its potential target date
  range in the tooltip.
- **Clicking** a future chip opens that specific stage's detail modal
  (same `openStageDetail()` used elsewhere) instead of just the row's
  general project detail.
- The per-project detail view's **Stage-gate timeline** section now lists
  every not-yet-reached stage below the real done/current rows (dashed,
  "Not started"), each clickable the same way.
- The stage detail modal's Start/Completion date boxes fall back to the
  same estimate, suffixed `(estimated)`, when a future stage has no real
  `stagePlan` entry yet.

Target-date sourcing prefers a **real `stagePlan[stage]` entry** when the
deck already has one on record for a stage the project hasn't reached yet
(confirmed to exist for several projects — e.g. `pledge-1a`'s UAT/VAPT/
Rollout/Hypercare, `mymandir`'s UAT/VAPT/Rollout — via `stagePlan`'s
`latestStart`/`latestEnd` or `initialStart`/`initialEnd`), shown as
"Planned target" with no estimate caveat. Only falls back to the
SLA-chain guess ("Potential target ... (estimated)") when no such entry
exists. Both Hawk-eye and the project-detail timeline pull from the same
`buildHawkeyeBlocks()` output, so the two views can never disagree with
each other about a given stage's target.

**No more hidden/clipped blocks — scrollable timeline + Month/Week zoom
(2026-09-30).** The previous "130-day span, capped to the recent side"
design silently hid data: any block starting before the calendar's
left-hand cutoff got rendered from the cutoff edge rather than its true
start, with the real range only visible on hover (e.g. `MyBKY (Phase 1)`'s
Requirements stage — real range `Nov 8 → Jun 25`, `+219d over SLA` — was
showing as a barely-there sliver labeled just "TD"). That cap existed
because `.hawkeye-row-track` used to be an *elastic* flex child
(`flex: 1 1 auto`) that always stretched to fill whatever width its row
had, so without a cap, one outlier project would squeeze every other
project's real (usually recent) activity down to unreadable slivers too.

Fixed by rebuilding the whole board around **real pixel-per-day
positioning inside a horizontally scrollable panel** instead of
percentage-of-elastic-container positioning:
- `.hawkeye-scroll-inner` (new) wraps the header + all rows and scrolls
  horizontally (`overflow-x: auto`); `.hawkeye-row-track` is now
  `flex: 0 0 auto` — a fixed pixel width, never stretched or squeezed.
- `.hawkeye-row-label` (the project name / cumulative-delay column) is
  `position: sticky; left: 0;` so it stays pinned and readable while the
  timeline scrolls underneath/beside it.
- Layout is computed in two passes: pass 1 walks every row to figure out
  each block's real pixel position/width and the widest any row needs to
  be; pass 2 builds the DOM using that shared final width for every row,
  the header, and the gridlines, so everything stays aligned no matter
  which row happens to be the widest.
- A new **Month / Week zoom toggle** (`.hawkeye-toolbar`) lets you switch
  between the default month-ish view (quarter gridlines, 5px/day) and a
  week view (weekly Monday-anchored gridlines, 16px/day) for finer
  precision — same underlying data, just replotted at a different scale.
- The board auto-scrolls to a sensible starting position (today, with a
  little lead-in) on load/re-render, rather than opening at the very
  start of the (now much wider) scrollable range.

No date range is ever capped or clipped anymore — scroll left/right (or
switch to Week zoom) to reach anything that doesn't fit in the initial
view. Verified headlessly against real `data.json` (a Node harness with a
minimal fake DOM exercising `renderHawkeye()` end-to-end): all 63 stage
blocks across the 10 visible projects render with non-negative,
un-clamped pixel positions, including the previously-clipped `MyBKY
(Phase 1)` Requirements block, which now renders at its full real width;
the Month↔Week zoom toggle was also exercised via a simulated click and
correctly re-renders at the new density.

**Rebuilt as a calendar with separate Planned/Actual rows (2026-11-03,
"update the hawk-eye to be a calendar view like the second screenshot
but there should be two lines one planned and one actual").** Each
project previously got ONE row mixing real history (done/current
stages) with a compact chip strip for not-yet-reached stages. Confirmed
via follow-up questions: replace the view entirely (not a toggle); the
Actual row should be blank for any stage not actually reached yet (no
estimated placeholder); keep the Quarter/Month/Week zoom toggle, with
continuous date-positioned blocks (not the raw spreadsheet's discrete
one-stage-per-month-cell look).

- Each project now renders **two stacked sub-rows** under one shared
  name/delay label — **Planned** on top, **Actual** underneath — each
  with its own sticky `.hawkeye-subrow-tag` so both stay legible while
  the timeline scrolls horizontally.
- **Planned row** (`buildHawkeyePlannedBlocks(p)`, new): one continuous
  block for every one of the 9 `PIPELINE_STAGES`, chained end-to-end,
  using ONLY plan dates — `stagePlan`'s `latestStart`/`latestEnd`
  (falling back to `initialStart`/`initialEnd`) when a real plan date
  is on record, or a generic SLA-chained estimate (marked with an
  `is-plan-estimated` modifier — lower opacity) when it isn't. This
  never substitutes real history for done/current stages — it's always
  the baseline schedule, so it can be compared directly against the
  separate Actual row below it. Blocks are colored by the same done/
  current/future status logic as before, with a dashed `is-plan`
  border overlay added so the Planned row is visually distinct from
  Actual's solid colors at a glance.
- **Actual row** (`buildHawkeyeBlocks(p)` filtered to its non-"future"
  blocks): real recorded history only — done stages at their real
  dates, the current stage running to today. A stage not yet reached is
  simply **absent** from this row (not estimated, not a placeholder) —
  confirmed as the intended behavior. A project with literally zero
  recorded progress yet shows "No progress recorded yet" in place of a
  track.
- The old **future-stage chip strip** (`.hawkeye-future-strip`) is gone
  entirely — every stage, reached or not, is now a real continuous
  block on the Planned row, so there's no more need for a separate
  fixed-size chip mechanism. `buildHawkeyeBlocks()` and
  `computeStageSegments()` themselves were **not touched** — only a new
  sibling function (`buildHawkeyePlannedBlocks()`) and the rendering
  layer changed, keeping the data layer's existing guarantees intact.
- The calendar's date range is now sized from the Planned row's full
  schedule (previously only done/current blocks counted; future blocks
  were deliberately excluded since they weren't date-plotted at all) —
  the whole point of the redesign is that every stage, including
  not-yet-reached ones, is now a real dated block.

Verified headlessly against real `data.json`: every one of the 10
visible projects renders exactly 2 sub-rows tagged "Planned"/"Actual";
the Planned row always has exactly 9 blocks (one per stage, continuous,
each carrying the `is-plan` modifier); the Actual row never contains an
`is-future` block; row-level click-through to the project's Stage-gate
timeline still works unchanged. Separately spot-checked one real
project's rendered block titles/dates directly — confirmed the Planned
row reads as a clean, continuous 9-stage schedule, and flagged (but did
not change, since it's pre-existing `computeStageSegments()` output, not
something this redesign introduced) that GMS 1.4's own recorded history
has a couple of out-of-chronological-order segments (UAT/Rollout dated
earlier than Development) — a pre-existing data/backfill quirk that now
surfaces visually on its Actual row rather than being hidden by the old
single-row collision-avoidance layout.

**Planned row temporarily disabled; Actual-row squish fixed; Week zoom
dropped (2026-11-03, same day).** Screenshot feedback on the above:
*"the hawk-eye view planned is broken - remove the planned, just have
an empty row for now the actual one shows a lot of things squeeshed
things - show month view no weeks, and then default to Quarters."*
- **Planned row** now renders genuinely empty (no blocks, no
  placeholder text) for every project — intentionally, as a temporary
  state. `buildHawkeyePlannedBlocks()` itself is untouched and still
  called (its presence/absence still gates whether a project gets a
  row at all), so re-enabling it later is just re-wiring the render
  call, not rebuilding the data layer.
- **Actual-row squish fixed at the root cause**, not just for GMS
  1.4: `layoutBlocks()`'s collision-avoiding cursor now walks blocks in
  **chronological start-date order** before computing pixel positions,
  instead of fixed `PIPELINE_STAGES` order. A few projects' recorded
  history has segments whose real dates don't match stage-name order
  (e.g. GMS 1.4's UAT/Rollout actually started in August, before its
  Development segment that runs through October) — laying those out in
  STAGE order forced the out-of-order ones to get clamped far to the
  right of where they really happened, squeezing them into
  near-invisible slivers. Sorting by date first means every block lands
  at (or genuinely near) its own real position; for the many projects
  whose history already IS chronological in stage order, this sort is
  a no-op — no visual change for them.
- **"Week" zoom level removed entirely** (button + `HAWKEYE_ZOOM.week`
  entry) — only **Quarter** and **Month** remain, and the default
  changed from Month to **Quarter**. The now-dead `grid === "week"`
  branch in the gridline-mark builder was simplified away too (both
  remaining zoom levels use quarter gridlines, so there's no more
  per-zoom branch needed there at all).

Verified headlessly: default `hawkeyeZoom` is `"quarter"`; the zoom
toggle renders exactly 2 buttons (`Quarter`, `Month` — no `Week`), with
Quarter active by default; every active project's Planned sub-row
renders zero `.hawkeye-stage-block` elements; GMS 1.4's Actual-row
blocks each now get a real, distinct pixel width (9–40px, not clamped
slivers) with UAT/Rollout correctly positioned ahead of Requirements/
Tech Design/Development on the date axis, matching their true
August dates.

**Merged back into a single row with stacked plan/actual dates
(2026-11-04).** Per explicit request, with a screenshot of the
disabled-Planned/Actual-row board next to the "NC27 Hub Phase 1"
reference spreadsheet's Stage Dates table again: *"this view should
show the planned dates in start and end and there is second date
underneath that is the actual date so you can see when things finished
— so you can assess the overall project delay as planned and delays
just in the different stages."* Replaces the two-subrow Planned/Actual
design from 2026-11-03 above (which had been disabled same-day because
the Planned row's full-schedule sizing broke the board) with one merged
row per project:

- **`buildHawkeyePlanActualBlocks(p)`** (new, replaces
  `buildHawkeyePlannedBlocks()`) positions/sizes each block by its
  PLANNED start/end (`stagePlan`'s latest, falling back to initial),
  same as the old Planned row — but bounded the same way the old Actual
  row was: a **future** stage with no real `stagePlan` entry is skipped
  entirely rather than chained from a generic SLA guess, which is almost
  certainly what blew out the board width the first time around. A
  done/current stage with no plan entry at all (rare) falls back to its
  real recorded segment instead of being dropped.
- Each block also carries its real **actual** completion info from
  `computeStageSegments()` — `actualEnd`/`varianceDays` for a done
  stage, `actualStart`/`overdue` for the current one.
- **`hawkeyeBlockCaption(b)`** (new) turns that into the "second date
  underneath": a done stage shows `"Finished <date> (+Xd / -Xd / on
  plan)"`, weekday-only (`businessDaysBetweenIso`) and colored red/
  green/neutral — the same **actual-vs-latest-plan** "Variance" the
  stage detail modal's `dateVarianceCell()` already shows, just phrased
  as a date instead of a day count, so Hawk-eye never disagrees with the
  single-project detail view about a given stage. The current stage
  shows `"In progress"` or, if it's run past its own planned end date,
  `"Past planned end"` (red) — same test as `currentStageOverdue()`
  already uses for the block's own warn/breach coloring. A future stage
  has nothing to report yet, so no caption.
- The two-subrow DOM (`.hawkeye-subrow`, `.hawkeye-subrow-tag`,
  `HAWKEYE_SUBROW_TAG_WIDTH`) is gone — back to one `.hawkeye-row-track`
  per project, now tall enough (64px) to fit the block plus its caption
  stacked underneath. `.hawkeye-stage-block.is-plan`/`.is-plan-estimated`
  collapsed to just `.is-plan-estimated` (no more separate Planned-row
  dashed-overlay modifier needed now that there's only one row).
- **Captions get their own "only show what fits" width budget** — the
  real gap until the *next* block starts (not just the block's own
  width, since a caption is free to spill into blank timeline space
  after a narrow block) — so tightly-packed stages (e.g. overlapping
  UAT/VAPT) never render two captions on top of each other. A caption
  that doesn't fit is omitted; the block's hover tooltip always has the
  full "Planned: ... | Actual: ..." text regardless. (First pass had no
  width budget at all and produced badly overlapping caption text at
  both zoom levels — fixed before shipping.)
- The description paragraph above the board was rewritten to match (it
  still described the original single-row-with-chip-strip design from
  before 2026-11-03).

Verified headlessly against real `data.json` (10 visible projects, 45
stage blocks, 33 captions) and visually via a Chrome-headless/CDP
screenshot at both zoom levels: `mybky-phase1` and `gms` — both running
with `stageDatesFromPlan: true` — show every done stage captioned
"(on plan)" (expected: their "actual" dates are themselves derived from
the plan, so variance is always 0 for them); other projects show real
variance where it exists (e.g. `webnext-2`, `pledge-1a`, and `spm`'s
current stage captioned "Past planned end" in red, matching
`currentStageOverdue()`). Row click-through to the project's Stage-gate
timeline confirmed still working, unchanged.

**Every project's Stage-gate lanes on one board (2026-11-04, later the
same day).** Per explicit request, with a screenshot of myBKY 2A's
Stage-gate timeline: *"I want this view to show across all projects,
like this overall UI view so its easy to view things."* Hawk-eye now
renders each project as a group — a sticky header (status dot, name,
PM · delay · Go-Live) followed by one lane per stage, exactly like that
project's own Stage-gate tab — all on one shared quarter-gridded
calendar with a single Today line, so projects line up against each
other.

- The lane logic was pulled out of `buildParallelStageGateTimeline()`
  into shared helpers — `stageLaneBlocks(p)`, `stageLaneMeta(b)`,
  `stageLaneExtentPx(b, xPx)`, `stageLaneTrack(...)` — used by both the
  single-project view and Hawk-eye, so they can't drift apart.
- `stageLaneBlocks()` keeps the parallel-project rules (started once the
  planned start passes, done at 100% on the same-named milestone) for
  `parallelStages` and unstaged projects; every other project uses its
  reported `p.stage` for done/current/future. Lanes sit on `stagePlan`
  dates; a done/current stage with no plan entry falls back to its
  recorded segment, and a done stage whose recorded finish differs from
  the plan adds "· finished <date>" to its caption (e.g. EMM's UAT).
  A future stage whose planned window has already passed gets the red
  "plan passed, not yet reported started" style the legend already
  described.
- Replaced and removed: `buildHawkeyePlanActualBlocks()`,
  `hawkeyeBlockCaption()`, `HAWKEYE_LABEL_WIDTH`, and all the old
  `.hawkeye-row*` / `.hawkeye-stage-block*` / `.hawkeye-stage-caption` /
  `.hawkeye-legend*` CSS. New: `.hawkeye-lanes*`, `.hawkeye-project*`,
  and `.stagegantt-track.is-compact` (72px lanes, one caption line, so
  more projects fit per screen than the single-project view's two-tier
  wrap). The Quarter/Month zoom toggle stays.
- Clicking a stage block opens that stage's detail; clicking a project
  header opens the project's Stage-gate tab.

Verified in headless Chrome: 10 project groups, 45 lanes; opening myBKY
2A from its header shows the same 7 lanes and captions as before the
refactor.

**Stage-gate tab is a step ladder for every project (2026-11-04).** Per
explicit request, with the cramped single-row chart (MyBKY Phase 1) next
to myBKY 2A's lane chart: *"I want to see this in a step ladder UI
downwards - so its easier to view like the second image."*
`buildStageGateTimeline()` now always renders `buildParallelStageGateTimeline()`
— one lane per stage, stacked downward on the shared date axis — instead
of the single-row layout that shifted overlapping stages sideways and
stacked their captions on top of each other. `.stagegantt-scroll` scrolls
horizontally again so a long plan isn't compressed into the panel.
myBKY 2A is unchanged; it was already on this layout.

## Tab 4 — Status History (live)

A flat, chronological feed that merges **two kinds of events** across the
whole portfolio, newest first:

1. **Status changes** — every time a project moved between **On Track → At
   Risk / Delay → Critical → Non-Recoverable** (in either direction). Each
   row shows the date, the from → to status pills, the project name (click
   to jump into its full detail view), what stage/progress the project was
   tracking at when it happened, and whatever context was captured that
   moment — the reason for the change (required for any downgrade — see
   below), delay note, days delayed, or current phase.
2. **Schedule shifts** — every time a go-live or milestone date moved (e.g.
   because of a CR), shown as a "📅 \<label\> moved" row with the old date →
   new date and the delta in days (late/early).

Filter to a single project with the global Project filter above the tabs to
get that project's full story in one place — every status change, every
delay, every timeline shift, and the why, in order. This answers "when did
SPM go red, and why?" and "how did this project's go-live end up slipping?"
without digging through every project's individual change log. Built from
`history.json` snapshots, so it fills in automatically as weekly updates get
ingested; the same status-change is also highlighted (as colored pills)
inside each project's own week-over-week change log in its detail view, and
the same schedule shifts also drive the per-project schedule timeline there.

## Tab 5 — Dependencies (live)

Every dependency across every project, plus **when it's actually needed by**
and **how urgent it is** — the goal is a team like DevOps being able to tell
at a glance whether something is due today, this week, next week, or has
already slipped past its date, without reading every project card.

The tab has three layers, top to bottom:

- **KPI row (four cards)** — aligned to the leadership rollup mockups, computed
  from real project/dependency data (respecting global and Dependencies-tab
  filters):
  - **Active Projects** — distinct projects with at least one open dependency
    in view; subtext is how many distinct owning teams those deps span.
  - **Blocked Stages** — count of in-scope projects whose **current** pipeline
    stage is over SLA (`stageFlagLevel` → breach), same definition as the Grid
    tab’s “Stages Over SLA”.
  - **Cumulative Delay** — sum of `cumulativeStageOverageDays()` across those
    projects (summed SLA overage across all stages lived so far).
  - **In Rollout / Hypercare** — projects in **Rollout** or **Hypercare**
    (post-UAT/VAPT), among projects with open deps in scope.
- **Rollup pivot table**, toggled **By Project** or **By Team**, with header
  controls:
  - **Cycle** — optional filter by **calendar year** of each dependency’s
    `dueBy` (`FY 2026`, etc., derived from dates in the data). Dependencies
    with no `dueBy` stay visible regardless of cycle.
  - **Compact** — toggles denser pivot row height/font (`.deps-pivot-wrap.is-compact`).
  - **Export** — downloads a CSV of the current pivot (grouping, cycle, and
    global filters applied).

  (A separate **Portfolio** narrow-to-one-project dropdown used to sit here
  too — removed since it just duplicated the page-level **Project** filter
  in the global filter bar, which already applies to this tab like every
  other. One less control, same result.)
  Columns: **Project** + **Team** (order swaps with the toggle), **Total**, **By
  Priority** (Critical/High/Medium/Low), **By Due Window** (Overdue, Today,
  Tomorrow, This Week, Next Week, This Month, Next Month). Overdue is a seventh
  window column so past-due items are not hidden when the mockup’s six forward
  buckets are used. Dependencies with **no date** count toward row **Total**
  only (not toward a due-window column). Each primary group lists secondary
  rows, then a **Total · …** subtotal row. **Click any non-zero count** to open
  a modal list of matching dependencies (project, team, description, priority,
  due date, escalated flag).
- **Detail cards**, still grouped by owning team. Priority and needed-by badges
  use the same due-window buckets as the pivot. **🚨 Escalated** when flagged on
  the weekly form. Missing mitigation still flagged in amber.

Use the global Project/PM/Team filter to narrow any of this; click a project
name on a detail card to open its full detail view.

Needed-by date, priority, escalated-to-leadership, and resolved status are
optional per-dependency fields on the weekly-update issue form (`Dependency
needed by (date)` / `Dependency priority` / `Dependency escalated to
leadership?` / `Dependency resolved?`, one line each, same order as open
`Dependencies`) — see the `dependencies` object array in the Data model
section below. **New** dependencies mid-week go through the **Add a Dependency**
issue form (`.github/ISSUE_TEMPLATE/new-dependency.yml`); the bot assigns a
stable `DEP-*` id. Older dependencies with no date/priority/escalated flag
recorded just show "No Date" / default to "Medium" / no escalated badge
rather than breaking the rollup. Resolved dependencies are hidden from this
tab but kept on the project for history.

To change, escalate, or resolve ONE already-tracked dependency without
retyping the whole open-dependencies list, use the **Update / Resolve a
Dependency** issue form (`.github/ISSUE_TEMPLATE/update-dependency.yml`),
targeted by a dependency's `DEP-*` id. On the project detail view, each
dependency row shows its id plus **✎ Update / 🚨 Escalate (or ✓ Un-escalate) /
✓ Resolve** quick-action links that open this form pre-filled with the
project and dependency id already set — the "Resolve"/"Escalate" links also
pre-select the matching dropdown option so a single click on the dashboard
gets you straight to "submit" on GitHub. Any field left blank/"No change"
on the form keeps that field as-is; only the fields you actually fill in
get changed.

**Click anywhere on a dependency or risk/blocker row** (in a project's full
detail view — not on the ✎/🚨/✓ action links themselves, which handle their
own click) **to open an item detail modal** with every field, including ones
that don't fit in the inline row: for dependencies, that's team, priority,
due date, escalated status, and resolved status; for risks (which don't
carry those structured fields — team/priority/ETA are usually embedded in
the free-text description instead), it's just the full description,
mitigation plan, and resolved status. The modal reuses the same quick-action
links as the inline row for dependencies with a stable id.

**Due date surfaced inline on each dependency row (2026-11-03).** A user
looking at the project detail view's Dependencies section asked to "see
the dependency and risk due date on this view in the row" without having
to open the item detail modal for it. For dependencies, this was already
tracked (`dep.dueBy`) and already had a ready-made badge component — the
exact same `dueWindow`/`.deps-badge-due` pill used in the cross-project
Dependencies rollup (overdue/today/this-week in red or amber, further out
muted, italic "No date set" when nothing's on record) — so it's reused
as-is, right next to the team tag on each row. **Risks got asked about
too, but intentionally weren't changed**: unlike dependencies, risks have
no structured due-date field at all — any ETA/due date on a risk today
is just free text buried in its description (see the note two paragraphs
up). Adding a real one would mean a new field across `data.json`,
`scripts/ingest.py`, and the `new-risk.yml`/`update-risk.yml` issue
templates, not just a dashboard change — left as a separate follow-up
rather than bundled in here.

Week-over-week history for an individual project (progress-over-time chart,
a **schedule timeline** tracking every time the go-live or next-milestone
date moved — e.g. from a CR — with the date it happened, plain-English
change log, and full feedback history) lives inside that project's full
detail view — click any project card to open it. If time was pulled back
IN this week, a green **"Time saved"** block shows up there with how many
days ahead of plan that put the team and what specifically was done to
save it. If the project is cutting/deferring scope to hold the date, or is
live/in production but not fully closed out, a **"Fast-follow items
(planned or remaining)"** block shows up there listing what's been
deferred — a card badge (✂️ scope cut / N fast-follow) flags this at a
glance so nothing gets forgotten once the project launches.

Each row in the **"Week-over-week changes"** log shows what changed that
week (progress/phase/stage/status). **Weekly Status** (Completed / In
progress / Next plan) sits above that log (2026-11-04) — the current
week's cards are the first thing in the tab, and clicking a row rewinds
those same cards to that week. A pill shows which week is being displayed
("Showing current data" or "Showing snapshot as of ..."). Defaults to the
latest week. Dependencies and risks stay on the Dependencies & Risks tab;
they are always current, not historical. (Weekly Status detail is captured
going forward from each weekly update; older snapshots recorded before
this existed will say so instead of showing stale/empty data.)

**TL;DR fallback for weeks with no field delta (2026-11-03).** Plenty of
weeks have nothing for the row above to show — progress/delay/phase/
stage/status all held steady — even though that week's "Weekly Status"
notes (completed/in progress/next plan, same data the Weekly Status
cards above the changelog show in full) are genuinely not empty. A user
pointed at that blank space and asked for "high level info from the
notes below - like a tl;dr" there instead. Added `weeklyChangelogTldr()`:
picks the first item from whichever of that week's `completed`/
`inProgress`/`nextPlan` lists are non-empty (Completed → In progress →
Next priority order) and joins them into one italic, muted line — shown
*only* on a row that would otherwise be genuinely blank (a row that
already has a real progress/phase/etc. change isn't missing anything, so
it's left alone rather than showing two overlapping summaries). Verified
headlessly across all 10 visible projects: zero changelog rows render
with an empty body afterward (was common before — e.g. `Pledge - 1.x`
had 4 of its 8 rows blank).

**Time saved** is tracked the same way as delay: it's a per-week value
(`timeSavedDays`/`timeSavedNote`), not a diff, so it shows up everywhere the
delay does — a "Time saved: -N days" row on the card and detail facts
(green, mirrors the "Delay" row), an entry in the project's own **Schedule
timeline / Date change log**, and as a green "⏱ Time saved" row in the
**Status History** tab (Tab 4) alongside status transitions and date
shifts, every week it's reported.

### Escalated to leadership (bottom of this tab)

Below the Detail cards, a separate **"🚨 Escalated to leadership"** section
(formerly its own standalone tab — merged in here so a dependency and its
escalation status live in one place) rolls up every current escalation to
leadership across every project — the go-to view for walking through the
weekly review meeting. Grouped by project (with owner and status), newest
asks first within each group. Its own metrics row shows total escalations
and how many projects have one open. A **"📋 Copy summary to share"** button
copies a plain-text, ready-to-paste summary (grouped by project, dated as of
the current data) to the clipboard so it's easy to drop into Slack/email/
meeting notes. These project-level escalations are a separate concept from a
*dependency's* own `escalated` flag (the 🚨 badge on individual dependency
rows above) — this section is specifically things that need a leadership
decision, unblock, or heads-up, independent of whether they're tied to a
tracked dependency.

An escalation also shows up (in red) on the project's card as a
**"🚨 N escalated"** badge, and inside the project detail view's snapshot
sections (so clicking a past week in "Week-over-week changes" shows what
was escalated that week, too). PMs add these via the **"Escalations to
leadership this week"** field on the weekly update form — unlike most
fields, leaving it blank clears it (it means "nothing to escalate this
week"), it doesn't carry last week's escalation forward.

## Tab 6 — Team Performance (skeleton only)

Placeholder tab for engineering execution metrics (PR velocity, review
turnaround, commit activity, deploy cadence) once we wire up GitHub data per
project repo. Nothing is connected yet — it's there so the layout and nav
don't need to change when that's ready.

## How PMs submit their weekly update

No more editing JSON by hand. Each PM opens a **GitHub Issue** using the
"Weekly Project Update" template, from the repo's Issues tab. (The
dashboard's own **"Submit weekly update"** button was removed 2026-10-16
per explicit request — *"remove all the buttons for weekly updates. Except
for feedback and risks and dependencies and escalations"* — the
`pm-weekly-update` skill below is the dashboard-side path now; the issue
form still exists and still works if you'd rather file it by hand or you're
not using the skill.) Leave any field blank to keep last week's value for
that field.

The moment the issue is opened, a bot comments with any **open follow-ups**
for that project from previous meetings (see below) — so the PM sees "hey,
Swami asked about hypercare tickets last week" before they even finish
filling out the form.

A scheduled GitHub Action (`.github/workflows/ingest.yml`, weekdays at noon
UTC — adjust the cron to your meeting cadence, or just run it manually from
the Actions tab) reads all open "weekly-update", "new-dependency", and "new-risk" issues, merges them into
`data.json`, snapshots the result into `history.json`, and **closes each
issue** with a confirmation comment. You can also trigger it on demand via
`workflow_dispatch` right before a meeting if someone submitted late.

### Status downgrades require a reason

If a submission moves a project to a **worse** status than last week
(On Track → At Risk, At Risk → Critical, anything → Non-Recoverable — using
the rank On Track < At Risk < Critical < Non-Recoverable) and the **"Reason
for status change"** field is blank, `ingest.py` does **not** merge it. It
instead leaves the issue open, labels it `needs-reason`, and comments asking
the PM to edit the issue and add the reason. The next scheduled (or manual)
run automatically picks it back up once the reason is filled in — no reason
is ever silently dropped. Once merged, the reason shows up with its date on
the **Status History** tab and is highlighted (amber) if it's ever missing.

### Alternative: the `pm-weekly-update` Q&A skill (2026-10-16)

A user asked: *"I need to create a skill that is used like a Q and A that
will allow PMs to fill in all the details. They invoke the skill and talk
with it to add alll the data week over week"* — clarified to be: a
project skill usable from **both Cursor and Claude** ("do A but it can be
used with claude or cursor"), covering **every** field including the newer
ones the issue form doesn't have yet ("yes cover it all" —
`changeRequests`, `decisions`, `goLiveChecklist`, `raidLog`, `features`,
`milestones`, `delayItemLog`), and writing straight into the dashboard
rather than filing an issue and waiting for the scheduled bot ("it should
just load all the data into the dashboard").

Lives at `.cursor/skills/pm-weekly-update/` (`SKILL.md` + `reference.md`),
with `.claude/skills/pm-weekly-update` symlinked to it so either tool
discovers the same content — one canonical copy, no drift. The skill
interviews the PM field-by-field (same labels/order/conditional-required
rules as the issue form above, including the same status-downgrade-needs-
a-reason gate), then writes a `fields.json` and runs
`scripts/apply_weekly_update_direct.py --fields ...`, a new script that
calls `ingest.py`'s own `apply_weekly_update()`/`snapshot_history()`
unchanged for every core field (so the merge/validation logic lives in
exactly one place, not duplicated), and adds `upsert_by_id()` /
`upsert_by_key()` helpers for the six extended fields — entries with a
matching `id` (or `item`/`name`/`sprint`+`feature` key, for the three
fields that aren't id-based) are merged in place; entries without one are
appended with a freshly minted id. This updates `data.json`/`history.json`
immediately — no issue, no bot run, no waiting for the next scheduled
ingest — but the PM still needs to `git pull` first and commit/push the
result afterward, since the scheduled bot commits independently and can
otherwise race a direct write to the same file (see `scripts/
apply_weekly_update_direct.py`'s docstring and the skill's own
"before you start" step).

## Adding a dependency mid-week

When a new cross-team blocker comes up between weekly cycles, open a **Add a
Dependency** issue (repo Issues → New issue → that template). Pick the
project, describe the dependency, owning team, optional needed-by date /
priority / mitigation, and whether it's already escalated. The same ingest
Action picks up open issues labeled `new-dependency`, appends one object to
that project's `dependencies` array with the next `DEP-*` id, and closes the
issue. Edit or resolve it later on the normal weekly update (list every
**open** dependency there, same one-line-per-field order as before) — or use
the single-dependency update form described next.

## Updating, escalating, or resolving one dependency

To change a single already-tracked dependency without retyping the whole
open-dependencies list on the weekly form, open an **Update / Resolve a
Dependency** issue (repo Issues → New issue → that template, or use the
**✎ Update / 🚨 Escalate / ✓ Resolve** links next to each dependency on a
project's detail view — these pre-fill the project and dependency id for
you). Give the project and the dependency's `DEP-*` id, then fill in only
whichever of "Resolve this dependency?", "Escalated to leadership?", or the
updated description/team/mitigation/due date/priority fields you want to
change — leave the rest on "No change"/blank. The ingest run picks up open
issues labeled `update-dependency`, finds that one dependency by id on the
named project, applies only the fields you set, and closes the issue.

## Reporting a risk mid-week

When a new risk or blocker comes up between weekly cycles, open a **Report a
Risk** issue (repo Issues → New issue → that template). Pick the project,
describe the risk, and optionally add a mitigation plan. The same ingest
Action picks up open issues labeled `new-risk`, appends one object to
that project's `risks` array with the next `RISK-*` id, and closes the
issue. Edit or clear it later on the normal weekly update (list every
**open** risk there, same one-line-per-field order as before).

From a project's **full detail view**, the Dependencies and Risks /
blockers sections each have a **Notes from the call** box under the list
(2026-11-04). Type during the call; it stays in this browser until someone
cleans it into the real list. The GitHub issue forms above are still how a
risk or dependency becomes a permanent row.

## How live meeting feedback works

Click **"📝 Add feedback"** in the header (or "Add feedback" on a specific
project's card) to log something raised in the meeting — e.g. "Swami asked
where are the tickets for the hypercare project." That opens a small
in-dashboard form; submitting it opens a pre-filled GitHub issue
("Meeting Feedback / Takeaway" template) for you to send — no backend, no
login for the dashboard itself, just a one-click handoff to GitHub.

The same scheduled Action ingests open "feedback" issues into `notes.json`
as **open follow-ups**, tied to a project. They show up as a badge on that
project's card, in the Week-over-Week feedback history, and — most
importantly — as a reminder comment the next time that PM opens a weekly
update issue for the same project. Once ingested, the follow-up issue is
closed automatically; it stays "open" in `notes.json` until it's resolved
(see below).

**Note:** this means every PM (and anyone logging feedback) needs a GitHub
account with access to open issues on this repo. That's the trade-off for
zero custom backend/hosting.

### Closing out a follow-up

Every open follow-up — in the "Open follow-ups" block and in the Week-over-Week
**Feedback history** list — has a **"✓ Resolve"** button. Clicking it is
instant: no GitHub tab, no form. It drops off the open list and the "Open
Follow-ups" count right away. Under the hood the note itself is left
completely untouched in `notes.json` — the resolve is tracked as a
local-only override in that browser's `localStorage`. If you resolved
something by mistake, an **"↺ Undo"** link puts it back in the open list.

Because it's local-only by default, it won't show as resolved for someone
else viewing the dashboard in a different browser, and a fresh deploy/clear
of `localStorage` would bring it back. Once you resolve something locally,
a **"Sync to GitHub ↗"** link appears next to it in the Feedback history —
clicking that opens a pre-filled GitHub issue ("Resolve a Follow-up"
template); the same scheduled Action picks up open "resolve-feedback" issues
and flips that note's `status` from `"open"` to `"resolved"` in `notes.json`
for real (never deleted — `resolvedAt`/`resolvedBy`/`resolutionNote` get
added), so it's permanent, in git, and visible to everyone. The full history
(open + resolved, local or synced) is always visible in a project's Feedback
history.

## Data model

Everything lives in three files:

- **`data.json`** — current live state, one object per project in the
  `projects` array, plus a top-level `stageSlaDays` object (SLA, in calendar
  days, per pipeline stage — used for the Grid tab and Stage-gate timeline).
- **`history.json`** — one snapshot per `asOf` date, keyed by date, used by
  the Week-over-Week tab and to reconstruct each project's stage-gate
  timeline (how long it's spent in each stage).
- **`notes.json`** — flat array of feedback/follow-up entries, each tied to
  a `projectId`, with `status: "open" | "resolved"`. Resolved entries also
  carry `resolvedAt`, `resolvedBy`, `resolutionNote`, and `resolvedVia`
  (the resolving issue's URL) — nothing is ever deleted, just flipped.

`data.json` project shape:

```json
{
  "id": "webnext",
  "name": "WebNext",
  "owner": "Jeet Savani",
  "status": "green",        // "green" (On Track) | "amber" (At Risk) | "red" (Critical) | "black" (Non-Recoverable)
  "statusChangeReason": "", // only set the week status actually got worse — required by ingest.py
                             // for any On Track→At Risk / →Critical / →Non-Recoverable style downgrade;
                             // shown on the Status History tab, cleared once the status stops changing
  "progress": 80,             // 0-100, your best call on % complete
  "stage": "Requirements",    // canonical pipeline stage — drives the Pipeline stages
                               // board; one of Proposal | Requirements | Tech. Design |
                               // Estimate & Planning | Development | UAT | VAPT |
                               // Rollout | Hypercare
  "phase": "Requirements Finalization",
  "nextMilestone": { "name": "Requirements Finalization", "date": "2026-08-21" },
  "goLive": "2026-09-25",     // current planned go-live, or null if not yet set
  "originalGoLive": "2026-09-21", // baseline date, set once and preserved across
                                   // slips so the changelog can show the delta
  "recoveryNote": "",          // OPTIONAL (2026-11-04) — PM's free-text note on how the team
                                  // caught up despite per-stage slips, shown under the Stage
                                  // Dates table only when delayDays === 0 (see
                                  // buildRecoveryNote() in app.js). Also writable live from the
                                  // UI into localStorage (baps-ndc-recovery-note:<projectId>);
                                  // this field is the permanent, shared version of that note.
  "delayDays": 0,              // 0 if on schedule, positive integer if late
  "delayNote": "No delay reported",
  "delayImpact": "",           // required in the form whenever delayDays > 0
  "delayMitigation": ["..."],  // one per line — what's being done to recover the delay
  "delayTradeoffs": "",        // any scope/resource/date trade-offs made because of the delay
  "timeSavedDays": 0,          // positive integer if the team pulled time back IN this week
  "timeSavedNote": ["..."],    // one per line — what specifically was done to save that time;
                                // required in the form whenever timeSavedDays > 0
  "stageDatesFromPlan": false, // true → Stage-gate timeline / Hawk-eye plot every reached stage from
                                // stagePlan's latest dates instead of weekly-snapshot reconstruction
  "scheduleLog": [],           // optional hand-curated Date change log — replaces the snapshot-diff
                                // version: [{date, label, from, to, stage?, deltaDays?, reason?}]
  "hotfixPlan": null,          // optional {title, rows:[{stage, plannedStart, actualStart, plannedEnd,
                                // actualEnd, delayDays, note}]} — table under the Schedule timeline
  "postProdBugs": null,        // optional {summary, groups:[{title, metrics:[{label, num, tone?}], note}]}
                                // — "Post-prod bugs" section on the Dependencies & Risks tab
  "postReleaseIssues": [],     // optional production issues [{title, summary, rca, reportedBy, status}]
                                // — "Post-Release Issues & RCA" table inside Post-prod bugs (Dependencies & Risks tab)
  "scheduleScope": "",         // optional qualifier shown after the Status line, e.g. "hotfix" →
                                // "On schedule (hotfix)" / "+4 days (hotfix)"; set by hand in data.json
  "scopeReduced": false,       // true if scope is being cut/deferred this week to hold the go-live
                                // date — flags a "✂️ scope cut" badge on the card; what's being
                                // deferred should be listed in fastFollowItems below
  "dependencies": [                 // id-based objects (ingest migrates legacy parallel arrays on load)
    {
      "id": "DEP-101",              // SYSTEM-MANAGED — minted from dependencySeq (starts at 100+)
      "text": "Waiting on SSO team for prod credentials",
      "team": "SSO Team",           // owning team(s) — drives Team filter + card grouping
      "mitigation": "Escalated to SSO lead 9/20",
      "dueBy": "2026-10-05",        // "" if no hard date; invalid dates dropped at ingest
      "priority": "High",           // Critical | High | Medium | Low
      "escalated": false,           // per-dependency leadership escalation (🚨 badge on Tab 5)
      "resolved": false,            // true = hidden from Dependencies tab, kept for history
      "stage": "UAT"                // OPTIONAL (2026-11-04) — any PIPELINE_STAGES name. When set,
                                     // clicking this row opens that stage's detail popup
                                     // (openStageDetail) instead of this item's own detail modal
                                     // (openItemDetail) — see dependencyListItems() in app.js
    }
  ],
  "dependencySeq": 101,             // SYSTEM-MANAGED — counter for next DEP-* id (like delayLogSeq)
  "sprintStatus": {
    "completed": ["..."],
    "inProgress": ["..."],
    "nextPlan": ["..."]
  },
  "risks": [                        // id-based objects (ingest migrates legacy parallel arrays on load)
    {
      "id": "RISK-101",             // SYSTEM-MANAGED — minted from riskSeq (starts at 100+)
      "text": "Security re-verification may miss UAT window",
      "mitigation": "Escalated to security lead — ~1 week slip if missed",
      "resolved": false,            // true = hidden from risk counts/detail, kept for history
      "stage": "UAT"                // OPTIONAL (2026-11-04) — same as dependencies' `stage` above
    }
  ],
  "riskSeq": 101,                   // SYSTEM-MANAGED — counter for next RISK-* id
  "fastFollowItems": ["..."],  // one per line — scope being deferred (see scopeReduced above) and/or
                                // remaining work to fully close out a live/in-production project;
                                // shows a badge on the card and a block in the detail view so it's
                                // tracked and doesn't get forgotten once the project launches
  "escalations": ["..."],      // one per line — things needing a leadership decision/unblock THIS week.
                                // Unlike other fields, a blank submission CLEARS this (it isn't "unchanged"
                                // like most fields — it means nothing to escalate this week). Drives the
                                // "Escalated to leadership" section at the bottom of the Dependencies
                                // tab (Tab 5), the card's "🚨 N escalated" badge, and the
                                // detail view's escalations block.
  "milestones": [              // REVIVED (2026-10-15) — originally fed a per-project mini Gantt in
                                // the Schedule tab (`buildSingleProjectGantt()`), removed 2026-09-30
                                // per explicit request; the field itself was marked "left in as-is
                                // for later" at the time, but had actually never been added to any
                                // project's real data until now. Now feeds the header's "Weekly
                                // status report" summary's "Upcoming milestones" row (top 2, date >=
                                // today) and the Schedule tab's "Milestones" section (full list,
                                // `id="milestones-section"`). `status` is one of the same
                                // green/amber/red/black values as a project's own `status`.
                                // (Hawk-eye/Tab 3 plots pipeline stages instead, built entirely from
                                // history — never reads this field.)
    { "name": "Requirements sign-off", "date": "2026-08-01", "status": "green" }
  ],
  "stagePlan": {                // OPTIONAL — per-stage planned dates, keyed by pipeline stage name.
                                 // Only the CURRENT stage gets written to on a given weekly update
                                 // (see "Current stage — planned start/completion date" on the form);
                                 // once a project moves to the next stage, this stage's entry is
                                 // frozen and its history lives on in history.json snapshots. Feeds
                                 // the stage detail modal's Overview (planned vs actual + variance)
                                 // and Date History (revision log, diffed across history.json) tabs.
    "Development": {
      "initialStart": "2026-01-05",  // locked the first time a start date is submitted for this stage
      "initialEnd": "2026-01-20",    // locked the first time an end date is submitted for this stage
      "latestStart": "2026-01-05",   // moves every time a later submission changes it
      "latestEnd": "2026-01-28"      // moves every time a later submission changes it
    }
  },
  "delayLog": [                 // OPTIONAL, append-only (unlike every other array field, which is
                                 // wholesale-replaced on submit) — every individual delay incident
                                 // ever logged, across every stage, accumulated week over week from
                                 // the "Delay log entries (this week)" field. Feeds the stage detail
                                 // modal's Delay Analysis (by team/member/reason) and Delay Log
                                 // (searchable/sortable table) tabs — both filtered to `stage`.
                                 // Also feeds the detail view's **Delay** tab's "Delay attribution
                                 // (all stages)" and "Delay log entries (all stages)" sections
                                 // (2026-10-15) — same two renderers, called unfiltered instead of
                                 // filtered to one stage.
    { "id": "DL-101", "date": "2026-01-10", "stage": "Development", "reason": "Review defects resolution", "team": "Team2", "member": "V. Mehta", "days": 2 }
  ],
  "changeRequests": [            // OPTIONAL (2026-10-15) — structured Change Request Log (Change &
                                  // Decisions tab). Only entries that have moved off "TBD" need to be
                                  // added; nothing here is auto-generated.
    {
      "id": "CR-1",
      "title": "Rooming Validation Enhancements",
      "description": "...",
      "submittedDate": "2026-06-09",
      "by": "Aksharbhai",
      "actionItem": "Review requirements, assess effort, obtain CR approval",
      "approvalStatus": "Approved for current phase",  // free text; "approved"/"resolved"/"closed" is
                                                          // approved, anything else shows in red as
                                                          // "Pending approval from someone"
      "approvedBy": "Aksharbhai",    // REQUIRED once approved (2026-11-23): shown on the CR row and popup
      "approvedDate": "2026-06-12",  // REQUIRED once approved: YYYY-MM-DD. The weekly-update script
                                      // refuses an approved CR that is missing either one.
      "impact": "Go-Live date impacted by 10 days",
      "attachments": [               // OPTIONAL: links only (Drive, Jira, Confluence), never uploaded files.
        { "name": "CR approval email", "url": "https://drive.google.com/...", "addedDate": "2026-06-12" }
      ]
    }
  ],
  "decisions": [                 // OPTIONAL (2026-10-15) — structured Decision Log (Change &
                                  // Decisions tab). Distinct from Dependencies/Risks: a decision is a
                                  // closed-door call that was made, not an open item being resolved.
    { "id": "DEC-1", "decision": "Go-Live Date Extension by 1 Month", "description": "...", "dateTaken": "2026-04-09", "by": "Aksharbhai Patel" }
  ],
  "goLiveChecklist": [           // CURRENTLY UNUSED (2026-11-04) — fed the Stage-gate tab's
                                  // "Go-Live readiness" checklist (`buildGoLiveChecklist()`),
                                  // removed for all projects per explicit request. Following this
                                  // file's `milestones`/`features`-field precedent, left here
                                  // unused rather than deleted in case it's revived later.
    { "item": "System Integration Testing (SIT)", "status": "Complete", "notes": "" } // status: "Not started" | "In progress" | "Complete"
  ],
  "delayItemLog": [              // OPTIONAL (2026-10-15) — the detail view's **Delay** tab's
                                  // "Reported delay log" section (moved there from the Schedule tab
                                  // the same day it was added). NOT the same field as `delayLog`
                                  // above (different shape, different feature — see the "near-miss"
                                  // note in Tab 1's writeup for why these are two separate fields
                                  // even though both are "delay logs"). This one is the
                                  // narrative/root-cause/ownership version, modeled on the
                                  // slide-deck's own Delay Log table.
    {
      "id": "DL-ITEM-1",
      "delayedItem": "Web UI/UX Readiness",
      "description": "...",
      "reportedDate": "2026-03-26",
      "impactedPhase": "Development",
      "impact": "Lost 3 weeks",            // free text (Time/Cost/Scope impact)
      "rootCause": "Vendor onboarding delays",
      "responsible": "Satish Buddhadev",
      "actionItem": "Cancel vendor contract",
      "actionTaken": "Proceeded with internal design team",
      "status": "Closed",                  // free text; "closed"/"resolved" (case-insensitive) renders green
      "closureRemarks": "Go-Live date extended from 07/31 to 08/28/2026"
    }
  ],
  "features": [                  // OPTIONAL (2026-10-15) — CURRENTLY UNUSED, same day it was added
                                  // (2026-10-15): fed a "Features" tab/feature-sprint tracker that
                                  // was built, reviewed, and then explicitly removed before
                                  // approval ("dont know if we need features"). Following this
                                  // file's `milestones`-field precedent, left here unused rather
                                  // than deleted — `buildFeatureTracker()`/`buildFeatureKpis()` in
                                  // app.js are similarly kept, just no longer wired to a tab — in
                                  // case the feature is revived later. Was the most granular view in
                                  // the dashboard (every feature/capability as its own row, not one
                                  // project-level status); its Change Request KPI was never a
                                  // separate field — it read `changeRequests.length` live.
    {
      "sprint": 1,
      "type": "Web",             // free text, shown as-is (e.g. "Web", "Mobile", "Web/Mob.")
      "feature": "Login & Profile Management",
      "status": "Done",          // "Done" | "In Progress" | "Partially Done" | "Excluded" | "Blocked" | "Upcoming"
      "notes": "Read-only profile for now; full profile mgmt in Phase 3",
      "plannedDate": "2026-04-20",
      "actualDate": "2026-04-24",
      "delayReason": "Design delay (4 days)"
    }
  ],
  "raidLog": [                   // OPTIONAL (2026-10-15) — Dependencies & Risks tab's "RAID Log"
                                  // section: Risks, Assumptions, Issues, Dependencies consolidated
                                  // into one log (slide 18). Distinct from `risks`/`dependencies`/
                                  // `escalations` above (different shape, different section) — this
                                  // is the only place "Assumption"-type entries can be tracked.
                                  // `type` is one of RAID_TYPES in app.js: "Risk" | "Assumption" |
                                  // "Issue" | "Dependency" — not in the deck's own sample table,
                                  // added so each row's RAID letter is actually distinguishable.
    {
      "id": "RAID-1",
      "type": "Issue",
      "item": "QA tasks getting delayed due to unavailability of QA resource",
      "description": "QA task on hold due to QA resource not yet finalized, delaying requirement understanding and test case design",
      "reportedDate": "2026-03-24",
      "actionItem": "Kishanbhai to conduct QA interviews this week; onboard QA resource from 1-Apr-26; resume requirement understanding and test case design immediately after onboarding",
      "targetedCompletionDate": "2026-04-03",
      "responsible": "Nimeshbhai / Kishanbhai",
      "status": "Resolved",             // free text; "closed"/"resolved" (case-insensitive) renders green
      "closureRemarks": "QA resouce onboarded on project from 06/04/2026"
    }
  ],
  "delayLogSeq": 101             // SYSTEM-MANAGED — running counter scripts/ingest.py uses to mint
                                  // each new delayLog entry's sequential "DL-NNN" id. Don't hand-edit.
}
```

Risks are a single **array of objects** with stable `RISK-*` ids (same pattern
as dependencies). PMs add brand-new risks anytime via the **Report a Risk**
issue form; the scheduled ingest appends one object and bumps `riskSeq`. On the
weekly update, list every **open** risk (one line per field, same order as
before) — rows keep their ids by line position (or an optional `RISK-101 |`
prefix). Omitting a row from the re-submitted list sets `resolved: true`
without deleting history. Partial weekly updates (e.g. only re-submitting
mitigation lines) still apply by index to open risks.
Dependencies are a single **array of objects** with stable `DEP-*` ids. PMs add
brand-new dependencies anytime via the **Add a Dependency** issue form; the
scheduled ingest appends one object and bumps `dependencySeq`. To change,
escalate, or resolve just ONE existing dependency by id (without retyping the
whole list), use the **Update / Resolve a Dependency** issue form instead —
the project detail view's per-dependency **✎ Update / 🚨 Escalate / ✓ Resolve**
links open it pre-filled. On the weekly update, list every **open** dependency
(one line per field, same order as before) — rows keep their ids by line
position (or an optional `DEP-101 |` prefix). Omitting a row or marking
**Dependency resolved?** = Yes sets `resolved: true` without deleting history.
Partial weekly updates (e.g. only re-submitting mitigation lines) still apply
by index to open dependencies.
`scripts/ingest.py` transparently upgrades legacy five-array projects when it
runs, so old open issues and stale `data.json` shapes stay safe. The dashboard
flags any risk or open dependency that's missing its team label / mitigation /
impact in amber. The Dependencies tab reads `team`, `dueBy`, `priority`, and
`escalated` on each unresolved object for rollups and cards.
Meeting feedback issues also carry an optional `mitigationImpact` field for
when leadership flags a risk/dependency live in the meeting.

`originalGoLive` is system-managed: `scripts/ingest.py` sets it the first time
a PM submits a go-live date for a project and never overwrites it after that,
so it always reflects the original baseline even as `goLive` moves.
`stagePlan[stage].initialStart`/`initialEnd` follow the exact same
lock-on-first-write pattern, just per-stage instead of once per project — see
`is_valid_iso_date` in `scripts/ingest.py`, which both `goLive` and
`stagePlan` dates run through before being written (a typo'd month/day is
dropped rather than silently corrupting the field, the same fix that came out
of the GMS 1.4 goLive incident, issue #6).

`delayLog` is the one array field that's **appended to, not replaced** on
each submit — every other array field (dependencies, risks, etc.) is
wholesale-overwritten by whatever's in that week's issue, but delay log
entries accumulate indefinitely so the Delay Log/Delay Analysis tabs can show
the full history for a stage, not just this week's. `delayLogSeq` is the
system-managed counter behind each entry's `DL-NNN` id.

Adding a brand-new project: add a matching option to the `project` dropdown
in `.github/ISSUE_TEMPLATE/weekly-update.yml`, `new-dependency.yml`,
`update-dependency.yml`, `new-risk.yml`, and `meeting-feedback.yml`, add the
id/name mapping in
`scripts/lib.py`'s `PROJECT_NAME_TO_ID`, and add the initial project object
to `data.json`. Retiring one: reverse of the above (or just leave it in
`data.json` with no further updates — it'll simply stop moving in the
Week-over-Week view).

## Local preview

```bash
python3 -m http.server 8765
# open http://localhost:8765
```

## Stack

Plain HTML/CSS/JS, no framework, no build step — fast to load, trivial to
host on GitHub Pages, and easy for any PM to edit `data.json` without touching
the app code.

## Roadmap

- [ ] Wire Tab 6 (Team Performance) up to real GitHub data (PRs, reviews,
      commits, deploys) per project repo.
- [x] Hawk-eye (Tab 3) now plots each project's full pipeline-stage history
      built from `history.json` — no per-project `milestones` array needed
      for that anymore. `milestones` is currently unused altogether (its
      only consumer, the detail view's mini Gantt, was removed 2026-09-30)
      — kept in the schema for now in case a future feature wants to
      hand-track sub-milestones within a stage.
- [x] Add a "resolve" action for follow-ups — click "✓ Resolve" on the
      dashboard, which opens a pre-filled "Resolve a Follow-up" GitHub issue
      that the ingestion bot uses to flip `"status"` to `"resolved"` (stays in
      `notes.json`/git history, just drops off the open list).
- [ ] Consider a GitHub Action that auto-resolves a follow-up when the next
      weekly update for that project explicitly references it.
- [x] Per-stage detail modal (click a Stage-gate timeline row) with
      planned-vs-actual dates, a Date History revision log, and delay
      attribution/log tabs, fed by new `stagePlan`/`delayLog` fields on the
      weekly-update form.
- [x] Dependencies tab (Tab 5) now tracks a "needed by" date and a priority
      per dependency, with a by-project / by-team pivot rollup on top of the
      existing team-grouped card board.
