// Prontudoc · site do paciente (R9.22). Textos do servidor entram sempre como texto (textContent), nunca como HTML.
(() => {
  "use strict";
  const SERVIDOR = "https://ysztktjvkdbskpsosfjp.supabase.co/functions/v1/prontudoc/site";
  const q = new URLSearchParams(location.search), DEMO = q.has("demo"), slug = (q.get("c") || "").toLowerCase(), app = document.getElementById("app");
  const el = (t, c, tx, at) => { const e = document.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; for (const k in at || {}) e.setAttribute(k, at[k]); return e; };
  const TR = { cal: "M7 3v4M17 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z", chat: "M4 5h16v11H9l-5 4V5Z", pino: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z", fone: "M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z", rel: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", vol: "m15 5-7 7 7 7", ir: "m9 5 7 7-7 7", al: "M12 8v5M12 16.5h.01M12 3l9.5 17h-19L12 3Z", ok: "m6 12.5 4 4 8-9", plano: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z" };
  const svg = (k, n) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); for (const [a, v] of Object.entries({ viewBox: "0 0 24 24", width: n || 22, height: n || 22, fill: "none", stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) s.setAttribute(a, v); p.setAttribute("d", TR[k]); s.appendChild(p); return s; };
  const bt = (tx, c, fn, ic) => { const b = el("button", "bt " + (c || ""), null, { type: "button" }); if (ic) b.append(svg(ic)); b.append(tx); b.onclick = fn; return b; };
  const lk = (tx, url, ic, c) => { const a = el("a", c || "bt", null, { href: url, target: "_blank", rel: "noopener noreferrer" }); if (c === "at") { const s = el("span"); s.append(svg(ic)); a.append(s, tx); } else { if (ic) a.append(svg(ic)); a.append(tx); } return a; };
  const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"], SEM = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const dt = (d) => new Date(d + "T12:00:00"), porExtenso = (d) => `${SEM[dt(d).getDay()]}, ${dt(d).getDate()} de ${MES[dt(d).getMonth()]}`;
  let P = null, S = {}, uma = 0; // P = página da clínica; S = o que o paciente escolheu
  const KEY = "pd-site:" + slug, meus = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }, guarda = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(-5))); } catch (e) { /* navegação privada */ } };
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
    await new Promise((f) => setTimeout(f, 500)); if (c.acao === "desmarcar") demoMinha = null; if (["marcar", "remarcar"].includes(c.acao)) demoMinha = { id: "demo", dia: c.dia, inicio: c.inicio, vale: true };
    return { ok: true, id: "demo", dia: c.dia || S.minha.dia, inicio: c.inicio || S.minha.inicio };
  }
  // aberta direto pelo link (?demo=1), sem a Agenda: clínica inventada. ?demo=hof mostra uma clínica com harmonização e sem aparelho
  function exemplo() {
    const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); }, hof = q.get("demo") === "hof";
    const dias = []; for (let n = 1; n < 22; n++) { const d = iso(n); if (dt(d).getDay() % 6) dias.push({ dia: d, vagas: ["08:00", "09:00", "10:30", "13:00", "14:30", "16:00", "17:30"].filter((x, i) => (i + n) % 4) }); }
    const mot = [["avaliacao", "Primeira consulta"], ["limpeza", "Limpeza"], ["dor", "Dor ou urgência"], ["retorno", "Continuar tratamento"], ["orto", "Aparelho"], ["estetica", "Estética"], ["protese", "Implante ou prótese"], ["outro", "Outro assunto"]];
    return { exemplo: true, clinica: "Clínica Sorriso", cor: hof ? "#8A5A6B" : "#1E8E63", endereco: "Rua das Flores, 120 · São Paulo/SP", telefone: "(11) 90000-0000", horario: "Atendimento: seg a sex, 08:00 às 18:00.", motivos: mot.filter((m) => !hof || m[0] !== "orto"), hof, alertaDor: "Se tiver inchaço no rosto, febre, dificuldade para respirar ou engolir, ou sangramento que não para, procure um pronto-socorro agora.", duracao: 30, dentistas: [], hoje: iso(0), dias, porDent: {} };
  }
  function cores(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) hex = "#1492A8"; let c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const lum = (v) => { const [r, g, b] = v.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    while (1.05 / (lum(c) + 0.05) < 5) c = c.map((x) => Math.floor(x * 0.94)); // texto branco no botão e texto colorido no claro sempre legíveis
    document.documentElement.style.setProperty("--c", `rgb(${c.join(",")})`);
  }
  const iniciais = (n) => String(n || "?").replace(/^(dra?|prof)\.? /i, "").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  function marca(cl) { const m = el("div", cl); if (/^data:image\/(png|webp|jpeg);base64,/.test(P.logo || "")) m.append(el("img", "", null, { src: P.logo, alt: P.clinica })); else m.append(el("b", "", iniciais(P.clinica))); return m; }
  const aviso = (t, ruim) => { const a = el("div", "aviso" + (ruim ? " ruim" : ""), null, ruim ? { role: "alert" } : {}); a.append(svg("al", 20), el("span", "", t)); return a; };
  function tela(...x) { const p = el("section", "passo"); p.append(...x.filter(Boolean)); app.replaceChildren(p); scrollTo(0, 0); const h = p.querySelector("h1,h2"); if (h && uma++) { h.tabIndex = -1; h.style.outline = "none"; h.focus({ preventScroll: true }); } return p; }
  function topo(pct, voltar) { const t = el("div", "topo"), v = el("button", "vol", null, { type: "button", "aria-label": "Voltar" }), b = el("div", "barra", null, { role: "progressbar", "aria-label": "Andamento", "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100 }), i = el("i"); v.append(svg("vol")); v.onclick = voltar; i.style.width = pct + "%"; b.append(i); t.append(v, b, marca("mini")); return t; }
  const tit = (t, s) => [el("h2", "tit", t), s ? el("p", "sub", s) : null];
  function cartao(d, h, linhas) { const r = el("div", "res"), x = el("div", "dt"), t = el("div"); x.append(el("b", "", String(dt(d).getDate())), el("small", "", MES[dt(d).getMonth()].slice(0, 3))); t.append(el("h3", "", `${SEM[dt(d).getDay()].replace(/^./, (l) => l.toUpperCase())}, às ${h}`)); for (const l of linhas.filter(Boolean)) t.append(el("p", "", l)); r.append(x, t); return r; }

  const zapDe = () => { const n = String(P.telefone || "").split(/[·\/,;|]| e /)[0].replace(/\D/g, ""); return n && (n.length > 11 ? n : "55" + n); };
  /** Abre a conversa com a clínica no WhatsApp. */
  function falar(c) { const a = lk("Falar com a clínica", "https://wa.me/" + zapDe(), "chat", c); if (P.exemplo) a.onclick = (e) => { e.preventDefault(); if (!document.querySelector(".aviso.z")) { const v = aviso("Aqui abre o WhatsApp da clínica. Nesta demonstração o número é inventado."); v.classList.add("z"); a.parentNode.after(v); } }; return a; }
  function inicio() {
    S = { minha: S.minha }; const c = el("header", "capa"); c.append(marca("logo"), el("h1", "", P.clinica), el("p", "", "Marque sua consulta em menos de um minuto."));
    const at = el("div", "atalhos"), zap = zapDe();
    const mi = S.minha && S.minha.vale && S.minha.dia >= P.hoje ? S.minha : null;
    if (P.endereco) at.append(lk("Como chegar", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(P.clinica + " " + P.endereco), "pino", "at"));
    if (zapDe()) at.append(falar("at"));
    const d = el("div", "dados"), li = (ic, t) => { if (!t) return; const l = el("div"); l.append(svg(ic, 20), el("span", "", t)); d.append(l); };
    li("rel", P.horario); li("pino", P.endereco); if (zap) { const l = el("div"), f = el("a", "", P.telefone, { href: "tel:+" + zap }); f.style.color = "inherit"; l.append(svg("fone", 20), f); d.append(l); } li("ok", P.cnpj); if ((P.convenios || []).length) li("plano", "Atende: " + P.convenios.join(", ") + " e particular.");
    let m = null; if (mi) { m = el("div"); m.append(cartao(mi.dia, mi.inicio, ["Sua próxima consulta"]), bt("Mudar, confirmar ou desmarcar", "", minha)); }
    const sa = P.semAtendimento || []; if (sa.length) { const x = el("div"), t = el("div"); t.append(el("b", "", "Sem atendimento"), ...sa.slice(0, 4).map((y) => el("p", "", y))); x.append(svg("cal", 20), t); d.append(x); }
    tela(c, m, bt(mi ? "Marcar outra consulta" : "Marcar consulta", "p", motivo, "cal"), at, d); if (m) m.style.marginBottom = "10px";
  }
  // [traço, preenchido claro]: dente com lupa, dente com a seta de volta, dois balões de conversa
  const DENTE = "M20 9c-7 0-12 5-12 12.5 0 6 2.5 9.5 3.5 15C12.7 43 13.5 54 18 54c5.5 0 3-15.5 8.5-15.5S29.5 54 35 54c4.5 0 5.3-11 6.5-17.5 1-5.5 3.5-9 3.5-15C45 14 40 9 33 9c-3 0-4.3 1.7-6.5 1.7S23 9 20 9Z";
  const DES = {
    avaliacao: [[DENTE, 1], ["M57 41a10.5 10.5 0 1 1-21 0 10.5 10.5 0 0 1 21 0Z", 2], ["m54 48.5 7 7.5"], ["M52 8v9M47.5 12.5h9"]],
    retorno: [[DENTE, 1, "translate(16.3 15.5) scale(.6)"], ["M54.5 21A25 25 0 1 0 57 33"], ["M56 10v11.5H44.5"]],
    outro: [["M12 8h28a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H22l-9 8v-8h-1a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z", 1], ["M53 24a6 6 0 0 1 5 6v14a6 6 0 0 1-6 6h-1v8l-9-8H31a6 6 0 0 1-5-3"], ["M17 21h.01M26 21h.01M35 21h.01"]]
  };
  function desenho(id) {
    const N = "http://www.w3.org/2000/svg", c = el("i", "il", null, { "aria-hidden": "true" }), s = document.createElementNS(N, "svg"); s.setAttribute("viewBox", "0 0 64 64");
    for (const [d, f, tr] of DES[id]) { const p = document.createElementNS(N, "path"); p.setAttribute("d", d); if (f) p.setAttribute("class", "f" + f); if (tr) { p.setAttribute("transform", tr); p.setAttribute("vector-effect", "non-scaling-stroke"); } s.append(p); } c.append(s); return c;
  }
  function motivo() {
    // R9.44: consulta e tratamento em cima, fotos no meio, "outro" no fim. Estes três levam ícone; os outros, foto.
    const g = el("div", "mot"), lugar = { avaliacao: -2, retorno: -1, outro: 1 };
    for (const [id, nome] of [...P.motivos].sort((a, b) => (lugar[a[0]] || 0) - (lugar[b[0]] || 0))) { const b = el("button", "mo", null, { type: "button" }); b.append(lugar[id] ? desenho(id) : el("img", "", null, { src: "img/m-" + (id === "estetica" && P.hof ? "hof" : id) + ".webp", alt: "", width: 560, height: 400 }), el("span", "", nome)); b.onclick = () => { S.motivo = id; S.motivoT = nome; dentista(); }; g.append(b); }
    tela(topo(20, inicio), ...tit("O que você precisa?", "Escolha a opção mais parecida."), g);
  }
  const antesDoDia = () => (S.mudar ? minha() : (P.dentistas || []).length > 1 ? dentista() : motivo());
  function dentista() {
    if ((P.dentistas || []).length < 2) return dia();
    const l = [{ id: "", nome: "Primeiro horário livre" }].concat(P.dentistas).map((d) => { const b = el("button", "de", null, { type: "button" }), s = el("span"); if (d.id) s.textContent = iniciais(d.nome); else s.append(svg("rel")); b.append(s, d.nome); b.onclick = () => { S.dent = d.id; S.dentT = d.id ? d.nome : ""; S.dia = ""; dia(); }; return b; });
    tela(topo(40, motivo), S.motivo === "dor" ? aviso(P.alertaDor, true) : null, ...tit("Com quem você quer passar?"), ...l);
  }
  function dia(msg) {
    const lista = (S.dent && P.porDent[S.dent]) || P.dias || [], livre = new Map(lista.map((d) => [d.dia, d.vagas]));
    if (!lista.length) return tela(topo(60, antesDoDia), ...tit("Sem horários livres agora", zapDe() ? "Chame a clínica no WhatsApp para ver um encaixe." : "Tente de novo mais tarde."), zapDe() ? falar("bt p") : null);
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
    cal(); horas(); tela(topo(60, antesDoDia), msg ? aviso(msg, true) : null, !S.mudar && S.motivo === "dor" && (P.dentistas || []).length < 2 ? aviso(P.alertaDor, true) : null, ...tit(S.mudar ? "Para quando você quer mudar?" : "Escolha o dia e o horário"), cx, hs);
  }
  const campo = (r, at, tag) => { const l = el("label", "f"), i = el(tag || "input", "", null, at); l.append(el("span", "", r), i); return [l, i]; };
  function formulario(rotObs) {
    const f = el("form"), [ln, nome] = campo("Nome completo", { autocomplete: "name", maxlength: 80, required: "", placeholder: "Nome e sobrenome" }), [lt, tel] = campo("Celular com DDD", { type: "tel", autocomplete: "tel-national", inputmode: "tel", maxlength: 16, required: "", placeholder: "(11) 90000-0000" }), [lo, obs] = campo(rotObs, { maxlength: 120, rows: 3 }, "textarea");
    tel.oninput = () => { const d = tel.value.replace(/\D/g, "").replace(/^55(?=\d{10})/, "").slice(0, 11); tel.value = d.length < 3 ? d : `(${d.slice(0, 2)}) ` + (d.length < 7 ? d.slice(2) : d.slice(2, d.length - 4) + "-" + d.slice(-4)); };
    nome.value = S.nome || ""; tel.value = S.tel || ""; obs.value = S.obs || "";
    const isca = el("input", "isca", null, { tabindex: "-1", autocomplete: "off", "aria-hidden": "true", name: "site" }), ac = el("label", "ac"), ck = el("input", "", null, { type: "checkbox", required: "" }); ac.append(ck, el("span", "", "Autorizo " + P.clinica + " a usar meu nome e telefone para este atendimento e para me lembrar da consulta."));
    f.append(ln, lt, lo, isca, ac); f.noValidate = true;
    f.ler = () => { S.nome = nome.value.trim(); S.tel = tel.value; S.obs = obs.value.trim(); if (!/\S{2,}\s+\S/.test(S.nome)) { nome.focus(); throw new Error("Escreva o nome e o sobrenome."); } if (tel.value.replace(/\D/g, "").length < 10) { tel.focus(); throw new Error("Confira o celular com DDD."); } if (!ck.checked) { ck.focus(); throw new Error("Marque a autorização para continuar."); } return { nome: S.nome, telefone: S.tel, obs: S.obs, aceite: true, site: isca.value }; };
    return f;
  }
  /** Envia uma vez só: o botão trava enquanto espera, e o erro aparece perto dele. */
  async function enviar(b, onde, fn) { const t = b.textContent; onde.querySelectorAll(".aviso.ruim.e").forEach((x) => x.remove()); b.disabled = true; b.textContent = "Só um instante…"; try { await fn(); } catch (e) { if (e.status === 409) { try { await abrir(); } catch (x) { /* mostra o erro mesmo assim */ } if (S.dia && b.isConnected) return dia(e.message); } const a = aviso(e.message, true); a.classList.add("e"); b.before(a); a.scrollIntoView({ block: "nearest", behavior: "smooth" }); b.disabled = false; b.textContent = t; } }
  function dados() {
    const f = formulario("Quer contar algo? (opcional)"), b = bt("Confirmar consulta", "p"); b.type = "submit"; f.append(b);
    f.onsubmit = (e) => { e.preventDefault(); enviar(b, f, async () => { const r = await pedir(Object.assign({ acao: "marcar", motivo: S.motivo, dent: S.dent || "", dia: S.dia, inicio: S.hora }, f.ler())); lembrar(r); pronto("Consulta marcada!", "A clínica já recebeu. Até lá!"); }); };
    tela(topo(85, () => dia()), ...tit("Falta pouco"), cartao(S.dia, S.hora, [S.motivoT, S.dentT]), f);
  }
  function lembrar(r) { S.minha = { id: r.id, dia: r.dia, inicio: r.inicio, vale: true }; if (!DEMO) guarda(meus().filter((x) => x !== S.antigo && x !== r.id).concat(r.id)); }
  const linkMeu = () => location.origin + location.pathname + "?c=" + slug + "&p=" + S.minha.id;
  function pronto(t, s) {
    const f = el("div", "fim"), o = el("div", "ok"); o.append(svg("ok", 46)); f.append(o, el("h2", "tit", t), el("p", "sub", s)); const m = S.minha, h = (x) => x.replace(":", "") + "00", d = m.dia.replace(/-/g, ""), [a, b] = m.inicio.split(":").map(Number), n = a * 60 + b + (P.duracao || 30), fim = String(Math.floor(n / 60) % 24).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
    const cp = bt("Copiar o link da minha consulta", "", async () => { try { await navigator.clipboard.writeText(linkMeu()); cp.lastChild.textContent = "Link copiado"; } catch (e) { prompt("Copie o link:", linkMeu()); } });
    const lim = (x) => String(x || "").replace(/([\\;,])/g, "\\$1").replace(/\s+/g, " "), ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Prontudoc//PT", "BEGIN:VEVENT", "UID:" + (m.id || d + h(m.inicio)) + "@prontudoc", `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${d}T${h(m.inicio)}`, `DTEND:${d}T${h(fim)}`, "SUMMARY:" + lim("Dentista · " + P.clinica), "LOCATION:" + lim(P.endereco), "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Consulta amanhã", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const apple = lk("Salvar no iPhone ou outro calendário", "data:text/calendar;charset=utf-8," + encodeURIComponent(ics), "cal"); apple.download = "consulta.ics"; apple.removeAttribute("target");
    tela(f, cartao(m.dia, m.inicio, [P.clinica, P.endereco]), lk("Salvar no Google Agenda", "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: "Dentista · " + P.clinica, dates: `${d}T${h(m.inicio)}/${d}T${h(fim)}`, location: P.endereco || "" }), "cal"), apple, cp, bt("Voltar ao início", "sutil", recarregar));
  }
  function minha() {
    S.mudar = false; const m = S.minha, x = el("div"), c = bt("Confirmar presença", "p", () => enviar(c, x, async () => { await pedir({ acao: "confirmar", p: m.id }); c.textContent = "Presença confirmada"; }), "ok");
    x.append(c, bt("Mudar o dia ou o horário", "", () => { S.mudar = true; S.dent = ""; S.dia = ""; dia(); }, "cal"), bt("Desmarcar", "sutil fora", desmarcar)); tela(topo(100, inicio), ...tit("Sua consulta"), cartao(m.dia, m.inicio, [P.clinica]), x);
  }
  function confirmaMudar() {
    const m = S.minha, x = el("div"), b = bt("Confirmar a mudança", "p", () => enviar(b, x, async () => { S.antigo = m.id; const r = await pedir({ acao: "remarcar", p: m.id, dia: S.dia, inicio: S.hora }); lembrar(r); S.mudar = false; pronto("Consulta mudou!", "A clínica já recebeu o novo horário."); })); x.append(b, bt("Escolher outro", "sutil", () => dia()));
    tela(topo(85, () => dia()), ...tit("Novo horário", `Antes: ${porExtenso(m.dia)}, às ${m.inicio}.`), cartao(S.dia, S.hora, [P.clinica]), x);
  }
  function desmarcar() {
    const m = S.minha, x = el("div"), [l, o] = campo("Quer contar o motivo? (opcional)", { maxlength: 120, rows: 3 }, "textarea"), b = bt("Sim, desmarcar", "fora", () => enviar(b, x, async () => { await pedir({ acao: "desmarcar", p: m.id, obs: o.value }); if (!DEMO) guarda(meus().filter((i) => i !== m.id)); S.minha = null; tela(...tit("Consulta desmarcada", "Obrigado por avisar. Quando quiser, é só marcar de novo."), bt("Marcar outro dia", "p", motivo, "cal"), bt("Voltar ao início", "sutil", recarregar)); }));
    x.append(l, bt("Prefiro só mudar o dia", "p", () => { S.mudar = true; S.dent = ""; S.dia = ""; dia(); }, "cal"), b); tela(topo(100, minha), ...tit("Desmarcar a consulta?"), cartao(m.dia, m.inicio, [P.clinica]), x);
  }
  async function abrir() { const l = meus(), p = q.get("p") || l[l.length - 1] || ""; P = await pedir(null, S.minha ? S.minha.id : p); S.minha = P.minha && P.minha.vale ? P.minha : null; if (S.minha && !DEMO && !l.includes(S.minha.id)) guarda(l.concat(S.minha.id)); }
  async function recarregar() {
    try { await abrir(); cores(P.cor); document.title = "Marcar consulta · " + P.clinica; inicio(); } catch (e) { tela(...tit("Não deu para abrir", e.message), bt("Tentar de novo", "p", () => location.reload())); }
  }
  if (DEMO) document.body.prepend(el("div", "demo", "Demonstração: nada é enviado e nada é marcado."));
  recarregar();
})();
