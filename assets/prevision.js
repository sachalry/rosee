"use strict";
(() => {
  const { cfg, esc, fmt } = GC;
  const tabs = semesterTabs(document.getElementById("tabs"));
  const view = document.getElementById("view");
  const sem = () => cfg.semesters.find(s => s.id === tabs.current);

  function draw() {
    const s = sem();
    view.innerHTML = overviewHTML(s, "predict") + `<div class="ue-list">${s.ues.map(ue => `
      <article class="ue glass-2" data-ue="${esc(ue.id)}" data-reveal>
        ${ueHead(ue, `<div class="ue-score"><span class="label" data-o="tlabel">À viser</span><div class="mono-xl" data-o="target">–</div><span data-o="tpill"></span></div>`)}
        <div class="rows">${ue.ecues.map(ec => ecueRow(s, ue, ec)).join("")}</div>
        <p class="ue-note" data-o="note"></p>
      </article>`).join("")}</div>`;
    update();
    reveal(view);
  }

  function update() {
    const s = sem();
    let safe = 0, open = 0, lost = 0;
    const items = [];
    s.ues.forEach(ue => {
      const card = view.querySelector(`[data-ue="${CSS.escape(ue.id)}"]`);
      const r = GC.ueResult(s, ue);
      const need = GC.neededForUe(s, ue);
      const tv = card.querySelector('[data-o="target"]'), tp = card.querySelector('[data-o="tpill"]'), tl = card.querySelector('[data-o="tlabel"]');
      const note = card.querySelector('[data-o="note"]');
      let state, aim = null, item;

      if (r.complete) {
        state = r.valid ? "safe" : "lost";
        tl.textContent = "Moyenne"; countTo(tv, r.avg); tp.innerHTML = GC.pill(r.status);
        note.textContent = r.valid ? `Toutes les notes sont saisies : UE validée avec ${fmt(r.avg)} de moyenne.` : "Toutes les notes sont saisies : cette UE passera en rattrapage.";
        item = { seg: r.valid ? "ok" : "warn", value: null, tone: r.valid ? "ok" : "warn", text: r.valid ? "validée" : "rattr.", tip: `${esc(ue.name)} : terminée, moyenne <b>${fmt(r.avg)}</b>` };
      } else if (need === 0) {
        state = "safe";
        tl.textContent = "À viser"; tv.textContent = "0,00"; tv._v = 0; tp.innerHTML = `<span class="pill pill-ok">Assurée</span>`;
        note.textContent = "Même avec 0 aux notes restantes, cette UE est validée.";
        item = { seg: "ok", value: 0, tone: "ok", text: "assurée", tip: `${esc(ue.name)} : validée quoi qu'il arrive` };
      } else if (need === Infinity) {
        state = "lost";
        tl.textContent = "À viser"; tv.textContent = "> 20"; tv._v = 20; tp.innerHTML = `<span class="pill pill-bad">Hors d'atteinte</span>`;
        note.textContent = "Même avec 20 partout, l'UE ne peut plus être validée en première session. Prépare le rattrapage.";
        item = { seg: "warn", value: 20, tone: "bad", text: "> 20", tip: `${esc(ue.name)} : impossible en première session` };
      } else {
        state = "open"; aim = need;
        tl.textContent = "À viser"; countTo(tv, need);
        tp.innerHTML = need > 16 ? `<span class="pill pill-warn">Exigeant</span>` : `<span class="pill pill-info">Atteignable</span>`;
        note.textContent = `Une moyenne de ${fmt(need)} sur chacune des notes restantes suffit à valider l'UE${ue.ecues.some(e => e.seuil) ? ", notes seuils comprises" : ""}.`;
        item = { seg: r.avg == null ? "muted" : "info", value: need, tone: need > 16 ? "warn" : "info", text: fmt(need), tip: `${esc(ue.name)} : vise <b>${fmt(need)}</b> sur chaque note restante` };
      }
      item.segTip = `${esc(ue.name)} · ${ue.ects} ECTS`;
      items.push(item);
      card.dataset.state = state;
      setDrop(card.querySelector(".drop"), r.avg, state === "lost" ? "bad" : state === "safe" ? "ok" : "info");
      if (state === "safe") safe++; else if (state === "open") open++; else lost++;

      ue.ecues.forEach((ec, i) => {
        const row = card.querySelector(`[data-ec="${CSS.escape(ec.id)}"]`);
        const done = GC.ecueComplete(s, ue, ec), a = r.avgs[i];
        row.classList.toggle("below", r.below[i] && done);
        // barre : note réelle en plein, objectif en hachuré
        setBar(row.querySelector(".gb"), done ? a : null, { below: r.below[i] && done, target: done ? null : aim,
          label: done ? `${esc(ec.name)} : <b>${fmt(a)}</b>/20` : aim != null ? `${esc(ec.name)} : vise <b>${fmt(aim)}</b>` : esc(ec.name) });
        row.querySelector('[data-o="side"]').innerHTML = !done && aim != null ? `<span class="aim">≥ ${fmt(aim)}</span>` : "";
      });
    });

    const verdict = lost ? `<span class="pill pill-warn">${lost} UE en rattrapage</span>`
      : open ? `<span class="pill pill-info">Atteignable</span>` : `<span class="pill pill-ok">Assuré</span>`;
    const st = GC.semStats(s);
    updateOverview(view, s, items, { main: `${safe}/${s.ues.length}`, entered: `${st.entered}/${st.count}`, verdict });
  }

  bindGradeInputs(view, update);
  tabs.onChange(draw);
  draw();
})();
