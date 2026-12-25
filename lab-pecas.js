// Prontudoc R9.55 · laboratório: peças de tela iguais na clínica (lab.js) e na página do laboratório (portal/laboratorio.html).
// Dentes desenhados, escala de cor, lista de trabalhos (com "escrever o meu") e a conversa do pedido, com fotos. Estilo em styles/lab-pecas.css.
(function (root) {
  "use strict";
  const LL = root.SMLabLista;
  const h = (tag, at, ...k) => { const [t, ...cl] = tag.split("."), e = document.createElement(t); if (cl.length) e.className = cl.join(" "); if (at && typeof at === "object" && !(at instanceof Node) && !Array.isArray(at)) { for (const [a, v] of Object.entries(at)) if (v == null || v === false) continue; else if (a.startsWith("on")) e[a] = v; else e.setAttribute(a, v); } else k.unshift(at); for (const x of k.flat(3)) if (x != null && x !== false) e.append(x); return e; };
  const sv = (d, c) => { const s = h("i" + (c ? "." + c : ""), { "aria-hidden": "true" }); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>"; return s; };
  const IC = { cam: '<path d="M4 8.500h3L8.700 6h6.600L17 8.500h3v10.500H4Z"/><circle cx="12" cy="13.300" r="3.300"/>', manda: '<path d="M5 12 19.500 5 15 19.500l-3.200-5.800Z"/><path d="m11.800 13.700 3.400-3.900"/>', lupa: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', mais: '<path d="M12 5v14M5 12h14"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', seta: '<path d="m6 9 6 6 6-6"/>' };

  // ------------------------------------------------------------ dentes (coroa vista de frente; embaixo é a mesma virada)
  const COROA = {
    inc: "M8.200 4.200c2.500-1.100 5.100-1.100 7.600 0 1.500 4.400 2.200 8.600 2 14-.1 1.200-.8 1.700-1.900 1.700H8.100c-1.100 0-1.800-.5-1.900-1.700-.2-5.400.5-9.600 2-14Z", can: "M8 4.400c2.600-1.200 5.400-1.200 8 0 1.500 4.300 2 7.500 1.900 11.300l-5 4.600a1.300 1.300 0 0 1-1.800 0l-5-4.600C6 11.900 6.500 8.700 8 4.400Z",
    pre: "M7.500 5c3-1.300 6-1.300 9 0 1.600 4 2.100 7.300 2 11.200-.1 1.600-1.200 2.600-2.600 2.600-1.600 0-2.400-1.200-3.900-1.200s-2.300 1.200-3.900 1.200c-1.400 0-2.500-1-2.600-2.600-.1-3.900.4-7.200 2-11.200Z", mol: "M5.500 5.600c4.300-1.600 8.700-1.600 13 0 1.900 3.600 2.500 6.700 2.300 10.200-.1 1.700-1.100 2.800-2.600 2.800-1.600 0-2-1.300-3.200-1.300-1.100 0-1.600 1.400-3 1.400s-1.900-1.400-3-1.400c-1.200 0-1.600 1.300-3.200 1.300-1.500 0-2.500-1.100-2.600-2.800-.2-3.500.4-6.600 2.300-10.200Z",
  };
  const forma = (n) => { const u = n % 10; return u < 3 ? "inc" : u === 3 ? "can" : u < 6 ? "pre" : "mol"; };
  const QUAD = [[18, 17, 16, 15, 14, 13, 12, 11], [21, 22, 23, 24, 25, 26, 27, 28], [48, 47, 46, 45, 44, 43, 42, 41], [31, 32, 33, 34, 35, 36, 37, 38]], ORDEM = QUAD.flat();
  const numeros = (t) => [...new Set((String(t || "").match(/\b[1-4][1-8]\b/g) || []).map(Number))].sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b));
  const dente = (n) => { const s = sv(`<path d="${COROA[forma(n)]}"/>`, "lp-coroa"); if (n > 30) s.classList.add("baixo"); return s; };
  /** Boca para tocar nos dentes. valor = "11, 21"; aoMudar recebe o texto novo. Sem aoMudar, só mostra. */
  function arcada(valor, aoMudar) {
    const on = new Set(numeros(valor)), e = h("div.lp-arc" + (aoMudar ? "" : ".ver"), { role: "group", "aria-label": "Dentes" });
    const pinta = (b) => { const s = on.has(Number(b.dataset.n)); b.classList.toggle("on", s); if (aoMudar) b.setAttribute("aria-pressed", String(s)); };
    for (const q of QUAD) e.append(h("div.lp-q", q.map((n) => { const b = h((aoMudar ? "button" : "span") + ".lp-d", Object.assign({ "data-n": n }, aoMudar ? { type: "button", "aria-label": "Dente " + n, onclick: () => { if (on.has(n)) on.delete(n); else on.add(n); pinta(b); aoMudar(ORDEM.filter((x) => on.has(x)).join(", ")); } } : {}), dente(n), h("b", String(n))); pinta(b); return b; })));
    e.poe = (t) => { on.clear(); for (const n of numeros(t)) on.add(n); e.querySelectorAll(".lp-d").forEach(pinta); };
    return e;
  }

  // ------------------------------------------------------------ cor
  const bola = (c) => { const b = h("i.lp-tom", { "aria-hidden": "true" }); if (LL.TOM[c]) b.style.background = LL.TOM[c]; else b.classList.add("sem"); return b; };
  function cores(valor, aoMudar) {
    const e = h("div.lp-cores", { role: "radiogroup", "aria-label": "Cor" }), pinta = (v) => e.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.c === v)));
    for (const c of LL.CORES) e.append(h("button.lp-cor" + (LL.TOM[c] ? "" : ".larga"), { type: "button", role: "radio", "data-c": c, onclick: () => { pinta(c); aoMudar(c); } }, bola(c), h("span", c)));
    pinta(valor); return e;
  }

  // ------------------------------------------------------------ escolher o trabalho
  /** Lista por área com busca. o = { tabela: [{ n, v, d }], meus: [nomes], brl, aoEscolher(nome, linhaDaTabela) }. O que não está na lista pode ser escrito e usado. */
  function trabalhos(o) {
    const ls = h("div.lp-trs"), bq = h("input.lp-busca", { type: "search", placeholder: "Buscar ou escrever um trabalho", "aria-label": "Buscar ou escrever um trabalho", autocomplete: "off", enterkeyhint: "done", maxlength: 160 }), tab = (o.tabela || []).filter((x) => x.n), padrao = new Set(LL.todos().map(LL.semAc));
    const linha = (n) => { const t = LL.daTabela(tab, n), extra = t ? [t.v ? o.brl(t.v) : "", t.d ? t.d + (Number(t.d) === 1 ? " dia" : " dias") : ""].filter(Boolean).join(" · ") : ""; return h("button.lp-tr", { type: "button", onclick: () => o.aoEscolher(n, t) }, h("span", n), extra && h("small", extra)); };
    const pinta = () => {
      const q = LL.semAc(bq.value.trim()), casa = (n) => !q || q.split(/\s+/).every((p) => LL.semAc(n).includes(p)); ls.textContent = ""; let achou = false, igual = false;
      const grupo = (rot, l) => { l = l.filter(casa); if (!l.length) return; achou = true; if (l.some((n) => LL.semAc(n) === q)) igual = true; ls.append(h("h4", rot), h("div.lp-gr", l.map(linha))); };
      const meus = [...new Set([...(o.meus || []), ...tab.map((x) => x.n)])].filter((n) => !padrao.has(LL.semAc(n)));
      if (meus.length) grupo("Escritos por vocês", meus); for (const [a, l] of Object.entries(LL.TRABALHOS)) grupo(a, l);
      if (q && !igual) ls.prepend(h("button.lp-tr.novo", { type: "button", onclick: () => o.aoEscolher(bq.value.trim(), null) }, sv(IC.mais), h("span", "Usar “" + bq.value.trim() + "”"), h("small", achou ? "" : "Não está na lista")));
    };
    bq.oninput = pinta; bq.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); const b = ls.querySelector(".lp-tr"); if (b && bq.value.trim()) b.click(); } }; pinta();
    return h("div.lp-esc", h("label.lp-bw", sv(IC.lupa), bq), ls);
  }

  // ------------------------------------------------------------ fotos
  /** Foto reduzida para mandar pela internet: até ~190 KB, sem os dados escondidos do arquivo (local, aparelho). */
  async function reduz(arq) {
    const b = await createImageBitmap(arq), c = document.createElement("canvas"), x = c.getContext("2d");
    for (const [lado, q] of [[1400, .8], [1200, .74], [1000, .7], [800, .62], [640, .55]]) { const k = Math.min(1, lado / Math.max(b.width, b.height)); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); const u = c.toDataURL("image/jpeg", q); if (u.length < 250000) return u; }
    throw new Error("Esta foto é grande demais.");
  }
  function verFoto(src) { const v = h("div.lp-ver", { role: "dialog", "aria-modal": "true", "aria-label": "Foto", tabindex: "-1" }, h("img", { src, alt: "Foto do caso" }), h("button", { type: "button", "aria-label": "Fechar" }, sv(IC.x))); const f = () => { v.remove(); removeEventListener("keydown", k, true); }, k = (e) => { if (e.key === "Escape") { e.stopPropagation(); f(); } }; v.onclick = f; addEventListener("keydown", k, true); document.body.append(v); v.focus(); }

  // ------------------------------------------------------------ conversa do pedido
  const guardadas = new Map(); // fotos já baixadas nesta visita
  const DOIS = (n) => String(n).padStart(2, "0"), hora = (d) => DOIS(d.getHours()) + ":" + DOIS(d.getMinutes()), dia = (d) => DOIS(d.getDate()) + "/" + DOIS(d.getMonth() + 1) + (d.getFullYear() === new Date().getFullYear() ? "" : "/" + d.getFullYear());
  const rotDia = (d) => { const a = new Date(), o = new Date(a.getFullYear(), a.getMonth(), a.getDate() - 1); return d.toDateString() === a.toDateString() ? "Hoje" : d.toDateString() === o.toDateString() ? "Ontem" : dia(d); };
  /** o = { eu: "clinica" | "lab", msgs(), enviar(txt, foto), foto(n), erro(e), vazio }. Devolve o elemento, com .pinta() para quando chegar mensagem. */
  function conversa(o) {
    const ls = h("div.lp-ls", { role: "log", "aria-label": "Conversa" }), tx = h("textarea", { rows: 1, maxlength: 2000, placeholder: "Mensagem", "aria-label": "Mensagem", enterkeyhint: "send" }), fi = h("input", { type: "file", accept: "image/*", multiple: "", hidden: "" });
    const fim = () => { ls.scrollTop = ls.scrollHeight; };
    let jaTem = "";
    const pinta = () => {
      const l = o.msgs(), marca = JSON.stringify(l.map((m) => [m.n, m.em, m.tipo, (m.txt || "").length])); if (marca === jaTem) return; jaTem = marca;
      const embaixo = ls.scrollHeight - ls.scrollTop - ls.clientHeight < 90 || !ls.childNodes.length; let ult = "", ant = ""; ls.textContent = "";
      if (!l.length) ls.append(h("p.lp-nada", o.vazio || "Nenhuma mensagem ainda."));
      for (const m of l) {
        const d = new Date(m.em), meu = m.de === o.eu, rd = isNaN(d) ? "" : rotDia(d); if (rd && rd !== ult) { ult = rd; ant = ""; ls.append(h("div.lp-dia", rd)); }
        const quem = m.quem || (m.de === "lab" ? "Laboratório" : "Clínica"), hr = isNaN(d) ? "" : hora(d);
        if (m.tipo === "etapa") { ls.append(h("div.lp-et", h("b", m.txt), h("span", quem + " · " + hr))); ant = ""; continue; }
        const b = h("div.lp-b" + (meu ? ".eu" : ""), !meu && ant !== quem && h("b", quem)); ant = meu ? "" : quem;
        if (m.tipo === "foto") { const f = h("button.lp-f", { type: "button", "aria-label": "Abrir a foto" }, h("span.lp-roda")); b.append(f); if (m.some) semFoto(f); else baixa(m.n, f); }
        if (m.txt) b.append(h("span.lp-tx", m.txt)); if (hr) b.append(h("time", hr)); ls.append(b);
      }
      if (embaixo) { fim(); requestAnimationFrame(fim); }
    };
    const semFoto = (f) => { f.disabled = true; f.replaceChildren(h("small", "A foto já saiu do servidor")); };
    const baixa = async (n, f) => { try { if (!guardadas.has(n)) guardadas.set(n, await o.foto(n)); const u = guardadas.get(n); if (!/^data:image\/(jpeg|webp|png);/.test(u || "")) return semFoto(f); const im = h("img", { src: u, alt: "Foto do caso" }), perto = ls.scrollHeight - ls.scrollTop - ls.clientHeight < 90; im.onload = () => { if (perto) fim(); }; f.replaceChildren(im); f.onclick = () => verFoto(u); } catch (e) { f.replaceChildren(h("small", "Toque para tentar de novo")); f.onclick = () => { f.replaceChildren(h("span.lp-roda")); baixa(n, f); }; } };
    const cresce = () => { tx.style.height = "auto"; const a = tx.scrollHeight + 2; tx.style.height = Math.min(130, a) + "px"; tx.style.overflowY = a > 130 ? "auto" : "hidden"; };
    let ocupado = false;
    const vai = async (txt, foto) => { if (ocupado || (!txt && !foto)) return false; ocupado = true; e.classList.add("indo"); try { await o.enviar(txt, foto); pinta(); fim(); return true; } catch (er) { o.erro(er); return false; } finally { ocupado = false; e.classList.remove("indo"); } };
    const manda = async () => { const t = tx.value.trim(); if (t && await vai(t)) { tx.value = ""; cresce(); tx.focus(); } };
    tx.oninput = cresce; tx.onkeydown = (ev) => { if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); manda(); } };
    fi.onchange = async () => { const l = [...fi.files].slice(0, 6); fi.value = ""; for (const f of l) { let u; try { u = await reduz(f); } catch (er) { o.erro(er.message ? er : new Error("Não deu para ler esta foto.")); continue; } if (!(await vai("", u))) break; } };
    const e = h("section.lp-conv", ls, h("div.lp-in", h("button.lp-ib", { type: "button", "aria-label": "Mandar foto", title: "Mandar foto", onclick: () => fi.click() }, sv(IC.cam)), tx, h("button.lp-ib.vai", { type: "button", "aria-label": "Enviar", title: "Enviar", onclick: manda }, sv(IC.manda)), fi));
    e.pinta = pinta; pinta(); requestAnimationFrame(fim); return e;
  }
  root.SMLabPecas = { h, sv, arcada, cores, bola, trabalhos, conversa, reduz, numeros, dente };
})(typeof self !== "undefined" ? self : globalThis);
