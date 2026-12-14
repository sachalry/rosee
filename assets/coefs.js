"use strict";
/* rosée — « Comprendre les coefficients » (page Aide).
   Calculé depuis la maquette : poids de chaque UE dans le semestre (ECTS), de chaque matière dans son UE (coef),
   et de chaque évaluation dans l'UE (pourcentage × part de la matière). */
(() => {
  const host = document.getElementById("coef-viz");
  if (!host || typeof GC === "undefined") return;
  const { cfg, esc, fmt } = GC;
  let semId = cfg.semesters[0].id;
  let ueId = cfg.semesters[0].ues.find(u => u.ecues.length > 1)?.id || cfg.semesters[0].ues[0].id;

  const pc = (x) => `${(x * 100).toFixed(x < .1 ? 1 : 0).replace(".", ",")}\u202f%`;
  const sem = () => cfg.semesters.find(s => s.id === semId);
  const ue = () => sem().ues.find(u => u.id === ueId) || sem().ues[0];

  function weights(u) {
    const tot = u.ecues.reduce((a, e) => a + e.coef, 0) || 1;
    return u.ecues.map(ec => {
      const share = ec.coef / tot, et = ec.evals.reduce((a, v) => a + v.coef, 0) || 1;
      return { ec, share, evals: ec.evals.map(v => ({ v, inEc: v.coef / et, inUe: share * v.coef / et })) };
    });
  }

  function draw(animate = true) {
    const s = sem(), u = ue(), w = weights(u);
    const total = s.ues.reduce((a, x) => a + x.ects, 0);
    const max = Math.max(...w.map(x => x.share));
    const scale = Math.min(1, Math.ceil(max * 10) / 10); // axe arrondi à la dizaine de % au-dessus
    const top = w.flatMap(x => x.evals.map(e => ({ ...e, ec: x.ec }))).sort((a, b) => b.inUe - a.inUe).slice(0, 3);
    const even = 1 / w.length;

    host.innerHTML = `
      ${cfg.semesters.length > 1 ? `<div class="tabs cz-tabs" role="tablist" aria-label="Semestre">${cfg.semesters.map(x =>
        `<button role="tab" aria-selected="${x.id === semId}" data-sem="${esc(x.id)}">${esc(x.name)}</button>`).join("")}</div>` : ""}

      <figure class="cz-block">
        <figcaption><span class="cz-step mono">1</span><div><b>Le poids des UE dans le semestre</b>
          <span>En ECTS. Ils ne se moyennent pas : une UE validée rapporte tous ses crédits, sinon aucun. Choisis une UE pour la détailler.</span></div></figcaption>
        <div class="cz-ects" role="img" aria-label="Répartition des ${total} ECTS du semestre">${s.ues.map(x =>
          `<span class="cz-seg${x.id === u.id ? " on" : ""}" style="flex:${x.ects}" data-ue="${esc(x.id)}" data-tip="${esc(x.name)} · <b>${x.ects} ECTS</b> · ${pc(x.ects / total)} du semestre"></span>`).join("")}</div>
        <div class="cz-ues">${s.ues.map(x =>
          `<button type="button" class="cz-ue${x.id === u.id ? " on" : ""}" data-ue="${esc(x.id)}" aria-pressed="${x.id === u.id}">${esc(x.name)}<small>${x.ects} ECTS</small></button>`).join("")}</div>
      </figure>

      <figure class="cz-block">
        <figcaption><span class="cz-step mono">2</span><div><b>Dans ${esc(u.name)} : ce que pèse chaque matière</b>
          <span>Part de chaque matière dans la moyenne de l'UE (son coef ÷ ${fmt(w.reduce((a, x) => a + x.ec.coef, 0), 0)}). Chaque barre est découpée en évaluations : survole-les.</span></div></figcaption>
        <div class="cz-rows" style="--even:${even / scale * 100}%">
          ${w.map(x => `<div class="cz-row">
            <span class="cz-name">${esc(x.ec.name)}<small class="mono">coef ${GC.fmtCoef(x.ec.coef)}</small></span>
            <span class="cz-track">
              <span class="cz-bar" style="width:${x.share / scale * 100}%">${x.evals.map((e, i) =>
                `<i style="flex:${e.inEc};--k:${Math.max(28, 100 - i * 22)}%" data-tip="<b>${esc(e.v.name)}</b>${x.evals.length > 1 ? ` · ${pc(e.inEc)} de la matière` : ""}<br>${pc(e.inUe)} de la moyenne de l'UE<br>1 point de plus ici = <b>+${fmt(e.inUe, 2)}</b> sur l'UE"></i>`).join("")}</span>
            </span>
            <span class="cz-val mono">${pc(x.share)}</span>
          </div>`).join("")}
          <div class="cz-axis mono" aria-hidden="true"><span>0 %</span><span>${pc(scale / 2)}</span><span>${pc(scale)}</span></div>
        </div>
        <p class="cz-note">${w.length > 1 ? `Le trait pointillé marque une répartition égale (${pc(even)} chacune) : une barre plus longue compte plus que la moyenne des matières.` : "Une seule matière : elle fait toute la moyenne de l'UE."}</p>
      </figure>

      <figure class="cz-block">
        <figcaption><span class="cz-step mono">3</span><div><b>Les évaluations qui pèsent le plus dans ${esc(u.name)}</b>
          <span>Pourcentage de l'évaluation × part de sa matière. C'est là qu'un point gagné change le plus la moyenne de l'UE.</span></div></figcaption>
        <ol class="cz-top">${top.map((e, i) => `<li class="glass-2">
          <span class="cz-rank mono">${i + 1}</span>
          <span class="cz-big mono">${pc(e.inUe)}</span>
          <span class="cz-what"><b>${esc(e.v.name === "Note" ? "Note de la matière" : e.v.name)}</b><span>${esc(e.ec.name)}</span></span>
          <span class="cz-gain">+1 point = <b class="mono">+${fmt(e.inUe, 2)}</b> sur l'UE</span>
        </li>`).join("")}</ol>
      </figure>
      ${u.type === "sae" ? `<p class="cz-note">UE SAE : pas de moyenne à atteindre, chaque matière doit atteindre sa note de validation. Les poids ci-dessus ne servent qu'à l'affichage de la moyenne.</p>` : ""}`;

    if (animate && window.gsap) {
      gsap.from(host.querySelectorAll(".cz-bar"), { width: 0, duration: .8, stagger: .05, ease: "power3.out" });
      gsap.from(host.querySelectorAll(".cz-top li"), { y: 14, opacity: 0, duration: .5, stagger: .07, delay: .15, clearProps: "transform,opacity" });
    }
  }

  host.addEventListener("click", (e) => {
    const t = e.target.closest("[data-sem], [data-ue]"); if (!t) return;
    if (t.dataset.sem) { semId = t.dataset.sem; ueId = sem().ues.find(u => u.ecues.length > 1)?.id || sem().ues[0].id; }
    else ueId = t.dataset.ue;
    draw();
  });

  // les barres poussent quand la section arrive à l'écran
  let shown = false;
  draw(false);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => { if (es.some(x => x.isIntersecting) && !shown) { shown = true; draw(); io.disconnect(); } }, { threshold: .25 });
    io.observe(host);
  }
})();
