// Prontudoc R9.99 · abre o site público de uma clínica. Endereços: /nome-da-clinica (pelo 404.html) e clinica.html?c=nome. Páginas extras: #/nome-da-pagina
(function () {
  "use strict";
  const S = window.PDSite, raiz = new URL("./", document.currentScript.src).href, SB = "https://ysztktjvkdbskpsosfjp.supabase.co", slug = new URLSearchParams(location.search).get("c") || location.pathname.replace(/\/+$/, "").split("/").pop();
  const cx = document.createElement("div"); document.body.prepend(cx); let D = null;
  const pagina = () => (/^#\/([a-z0-9-]{1,40})$/.exec(location.hash) || ["", ""])[1];
  const aviso = (t) => { document.title = "Página não encontrada"; const b = document.createElement("div"); b.className = "sc-aviso"; b.textContent = t; cx.replaceChildren(b); };
  /** Marcar abre numa janela por cima do site. "Veja seu tratamento" é uma página inteira, a desta clínica (agendar.html?c=nome#area). */
  function abrir(qual) {
    if (qual === "area") return location.assign(raiz + "agendar.html?c=" + encodeURIComponent(slug) + "#area");
    const j = document.createElement("dialog"), t = document.createElement("div"), x = document.createElement("button"), f = document.createElement("iframe"); j.className = "sc-jan"; t.className = "sc-jan-t"; t.textContent = "Marcar consulta"; f.title = t.textContent;
    x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'; x.onclick = () => j.close(); t.appendChild(x);
    f.src = raiz + "agendar.html?c=" + encodeURIComponent(slug) + "&site=1"; j.append(t, f); j.addEventListener("close", () => { j.remove(); document.documentElement.style.overflow = ""; carrega().catch(() => {}); }); // marcou: os próximos horários mudam
    document.body.appendChild(j); document.documentElement.style.overflow = "hidden"; j.showModal();
  }
  const ir = (p) => { const h = p ? "#/" + p : ""; if (location.hash !== h) history.pushState(null, "", h || location.pathname + location.search); desenha(); scrollTo(0, 0); };
  function desenha() {
    const c = S.desenhar(cx, D, D.conteudo, { base: raiz, fotos: SB + "/storage/v1/object/public/sites/" + D.pasta + "/", pagina: pagina(), abrir, ir }), p = c.paginas.find((y) => y.on && y.slug === pagina()); document.title = (p ? p.nome + " · " : "") + D.clinica;
    if (desenha.ja !== pagina()) cx.classList.add("sc-viva"); // a abertura entra devagar só na chegada, não a cada redesenho
    const l = [...cx.querySelectorAll(".sc-main>*")].slice(1); if (!("IntersectionObserver" in window) || desenha.ja === pagina()) return; desenha.ja = pagina();
    const ob = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("sc-ok"); ob.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" }); for (const e of l) { e.classList.add("sc-e"); ob.observe(e); }
  }
  async function carrega() {
    const r = await fetch(SB + "/functions/v1/prontudoc/clinica?c=" + encodeURIComponent(slug)), j = await r.json().catch(() => null); if (r.status === 404) return aviso("Esta página não existe ou saiu do ar."); if (!r.ok || !j) throw new Error("servidor"); D = j; const y = scrollY; desenha(); scrollTo(0, y);
    if (/^data:image\/(png|webp|jpeg);base64,/.test(D.logo || "") && !document.querySelector('link[rel="icon"]')) { const i = document.createElement("link"); i.rel = "icon"; i.href = D.logo; document.head.appendChild(i);
      const im = new Image(); im.onload = () => { const c = document.createElement("canvas"), x = c.getContext("2d"), k = Math.min(150 / im.width, 150 / im.height), w = im.width * k, h = im.height * k, a = document.createElement("link"); c.width = c.height = 180; x.fillStyle = "#fff"; x.fillRect(0, 0, 180, 180); x.drawImage(im, 90 - w / 2, 90 - h / 2, w, h); a.rel = "apple-touch-icon"; a.href = c.toDataURL("image/png"); document.head.appendChild(a); }; im.src = D.logo; // R10.4: na tela inicial do iPhone, o logo da clínica em fundo branco
    }
  }
  addEventListener("popstate", () => { if (D) { desenha(); scrollTo(0, 0); } });
  if (!/^[a-z0-9-]{3,40}$/.test(slug || "")) return aviso("Esta página não existe.");
  carrega().catch(() => aviso("Não deu para abrir agora. Confira a internet e recarregue a página."));
})();
