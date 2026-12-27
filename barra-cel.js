// Prontudoc R9.78 · a barra solta de baixo (celular, e tablet em pé), uma só para o sistema, o paciente, o painel e o protético:
// dois atalhos, o botão do meio, dois atalhos. O botão do meio é uma gota que estica e vira o painel com o resto. O dedo pode arrastar a lente entre os atalhos.
// const b = PDBarra.monta({ rotulo, larg }); b.pinta([{ id, nome, svg, cor, ativo, aviso, fixo, ir }]); b.rodape(no); quem usa só diz os itens. Estilo: styles/barra-cel.css.
(function () {
  "use strict";
  if (window.PDBarra) return;
  const R = document.documentElement, E = window.PDElastico, FORTE = E.mola(0.62), FIRME = E.mola(0.72), FECHA = E.mola(0.84), nav0 = navigator;
  const APPLE = /Mac|iPhone|iPad|iPod/.test((nav0.userAgentData && nav0.userAgentData.platform) || nav0.platform || "") || /Mac OS X|iPhone|iPad/.test(nav0.userAgent || "");
  if (nav0.deviceMemory && nav0.deviceMemory <= 2) R.classList.add("pb-leve"); // tablet fraco: sem desfocar a tela inteira
  // em pé pela página; escrevendo, pelo aparelho (no Android o teclado encolhe a página e ela pareceria deitada)
  const emPe = () => { if (innerHeight > innerWidth) return true; const a = document.activeElement, o = window.screen && screen.orientation; return !!a && /^(INPUT|TEXTAREA|IFRAME)$/.test(a.tagName) && !!o && /^portrait/.test(o.type || "") && innerWidth <= Math.min(screen.width, screen.height) + 1; };
  const no = (tag, cls, at) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k in at) e.setAttribute(k, at[k]); return e; };
  function monta(op) {
    const raiz = no("div", "pb-raiz"), veu = no("div", "pb-veu"), nav = no("nav", "pb-ba", { "aria-label": op.rotulo || "Menu" }), lente = no("i", "pb-lente", { "aria-hidden": "true" }), gota = no("div", "pb-g"), cor = no("i", "pb-cor", { "aria-hidden": "true" }), pn = no("div", "pb-p"), grade = no("div", "pb-gr"), pe = no("div", "pb-pe"), bt = no("button", "pb-bt", { type: "button", "aria-expanded": "false", "aria-label": "Mais opções" });
    bt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 7.500 12 12"/><path d="M16.500 7.500 12 12"/><path d="M7.500 16.500 12 12"/><path d="M16.500 16.500 12 12"/></svg>';
    pn.append(grade, pe); pn.inert = true; gota.append(cor, pn, bt); raiz.append(veu, nav, gota); document.body.append(raiz);
    let itens = [], sinal = "", aberta = false, ligada = false, lx = null, dr = null, ignora = 0;
    const px = (n) => n + "px", botoes = () => [...nav.querySelectorAll(".pb-i")], ativo = () => nav.querySelector('.pb-i[aria-current="page"]'), T = (x, a, b) => `translateX(${x}px) scale(${a},${b})`;
    function lugar(de) { // a lente vai para o atalho aberto, esticando no caminho
      const a = ativo(); lente.classList.toggle("fora", !a); if (!a || !a.offsetWidth) { lx = null; return; }
      const x = a.offsetLeft, o = de == null ? lx : de; lente.style.width = px(a.offsetWidth); lente.style.transform = T(x, 1, 1); lx = x;
      if (o != null && Math.abs(o - x) > 1 && !E.off()) lente.animate([{ transform: T(o, 1, 1) }, { transform: T((o + x) / 2, 1 + Math.min(0.45, Math.abs(x - o) / a.offsetWidth * 0.16), 0.86), offset: 0.36 }, { transform: T(x, 1, 1) }], { duration: 560, easing: FIRME });
    }
    function peca(it, cls) {
      const b = no("button", cls, { type: "button", "data-id": it.id }), s = no("span", "pb-ic", { "aria-hidden": "true" }), n = no("span", "pb-n"); s.innerHTML = it.svg; n.textContent = it.nome; if (it.cor) b.style.setProperty("--c", it.cor); b.append(s, n);
      b.onclick = () => { if (Date.now() < ignora) return; if (aberta) abre(false); const x = itens.find((y) => y.id === it.id); if (x) x.ir(); }; return b;
    }
    function pinta(l) {
      itens = l; raiz.toggleAttribute("data-vazia", !l.length); if (!l.length && aberta) abre(false); const fx = l.filter((i) => i.fixo).slice(0, 4), resto = l.filter((i) => !fx.includes(i)), s = JSON.stringify([fx, resto].map((g) => g.map((i) => [i.id, i.nome, i.svg, i.cor])));
      if (s !== sinal) {
        sinal = s; const m = Math.ceil(fx.length / 2), lado = (g) => { const d = no("div", "pb-l"); d.append(...g.map((i) => peca(i, "pb-i"))); return d; };
        nav.replaceChildren(lente, lado(fx.slice(0, m)), no("i", "pb-vao"), lado(fx.slice(m))); grade.replaceChildren(...resto.map((i, k) => { const b = peca(i, "pb-m"); b.style.setProperty("--k", k); return b; })); lx = null;
      }
      for (const b of raiz.querySelectorAll("[data-id]")) { const i = l.find((x) => x.id === b.dataset.id); if (i.ativo) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); if (i.aviso) b.dataset.aviso = i.aviso === true ? "" : i.aviso; else delete b.dataset.aviso; }
      gota.classList.toggle("dentro", resto.some((i) => i.ativo)); gota.toggleAttribute("data-aviso", resto.some((i) => i.aviso)); if (!dr) lugar();
    }
    function abre(on) {
      if (on === aberta || (on && !ligada)) return; aberta = on; const c = getComputedStyle(gota), de = { width: c.width, height: c.height, borderRadius: c.borderTopLeftRadius, bottom: c.bottom };
      for (const a of gota.getAnimations()) a.cancel();
      const W = Math.min(innerWidth - 24, 420); pn.style.width = px(W); const H = pn.offsetHeight;
      gota.classList.toggle("aberta", on); R.classList.toggle("pb-aberta", on); gota.style.width = on ? px(W) : ""; gota.style.height = on ? px(H) : ""; pn.inert = !on; bt.setAttribute("aria-expanded", String(on)); bt.setAttribute("aria-label", on ? "Fechar" : "Mais opções");
      if (E.off()) return; const f = getComputedStyle(gota), ate = { width: f.width, height: f.height, borderRadius: f.borderTopLeftRadius, bottom: f.bottom }; // a altura chega antes da largura: é isso que faz parecer uma gota
      const an = (k, ms, easing, meio) => gota.animate(meio ? [{ [k]: de[k] }, { [k]: meio, offset: 0.3 }, { [k]: ate[k] }] : [{ [k]: de[k] }, { [k]: ate[k] }], { duration: ms, easing });
      if (on) { an("height", 640, FORTE); an("width", 700, FIRME); an("borderRadius", 560, "ease-out", "96px"); an("bottom", 500, FIRME); } else { an("height", 460, FECHA); an("width", 420, FECHA); an("borderRadius", 420, "ease-in-out", "70px"); an("bottom", 420, FECHA); }
    }
    bt.onclick = () => { if (Date.now() < ignora) return; abre(!aberta); }; veu.onclick = () => abre(false);
    addEventListener("keydown", (e) => { if (e.key === "Escape" && aberta) { abre(false); bt.focus(); } });
    // ---- dedo na barra: a lente acompanha e estica com a velocidade; passou da ponta, a barra inteira puxa
    nav.addEventListener("pointerdown", (e) => { if (e.button || dr) return; const r = nav.getBoundingClientRect(), b = botoes()[0]; dr = { id: e.pointerId, x: e.clientX, y: e.clientY, ux: e.clientX, ut: e.timeStamp, v: 0, r, w: b ? b.offsetWidth : 60 }; nav.classList.add("viva"); });
    nav.addEventListener("pointermove", (e) => {
      if (!dr || e.pointerId !== dr.id) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y;
      if (!dr.anda) { if (Math.hypot(dx, dy) < 8 || E.off()) return; dr.anda = true; try { nav.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } for (const a of lente.getAnimations()) a.cancel(); lente.classList.remove("fora"); lente.style.width = px(dr.w); }
      const dt = Math.max(1, e.timeStamp - dr.ut); dr.v = dr.v * 0.7 + ((e.clientX - dr.ux) / dt) * 0.3; dr.ux = e.clientX; dr.ut = e.timeStamp;
      const quer = e.clientX - dr.r.left - dr.w / 2, x = Math.max(4, Math.min(dr.r.width - 4 - dr.w, quer)), k = Math.min(0.3, Math.abs(dr.v) * 0.22); dr.lx = x; lente.style.transform = T(x, 1.05 + k, 1.05 - k * 0.5); E.estica(nav, quer - x, dy, 11, 1.012);
      const s = perto(x + dr.w / 2); for (const b of botoes()) b.classList.toggle("sob", b === s); gota.classList.toggle("sob", s === bt);
    });
    const perto = (c) => { if (Math.abs(c - dr.r.width / 2) < 30) return bt; let m = null, d = 1e9; for (const b of botoes()) { const q = Math.abs(b.offsetLeft + b.offsetWidth / 2 - c); if (q < d) { d = q; m = b; } } return m; };
    const solta = (e) => {
      if (!dr || e.pointerId !== dr.id) return; const d = dr, s = d.anda && e.type === "pointerup" ? perto(d.lx + d.w / 2) : null; dr = null; nav.classList.remove("viva"); for (const b of botoes()) b.classList.remove("sob"); gota.classList.remove("sob"); if (!d.anda) return;
      E.volta(nav); ignora = 0; lx = d.lx; if (s === bt) abre(true); else if (s) s.onclick(); ignora = Date.now() + 80; setTimeout(() => { if (!dr) lugar(lx); }, 60);
    };
    for (const n of ["pointerup", "pointercancel"]) nav.addEventListener(n, solta);
    // ---- dedo na gota: puxa para qualquer lado; para cima abre, com o painel aberto para baixo fecha
    let g = null;
    gota.addEventListener("pointerdown", (e) => { if (g || e.button || E.off() || e.target.closest("select")) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (!aberta) { gota.classList.add("press"); E.estica(gota, 0, 0, 16, 1.12); } });
    addEventListener("pointermove", (e) => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.hypot(dx, dy) > 8) g.anda = true; if (!g.anda) return; if (!aberta && dy < -38) { largaG(); ignora = Date.now() + 500; return abre(true); } E.estica(gota, dx, aberta && dy < 0 ? dy * 0.4 : dy, aberta ? 34 : 16, aberta ? 1 : 1.12); }, { passive: true });
    function largaG() { g = null; gota.classList.remove("press"); E.volta(gota); }
    for (const n of ["pointerup", "pointercancel"]) addEventListener(n, (e) => { if (!g || e.pointerId !== g.id) return; const dy = e.clientY - g.y, a = g.anda; largaG(); if (a && aberta && Math.abs(dy) > 14) { ignora = Date.now() + 80; if (dy > 70 && n === "pointerup") abre(false); } });
    // ---- quando aparece
    function ajusta() { const on = innerWidth <= (op.larg || 560) || (nav0.maxTouchPoints > 0 && innerWidth <= 1100 && emPe()); if (!on && aberta) abre(false); if (on !== ligada) { ligada = on; R.classList.toggle("pb-on", on); if (op.mudou) op.mudou(on); } if (aberta) abre(false); lx = null; if (!dr) lugar(); }
    const vidro = () => R.classList.toggle("pb-vidro", R.dataset.glass ? R.dataset.glass !== "off" : APPLE);
    const escreve = () => { const a = document.activeElement; R.classList.toggle("pb-escreve", nav0.maxTouchPoints > 0 && !!a && !raiz.contains(a) && a.matches('textarea,[contenteditable="true"],input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=file],[type=color],[type=date],[type=time],[type=month])')); }; // teclado aberto: a barra desce
    addEventListener("focusin", escreve); addEventListener("focusout", () => setTimeout(escreve, 60));
    addEventListener("smglass", vidro); vidro(); let larg = innerWidth; addEventListener("resize", () => { if (innerWidth !== larg || !ligada) { larg = innerWidth; ajusta(); } }); addEventListener("orientationchange", () => setTimeout(ajusta, 250)); ajusta();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dr) lugar(); });
    return { pinta, abre, rodape: (n) => pe.replaceChildren(...(n ? [n] : [])), ligada: () => ligada, aberta: () => aberta, altura: () => (ligada && nav.offsetHeight ? Math.round(nav.offsetHeight + (parseFloat(getComputedStyle(nav).bottom) || 0)) : 0) };
  }
  window.PDBarra = { monta };
})();
