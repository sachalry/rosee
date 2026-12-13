"use strict";
/* rosée — transition « Marée » entre les pages.
   Au clic sur un lien interne, une vague de rosée monte et recouvre l'écran, puis on change de page.
   La nouvelle page s'ouvre couverte et la vague finit de monter pour la découvrir.
   Rien avec « réduire les animations ». Un clic pendant la sortie la termine tout de suite. */
(() => {
  const root = document.documentElement;
  const KEY = "rosee.tide";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!window.gsap || reduced) { root.classList.remove("tide"); return; }

  const css = getComputedStyle(root);
  const col = (n, d) => (css.getPropertyValue(n).trim() || d);
  const C = { bg: col("--brume", "#eef4f2"), rosee: col("--rosee", "#9fd3d6"), seve: col("--seve", "#1f6b5c") };

  function waveRow(W, y, amp, n) {
    const L = W / n;
    let d = `M${-2 * L} ${y}`;
    for (let i = -2; i < n + 4; i++) d += `q${L / 4} ${-amp} ${L / 2} 0t${L / 2} 0`;
    return d;
  }

  /* Vague : crête de rosée, liseré de sève, puis la brume qui couvre tout. */
  /* Vague. Départ : crête en haut, la brume en dessous (elle monte et recouvre).
     Arrivée (flip) : la brume au-dessus, crête en bas (elle monte et découvre la page). */
  const DROP = "M50 4C50 4 12 50 12 81a38 38 0 0 0 76 0C88 50 50 4 50 4Z";
  function makeTide(flip = false) {
    const W = innerWidth, H = innerHeight;
    const el = document.createElement("div");
    el.className = "tide-layer"; el.setAttribute("aria-hidden", "true");
    const A = Math.min(26, H * .03), n = W < 700 ? 3 : 5;
    const far = flip ? -H * 3 : H * 3;            // le corps de la vague part vers le haut ou vers le bas
    const k = flip ? -1 : 1;                       // ordre des bandes inversé pour l'arrivée
    const row = (y, a, nn, fill, op) => `<path d="${waveRow(W, y, a, nn)}V${far}H${-W}Z" fill="${fill}" opacity="${op}"/>`;
    const layers = flip
      ? row(A * 2.4, A, n, C.rosee, .85) + row(A * 1.6, A * .8, n + 1, C.seve, .9) + row(0, A, n, C.bg, 1)
      : row(0, A, n, C.rosee, .85) + row(A * 1.6, A * .8, n + 1, C.seve, .9) + row(A * 2.4, A, n, C.bg, 1);
    // logo + nom, posés dans la brume : ils montent avec la vague et sont au centre quand l'écran est couvert
    const markTop = flip ? -H / 2 - A * 3 : H / 2 + A * 3 + 4;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="100%"><g class="tide-g">${layers}</g></svg>
      <div class="tide-mark" style="top:${markTop}px">
        <svg class="tide-logo" viewBox="0 0 100 124" width="38" height="48">
          <clipPath id="tide-clip"><path d="${DROP}"/></clipPath>
          <g clip-path="url(#tide-clip)"><g transform="translate(0 62)"><path class="tide-water" d="M-100 0q12.5 -4 25 0${"t25 0".repeat(11)}V140H-100Z"/></g></g>
          <path d="${DROP}" fill="none" stroke="currentColor" stroke-width="9" stroke-linejoin="round"/></svg>
        <span>rosée</span>
      </div>`;
    document.body.append(el);
    const g = el.querySelector(".tide-g"), mark = el.querySelector(".tide-mark");
    const L = W / n;
    g.querySelectorAll("path").forEach((p, i) => gsap.to(p, { x: (i % 2 ? -L : L), duration: 1.3 + i * .4, ease: "none", repeat: -1 }));
    gsap.to(el.querySelector(".tide-water"), { x: 50, duration: 1.6, ease: "none", repeat: -1 });
    return { el, g, mark, H, A, k };
  }
  const covered = (t) => -t.A * 3 - 4; // crête au-dessus du haut de l'écran : tout est recouvert

  /* Arrivée : la page s'ouvre sous la marée, qui finit de monter. */
  let arriving = false;
  try { arriving = root.classList.contains("tide") && sessionStorage.getItem(KEY) === "1"; sessionStorage.removeItem(KEY); } catch {}
  if (arriving) {
    window.__roseeCover = true;
    const t = makeTide(true);
    gsap.set([t.g, t.mark], { y: t.H + t.A * 3 }); // crête sous le bas de l'écran : tout est couvert
    root.classList.remove("tide");
    let started = false;
    // On attend que la page soit chargée et dessinée, puis la vague monte et sort par le haut.
    const start = () => {
      if (started) return; started = true;
      const reveal = () => { if (!window.__roseeCover) return; window.__roseeCover = false; dispatchEvent(new Event("rosee:reveal")); };
      gsap.timeline({ onComplete: () => t.el.remove() })
        // le logo reste un instant au centre, puis la vague l'emporte vers le haut
        .to([t.g, t.mark], { y: -t.A * 3 - 4, duration: .8, ease: "power2.inOut" }, .3)
        // les éléments de la page apparaissent quand la vague a dégagé l'essentiel de l'écran
        .call(reveal, null, .8);
      setTimeout(() => { t.el.remove(); reveal(); }, 3000); // filet de sécurité si l'animation se bloque
    };
    const afterPaint = () => requestAnimationFrame(() => requestAnimationFrame(start));
    if (document.readyState === "complete") afterPaint(); else addEventListener("load", afterPaint, { once: true });
    setTimeout(start, 3000); // si l'événement « load » n'arrive jamais
  } else root.classList.remove("tide");

  /* Départ : on intercepte les liens internes vers une autre page du site. */
  let leaving = null;
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.target || a.hasAttribute("download")) return;
    const url = new URL(a.href, location.href);
    if (url.protocol !== location.protocol || url.host !== location.host || !/\.html$|\/$/.test(url.pathname)) return;
    const bare = (p) => p.replace(/index\.html$/, "");
    if (bare(url.pathname) === bare(location.pathname)) return; // même page (ancre) : pas de marée
    e.preventDefault();
    if (leaving) { leaving.progress(1); return; }
    try { sessionStorage.setItem(KEY, "1"); } catch {}
    const t = makeTide();
    gsap.set([t.g, t.mark], { y: t.H + t.A * 3 });
    const page = [document.querySelector("main"), document.querySelector(".site-footer")].filter(Boolean);
    let gone = false;
    const go = () => { if (gone) return; gone = true; location.href = url.href; };
    setTimeout(go, 1500); // filet de sécurité : on change de page même si l'animation se bloque
    leaving = gsap.timeline({ onComplete: go })
      .to(page, { y: -24, opacity: .4, duration: .55, ease: "power2.in" }, 0)
      .to([t.g, t.mark], { y: covered(t), duration: .6, ease: "power2.inOut" }, 0);
  });

  // retour arrière depuis le cache du navigateur : on retire une marée restée affichée
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll(".tide-layer").forEach(n => n.remove());
    gsap.set([document.querySelector("main"), document.querySelector(".site-footer")].filter(Boolean), { clearProps: "transform,opacity" });
    leaving = null;
    try { sessionStorage.removeItem(KEY); } catch {}
  });
})();
