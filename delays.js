/* Delays tab (prototype, 2026-12-07). For stakeholders: where each
 * project is late, by how much, why, what has been logged, and the plan to
 * get back on track.
 *
 * Reads what the PMs already send:
 *   stagePlan        plan vs latest end per stage → weekday slip per stage
 *   originalGoLive   vs goLive → go-live slip (delayDays)
 *   delayNote        what moved
 *   delayImpact      what it costs
 *   delayMitigation  recovery actions (list)
 *   delayTradeoffs   scope given up to hold dates
 *   recoveryNote     recovery status
 *   delayItemLog     the Weekly Status deck's Delay Log rows
 * Optional fields this tab also reads, for PMs to start filling in:
 *   delayItemLog[].category       one of CAUSES below
 *   delayItemLog[].daysLate       weekdays
 *   recoveryPlan[]                { action, owner, due, status }
 * Until a cause is logged, a cause is suggested from the delay text and
 * marked as suggested. */
(function () {
  "use strict";

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WORD = { green: "GREEN", amber: "AMBER", red: "RED", black: "NON-RECOVERABLE" };

  // Columns of the "where" grid. Sub-stages (Dev 2B, UAT Hotfix, Load, …)
  // roll up into the column they belong to.
  const COLUMNS = ["Requirements", "Tech. Design", "Development", "UAT", "VAPT", "Rollout", "Hypercare"];
  function columnFor(stageKey) {
    const s = String(stageKey);
    if (/hypercare/i.test(s)) return "Hypercare";
    if (/go-?live|rollout|pilot/i.test(s)) return "Rollout";
    if (/vapt|load/i.test(s)) return "VAPT";
    if (/uat/i.test(s)) return "UAT";
    if (/tdd|tech/i.test(s)) return "Tech. Design";
    if (/^req/i.test(s)) return "Requirements";
    if (/dev|qa/i.test(s)) return "Development";
    return null;
  }

  // Delay causes, based on common PMO delay registers and Jira-style
  // "blocked by" reasons. Order is the order shown.
  const CAUSES = [
    { id: "scope", label: "Scope change / CRs", re: /\bCRs?\b|change request|scope|added (user )?stor/i },
    { id: "requirements", label: "Requirements clarity", re: /requirement|FRD|BRD|user[- ]story gap|clarif/i },
    { id: "approval", label: "Approval / sign-off", re: /approv|sign[- ]?off|waiting on|pending (business|stakeholder)|decision/i },
    { id: "dependency", label: "Dependency (other team / vendor)", re: /dependen|vendor|third[- ]party|integration|other team|application owner/i },
    { id: "resource", label: "People / availability", re: /leave|availability|resource|bandwidth|team time/i },
    { id: "defects", label: "Defects / rework", re: /bug|defect|rework|issue[s]? found|pilot|post[- ]prod|fix/i },
    { id: "security", label: "Security / VAPT", re: /VAPT|security|pen[- ]?test/i },
    { id: "environment", label: "Environment / infra", re: /environment|infra|server|devops|RAM|deploy/i },
    { id: "estimate", label: "Estimate too short", re: /estimat|underestimat|took longer/i },
  ];
  const CAUSE_BY_ID = Object.fromEntries(CAUSES.map((c) => [c.id, c]));

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function fmt(iso) {
    if (!iso) return "TBD";
    const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
    return String(d).padStart(2, "0") + "-" + MONTHS[m - 1] + "-" + y;
  }
  function plural(n, one, many) {
    return n + " " + (n === 1 ? one : many || one + "s");
  }
  function todayIso() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  // Impact text as bullets, one per line, when it has line breaks
  // (2026-12-15, myBKY 2A); plain text otherwise.
  function impactHtml(text) {
    const t = String(text || "");
    if (!t.includes("\n")) return esc(t);
    return '<ul class="dl-sec-list">' + t.split("\n").map((s) => s.trim()).filter(Boolean).map((s) => "<li>" + esc(s) + "</li>").join("") + "</ul>";
  }

  function causeFromLabel(text) {
    if (!text) return null;
    const t = String(text).toLowerCase();
    return CAUSES.find((c) => c.id === t || c.label.toLowerCase() === t) || null;
  }
  function suggestCauses(text) {
    const t = String(text || "");
    return CAUSES.filter((c) => c.re.test(t));
  }

  // Weekday slip for every stage whose latest end is past its planned end.
  function stageSlips(NDC, p) {
    const plan = p.stagePlan || {};
    return Object.keys(plan)
      .map((stage) => {
        const sp = plan[stage] || {};
        if (!sp.initialEnd || !sp.latestEnd || sp.latestEnd <= sp.initialEnd) return null;
        // `hideFromDelays` (2026-12-15, myBKY 2A): the PM leaves this stage off
        // the Delays tab, e.g. its dates moved with a re-plan but it has not
        // slipped yet, or its slip is already counted in another stage.
        if (sp.hideFromDelays) return null;
        // `delayDays` (2026-12-08, myBKY 2A): the PM's reported slip in weekdays,
        // when it differs from the count between the two dates.
        const days = sp.delayDays > 0 ? sp.delayDays : NDC.businessDaysBetweenIso(sp.initialEnd, sp.latestEnd);
        if (days <= 0) return null;
        // `delayCause` (2026-12-08, myBKY 2A): the PM's own cause text for this
        // slip, shown in the Cause / impact column instead of a suggested cause.
        // `delayLabel` (2026-12-15, myMandir 1B): the name shown for this
        // stage on the Delays tab, e.g. "VAPT (Android)" for the VAPT stage.
        return { stage: sp.delayLabel || stage, column: columnFor(stage), plannedEnd: sp.initialEnd, nowEnd: sp.latestEnd, days, note: sp.delayCause || "", key: stage };
      })
      .filter(Boolean);
  }

  // The stage running now, when it is already past its latest end date.
  function overdueNow(NDC, p, today) {
    const sp = (p.stagePlan || {})[p.stage];
    if (!sp || !sp.latestEnd || p.stageComplete) return null;
    if (sp.latestEnd >= today) return null;
    return { stage: p.stage, latestEnd: sp.latestEnd, days: NDC.businessDaysBetweenIso(sp.latestEnd, today) };
  }

  function projectText(p) {
    return [p.delayNote, p.delayImpact, (p.delayMitigation || []).join(" "), p.delayTradeoffs, p.recoveryNote, p.statusChangeReason]
      .filter(Boolean)
      .join(" ");
  }

  // Cause for one stage slip: a logged delayItemLog category wins, then
  // VAPT for VAPT stages, then what the project's own delay text points to.
  // `stageCauses` (2026-12-08, GMS 1.4) lets a PM confirm a stage's cause
  // directly: { "<stage key>": { category: "<cause id or label>", reason } }.
  function causeForSlip(p, slip, logged) {
    const confirmed = (p.stageCauses || {})[slip.key || slip.stage];
    if (confirmed && causeFromLabel(confirmed.category)) {
      return { cause: causeFromLabel(confirmed.category), suggested: false, reason: confirmed.reason || "" };
    }
    const hit = logged.find((d) => d.category && (d.impactedPhase || "").toLowerCase().indexOf(String(slip.stage).toLowerCase()) !== -1);
    if (hit && causeFromLabel(hit.category)) return { cause: causeFromLabel(hit.category), suggested: false };
    if (slip.column === "VAPT" && /vapt/i.test(slip.stage)) return { cause: CAUSE_BY_ID.security, suggested: true };
    const text = projectText(p);
    const stageWord = String(slip.stage).split(" ")[0];
    const sentences = text.split(/[.;\n]/).filter((s) => s.toLowerCase().indexOf(stageWord.toLowerCase()) !== -1);
    const local = suggestCauses(sentences.join(" ")).filter((c) => c.id !== "security");
    const any = local.length ? local : suggestCauses(text).filter((c) => c.id !== "security");
    return any.length ? { cause: any[0], suggested: true } : { cause: null, suggested: true };
  }

  function buildModel(NDC) {
    const today = todayIso();
    const projects = NDC.visibleProjects().filter((p) => !p.closedOn);
    const rows = projects
      .map((p) => rowFor(NDC, p, today, false))
      .filter(Boolean)
      .sort((a, b) => b.goLiveSlip - a.goLiveSlip || (b.overdue ? b.overdue.days : 0) - (a.overdue ? a.overdue.days : 0) || b.worst - a.worst || a.p.name.localeCompare(b.p.name));
    return { rows, today };
  }

  // One project's delay row. `always` returns a row even with no delays,
  // for the project view's Delays tile.
  function rowFor(NDC, p, today, always) {
    const slips = stageSlips(NDC, p);
    // `delayLogRows` (2026-12-28, SSO V2): delays the PM adds to the Delay log
    // table by hand: [{ stage, plannedEnd, nowEnd, cause }]. Shown in that table
    // only; stage dates, charts and totals still come from the stage plan.
    const extraRows = (p.delayLogRows || []).map((x) => ({ stage: x.stage, plannedEnd: x.plannedEnd, nowEnd: x.nowEnd, days: NDC.businessDaysBetweenIso(x.plannedEnd, x.nowEnd), note: x.cause || "" }));
    const overdue = overdueNow(NDC, p, today);
    const logged = p.delayItemLog || [];
    const goLiveSlip = Math.max(0, p.delayDays || 0);
    if (!always && !slips.length && !overdue && !logged.length && !goLiveSlip) return null;
    slips.forEach((s) => Object.assign(s, causeForSlip(p, s, logged)));
    const byColumn = {};
    slips.forEach((s) => {
      if (!s.column) return;
      const cur = (byColumn[s.column] = byColumn[s.column] || { days: 0, parts: [] });
      cur.days = Math.max(cur.days, s.days);
      cur.parts.push(s);
    });
    const worst = slips.reduce((m, s) => Math.max(m, s.days), 0);
    const openLogged = logged.filter((d) => !/closed|resolved/i.test(d.status || ""));
    const info = NDC.recoveryInfo(p);
    return { extraRows, p, slips, overdue, logged, openLogged, goLiveSlip, byColumn, worst, actions: info.steps, accepted: info.accepted, status: p.status ? NDC.effectiveStatus(p) : null };
  }

  function heat(days) {
    if (days >= 16) return "dl-heat-3";
    if (days >= 6) return "dl-heat-2";
    return "dl-heat-1";
  }

  function kpis(model) {
    const rows = model.rows;
    const late = rows.filter((r) => r.goLiveSlip > 0);
    const lateDays = late.reduce((s, r) => s + r.goLiveSlip, 0);
    const stagesOver = rows.reduce((s, r) => s + r.slips.length, 0);
    const overdueNow = rows.filter((r) => r.overdue).length;
    const noPlan = rows.filter((r) => (r.goLiveSlip > 0 || r.overdue) && !r.actions.length && !r.accepted).length;
    const noCause = rows.filter((r) => r.slips.length && r.slips.every((s) => s.suggested)).length;
    const card = (num, label, sub, tone) =>
      '<div class="dl-kpi ' + tone + '"><b>' + num + "</b><span>" + esc(label) + "</span><em>" + esc(sub) + "</em></div>";
    return (
      '<div class="dl-kpis">' +
      card(late.length, "Projects delayed", lateDays ? lateDays + " weekdays in total" : "none", late.length ? "is-red" : "is-green") +
      card(overdueNow, "Stage running late now", overdueNow ? "past its latest end date" : "none", overdueNow ? "is-red" : "is-green") +
      card(stagesOver, "Stages that slipped", "plan vs latest end", stagesOver ? "is-amber" : "is-green") +
      card(noPlan, "Late, no recovery plan", noPlan ? "PM to add" : "all have one", noPlan ? "is-red" : "is-green") +
      card(noCause, "Cause not logged", noCause ? "suggested until PM confirms" : "all logged", noCause ? "is-amber" : "is-green") +
      "</div>"
    );
  }

  function grid(model) {
    const head =
      "<tr><th class=\"dl-g-name\">Project</th>" +
      COLUMNS.map((c) => "<th>" + esc(c) + "</th>").join("") +
      '<th class="dl-g-golive">Go-live</th></tr>';
    const body = model.rows
      .map((r) => {
        const p = r.p;
        const currentCol = columnFor(p.stage || "");
        const cells = COLUMNS.map((col) => {
          const hit = r.byColumn[col];
          const isNow = currentCol === col && !p.stageComplete;
          const nowLate = isNow && r.overdue;
          const cls = ["dl-g-cell", hit ? heat(hit.days) : "", isNow ? "is-now" : "", nowLate ? "is-now-late" : ""].filter(Boolean).join(" ");
          const tip = hit
            ? hit.parts.map((s) => s.stage + ": planned " + fmt(s.plannedEnd) + " → " + fmt(s.nowEnd) + " (+" + s.days + " weekdays)").join("\n")
            : isNow
            ? "Current stage"
            : "";
          const inner =
            (hit ? '<span class="dl-g-days">+' + hit.days + "d</span>" : '<span class="dl-g-dash">·</span>') +
            (nowLate ? '<span class="dl-g-now">now +' + r.overdue.days + "d</span>" : isNow ? '<span class="dl-g-now is-ok">now</span>' : "");
          return '<td class="' + cls + '" data-project="' + esc(p.id) + '" data-stage="' + esc(col) + '" title="' + esc(tip) + '">' + inner + "</td>";
        }).join("");
        const moved = p.originalGoLive && p.goLive && p.originalGoLive !== p.goLive;
        const go = r.goLiveSlip
          ? '<span class="dl-g-days is-red">+' + r.goLiveSlip + "d</span><span class=\"dl-g-sub\">" +
            (moved ? fmt(p.originalGoLive) + " → " + fmt(p.goLive) : "date still " + fmt(p.goLive)) + "</span>"
          : p.goLive
          ? '<span class="dl-g-ok">on plan</span><span class="dl-g-sub">' + fmt(p.goLive) + "</span>"
          : p.goLiveText
          ? '<span class="dl-g-ok">on plan</span><span class="dl-g-sub">' + esc(p.goLiveText) + "</span>"
          : '<span class="dl-g-dash">TBD</span><span class="dl-g-sub">no go-live date</span>';
        return (
          '<tr><td class="dl-g-name"><button type="button" class="dl-link" data-jump="' + esc(p.id) + '">' + esc(p.name) + "</button>" +
          '<span class="dl-g-sub">' + esc(p.owner || "—") + "</span></td>" +
          cells +
          '<td class="dl-g-golive">' + go + "</td></tr>"
        );
      })
      .join("");
    return (
      '<section class="dl-card"><div class="dl-card-head"><h3>Where the delays are</h3>' +
      '<p>Weekdays each stage\'s latest end is past its planned end. "now" marks the stage running today; red "now" means it is already past its latest end. Go-live is the only overall delay; a stage can slip while the launch holds.</p></div>' +
      '<div class="dl-legend"><span class="dl-sw dl-heat-1"></span>1–5d<span class="dl-sw dl-heat-2"></span>6–15d<span class="dl-sw dl-heat-3"></span>16d+<span class="dl-sw is-now-late"></span>Running late now</div>' +
      '<div class="dl-grid-wrap"><table class="dl-grid"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div></section>"
    );
  }

  function causes(model) {
    const totals = {};
    let unknown = 0;
    model.rows.forEach((r) =>
      r.slips.forEach((s) => {
        if (!s.cause) {
          unknown += s.days;
          return;
        }
        const t = (totals[s.cause.id] = totals[s.cause.id] || { days: 0, projects: new Set(), suggested: 0, logged: 0 });
        t.days += s.days;
        t.projects.add(r.p.name);
        if (s.suggested) t.suggested++;
        else t.logged++;
      })
    );
    const list = CAUSES.filter((c) => totals[c.id]).map((c) => Object.assign({ c }, totals[c.id])).sort((a, b) => b.days - a.days);
    const max = list.reduce((m, x) => Math.max(m, x.days), unknown) || 1;
    const bar = (label, days, who, note) =>
      '<div class="dl-cause"><div class="dl-cause-top"><span>' + esc(label) + "</span><b>" + days + " weekdays</b></div>" +
      '<div class="dl-cause-bar"><i style="width:' + Math.round((days / max) * 100) + '%"></i></div>' +
      '<div class="dl-cause-sub">' + esc(who) + (note ? ' · <span class="dl-suggested">' + esc(note) + "</span>" : "") + "</div></div>";
    const html =
      list.map((x) => bar(x.c.label, x.days, [...x.projects].join(", "), x.logged ? "" : "suggested")).join("") +
      (unknown ? bar("No cause yet", unknown, "PM to log a cause", "") : "");
    return (
      '<section class="dl-card"><div class="dl-card-head"><h3>Why delays happen</h3>' +
      "<p>Stage slips grouped by cause. A cause marked suggested was read from the PM's delay notes and needs the PM to confirm it.</p></div>" +
      (html || '<p class="dl-empty">No stage slips recorded.</p>') +
      "</section>"
    );
  }

  function missing(text) {
    return '<span class="dl-missing">⚠ ' + esc(text) + "</span>";
  }

  function projectCard(r, embedded) {
    const p = r.p;
    const pill = r.status ? '<span class="pill pill-' + r.status + '">' + WORD[r.status] + "</span>" : "";
    const where = r.slips.length
      ? r.slips
          .slice()
          .sort((a, b) => b.days - a.days)
          .map((s) => '<span class="dl-chip ' + heat(s.days) + '">' + esc(s.stage) + " +" + s.days + "d</span>")
          .join("")
      : '<span class="dl-muted">No stage slipped against its plan.</span>';
    const now = r.overdue
      ? '<span class="dl-now-late">' + esc(r.overdue.stage) + " is " + r.overdue.days + " weekdays past its latest end (" + fmt(r.overdue.latestEnd) + ")</span>"
      : "";
    const slipRows = r.slips
      .concat(r.extraRows)
      .sort((a, b) => (a.nowEnd < b.nowEnd ? -1 : 1))
      .map(
        (s) =>
          "<tr><td>" + esc(s.stage) + "</td><td>" + fmt(s.plannedEnd) + "</td><td>" + fmt(s.nowEnd) + '</td><td class="dl-num">+' + s.days + "</td><td>" +
          (s.note ? esc(s.note) : s.cause ? esc(s.cause.label) + (s.reason ? " — " + esc(s.reason) : "") + (s.suggested ? ' <span class="dl-suggested">suggested</span>' : "") : missing("Cause")) +
          "</td></tr>"
      )
      .join("");
    const goRow = r.goLiveSlip
      ? '<tr class="dl-golive-row"><td>' + (p.originalGoLive && p.goLive && p.originalGoLive !== p.goLive ? "Go-live" : "Project delay") + "</td><td>" +
        fmt(p.originalGoLive) + "</td><td>" + fmt(p.goLive) + '</td><td class="dl-num">+' + r.goLiveSlip + "</td><td>" +
        impactHtml(p.delayImpact) + "</td></tr>"
      : "";
    const reported = r.logged.length
      ? '<h4>Reported delay log</h4><div class="dl-table-wrap"><table class="dl-table"><thead><tr><th>Delayed item</th><th>Reported</th><th>Phase</th><th>Root cause</th><th>Owner</th><th>Action taken</th><th>Status</th></tr></thead><tbody>' +
        r.logged
          .map(
            (d) =>
              "<tr><td><b>" + esc(d.delayedItem || "—") + "</b>" + (d.description ? '<span class="dl-sub">' + esc(d.description) + "</span>" : "") + "</td>" +
              "<td>" + (d.reportedDate ? fmt(d.reportedDate) : "—") + "</td><td>" + esc(d.impactedPhase || "—") + "</td>" +
              "<td>" + (d.rootCause ? esc(d.rootCause) : missing("Root cause")) + "</td>" +
              "<td>" + (d.responsible ? esc(d.responsible) : missing("Owner")) + "</td>" +
              "<td>" + esc(d.actionTaken || d.actionItem || "—") + "</td>" +
              '<td><span class="dl-status ' + (/closed|resolved/i.test(d.status || "") ? "is-closed" : "is-open") + '">' + esc(d.status || "Open") + "</span></td></tr>"
          )
          .join("") +
        "</tbody></table></div>"
      : "";
    const isLate = r.goLiveSlip > 0 || !!r.overdue;
    const acc = r.accepted
      ? '<p class="dl-accepted"><b>Risk accepted</b> by ' + esc(r.accepted.by) + (r.accepted.date ? " on " + fmt(r.accepted.date) : "") +
        (r.accepted.what ? ": " + esc(r.accepted.what) : "") + (r.accepted.note ? '<span class="dl-plan-meta">' + esc(r.accepted.note) + "</span>" : "") + "</p>"
      : "";
    const plan = r.actions.length
      ? '<ul class="dl-plan">' +
        r.actions
          .map(
            (a) =>
              "<li><span>" + esc(a.action) + "</span>" +
              '<span class="dl-plan-meta">' +
              (a.owner ? "Owner " + esc(a.owner) : missing("Owner")) + " · " +
              (a.due ? "Due " + fmt(a.due) : missing("Due date")) +
              (a.status ? " · " + esc(a.status) : "") +
              "</span></li>"
          )
          .join("") +
        "</ul>"
      : r.accepted
      ? ""
      : isLate
      ? '<p class="dl-plan-none">' + missing("No recovery plan or risk acceptance yet. PM to add steps with an owner and due date, or who accepted the risk.") + "</p>"
      : '<p class="dl-muted">No recovery needed: the go-live holds.</p>';
    const extra =
      (p.delayTradeoffs ? '<p class="dl-trade"><b>Traded to hold dates:</b> ' + esc(p.delayTradeoffs) + "</p>" : "") +
      (p.recoveryNote ? '<p class="dl-trade"><b>Recovery status:</b> ' + esc(p.recoveryNote) + "</p>" : "");
    return (
      '<article class="dl-project' + (isLate ? " is-late" : "") + (embedded ? " is-embedded" : "") + '" data-project="' + esc(p.id) + '">' +
      '<header class="dl-project-head"><div>' +
      (embedded
        ? "<h3>Delays " + pill + "</h3>"
        : '<h3><button type="button" class="dl-link" data-jump="' + esc(p.id) + '">' + esc(p.name) + "</button> " + pill + "</h3>") +
      // `delayHideStage: true` drops the "Now in <stage>" text (2026-12-22, SSO V2).
      '<p class="dl-sub">' + [embedded ? "" : esc(p.owner || "—"), p.delayHideStage ? "" : "Now in " + esc(p.stageLabel || p.stage || "—")].filter(Boolean).join(" · ") + "</p></div>" +
      '<div class="dl-project-days">' +
      (r.goLiveSlip
        ? "<b>+" + r.goLiveSlip + "</b><span>weekdays project delay</span>"
        : p.goLive
        ? '<b class="is-ok">0</b><span>go-live on plan</span>'
        : p.goLiveText
        ? // `goLiveText` (2026-12-28, myMandir 1B): approximate go-live, no exact date.
          '<b class="is-ok">0</b><span>go-live ' + esc(p.goLiveText) + "</span>"
        : '<b class="is-tbd">TBD</b><span>no go-live date</span>') +
      "</div></header>" +
      '<div class="dl-cols">' +
      // `delayHideWhere: true` drops the "Where" block, and "What happened" too
      // while there is no delay note (2026-12-28, SSO V2). The Delay log stays.
      "<div>" + (p.delayHideWhere ? "" : '<h4>Where</h4><div class="dl-chips">' + where + "</div>" + now) +
      // `delayWhereNote` (2026-12-14, myMandir 1B): the PM's own words on where
      // the slip is, one line per point, under the stage chips.
      (p.delayWhereNote ? '<p class="dl-where-note">' + esc(p.delayWhereNote).replace(/\n/g, "<br>") + "</p>" : "") +
      // One line per point when the note has line breaks (2026-12-08, SSO V2).
      // `**word**` shows in bold (2026-12-16, SSO V2); applied after esc().
      (p.delayHideWhere && !p.delayNote ? "" : "<h4>What happened</h4>" + (p.delayNote ? "<p>" + esc(p.delayNote).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>") + "</p>" : missing("Delay note"))) +
      // Extra headed point lists under the note (2026-12-08, SSO V2):
      // `delaySections: [{ title, points: [{ label, text }] }]`.
      // `**word**` in a point's text shows in bold (2026-12-28, SSO V2).
      (p.delaySections || []).filter((sec) => sec && (sec.points || []).length).map((sec) =>
        '<p class="dl-sec-title">' + esc(sec.title || "") + '</p><ul class="dl-sec-list">' +
        sec.points.map((pt) => "<li>" + (pt.label ? "<b>" + esc(pt.label) + "</b> – " : "") + esc(pt.text || "").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>") + "</li>").join("") +
        "</ul>"
      ).join("") +
      // One bullet per line when the impact text has line breaks (2026-12-15, myBKY 2A).
      "<h4>Impact</h4>" +
      (p.delayImpact
        ? p.delayImpact.includes("\n") ? impactHtml(p.delayImpact) : "<p>" + esc(p.delayImpact) + "</p>"
        : isLate ? missing("Impact") : '<p class="dl-muted">—</p>') +
      "</div>" +
      '<div class="dl-recover"><h4>Getting back on track</h4>' + acc + plan + extra + "</div>" +
      "</div>" +
      (slipRows || goRow
        ? '<h4>Delay log</h4><div class="dl-table-wrap"><table class="dl-table"><thead><tr><th>Stage</th><th>Planned end</th><th>Now ends</th><th>Weekdays</th><th>Cause / impact</th></tr></thead><tbody>' +
          goRow + slipRows + "</tbody></table></div>"
        : "") +
      reported +
      "</article>"
    );
  }

  function captureGuide() {
    const rows = [
      ["Stage", "Which stage moved", "From the stage plan"],
      ["Planned end → new end", "The committed date and the new one", "From the stage plan"],
      ["Weekdays late", "Mon–Fri only", "Worked out"],
      ["Cause", CAUSES.map((c) => c.label).join(", "), "PM picks one"],
      ["Root cause", "Why, in one line (the 5 whys answer, not the symptom)", "PM"],
      ["Owner", "Person or team that has to act", "PM"],
      ["Impact", "What else moves: go-live, other stages, cost", "PM"],
      ["Recovery action", "What will be done, by whom, by when", "PM"],
      ["Status", "Open, Recovering, Closed", "PM"],
    ];
    return (
      '<details class="dl-card dl-guide"><summary>What a PM logs for each delay</summary>' +
      "<p>Follows the Weekly Status deck's Delay Log, plus a cause category so delays can be grouped, the way Jira groups blockers by reason. Send these with the weekly update and Claude adds them.</p>" +
      '<table class="dl-table"><thead><tr><th>Field</th><th>What to write</th><th>Who</th></tr></thead><tbody>' +
      rows.map((r) => "<tr><td><b>" + esc(r[0]) + "</b></td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td></tr>").join("") +
      "</tbody></table></details>"
    );
  }

  function render(NDC) {
    const root = document.getElementById("delaysPanel");
    if (!root) return;
    const model = buildModel(NDC);
    const data = NDC.getData();
    root.innerHTML =
      '<div class="dl-head"><div><h2>Delays</h2><p class="dl-sub">As of ' + fmt(data.asOf) + " · " +
      plural(model.rows.length, "project") + " with a slip, a late stage, or a logged delay · Prototype</p></div></div>" +
      kpis(model) +
      (model.rows.length
        ? grid(model) + '<div class="dl-two">' + causes(model) + captureGuide() + "</div>" +
          '<h3 class="dl-section-title">By project</h3>' + model.rows.map(projectCard).join("")
        : '<p class="dl-empty">No delays for the projects in the current filter.</p>');

    root.querySelectorAll("[data-jump]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        NDC.openProjectDetail(b.getAttribute("data-jump"), "detailScheduleSection");
      })
    );
    root.querySelectorAll(".dl-g-cell").forEach((c) =>
      c.addEventListener("click", () => {
        const id = c.getAttribute("data-project");
        const stage = c.getAttribute("data-stage");
        const p = NDC.getData().projects.find((x) => x.id === id);
        if (p && p.stagePlan && p.stagePlan[stage] && NDC.openStageDetail) NDC.openStageDetail(id, stage);
        else NDC.openProjectDetail(id, "detailScheduleSection");
      })
    );
  }

  function draw() {
    if (window.NDC && window.NDC.getData()) render(window.NDC);
  }

  // Used by the project view's Delays tile, so it shows the same card.
  window.NDCDelays = {
    projectHtml(p) {
      if (!window.NDC) return "";
      return projectCard(rowFor(window.NDC, p, todayIso(), true), true);
    },
    teaser(p) {
      if (!window.NDC) return "";
      const r = rowFor(window.NDC, p, todayIso(), true);
      const parts = [];
      if (r.goLiveSlip) parts.push("+" + r.goLiveSlip + " weekdays");
      else if (r.overdue) parts.push(r.overdue.stage + " late now");
      else if (r.slips.length) parts.push(plural(r.slips.length, "stage") + " slipped");
      else parts.push("No delays");
      if (r.status && r.status !== "green") parts.push(r.accepted ? "risk accepted" : r.actions.length ? "plan set" : "no plan");
      return parts.join(" · ");
    },
  };
  document.addEventListener("ndc:render", draw);
  draw();
})();
