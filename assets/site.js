"use strict";
/* Pages éditoriales (Accueil, Aide) : défilement fluide, titres en mots, apparitions au défilement. */
(() => {
  const g = window.gsap;
  if (g && window.Lenis && !REDUCED) {
    const lenis = new Lenis({ lerp: 0.12 });
    window.__lenis = lenis;
    if (window.ScrollTrigger) lenis.on("scroll", ScrollTrigger.update);
    g.ticker.add((t) => lenis.raf(t * 1000));
    g.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener("click", (e) => {
      const t = document.querySelector(a.getAttribute("href")); if (!t) return;
      e.preventDefault(); lenis.scrollTo(t, { offset: -96 }); history.replaceState(null, "", a.getAttribute("href"));
    }));
  }

  if (g && !REDUCED) {
    // Les états de départ sont posés tout de suite (page encore couverte), l'animation part à la découverte.
    const intro = g.timeline({ paused: true });
    intro.from("[data-intro]", { y: 16, opacity: 0, duration: 0.7, stagger: 0.08, clearProps: "transform,opacity" }, 0.2);
    const splits = [...document.querySelectorAll("[data-split]")];
    g.set(splits, { opacity: 0 });
    const ready = document.fonts ? document.fonts.ready : Promise.resolve();
    ready.then(() => {
      splits.forEach(h => {
        const s = new SplitText(h, { type: "words", mask: "words" });
        g.set(h, { opacity: 1 });
        intro.from(s.words, { yPercent: 110, duration: 0.9, stagger: 0.06, ease: "power3.out" }, 0);
      });
    });
    onReveal(() => intro.play());
    if (window.ScrollTrigger) {
      document.querySelectorAll("[data-scroll]").forEach(group => {
        g.from(group.children, { y: 28, opacity: 0, duration: 0.7, stagger: 0.08, clearProps: "transform,opacity",
          scrollTrigger: { trigger: group, start: "top 85%", once: true } });
      });
    }
  }

  /* Démo de l'accueil : la goutte essaie trois moyennes d'exemple. */
  const art = document.getElementById("hero-art");
  if (art) {
    art.insertAdjacentHTML("afterbegin", dropGauge("Exemple de jauge : une UE à 13,40 sur 20"));
    const d = art.querySelector(".drop"), num = document.getElementById("hero-num"), pill = document.getElementById("hero-pill");
    const demo = [[13.4, "valid"], [8.6, "FX"], [11.75, "valid"]];
    let k = 0;
    const step = () => {
      const [v, st] = demo[k++ % demo.length];
      setDrop(d, v, GC.tone(st)); countTo(num, v); pill.innerHTML = GC.pill(st);
    };
    setDrop(d, null, "ok");
    setTimeout(step, REDUCED ? 0 : 500);
    if (!REDUCED) setInterval(step, 3600);
  }

  /* Aide : surligne la section lue dans le sommaire. */
  const toc = document.querySelector(".toc");
  if (toc && "IntersectionObserver" in window) {
    const links = [...toc.querySelectorAll("a")];
    const io = new IntersectionObserver((es) => es.forEach(e => {
      if (e.isIntersecting) links.forEach(l => l.classList.toggle("on", l.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll(".prose section").forEach(s => io.observe(s));
  }
})();
