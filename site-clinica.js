// Prontudoc R9.74 · o site da clínica: escreve sozinho a primeira versão (gerar), veste com um modelo (vestir), confere o que foi guardado (arruma) e desenha (desenhar).
// O mesmo arquivo desenha a página pública (portal/clinica.html) e a prévia do editor (site.html). Tudo entra como texto: o que a clínica escreve nunca vira HTML.
(function (g) {
  "use strict";
  const LIM = { t: 90, x: 700, itens: 12, fotos: 12, secoes: 16, paginas: 5 };
  // fotos de banco gratuito (Unsplash) que completam o site de quem ainda não pôs as suas: docs/CREDITOS_FOTOS_PAGINA_INICIAL.md
  const PRONTAS = [["sorriso", "Sorriso"], ["sorriso-2", "Sorriso ao ar livre"], ["sorriso-3", "Sorriso com óculos"], ["sorriso-4", "Sorriso maduro"], ["sorriso-5", "Sorriso leve"], ["recepcao", "Recepção clara"], ["balcao", "Balcão"], ["consultorio", "Consultório claro"], ["sala", "Sala de atendimento"], ["cadeira", "Cadeira"], ["raio-x", "Exame"], ["instrumentos", "Instrumentos"]];
  // tipo → [nome na tela, campos]. Campos: t título, x texto, f foto, i itens [título, texto], g galeria, e equipe
  const TIPOS = { capa: ["Abertura", "txf"], sobre: ["Sobre", "txf"], tratamentos: ["Tratamentos", "txi"], equipe: ["Equipe", "txe"], galeria: ["Fotos", "txg"], agendar: ["Agendar", "tx"], paciente: ["Área do paciente", "tx"], convenios: ["Convênios", "tx"], duvidas: ["Perguntas", "ti"], etapas: ["Passo a passo", "txi"], destaques: ["Destaques", "ti"], contato: ["Contato", "tx"], texto: ["Texto livre", "txf"] };
  const UNICAS = new Set(["capa", "equipe", "agendar", "paciente", "convenios", "contato"]); // uma de cada por página
  // jeito de mostrar cada seção (o primeiro é o de fábrica) e fundo dela
  const LADOS = [["dir", "Foto à direita"], ["esq", "Foto à esquerda"], ["larga", "Foto larga"]], VAR = { sobre: LADOS, texto: LADOS, tratamentos: [["lista", "Lista"], ["cartoes", "Cartões"]], equipe: [["alto", "Retrato"], ["redondo", "Redonda"]], galeria: [["grade", "Grade"], ["faixa", "Deslizar"]], duvidas: [["lado", "Título ao lado"], ["meio", "No centro"]] };
  const FUNDOS = [["", "Nenhum"], ["suave", "Suave"], ["cor", "Colorido"]], FUNDO0 = { agendar: "suave", paciente: "cor" };
  const CORES = [["Marinho", "#26364d"], ["Azul", "#2f6db5"], ["Petróleo", "#2f7482"], ["Sálvia", "#4e7d6a"], ["Lavanda", "#7465b0"], ["Rosé", "#b0567a"], ["Coral", "#c4574f"], ["Grafite", "#4a525c"]];
  // modelos prontos: mudam só a aparência; textos, fotos, ordem e cor da clínica ficam. [id, nome, estilo, jeitos por tipo, fundos por tipo]
  const TEMAS = [
    ["sereno", "Sereno", { letra: "fina", capa: "foto", canto: "redondo", fundo: "branco" }, {}, {}],
    ["claro", "Claro", { letra: "leve", capa: "lado", canto: "redondo", fundo: "suave" }, { sobre: "esq", tratamentos: "cartoes", duvidas: "meio" }, {}],
    ["moderno", "Moderno", { letra: "moderna", capa: "cartao", canto: "suave", fundo: "branco" }, { tratamentos: "cartoes", galeria: "faixa" }, { tratamentos: "suave", agendar: "" }],
    ["revista", "Revista", { letra: "fina", capa: "faixa", canto: "reto", fundo: "branco" }, { sobre: "larga" }, { agendar: "cor", paciente: "" }],
    ["acolhedor", "Acolhedor", { letra: "fina", capa: "cartao", canto: "redondo", fundo: "suave" }, { tratamentos: "cartoes", equipe: "redondo", duvidas: "meio" }, { equipe: "suave" }],
    ["direto", "Direto", { letra: "moderna", capa: "limpa", canto: "redondo", fundo: "branco" }, { sobre: "esq", tratamentos: "cartoes", galeria: "faixa" }, { sobre: "suave", agendar: "cor", paciente: "suave" }]];
  const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const TRATA = [
    [/geral|avalia/, "Consulta e prevenção", "Avaliação, limpeza e orientação para manter a boca saudável."], [/geral|dentistic|restaur/, "Restaurações", "Reparo de dentes com cárie ou pequenas fraturas, na cor do dente."],
    [/dentistic|estetic/, "Estética do sorriso", "Clareamento, facetas e restaurações estéticas, sempre depois de uma avaliação."], [/orto(?!gnat)/, "Ortodontia", "Aparelhos e alinhadores para posicionar os dentes e ajustar a mordida."],
    [/implant/, "Implantes", "Reposição de dentes perdidos, com planejamento por imagem."], [/protes/, "Próteses", "Coroas e próteses fixas ou removíveis para devolver a mastigação."], [/endo/, "Tratamento de canal", "Cuidado com a parte interna do dente quando há inflamação ou infecção."],
    [/perio/, "Gengiva", "Tratamento da gengiva e do osso que sustentam os dentes."], [/cirurg|buco/, "Cirurgia oral", "Extrações e cirurgias da boca, com orientação antes e depois."], [/odontoped|pediatr/, "Crianças", "Atendimento de bebês, crianças e adolescentes, no ritmo de cada um."],
    [/hof|harmoniz/, "Harmonização orofacial", "Procedimentos da face feitos por cirurgião-dentista, com planejamento."], [/dtm|orofacial$/, "Dor na face e ATM", "Avaliação de dor na mandíbula, estalos e bruxismo."], [/estomat/, "Saúde da boca", "Diagnóstico de feridas, manchas e outras alterações da boca."],
    [/especiais|pne/, "Pacientes com necessidades especiais", "Atendimento adaptado às necessidades de cada pessoa."], [/sono/, "Odontologia do sono", "Aparelhos para ronco e apneia, junto com o médico."], [/radiolog/, "Exames de imagem", "Radiografias e tomografias para apoiar o diagnóstico."]];
  const FRASES = ["Cuidar do sorriso, com calma.", "O sorriso, bem cuidado.", "Odontologia feita com atenção.", "Do primeiro olhar ao último detalhe.", "Tempo e atenção para o seu sorriso."];
  const texto = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").replace(/ {2,}/g, " ").trim().slice(0, n);
  const fotoOk = (f) => (/^s:[a-z0-9]{8,40}\.(webp|jpg|png)$/.test(f || "") || PRONTAS.some((p) => "p:" + p[0] === f) ? f : "");
  const novoId = () => Math.random().toString(36).slice(2, 9);
  const lista = (l, e) => { const x = l.filter(Boolean); return x.length < 2 ? x.join("") : x.slice(0, -1).join(", ") + " " + (e || "e") + " " + x[x.length - 1]; };
  function tratamentosDe(esp) { const l = (esp || []).map(norm).filter(Boolean), r = TRATA.filter((t) => (l.length ? l.concat("avaliacao") : ["geral", "dentistica", "endo"]).some((e) => t[0].test(e))); return r.slice(0, 9).map(([, t, x]) => ({ t, x })); }

  /** A primeira versão do site, pronta para publicar, só com o que o Prontudoc já sabe da clínica. d = { clinica, cidade, esp, equipe:[{id,nome,cro,esp,foto}], convenios, whats, rt:{nome,cro}, marcar, area } */
  function gerar(d) {
    const nome = texto(d.clinica, 80) || "Clínica", h = [...nome].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7), tr = tratamentosDe(d.esp), so = (d.equipe || []).length < 2, conv = (d.convenios || []).length;
    const resumo = lista(tr.slice(0, 3).map((t, i) => (i ? t.t.toLowerCase() : t.t))) + (d.cidade ? " em " + texto(d.cidade, 60) : "") + ".";
    const s = (tipo, x) => Object.assign({ id: tipo, tipo, on: true, t: "", x: "" }, x);
    return arruma({ v: 1, estilo: { letra: "fina", capa: "foto", canto: "redondo", fundo: "branco", cor: "" }, botao: "", whats: d.whats || "", insta: "", horario: "", rt: d.rt || {},
      secoes: [
        s("capa", { t: FRASES[h % FRASES.length], x: resumo, f: "p:sorriso" }),
        s("sobre", { t: "Prazer em receber você.", x: "Aqui, cada consulta começa por uma conversa. A gente escuta, examina e explica o que encontrou antes de combinar qualquer tratamento.\nVocê recebe o plano por escrito e tira as dúvidas no seu tempo.", f: "p:recepcao" }),
        s("tratamentos", { t: "Tratamentos", itens: tr }),
        s("agendar", { t: "Escolha o seu horário.", x: "Marque em menos de um minuto, sem precisar ligar." }),
        s("etapas", { t: "Como funciona", itens: [{ t: "Você marca", x: "Pelo site ou pelo WhatsApp, no horário que preferir." }, { t: "A gente conversa", x: "Exame, dúvidas e um plano explicado passo a passo." }, { t: "Você decide", x: "O tratamento começa quando você se sentir seguro." }] }),
        s("equipe", { t: so ? "Quem cuida de você" : "Nossa equipe", equipe: d.equipe || [] }),
        s("galeria", { on: false, t: "Conheça o espaço", fotos: ["p:consultorio", "p:balcao", "p:sala"] }),
        s("paciente", { t: "Já é paciente?", x: "Veja as suas consultas, o plano de tratamento e o orçamento. É só entrar com nome, CPF e data de nascimento." }),
        s("convenios", { on: !!conv, t: "Convênios" }),
        s("duvidas", { t: "Perguntas comuns", itens: [{ t: "Como marco uma consulta?", x: "Toque em Agendar, escolha o dia e o horário e pronto. Se preferir, fale com a gente." }, { t: "O que levo na primeira consulta?", x: "Um documento com foto, a carteirinha do convênio, se tiver, e exames ou radiografias recentes." }, { t: "Preciso remarcar. E agora?", x: "Você mesmo muda ou desmarca por aqui, com antecedência." }] }),
        s("contato", { t: "Onde estamos" }),
      ], paginas: [] });
  }
  /** Confere tudo o que veio do banco ou do editor: só os tipos conhecidos, com tamanho limitado e foto da clínica ou do banco pronto. */
  function arruma(c) {
    c = c && typeof c === "object" ? c : {}; const e = c.estilo || {}, um = (v, l) => (l.includes(v) ? v : l[0]), rt = c.rt || {};
    const secoes = (l, inicio) => { const ja = new Set(), ids = new Set(); return (Array.isArray(l) ? l : []).filter((s) => { if (!s || !Object.prototype.hasOwnProperty.call(TIPOS, s.tipo) || (UNICAS.has(s.tipo) && ja.has(s.tipo)) || (s.tipo === "capa" && !inicio)) return false; ja.add(s.tipo); return true; }).slice(0, LIM.secoes).map((s, n) => {
      let id = /^[a-z0-9-]{1,20}$/.test(s.id || "") ? s.id : novoId(); while (ids.has(id)) id = novoId(); ids.add(id); const k = TIPOS[s.tipo][1], r = { id, tipo: s.tipo, on: s.on !== false, t: texto(s.t, LIM.t) };
      if (VAR[s.tipo]) r.v = um(s.v || (!inicio && n % 2 ? "esq" : ""), VAR[s.tipo].map((v) => v[0])); if (s.tipo !== "capa") r.fundo = um(s.fundo == null ? FUNDO0[s.tipo] : s.fundo, FUNDOS.map((v) => v[0]));
      if (k.includes("x")) r.x = texto(s.x, LIM.x); if (k.includes("f")) r.f = fotoOk(s.f);
      if (k.includes("i")) r.itens = (Array.isArray(s.itens) ? s.itens : []).slice(0, LIM.itens).map((i) => ({ t: texto(i && i.t, LIM.t), x: texto(i && i.x, 400) }));
      if (k.includes("g")) r.fotos = (Array.isArray(s.fotos) ? s.fotos : []).map(fotoOk).filter(Boolean).slice(0, LIM.fotos);
      if (k.includes("e")) r.equipe = (Array.isArray(s.equipe) ? s.equipe : []).slice(0, 20).map((p) => ({ id: texto(p && p.id, 40), on: !(p && p.on === false), nome: texto(p && p.nome, 80), cro: texto(p && p.cro, 40), esp: texto(p && p.esp, 90), f: fotoOk(p && p.f) })).filter((p) => p.nome);
      return r; }); };
    const nomes = new Set();
    return { v: 1, ...(fotoOk(c.logo).startsWith("s:") ? { logo: c.logo } : {}), estilo: { letra: um(e.letra, ["fina", "moderna", "leve"]), capa: um(e.capa, ["foto", "lado", "limpa", "cartao", "faixa"]), canto: um(e.canto, ["redondo", "suave", "reto"]), fundo: um(e.fundo, ["branco", "suave"]), cor: /^#[0-9a-f]{6}$/i.test(e.cor || "") ? e.cor : "" },
      botao: texto(c.botao, 28), whats: texto(c.whats, 20).replace(/\D/g, "").slice(0, 13), insta: texto(c.insta, 200).replace(/^.*instagram\.com\//i, "").replace(/^@/, "").replace(/[^A-Za-z0-9._].*$/, "").slice(0, 30), horario: texto(c.horario, 160), rt: { nome: texto(rt.nome, 80), cro: texto(rt.cro, 40) },
      secoes: secoes(c.secoes, true), paginas: (Array.isArray(c.paginas) ? c.paginas : []).slice(0, LIM.paginas).map((p) => { let slug = norm(texto(p && p.nome, 30)).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "pagina"; const b = slug; for (let i = 2; nomes.has(slug); i++) slug = b + "-" + i; nomes.add(slug); return { id: /^[a-z0-9-]{1,20}$/.test((p && p.id) || "") ? p.id : novoId(), slug, nome: texto(p && p.nome, 30) || "Página", on: !(p && p.on === false), secoes: secoes(p && p.secoes, false) }; }) };
  }
  /** Veste o site com um modelo pronto, sem tocar em texto, foto, ordem nem cor. */
  function vestir(c, id) { const t = TEMAS.find((x) => x[0] === id) || TEMAS[0]; Object.assign(c.estilo, t[2]); for (const s of [c, ...c.paginas].flatMap((p) => p.secoes)) { if (VAR[s.tipo]) s.v = t[3][s.tipo] || VAR[s.tipo][0][0]; if (s.tipo !== "capa") s.fundo = s.tipo in t[4] ? t[4][s.tipo] : FUNDO0[s.tipo] || ""; } return c; }
  /** Fotos próprias usadas no site (para tirar do servidor as que sobraram). */
  const fotosDe = (c) => { const l = []; JSON.stringify(c, (k, v) => { if (typeof v === "string" && /^s:/.test(v)) l.push(v.slice(2)); return v; }); return [...new Set(l)]; };

  // ------------------------------------------------------------ cores: a da clínica nunca deixa o texto ilegível
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (l) => "#" + l.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  const luz = (h) => { const [r, b, z] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * b + 0.0722 * z; };
  const mistura = (a, b, p) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * p)); };
  function cores(c, fundo) { let t = /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#26364d"; for (let i = 0; i < 20 && 1.05 / (luz(t) + 0.05) < 5; i++) t = mistura(t, "#101418", 0.12); const c1 = mistura(t, "#ffffff", 0.93), pg = fundo === "suave" ? mistura(t, "#ffffff", 0.95) : "#ffffff", br = pg === "#ffffff"; return { "--c": t, "--c1": c1, "--c2": mistura(t, "#ffffff", 0.82), "--ct": mistura(t, "#14181d", 0.62), "--pg": pg, "--pgt": pg + "dc", "--a": br ? c1 : "#ffffff", "--b": br ? "#ffffff" : pg }; } // --a: cartão sobre a página; --b: cartão dentro de uma faixa

  // ------------------------------------------------------------ desenho
  const IC = { wa: "M3 21l1.6-4.6A8.500 8.500 0 1 1 7.700 19.600zM9 9.500c0 3 2.500 5.500 5.500 5.500l1.200-1.400-2-1-1 .8c-1-.5-1.800-1.300-2.300-2.300l.8-1-1-2z", menu: "M4 8h16M4 16h16", x: "M6 6l12 12M18 6 6 18", seta: "M5 12h14M13 6l6 6-6 6", pino: "M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", fone: "M6 3.500h3.200l1.600 4.400-2.300 1.400a11 11 0 0 0 6.200 6.200l1.400-2.300 4.400 1.600v3.200a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4 5.700a2 2 0 0 1 2-2.200z", insta: "M8 3.500h8A4.500 4.500 0 0 1 20.500 8v8a4.500 4.500 0 0 1-4.500 4.500H8A4.500 4.500 0 0 1 3.500 16V8A4.500 4.500 0 0 1 8 3.500zM12 15.800a3.800 3.800 0 1 0 0-7.600 3.800 3.800 0 0 0 0 7.600zM17 7h.01", hora: "M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM12 7.500V12l3 2" };
  const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  /** raiz: onde desenhar · d: dados públicos (rota "clinica") · c: conteúdo · o: { base (pasta das fotos prontas), fotos (endereço das fotos da clínica), pagina, abrir(qual), ir(slug), previa } */
  function desenhar(raiz, d, c, o) {
    c = arruma(c); const doc = raiz.ownerDocument, est = c.estilo, pag = c.paginas.find((p) => p.on && p.slug === o.pagina) || null, L = (pag ? pag.secoes : c.secoes).filter((s) => s.on);
    const el = (t, cls, txt, at) => { const e = doc.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; for (const k in at || {}) if (at[k] != null) e.setAttribute(k, at[k]); return e; };
    const ic = (n) => { const s = doc.createElementNS("http://www.w3.org/2000/svg", "svg"), p = doc.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "sc-ic"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", IC[n]); s.appendChild(p); return s; };
    const foto = (f, alt, cls) => { const i = el("img", cls || "", null, { alt: alt || "", loading: "lazy", decoding: "async" }); i.src = f.startsWith("p:") ? o.base + "img/site/" + f.slice(2) + ".webp" : o.fotos + f.slice(2); i.onerror = () => { i.style.visibility = "hidden"; }; return i; };
    // na prévia, cada texto sabe de onde veio (data-k) e pode ser escrito ali mesmo; foto também diz qual é
    const liga = (e, k, eFoto) => { if (o.previa) { e.dataset.k = k; if (eFoto || e.tagName === "IMG") e.dataset.foto = "1"; else { e.setAttribute("contenteditable", "plaintext-only"); e.spellcheck = false; } } return e; };
    const paras = (cls, x) => { const b = el("div", cls); for (const p of String(x || "").split(/\n+/)) if (p.trim()) b.appendChild(el("p", "", p.trim())); return b; };
    const fora = (h, cls) => { const a = el("a", cls || "", null, { href: h, target: "_blank", rel: "noopener noreferrer" }); if (o.previa) a.onclick = (e) => e.preventDefault(); return a; };
    const num = c.whats ? (c.whats.length <= 11 ? "55" : "") + c.whats : "", zap = num && "https://wa.me/" + num, nome = d.clinica || "Clínica";
    const botao = (t, cls, fn) => { const b = el("button", "sc-b" + (cls ? " " + cls : ""), t, { type: "button" }); b.onclick = fn; return b; };
    const agendar = (cls, t) => { if (d.marcar) return botao(t || "Agendar", cls, () => o.abrir("")); if (!zap) return null; const a = fora(zap, "sc-b" + (cls ? " " + cls : "")); a.textContent = t || "Agendar"; return a; };
    const area = (cls) => (d.marcar && d.area ? botao("Área do paciente", cls, () => o.abrir("area")) : null);
    const vai = (id) => (e) => { e.preventDefault(); const x = raiz.querySelector("#s-" + id); fechaMenu(); if (x) x.scrollIntoView({ behavior: "smooth", block: "start" }); };
    raiz.replaceChildren(); raiz.className = "sc sc-" + est.letra + " sc-canto-" + est.canto + " sc-capa-" + est.capa; const cs = cores(est.cor || d.cor, est.fundo); for (const k in cs) raiz.style.setProperty(k, cs[k]);

    // topo
    const top = el("header", "sc-topo"), marca = el("a", "sc-marca", null, { href: "#", "aria-label": nome + ", início" }), nav = el("nav", "sc-nav", null, { "aria-label": "Menu do site" }), acoes = el("div", "sc-acoes");
    if (c.logo) marca.appendChild(foto(c.logo, nome)); // R9.84: logo só do site
    else if (/^data:image\/(png|webp|jpeg);base64,/.test(d.logo || "")) { const l = el("img", "", null, { alt: nome }); l.src = d.logo; marca.appendChild(l); } else marca.textContent = nome;
    marca.onclick = (e) => { e.preventDefault(); o.ir(""); };
    const MENU = { sobre: "Sobre", tratamentos: "Tratamentos", equipe: "Equipe", galeria: "Fotos", contato: "Contato" };
    if (!pag) for (const s of L) if (MENU[s.tipo]) { const a = el("a", "", MENU[s.tipo], { href: "#" + s.id }); a.onclick = vai(s.id); nav.appendChild(a); }
    if (pag) { const a = el("a", "", "Início", { href: "#" }); a.onclick = (e) => { e.preventDefault(); fechaMenu(); o.ir(""); }; nav.appendChild(a); }
    for (const p of c.paginas) if (p.on) { const a = el("a", "", p.nome, { href: "#/" + p.slug, "aria-current": pag === p ? "page" : null }); a.onclick = (e) => { e.preventDefault(); fechaMenu(); o.ir(p.slug); }; nav.appendChild(a); }
    const ar = area("sc-leve"); if (ar) nav.appendChild(ar);
    const men = el("button", "sc-men", null, { type: "button", "aria-label": "Abrir o menu", "aria-expanded": "false" }); men.appendChild(ic("menu"));
    const fechaMenu = () => { top.classList.remove("on"); men.setAttribute("aria-expanded", "false"); men.replaceChildren(ic("menu")); }; men.onclick = () => { const on = top.classList.toggle("on"); men.setAttribute("aria-expanded", String(on)); men.replaceChildren(ic(on ? "x" : "menu")); };
    const ag0 = agendar("sc-p"); if (ag0) acoes.appendChild(ag0); acoes.appendChild(men); top.append(marca, nav, acoes);
    const main = el("main", "sc-main"); let banco = false; const usa = (f) => { if (/^p:/.test(f || "")) banco = true; return f; };

    const cab = (s, b) => { if (s.t) b.appendChild(liga(el("h2", "sc-t", s.t), "t")); if (s.x) b.appendChild(liga(paras("sc-x", s.x), "x")); return b; };
    const S = {
      capa(s) {
        const b = el("section", "sc-capa"), t = el("div", "sc-capa-t"), bs = el("div", "sc-bs"); t.append(liga(el("h1", "", s.t || nome), "t")); if (s.x) t.appendChild(liga(paras("sc-x", s.x), "x"));
        for (const x of [agendar("sc-p sc-g", c.botao || "Agendar consulta"), area("sc-v sc-g")]) if (x) bs.appendChild(x); t.appendChild(bs);
        if (est.capa !== "limpa" && s.f) { const f = foto(usa(s.f), "", "sc-capa-f" + (s.f === "p:sorriso" ? " sc-dir" : "")); f.loading = "eager"; f.setAttribute("fetchpriority", "high"); b.appendChild(f); } else b.classList.add("sc-sem"); b.appendChild(t); return b;
      },
      sobre(s) { const b = el("section", "sc-s sc-duas" + (s.f ? "" : " sc-uma")), t = el("div"); cab(s, t); b.appendChild(t); if (s.f) b.appendChild(liga(foto(usa(s.f), "", "sc-foto"), "f")); return b; },
      tratamentos(s) { if (!s.itens.some((i) => i.t)) return null; const b = el("section", "sc-s"), l = el("div", "sc-tr"); cab(s, b); s.itens.forEach((i, n) => { if (!i.t) return; const x = el("div"); x.append(liga(el("h3", "", i.t), `itens.${n}.t`), liga(el("p", "", i.x), `itens.${n}.x`)); l.appendChild(x); }); b.appendChild(l); return b; },
      equipe(s) {
        const ps = s.equipe.filter((p) => p.on); if (!ps.length) return null; const b = el("section", "sc-s"), l = el("div", "sc-eq"); cab(s, b);
        for (const p of ps) { const x = el("figure"), leg = el("figcaption"), so = p.nome.replace(/^dra?\.?\s+/i, "").split(/\s+/); const q = `equipe.${p.id || s.equipe.indexOf(p)}.`; x.appendChild(p.f ? liga(foto(usa(p.f), p.nome), q + "f") : liga(el("span", "sc-ini", (so[0][0] || "") + (so.length > 1 ? so[so.length - 1][0] : ""), { "aria-hidden": "true" }), q + "f", true)); leg.append(liga(el("b", "", p.nome), q + "nome")); if (p.esp) leg.appendChild(liga(el("span", "", p.esp), q + "esp")); if (p.cro) leg.appendChild(liga(el("small", "", p.cro), q + "cro")); x.appendChild(leg); l.appendChild(x); }
        b.appendChild(l); return b;
      },
      galeria(s) { if (!s.fotos.length) return null; const b = el("section", "sc-s"), l = el("div", "sc-gal n" + Math.min(s.fotos.length, 4)); cab(s, b); s.fotos.forEach((f, n) => l.appendChild(liga(foto(usa(f), /^s:/.test(f) ? "Foto da clínica" : ""), "fotos." + n))); b.appendChild(l); return b; },
      agendar(s) {
        const bt = agendar("sc-p sc-g", d.marcar ? "Ver todos os horários" : "Falar com a clínica"); if (!bt) return null; const b = el("section", "sc-s sc-faixa"), t = el("div"), h = el("div", "sc-hs"); cab(s, t); t.appendChild(bt); b.appendChild(t);
        for (const x of d.marcar ? d.proximos || [] : []) { const [, m, dd] = x.dia.split("-"), l = el("div"), ps = el("div"); l.append(el("b", "", DIAS[new Date(x.dia + "T12:00:00").getDay()] + ", " + dd + "/" + m), ps); for (const v of x.vagas) ps.appendChild(botao(v, "sc-h", () => o.abrir(""))); h.appendChild(l); }
        if (h.childNodes.length) b.appendChild(h); else b.classList.add("sc-so"); return b;
      },
      paciente(s) { const a = area("sc-v sc-g"); if (!a) return null; a.textContent = "Entrar"; const b = el("section", "sc-s sc-pac"), t = el("div"); cab(s, t); b.append(t, a); return b; },
      convenios(s) { const l = (d.convenios || []).filter(Boolean); if (!l.length) return null; const b = el("section", "sc-s"), x = el("div", "sc-conv"); cab(s, b); for (const n of l) x.appendChild(el("span", "", typeof n === "string" ? n : n.nome || "")); b.appendChild(x); return b; },
      duvidas(s) { const l = s.itens.filter((i) => i.t && i.x); if (!l.length) return null; const b = el("section", "sc-s sc-duv"), x = el("div"); cab(s, b); for (const i of l) { const n = s.itens.indexOf(i), q = el(o.previa ? "div" : "details", "sc-q"); q.append(liga(el(o.previa ? "div" : "summary", "sc-qt", i.t), `itens.${n}.t`), liga(paras("sc-r", i.x), `itens.${n}.x`)); x.appendChild(q); } b.appendChild(x); return b; }, // na prévia fica aberta, para escrever
      etapas(s) { const b = S.tratamentos(s); if (b) b.classList.add("sc-etp"); return b; },
      destaques(s) { const b = S.tratamentos(s); if (b) b.classList.add("sc-dst"); return b; },
      contato(s) {
        const b = el("section", "sc-s sc-cont"), l = el("div", "sc-ct"); cab(s, b); const lin = (n, t, a, h) => { const x = h ? fora(h) : el("div"); const tx = el("span"); tx.append(el("b", "", t)); if (a) tx.appendChild(el("small", "", a)); x.append(ic(n), tx); l.appendChild(x); };
        const uns = (d.unidades || []).filter((u) => u.endereco); for (const u of uns.length ? uns : d.endereco ? [{ nome: "", endereco: d.endereco }] : []) lin("pino", u.endereco, u.nome ? u.nome + " · Como chegar" : "Como chegar", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(nome + ", " + u.endereco));
        const hr = c.horario || String(d.horario || "").replace(/^Atendimento: /, "").replace(/\.$/, ""); if (hr) lin("hora", hr[0].toUpperCase() + hr.slice(1), "Horário de atendimento");
        if (d.telefone) lin("fone", d.telefone, "Ligar", "tel:+" + ((t) => (t.length <= 11 ? "55" + t : t))(String(d.telefone).replace(/\D/g, ""))); if (zap) lin("wa", "WhatsApp", "Conversar", zap); if (c.insta) lin("insta", "@" + c.insta, "Instagram", "https://www.instagram.com/" + c.insta + "/");
        if (!l.childNodes.length) return null; b.appendChild(l); return b;
      },
      texto(s) { return S.sobre(s); },
    };
    if (pag) main.classList.add("sc-pag");
    for (const s of L) { const b = S[s.tipo](s); if (b) { if (s.v) b.classList.add("sc-v-" + s.v); if (s.fundo) b.classList.add("sc-fd", "sc-fd-" + s.fundo); b.id = "s-" + s.id; b.dataset.s = s.id; main.appendChild(b); } }
    // rodapé: quem é e quem responde pela clínica (Código de Ética Odontológica, art. 43); o Prontudoc só aparece aqui
    const fem = /^dra\b/i.test(c.rt.nome), pe = el("footer", "sc-pe"), dados = el("div"); dados.appendChild(el("b", "", nome)); for (const x of [c.rt.nome && "Responsável técnic" + (fem ? "a: " : "o: ") + c.rt.nome + ", cirurgi" + (fem ? "ã" : "ão") + "-dentista" + (c.rt.cro ? ", " + c.rt.cro : ""), d.cnpj, banco && "Algumas fotos são ilustrativas."]) if (x) dados.appendChild(el("span", "", x));
    const pr = fora(o.base + "legal.html#paciente"); pr.textContent = "Privacidade"; const fe = fora(o.base + "app"); fe.textContent = "Feito por Prontudoc"; const lk = el("div", "sc-pe-l"); lk.append(pr, fe); pe.append(dados, lk);
    raiz.append(top, main, pe); if (zap) { const w = fora(zap, "sc-wa"); w.setAttribute("aria-label", "Conversar pelo WhatsApp"); w.appendChild(ic("wa")); raiz.appendChild(w); const capa = main.querySelector(".sc-capa"), IO = doc.defaultView.IntersectionObserver; if (capa && IO) { w.classList.add("sc-fora"); new IO((e) => w.classList.toggle("sc-fora", e[0].isIntersecting), { threshold: 0.35 }).observe(capa); } } // na abertura os botões já estão lá
    return c;
  }
  const API = { LIM, PRONTAS, TIPOS, UNICAS, VAR, FUNDOS, CORES, TEMAS, vestir, gerar, arruma, desenhar, fotosDe, tratamentosDe, cores, novoId, norm };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else g.PDSite = API;
})(typeof window !== "undefined" ? window : globalThis);
