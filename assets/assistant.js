"use strict";
/* rosée — assistant dans la goutte.
   Questions toutes prêtes, réponses écrites à l'avance ou calculées à partir des notes saisies.
   Rien n'est envoyé : tout se passe dans le navigateur. */
(() => {
  const btn = document.querySelector(".scroll-drop");
  if (!btn) return;
  const { cfg, esc, fmt } = GC;

  /* ---------- réponses ---------- */
  const link = (href, label) => `<a class="as-link" href="${href}">${label} →</a>`;

  function semesterStatus() {
    const parts = cfg.semesters.map(sem => {
      const st = GC.semStats(sem);
      if (!st.entered) return `<p><b>${esc(sem.name)}</b> : aucune note saisie pour l'instant.</p>`;
      const below = sem.ues.filter((ue, i) => st.res[i].below.some(Boolean)).map(ue => esc(ue.name));
      let s = `<p><b>${esc(sem.name)}</b> : ${st.ects}/${st.total} ECTS acquis, ${st.done}/${st.n} UE complètes, ${st.entered}/${st.count} notes saisies.</p>`;
      if (st.failed) s += `<p>${st.failed} UE ${st.failed > 1 ? "partent" : "part"} en rattrapage.</p>`;
      if (below.length) s += `<p>Attention, une note est sous le seuil dans : ${below.join(", ")}.</p>`;
      if (!st.failed && !below.length && st.done < st.n) s += `<p>Rien de bloquant pour l'instant.</p>`;
      if (st.done === st.n && !st.failed) s += `<p>Semestre validé, bravo.</p>`;
      return s;
    });
    return parts.join("") + link("calculateur.html", "Ouvrir le Calculateur");
  }

  function targets() {
    const rows = [];
    for (const sem of cfg.semesters) for (const ue of sem.ues) {
      const r = GC.ueResult(sem, ue);
      if (r.complete) continue;
      const need = GC.neededForUe(sem, ue);
      rows.push({ name: ue.name, sem: sem.name, need, started: r.avg != null });
    }
    if (!rows.some(r => r.started)) return `<p>Saisis d'abord quelques notes : je pourrai alors te dire quoi viser dans chaque UE.</p>` + link("calculateur.html", "Saisir mes notes");
    const lines = rows.filter(r => r.started).sort((a, b) => b.need - a.need).slice(0, 5).map(r => {
      const v = r.need === 0 ? "assurée" : r.need === Infinity ? "hors d'atteinte" : `vise <b>${fmt(r.need)}</b>`;
      return `<li>${esc(r.name)} : ${v}</li>`;
    }).join("");
    return `<p>Note minimale à obtenir sur chaque note restante, pour les UE commencées :</p><ul>${lines}</ul>` + link("prevision.html", "Voir le détail dans la Prévision");
  }

  const TOPICS = [
    { id: "status", q: "Où en est mon semestre ?", a: semesterStatus },
    { id: "target", q: "Quelle note dois-je viser ?", a: targets },
    { id: "avg", q: "Comment est calculée la moyenne d'une UE ?", a: () =>
      `<p>C'est une moyenne pondérée : chaque matière compte selon son coefficient.</p><p class="as-formula">Σ (note × coef) ÷ Σ coef</p><p>Tant qu'il manque des notes, la moyenne n'utilise que celles qui sont saisies.</p>` + link("aide.html#moyenne", "Voir un exemple") },
    { id: "seuil", q: "C'est quoi une note seuil ?", a: () =>
      `<p>C'est la note minimale à avoir dans une matière. En dessous, l'UE n'est pas validée, même avec 10 de moyenne.</p><p>Dans le Calculateur, une matière sous son seuil passe en rouge.</p>` + link("aide.html#seuil", "En savoir plus") },
    { id: "valid", q: "Comment valider une UE ?", a: () =>
      `<p><b>UE Ressources</b> : moyenne d'au moins ${cfg.passMark} et toutes les notes seuils atteintes.</p><p><b>UE SAE</b> : chaque matière doit atteindre sa note de validation.</p><p>Sinon : FX (moyenne entre ${cfg.fxMark} et ${cfg.passMark}, ou seuil raté) ou F (moyenne sous ${cfg.fxMark}), puis rattrapage.</p>` + link("aide.html#validation", "Tous les cas") },
    { id: "comp", q: "Comment marche la compensation S1 / S2 ?", a: () =>
      `<p>Le jury peut valider le S1 grâce au S2 si le S2 est entièrement validé et que chaque UE a une moyenne (S1 + S2) ÷ 2 d'au moins 10.</p><p>Ce n'est pas automatique : c'est une décision du jury.</p>` + link("aide.html#compensation", "Lire la règle") },
    { id: "privacy", q: "Mes notes sont-elles enregistrées ?", a: () =>
      `<p>Oui, mais seulement dans ce navigateur, sur cet appareil. Rien n'est envoyé.</p><p>Pour les retrouver ailleurs, utilise « Sauvegarder » en bas du Calculateur, puis « Restaurer » sur l'autre appareil.</p>` },
    { id: "official", q: "Le résultat est-il officiel ?", a: () =>
      `<p>Non, c'est une estimation fondée sur le règlement. Seuls tes résultats publiés et la décision du jury font foi.</p>` + link("aide.html#verifier", "Vérifier un calcul") },
  ];
  const ACTIONS = [
    { id: "top", label: "Remonter en haut", run: () => { close(); window.__lenis ? window.__lenis.scrollTo(0, { duration: 1 }) : scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" }); } },
    { id: "tuto", label: "Revoir le tutoriel", run: () => { close(); Tutorial.open(); } },
  ];

  /* ---------- panneau ---------- */
  const panel = document.createElement("section");
  panel.className = "assistant glass-1";
  panel.id = "assistant";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Assistant rosée");
  panel.innerHTML = `
    <header class="as-head">
      <div class="as-who">${logoSVG(20)}<div><b>Assistant rosée</b><span>Réponses toutes prêtes · rien n'est envoyé</span></div></div>
      <button type="button" class="as-close" aria-label="Fermer l'assistant">${icon("x")}</button>
    </header>
    <div class="as-log" aria-live="polite"></div>
    <div class="as-chips" role="group" aria-label="Questions proposées"></div>`;
  document.body.append(panel);
  const log = panel.querySelector(".as-log"), chips = panel.querySelector(".as-chips");
  btn.setAttribute("aria-controls", "assistant");
  btn.setAttribute("aria-expanded", "false");

  const asked = new Set();
  function drawChips() {
    const left = TOPICS.filter(t => !asked.has(t.id));
    chips.innerHTML = left.map(t => `<button type="button" class="as-chip" data-q="${t.id}">${esc(t.q)}</button>`).join("")
      + ACTIONS.map(a => `<button type="button" class="as-chip as-action" data-act="${a.id}">${esc(a.label)}</button>`).join("");
  }

  function bubble(cls, html) {
    const b = document.createElement("div");
    b.className = "as-msg " + cls;
    b.innerHTML = html;
    log.append(b);
    log.scrollTop = log.scrollHeight;
    if (window.gsap && !REDUCED) gsap.from(b, { y: 10, opacity: 0, duration: .3, ease: "power2.out" });
    return b;
  }

  let busy = false;
  function ask(id) {
    const t = TOPICS.find(x => x.id === id);
    if (!t || busy) return;
    busy = true;
    asked.add(id);
    bubble("me", esc(t.q));
    drawChips();
    const typing = bubble("bot typing", "<span></span><span></span><span></span>");
    setTimeout(() => {
      typing.remove();
      bubble("bot", t.a());
      busy = false;
      if (asked.size === TOPICS.length) { asked.clear(); drawChips(); }
    }, REDUCED ? 0 : 550);
  }

  chips.addEventListener("click", (e) => {
    const c = e.target.closest(".as-chip"); if (!c) return;
    if (c.dataset.q) ask(c.dataset.q);
    else ACTIONS.find(a => a.id === c.dataset.act)?.run();
  });

  function open() {
    if (!panel.hidden) return;
    panel.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    btn.classList.add("is-open");
    if (!log.children.length) {
      bubble("bot", `<p>Bonjour ! Je réponds aux questions les plus fréquentes sur tes notes. Choisis-en une ci-dessous.</p>`);
      drawChips();
    }
    if (window.gsap && !REDUCED) gsap.fromTo(panel, { y: 16, opacity: 0, scale: .97, transformOrigin: "100% 100%" }, { y: 0, opacity: 1, scale: 1, duration: .35, ease: "power3.out" });
    panel.querySelector(".as-chip")?.focus();
  }
  function close() {
    if (panel.hidden) return;
    btn.setAttribute("aria-expanded", "false");
    btn.classList.remove("is-open");
    const done = () => { panel.hidden = true; };
    if (window.gsap && !REDUCED) gsap.to(panel, { y: 12, opacity: 0, scale: .97, duration: .2, ease: "power1.in", onComplete: done }); else done();
  }

  btn.addEventListener("click", () => (panel.hidden ? open() : close()));
  panel.querySelector(".as-close").addEventListener("click", () => { close(); btn.focus(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { close(); btn.focus(); } });
  document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) close(); });
})();
