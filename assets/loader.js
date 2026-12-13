"use strict";
/* rosée — écran d'ouverture « Perles de rosée ».
   Joué une seule fois par session (à l'ouverture du site), jamais avec « réduire les animations ».
   Déroulé : les gouttelettes se condensent → glissent et fusionnent → la masse prend la forme de la goutte
   → le contour se dessine et l'eau se pose sur le 10/20 → le nom apparaît → une onde découvre la page. */
(() => {
  const root = document.documentElement;
  let revealed = false;
  const reveal = () => { if (revealed) return; revealed = true; window.__roseeCover = false; dispatchEvent(new Event("rosee:reveal")); };
  const done = () => {
    root.classList.remove("intro");
    window.__roseeIntro = false;
    reveal();
    window.dispatchEvent(new Event("rosee:intro-done"));
  };
  if (!root.classList.contains("intro") || !window.gsap) return done();
  window.__roseeIntro = true;
  window.__roseeCover = true;
  try { sessionStorage.setItem("rosee.intro", "1"); } catch {}

  const NS = "http://www.w3.org/2000/svg";
  const DROP = "M50 4C50 4 12 50 12 81a38 38 0 0 0 76 0C88 50 50 4 50 4Z";
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2 - Math.min(40, H * .04);
  const S = Math.min(1.25, Math.max(.8, Math.min(W, H) / 560));      // taille de la goutte
  const R = Math.min(W, H) * .36;                                        // rayon d'apparition des perles
  const css = getComputedStyle(root);
  const col = (n, d) => (css.getPropertyValue(n).trim() || d);
  const C = { bg: col("--brume", "#eef4f2"), seve: col("--seve", "#1f6b5c"), rosee: col("--rosee", "#9fd3d6"), encre: col("--encre", "#0f2a2e") };
  const dropT = (s, y = 0) => `translate(${cx} ${cy + y}) scale(${s}) translate(-50 -62)`;

  const el = document.createElement("div");
  el.className = "intro-loader";
  el.setAttribute("role", "status");
  el.setAttribute("aria-label", "Chargement de rosée");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <mask id="il-veil" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
        <rect width="${W}" height="${H}" fill="#fff"/><circle id="il-hole" cx="${cx}" cy="${cy}" r="0" fill="#000"/>
      </mask>
      <filter id="il-goo" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="${9 * S}" result="b"/>
        <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11"/>
      </filter>
      <clipPath id="il-clip"><path d="${DROP}"/></clipPath>
    </defs>
    <rect width="${W}" height="${H}" fill="${C.bg}" mask="url(#il-veil)"/>
    <circle id="il-ring" cx="${cx}" cy="${cy}" r="0" fill="none" stroke="${C.seve}" stroke-width="2" opacity="0"/>
    <g id="il-goo-g" filter="url(#il-goo)" fill="${C.seve}">
      <path id="il-blob" d="${DROP}" transform="${dropT(0)}"/>
    </g>
    <g id="il-logo" transform="${dropT(S * 1.1)}" opacity="0">
      <g clip-path="url(#il-clip)">
        <rect width="100" height="124" fill="${C.rosee}" opacity=".28"/>
        <g id="il-water" transform="translate(0 0)">
          <path id="il-wave" d="M-100 0q12.5-4 25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0V140H-100Z" fill="${C.seve}"/>
        </g>
      </g>
      <path id="il-edge" d="${DROP}" fill="none" stroke="${C.encre}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
      <line id="il-pass" x1="-4" x2="104" y1="62" y2="62" stroke="${C.encre}" stroke-width="2.5" stroke-dasharray="4 4" opacity="0"/>
    </g>
    <text id="il-word" x="${cx}" y="${cy + 124 * S * 1.1 / 2 + 58}" text-anchor="middle" fill="${C.encre}"
      font-family="Sora, Avenir Next, system-ui, sans-serif" font-weight="600" font-size="${Math.round(30 * S)}" letter-spacing="-1" opacity="0">rosée</text>
  </svg>`;
  document.body.append(el);
  root.classList.remove("intro"); // la page se dessine dessous, cachée par le voile

  // Perles : réparties sur un anneau autour du centre, tailles variées
  const goo = el.querySelector("#il-goo-g");
  const pearls = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 + (Math.random() - .5) * .5;
    const d = R * (.55 + Math.random() * .45);
    const c = document.createElementNS(NS, "circle");
    const r = (7 + Math.random() * 11) * S;
    c.setAttribute("cx", cx + Math.cos(a) * d * 1.35);
    c.setAttribute("cy", cy + Math.sin(a) * d * .85);
    c.setAttribute("r", r);
    goo.append(c);
    return { c, r };
  });

  const q = (s) => el.querySelector(s);
  const edge = q("#il-edge"), len = edge.getTotalLength();
  gsap.set(edge, { strokeDasharray: len, strokeDashoffset: len });
  gsap.set(pearls.map(p => p.c), { attr: { r: 0 }, opacity: 0 });
  gsap.set("#il-water", { y: 0 }); // goutte pleine au départ
  const wave = gsap.to(q("#il-wave"), { x: 50, duration: 2.6, ease: "none", repeat: -1 });

  const tl = gsap.timeline({ defaults: { ease: "sine.inOut" }, onComplete: finish });
  // 1. condensation : les perles apparaissent en douceur, sans rebond
  pearls.forEach((p, i) => tl.to(p.c, { attr: { r: p.r }, opacity: 1, duration: .55, ease: "power2.out" }, .05 + i * .035));
  // 2. elles perlent (léger glissement vers le bas), puis convergent vers le centre
  pearls.forEach((p) => tl.to(p.c, { attr: { cy: `+=${6 + Math.random() * 10}` }, duration: .4, ease: "sine.out" }, .35));
  pearls.forEach((p, i) => tl.to(p.c, { attr: { cx: cx + (Math.random() - .5) * 8, cy: cy + 18 * S, r: p.r * .8 }, duration: .7, ease: "power2.inOut" }, .7 + (i % 4) * .04));
  // 3. la masse fusionnée prend la forme de la goutte (le filtre lisse la transition)
  tl.to(q("#il-blob"), { attr: { transform: dropT(S * 1.1) }, duration: .55, ease: "power2.out" }, 1.05)
    .to(pearls.map(p => p.c), { attr: { r: 0 }, duration: .35, ease: "power2.in" }, 1.3)
  // 4. passage net : la goutte nette remplace la forme fusionnée, le contour se dessine
    .to(q("#il-logo"), { opacity: 1, duration: .25, ease: "none" }, 1.55)
    .to(goo, { opacity: 0, duration: .25, ease: "none" }, 1.62)
    .to(edge, { strokeDashoffset: 0, duration: .55, ease: "power2.inOut" }, 1.55)
    .set(edge, { strokeDasharray: "none", strokeDashoffset: 0 }, 2.1) // trait plein : la pointe se referme
  // 5. l'eau redescend et se pose sur le 10/20, le seuil s'affiche, le nom apparaît
    .to("#il-water", { y: 62, duration: .6 }, 1.75)
    .to(q("#il-pass"), { opacity: 1, duration: .3 }, 2.0)
    .fromTo(q("#il-word"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .45, ease: "power2.out", immediateRender: false }, 1.95)
  // 6. une onde part de la goutte et découvre la page
    .to([q("#il-logo"), q("#il-word")], { opacity: 0, duration: .3, ease: "power1.in" }, 2.45)
    .to(q("#il-hole"), { attr: { r: Math.hypot(W, H) * .6 }, duration: .7, ease: "power2.inOut" }, 2.7)
    .fromTo(q("#il-ring"), { attr: { r: 8 }, opacity: .5 }, { attr: { r: Math.hypot(W, H) * .62 }, opacity: 0, duration: .75, ease: "power2.inOut", immediateRender: false }, 2.68)
    .call(reveal, null, 2.55);

  // #intro-150 : fige l'ouverture à 1,50 s (vérification visuelle)
  const freeze = location.hash.match(/^#intro-(\d+)$/);
  if (freeze) { tl.pause(+freeze[1] / 100); return; }

  let ended = false;
  function finish() {
    if (ended) return; ended = true;
    wave.kill(); el.remove(); done();
    removeEventListener("keydown", skip); removeEventListener("pointerdown", skip); removeEventListener("wheel", skip);
  }
  function skip() { gsap.to(el, { opacity: 0, duration: .25, onComplete: () => { tl.kill(); finish(); } }); }
  addEventListener("keydown", skip); addEventListener("pointerdown", skip); addEventListener("wheel", skip, { passive: true });
  setTimeout(finish, 6000); // filet de sécurité
})();
