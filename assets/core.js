"use strict";
/* rosée — moteur de calcul, composants graphiques, motion et tutoriel (partagé par toutes les pages). */

/* Racine du site, déduite de l'emplacement de ce fichier (assets/core.js) : les liens marchent
   depuis n'importe quelle page, en ligne comme en fichier local. En local (file://) un dossier
   ne s'ouvre pas tout seul sur son index.html : on l'ajoute. */
const ROOT = new URL("../", document.currentScript.src).href;
const LOCAL = location.protocol === "file:";
function pageURL(p = "") {
  const [path, hash] = p.split("#");
  return ROOT + path + (LOCAL && (!path || path.endsWith("/")) ? "index.html" : "") + (hash ? "#" + hash : "");
}
if (LOCAL) document.querySelectorAll("a[href]").forEach(a => {
  const u = new URL(a.href);
  if (u.protocol === "file:" && u.pathname.endsWith("/")) { u.pathname += "index.html"; a.href = u.href; }
});

if (window.gsap) {
  gsap.defaults({ ease: "power3.out", duration: 0.4 });
  if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
}
const tween = (target, vars) => (window.gsap ? gsap.to(target, vars) : null);

/* ---------- stockage sûr ---------- */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

/* ---------- moteur ---------- */
const GC = (() => {
  const cfg = window.GRADE_CONFIG;
  cfg.passMark ??= 10; cfg.fxMark ??= 8;
  for (const s of cfg.semesters) for (const u of s.ues) for (const e of u.ecues) {
    e.coef ??= 1; e.seuil ??= 0;
    if (!e.evals || !e.evals.length) e.evals = [{ id: "note", name: "Note", coef: 1 }];
  }

  const KEY = "rosee.grades";
  if (!store.get(KEY) && store.get("seuil.grades")) store.set(KEY, store.get("seuil.grades")); // migration
  let grades = {};
  try { grades = JSON.parse(store.get(KEY) || "{}") || {}; } catch { grades = {}; }

  const key = (s, u, e, v) => `${s}/${u}/${e}/${v}`;
  const get = (k) => (k in grades ? grades[k] : null);
  const set = (k, n) => { if (n == null) delete grades[k]; else grades[k] = n; store.set(KEY, JSON.stringify(grades)); };

  function wavg(pairs) {
    let s = 0, w = 0;
    for (const [n, c] of pairs) if (n != null) { s += n * c; w += c; }
    return w ? s / w : null;
  }
  const ecueAvg = (sem, ue, ec, fill = null) => wavg(ec.evals.map(v => [get(key(sem.id, ue.id, ec.id, v.id)) ?? fill, v.coef]));
  const ecueComplete = (sem, ue, ec) => ec.evals.every(v => get(key(sem.id, ue.id, ec.id, v.id)) != null);

  function ueResult(sem, ue, fill = null) {
    const avgs = ue.ecues.map(ec => ecueAvg(sem, ue, ec, fill));
    const avg = wavg(ue.ecues.map((ec, i) => [avgs[i], ec.coef]));
    const complete = ue.ecues.every(ec => ecueComplete(sem, ue, ec));
    const below = ue.ecues.map((ec, i) => avgs[i] != null && avgs[i] < ec.seuil);
    const allIn = avgs.every(a => a != null);
    const valid = allIn && !below.some(Boolean) && (ue.type === "sae" || avg >= cfg.passMark);
    let status = "empty";
    if (avg != null) {
      if (!complete) status = below.some(Boolean) ? "risk" : "progress";
      else if (valid) status = "valid";
      else status = avg < cfg.fxMark ? "F" : "FX";
    }
    return { avgs, avg, complete, valid, below, status };
  }

  function neededForUe(sem, ue) {
    const ok = (x) => ueResult(sem, ue, x).valid;
    if (ok(0)) return 0;
    if (!ok(20)) return Infinity;
    let lo = 0, hi = 20;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; ok(m) ? (hi = m) : (lo = m); }
    return Math.ceil(hi * 100) / 100;
  }

  function semStats(sem) {
    const res = sem.ues.map(ue => ueResult(sem, ue));
    let ects = 0, total = 0, done = 0, failed = 0, entered = 0, count = 0;
    sem.ues.forEach((ue, i) => {
      total += ue.ects;
      if (res[i].complete) { done++; if (res[i].valid) ects += ue.ects; else failed++; }
      for (const ec of ue.ecues) for (const v of ec.evals) { count++; if (get(key(sem.id, ue.id, ec.id, v.id)) != null) entered++; }
    });
    return { res, ects, total, done, failed, n: sem.ues.length, entered, count };
  }

  const fmt = (x, d = 2) => (x == null || isNaN(x) || !isFinite(x) ? "–" : x.toFixed(d).replace(".", ","));
  const fmtCoef = (x) => fmt(x, x % 1 ? 1 : 0);
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const parse = (raw) => {
    raw = String(raw).trim().replace(",", ".");
    if (raw === "") return { ok: true, value: null };
    const n = Number(raw);
    return { ok: raw !== "" && !isNaN(n) && n >= 0 && n <= 20, value: n };
  };

  const STATUS = {
    empty: ["Pas encore de note", "muted"],
    progress: ["En cours", "info"],
    risk: ["Sous un seuil", "bad"],
    valid: ["Validée", "ok"],
    FX: ["Rattrapage · FX", "warn"],
    F: ["Rattrapage · F", "bad"],
  };
  const tone = (status) => STATUS[status][1];
  const pill = (status, label) => `<span class="pill pill-${tone(status)}">${label || STATUS[status][0]}</span>`;

  function exportGrades() {
    const blob = new Blob([JSON.stringify({ app: "rosee", version: cfg.version, grades }, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "mes-notes-rosee.json" });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function importGrades(file, done) {
    file.text().then(t => {
      try {
        const d = JSON.parse(t); const g = d.grades || d;
        if (!g || typeof g !== "object") throw 0;
        grades = g; store.set(KEY, JSON.stringify(grades)); done(true);
      } catch { done(false); }
    });
  }
  function clearGrades() { grades = {}; store.del(KEY); }

  return { cfg, key, get, set, ecueAvg, ecueComplete, ueResult, neededForUe, semStats, fmt, fmtCoef, esc, parse, pill, tone, exportGrades, importGrades, clearGrades };
})();

/* ---------- icônes (tracé 1,5 px, style Lucide) ---------- */
const ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  calc: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01"/>',
  save: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 17v3h16v-3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
};
ICON.chevron = '<path d="m6 9 6 6 6-6"/>';
ICON.pen = '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>';
ICON.sum = '<path d="M5 20v-8M12 20V5M19 20v-5M3 20h18"/>';
ICON.play = '<path d="M8 5.5v13a.5.5 0 0 0 .77.42l10-6.5a.5.5 0 0 0 0-.84l-10-6.5A.5.5 0 0 0 8 5.5Z"/>';
ICON.print = '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>';
ICON.check = '<path d="m5 12.5 4.5 4.5L19 7.5"/>';
const icon = (n, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- la goutte : logo et jauge ---------- */
const DROP_PATH = "M50 4C50 4 12 50 12 81a38 38 0 0 0 76 0C88 50 50 4 50 4Z";
const WAVE_PATH = "M-100 0q12.5-5 25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0V140H-100Z";
const dropY = (avg) => (avg == null ? 128 : 120 - (Math.max(0, Math.min(20, avg)) / 20) * 116);
let dropSeq = 0;

/* Surface de l'eau du logo : a = amplitude de la vague (0 = surface plate). */
const logoWave = (a) => `M-100 0q12.5 ${-a} 25 0${"t25 0".repeat(11)}V140H-100Z`;

function logoSVG(size = 20) {
  const id = "lg" + (++dropSeq);
  return `<svg class="logo" width="${size * 0.8}" height="${size}" viewBox="0 0 100 124" aria-hidden="true">
    <clipPath id="${id}"><path d="${DROP_PATH}"/></clipPath>
    <g clip-path="url(#${id})"><g class="logo-level" transform="translate(0 62)"><path class="logo-water" d="${logoWave(0)}"/></g></g>
    <path d="${DROP_PATH}" fill="none" stroke="currentColor" stroke-width="9"/></svg>`;
}

/* Survol du logo : l'eau ondule et monte un peu, puis revient se poser sur le 10/20. */
function bindLogoHover(link) {
  if (!window.gsap || !link) return;
  const level = link.querySelector(".logo-level"), water = link.querySelector(".logo-water");
  if (!level || !water) return;
  const st = { a: 0, y: 62 };
  const draw = () => { water.setAttribute("d", logoWave(st.a)); level.setAttribute("transform", `translate(0 ${st.y})`); };
  let drift = null, settle = null;
  const enter = () => {
    settle?.kill();
    if (!drift) drift = gsap.to(water, { x: 50, duration: 1.1, ease: "none", repeat: -1 });
    gsap.to(st, { a: 9, y: 50, duration: .5, ease: "sine.out", onUpdate: draw, overwrite: true });
  };
  const leave = () => {
    settle = gsap.to(st, { a: 0, y: 62, duration: .7, ease: "sine.inOut", onUpdate: draw, overwrite: true,
      onComplete: () => { drift?.kill(); drift = null; gsap.set(water, { x: 0 }); } });
  };
  link.addEventListener("pointerenter", enter);
  link.addEventListener("pointerleave", leave);
  link.addEventListener("focus", enter);
  link.addEventListener("blur", leave);
}

/* Jauge-goutte : l'eau monte avec la moyenne, le pointillé est le 10/20. */
function dropGauge(label = "") {
  const id = "dg" + (++dropSeq);
  return `<svg class="drop" viewBox="0 0 100 124" role="img" aria-label="${GC.esc(label)}" data-tone="muted">
    <clipPath id="${id}"><path d="${DROP_PATH}"/></clipPath>
    <g clip-path="url(#${id})">
      <rect width="100" height="124" class="drop-bg"/>
      <g class="drop-water" transform="translate(0 128)"><path class="drop-wave" d="${WAVE_PATH}"/></g>
    </g>
    <path d="${DROP_PATH}" class="drop-edge"/>
    <line x1="2" x2="98" y1="62" y2="62" class="drop-pass"/>
  </svg>`;
}
function setDrop(svg, avg, t) {
  if (!svg) return;
  svg.dataset.tone = t;
  const water = svg.querySelector(".drop-water");
  const y = dropY(avg);
  if (window.gsap) tween(water, { y, duration: 0.9, ease: "sine.inOut" });
  else water.setAttribute("transform", `translate(0 ${y})`);
  const wave = svg.querySelector(".drop-wave");
  if (window.gsap && !wave._t) wave._t = gsap.to(wave, { x: 50, duration: 3.4 + Math.random(), ease: "none", repeat: -1 });
}

/* Chiffres qui montent vers leur valeur. */
function countTo(el, value, d = 2) {
  if (!el) return;
  if (value == null || !isFinite(value) || !window.gsap) { el.textContent = GC.fmt(value, d); el._v = value; return; }
  const o = { v: el._v ?? 0 };
  el._v = value;
  tween(o, { v: value, duration: 0.8, onUpdate: () => (el.textContent = GC.fmt(o.v, d)) });
}

/* Barre de note 0–20 avec repère du 10 et de la note seuil. */
function gradeBar(ec) {
  const s = ec.seuil ? `<span class="gb-seuil" style="left:${(ec.seuil / 20) * 100}%"></span>` : "";
  return `<div class="gb" data-tip="">
    <span class="gb-target"></span><span class="gb-fill"></span>
    <span class="gb-pass"></span>${s}</div>`;
}
function setBar(el, value, { below = false, target = null, label = "" } = {}) {
  if (!el) return;
  const fill = el.querySelector(".gb-fill"), tg = el.querySelector(".gb-target");
  el.classList.toggle("is-below", below);
  tween(fill, { width: value == null ? "0%" : `${(value / 20) * 100}%`, duration: 0.6 });
  if (tg) tween(tg, { width: target == null || !isFinite(target) ? "0%" : `${(Math.min(target, 20) / 20) * 100}%`, duration: 0.6 });
  el.dataset.tip = label;
}

/* ---------- infobulle partagée ---------- */
(() => {
  const tip = document.createElement("div");
  tip.className = "tip"; tip.setAttribute("role", "tooltip"); tip.hidden = true;
  document.addEventListener("DOMContentLoaded", () => document.body.append(tip));
  function show(el) {
    const t = el.dataset.tip; if (!t) return hide();
    tip.innerHTML = t; tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
    tip.style.top = (r.top + scrollY - tip.offsetHeight - 10) + "px";
  }
  function hide() { tip.hidden = true; }
  document.addEventListener("pointerover", (e) => { const el = e.target.closest?.("[data-tip]"); el ? show(el) : hide(); });
  document.addEventListener("focusin", (e) => { const el = e.target.closest?.("[data-tip]"); if (el) show(el); });
  document.addEventListener("scroll", hide, { passive: true });
})();

/* ---------- onde au clic ---------- */
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest?.(".btn"); if (!b || !window.gsap) return;
  const r = b.getBoundingClientRect(), s = document.createElement("span");
  s.className = "ripple"; s.style.left = e.clientX - r.left + "px"; s.style.top = e.clientY - r.top + "px";
  b.append(s);
  gsap.to(s, { scale: 28, opacity: 0, duration: 0.7, ease: "power2.out", onComplete: () => s.remove() });
});

/* ---------- message bref ---------- */
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast glass-1"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.append(t);
  if (window.gsap) gsap.timeline().from(t, { y: 20, opacity: 0, duration: 0.3 }).to(t, { y: 10, opacity: 0, duration: 0.3, delay: 2.2, onComplete: () => t.remove() });
  else setTimeout(() => t.remove(), 2800);
}

/* ---------- en-tête et pied ---------- */
(function layout() {
  const page = document.body.dataset.page;
  const links = [
    [pageURL(""), "home", "Accueil", "home"],
    [pageURL("calculateur/"), "calc", "Calculateur", "calc"],
    [pageURL("saisie/"), "entry", "Saisie", "pen"],
    [pageURL("prevision/"), "predict", "Prévision", "target"],
    [pageURL("bilan/"), "summary", "Bilan", "sum"],
    [pageURL("aide/"), "help", "Aide", "help"],
  ];
  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `<div class="bar glass-1">
    <a class="brand" href="${pageURL("")}" aria-label="rosée, accueil">${logoSVG(22)}<span>rosée</span></a>
    <nav class="site-nav" aria-label="Navigation principale">${links.map(([href, id, label, ic]) =>
      `<a href="${href}"${id === page ? ' aria-current="page"' : ""}>${icon(ic)}<span>${label}</span></a>`).join("")}</nav></div>`;
  document.body.prepend(header);
  bindLogoHover(header.querySelector(".brand"));

  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = `<div class="foot-in">
    <div class="brand small">${logoSVG(16)}<span>rosée</span></div>
    <p>Maquette ${GC.esc(GC.cfg.version || "")}. Tes notes restent sur cet appareil.</p>
    <p>Outil d'estimation non officiel. Le règlement pédagogique et le jury font foi.</p></div>`;
  document.body.append(footer);

  const bg = document.createElement("div");
  bg.className = "ambient"; bg.setAttribute("aria-hidden", "true");
  bg.innerHTML = `<span class="am a"></span><span class="am b"></span><span class="am c"></span>`;
  document.body.prepend(bg);
  if (window.gsap) {
    gsap.to(".am.a", { x: "6vw", y: "4vh", duration: 18, ease: "sine.inOut", yoyo: true, repeat: -1 });
    gsap.to(".am.b", { x: "-5vw", y: "6vh", duration: 22, ease: "sine.inOut", yoyo: true, repeat: -1 });
  }
})();

/* ---------- repère de lecture : la goutte qui se remplit ---------- */
(function scrollDrop() {
  const id = "sd" + (++dropSeq);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "scroll-drop glass-1";
  btn.innerHTML = `<svg viewBox="0 0 100 124" aria-hidden="true">
      <clipPath id="${id}"><path d="${DROP_PATH}"/></clipPath>
      <g clip-path="url(#${id})"><rect width="100" height="124" class="sd-bg"/>
        <g class="sd-level" transform="translate(0 128)"><path class="sd-water" d="${logoWave(0)}"/></g></g>
      <path d="${DROP_PATH}" class="sd-edge"/></svg>
    <span class="sd-pct" aria-hidden="true">0 %</span>`;
  document.body.append(btn);
  const level = btn.querySelector(".sd-level"), water = btn.querySelector(".sd-water"), pct = btn.querySelector(".sd-pct");
  const st = { a: 0 };
  let drift = null, calm = null, shown = false, lastPct = -1;

  const progress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  };
  // La goutte est toujours là (elle ouvre l'assistant). Son eau suit la lecture ; le pourcentage n'apparaît qu'en cours de défilement.
  btn.classList.add("on");
  function update() {
    const max = document.documentElement.scrollHeight - innerHeight;
    const scrolling = max > 80 && scrollY > 40;
    if (scrolling !== shown) { shown = scrolling; btn.classList.toggle("reading", scrolling); }
    const p = max > 80 ? progress() : 0, n = Math.round(p * 100);
    level.setAttribute("transform", `translate(0 ${max > 80 ? 120 - p * 116 : 62})`); // page courte : eau posée sur le 10
    if (n !== lastPct) { lastPct = n; pct.textContent = n + " %"; btn.setAttribute("aria-label", `Ouvrir l'assistant rosée${max > 80 ? ` (${n} % de la page lu)` : ""}`); }
  }
  // l'eau ondule pendant le défilement, puis se calme
  function stir() {
    if (!window.gsap) return;
    if (!drift) drift = gsap.to(water, { x: 50, duration: 1.2, ease: "none", repeat: -1 });
    gsap.to(st, { a: 6, duration: .25, overwrite: true, onUpdate: () => water.setAttribute("d", logoWave(st.a)) });
    clearTimeout(calm);
    calm = setTimeout(() => gsap.to(st, { a: 0, duration: .6, ease: "sine.out", overwrite: true,
      onUpdate: () => water.setAttribute("d", logoWave(st.a)),
      onComplete: () => { drift?.kill(); drift = null; gsap.set(water, { x: 0 }); } }), 180);
  }
  addEventListener("scroll", () => { update(); stir(); }, { passive: true });
  addEventListener("resize", update);
  addEventListener("load", update);
  update();
})();

/* Apparition des éléments [data-reveal] : visibles par défaut, animés seulement si GSAP est là. */
/* onReveal : lance fn quand la page devient visible (tout de suite, ou à l'ouverture de l'onde / de la marée). */
const onReveal = (fn) => (window.__roseeCover ? addEventListener("rosee:reveal", fn, { once: true }) : fn());
const afterIntro = (fn) => (window.__roseeIntro ? addEventListener("rosee:intro-done", fn, { once: true }) : fn());
function reveal(root = document) {
  if (!window.gsap) return;
  const els = root.querySelectorAll("[data-reveal]");
  const t = gsap.from(els, { y: 18, opacity: 0, duration: 0.6, stagger: 0.06, clearProps: "transform,opacity", paused: !!window.__roseeCover });
  if (window.__roseeCover) onReveal(() => t.play());
}

/* ---------- sous-catégories dépliables (UE, matières) ----------
   Un bouton [data-disc="id"] avec aria-controls ouvre ou ferme son panneau. L'état est retenu. */
const Disclosure = (() => {
  const KEY = "rosee.open";
  let open;
  try { open = new Set(JSON.parse(store.get(KEY) || "[]")); } catch { open = new Set(); }
  const save = () => store.set(KEY, JSON.stringify([...open]));
  const isOpen = (id) => open.has(id);
  function set(btn, on, animate = true) {
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    if (!panel || (btn.getAttribute("aria-expanded") === "true") === on) return;
    btn.setAttribute("aria-expanded", String(on));
    btn.closest(".row, .ue")?.classList.toggle("is-open", on);
    on ? open.add(btn.dataset.disc) : open.delete(btn.dataset.disc);
    save();
    if (!window.gsap || !animate) { panel.hidden = !on; return; }
    gsap.killTweensOf(panel);
    if (on) {
      panel.hidden = false;
      gsap.fromTo(panel, { height: 0, opacity: 0, overflow: "hidden" },
        { height: "auto", opacity: 1, duration: 0.45, ease: "power3.out", clearProps: "height,opacity,overflow" });
    } else {
      gsap.to(panel, { height: 0, opacity: 0, overflow: "hidden", duration: 0.3, ease: "power2.inOut",
        onComplete: () => { panel.hidden = true; gsap.set(panel, { clearProps: "height,opacity,overflow" }); } });
    }
  }
  function bind(root) {
    root.addEventListener("click", (e) => {
      const all = e.target.closest("[data-all]");
      if (all) { root.querySelectorAll("button[data-disc]").forEach(b => set(b, all.dataset.all === "1", false)); return; }
      // toute la zone est cliquable : l'en-tête d'UE ou la ligne de la matière (sauf ses cases de notes)
      if (e.target.closest("input, label, a, .row-evals, [data-all]")) return;
      const zone = e.target.closest(".ue-head, .row.has-evals");
      const b = zone?.querySelector("button[data-disc]");
      if (b && root.contains(b)) set(b, b.getAttribute("aria-expanded") !== "true");
    });
  }
  return { isOpen, set, bind };
})();

/* ---------- tutoriel (première visite) ---------- */
const Tutorial = (() => {
  const KEY = "rosee.tutorial";
  const steps = [
    { t: "Bienvenue sur rosée", p: "rosée te dit, à tout moment, où tu en es dans ton semestre. Quatre étapes, trente secondes.", v: "drop" },
    { t: "Saisis tes notes", p: "Dans le Calculateur, choisis ton semestre et entre tes notes au fur et à mesure. Laisse vide ce que tu n'as pas encore.", v: "input" },
    { t: "Lis la goutte", p: "Chaque UE a sa goutte. L'eau monte avec ta moyenne. Le pointillé, c'est le 10 : au-dessus, l'UE est en bonne voie.", v: "gauge" },
    { t: "Vise juste", p: "La Prévision calcule la note minimale à obtenir sur ce qui reste. La page Aide détaille chaque calcul. Tes notes ne quittent jamais ton appareil.", v: "target" },
  ];
  let i = 0, el;

  const visual = (v) => {
    if (v === "input") return `<div class="tv-input"><span>Outils de base mathématiques</span><span class="tv-field">13,5</span></div>`;
    if (v === "target") return `<div class="tv-target"><span class="label">À viser</span><span class="mono-xl">11,40</span></div>`;
    return `<div class="tv-drop">${dropGauge("")}</div>`;
  };

  function render(dir = 1) {
    const s = steps[i], last = i === steps.length - 1;
    const body = el.querySelector(".tuto-body");
    body.innerHTML = `
      <div class="tuto-visual">${visual(s.v)}</div>
      <p class="kicker">Étape ${i + 1} sur ${steps.length}</p>
      <h2 id="tuto-title">${s.t}</h2>
      <p class="tuto-text">${s.p}</p>`;
    el.querySelector(".dots").innerHTML = steps.map((_, j) => `<span class="${j === i ? "on" : ""}"></span>`).join("");
    el.querySelector('[data-a="prev"]').hidden = i === 0;
    el.querySelector('[data-a="skip"]').hidden = last;
    el.querySelector('[data-a="next"]').textContent = last ? "Commencer" : "Suivant";
    const d = body.querySelector(".drop");
    if (d) { setDrop(d, null, "ok"); setTimeout(() => setDrop(d, s.v === "gauge" ? 13 : 10, "ok"), 150); }
    if (window.gsap) gsap.from(body.children, { x: 24 * dir, opacity: 0, duration: 0.45, stagger: 0.05 });
  }

  function close() {
    store.set(KEY, "1");
    const done = () => { el?.remove(); el = null; };
    if (window.gsap) gsap.to(el, { opacity: 0, duration: 0.25, onComplete: done }); else done();
  }

  function open() {
    if (el) return;
    i = 0;
    el = document.createElement("div");
    el.className = "tuto";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "tuto-title");
    el.innerHTML = `<div class="tuto-card glass-1">
      <button class="tuto-close" data-a="skip-x" aria-label="Fermer le tutoriel">${icon("x")}</button>
      <div class="tuto-body"></div>
      <div class="tuto-foot"><div class="dots"></div>
        <div class="tuto-btns"><button class="btn ghost" data-a="skip">Passer</button><button class="btn ghost" data-a="prev">Retour</button><button class="btn primary" data-a="next">Suivant</button></div></div></div>`;
    el.addEventListener("click", (e) => {
      const a = e.target.closest("[data-a]")?.dataset.a;
      if (a === "next") { if (i === steps.length - 1) close(); else { i++; render(1); } }
      else if (a === "prev") { i--; render(-1); }
      else if (a === "skip" || a === "skip-x") close();
    });
    el.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    document.body.append(el);
    render(1);
    if (window.gsap) gsap.from(el.querySelector(".tuto-card"), { y: 30, scale: 0.97, opacity: 0, duration: 0.5 });
    el.querySelector('[data-a="next"]').focus();
  }

  if (!store.get(KEY)) window.addEventListener("load", () => afterIntro(() => setTimeout(open, 400)));
  return { open };
})();

/* ---------- composants partagés Calculateur / Prévision ---------- */
function semesterTabs(container, extra = []) {
  const items = [...GC.cfg.semesters.map(s => [s.id, s.name]), ...extra];
  const stored = store.get("rosee.sem");
  let current = items.some(([id]) => id === stored) ? stored : items[0][0];
  const listeners = [];
  function draw() {
    container.innerHTML = items.map(([id, name]) =>
      `<button role="tab" aria-selected="${id === current}" data-id="${GC.esc(id)}">${GC.esc(name)}</button>`).join("");
  }
  container.addEventListener("click", (e) => {
    const id = e.target.closest("[data-id]")?.dataset.id; if (!id || id === current) return;
    current = id; store.set("rosee.sem", id); draw(); listeners.forEach(f => f(id));
  });
  draw();
  container.hidden = items.length < 2;
  return { get current() { return current; }, onChange: (f) => listeners.push(f) };
}

function bindGradeInputs(root, onChange) {
  root.addEventListener("input", (e) => {
    const k = e.target.dataset?.k; if (!k) return;
    const { ok, value } = GC.parse(e.target.value);
    e.target.classList.toggle("invalid", !ok);
    e.target.setAttribute("aria-invalid", String(!ok));
    if (!ok) return;
    GC.set(k, value);
    onChange(e.target);
  });
}

function gradeInput(k, label) {
  const v = GC.get(k);
  return `<input class="grade" type="text" inputmode="decimal" autocomplete="off" id="g-${GC.esc(k.replace(/[^\w-]/g, "_"))}" data-k="${GC.esc(k)}"
    aria-label="${GC.esc(label)}, note sur 20" value="${v == null ? "" : String(v).replace(".", ",")}" placeholder="–">`;
}

function dataBar(onRefresh) {
  const wrap = document.createElement("div");
  wrap.className = "data-bar glass-2";
  wrap.innerHTML = `<p>Tes notes sont enregistrées dans ce navigateur. Sauvegarde-les pour les retrouver sur un autre appareil.</p>
    <div class="actions">
      <button class="btn" id="save">${icon("save")}Sauvegarder</button>
      <label class="btn" for="restore">${icon("upload")}Restaurer<input type="file" id="restore" accept=".json" hidden></label>
      <button class="btn ghost danger" id="clear">${icon("trash")}Tout effacer</button>
    </div>
    <div class="confirm" hidden><span>Effacer toutes tes notes, sur tous les semestres ?</span>
      <button class="btn danger-solid" id="clear-yes">Effacer</button><button class="btn ghost" id="clear-no">Annuler</button></div>`;
  wrap.querySelector("#save").onclick = () => { GC.exportGrades(); toast("Sauvegarde téléchargée"); };
  wrap.querySelector("#restore").onchange = (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (f) GC.importGrades(f, ok => { toast(ok ? "Notes restaurées" : "Ce fichier n'est pas une sauvegarde rosée"); if (ok) onRefresh(); });
  };
  const conf = wrap.querySelector(".confirm");
  wrap.querySelector("#clear").onclick = () => { conf.hidden = false; wrap.querySelector("#clear-no").focus(); };
  wrap.querySelector("#clear-no").onclick = () => { conf.hidden = true; };
  wrap.querySelector("#clear-yes").onclick = () => { GC.clearGrades(); conf.hidden = true; onRefresh(); toast("Notes effacées"); };
  return wrap;
}

/* Carte de bilan : jauge ECTS segmentée par UE + barres des moyennes d'UE. */
function overviewHTML(sem, mode) {
  return `<section class="overview glass-2" data-reveal aria-label="Vue d'ensemble du semestre">
    <div class="ov-head">
      <div class="ov-stat"><span class="label">${mode === "predict" ? "UE déjà assurées" : "ECTS acquis"}</span><span class="mono-xl" data-s="main">–</span></div>
      <div class="ov-stat"><span class="label">Notes saisies</span><span class="mono-l" data-s="entered">–</span></div>
      <div class="ov-stat"><span class="label">Semestre</span><span data-s="verdict"></span></div>
    </div>
    <div class="ects" role="img" aria-label="Répartition des ECTS par UE">
      ${sem.ues.map(ue => `<span class="ects-seg" data-ects="${GC.esc(ue.id)}" style="flex:${ue.ects}" data-tip=""></span>`).join("")}
    </div>
    <div class="legend">
      <span><i class="lg-ok"></i>Acquis</span><span><i class="lg-info"></i>En cours</span><span><i class="lg-warn"></i>Rattrapage</span><span><i class="lg-muted"></i>Sans note</span>
    </div>
    <div class="chart" role="img" aria-label="${mode === "predict" ? "Note à viser par UE" : "Moyenne par UE"}, échelle de 0 à 20">
      <div class="chart-title label">${mode === "predict" ? "Note à viser sur ce qui reste, par UE" : "Moyenne par UE"}</div>
      <div class="chart-plot">
        <div class="axis"><span style="left:0">0</span><span style="left:25%">5</span><span style="left:50%" class="axis-pass">10</span><span style="left:75%">15</span><span style="left:100%">20</span></div>
        ${sem.ues.map(ue => `<div class="crow" data-crow="${GC.esc(ue.id)}">
          <span class="cname">${GC.esc(ue.name)}</span>
          <div class="ctrack" data-tip=""><span class="cpass"></span><span class="cbar"></span><span class="cdot"></span></div>
          <span class="cval mono">–</span></div>`).join("")}
      </div>
    </div>
  </section>`;
}
