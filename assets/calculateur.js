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

/* Carte d'UE dépliable : l'en-tête reste visible (jauge, moyenne, statut), les matières se déplient au clic. */
function ueCard(sem, ue, right) {
  const id = `${sem.id}/${ue.id}`, open = Disclosure.isOpen(id), bid = `ub-${sem.id}-${ue.id}`;
  return `<article class="ue glass-2${open ? " is-open" : ""}" data-ue="${GC.esc(ue.id)}" data-reveal>
    <header class="ue-head">
      ${dropGauge(`Jauge de ${ue.name}`)}
      <div class="ue-title">
        <h2><button type="button" class="ue-toggle" data-disc="${GC.esc(id)}" aria-expanded="${open}" aria-controls="${bid}">
          <span>${GC.esc(ue.name)}</span>${icon("chevron", "ic chev")}</button></h2>
        <p class="meta">${ue.type === "sae" ? "UE SAE" : "UE Ressources"} · ${ue.ects} ECTS · ${ue.ecues.length} matière${ue.ecues.length > 1 ? "s" : ""} · <span data-o="count"></span></p>
      </div>
      ${right}</header>
    <div class="ue-body" id="${bid}"${open ? "" : " hidden"}><div class="rows">${ue.ecues.map(ec => ecueRow(sem, ue, ec)).join("")}</div></div>
    <p class="ue-note" data-o="note"></p>
  </article>`;
}

const ueTools = () => `<div class="ue-tools"><button type="button" class="btn ghost" data-all="1">${icon("chevron")}Tout déplier</button>
  <button type="button" class="btn ghost" data-all="0">${icon("chevron", "ic up")}Tout replier</button></div>`;

/* Une matière à plusieurs évaluations se déplie pour montrer ses notes ; sinon la case est sur la ligne. */
function ecueRow(sem, ue, ec) {
  const multi = ec.evals.length > 1;
  const pct = ec.evals.reduce((t, v) => t + v.coef, 0) === 100; // pondérations en % (fichier des évaluations)
  const id = `${sem.id}/${ue.id}/${ec.id}`, open = multi && Disclosure.isOpen(id), pid = `ev-${sem.id}-${ue.id}-${ec.id}`;
  const meta = `coef ${GC.fmtCoef(ec.coef)}${ec.seuil ? ` · seuil ${GC.fmtCoef(ec.seuil)}` : ""}${multi ? ` · <span data-o="count"></span>` : ""}`;
  const field = (v) => `<label class="field"><span title="${GC.esc([v.detail || v.name, v.type].filter(Boolean).join(" · "))}"><b>${GC.esc(v.name)}</b>
      <i>${pct ? `${GC.fmtCoef(v.coef)} %` : `×${GC.fmtCoef(v.coef)}`}</i></span>
      ${gradeInput(GC.key(sem.id, ue.id, ec.id, v.id), `${ec.name}, ${v.name}`)}</label>`;
  return `<div class="row${multi ? " has-evals" : ""}${open ? " is-open" : ""}" data-ec="${GC.esc(ec.id)}">
    <div class="row-main">
      ${multi ? `<button type="button" class="row-toggle name" data-disc="${GC.esc(id)}" aria-expanded="${open}" aria-controls="${pid}">${GC.esc(ec.name)}</button>`
              : `<span class="name">${GC.esc(ec.name)}</span>`}
      <span class="meta">${meta}</span>
      ${gradeBar(ec)}
    </div>
    <div class="row-inputs">${multi ? icon("chevron", "ic chev") : gradeInput(GC.key(sem.id, ue.id, ec.id, ec.evals[0].id), ec.name)}</div>
    <div class="row-side mono" data-o="side"></div>
    ${multi ? `<div class="row-evals" id="${pid}"${open ? "" : " hidden"}><div class="evals-grid">${ec.evals.map(field).join("")}</div></div>` : ""}
  </div>`;
}

/* Compteurs « notes saisies » de l'UE et de chaque matière, visibles même replié. */
function syncCounts(card, sem, ue) {
  const notes = (k, t) => `${k}/${t} note${t > 1 ? "s" : ""}`;
  let n = 0, t = 0;
  for (const ec of ue.ecues) {
    const k = ec.evals.filter(v => GC.get(GC.key(sem.id, ue.id, ec.id, v.id)) != null).length;
    n += k; t += ec.evals.length;
    const c = card.querySelector(`[data-ec="${CSS.escape(ec.id)}"] [data-o="count"]`);
    if (c) c.textContent = notes(k, ec.evals.length);
  }
  card.querySelector('.ue-head [data-o="count"]').textContent = notes(n, t);
}

if (document.body.dataset.page === "calc") (() => {
  const { cfg, esc, fmt } = GC;
  const multi = cfg.semesters.length > 1;
  const tabs = semesterTabs(document.getElementById("tabs"), multi ? [["__year", "Année"]] : []);
  const view = document.getElementById("view");
  const sem = () => cfg.semesters.find(s => s.id === tabs.current);
  document.getElementById("databar").replaceWith(dataBar(draw));

  function drawSemester(s) {
    view.innerHTML = overviewHTML(s, "calc") + ueTools() + `<div class="ue-list">${s.ues.map(ue =>
      ueCard(s, ue, `<div class="ue-score"><div><span class="mono-xl" data-o="avg">–</span><span class="unit">/20</span></div><span data-o="status"></span></div>`)).join("")}</div>`;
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
      syncCounts(card, s, ue);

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
      const base = (x) => x.name.replace(/\s*S\d+\s*$/i, "").trim().toLowerCase();
      let j = s2.ues.findIndex(x => x.id === u.id);
      if (j < 0) j = s2.ues.findIndex(x => base(x) === base(u));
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
  Disclosure.bind(view);
  tabs.onChange(draw);
  draw();
})();
