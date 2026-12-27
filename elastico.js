// Prontudoc R9.78 · esticar e puxar: o botão cresce ao toque, acompanha o dedo como borracha e volta em mola. Vale com e sem Liquid Glass.
// Só visual: usa as propriedades translate e scale (não mexe no transform de ninguém) e não muda nenhum clique. "Animações" desligadas = nada acontece.
(function () {
  "use strict";
  if (window.PDElastico) return;
  const off = () => document.documentElement.dataset.anim === "off", LIN = window.CSS && CSS.supports && CSS.supports("transition-timing-function", "linear(0,1)");
  /** Curva de mola para o Web Animations. z = quanto balança (menor balança mais). Sem linear() (aparelho antigo), uma curva parecida. */
  function mola(z) {
    if (!LIN) return "cubic-bezier(.3,1.4,.5,1)";
    const w = 6.5 / z, wd = w * Math.sqrt(1 - z * z), p = [];
    for (let i = 0; i <= 36; i++) { const t = i / 36; p.push(i === 36 ? 1 : +(1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))).toFixed(4)); }
    return "linear(" + p.join(",") + ")";
  }
  const VOLTA = mola(0.42);
  /** Borracha: quanto mais longe o dedo, menos o botão anda; nunca passa de m. */
  const borracha = (d, m) => Math.sign(d) * m * (1 - 1 / (Math.abs(d) * 0.55 / m + 1));
  function estica(e, dx, dy, m, base) {
    const x = borracha(dx, m), y = borracha(dy, m), b = base || 1, kx = Math.min(0.22, Math.abs(x) / Math.max(40, e.offsetWidth) * 0.9), ky = Math.min(0.22, Math.abs(y) / Math.max(40, e.offsetHeight) * 0.9);
    e.style.translate = x.toFixed(1) + "px " + y.toFixed(1) + "px"; e.style.scale = (b + kx - ky * 0.45).toFixed(3) + " " + (b + ky - kx * 0.45).toFixed(3);
  }
  function volta(e) {
    const de = { translate: e.style.translate || "0px 0px", scale: e.style.scale || "1 1" }; e.style.translate = ""; e.style.scale = "";
    if (!off() && e.animate) e.animate([de, { translate: "0px 0px", scale: "1 1" }], { duration: 620, easing: VOLTA });
  }
  const SEL = ".btn,.bt,.pg-btn,.fc-btn,.cl-btn,.ct-ic,.ct-busca,.zp-op,.im-fab,.rx-pgo,.lp-big,.ap-tools button,.ap-volta";
  let t = null;
  const fim = (e) => { if (t && (!e || e.pointerId === t.id)) { const b = t.b; t = null; volta(b); } };
  addEventListener("pointerdown", (e) => {
    if (t || e.button || off()) return; const b = e.target.closest && e.target.closest(SEL); if (!b || b.disabled || b.draggable || b.closest(".pb-raiz")) return;
    t = { b, id: e.pointerId, x: e.clientX, y: e.clientY, k: b.offsetWidth > 200 ? 1.02 : 1.06 }; estica(b, 0, 0, 12, t.k); if (b.animate) b.animate([{ scale: "1 1" }, { scale: t.k + " " + t.k }], { duration: 160, easing: "ease-out" });
  }, { passive: true, capture: true });
  addEventListener("pointermove", (e) => { if (t && e.pointerId === t.id) estica(t.b, e.clientX - t.x, e.clientY - t.y, 12, t.k); }, { passive: true, capture: true });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, fim, { passive: true, capture: true }); addEventListener("blur", () => fim());
  window.PDElastico = { mola, borracha, estica, volta, off };
})();
