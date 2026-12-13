"use strict";
/* Met à jour la carte de bilan. items[i] = { seg, segTip, value, tone, text, tip } pour chaque UE. */
function updateOverview(view, sem, items, head) {
  const ov = view.querySelector(".overview"); if (!ov) return;
  ov.querySelector('[data-s="main"]').textContent = head.main;
  ov.querySelector('[data-s="entered"]').textContent = head.entered;
  ov.querySelector('[data-s="verdict"]').innerHTML = head.verdict;
  sem.ues.forEach((ue, i) => {
    const it = items[i];
    const seg = ov.querySelector(`[data-ects="${CSS.escape(ue.id)}"]`);
    seg.className = `ects-seg seg-${it.seg}`; seg.dataset.tip = it.segTip;
    const row = ov.querySelector(`[data-crow="${CSS.escape(ue.id)}"]`);
    row.dataset.tone = it.tone;
    row.querySelector(".ctrack").dataset.tip = it.tip;
    tween(row.querySelector(".cbar"), { width: it.value == null ? "0%" : `${(Math.min(it.value, 20) / 20) * 100}%`, duration: 0.7 });
    if (!window.gsap) row.querySelector(".cbar").style.width = it.value == null ? "0%" : `${(Math.min(it.value, 20) / 20) * 100}%`;
    row.querySelector(".cval").textContent = it.text;
  });
}

function ueHead(ue, right) {
  return `<header class="ue-head">
    ${dropGauge(`Jauge de ${ue.name}`)}
    <div class="ue-title"><h2>${GC.esc(ue.name)}</h2><p class="meta">${ue.type === "sae" ? "UE SAE" : "UE Ressources"} · ${ue.ects} ECTS</p></div>
    ${right}</header>`;
}

function ecueRow(sem, ue, ec, extra = "") {
  return `<div class="row" data-ec="${GC.esc(ec.id)}">
    <div class="row-main">
      <span class="name">${GC.esc(ec.name)}</span>
      <span class="meta">coef ${GC.fmtCoef(ec.coef)}${ec.seuil ? ` · seuil ${GC.fmtCoef(ec.seuil)}` : ""}</span>
      ${gradeBar(ec)}
    </div>
    <div class="row-inputs">${ec.evals.map(v => `<label class="field">${ec.evals.length > 1 ? `<span>${GC.esc(v.name)} <i>×${v.coef}</i></span>` : ""}
      ${gradeInput(GC.key(sem.id, ue.id, ec.id, v.id), `${ec.name} ${ec.evals.length > 1 ? v.name : ""}`)}</label>`).join("")}</div>
    <div class="row-side mono" data-o="side">${extra}</div>
  </div>`;
}

if (document.body.dataset.page === "calc") (() => {
  const { cfg, esc, fmt } = GC;
  const multi = cfg.semesters.length > 1;
  const tabs = semesterTabs(document.getElementById("tabs"), multi ? [["__year", "Année"]] : []);
  const view = document.getElementById("view");
  const sem = () => cfg.semesters.find(s => s.id === tabs.current);
  document.getElementById("databar").replaceWith(dataBar(draw));

  function drawSemester(s) {
    view.innerHTML = overviewHTML(s, "calc") + `<div class="ue-list">${s.ues.map(ue => `
      <article class="ue glass-2" data-ue="${esc(ue.id)}" data-reveal>
        ${ueHead(ue, `<div class="ue-score"><div><span class="mono-xl" data-o="avg">–</span><span class="unit">/20</span></div><span data-o="status"></span></div>`)}
        <div class="rows">${ue.ecues.map(ec => ecueRow(s, ue, ec)).join("")}</div>
        <p class="ue-note" data-o="note" hidden></p>
      </article>`).join("")}</div>`;
    update(s);
    reveal(view);
  }

  function update(s) {
    const items = [];
    s.ues.forEach(ue => {
      const card = view.querySelector(`[data-ue="${CSS.escape(ue.id)}"]`);
      const r = GC.ueResult(s, ue);
      const t = GC.tone(r.status);
      setDrop(card.querySelector(".drop"), r.avg, t);
      countTo(card.querySelector('[data-o="avg"]'), r.avg);
      card.querySelector('[data-o="status"]').innerHTML = GC.pill(r.status);
      card.dataset.tone = t;

      ue.ecues.forEach((ec, i) => {
        const row = card.querySelector(`[data-ec="${CSS.escape(ec.id)}"]`);
        const a = r.avgs[i];
        row.classList.toggle("below", r.below[i]);
        setBar(row.querySelector(".gb"), a, { below: r.below[i],
          label: a == null ? `${esc(ec.name)} : pas encore de note` : `${esc(ec.name)} : <b>${fmt(a)}</b>/20${ec.seuil ? ` · seuil ${GC.fmtCoef(ec.seuil)}` : ""}${r.below[i] ? " · <b>sous le seuil</b>" : ""}` });
        row.querySelector('[data-o="side"]').textContent = ec.evals.length > 1 ? fmt(a) : "";
      });

      const note = card.querySelector('[data-o="note"]');
      const failing = ue.ecues.filter((_, i) => r.below[i]).map(ec => ec.name);
      if (failing.length) {
        note.hidden = false;
        note.textContent = `Sous la note seuil : ${failing.join(", ")}. L'UE ne peut pas être validée tant que ${failing.length > 1 ? "ces notes restent" : "cette note reste"} sous le seuil.`;
      } else if (ue.type === "ressources" && r.complete && r.avg < cfg.passMark) {
        note.hidden = false; note.textContent = `Moyenne inférieure à ${cfg.passMark} : cette UE passera en rattrapage.`;
      } else note.hidden = true;

      const seg = r.status === "valid" ? "ok" : r.complete ? "warn" : r.avg == null ? "muted" : "info";
      items.push({ seg, segTip: `${esc(ue.name)} · ${ue.ects} ECTS · ${GC.pill(r.status)}`, value: r.avg, tone: t,
        text: fmt(r.avg), tip: `${esc(ue.name)} : <b>${fmt(r.avg)}</b>/20${r.complete ? "" : " (provisoire)"}` });
    });

    const st = GC.semStats(s);
    let verdict;
    if (st.failed) verdict = `<span class="pill pill-warn">${st.failed} UE en rattrapage</span>`;
    else if (st.done === st.n) verdict = `<span class="pill pill-ok">Semestre validé</span>`;
    else verdict = `<span class="pill pill-info">En cours</span>`;
    updateOverview(view, s, items, { main: `${st.ects}/${st.total}`, entered: `${st.entered}/${st.count}`, verdict });
  }

  function drawYear() {
    const sems = cfg.semesters, stats = sems.map(GC.semStats);
    const [s1, s2] = sems, [st1, st2] = stats;
    const rows = s1.ues.map((u, i) => {
      const j = s2.ues.findIndex(x => x.id === u.id);
      const a1 = st1.res[i].avg, a2 = j >= 0 ? st2.res[j].avg : null;
      return { u, a1, a2, m: a1 != null && a2 != null ? (a1 + a2) / 2 : null };
    });
    const s1ok = st1.done === st1.n && !st1.failed, s2ok = st2.done === st2.n && !st2.failed;
    const comp = s2ok && rows.every(r => r.m != null && r.m >= cfg.passMark);
    const tot = stats.reduce((a, s) => a + s.ects, 0), max = stats.reduce((a, s) => a + s.total, 0);
    view.innerHTML = `
      <section class="overview glass-2" data-reveal>
        <div class="ov-head">
          <div class="ov-stat"><span class="label">ECTS de l'année</span><span class="mono-xl">${tot}/${max}</span></div>
          ${sems.map((s, i) => `<div class="ov-stat"><span class="label">${esc(s.name)}</span><span class="mono-l">${stats[i].ects}/${stats[i].total}</span></div>`).join("")}
        </div>
      </section>
      <article class="ue glass-2" data-reveal>
        <header class="ue-head plain"><div class="ue-title"><h2>Compensation ${esc(s1.name)} par ${esc(s2.name)}</h2>
          <p class="meta">Possible si ${esc(s2.name)} est entièrement validé et que chaque UE a une moyenne annuelle d'au moins ${cfg.passMark}. Décision du jury.</p></div>
          <div>${s1ok ? GC.pill("valid", `${esc(s1.name)} validé`) : comp ? `<span class="pill pill-ok">Conditions réunies</span>` : `<span class="pill pill-muted">Conditions non réunies</span>`}</div>
        </header>
        <div class="table-wrap"><table class="table"><thead><tr><th>UE</th><th>${esc(s1.name)}</th><th>${esc(s2.name)}</th><th>Moyenne annuelle</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td>${esc(r.u.name)}</td><td>${fmt(r.a1)}</td><td>${fmt(r.a2)}</td>
          <td class="${r.m != null && r.m < cfg.passMark ? "txt-bad" : ""}">${fmt(r.m)}</td></tr>`).join("")}</tbody></table></div>
      </article>`;
    reveal(view);
  }

  function draw() { tabs.current === "__year" ? drawYear() : drawSemester(sem()); }

  bindGradeInputs(view, () => update(sem()));
  tabs.onChange(draw);
  draw();
})();
