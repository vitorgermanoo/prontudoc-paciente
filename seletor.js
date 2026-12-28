/* Prontudoc (R8.86) — listas de escolha (<select>) com o visual do site, em vez da lista do Windows/Android.
   O <select> de verdade continua na página (guarda o valor, dispara input/change, funciona com formulários e testes);
   este script só troca a seta e abre um painel próprio no lugar da lista do sistema. Fica fora: select múltiplo,
   select com size > 1 e quem tiver a classe .no-sd. Campos de texto com sugestões (<input list>) também usam o painel:
   o atributo list vira data-sd-list, para o navegador não abrir a lista escura dele.
   R9.78: data, mês e hora também abrem o painel do Prontudoc (calendário). Em tela de toque o campo não recebe o dedo (pointer-events:none): o iPhone
   abria a lista dele junto com a nossa, e lá não adianta cancelar o mousedown. Quem acha o campo tocado é a posição do dedo (campoNoPonto). */
(function () {
  "use strict";
  if (window.SMSeletor) return;
  const SETA = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%233E7096' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;
  const CSS = `
select:not([multiple]):not([size]):not(.no-sd){-webkit-appearance:none!important;appearance:none!important;padding-right:30px!important;background-image:${SETA}!important;background-repeat:no-repeat!important;background-position:right 9px center!important;background-size:15px 15px!important;cursor:pointer}
input[data-sd-list]{padding-right:30px!important;background-image:${SETA}!important;background-repeat:no-repeat!important;background-position:right 9px center!important;background-size:15px 15px!important}
[data-theme="dark"] select:not([multiple]):not([size]):not(.no-sd),[data-theme="dark"] input[data-sd-list]{background-image:${SETA.replace(/%23\w{6}/, "%23AEB4BE")}!important}
select:not([multiple]):not([size]):not(.no-sd):disabled{cursor:not-allowed;opacity:.6}
.sd-pop{position:fixed;z-index:2147483000;min-width:160px;max-width:min(420px,calc(100vw - 16px));display:flex;flex-direction:column;background:var(--surface,#fff);color:var(--text,#18343A);border:1px solid var(--line,#D3E3E7);border-radius:14px;box-shadow:0 14px 38px rgba(16,40,44,.18),0 2px 6px rgba(16,40,44,.08);padding:6px;font:inherit;font-size:14px;animation:sdIn .14s cubic-bezier(.2,.8,.2,1);transform-origin:top center}
.sd-pop.cima{transform-origin:bottom center}
@keyframes sdIn{from{opacity:0;transform:scale(.97) translateY(-4px)}to{opacity:1;transform:none}}
.sd-busca{margin:0 0 6px;padding:8px 10px;border:1px solid var(--line,#D3E3E7);border-radius:10px;background:var(--surface-2,#F4F9FA);color:inherit;font:inherit;font-size:14px;outline:none;width:100%;box-sizing:border-box}
.sd-busca:focus{border-color:var(--pd,#3E7096);box-shadow:0 0 0 3px var(--pd-soft,rgba(62,112,150,.12))}
.sd-lista{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;outline:none}
.sd-op{display:flex;align-items:center;gap:8px;padding:9px 10px;border-radius:9px;cursor:pointer;line-height:1.25;user-select:none}
.sd-op .sd-ok{width:16px;flex:0 0 16px;opacity:0;color:var(--pd,#3E7096)}
.sd-op[aria-selected="true"] .sd-ok{opacity:1}
.sd-op[aria-selected="true"]{font-weight:600;color:var(--pd-text,#2C5674)}
.sd-op.ativo{background:var(--pd-soft,rgba(62,112,150,.12))}
.sd-op[aria-disabled="true"]{opacity:.45;cursor:default}
.sd-grupo{padding:8px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3,#58767C)}
.sd-pop.sd-lingua{padding:8px;border:0;border-radius:24px;font-size:15px}.sd-lingua .sd-op{padding:12px 14px;border-radius:16px}.sd-lingua .sd-op[aria-selected="true"]{background:linear-gradient(100deg,#DDEBFF,#E9E1FF 55%,#FFEDE2);color:#17181C}.sd-lingua .sd-op[aria-selected="true"] .sd-ok{color:#17181C}
html.sd-toque :is(select:not([multiple]):not([size]):not(.no-sd),input:is([type=date],[type=month],[type=time]):not(.no-sd)){pointer-events:none!important}
input:is([type=date],[type=month],[type=time])::-webkit-calendar-picker-indicator{display:none!important;-webkit-appearance:none}
input:is([type=date],[type=month],[type=time]){-webkit-appearance:none;appearance:none;box-sizing:border-box;min-width:0;max-width:100%} /* R9.87: no iPhone o campo do sistema tem largura própria e saía da tela */
input:is([type=date],[type=month],[type=time])::-webkit-date-and-time-value{margin:0;text-align:start}
[data-glass="intense"] .sd-pop{border-color:transparent;background:linear-gradient(165deg,rgba(255,255,255,.82),rgba(255,255,255,.66));-webkit-backdrop-filter:blur(8px) saturate(1.5);backdrop-filter:blur(8px) saturate(1.5);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.8),inset 1.5px 1.5px 1px -1px #fff,inset -1.5px -1.5px 1px -1px rgba(255,255,255,.9),0 0 0 .5px rgba(20,24,34,.12),0 22px 48px -18px rgba(20,24,34,.42)}
[data-theme="dark"][data-glass="intense"] .sd-pop{background:linear-gradient(165deg,rgba(70,72,82,.8),rgba(34,35,41,.74));box-shadow:inset 0 0 0 .5px rgba(255,255,255,.18),inset 1.5px 1.5px 1px -1px rgba(255,255,255,.5),0 22px 48px -18px rgba(0,0,0,.9)}
.sd-pop{border-radius:22px}.sd-op{border-radius:15px}
.sd-veu{position:fixed;inset:0;z-index:2147482990;background:rgba(24,28,38,.2);touch-action:none;animation:sdVeu .2s}@keyframes sdVeu{from{opacity:0}}
html[data-fosco="on"]:not(.pb-leve) .sd-veu{background:rgba(24,28,38,.07);-webkit-backdrop-filter:blur(6px)!important;backdrop-filter:blur(6px)!important} /* !important: o glass.css desliga tudo quando o Windows está sem transparência, e o dono quer o fundo desfocado também no PC */
[data-theme="dark"] .sd-veu.sd-veu{background:rgba(0,0,0,.36)}
html[data-fosco="on"]:not(.pb-leve) .sd-veu.dentro.dentro{background:transparent} /* sem emenda com o menu e o topo da Central, que só embaçam */
.sd-solto{box-sizing:border-box!important;position:fixed!important;inset:auto!important;z-index:2147483000!important;margin:0!important;left:var(--sx)!important;top:var(--sy)!important;max-height:calc(100dvh - var(--sy) - 12px);overflow:auto}
.sd-conf{position:fixed;inset:0;margin:auto;width:min(360px,calc(100vw - 40px));height:max-content;box-sizing:border-box;border:0;border-radius:30px;padding:24px 20px 18px;background:var(--surface,#fff);color:var(--text,#1D1D1F);box-shadow:0 30px 70px -20px rgba(0,0,0,.45);font:inherit;animation:sdIn .18s cubic-bezier(.2,.8,.2,1)}.sd-conf::backdrop{background:rgba(18,20,26,.32);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.sd-conf p{margin:0 4px 20px;font-size:16px;line-height:1.45;text-align:center;text-wrap:balance}.sd-conf div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.sd-conf button{appearance:none;min-height:48px;padding:8px 12px;border:0;border-radius:24px;background:color-mix(in srgb,var(--text,#1D1D1F) 9%,transparent);color:inherit;font:600 15px/1.2 inherit;font-family:inherit;cursor:pointer}.sd-conf button.s{background:var(--text,#1D1D1F);color:var(--surface,#fff)}.sd-conf button:focus-visible{outline:2px solid #6E8BFF;outline-offset:2px}
@media (prefers-reduced-transparency:reduce){[data-glass="intense"] .sd-pop{background:var(--surface,#fff)!important;-webkit-backdrop-filter:none;backdrop-filter:none}}
.sd-pop.sd-cal{box-sizing:border-box;width:308px;max-width:calc(100vw - 16px);padding:12px;-webkit-user-select:none;user-select:none}.sd-cal button{appearance:none;display:grid;place-items:center;min-width:0;height:40px;margin:0;padding:0;border:0;border-radius:20px;background:none;color:inherit;font:inherit;font-size:14.5px;font-variant-numeric:tabular-nums;cursor:pointer;touch-action:manipulation}
.sd-cal button:hover{background:color-mix(in srgb,currentColor 7%,transparent)}.sd-cal button:focus-visible{outline:2px solid currentColor;outline-offset:-2px}.sd-cal button:disabled{opacity:.28;cursor:default}
.sd-ch{display:grid;grid-template-columns:40px minmax(0,1fr) 40px;align-items:center;margin-bottom:6px}.sd-ch .sd-ti{font-size:15.5px;font-weight:650}.sd-ti::first-letter{text-transform:uppercase}.sd-ch svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sd-cg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:1px}.sd-cg.meses{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.sd-cg.meses button{height:48px}.sd-cg.meses button::first-letter{text-transform:uppercase}.sd-cg i{padding:6px 0;color:var(--text-2,#5A5F69);font-size:11.5px;font-style:normal;font-weight:600;text-align:center}
.sd-cal .hoje{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,currentColor 35%,transparent)}.sd-cal button[aria-pressed="true"]{background:var(--bt-c,var(--tx,#17181C));color:#fff;font-weight:650;box-shadow:none}
.sd-cp{display:flex;justify-content:space-between;margin-top:8px}.sd-cp button{padding:0 16px!important;font-weight:600!important}
.sd-hr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;height:264px}.sd-hr>div{display:grid;grid-auto-rows:44px;align-content:start;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;border-radius:16px;background:color-mix(in srgb,currentColor 5%,transparent)}.sd-hr button{height:44px;font-size:17px}
.sd-vazio{padding:10px;color:var(--text-3,#58767C)}
html[data-modo=toque] .sd-op{padding:12px 12px}
@media not all{.sd-pop{animation:none}}`;
  const st = document.createElement("style"); st.id = "sd-css"; st.textContent = CSS;
  (document.head || document.documentElement).appendChild(st);

  const OK = '<svg class="sd-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const serve = (el) => el && el.tagName === "SELECT" && !el.multiple && !(el.size > 1) && !el.classList.contains("no-sd") && !el.disabled;
  const ehData = (el) => !!el && el.tagName === "INPUT" && /^(date|month|time)$/.test(el.type) && !el.classList.contains("no-sd") && !el.disabled && !el.readOnly;
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), DEDO = IOS || matchMedia("(pointer:coarse)").matches;
  if (DEDO) document.documentElement.classList.add("sd-toque");
  const foco = (el) => { if (!DEDO) try { el.focus({ preventScroll: true }); } catch (e) { /* ok */ } }; // no celular, dar foco abriria o do sistema
  let aberto = null; // { sel, pop, lista, itens, ativo, busca }

  /** R9.86 · menu que abre de um botão: na frente de tudo, com o resto da tela desfocado e sem toque. Tocar fora só fecha. Devolve quem desfaz.
   *  O menu sai do lugar enquanto está aberto (barra presa e vidro o cobriam) e volta ao fechar. Dentro da Central, o que está em volta embaça junto (data-menu). */
  let apertado = false; for (const [n, v] of [["pointerdown", true], ["pointerup", false], ["pointercancel", false]]) document.addEventListener(n, () => { apertado = v; }, true);
  const noVeu = (t) => !!(t && t.closest && t.closest(".sd-veu"));
  function veu(pop, fecha) {
    const lar = casa(pop), v = document.createElement("div"), lugar = document.createComment("menu"), para = (e) => e.preventDefault();
    let quadro = null, fora = null; try { quadro = window.frameElement; fora = quadro && parent.document; } catch (e) { quadro = null; }
    v.className = "sd-veu" + (quadro ? " dentro" : ""); v.onclick = () => fecha(); for (const n of ["wheel", "touchmove"]) v.addEventListener(n, para, { passive: false });
    if (apertado) { v.style.pointerEvents = "none"; document.addEventListener("pointerup", () => setTimeout(() => { v.style.pointerEvents = ""; }, 0), { capture: true, once: true }); } // o clique que abriu ainda termina no botão dele
    if (pop.parentNode !== lar) { const r = pop.getBoundingClientRect(); pop.before(lugar); pop.style.setProperty("--sx", Math.max(8, Math.min(innerWidth - r.width - 8, r.left)) + "px"); pop.style.setProperty("--sy", Math.max(8, r.top) + "px"); pop.style.width = r.width + "px"; pop.classList.add("sd-solto"); }
    lar.append(v, pop); if (quadro) { quadro.setAttribute("data-menu", ""); fora.addEventListener("pointerdown", fecha, true); }
    const tira = () => {
      v.remove(); if (lugar.parentNode) { lugar.replaceWith(pop); pop.classList.remove("sd-solto"); pop.style.width = ""; }
      if (quadro) { fora.removeEventListener("pointerdown", fecha, true); quadro.toggleAttribute("data-menu", !!document.querySelector(".sd-veu")); } removeEventListener("pagehide", tira);
    };
    addEventListener("pagehide", tira); return tira;
  }

  function fechar(volta) {
    if (!aberto) return;
    const { sel, pop, tira } = aberto; aberto = null; if (tira) tira(); pop.remove();
    sel.removeAttribute("aria-expanded");
    if (volta) foco(sel);
  }
  function escolher(i) {
    if (!aberto) return;
    const { sel, itens } = aberto, it = itens[i]; if (!it || it.op.disabled) return;
    let mudou;
    if (sel.tagName === "INPUT") { mudou = sel.value !== it.op.value; sel.value = it.op.value; }
    else { mudou = sel.selectedIndex !== it.idx; sel.selectedIndex = it.idx; }
    fechar(true);
    if (mudou) { sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); }
  }
  function marcar(i, rola) {
    if (!aberto) return;
    const { itens } = aberto; const vis = itens.filter((x) => !x.el.hidden && !x.op.disabled); if (!vis.length) return;
    itens.forEach((x) => x.el.classList.remove("ativo"));
    const it = itens[i] && !itens[i].el.hidden ? itens[i] : vis[0];
    it.el.classList.add("ativo"); aberto.ativo = itens.indexOf(it);
    aberto.lista.setAttribute("aria-activedescendant", it.el.id);
    if (rola) it.el.scrollIntoView({ block: "nearest" });
  }
  function mover(d) {
    if (!aberto) return;
    const { itens } = aberto; const vis = itens.filter((x) => !x.el.hidden && !x.op.disabled); if (!vis.length) return;
    const atual = vis.indexOf(itens[aberto.ativo]);
    const prox = vis[Math.max(0, Math.min(vis.length - 1, atual < 0 ? 0 : atual + d))];
    marcar(itens.indexOf(prox), true);
  }
  function posiciona() {
    if (!aberto) return;
    const { sel, pop } = aberto, r = sel.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth;
    if (!r.width && !r.height && !aberto.cal) return fechar(false);
    if (aberto.cal) { // calendário: tamanho próprio, sempre inteiro na tela
      const a = aberto.ancora ? aberto.ancora.getBoundingClientRect() : r, w = pop.offsetWidth, h = pop.offsetHeight, y = a.bottom + 6 + h <= vh - 8 ? a.bottom + 6 : a.top - 6 - h >= 8 ? a.top - 6 - h : Math.max(8, (vh - h) / 2);
      pop.style.left = Math.max(8, Math.min(vw - w - 8, a.left)) + "px"; pop.style.top = Math.round(y) + "px"; return;
    }
    const baixo = vh - r.bottom - 10, cima = r.top - 10, emCima = baixo < 220 && cima > baixo;
    pop.classList.toggle("cima", emCima);
    pop.style.minWidth = Math.max(160, Math.round(r.width)) + "px";
    pop.style.maxHeight = Math.max(160, Math.min(360, emCima ? cima : baixo)) + "px";
    const w = pop.offsetWidth; pop.style.left = Math.max(8, Math.min(vw - w - 8, Math.round(r.left))) + "px";
    if (emCima) { pop.style.top = ""; pop.style.bottom = Math.round(vh - r.top + 4) + "px"; } else { pop.style.bottom = ""; pop.style.top = Math.round(r.bottom + 4) + "px"; }
  }
  const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  const opsDe = (sel) => {
    if (sel.tagName === "SELECT") return Array.from(sel.options);
    const dl = document.getElementById(sel.dataset.sdList || "");
    return dl ? Array.from(dl.querySelectorAll("option")).map((o) => ({ value: o.value, textContent: o.label || o.value, disabled: o.disabled, hidden: false, parentElement: null })) : [];
  };
  function abrir(sel, filtro) {
    const texto = sel.tagName === "INPUT";
    if (aberto && aberto.sel === sel && !texto) return fechar(true);
    fechar(false);
    const pop = document.createElement("div"); pop.className = "sd-pop" + (sel && sel.matches("[data-language-select]") ? " sd-lingua" : "");
    const lista = document.createElement("div"); lista.className = "sd-lista"; lista.setAttribute("role", "listbox"); lista.tabIndex = -1;
    const nome = sel.getAttribute("aria-label") || sel.title || (sel.labels && sel.labels[0] && sel.labels[0].textContent.trim()) || "";
    if (nome) lista.setAttribute("aria-label", nome);
    const itens = []; const uid = "sd" + Math.random().toString(36).slice(2, 7);
    let grupo = null;
    const q = texto && filtro ? norm(sel.value) : "";
    opsDe(sel).forEach((op, idx) => {
      if (op.hidden || (q && !norm(op.textContent).includes(q))) return;
      const g = op.parentElement && op.parentElement.tagName === "OPTGROUP" ? op.parentElement : null;
      if (g !== grupo) { grupo = g; if (g) { const h = document.createElement("div"); h.className = "sd-grupo"; h.textContent = g.label; h.setAttribute("role", "presentation"); lista.appendChild(h); } }
      const el = document.createElement("div"); el.className = "sd-op"; el.id = uid + "-" + idx; el.setAttribute("role", "option");
      el.setAttribute("aria-selected", String(texto ? op.value === sel.value : idx === sel.selectedIndex)); if (op.disabled) el.setAttribute("aria-disabled", "true");
      el.innerHTML = OK; const tx = document.createElement("span"); tx.textContent = op.textContent.trim() || "—"; el.appendChild(tx);
      const i = itens.length; itens.push({ op, idx, el, txt: norm(op.textContent) });
      el.addEventListener("pointermove", () => { if (!op.disabled && aberto && aberto.ativo !== i) marcar(i, false); });
      el.addEventListener("click", (e) => { e.preventDefault(); escolher(i); });
      lista.appendChild(el);
    });
    if (texto && !itens.length) return;
    let busca = null;
    if (!texto && itens.length > 10) {
      busca = document.createElement("input"); busca.type = "search"; busca.className = "sd-busca"; busca.placeholder = "Buscar…"; busca.setAttribute("aria-label", "Buscar na lista");
      busca.addEventListener("input", () => {
        const q = norm(busca.value); let n = 0;
        itens.forEach((x) => { x.el.hidden = !!q && !x.txt.includes(q); if (!x.el.hidden) n++; });
        lista.querySelectorAll(".sd-grupo").forEach((h) => { let p = h.nextElementSibling, vis = false; while (p && !p.classList.contains("sd-grupo")) { if (!p.hidden) vis = true; p = p.nextElementSibling; } h.hidden = !vis; });
        let v = lista.querySelector(".sd-vazio"); if (!n && !v) { v = document.createElement("div"); v.className = "sd-vazio"; v.textContent = "Nada encontrado"; lista.appendChild(v); } else if (n && v) v.remove();
        marcar(itens.findIndex((x) => !x.el.hidden && !x.op.disabled), true);
      });
      pop.appendChild(busca);
    }
    pop.appendChild(lista);
    pop.addEventListener("mousedown", (e) => { if (e.target !== busca) e.preventDefault(); }); // não tira o foco do campo
    casa(sel).appendChild(pop);
    aberto = { sel, pop, lista, itens, ativo: -1, busca, tira: texto ? null : veu(pop, () => fechar(false)) }; // quem está digitando com sugestões continua vendo a tela
    sel.setAttribute("aria-expanded", "true");
    posiciona();
    if (texto) { const j = itens.findIndex((x) => x.op.value === sel.value); if (j >= 0) marcar(j, true); else aberto.ativo = -1; }
    else marcar(Math.max(0, itens.findIndex((x) => x.idx === sel.selectedIndex)), true);
    if (busca && !matchMedia("(pointer:coarse)").matches) busca.focus({ preventScroll: true });
  }

  const casa = (el) => (el.closest && el.closest("dialog[open]")) || document.body; // dentro de uma janela, o painel nasce nela para não ficar atrás

  // ---- R9.78 · data, mês e hora
  const p2 = (n) => String(n).padStart(2, "0"), iso = (a, m, d) => a + "-" + p2(m + 1) + (d ? "-" + p2(d) : ""), SETAS = ["m15 5-7 7 7 7", "m9 5 7 7-7 7"];
  function abrirData(sel, ancora) {
    if (aberto && aberto.sel === sel) return fechar(true); fechar(false);
    const tipo = sel.type, pop = document.createElement("div"), lingua = document.documentElement.lang || "pt-BR", agora = new Date(), hoje = iso(agora.getFullYear(), agora.getMonth(), agora.getDate());
    pop.className = "sd-pop sd-cal"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", sel.getAttribute("aria-label") || (tipo === "time" ? "Escolher a hora" : "Escolher a data"));
    const base = /^\d{4}-\d{2}/.test(sel.value) ? sel.value : /^\d{4}-\d{2}/.test(sel.min) && sel.min.slice(0, 7) > hoje.slice(0, 7) ? sel.min : /^\d{4}-\d{2}/.test(sel.max) && sel.max.slice(0, 7) < hoje.slice(0, 7) ? sel.max : hoje;
    let ano = +base.slice(0, 4), mes = +base.slice(5, 7) - 1, anos = tipo === "month";
    const bt = (tx, fn, nome) => { const b = document.createElement("button"); b.type = "button"; if (/^m\d/.test(tx)) b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${tx}"/></svg>`; else b.textContent = tx; if (nome) b.setAttribute("aria-label", nome); b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fn(); }; return b; };
    const poe = (v, fica) => { const mudou = sel.value !== v; sel.value = v; if (!fica) fechar(true); if (mudou) { sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); } };
    const fora = (v) => (sel.min && v < sel.min.slice(0, v.length)) || (sel.max && v > sel.max.slice(0, v.length));
    function pinta() {
      if (tipo === "time") {
        const cx = document.createElement("div"); cx.className = "sd-hr"; const passo = Math.max(5, Math.round((Number(sel.step) || 300) / 60)), tem = /^\d\d:\d\d/.test(sel.value); let hh = tem ? sel.value.slice(0, 2) : null, mm = tem ? sel.value.slice(3, 5) : null;
        const col = (n, pas, nome, usa) => { const c = document.createElement("div"); c.setAttribute("role", "group"); c.setAttribute("aria-label", nome); for (let i = 0; i < n; i += pas) { const v = p2(i), b = bt(v, () => usa(v)); b.dataset.v = v; c.append(b); } return c; };
        const H = col(24, 1, "Hora", (v) => { hh = v; poe(hh + ":" + (mm || "00"), true); marca(); }), M = col(60, passo, "Minutos", (v) => { mm = v; poe((hh || "08") + ":" + v); });
        const marca = () => { for (const [c, v] of [[H, hh], [M, mm]]) for (const b of c.children) b.setAttribute("aria-pressed", String(b.dataset.v === v)); }; marca();
        cx.append(H, M); pop.replaceChildren(cx); requestAnimationFrame(() => { for (const [c, v] of [[H, hh || "08"], [M, mm]]) { const b = [...c.children].find((x) => x.dataset.v === v); if (b) c.scrollTop = b.offsetTop - c.offsetTop - 110; } }); return;
      }
      const cab = document.createElement("div"), g = document.createElement("div"), anda = (d) => { if (anos) ano += d; else { mes += d; if (mes < 0) { mes = 11; ano--; } if (mes > 11) { mes = 0; ano++; } } pinta(); posiciona(); };
      cab.className = "sd-ch"; g.className = "sd-cg" + (anos ? " meses" : "");
      const ti = bt(anos ? String(ano) : new Date(ano, mes, 1).toLocaleDateString(lingua, { month: "long", year: "numeric" }), () => { if (tipo === "date") { anos = !anos; pinta(); posiciona(); } }, null); ti.className = "sd-ti"; cab.append(bt(SETAS[0], () => anda(-1), anos ? "Ano anterior" : "Mês anterior"), ti, bt(SETAS[1], () => anda(1), anos ? "Próximo ano" : "Próximo mês"));
      if (anos) for (let m = 0; m < 12; m++) { const v = iso(ano, m), b = bt(new Date(ano, m, 1).toLocaleDateString(lingua, { month: "short" }).replace(".", ""), () => { if (tipo === "month") return poe(v); mes = m; anos = false; pinta(); posiciona(); }); b.setAttribute("aria-pressed", String(sel.value.slice(0, 7) === v)); if (v === hoje.slice(0, 7)) b.classList.add("hoje"); b.disabled = fora(v); g.append(b); }
      else {
        for (let d = 0; d < 7; d++) { const i = document.createElement("i"); i.textContent = new Date(2023, 0, 1 + d).toLocaleDateString(lingua, { weekday: "short" }).replace(".", "").slice(0, 3); g.append(i); }
        const n = new Date(ano, mes + 1, 0).getDate(), ini = new Date(ano, mes, 1).getDay();
        for (let d = 1; d <= n; d++) { const v = iso(ano, mes, d), b = bt(String(d), () => poe(v)); if (d === 1) b.style.gridColumnStart = ini + 1; b.setAttribute("aria-pressed", String(sel.value === v)); b.setAttribute("aria-label", new Date(ano, mes, d).toLocaleDateString(lingua, { dateStyle: "full" })); if (v === hoje) b.classList.add("hoje"); b.disabled = fora(v); g.append(b); }
      }
      const pe = document.createElement("div"); pe.className = "sd-cp"; const h = tipo === "month" ? hoje.slice(0, 7) : hoje; if (!sel.required) pe.append(bt("Limpar", () => poe(""))); if (!fora(h)) pe.append(bt(tipo === "month" ? "Este mês" : "Hoje", () => poe(h)));
      pop.replaceChildren(cab, g, pe);
    }
    pinta(); pop.addEventListener("mousedown", (e) => e.preventDefault()); casa(sel).appendChild(pop); aberto = { sel, pop, lista: pop, itens: [], ativo: -1, cal: pinta, ancora, tira: veu(pop, () => fechar(false)) }; sel.setAttribute("aria-expanded", "true"); posiciona();
  }
  const abreCampo = (el) => (el.tagName === "SELECT" ? abrir(el) : ehData(el) ? abrirData(el) : 0), nosso = (el) => serve(el) || ehData(el);
  { const p = HTMLInputElement.prototype, antes = p.showPicker; p.showPicker = function () { if (!ehData(this)) return antes ? antes.call(this) : undefined; let a = this; while (a && !a.getBoundingClientRect().width) a = a.parentElement; abrirData(this, a === this ? null : a); }; } // botões de calendário que chamavam o do sistema
  /** Tela de toque: qual campo está debaixo do dedo (o campo não recebe o toque, quem recebe é o que está em volta dele). */
  function campoNoPonto(e) { const c = e.target && e.target.nodeType === 1 && !e.target.closest(".sd-pop") ? e.target : null; if (!c) return null; for (const s of c.querySelectorAll("select,input[type=date],input[type=month],input[type=time]")) { if (!nosso(s)) continue; const r = s.getBoundingClientRect(); if (r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { const cs = getComputedStyle(s); if (cs.visibility !== "hidden" && cs.opacity !== "0") return s; } } return null; }
  let dedo = null, mudo = 0, onde = null;
  if (DEDO) {
    document.addEventListener("pointerdown", (e) => { const s = campoNoPonto(e); dedo = s && { s, x: e.clientX, y: e.clientY, id: e.pointerId, era: !!aberto && aberto.sel === s }; if (aberto && !aberto.pop.contains(e.target) && !s && !noVeu(e.target)) fechar(false); }, true);
    document.addEventListener("pointercancel", () => { dedo = null; }, true);
    document.addEventListener("pointerup", (e) => { const d = dedo; dedo = null; if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return; mudo = Date.now() + 700; onde = d; if (d.era) fechar(false); else abreCampo(d.s); }, true);
    // o clique que o navegador inventa depois do toque não pode fechar o painel, nem ir para o que ficou embaixo
    document.addEventListener("click", (e) => { if (Date.now() < mudo && e.isTrusted && Math.hypot(e.clientX - onde.x, e.clientY - onde.y) < 14) { mudo = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }

  // abre no lugar da lista do sistema (mouse, toque e caneta chegam aqui como mousedown)
  document.addEventListener("mousedown", (e) => {
    if (Date.now() < mudo) return;
    const dt = e.target && e.target.closest ? e.target.closest("input") : null; if (ehData(dt) && e.button === 0) { if (!aberto || aberto.sel !== dt) abrirData(dt); return; } // no computador dá para digitar e também escolher
    const sel = e.target && e.target.closest ? e.target.closest("select") : null;
    if (serve(sel) && e.button === 0) { e.preventDefault(); foco(sel); abrir(sel); return; }
    const inp = e.target && e.target.closest ? e.target.closest("input[data-sd-list]") : null;
    if (inp && e.button === 0 && !inp.disabled && !inp.readOnly) { if (aberto && aberto.sel === inp) fechar(false); else setTimeout(() => abrir(inp, false), 0); return; }
    if (aberto && !aberto.pop.contains(e.target) && !noVeu(e.target)) fechar(false); // o véu fecha no clique, para o clique não cair no que está atrás
  }, true);
  // R8.87: tocar no texto do rótulo de uma lista abre a lista do site (no Windows, o rótulo abria a do sistema)
  document.addEventListener("click", (e) => {
    const lb = e.target && e.target.closest ? e.target.closest("label") : null, c = lb && lb.control;
    if (!c || !nosso(c) || c.contains(e.target)) return;
    e.preventDefault(); foco(c); if (!aberto || aberto.sel !== c) abreCampo(c);
  }, true);
  document.addEventListener("touchstart", (e) => { if (!DEDO && aberto && !aberto.pop.contains(e.target) && !aberto.sel.contains(e.target) && !noVeu(e.target)) fechar(false); }, { capture: true, passive: true });
  // teclado: Espaço, Enter, Alt+↓ ou F4 abrem; dentro do painel, setas, Enter, Esc e Tab
  document.addEventListener("keydown", (e) => {
    if (aberto) {
      const k = e.key;
      if (aberto.cal) { if (k === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(true); } else if (k === "Tab" && !aberto.pop.contains(e.target)) fechar(false); return; }
      if (k === "ArrowDown" || k === "ArrowUp") { e.preventDefault(); mover(k === "ArrowDown" ? 1 : -1); return; }
      if ((k === "Home" || k === "End") && e.target !== aberto.busca) { e.preventDefault(); const vis = aberto.itens.filter((x) => !x.el.hidden && !x.op.disabled); const it = k === "Home" ? vis[0] : vis[vis.length - 1]; if (it) marcar(aberto.itens.indexOf(it), true); return; }
      if (aberto.sel.tagName === "INPUT" && (k === " " || (k === "Enter" && aberto.ativo < 0))) { if (k === "Enter") fechar(false); return; }
      if (k === "Enter" || (k === " " && e.target !== aberto.busca)) { e.preventDefault(); escolher(aberto.ativo); return; }
      if (k === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(true); return; }
      if (k === "Tab") { fechar(false); return; }
      if (!aberto.busca && aberto.sel.tagName !== "INPUT" && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { // pula para a opção que começa com a letra
        const q = norm(k), it = aberto.itens.find((x, i) => i > aberto.ativo && x.txt.startsWith(q) && !x.op.disabled) || aberto.itens.find((x) => x.txt.startsWith(q) && !x.op.disabled);
        if (it) { e.preventDefault(); marcar(aberto.itens.indexOf(it), true); }
      }
      return;
    }
    const sel = e.target;
    if (ehData(sel) && (e.key === "F4" || e.key === "Enter" || (e.altKey && e.key === "ArrowDown"))) { e.preventDefault(); abrirData(sel); return; }
    if (sel && sel.matches && sel.matches("input[data-sd-list]") && e.key === "ArrowDown" && !sel.readOnly) { e.preventDefault(); abrir(sel, false); return; }
    if (serve(sel) && (e.key === " " || e.key === "Enter" || e.key === "F4" || (e.altKey && (e.key === "ArrowDown" || e.key === "ArrowUp")))) { e.preventDefault(); abrir(sel); }
  }, true);
  document.addEventListener("input", (e) => { const t = e.target; if (aberto && aberto.cal && aberto.sel === t && e.isTrusted && t.type === "time") aberto.cal(); if (t && t.matches && t.matches("input[data-sd-list]") && e.isTrusted) abrir(t, true); }, true);
  // tira o list= dos campos de texto (a lista do navegador é escura e do sistema) e guarda o id para o painel
  const converte = (raiz) => {
    const els = raiz.matches && raiz.matches("input[list]") ? [raiz] : raiz.querySelectorAll ? raiz.querySelectorAll("input[list]") : [];
    for (const i of els) { if (i.classList.contains("no-sd")) continue; i.dataset.sdList = i.getAttribute("list"); i.removeAttribute("list"); i.setAttribute("autocomplete", "off"); i.setAttribute("aria-autocomplete", "list"); }
  };
  const vigia = () => { converte(document); new MutationObserver((rs) => { for (const r of rs) { if (r.type === "attributes") converte(r.target); else for (const n of r.addedNodes) if (n.nodeType === 1) converte(n); } }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["list"] }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", vigia, { once: true }); else vigia();
  window.addEventListener("resize", () => fechar(false));
  window.addEventListener("blur", () => fechar(false));
  document.addEventListener("scroll", (e) => { if (aberto && !aberto.pop.contains(e.target)) posiciona(); }, true);

  /** R9.78: pergunta com a janela do Prontudoc, no lugar do confirm do sistema. Resolve true/false. */
  function confirma(msg, sim = "Confirmar") {
    return new Promise((ok) => {
      const d = document.createElement("dialog"), p = document.createElement("p"), pe = document.createElement("div"), b = (t, v) => { const x = document.createElement("button"); x.type = "button"; x.textContent = t; x.onclick = () => d.close(v); pe.append(x); return x; };
      d.className = "sd-conf"; p.textContent = msg; const nao = b("Cancelar", ""); b(sim, "s").className = "s"; d.append(p, pe); d.setAttribute("aria-label", msg);
      d.onclick = (e) => { if (e.target === d) d.close(""); }; d.onclose = () => { d.remove(); ok(d.returnValue === "s"); };
      document.body.append(d); d.showModal(); nao.focus();
    });
  }

  window.SMSeletor = { abrir, abrirData, fechar, confirma, veu };
})();
