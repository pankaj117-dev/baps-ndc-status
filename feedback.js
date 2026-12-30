/* Feedback tab (2026-12-30): every project's feedback in one list.
 *
 * Reads the same notes as each project's Feedback section and draws them
 * with the same row (NDC.buildNoteRow), so the two always match. The
 * Project/PM filter bar applies; Status and the search box are only for
 * this tab. Redraws on "ndc:render", like summary.js. */
(function () {
  "use strict";

  let status = "all";
  let query = "";

  const STATES = [["open", "open"], ["inprogress", "in progress"], ["completed", "completed"]];

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function searchText(n, p) {
    return [n.text, p.name, p.owner, n.raisedBy, n.mitigationImpact, n.resolutionNote]
      .concat(n.progressUpdates || [], n.nextSteps || [])
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  }

  // Newest first; on the same day open items come before completed ones.
  // Feedback with no recorded date goes last.
  function compare(a, b) {
    if (a.day !== b.day) return a.day < b.day ? 1 : -1;
    const done = (r) => (r.state === "completed" ? 1 : 0);
    return done(a) - done(b) || a.p.name.localeCompare(b.p.name);
  }

  function buildRow(NDC, r) {
    const row = make("article", "fb-row");
    const side = make("div", "fb-side");
    const project = make("button", "fb-project", r.p.name);
    project.type = "button";
    project.title = "Open " + r.p.name + " feedback";
    project.addEventListener("click", () => NDC.openProjectDetail(r.p.id, "detail-followups-section"));
    side.appendChild(project);
    side.appendChild(make("span", "fb-meta", "PM: " + (r.p.owner || "unassigned")));
    side.appendChild(make("span", "fb-meta", r.day ? "Submitted " + NDC.fmtDate(r.day) : "Date not recorded"));
    row.appendChild(side);
    row.appendChild(NDC.buildNoteRow(r.n, r.p));
    return row;
  }

  function render(NDC) {
    const list = document.getElementById("feedbackList");
    if (!list) return;
    const projects = new Map(NDC.visibleProjects().map((p) => [p.id, p]));
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matched = (NDC.getNotes() || [])
      .filter((n) => projects.has(n.projectId))
      .map((n) => ({ n, p: projects.get(n.projectId), state: NDC.noteState(n), day: (n.createdAt || "").slice(0, 10) }))
      .filter((r) => {
        const text = searchText(r.n, r.p);
        return words.every((w) => text.includes(w));
      });
    const rows = matched.filter((r) => status === "all" || r.state === status).sort(compare);

    // The counts cover every status, so they still show the split while
    // the list is narrowed to one.
    document.getElementById("feedbackCounts").textContent =
      matched.length + " submitted · " +
      STATES.map(([key, label]) => matched.filter((r) => r.state === key).length + " " + label).join(" · ");

    list.textContent = "";
    if (!rows.length) {
      list.appendChild(make("p", "empty-note", "No feedback matches the current filters."));
      return;
    }
    rows.forEach((r) => list.appendChild(buildRow(NDC, r)));
  }

  function draw() {
    if (window.NDC && window.NDC.getData()) render(window.NDC);
  }

  const select = document.getElementById("feedbackStatusFilter");
  const clear = document.getElementById("feedbackStatusClear");
  function setStatus(value) {
    status = value;
    select.value = value;
    clear.hidden = value === "all";
    draw();
  }
  select.addEventListener("change", () => setStatus(select.value));
  clear.addEventListener("click", () => setStatus("all"));
  document.getElementById("feedbackSearch").addEventListener("input", (e) => {
    query = e.target.value;
    draw();
  });

  document.addEventListener("ndc:render", draw);
  draw();
})();
