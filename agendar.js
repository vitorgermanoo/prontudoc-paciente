// Prontudoc · site do paciente (R9.22). Textos do servidor entram sempre como texto (textContent), nunca como HTML.
(() => {
  "use strict";
  const SERVIDOR = "https://ysztktjvkdbskpsosfjp.supabase.co/functions/v1/prontudoc/site";
  const q = new URLSearchParams(location.search), DEMO = q.has("demo"), DOSITE = q.has("site"), // R9.73: aberta por dentro do site da clínica, sem nada do Prontudoc
     app = document.getElementById("app");
  const el = (t, c, tx, at) => { const e = document.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; for (const k in at || {}) e.setAttribute(k, at[k]); return e; };
  const TR = { cal: "M7 3v4M17 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z", chat: "M4 5h16v11H9l-5 4V5Z", pino: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z", fone: "M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z", rel: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", vol: "m15 5-7 7 7 7", ir: "m9 5 7 7-7 7", al: "M12 8v5M12 16.5h.01M12 3l9.5 17h-19L12 3Z", ok: "m6 12.5 4 4 8-9", sair: "M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M4 12h11M11 8l4 4-4 4", boca: "M4 9.500C6.500 7.500 9 7 12 8c3-1 5.500-.500 8 1.500-1 5-4 7.500-8 7.500s-7-2.500-8-7.500ZM4 9.500c5 2 11 2 16 0", lista: "M9 4h6v3H9zM9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M8.5 12h7M8.5 16h5", plano: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z" };
  const svg = (k, n) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); for (const [a, v] of Object.entries({ viewBox: "0 0 24 24", width: n || 22, height: n || 22, fill: "none", stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) s.setAttribute(a, v); p.setAttribute("d", TR[k]); s.appendChild(p); return s; };
  const bt = (tx, c, fn, ic) => { const b = el("button", "bt " + (c || ""), null, { type: "button" }); if (ic) b.append(svg(ic)); b.append(tx); b.onclick = fn; return b; };
  const lk = (tx, url, ic, c) => { const a = el("a", c || "bt", null, { href: url, target: "_blank", rel: "noopener noreferrer" }); if (c === "at") { const s = el("span"); s.append(svg(ic)); a.append(s, tx); } else { if (ic) a.append(svg(ic)); a.append(tx); } return a; };
  const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"], SEM = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const dt = (d) => new Date(d + "T12:00:00"), porExtenso = (d) => `${SEM[dt(d).getDay()]}, ${dt(d).getDate()} de ${MES[dt(d).getMonth()]}`;
  let slug = (q.get("c") || "").toLowerCase(), T = ""; // T = senha da visita à área do paciente (30 minutos); fica só nesta aba
  try { T = (!DEMO && sessionStorage.getItem("pd-area")) || ""; } catch (e) { /* navegação privada */ }
  // R9.86: quem entra pela clínica (link com ?c=) vê as cores dela; quem entra pelo Prontudoc vê o rainbow, e continua nele
  const RB = !DEMO && (!slug || q.has("pd")) || q.get("demo") === "pd"; if (RB) document.documentElement.classList.add("rb");
  const guardaT = (t) => { T = t; if (DEMO) return; try { t ? sessionStorage.setItem("pd-area", t) : sessionStorage.removeItem("pd-area"); } catch (e) { /* navegação privada */ } };
  let P = null, S = {}, uma = 0; // P = página da clínica; S = o que o paciente escolheu
  const KEY = () => "pd-site:" + slug, meus = () => { try { return JSON.parse(localStorage.getItem(KEY()) || "[]"); } catch (e) { return []; } }, guarda = (l) => { try { localStorage.setItem(KEY(), JSON.stringify(l.slice(-5))); } catch (e) { /* navegação privada */ } };
  let demoMinha = null;

  async function pedir(corpo, p) {
    if (DEMO) return demo(corpo);
    const url = corpo ? SERVIDOR : SERVIDOR + "?c=" + encodeURIComponent(slug) + (p ? "&p=" + encodeURIComponent(p) : "");
    let r, j; try { r = await fetch(url, corpo ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ c: slug }, corpo)) } : undefined); j = await r.json(); } catch (e) { throw new Error("Sem conexão agora. Confira a internet e tente de novo."); }
    if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo agora. Tente de novo."), { status: r.status }); return j;
  }
  // "Ver como fica" da Agenda: mesma página, com os horários de verdade da clínica, sem enviar nada
  async function demo(c) {
    if (!c) { let d = null; try { d = JSON.parse(localStorage.getItem("pd.site.demo") || "null"); } catch (e) { d = null; } if (!d) d = exemplo(); return Object.assign(d, { minha: demoMinha }); }
    await new Promise((f) => setTimeout(f, 500)); if (c.acao === "entrar") return Object.assign(areaDemo(), c.nome ? { nome: c.nome.trim().split(/\s+/)[0] } : {}); if (c.acao === "desmarcar") demoMinha = null; if (["marcar", "remarcar"].includes(c.acao)) demoMinha = { id: "demo", dia: c.dia, inicio: c.inicio, vale: true };
    return { ok: true, id: "demo", dia: c.dia || S.minha.dia, inicio: c.inicio || S.minha.inicio };
  }
  // aberta direto pelo link (?demo=1), sem a Agenda: clínica inventada. ?demo=hof mostra uma clínica com harmonização e sem aparelho
  function exemplo() {
    const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); }, hof = q.get("demo") === "hof";
    const dias = []; for (let n = 1; n < 22; n++) { const d = iso(n); if (dt(d).getDay() % 6) dias.push({ dia: d, vagas: ["08:00", "09:00", "10:30", "13:00", "14:30", "16:00", "17:30"].filter((x, i) => (i + n) % 4) }); }
    const mot = [["avaliacao", "Primeira consulta"], ["limpeza", "Limpeza"], ["dor", "Dor ou urgência"], ["retorno", "Continuar tratamento"], ["orto", "Aparelho"], ["estetica", "Estética"], ["protese", "Implante ou prótese"], ["outro", "Outro assunto"]];
    return { exemplo: true, area: true, clinica: "Clínica Sorriso", cor: hof ? "#8A5A6B" : "#1E8E63", endereco: "Rua das Flores, 120 · São Paulo/SP", telefone: "(11) 90000-0000", horario: "Atendimento: seg a sex, 08:00 às 18:00.", motivos: mot.filter((m) => !hof || m[0] !== "orto"), hof, alertaDor: "Se tiver inchaço no rosto, febre, dificuldade para respirar ou engolir, ou sangramento que não para, procure um pronto-socorro agora.", duracao: 30, dentistas: [], hoje: iso(0), dias, porDent: {} };
  }
  // paciente inventado da demonstração
  function areaDemo() {
    const cons = demoMinha ? [{ dia: demoMinha.dia, inicio: demoMinha.inicio, dent: "", muda: true }] : [];
    return { t: "demo", prop: [{ emb: "" }], c: slug, nome: "Mariana", fone: true, consultas: cons, plano: { l: "pt", cor: P.cor || "#1E8E63", em: P.hoje, val: P.dias[P.dias.length - 1].dia, c: { n: P.clinica, d: "", e: P.endereco || "", t: P.telefone || "" }, tot: 3130, ds: 130, pago: 950,
      f: [["Primeiro: aliviar a dor e tratar infecções", "", [["36", "Tratamento de canal", 850, 1, "E"]]], ["Saúde da gengiva", "", [["", "Limpeza", 180, 1, ""]]], ["Restaurações", "", [["26", "Restauração em resina (MO)", 250, 0, "R:MO"], ["15", "Restauração em resina (O)", 250, 0, "R:O"]]], ["Reabilitação", "", [["36", "Coroa de porcelana", 1600, 0, "C"]]]] } };
  }
  function cores(hex) {
    if (RB) hex = "#4654B8"; if (!/^#[0-9a-f]{6}$/i.test(hex || "")) hex = "#3E7096"; let c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const lum = (v) => { const [r, g, b] = v.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    while (1.05 / (lum(c) + 0.05) < 5) c = c.map((x) => Math.floor(x * 0.94)); // texto branco no botão e texto colorido no claro sempre legíveis
    document.documentElement.style.setProperty("--c", `rgb(${c.join(",")})`);
  }
  const iniciais = (n) => String(n || "?").replace(/^(dra?|prof)\.? /i, "").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  function marca(cl, k) { k = k || P; const m = el("div", cl); if (/^data:image\/(png|webp|jpeg);base64,/.test(k.logo || "")) m.append(el("img", "", null, { src: k.logo, alt: k.clinica })); else m.append(el("b", "", iniciais(k.clinica))); return m; }
  const aviso = (t, ruim) => { const a = el("div", "aviso" + (ruim ? " ruim" : ""), null, ruim ? { role: "alert" } : {}); a.append(svg("al", 20), el("span", "", t)); return a; };
  function tela(...x) { const p = el("section", "passo"); p.append(...x.filter(Boolean)); app.replaceChildren(p); scrollTo(0, 0); const h = p.querySelector("h1,h2"); if (h && uma++) { h.tabIndex = -1; h.style.outline = "none"; h.focus({ preventScroll: true }); } return p; }
  function topo(pct, voltar) { const t = el("div", "topo"), v = el("button", "vol", null, { type: "button", "aria-label": "Voltar" }), b = el("div", "barra", null, { role: "progressbar", "aria-label": "Andamento", "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100 }), i = el("i"); v.append(svg("vol")); v.onclick = voltar; i.style.width = pct + "%"; b.append(i); t.append(v, b, marca("mini")); return t; }
  const faltam = (d) => Math.round((dt(d) - dt(P.hoje)) / 864e5), quando = (d) => ["hoje", "amanhã"][faltam(d)] || `${SEM[dt(d).getDay()]}, ${dt(d).getDate()}/${String(dt(d).getMonth() + 1).padStart(2, "0")}`;
  /** O que o paciente já escolheu, sempre à vista. */
  function trilha() { const t = [S.motivoT, nomeUn(S.un), S.dentT].filter(Boolean); if (!t.length) return null; const d = el("div", "tri"); d.append(...t.map((x) => el("span", "", x))); return d; }
  const fila = (l) => { l.forEach((b, i) => b.style.setProperty("--i", i)); return l; };
  const tit = (t, s) => [el("h1", "tit", t), s ? el("p", "sub", s) : null];
  function cartao(d, h, linhas) { const r = el("div", "res"), x = el("div", "dt"), t = el("div"); x.append(el("b", "", String(dt(d).getDate())), el("small", "", MES[dt(d).getMonth()].slice(0, 3))); t.append(el("h3", "", `${SEM[dt(d).getDay()].replace(/^./, (l) => l.toUpperCase())}, às ${h}`)); for (const l of linhas.filter(Boolean)) t.append(el("p", "", l)); r.append(x, t); return r; }

  /** R9.47: a clínica escolhida (endereço, dentistas e horários dela); com uma clínica só, é a própria página. */
  const uns = () => P.unidades || [], V = () => uns().find((u) => u.id === S.un) || P, nomeUn = (id) => (uns().find((u) => u.id === id) || {}).nome || "";
  const zapDe = () => { const n = String(P.telefone || "").split(/[·\/,;|]| e /)[0].replace(/\D/g, ""); return n && (n.length > 11 ? n : "55" + n); };
  /** Abre a conversa com a clínica no WhatsApp. */
  function falar(c) { const a = lk("Falar com a clínica", "https://wa.me/" + zapDe(), "chat", c); if (P.exemplo) a.onclick = (e) => { e.preventDefault(); if (!document.querySelector(".aviso.z")) { const v = aviso("Aqui abre o WhatsApp da clínica. Nesta demonstração o número é inventado."); v.classList.add("z"); a.parentNode.after(v); } }; return a; }
  function inicio() {
    S = { minha: S.minha, eu: S.eu, tel: S.tel }; const c = el("header", "capa"); c.append(marca("logo"), el("h1", "", P.clinica), el("p", "", "Marque sua consulta em menos de um minuto."));
    const pr = (uns().length ? uns() : [P]).flatMap((u) => ((u.dias || [])[0] ? [u.dias[0].dia + " " + u.dias[0].vagas[0]] : [])).sort()[0]; if (pr) { const l = el("div", "livre"); l.append(el("i"), "Próximo horário: " + quando(pr.slice(0, 10)) + ", " + pr.slice(11)); c.append(l); }
    const at = el("div", "atalhos"), zap = zapDe();
    const mi = S.minha && S.minha.vale && S.minha.dia >= P.hoje ? S.minha : null;
    if (P.endereco && !uns().length) at.append(lk("Como chegar", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(P.clinica + " " + P.endereco), "pino", "at"));
    if (zapDe()) at.append(falar("at"));
    const d = el("div", "dados"), li = (ic, t) => { if (!t) return; const l = el("div"); l.append(svg(ic, 20), el("span", "", t)); d.append(l); };
    li("rel", P.horario); if (uns().length) for (const u of uns()) li("pino", [u.nome, u.endereco].filter(Boolean).join(" · ")); else li("pino", P.endereco); if (zap) { const l = el("div"), f = el("a", "", P.telefone, { href: "tel:+" + zap }); f.style.color = "inherit"; l.append(svg("fone", 20), f); d.append(l); } li("ok", P.cnpj); if ((P.convenios || []).length) li("plano", "Atende: " + P.convenios.join(", ") + " e particular.");
    let m = null; if (mi) { m = el("div"); m.append(cartao(mi.dia, mi.inicio, ["Sua próxima consulta", nomeUn(mi.un)]), bt("Mudar, confirmar ou desmarcar", "", minha)); }
    const sa = P.semAtendimento || []; if (sa.length) { const x = el("div"), t = el("div"); t.append(el("b", "", "Sem atendimento"), ...sa.slice(0, 4).map((y) => el("p", "", y))); x.append(svg("cal", 20), t); d.append(x); }
    tela(c, m, bt(mi ? "Marcar outra consulta" : "Marcar consulta", "p", quero, "cal"), P.area ? bt("Ver meu tratamento", "", area, "lista") : null, at, d); if (m) m.style.marginBottom = "10px";
  }
  // [traço, preenchido claro]: dente com lupa, dente com a seta de volta, dois balões de conversa
  const DENTE = "M20 9c-7 0-12 5-12 12.5 0 6 2.5 9.5 3.5 15C12.7 43 13.5 54 18 54c5.5 0 3-15.5 8.5-15.5S29.5 54 35 54c4.5 0 5.3-11 6.5-17.5 1-5.5 3.5-9 3.5-15C45 14 40 9 33 9c-3 0-4.3 1.7-6.5 1.7S23 9 20 9Z";
  const DES = {
    avaliacao: [[DENTE, 1], ["M57 41a10.5 10.5 0 1 1-21 0 10.5 10.5 0 0 1 21 0Z", 2], ["m54 48.5 7 7.5"], ["M52 8v9M47.5 12.5h9"]],
    retorno: [[DENTE, 1, "translate(14.8 12.6) scale(.65)", 5.2], ["M60 33A28 28 0 1 1 51 12.5"], ["M52 1.5v12H40"]],
    outro: [["M12 8h28a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H22l-9 8v-8h-1a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z", 1], ["M53 24a6 6 0 0 1 5 6v14a6 6 0 0 1-6 6h-1v8l-9-8H31a6 6 0 0 1-5-3"], ["M17 21h.01M26 21h.01M35 21h.01"]]
  };
  function desenho(id) {
    const N = "http://www.w3.org/2000/svg", c = el("i", "il", null, { "aria-hidden": "true" }), s = document.createElementNS(N, "svg"); s.setAttribute("viewBox", "0 0 64 64");
    for (const [d, f, tr, lar] of DES[id]) { const p = document.createElementNS(N, "path"); p.setAttribute("d", d); if (f) p.setAttribute("class", "f" + f); if (tr) { p.setAttribute("transform", tr); p.setAttribute("stroke-width", lar); } s.append(p); } c.append(s); return c;
  }
  function motivo() {
    // R9.44: consulta e tratamento em cima, fotos no meio, "outro" no fim. Estes três levam ícone (cartão menor); os outros, foto.
    const cima = el("div", "mot mi"), g = el("div", "mot"), fim = el("div", "mot mi"), lugar = { avaliacao: -2, retorno: -1, outro: 1 };
    for (const [id, nome] of [...P.motivos].sort((a, b) => (lugar[a[0]] || 0) - (lugar[b[0]] || 0))) { const b = el("button", "mo" + (lugar[id] ? " ic" : ""), null, { type: "button" }); b.append(lugar[id] ? desenho(id) : el("img", "", null, { src: "img/m-" + (id === "estetica" && P.hof ? "hof" : id) + ".webp", alt: "", width: 560, height: 400 }), el("span", "", nome)); b.onclick = () => { S.motivo = id; S.motivoT = nome; clinica(); }; (!lugar[id] ? g : lugar[id] < 0 ? cima : fim).append(b); }
    tela(topo(40, () => (S.quero ? inicio() : area())), ...tit(S.oi ? S.oi + ", o que você precisa?" : "O que você precisa?", "Escolha a opção mais parecida."), ...[cima, g, fim].filter((x) => x.firstChild)); fila([...app.querySelectorAll(".mo")]);
  }
  function clinica() {
    if (uns().length < 2) return dentista(); S.un = ""; S.dent = ""; S.dia = "";
    tela(topo(50, motivo), S.motivo === "dor" ? aviso(P.alertaDor, true) : null, ...tit("Em qual clínica?"), trilha(), ...uns().map((u) => { const b = el("button", "de", null, { type: "button" }), s = el("span"), t = el("div"); s.append(svg("pino")); t.append(u.nome); if (u.endereco) t.append(el("small", "", u.endereco)); b.append(s, t); b.onclick = () => { S.un = u.id; dentista(); }; return b; }));
  }
  const antesDoDentista = () => (uns().length > 1 ? clinica() : motivo());
  const antesDoDia = () => (S.mudar ? (S.minha.area ? area() : minha()) : (V().dentistas || []).length > 1 ? dentista() : antesDoDentista());
  function dentista() {
    if ((V().dentistas || []).length < 2) return dia();
    const l = [{ id: "", nome: "Primeiro horário livre" }].concat(V().dentistas).map((d) => { const b = el("button", "de", null, { type: "button" }), s = el("span"); if (d.id) s.textContent = iniciais(d.nome); else s.append(svg("rel")); b.append(s, d.nome); b.onclick = () => { S.dent = d.id; S.dentT = d.id ? d.nome : ""; S.dia = ""; dia(); }; return b; });
    tela(topo(60, antesDoDentista), S.motivo === "dor" ? aviso(P.alertaDor, true) : null, ...tit("Com quem você quer passar?"), trilha(), ...fila(l));
  }
  function dia(msg) {
    const lista = (S.dent && V().porDent[S.dent]) || V().dias || [], livre = new Map(lista.map((d) => [d.dia, d.vagas]));
    if (!lista.length) return tela(topo(70, antesDoDia), ...tit("Sem horários livres agora", zapDe() ? "Chame a clínica no WhatsApp para ver um encaixe." : "Tente de novo mais tarde."), zapDe() ? falar("bt p") : null);
    const cx = el("div", "cx"), hs = el("div"), meses = [...new Set(lista.map((d) => d.dia.slice(0, 7)))]; if (!livre.has(S.dia)) S.dia = lista[0].dia; let mi = meses.indexOf(S.dia.slice(0, 7));
    const horas = () => {
      hs.replaceChildren(); const v = livre.get(S.dia) || []; const t = el("h3", "", porExtenso(S.dia).replace(/^./, (l) => l.toUpperCase())); t.style.cssText = "margin-top:22px;font-size:18px"; hs.append(t);
      for (const [n, f] of [["Manhã", (h) => h < "12:00"], ["Tarde", (h) => h >= "12:00" && h < "18:00"], ["Noite", (h) => h >= "18:00"]]) { const k = v.filter(f); if (!k.length) continue; const p = el("div", "per"), g = el("div", "hs"); for (const h of k) { const b = el("button", "", h, { type: "button" }); b.onclick = () => { S.hora = h; S.mudar ? confirmaMudar() : dados(); }; g.append(b); } p.append(el("h3", "", n), g); hs.append(p); }
    };
    const cal = (foco) => {
      const [y, m] = meses[mi].split("-").map(Number), ms = el("div", "ms"), g = el("div", "cal"), nav = (ic, n, r) => { const b = el("button", "", null, { type: "button", "aria-label": r }); b.append(svg(ic, 20)); b.disabled = !meses[mi + n]; b.onclick = () => { mi += n; cal(); }; return b; };
      ms.append(nav("vol", -1, "Mês anterior"), el("span", "", MES[m - 1] + " " + y), nav("ir", 1, "Próximo mês")); for (const s of ["D", "S", "T", "Q", "Q", "S", "S"]) g.append(el("small", "", s, { "aria-hidden": "true" }));
      for (let i = 0; i < new Date(y, m - 1, 1).getDay(); i++) g.append(el("span"));
      for (let n = 1; n <= new Date(y, m, 0).getDate(); n++) { const d = `${y}-${String(m).padStart(2, "0")}-${String(n).padStart(2, "0")}`, t = livre.has(d), b = el("button", (t ? "tem" : "") + (d === S.dia ? " on" : ""), String(n), { type: "button", "aria-label": porExtenso(d) + (t ? "" : ", sem horário"), "aria-pressed": String(d === S.dia) }); b.disabled = !t; b.onclick = () => { S.dia = d; cal(true); horas(); hs.scrollIntoView({ behavior: "smooth", block: "nearest" }); }; g.append(b); }
      cx.replaceChildren(ms, g); if (foco) cx.querySelector(".on").focus({ preventScroll: true });
    };
    const p0 = lista[0], rap = el("button", "rap", null, { type: "button" }), rt = el("div"); rt.append(el("small", "", "Primeiro horário livre"), el("b", "", quando(p0.dia).replace(/^./, (l) => l.toUpperCase()) + ", às " + p0.vagas[0])); rap.append(svg("rel", 26), rt, svg("ir", 20)); rap.onclick = () => { S.dia = p0.dia; S.hora = p0.vagas[0]; S.mudar ? confirmaMudar() : dados(); };
    cal(); horas(); tela(topo(70, antesDoDia), msg ? aviso(msg, true) : null, !S.mudar && S.motivo === "dor" && uns().length < 2 && (V().dentistas || []).length < 2 ? aviso(P.alertaDor, true) : null, ...tit(S.mudar ? "Para quando você quer mudar?" : "Escolha o dia e o horário"), S.mudar ? null : trilha(), rap, cx, hs);
  }
  const campo = (r, at, tag) => { const l = el("label", "f"), i = el(tag || "input", "", null, at); l.append(el("span", "", r), i); return [l, i]; };
  /** Caixa de aceite com o link da política. */
  const aceite = (antes, fim) => { const l = el("label", "ac"), c = el("input", "", null, { type: "checkbox" }), s = el("span", "", antes), a = el("a", "", "Política de Privacidade", { href: "legal.html#paciente", target: "_blank", rel: "noopener" }); s.append(a, fim); l.append(c, s); return [l, c]; };
  /** Celular e autorização: só para quem ainda não tem ficha (ou tem ficha sem telefone). */
  function contato() {
    const f = el("form"), [lt, tel] = campo("Celular com DDD", { type: "tel", autocomplete: "tel-national", inputmode: "tel", maxlength: 16, placeholder: "(11) 90000-0000" }), b = bt("Continuar", "p"); b.type = "submit"; f.noValidate = true;
    tel.oninput = () => { const d = so(tel.value).replace(/^55(?=\d{10})/, "").slice(0, 11); tel.value = d.length < 3 ? d : `(${d.slice(0, 2)}) ` + (d.length < 7 ? d.slice(2) : d.slice(2, d.length - 4) + "-" + d.slice(-4)); }; tel.value = S.tel || "";
    const isca = el("input", "isca", null, { tabindex: "-1", autocomplete: "off", "aria-hidden": "true", name: "site" }), [ac, ck] = aceite("Autorizo " + P.clinica + " a usar meus dados para este atendimento e para me lembrar da consulta, como explica a ", ".");
    f.append(lt, isca, ac, b); f.onsubmit = (e) => { e.preventDefault(); enviar(b, f, async () => { if (so(tel.value).length < 10) { tel.focus(); throw new Error("Confira o celular com DDD."); } if (!ck.checked) { ck.focus(); throw new Error("Marque a autorização para continuar."); } S.tel = tel.value; S.isca = isca.value; S.aceite = true; motivo(); }); };
    tela(topo(30, () => (S.novo ? entrar() : S.quero ? inicio() : area())), ...(S.novo ? tit("Primeira vez aqui?", "Não achamos uma ficha com esses dados. Deixe o seu celular e siga com a marcação.") : tit("Falta o seu celular", "É por ele que a clínica avisa você.")), f, S.novo ? bt("Já sou paciente: conferir os dados", "sutil", () => entrar()) : null);
  }
  /** Envia uma vez só: o botão trava enquanto espera, e o erro aparece perto dele. */
  async function enviar(b, onde, fn) { const t = b.textContent; onde.querySelectorAll(".aviso.ruim.e").forEach((x) => x.remove()); b.disabled = true; b.textContent = "Só um instante…"; try { await fn(); } catch (e) { if (e.status === 401) { guardaT(""); return entrar(e.message); } if (e.status === 409) { try { await abrir(); } catch (x) { /* mostra o erro mesmo assim */ } if (S.dia && b.isConnected) return dia(e.message); } const a = aviso(e.message, true); a.classList.add("e"); b.before(a); a.scrollIntoView({ block: "nearest", behavior: "smooth" }); b.disabled = false; b.textContent = t; } }
  function dados() {
    const x = el("div"), [lo, obs] = campo("Quer contar algo? (opcional)", { maxlength: 120, rows: 2 }, "textarea"), b = bt("Confirmar consulta", "p", () => enviar(b, x, async () => {
      S.obs = obs.value.trim(); const r = await pedir(Object.assign({ acao: "marcar", motivo: S.motivo, un: S.un || "", dent: S.dent || "", dia: S.dia, inicio: S.hora, obs: S.obs, telefone: S.tel || "", aceite: S.aceite, site: S.isca || "" }, S.novo || { t: T })); lembrar(r, S.un); pronto("Consulta marcada!", "A clínica já recebeu. Até lá!");
    })); obs.value = S.obs || ""; x.append(lo, b, bt("Escolher outro horário", "sutil", () => dia())); tela(topo(90, () => dia()), ...tit("Confirma?"), foto(cartao(S.dia, S.hora, [S.motivoT, nomeUn(S.un), S.dentT])), x);
  }
  /** A foto do que ele escolheu em cima do cartão (as opções com ícone não têm foto). */
  function foto(r) { r.classList.add("f"); if (!DES[S.motivo]) r.prepend(el("img", "", null, { src: "img/m-" + (S.motivo === "estetica" && P.hof ? "hof" : S.motivo) + ".webp", alt: "" })); return r; }
  function festa() { const f = el("div", "fes", null, { "aria-hidden": "true" }), cor = ["var(--c)", "color-mix(in srgb,var(--c) 45%,#fff)", "#f2c14e", "#ef8fa3"]; for (let i = 0; i < 26; i++) { const p = el("i"), a = (i / 26) * 6.283, d = 90 + (i * 37) % 80; p.style.cssText = `background:${cor[i % 4]};--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d * .8 + 50)}px;--r:${(i * 97) % 720}deg`; f.append(p); } return f; }
  function lembrar(r, un) { S.minha = { id: r.id, dia: r.dia, inicio: r.inicio, un: un || "", vale: true }; if (!DEMO) guarda(meus().filter((x) => x !== S.antigo && x !== r.id).concat(r.id)); }
  const linkMeu = () => location.origin + location.pathname + "?c=" + slug + "&p=" + S.minha.id;
  function pronto(t, s) {
    const f = el("div", "fim"), o = el("div", "ok"); o.append(svg("ok", 46)); f.append(festa(), o, el("h2", "tit", t), el("p", "sub", s)); { const n = faltam(S.minha.dia); f.append(el("span", "conta", n < 1 ? "É hoje!" : n < 2 ? "É amanhã!" : "Faltam " + n + " dias")); } const m = S.minha, end = (uns().find((u) => u.id === m.un) || P).endereco || "", h = (x) => x.replace(":", "") + "00", d = m.dia.replace(/-/g, ""), [a, b] = m.inicio.split(":").map(Number), n = a * 60 + b + (P.duracao || 30), fim = String(Math.floor(n / 60) % 24).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
    const cp = bt("Copiar o link da minha consulta", "", async () => { try { await navigator.clipboard.writeText(linkMeu()); cp.lastChild.textContent = "Link copiado"; } catch (e) { prompt("Copie o link:", linkMeu()); } });
    const lim = (x) => String(x || "").replace(/([\\;,])/g, "\\$1").replace(/\s+/g, " "), ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Agenda//PT", "BEGIN:VEVENT", "UID:" + (m.id || d + h(m.inicio)) + "@consulta", `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${d}T${h(m.inicio)}`, `DTEND:${d}T${h(fim)}`, "SUMMARY:" + lim("Dentista · " + P.clinica), "LOCATION:" + lim(end), "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Consulta amanhã", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const apple = lk("Salvar em outro calendário", "data:text/calendar;charset=utf-8," + encodeURIComponent(ics), "cal"); apple.download = "consulta.ics"; apple.removeAttribute("target");
    tela(f, cartao(m.dia, m.inicio, [nomeUn(m.un) || P.clinica, end]), lk("Salvar no Google Agenda", "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: "Dentista · " + P.clinica, dates: `${d}T${h(m.inicio)}/${d}T${h(fim)}`, location: end }), "cal"), apple, cp, bt("Voltar ao início", "sutil", recarregar));
  }
  // a consulta marcada neste aparelho tem código; a que vem da área é achada pelo dia e hora dentro da ficha do paciente
  const qual = (m) => (m.area ? { t: T, de_dia: m.dia, de_inicio: m.inicio } : { p: m.id });
  function minha() {
    S.mudar = false; const m = S.minha, x = el("div"), c = bt("Confirmar presença", "p", () => enviar(c, x, async () => { await pedir(Object.assign({ acao: "confirmar" }, qual(m))); c.textContent = "Presença confirmada"; }), "ok");
    x.append(c, bt("Mudar o dia ou o horário", "", () => { S.mudar = true; S.un = S.minha.un || ""; S.dent = ""; S.dia = ""; dia(); }, "cal"), bt("Desmarcar", "sutil fora", desmarcar)); tela(topo(100, inicio), ...tit("Sua consulta"), cartao(m.dia, m.inicio, [nomeUn(m.un) || P.clinica]), x);
  }
  function confirmaMudar() {
    const m = S.minha, x = el("div"), b = bt("Confirmar a mudança", "p", () => enviar(b, x, async () => { S.antigo = m.id; const r = await pedir(Object.assign({ acao: "remarcar", dia: S.dia, inicio: S.hora }, qual(m))); lembrar(r, m.un); S.mudar = false; pronto("Consulta mudou!", "A clínica já recebeu o novo horário."); })); x.append(b, bt("Escolher outro", "sutil", () => dia()));
    tela(topo(85, () => dia()), ...tit("Novo horário", `Antes: ${porExtenso(m.dia)}, às ${m.inicio}.`), cartao(S.dia, S.hora, [P.clinica]), x);
  }
  function desmarcar() {
    const m = S.minha, x = el("div"), [l, o] = campo("Quer contar o motivo? (opcional)", { maxlength: 120, rows: 3 }, "textarea"), b = bt("Sim, desmarcar", "fora", () => enviar(b, x, async () => { await pedir(Object.assign({ acao: "desmarcar", obs: o.value }, qual(m))); if (!DEMO) guarda(meus().filter((i) => i !== m.id)); S.minha = null; tela(...tit("Consulta desmarcada", "Obrigado por avisar. Quando quiser, é só marcar de novo."), bt("Marcar outro dia", "p", quero, "cal"), bt("Voltar ao início", "sutil", recarregar)); }));
    x.append(l, bt("Prefiro só mudar o dia", "p", () => { S.mudar = true; S.un = S.minha.un || ""; S.dent = ""; S.dia = ""; dia(); }, "cal"), b); tela(topo(100, m.area ? area : minha), ...tit("Desmarcar a consulta?"), cartao(m.dia, m.inicio, [P.clinica]), x);
  }
  // ------------------------------------------------------------ R9.45 · área do paciente; R9.47: marcar e ver o tratamento começam igual, com nome, CPF e nascimento
  const so = (t) => t.replace(/\D/g, "");
  const cpfOk = (c) => /^\d{11}$/.test(c) && !/^(\d)\1+$/.test(c) && [9, 10].every((n) => { let s = 0; for (let i = 0; i < n; i++) s += c[i] * (n + 1 - i); return ((s * 10) % 11) % 10 === +c[n]; });
  /** Marcar consulta: quem já entrou nesta visita não digita de novo. */
  function quero() { S = { minha: S.minha, eu: S.eu, tel: S.tel, quero: true }; area(); }
  function entrar(msg) {
    const f = el("form"), [lm, nome] = campo("Nome completo", { autocomplete: "name", maxlength: 80, placeholder: "Nome e sobrenome" }), [lc, cpf] = campo("CPF", { inputmode: "numeric", autocomplete: "off", maxlength: 14, placeholder: "000.000.000-00" }), [ln, nasc] = campo("Data de nascimento", { inputmode: "numeric", autocomplete: "bday", maxlength: 10, placeholder: "dd/mm/aaaa" }), b = bt(S.quero ? "Continuar" : "Entrar", "p");
    cpf.oninput = () => { cpf.value = so(cpf.value).slice(0, 11).replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2").replace(/(\.\d{3})(\d{1,2})$/, "$1-$2"); if (so(cpf.value).length === 11 && !nasc.value) nasc.focus(); };
    nasc.oninput = () => { nasc.value = so(nasc.value).slice(0, 8).replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2"); };
    if (S.eu) { nome.value = S.eu.nome; cpf.value = S.eu.cpf; cpf.oninput(); nasc.value = S.eu.nasc.split("-").reverse().join("/"); }
    const [ac, ck] = aceite("Li a ", " e aceito usar estes dados para achar a minha ficha."); ck.checked = !!S.eu;
    b.type = "submit"; f.noValidate = true; f.append(lm, lc, ln, ac, b);
    f.onsubmit = (e) => { e.preventDefault(); enviar(b, f, async () => {
      if (!/\S{2,}\s+\S/.test(nome.value.trim())) { nome.focus(); throw new Error("Escreva o nome e o sobrenome."); }
      if (!cpfOk(so(cpf.value))) { cpf.focus(); throw new Error("Confira o CPF."); } const [d, m, a] = nasc.value.split("/"), iso = `${a}-${m}-${d}`, x = new Date(iso + "T12:00:00");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || isNaN(x) || x.getDate() !== +d || +a < 1900 || x > new Date()) { nasc.focus(); throw new Error("Confira a data de nascimento: dia, mês e ano."); }
      if (!ck.checked) { ck.focus(); throw new Error("Marque o aceite para continuar."); }
      S.eu = { nome: nome.value.trim(), cpf: so(cpf.value), nasc: iso }; dono = S.eu; S.novo = null;
      const vai = async (c) => { let r; try { r = await pedir(Object.assign({ acao: "entrar" }, S.eu, { c })); } catch (er) { if (er.status !== 404 || !S.quero || !P) throw er; S.novo = S.eu; return contato(); } if (r.clinicas) return escolher(r.clinicas, vai); await chegou(r); }; await vai(slug);
    }); };
    if (S.quero) return tela(P ? topo(15, inicio) : null, ...tit("Quem vai ser atendido?", "Com estes dados a clínica encontra a sua ficha."), msg ? aviso(msg, true) : null, f, el("p", "peq", "Seus dados viajam protegidos e o CPF não fica guardado aqui."), P && zapDe() ? falar("bt sutil") : null);
    // R9.87: entrada de "Seu tratamento": marca bem pequena no alto, o título e um cartão com os três dados, sem senha e sem convite
    const en = el("div", "en"), al = el("div", "en-al"), cx = el("div", "en-cx"); al.append(el("h1", "", "Seu tratamento"), el("p", "", "Entre com os mesmos dados da sua ficha na clínica."));
    const li = el("ul", "en-li"); for (const [i, t] of [["lista", "O seu plano, etapa por etapa"], ["cal", "As próximas consultas"], ["ok", "O que já foi feito e pago"]]) { const l = el("li"); l.append(svg(i, 20), t); li.append(l); } al.append(li); cx.append(...[msg ? aviso(msg, true) : null, f, el("p", "peq", "Sem senha. Seus dados viajam protegidos e o CPF não fica guardado aqui.")].filter(Boolean));
    en.append(al, cx); const bs = el("div", "en-pe"); if (P && !P.semSite) bs.append(bt("Voltar", "sutil", inicio)); if (P && zapDe()) bs.append(falar("bt sutil")); if (bs.firstChild) en.append(bs); tela(assina(), en);
  }
  /** Quem assina a página, bem pequeno no alto: a clínica do link ou o Prontudoc. */
  function assina() { const m = el("div", "en-mk"); if (P) m.append(marca("mini"), el("b", "", P.clinica)); else m.append(el("img", "", null, { src: "img/app-192.png", alt: "" }), el("b", "", "Prontudoc")); return m; }
  // o mesmo paciente em mais de uma clínica: só pergunta a quem entra pelo Prontudoc; pelo link da clínica já vai direto na dela
  function escolher(l, vai) {
    const en = el("div", "en um"), al = el("div", "en-al"), cx = el("div", "en-cx"); al.append(el("h1", "", "Qual clínica?"), el("p", "", "Escolha de qual clínica você quer ver o plano de tratamento."));
    cx.append(...fila(l.map((x) => { const b = el("button", "de", null, { type: "button" }); b.append(marca("mini", { logo: x.logo, clinica: x.nome }), el("b", "", x.nome), svg("ir", 18)); b.onclick = async () => { b.disabled = true; try { await vai(x.c); } catch (e) { entrar(e.message); } }; return b; })));
    en.append(al, cx); tela(assina(), en);
  }
  async function chegou(r) { guardaT(r.t); if (r.pag) { slug = r.c; P = r.pag; cores(P.cor); } else if (r.c !== slug || !P) { slug = r.c; P = await pedir(); cores(P.cor); } if (!S.quero) return mostrarArea(r); S.oi = r.nome; if (S.hora) return dados(); /* a visita venceu no meio: volta para onde estava */ r.fone ? motivo() : contato(); }
  async function area() { if (!T) return entrar(); try { await chegou(await pedir({ acao: "entrar", t: T })); } catch (e) { if (e.status === 401) { guardaT(""); return entrar(); } entrar(e.message); } }
  const endereco = () => location.pathname + (DEMO ? location.search : "?c=" + slug + (DOSITE ? "&site=1" : "") + (RB ? "&pd=1" : ""));
  /** R9.80 · o orçamento por link: a chave vem trancada e só abre aqui, com o CPF e o nascimento que a pessoa digitou (src/shared/proposta.js, tranca). */
  let dono = null;
  async function abreProp(l) {
    if (DEMO) return "demo"; try { const g = sessionStorage.getItem("pd-prop"); if (!dono && g) return g; } catch (e) { /* navegação privada */ } if (!dono) return "";
    const cr = crypto.subtle, k0 = await cr.importKey("raw", new TextEncoder().encode(dono.cpf + "|" + dono.nasc), "PBKDF2", false, ["deriveKey"]);
    for (const x of l) try { const u = Uint8Array.from(atob(x.emb.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), k = await cr.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: u.slice(0, 16), iterations: 250000 }, k0, { name: "AES-GCM", length: 256 }, false, ["decrypt"]), t = new TextDecoder().decode(await cr.decrypt({ name: "AES-GCM", iv: u.slice(16, 28) }, k, u.slice(28))); if (/^[0-9a-f]{24}\.[\w-]{22}$/.test(t)) { try { sessionStorage.setItem("pd-prop", t); } catch (e) { /* navegação privada */ } return t; } } catch (e) { /* a ficha mudou depois: tenta a outra */ }
    return "";
  }
  function propDe(r) {
    const cx = el("div"); if (!(r.prop || []).length) return cx;
    abreProp(r.prop).then((k) => { if (!k) return; const c = el("div", "con orc"), quer = r.prop[0].resposta === "quero"; c.append(el("h3", "", quer ? "O plano que você escolheu" : "O seu orçamento está pronto"), el("p", "", quer ? "Veja de novo as etapas e o pagamento." : "Veja o resultado, as etapas e o valor."), lk(quer ? "Ver o plano" : "Ver o orçamento", "proposta.html#" + k, "ir", "bt p")); cx.append(c); }).catch(() => {});
    return cx;
  }
  // ---- R9.86 · a página do tratamento: capa com o andamento, próxima consulta, orçamento, o caminho por etapas, valores e a clínica
  /** Desenho do procedimento: o dente e o que se faz nele. [no nome, traços por cima, some o dente?] */
  const PROC = [
    [/canal|endod|pulp|retrat/i, ["M21 27l-2 19M32 27l2 19M21 27c3-3 8-3 11 0"]], [/exodont|extra[cç]/i, ["M53 40V14M46 21l7-7 7 7"]], [/implant/i, ["M26.500 13v0M17 14h19v9H17zM20 27h13M20.500 33h12M21.500 39h10M23 45h7M25 51h3M21 23l1 30M32 23l-1 30"], 1], [/coroa|pr[oó]tese|ponte|pino|n[uú]cleo|onlay|inlay|protocolo|ppr/i, ["M9 27h35", "M50 8l2.500 6 6 2.500-6 2.500-2.500 6-2.500-6-6-2.500 6-2.500z"]],
    [/claream/i, ["M53 20v0M53 7v5M53 28v5M40 20h5M61 20h2M44 11l3 3M62 29l-3-3M62 11l-3 3"]], [/faceta|lente|est[eé]tic/i, ["M14 16c7 5 18 5 25 0", "M52 9l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"]], [/limpez|profilax|raspag|gengiv|periodon|curetag|fl[uú]or|selant/i, ["M52 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z", "M57 30l1.500 3.500 3.500 1.500-3.500 1.500-1.500 3.500-1.500-3.500-3.500-1.500 3.500-1.500z"]],
    [/aparelho|ortod|alinhador|conten[cç]/i, ["M3 28h47", "M20 22h13v12H20z"]], [/restaur|resina|ion[oô]mero|am[aá]lgama/i, ["M18 17c3 6 6 3 8.500 5s6 1 8-5"]], [/radiograf|tomograf|document|avalia|consulta/i, ["M57 41a10.500 10.500 0 1 1-21 0 10.500 10.500 0 0 1 21 0ZM54 48.500l7 7.500"]],
  ];
  function proc(nome) {
    const N = "http://www.w3.org/2000/svg", c = el("i", "il", null, { "aria-hidden": "true" }), s = document.createElementNS(N, "svg"), [, l, sem] = PROC.find((x) => x[0].test(nome)) || [0, []]; s.setAttribute("viewBox", "0 0 64 64");
    for (const d of sem ? l : [DENTE, ...l]) { const p = document.createElementNS(N, "path"); p.setAttribute("d", d); if (d === DENTE) p.setAttribute("class", "f1"); s.append(p); } c.append(s); return c;
  }
  function anel(ok, n) {
    const N = "http://www.w3.org/2000/svg", a = el("div", "anel", null, { role: "img", "aria-label": `${ok} de ${n} procedimentos feitos` }), s = document.createElementNS(N, "svg"), r = 34, L = 2 * Math.PI * r; s.setAttribute("viewBox", "0 0 80 80");
    for (const [cl, v] of [["f", L], ["t", (L * ok) / n]]) { const c = document.createElementNS(N, "circle"); for (const [k, x] of Object.entries({ cx: 40, cy: 40, r, class: cl, "stroke-dasharray": v + " " + L })) c.setAttribute(k, x); if (cl === "f" || ok) s.append(c); }
    const t = el("div"); t.append(el("b", "", Math.round((ok / n) * 100) + "%"), el("small", "", "feito")); a.append(s, t); return a;
  }
  function mostrarArea(r) {
    S = { minha: S.minha }; history.replaceState(null, "", endereco() + "#area"); document.title = "Seu tratamento · " + P.clinica;
    const D = r.plano && (r.plano.f || []).length ? r.plano : null, its = D ? D.f.flatMap((x) => x[2]) : [], ok = its.filter((x) => x[3]).length, prox = its.find((x) => !x[3]);
    const top = el("header", "a-top"), sair = el("button", "a-sair", null, { type: "button", "aria-label": "Sair" }); sair.append(svg("sair", 20), el("span", "", "Sair")); top.append(marca("mini"), el("b", "", P.clinica), sair);
    sair.onclick = () => { guardaT(""); dono = null; try { sessionStorage.removeItem("pd-prop"); } catch (e) { /* navegação privada */ } if (P.semSite || RB) { history.replaceState(null, "", RB ? location.pathname : endereco()); if (RB) { slug = ""; P = null; } return entrar(); } history.replaceState(null, "", endereco()); inicio(); };
    const capa = el("section", "a-capa"), ct = el("div"); ct.append(el("small", "", "Seu tratamento"), el("h1", "", "Olá, " + r.nome + "!"), el("p", "", !D ? "O seu plano aparece aqui assim que a clínica lançar." : prox ? "Próximo passo: " + prox[1] + (prox[0] ? ", dente " + prox[0] : "") : "Você terminou o tratamento. Parabéns!")); capa.append(ct); if (D) capa.append(anel(ok, its.length));
    const e = el("div", "a-c1"), d = el("div", "a-c2"), marcar = P.semSite ? null : bt(r.consultas.length ? "Marcar outra consulta" : "Marcar consulta", r.consultas.length ? "" : "p", () => { r.fone ? motivo() : contato(); }, "cal");
    const con = el("section", "a-k"); con.append(el("h2", "", r.consultas.length > 1 ? "Próximas consultas" : "Próxima consulta"));
    for (const c of r.consultas) { const k = el("div", "con"), l = el("div", "do"), m = { dia: c.dia, inicio: c.inicio, vale: true, un: c.un, area: true }, n = faltam(c.dia), ca = cartao(c.dia, c.inicio, [nomeUn(c.un), c.dent]); ca.append(el("span", "conta", n < 1 ? "É hoje!" : n < 2 ? "É amanhã!" : "Faltam " + n + " dias")); k.append(ca); if (c.muda) { l.append(bt("Mudar", "", () => { S.minha = m; S.mudar = true; S.un = S.minha.un || ""; S.dent = ""; S.dia = ""; dia(); }), bt("Desmarcar", "fora", () => { S.minha = m; desmarcar(); })); k.append(l); } con.append(k); }
    if (!r.consultas.length) con.append(el("p", "vz", "Nenhuma consulta marcada.")); if (marcar) con.append(marcar);
    e.append(propDe(r), con); if (D) e.append(caminho(D)); if (D && D.tot > 0) d.append(valores(D));
    const ci = el("section", "a-k a-ci"), li = el("div", "a-li"), cv = el("div"); cv.append(el("b", "", P.clinica)); if (P.endereco) cv.append(el("small", "", P.endereco)); li.append(marca("mini"), cv); ci.append(li); const at = el("div", "a-at");
    if (zapDe()) { at.append(falar("at")); at.append(lk("Ligar", "tel:+" + zapDe(), "fone", "at")); at.lastChild.removeAttribute("target"); } if (P.endereco) at.append(lk("Como chegar", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(P.clinica + " " + P.endereco), "pino", "at")); if (at.firstChild) ci.append(at); d.append(ci);
    const g = el("div", "a-gr"); g.append(e, d); tela(top, capa, g);
  }
  const din = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  /** As etapas do tratamento: a etapa em que ele está fica aberta; as outras abrem no toque. */
  function caminho(D) {
    const c = el("section", "a-k a-cam"), cab = el("div", "a-cab"), a = lk("Ver na minha boca", "index.html#d=" + daBoca(D), "boca", "a-bo"); a.removeAttribute("target"); cab.append(el("h2", "", "O caminho do seu tratamento"), a); c.append(cab); let aberta = false;
    D.f.forEach(([nome, porque, its], n) => {
      const ok = its.filter((y) => y[3]).length, fim = ok === its.length, et = el("details", "a-et" + (fim ? " ft" : "")), s = el("summary"), m = el("i"), t = el("div"); if (!fim && !aberta) { et.open = aberta = true; et.classList.add("on"); }
      if (fim) m.append(svg("ok", 16)); else m.textContent = String(n + 1); t.append(el("b", "", nome), el("small", "", fim ? "Tudo feito" : ok ? `${ok} de ${its.length} feitos` : its.length === 1 ? "1 procedimento" : its.length + " procedimentos")); s.append(m, t, svg("ir", 18)); et.append(s);
      const u = el("ul"); if (porque) et.append(el("p", "", porque)); for (const y of its) { const l = el("li", y[3] ? "ft" : ""), x = el("div"); x.append(el("b", "", y[1])); if (y[0]) x.append(el("small", "", "Dente " + y[0])); l.append(proc(y[1]), x, y[3] ? el("em", "", "Feito") : y[2] > 0 ? el("span", "", din(y[2])) : ""); u.append(l); } et.append(u); c.append(et);
    });
    return c;
  }
  function valores(D) {
    const v = el("section", "a-k a-val"), des = D.ds || 0, pago = D.pago || 0, falta = Math.max(0, D.tot - des - pago), li = (k, n) => { const l = el("div"); l.append(el("span", "", k), el("span", "", n)); v.append(l); }, b = el("div", "barra", null, { role: "progressbar", "aria-label": "Já pago", "aria-valuenow": Math.round(pago), "aria-valuemin": 0, "aria-valuemax": Math.round(D.tot - des) }), i = el("i");
    i.style.width = Math.min(100, (pago / Math.max(1, D.tot - des)) * 100) + "%"; b.append(i); v.append(el("h2", "", "Valores"), el("small", "", falta ? "Falta pagar" : "Tudo pago"), el("strong", "", din(falta || pago)), b); li("Total", din(D.tot)); if (des) li("Desconto", "− " + din(des)); if (pago) li("Já pago", din(pago)); v.append(el("p", "", "O pagamento é feito com a clínica.")); return v;
  }
  const daBoca = (D) => { let s = ""; for (const y of new TextEncoder().encode(JSON.stringify(D))) s += String.fromCharCode(y); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  async function abrir() { if (S.minha && S.minha.area) { P = await pedir(); return; } const l = meus(), p = q.get("p") || l[l.length - 1] || ""; P = await pedir(null, S.minha ? S.minha.id : p); S.minha = P.minha && P.minha.vale ? P.minha : null; if (S.minha && !DEMO && !l.includes(S.minha.id)) guarda(l.concat(S.minha.id)); }
  async function recarregar() {
    if (S.minha && S.minha.area) S.minha = null;
    if (!slug && !DEMO) { cores(""); return entrar(); } // link sem clínica: o paciente entra e o Prontudoc acha a clínica dele
    if (location.hash === "#area" && T && !DEMO) { cores(""); return area(); } // já entrou nesta visita: a ficha traz a clínica junto
    try { await abrir(); cores(P.cor); if (P.semSite) { document.title = "Seu tratamento · " + P.clinica; return area(); } document.title = "Marcar consulta · " + P.clinica; location.hash === "#area" && (T || DOSITE) ? area() : inicio(); } catch (e) { tela(...tit("Não deu para abrir", e.message), bt("Tentar de novo", "p", () => location.reload())); }
  }
  if (DOSITE) document.documentElement.classList.add("do-site");
  if (DEMO) document.body.prepend(el("div", "demo", "Demonstração: nada é enviado e nada é marcado."));
  recarregar();
})();
