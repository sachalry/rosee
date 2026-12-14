"use strict";
/* rosée — bilan : toutes les données de l'année sur une page (lecture seule, imprimable). */
(() => {
  const { cfg, esc, fmt } = GC;
  const view = document.getElementById("view");

  const pctBar = (x, tone = "info") => `<span class="mini" data-tone="${tone}"><i style="width:${x == null ? 0 : Math.min(x, 20) / 20 * 100}%"></i><b></b></span>`;
  const ratio = (a, b) => `<span class="ratio"><span class="mono">${a}/${b}</span><span class="mini thin"><i style="width:${b ? a / b * 100 : 0}%"></i></span></span>`;

  function statCards(stats) {
    const tot = stats.reduce((a, s) => a + s.ects, 0), max = stats.reduce((a, s) => a + s.total, 0);
    const ent = stats.reduce((a, s) => a + s.entered, 0), cnt = stats.reduce((a, s) => a + s.count, 0);
    const ues = stats.reduce((a, s) => a + s.n, 0);
    const valid = stats.reduce((a, s) => a + s.res.filter(r => r.complete && r.valid).length, 0);
    const failed = stats.reduce((a, s) => a + s.failed, 0);
    const below = stats.reduce((a, s) => a + s.res.filter(r => !r.complete && r.below.some(Boolean)).length, 0);
    const card = (label, big, sub, w) => `<div class="sum-card glass-2" data-reveal>
      <span class="label">${label}</span><span class="mono-xl">${big}</span>
      ${w != null ? `<span class="mini thin"><i style="width:${w}%"></i></span>` : ""}<span class="sum-sub">${sub}</span></div>`;
    return `<section class="sum-cards">
      ${card("ECTS de l'année", `${tot}<small>/${max}</small>`, stats.map((s, i) => `${esc(cfg.semesters[i].name)} : ${s.ects}/${s.total}`).join(" · "), max ? tot / max * 100 : 0)}
      ${card("Notes saisies", `${ent}<small>/${cnt}</small>`, `${cnt - ent} encore à venir`, cnt ? ent / cnt * 100 : 0)}
      ${card("UE validées", `${valid}<small>/${ues}</small>`, `${stats.reduce((a, s) => a + s.done, 0)} UE complètes`, ues ? valid / ues * 100 : 0)}
      ${card("À surveiller", `${failed + below}`, failed ? `${failed} en rattrapage${below ? `, ${below} sous un seuil` : ""}` : below ? `${below} UE sous un seuil` : "Rien de bloquant")}
    </section>`;
  }

  function semSection(s, st) {
    const verdict = st.failed ? `<span class="pill pill-warn">${st.failed} UE en rattrapage</span>`
      : st.done === st.n ? `<span class="pill pill-ok">Semestre validé</span>`
      : st.entered ? `<span class="pill pill-info">En cours</span>` : `<span class="pill pill-muted">Pas encore de note</span>`;
    const rows = s.ues.map((ue, i) => {
      const r = st.res[i], t = GC.tone(r.status);
      const n = ue.ecues.reduce((a, ec) => a + ec.evals.length, 0);
      const k = ue.ecues.reduce((a, ec) => a + ec.evals.filter(v => GC.get(GC.key(s.id, ue.id, ec.id, v.id)) != null).length, 0);
      const ecRows = ue.ecues.map((ec, j) => {
        const a = r.avgs[j];
        const grades = ec.evals.map(v => {
          const g = GC.get(GC.key(s.id, ue.id, ec.id, v.id));
          return `<span class="gchip${g == null ? " empty" : g < 10 ? " low" : ""}" title="${esc(`${v.name} · ${GC.fmtCoef(v.coef)}${ec.evals.length > 1 ? " %" : ""}`)}">${g == null ? "–" : fmt(g, g % 1 ? 2 : 0)}</span>`;
        }).join("");
        return `<tr class="sub${r.below[j] ? " below" : ""}">
          <td><span class="sub-name">${esc(ec.name)}</span><span class="sub-meta mono">coef ${GC.fmtCoef(ec.coef)}${ec.seuil ? ` · seuil ${GC.fmtCoef(ec.seuil)}` : ""}</span></td>
          <td></td>
          <td class="num"><span class="avg">${pctBar(a, r.below[j] ? "bad" : "info")}<span class="mono">${fmt(a)}</span></span></td>
          <td><span class="gchips">${grades}</span></td>
          <td>${r.below[j] ? `<span class="pill pill-bad">Sous le seuil</span>` : ""}</td></tr>`;
      }).join("");
      return `<tbody class="ue-group" data-tone="${t}">
        <tr class="ue-row">
          <th scope="row"><span class="ue-dot"></span>${esc(ue.name)}<span class="sub-meta mono">${ue.type === "sae" ? "SAE" : "Ressources"}</span></th>
          <td class="num mono">${ue.ects}</td>
          <td class="num"><span class="avg">${pctBar(r.avg, t)}<span class="mono strong">${fmt(r.avg)}</span></span></td>
          <td>${ratio(k, n)}</td>
          <td>${GC.pill(r.status)}</td></tr>
        ${ecRows}</tbody>`;
    }).join("");
    return `<section class="sum-sem glass-2" data-reveal>
      <header class="sum-head">
        <div><h2>${esc(s.name)}</h2><p class="meta mono">${st.ects}/${st.total} ECTS · ${st.entered}/${st.count} notes · ${st.done}/${st.n} UE complètes</p></div>
        ${verdict}
      </header>
      <div class="ects" role="img" aria-label="ECTS par UE">${s.ues.map((ue, i) => {
        const r = st.res[i];
        const seg = r.status === "valid" ? "ok" : r.complete ? "warn" : r.avg == null ? "muted" : "info";
        return `<span class="ects-seg seg-${seg}" style="flex:${ue.ects}" data-tip="${esc(ue.name)} · ${ue.ects} ECTS · ${GC.pill(r.status).replace(/"/g, "&quot;")}"></span>`;
      }).join("")}</div>
      <div class="table-wrap"><table class="table sum-table">
        <thead><tr><th>UE / matière</th><th class="num">ECTS</th><th class="num">Moyenne</th><th>Notes</th><th>Statut</th></tr></thead>
        ${rows}
      </table></div>
    </section>`;
  }

  function yearSection(stats) {
    if (cfg.semesters.length < 2) return "";
    const [s1, s2] = cfg.semesters, [st1, st2] = stats;
    const base = (x) => x.name.replace(/\s*S\d+\s*$/i, "").trim().toLowerCase();
    const rows = s1.ues.map((u, i) => {
      let j = s2.ues.findIndex(x => x.id === u.id);
      if (j < 0) j = s2.ues.findIndex(x => base(x) === base(u));
      const a1 = st1.res[i].avg, a2 = j >= 0 ? st2.res[j].avg : null;
      return { name: base(u), a1, a2, m: a1 != null && a2 != null ? (a1 + a2) / 2 : null };
    });
    const s2ok = st2.done === st2.n && !st2.failed, s1ok = st1.done === st1.n && !st1.failed;
    const comp = s2ok && rows.every(r => r.m != null && r.m >= cfg.passMark);
    return `<section class="sum-sem glass-2" data-reveal>
      <header class="sum-head"><div><h2>Année</h2><p class="meta">Compensation de ${esc(s1.name)} par ${esc(s2.name)}, sur décision du jury.</p></div>
        ${s1ok ? `<span class="pill pill-ok">${esc(s1.name)} validé</span>` : comp ? `<span class="pill pill-ok">Conditions réunies</span>` : `<span class="pill pill-muted">Conditions non réunies</span>`}</header>
      <div class="table-wrap"><table class="table sum-table"><thead><tr><th>UE</th><th class="num">${esc(s1.name)}</th><th class="num">${esc(s2.name)}</th><th class="num">Moyenne annuelle</th></tr></thead>
      <tbody>${rows.map(r => `<tr><th scope="row" class="cap">${esc(r.name)}</th><td class="num mono">${fmt(r.a1)}</td><td class="num mono">${fmt(r.a2)}</td>
        <td class="num"><span class="avg">${pctBar(r.m, r.m == null ? "muted" : r.m >= cfg.passMark ? "ok" : "bad")}<span class="mono strong">${fmt(r.m)}</span></span></td></tr>`).join("")}</tbody></table></div>
    </section>`;
  }

  function draw() {
    const stats = cfg.semesters.map(GC.semStats);
    view.innerHTML = `
      <div class="sum-actions">
        <a class="btn" href="${pageURL("saisie/")}">${icon("pen")}Saisie guidée</a>
        <button type="button" class="btn" id="print">${icon("print")}Imprimer ou PDF</button>
      </div>
      ${statCards(stats)}
      ${cfg.semesters.map((s, i) => semSection(s, stats[i])).join("")}
      ${yearSection(stats)}
      <p class="sum-foot">Bilan établi le ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })} à partir des notes saisies dans ce navigateur. Estimation non officielle.</p>`;
    view.querySelector("#print").onclick = () => print();
    reveal(view);
  }

  draw();
  document.getElementById("databar")?.replaceWith(dataBar(draw));
})();
