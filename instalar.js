// Prontudoc R9.55 · pôr o Prontudoc na tela inicial: instala com um toque onde o navegador deixa e, no resto, mostra o passo a passo do aparelho da pessoa.
// Serve à Central (extensão e link), à equipe e às páginas do laboratório e do paciente. Não depende de nenhum outro arquivo.
(function (root) {
  "use strict";
  const UA = root.navigator ? navigator.userAgent : "", SITE = "https://vitorgermanoo.github.io/prontudoc-paciente/app", V = "pd.instalar.visto", CSS = `.ins{width:min(520px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;border:0;border-radius:26px;background:var(--surface,#fff);color:var(--text,#1c1f24);box-shadow:0 30px 80px -20px rgba(0,0,0,.45);font:500 14.5px/1.5 var(--sans,"PD Montserrat",Montserrat,system-ui,sans-serif)}.ins::backdrop{background:rgba(20,22,28,.42);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.ins-c{display:grid;gap:16px;padding:22px}.ins-t{display:grid;grid-template-columns:60px minmax(0,1fr) 44px;gap:14px;align-items:center}.ins-t img{width:60px;height:60px;border-radius:16px;box-shadow:0 6px 18px -6px rgba(0,0,0,.35)}.ins h2{margin:0;font-size:19px;line-height:1.25;font-weight:650;letter-spacing:-.02em}.ins h3{margin:4px 0 0;font-size:14.5px;font-weight:650}.ins p{margin:0}.ins small,.ins .di{color:color-mix(in srgb,currentColor 72%,transparent);font-size:13px}
.ins button{min-height:46px;padding:0 18px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:15px;background:none;color:inherit;font:600 14.5px/1.15 inherit;font-family:inherit;cursor:pointer}.ins button.x{align-self:start;width:44px;min-height:44px;padding:0;display:grid;place-items:center}.ins button.p{border-color:transparent;background:var(--accent,#1d2733);color:var(--on-accent,#fff)}.ins svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.ins-a{display:flex;flex-wrap:wrap;gap:6px}.ins-a button{flex:1 1 auto;min-height:44px;padding:0 13px;font-size:13.5px}.ins-a button[aria-pressed=true]{border-color:transparent;background:var(--accent,#1d2733);color:var(--on-accent,#fff)}
.ins ol{display:grid;gap:8px;margin:8px 0 0;padding:0;list-style:none}.ins li{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:11px;align-items:center;min-height:48px;padding:8px 12px 8px 9px;border-radius:15px;background:color-mix(in srgb,currentColor 5%,transparent)}.ins li b{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--surface,#fff);font-size:13.5px}.ins li i{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:var(--surface,#fff)}
.ins .di{padding:11px 14px;border-radius:15px;background:color-mix(in srgb,#5B8DEF 13%,transparent);color:inherit}.ins-q{display:grid;grid-template-columns:112px minmax(0,1fr);gap:16px;align-items:center;padding:12px;border-radius:18px;background:color-mix(in srgb,currentColor 5%,transparent)}.ins-q>div:first-child svg{display:block;width:112px;height:112px;border-radius:12px;stroke:none}.ins-q button{min-height:42px;margin-top:8px}.ins summary{display:flex;align-items:center;min-height:44px;padding:0 4px;font-weight:600;cursor:pointer}.ins details>div{display:grid;gap:14px}.ins :focus-visible{outline:3px solid color-mix(in srgb,currentColor 35%,transparent);outline-offset:2px}
.ins-f{position:fixed;z-index:60;left:50%;bottom:calc(var(--barra,0px) + 14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:grid;grid-template-columns:42px minmax(0,1fr) auto 40px;gap:11px;align-items:center;box-sizing:border-box;width:min(470px,calc(100vw - 24px));padding:10px;border-radius:20px;background:var(--surface,#fff);color:var(--text,#1c1f24);box-shadow:0 18px 44px -14px rgba(0,0,0,.4),0 0 0 1px color-mix(in srgb,currentColor 9%,transparent);font:600 13.5px/1.35 var(--sans,"PD Montserrat",Montserrat,system-ui,sans-serif);animation:insF .4s cubic-bezier(.2,.9,.25,1) both}.ins-f img{width:42px;height:42px;border-radius:12px}
.ins-f button{min-height:42px;padding:0 15px;border:0;border-radius:13px;background:var(--accent,#1d2733);color:var(--on-accent,#fff);font:600 13.5px/1 inherit;font-family:inherit;cursor:pointer}.ins-f button.x{width:40px;padding:0;display:grid;place-items:center;background:none;color:inherit}.ins-f svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}@keyframes insF{from{opacity:0;transform:translate(-50%,24px)}}html[data-anim="off"] .ins-f{animation:none}`;
  const I = { x: "M6.500 6.500l11 11M17.500 6.500l-11 11", tres: "M12 5.500h.01M12 12h.01M12 18.500h.01", pontos: "M5.500 12h.01M12 12h.01M18.500 12h.01", menu: "M5 7.500h14M5 12h14M5 16.500h14", share: "M12 14.500V3.800M8.300 7.300 12 3.600l3.700 3.700M8 10.500H6.500v9.700h11v-9.700H16", mais: "M5 5h14v14H5zM12 8.700v6.600M8.700 12h6.600", inst: "M20.500 12v5h-17V5.500H12M9 20.500h6M17 3.500v7M14 7.800l3 3 3-3", ok: "m5 12.500 4.500 4.500L19 7.500" };
  const sv = (n) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path' + (n === "tres" || n === "pontos" ? ' stroke-width="3.4"' : "") + ' d="' + I[n] + '"/></svg>';
  const e = (t, c, x, a) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; for (const k in a || {}) n.setAttribute(k, a[k]); return n; };

  /** Os passos de cada aparelho: [texto, desenho do botão que a pessoa procura]. */
  const AP = {
    android: { nome: "Android", movel: true, dica: "Xiaomi, Redmi e Poco bloqueiam o ícone sem avisar. Abra Configurações, Aplicativos, Gerenciar aplicativos, toque no navegador que você usa (Opera ou Chrome), em Outras permissões, e libere “Atalhos da tela inicial”. Depois repita os passos.", via: [
      { nome: "Pelo Chrome (Xiaomi, Samsung, Motorola e outros)", p: [["Abra o Prontudoc no Chrome."], ["Toque nos três pontinhos, no alto.", "tres"], ["Toque em “Adicionar à tela inicial”.", "mais"], ["Escolha “Instalar”. Vira um aplicativo. “Criar atalho” também serve.", "ok"]] },
      { nome: "Pelo Opera", p: [["Abra o Prontudoc no Opera."], ["Toque nos três pontinhos, no alto.", "tres"], ["Toque em “Tela inicial”. Em alguns, fica dentro de “Adicionar a”.", "mais"], ["Toque em “Adicionar” e confirme.", "ok"]] },
      { nome: "Pela Internet da Samsung", p: [["Toque nas três linhas, embaixo.", "menu"], ["Toque em “Adicionar página a” e depois em “Tela inicial”.", "mais"]] }] },
    ios: { nome: "iPhone e iPad", movel: true, dica: "Na primeira vez, o ícone novo pede para entrar na conta de novo. No iPhone é assim mesmo.", via: [
      { nome: "Pelo Safari", p: [["Abra o Prontudoc no Safari."], ["Toque em Compartilhar. Nos iPhones mais novos ele fica dentro dos três pontinhos, embaixo.", "share"], ["Desça e toque em “Adicionar à Tela de Início”.", "mais"], ["Deixe “Abrir como App da Web” ligado e toque em “Adicionar”.", "ok"]] }] },
    windows: { nome: "Windows", dica: "O Opera e o Opera GX não instalam sites como aplicativo. O Edge, que já vem no Windows, instala.", via: [
      { nome: "Pelo Chrome", p: [["Abra o Prontudoc no Chrome."], ["Clique no desenho de instalar, no fim da barra do endereço.", "inst"], ["Clique em “Instalar”. O ícone vai para a área de trabalho e o menu Iniciar.", "ok"]] },
      { nome: "Pelo Edge", p: [["Abra o Prontudoc no Edge."], ["Clique nos três pontinhos e em “Aplicativos” (em alguns, dentro de “Mais ferramentas”).", "pontos"], ["Clique em “Instalar este site como um aplicativo”.", "ok"]] }] },
    mac: { nome: "Mac", via: [
      { nome: "Pelo Safari", p: [["Abra o Prontudoc no Safari."], ["No menu do alto, clique em “Arquivo” e em “Adicionar ao Dock”.", "mais"], ["Clique em “Adicionar”.", "ok"]] },
      { nome: "Pelo Chrome", p: [["Clique no desenho de instalar, no fim da barra do endereço.", "inst"], ["Clique em “Instalar”.", "ok"]] }] },
    linux: { nome: "Linux", dica: "O Firefox no Linux não instala páginas: use o Chrome ou o Chromium.", via: [
      { nome: "Pelo Chrome ou Chromium", p: [["Abra o Prontudoc no Chrome."], ["Clique no desenho de instalar, no fim da barra do endereço.", "inst"], ["Clique em “Instalar”. O ícone aparece junto dos outros programas.", "ok"]] }] },
  };
  /** Qual aparelho é este. O iPad se apresenta como Mac e o tablet Android, com “site para computador”, como Linux: o toque na tela entrega. */
  function aparelho(ua, toques) {
    ua = ua == null ? navigator.userAgent : ua; toques = toques == null ? navigator.maxTouchPoints : toques;
    return /Android/i.test(ua) || (/Linux/.test(ua) && toques > 1) ? "android" : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && toques > 1) ? "ios" : /Windows/.test(ua) ? "windows" : /Mac OS X/.test(ua) ? "mac" : "linux";
  }
  /** R9.99 · o caminho do navegador em uso; null = este navegador não instala neste aparelho (Opera no computador, ou outro que não o Safari no iPhone). */
  function meuCaminho(ap, ua) {
    ua = ua == null ? UA : ua; const acha = (re) => AP[ap].via.find((v) => re.test(v.nome));
    if (ap === "android") return acha(/OPR\//.test(ua) ? /Opera/ : /SamsungBrowser/.test(ua) ? /Samsung/ : /Chrome/);
    if (ap === "ios") return /CriOS|OPT\/|OPiOS|OPX|EdgiOS|FxiOS|Instagram|FBA[NV]/.test(ua) ? null : AP.ios.via[0];
    return /OPR\/|Firefox/.test(ua) ? null : acha(/Edg\//.test(ua) ? /Edge/ : /Chrome/.test(ua) || ap === "linux" ? /Chrome/ : /Safari/) || acha(/Chrome/);
  }
  const instalado = () => { try { return navigator.standalone === true || matchMedia("(display-mode: standalone)").matches; } catch (x) { return false; } };
  let pedido = null, refaz = null; if (root.addEventListener) { root.addEventListener("beforeinstallprompt", (ev) => { ev.preventDefault(); pedido = ev; if (refaz) refaz(); }); root.addEventListener("appinstalled", () => { pedido = null; visto(); tirarFaixa(); }); }
  const visto = () => { try { localStorage.setItem(V, "1"); } catch (x) { /* sem espaço: a faixa volta outro dia */ } };
  const estilo = () => { if (!document.getElementById("insCss")) document.head.appendChild(e("style", "", CSS, { id: "insCss" })); };
  async function agora() { const p = pedido; if (!p) return false; pedido = null; p.prompt(); const r = await p.userChoice; return !!r && r.outcome === "accepted"; }
  /** O endereço para abrir no outro aparelho: o link público da Central, ou a própria página (laboratório e paciente). */
  const fora = !(root.chrome && root.chrome.runtime && root.chrome.runtime.id), op = fora ? { link: String(root.location && root.location.href).split("#")[0], icone: "img/app-192.png" } : { link: SITE, icone: "icons/icon-128.png" };

  function abrir() {
    estilo(); visto(); tirarFaixa();
    const meu = aparelho(); let ap = meu; const d = e("dialog", "ins", null, { "aria-labelledby": "insT" }), c = e("div", "ins-c"), corpo = e("div"), esc = e("div", "ins-a", null, { role: "group", "aria-label": "Aparelho" });
    const fecha = () => { refaz = null; d.close(); d.remove(); }; d.addEventListener("cancel", (ev) => { ev.preventDefault(); fecha(); }); d.addEventListener("click", (ev) => { if (ev.target === d) fecha(); });
    const t = e("div", "ins-t"), tx = e("div"), x = e("button", "x", null, { type: "button", "aria-label": "Fechar" }); x.innerHTML = sv("x"); x.onclick = fecha;
    tx.append(e("h2", "", instalado() ? "Já está na tela inicial" : "Pôr na tela inicial", { id: "insT" }), e("small", "", instalado() ? "Quer pôr em outro aparelho? Escolha qual." : "Abre com um toque, em tela cheia, como um aplicativo.")); t.append(e("img", "", null, { src: op.icone, alt: "" }), tx, x); c.append(t);
    refaz = () => { if (!pedido || c.querySelector(".p.ja")) return; const b = e("button", "p ja", "Instalar agora", { type: "button" }); t.after(b); b.onclick = async () => { if (!await agora()) b.remove(); else if (meu === "android") b.replaceWith(e("p", "di", "Pronto. Veja na tela inicial. Se o ícone não apareceu, siga o aviso do Xiaomi no fim desta janela.")); else fecha(); }; }; refaz(); // R9.99: o navegador às vezes só avisa que dá para instalar depois que a janela abriu
    for (const k in AP) { const b = e("button", "", AP[k].nome, { type: "button" }); b.onclick = () => { ap = k; mostra(); }; b.k = k; esc.appendChild(b); }
    function mostra() {
      for (const b of esc.children) b.setAttribute("aria-pressed", String(b.k === ap)); const A = AP[ap]; corpo.replaceChildren(); corpo.style.cssText = "display:grid;gap:14px";
      const nele = ap === meu && /^https?:/.test(location.protocol), cam = nele ? meuCaminho(ap) : null;
      if (ap === "windows" && meu === "windows" && !/Edg\//.test(UA)) { const b = e("button", cam ? "" : "p", "Abrir no Edge para instalar", { type: "button" }); b.onclick = () => { location.href = "microsoft-edge:" + op.link + "#instalar"; }; corpo.appendChild(b); if (!cam && A.dica) corpo.appendChild(e("p", "di", A.dica)); }
      if (!cam) { // é para outro aparelho (ou a extensão, que não vai para a tela inicial): primeiro o endereço
        const q = e("div", "ins-q"), l = e("div"), qr = root.SMCobrar && A.movel && ap !== meu ? root.SMCobrar.qrSvg(op.link + "#instalar").replace("QR Code Pix", "QR Code") : "", cp = e("button", "", "Copiar o endereço", { type: "button" });
        cp.onclick = async () => { try { await navigator.clipboard.writeText(op.link); cp.textContent = "Copiado"; } catch (er) { cp.textContent = op.link.replace("https://", ""); } };
        if (qr) { const f = e("div"); f.innerHTML = qr; q.appendChild(f); } else q.style.gridTemplateColumns = "1fr"; l.append(e("p", "", qr ? "Aponte a câmera do celular ou do tablet para abrir o Prontudoc nele." : ap === "ios" && ap === meu ? "Este navegador não põe o ícone. Copie o endereço e abra no Safari." : "Abra este endereço no navegador do aparelho."), cp); q.appendChild(l); corpo.appendChild(q);
      }
      const outros = cam && A.via.length > 1 ? e("details") : null, dentro = e("div"); if (outros) outros.append(e("summary", "", "Usar outro navegador"), dentro); // só os passos do navegador em uso; o resto fica recolhido
      for (const v of cam ? [cam, ...A.via.filter((x) => x !== cam)] : A.via) { const s = e("section"), o = e("ol"); s.appendChild(e("h3", "", v.nome)); v.p.forEach(([txt, ic], i) => { const li = e("li"); li.append(e("b", "", String(i + 1)), e("span", "", txt)); if (ic) { const q = e("i"); q.innerHTML = sv(ic); li.appendChild(q); } o.appendChild(li); }); s.appendChild(o); (outros && v !== cam ? dentro : corpo).appendChild(s); }
      if (outros) corpo.appendChild(outros);
      if (A.dica && !(ap === "windows" && meu === "windows" && !/Edg\//.test(UA) && !cam)) corpo.appendChild(e("p", "di", A.dica));
    }
    c.append(esc, corpo); d.appendChild(c); document.body.appendChild(d); mostra(); d.showModal();
  }
  let faixa = null; const tirarFaixa = () => { if (faixa) faixa.remove(); faixa = null; };
  /** Uma vez só, em quem usa pelo navegador: a faixa pequena que lembra que dá para pôr na tela inicial. */
  function oferecer() {
    let ja = true; try { ja = !!localStorage.getItem(V); } catch (x) { ja = true; }
    if (ja || instalado() || root.top !== root || document.body.classList.contains("lp-on") || (!pedido && !AP[aparelho()].movel) || document.querySelector("dialog[open],.cl-modal") || faixa) return;
    estilo(); faixa = e("div", "ins-f", null, { role: "region", "aria-label": "Pôr na tela inicial" }); const b = e("button", "", pedido ? "Instalar" : "Ver como", { type: "button" }), x = e("button", "x", null, { type: "button", "aria-label": "Agora não" }); x.innerHTML = sv("x");
    b.onclick = async () => { if (pedido) { visto(); tirarFaixa(); await agora(); } else abrir(); }; x.onclick = () => { visto(); tirarFaixa(); };
    faixa.append(e("img", "", null, { src: op.icone, alt: "" }), e("span", "", "Ponha na tela inicial e abra com um toque."), b, x); document.body.appendChild(faixa);
  }
  if (root.document && (root.PDWEB || document.body.hasAttribute("data-oferecer"))) setTimeout(oferecer, 15000); // só no link e no laboratório: na extensão já há o ícone do navegador
  if (root.document) document.addEventListener("click", (ev) => { if (ev.target.closest && ev.target.closest("[data-instalar]")) abrir(); });
  // R9.99: quem veio do QR Code ou do "Abrir no Edge" cai direto na janela de instalar
  if (root.location && (root.PD_INSTALAR || root.location.hash === "#instalar") && root.top === root) { try { history.replaceState(history.state, "", location.pathname + location.search); } catch (x) { /* ok */ } setTimeout(abrir, 1200); }
  root.SMInstalar = { meuCaminho, abrir, oferecer, aparelho, instalado, AP };
})(typeof window !== "undefined" ? window : globalThis);
