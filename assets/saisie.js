"use strict";
/* rosée — saisie guidée.
   On choisit le semestre, les UE et le type de parcours, puis un écran plein affiche les notes une par une.
   Chaque note est enregistrée dès qu'elle est tapée, comme dans le Calculateur. */
(() => {
  const { cfg, esc, fmt } = GC;
  const tabs = semesterTabs(document.getElementById("tabs"));
  const view = document.getElementById("view");
  const sem = () => cfg.semesters.find(s => s.id === tabs.current);
  let mode = store.get("rosee.entry.mode") === "all" ? "all" : "missing";
  const skipped = new Set(); // UE décochées

  /* ---------- liste des notes ---------- */
  const items = (s) => s.ues.flatMap(ue => ue.ecues.flatMap(ec => ec.evals.map(v => ({ s, ue, ec, v, k: GC.key(s.id, ue.id, ec.id, v.id) }))));
  const wanted = (q) => mode === "all" || GC.get(q.k) == null;
  const queue = (s) => items(s).filter(q => !skipped.has(q.ue.id) && wanted(q));

  /* ---------- écran de départ ---------- */
  function drawSetup() {
    const s = sem(), list = items(s), missing = list.filter(q => GC.get(q.k) == null).length;
    view.innerHTML = `<section class="entry-setup glass-2" data-reveal>
      <div class="es-count">
        <span class="label">Notes à saisir</span>
        <span class="es-n mono" data-o="n">–</span>
        <span class="es-sub" data-o="time"></span>
      </div>
      <div class="es-options">
        <fieldset class="es-group"><legend class="label">Quelles notes ?</legend>
          <div class="seg-toggle" role="radiogroup" aria-label="Quelles notes">
            <button type="button" role="radio" data-mode="missing">Celles qui manquent<small>${missing} sur ${list.length}</small></button>
            <button type="button" role="radio" data-mode="all">Toutes, pour vérifier<small>${list.length}</small></button>
          </div>
        </fieldset>
        <fieldset class="es-group"><legend class="label">UE à parcourir</legend>
          <div class="es-ues">${s.ues.map(ue => `<label class="chip-check">
            <input type="checkbox" data-ue="${esc(ue.id)}"${skipped.has(ue.id) ? "" : " checked"}>
            <span>${icon("check", "ic tick")}${esc(ue.name)}<small data-c="${esc(ue.id)}"></small></span></label>`).join("")}</div>
        </fieldset>
      </div>
      <div class="es-go">
        <button type="button" class="btn primary big" id="start">${icon("play")}Commencer la saisie</button>
        <p class="es-hint">En plein écran, une note à la fois. <kbd>Entrée</kbd> pour valider, <kbd>Échap</kbd> pour quitter.
          Chaque note est enregistrée tout de suite : tu peux t'arrêter quand tu veux.</p>
      </div>
    </section>`;
    refresh();
    reveal(view);
  }

  function refresh() {
    const s = sem(), q = queue(s), all = items(s);
    const n = view.querySelector('[data-o="n"]'); if (!n) return;
    n.textContent = q.length;
    view.querySelector('[data-o="time"]').textContent = q.length
      ? `environ ${Math.max(1, Math.round(q.length * 7 / 60))} min`
      : mode === "missing" && !all.some(x => GC.get(x.k) == null) ? "Tout est déjà saisi pour ce semestre" : "Choisis au moins une UE";
    s.ues.forEach(ue => { view.querySelector(`[data-c="${CSS.escape(ue.id)}"]`).textContent = all.filter(x => x.ue === ue && wanted(x)).length; });
    view.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.mode === mode)));
    view.querySelector("#start").disabled = !q.length;
  }

  view.addEventListener("click", (e) => {
    const m = e.target.closest("[data-mode]");
    if (m) { mode = m.dataset.mode; store.set("rosee.entry.mode", mode); refresh(); return; }
    const go = e.target.closest("#start");
    if (go && !go.disabled) start(queue(sem()), go);
  });
  view.addEventListener("change", (e) => {
    const id = e.target.dataset?.ue; if (!id) return;
    e.target.checked ? skipped.delete(id) : skipped.add(id);
    refresh();
  });
  tabs.onChange(() => { skipped.clear(); drawSetup(); });

  /* ---------- plein écran ---------- */
  let W = null;

  function start(q, from) {
    const el = document.createElement("div");
    el.className = "wizard";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Saisie guidée");
    el.innerHTML = `
      <div class="wz-top">
        <div class="wz-brand">${logoSVG(18)}<span>Saisie guidée · ${esc(q[0].s.name)}</span></div>
        <div class="wz-count mono" aria-live="polite"><span data-o="i">1</span> / ${q.length}</div>
        <button type="button" class="wz-close" aria-label="Quitter la saisie">${icon("x")}</button>
      </div>
      <div class="wz-progress" aria-hidden="true"><span></span></div>
      <div class="wz-stage"><div class="wz-card glass-1"></div></div>
      <p class="wz-keys"><kbd>Entrée</kbd> valider · <kbd>Maj</kbd>+<kbd>Entrée</kbd> précédente · <kbd>Échap</kbd> quitter</p>`;
    document.body.append(el);
    document.documentElement.classList.add("wz-on");
    window.__lenis?.stop();
    W = { el, q, i: 0, changed: new Set(), card: el.querySelector(".wz-card") };

    // ouverture : l'écran s'étend comme une goutte depuis le bouton
    const r = from.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (window.gsap) gsap.fromTo(el, { clipPath: `circle(0px at ${x}px ${y}px)` },
      { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`, duration: .7, ease: "power3.inOut", clearProps: "clipPath" });
    render(0);

    el.addEventListener("click", onClick);
    el.addEventListener("input", onInput);
    el.addEventListener("keydown", onKey);
  }

  function close() {
    if (!W) return;
    const { el } = W; W = null;
    document.removeEventListener("keydown", trapEsc);
    const done = () => { el.remove(); document.documentElement.classList.remove("wz-on"); window.__lenis?.start(); drawSetup(); document.getElementById("start")?.focus(); };
    if (window.gsap) gsap.to(el, { opacity: 0, scale: .985, duration: .3, ease: "power2.in", onComplete: done }); else done();
  }
  const trapEsc = (e) => { if (e.key === "Escape" && W) close(); };

  /* Affiche la note n° i (ou l'écran de fin), avec un glissement dans le sens du parcours. */
  function render(i, dir = 1) {
    const { card, q } = W;
    const paint = () => {
      W.i = i;
      W.el.querySelector('[data-o="i"]').textContent = Math.min(i + 1, q.length);
      const p = W.el.querySelector(".wz-progress span");
      tween(p, { width: `${(i / q.length) * 100}%`, duration: .5, ease: "power2.out" });
      if (!window.gsap) p.style.width = `${(i / q.length) * 100}%`;
      card.innerHTML = i < q.length ? question(q[i], i) : finish();
      if (i < q.length) live(q[i]);
      if (window.gsap) gsap.fromTo(card.children, { y: 26 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .035, ease: "power3.out" });
      (card.querySelector(".wz-input") || card.querySelector(".btn.primary"))?.focus({ preventScroll: true });
    };
    if (card.children.length && window.gsap) gsap.to(card.children, { y: -18 * dir, opacity: 0, duration: .18, stagger: .015, ease: "power1.in", onComplete: paint });
    else paint();
    document.addEventListener("keydown", trapEsc);
  }

  function question({ s, ue, ec, v, k }, i) {
    const multi = ec.evals.length > 1;
    const pct = ec.evals.reduce((t, x) => t + x.coef, 0) === 100;
    const val = GC.get(k);
    const newEc = i === 0 || W.q[i - 1].ec !== ec;
    return `
      <div class="wz-head">
        ${dropGauge(`Moyenne de ${ue.name}`)}
        <div>
          <p class="wz-path">${esc(ue.name)}<span>${ue.type === "sae" ? "UE SAE" : "UE Ressources"} · ${ue.ects} ECTS</span></p>
          <h2 class="wz-ecue${newEc ? " is-new" : ""}">${esc(ec.name)}</h2>
        </div>
      </div>
      <div class="wz-q">
        <p class="wz-eval">${multi ? esc(v.name) : "Note de la matière"}</p>
        <p class="wz-chips">
          ${multi ? `<span class="chip">${pct ? `${GC.fmtCoef(v.coef)} % de la matière` : `coef ${GC.fmtCoef(v.coef)}`}</span>` : ""}
          ${v.type ? `<span class="chip">${esc(v.type)}</span>` : ""}
          <span class="chip">coef ${GC.fmtCoef(ec.coef)} dans l'UE</span>
          ${ec.seuil ? `<span class="chip chip-seuil">seuil ${GC.fmtCoef(ec.seuil)}</span>` : ""}
          ${multi ? `<span class="chip chip-muted">évaluation ${ec.evals.indexOf(v) + 1} sur ${ec.evals.length}</span>` : ""}
        </p>
        ${v.detail ? `<p class="wz-detail">${esc(v.detail)}</p>` : ""}
      </div>
      <label class="wz-field">
        <input class="wz-input mono" type="text" inputmode="decimal" autocomplete="off" placeholder="–" data-k="${esc(k)}"
          aria-label="${esc(`${ec.name}, ${multi ? v.name : "note"}, sur 20`)}" value="${val == null ? "" : String(val).replace(".", ",")}">
        <span class="wz-unit mono">/20</span>
      </label>
      <p class="wz-error" role="alert" hidden>Une note entre 0 et 20, avec une virgule si besoin.</p>
      <div class="wz-live" aria-live="polite">
        <div><span class="label">${multi ? "Moyenne de la matière" : "Matière"}</span><b class="mono" data-o="ec">–</b></div>
        <div><span class="label">Moyenne de l'UE</span><b class="mono" data-o="ue">–</b></div>
        <div><span class="label">Statut de l'UE</span><span data-o="st"></span></div>
      </div>
      <div class="wz-actions">
        <button type="button" class="btn ghost" data-act="prev"${i === 0 ? " disabled" : ""}>${icon("arrow", "ic flip")}Précédente</button>
        <span class="wz-spacer"></span>
        <button type="button" class="btn ghost" data-act="skip">Passer</button>
        <button type="button" class="btn primary" data-act="next">${val == null ? "Valider" : "Suivante"}${icon("arrow")}</button>
      </div>`;
  }

  function live({ s, ue, ec }) {
    const card = W.card, r = GC.ueResult(s, ue), i = ue.ecues.indexOf(ec);
    card.querySelector('[data-o="ec"]').textContent = r.avgs[i] == null ? "–" : `${fmt(r.avgs[i])}`;
    card.querySelector('[data-o="ec"]').classList.toggle("txt-bad", r.below[i]);
    card.querySelector('[data-o="ue"]').textContent = fmt(r.avg);
    card.querySelector('[data-o="st"]').innerHTML = GC.pill(r.status);
    setDrop(card.querySelector(".drop"), r.avg, GC.tone(r.status));
  }

  function finish() {
    const s = W.q[0].s, st = GC.semStats(s);
    const below = s.ues.filter((ue, i) => st.res[i].below.some(Boolean)).map(ue => esc(ue.name));
    return `
      <div class="wz-end">
        <div class="wz-done">${icon("check")}</div>
        <h2>Saisie terminée</h2>
        <p>${W.changed.size ? `${W.changed.size} note${W.changed.size > 1 ? "s" : ""} enregistrée${W.changed.size > 1 ? "s" : ""} pendant ce parcours.` : "Aucune note modifiée pendant ce parcours."}</p>
      </div>
      <div class="wz-live wz-recap">
        <div><span class="label">ECTS acquis</span><b class="mono">${st.ects}/${st.total}</b></div>
        <div><span class="label">Notes saisies</span><b class="mono">${st.entered}/${st.count}</b></div>
        <div><span class="label">UE complètes</span><b class="mono">${st.done}/${st.n}</b></div>
      </div>
      ${below.length ? `<p class="wz-warn">Sous la note seuil dans : ${below.join(", ")}.</p>` : ""}
      <div class="wz-actions wz-end-actions">
        <button type="button" class="btn ghost" data-act="restart">Recommencer</button>
        <span class="wz-spacer"></span>
        <a class="btn" href="${pageURL("calculateur/")}">Ouvrir le Calculateur</a>
        <a class="btn primary" href="${pageURL("bilan/")}">Voir le bilan${icon("arrow")}</a>
      </div>`;
  }

  /* ---------- interactions ---------- */
  function current() { return W && W.i < W.q.length ? W.q[W.i] : null; }

  function onInput(e) {
    const inp = e.target.closest(".wz-input"); if (!inp) return;
    const { ok, value } = GC.parse(inp.value);
    inp.classList.toggle("invalid", !ok);
    inp.setAttribute("aria-invalid", String(!ok));
    W.card.querySelector(".wz-error").hidden = ok;
    if (!ok) return;
    GC.set(inp.dataset.k, value);
    W.changed.add(inp.dataset.k);
    W.card.querySelector('[data-act="next"]').firstChild.textContent = value == null ? "Valider" : "Suivante";
    live(current());
  }

  function next() {
    const inp = W.card.querySelector(".wz-input");
    if (inp && !GC.parse(inp.value).ok) {
      W.card.querySelector(".wz-error").hidden = false;
      if (window.gsap) gsap.fromTo(inp.parentNode, { x: -8 }, { x: 0, duration: .5, ease: "elastic.out(1, .3)" });
      inp.focus();
      return;
    }
    if (W.i < W.q.length) {
      const d = W.card.querySelector(".drop");
      if (inp?.value.trim() && d && window.gsap) gsap.fromTo(d, { scale: 1.12 }, { scale: 1, duration: .5, ease: "elastic.out(1, .4)" });
      render(W.i + 1, 1);
    }
  }
  const prev = () => { if (W.i > 0) render(W.i - 1, -1); };

  function onClick(e) {
    if (e.target.closest(".wz-close")) return close();
    const a = e.target.closest("[data-act]")?.dataset.act;
    if (a === "next") next();
    else if (a === "skip") render(W.i + 1, 1);
    else if (a === "prev") prev();
    else if (a === "restart") render(0, -1);
  }

  function onKey(e) {
    if (e.key === "Enter" && !e.target.closest("a, button")) { e.preventDefault(); e.shiftKey ? prev() : next(); }
    // focus piégé dans le plein écran
    if (e.key === "Tab") {
      const f = [...W.el.querySelectorAll("button:not([disabled]), a[href], input")];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  drawSetup();
})();
