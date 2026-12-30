// Prontudoc R9.99 · o site da clínica: escreve sozinho a primeira versão (gerar), veste com um modelo (vestir), confere o que foi guardado (arruma) e desenha (desenhar).
// O mesmo arquivo desenha a página pública (portal/clinica.html) e a prévia do editor (site.html). Tudo entra como texto: o que a clínica escreve nunca vira HTML.
(function (g) {
  "use strict";
  const LIM = { t: 90, x: 700, itens: 12, fotos: 12, pares: 6, secoes: 16, paginas: 5 };
  // fotos de banco gratuito (Unsplash) que completam o site de quem ainda não pôs as suas: docs/CREDITOS_FOTOS_PAGINA_INICIAL.md
  const PRONTAS = [["sorriso", "Sorriso"], ["sorriso-2", "Sorriso ao ar livre"], ["sorriso-3", "Sorriso com óculos"], ["sorriso-4", "Sorriso maduro"], ["sorriso-5", "Sorriso leve"], ["recepcao", "Recepção clara"], ["balcao", "Balcão"], ["consultorio", "Consultório claro"], ["sala", "Sala de atendimento"], ["cadeira", "Cadeira"], ["raio-x", "Exame"], ["instrumentos", "Instrumentos"]];
  // tipo → [nome na tela, campos]. Campos: t título, x texto, f foto, i itens [título, texto], g galeria, e equipe
  const TIPOS = { capa: ["Abertura", "txf"], sobre: ["Sobre", "txf"], tratamentos: ["Tratamentos", "txi"], equipe: ["Equipe", "txe"], galeria: ["Fotos", "txg"], agendar: ["Agendar", "tx"], paciente: ["Seu tratamento", "tx"], convenios: ["Convênios", "tx"], duvidas: ["Perguntas", "ti"], etapas: ["Passo a passo", "txi"], destaques: ["Destaques", "ti"], contato: ["Contato", "tx"], antesdepois: ["Antes e depois", "tx"], avaliacoes: ["Avaliações", "tx"], texto: ["Texto livre", "txf"] };
  const UNICAS = new Set(["capa", "equipe", "agendar", "paciente", "convenios", "contato", "antesdepois", "avaliacoes"]); // uma de cada por página
  // jeito de mostrar cada seção (o primeiro é o de fábrica) e fundo dela
  const LADOS = [["dir", "Foto à direita"], ["esq", "Foto à esquerda"], ["larga", "Foto larga"]], VAR = { sobre: LADOS, texto: LADOS, tratamentos: [["lista", "Lista"], ["cartoes", "Colunas"], ["foto", "Com foto"]], equipe: [["alto", "Retrato"], ["redondo", "Redonda"]], galeria: [["grade", "Grade"], ["faixa", "Deslizar"]], duvidas: [["lado", "Título ao lado"], ["meio", "No centro"]] };
  const FUNDOS = [["", "Nenhum"], ["suave", "Suave"], ["cor", "Colorido"]], FUNDO0 = { agendar: "suave", paciente: "cor" };
  const CORES = [["Marinho", "#26364d"], ["Azul", "#2f6db5"], ["Petróleo", "#2f7482"], ["Sálvia", "#4e7d6a"], ["Lavanda", "#7465b0"], ["Rosé", "#b0567a"], ["Coral", "#c4574f"], ["Grafite", "#4a525c"]];
  // R9.99 · abertura: quanto a foto ocupa, onde fica o texto e o véu que garante a leitura (o primeiro é o de fábrica e o de quem já tinha site)
  const ALT = [["media", "Média"], ["baixa", "Baixa"], ["cheia", "Cheia"], ["inteira", "Inteira"]], TXT = [["sobre", "Na imagem"], ["baixo", "Embaixo"], ["sem", "Sem texto"]], VEU = [["escuro", "Escurecer"], ["claro", "Clarear"]], FORMA = [["", "Variado"], ["pe", "Em pé"], ["quadrada", "Quadrada"], ["deitada", "Deitada"]];
  // modelos prontos: mudam só a aparência; textos, fotos, ordem e cor da clínica ficam. [id, nome, estilo, jeitos por tipo, fundos por tipo]
  const TEMAS = [
    ["claro", "Ateliê", { letra: "leve", capa: "lado", canto: "suave", fundo: "branco", foto: "" }, { sobre: "larga", tratamentos: "lista" }, { paciente: "suave", agendar: "" }],
    ["sereno", "Fachada", { letra: "leve", capa: "banner", canto: "suave", fundo: "branco", foto: "" }, { tratamentos: "foto" }, {}],
    ["revista", "Revista", { letra: "fina", capa: "faixa", canto: "reto", fundo: "branco", foto: "pe" }, { sobre: "esq", tratamentos: "lista" }, { agendar: "cor", paciente: "" }],
    ["acolhedor", "Casa", { letra: "fina", capa: "cartao", canto: "redondo", fundo: "suave", foto: "" }, { tratamentos: "cartoes", equipe: "redondo", duvidas: "meio" }, { agendar: "" }],
    ["moderno", "Moderno", { letra: "moderna", capa: "foto", canto: "redondo", fundo: "branco", foto: "quadrada" }, { tratamentos: "foto", galeria: "faixa" }, { tratamentos: "suave", agendar: "" }],
    ["direto", "Só letras", { letra: "leve", capa: "limpa", canto: "reto", fundo: "suave", foto: "deitada" }, { sobre: "larga", tratamentos: "cartoes", galeria: "faixa" }, { agendar: "cor", paciente: "" }]];
  const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const TRATA = [
    [/geral|avalia/, "Consulta e prevenção", "Avaliação, limpeza e orientação para manter a boca saudável."], [/geral|dentistic|restaur/, "Restaurações", "Reparo de dentes com cárie ou pequenas fraturas, na cor do dente."],
    [/dentistic|estetic/, "Estética do sorriso", "Clareamento, facetas e restaurações estéticas, sempre depois de uma avaliação."], [/orto(?!gnat)/, "Ortodontia", "Aparelhos e alinhadores para posicionar os dentes e ajustar a mordida."],
    [/implant/, "Implantes", "Reposição de dentes perdidos, com planejamento por imagem."], [/protes/, "Próteses", "Coroas e próteses fixas ou removíveis para devolver a mastigação."], [/endo/, "Tratamento de canal", "Cuidado com a parte interna do dente quando há inflamação ou infecção."],
    [/perio/, "Gengiva", "Tratamento da gengiva e do osso que sustentam os dentes."], [/cirurg|buco/, "Cirurgia oral", "Extrações e cirurgias da boca, com orientação antes e depois."], [/odontoped|pediatr/, "Crianças", "Atendimento de bebês, crianças e adolescentes, no ritmo de cada um."],
    [/hof|harmoniz/, "Harmonização orofacial", "Procedimentos da face feitos por cirurgião-dentista, com planejamento."], [/dtm|orofacial$/, "Dor na face e ATM", "Avaliação de dor na mandíbula, estalos e bruxismo."], [/estomat/, "Saúde da boca", "Diagnóstico de feridas, manchas e outras alterações da boca."],
    [/especiais|pne/, "Pacientes com necessidades especiais", "Atendimento adaptado às necessidades de cada pessoa."], [/sono/, "Odontologia do sono", "Aparelhos para ronco e apneia, junto com o médico."], [/radiolog/, "Exames de imagem", "Radiografias e tomografias para apoiar o diagnóstico."]];
  const texto = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").replace(/ {2,}/g, " ").trim().slice(0, n);
  const fotoOk = (f) => (/^s:[a-z0-9]{8,40}\.(webp|jpg|png)$/.test(f || "") || PRONTAS.some((p) => "p:" + p[0] === f) ? f : "");
  const ponto = (p, d) => (Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v)) ? p.map((v) => Math.round(Math.max(0, Math.min(100, v)))) : d);
  /** Endereço das avaliações: só aceita página do próprio Google. */
  const linkGoogle = (v) => { try { const u = new URL(String(v || "").trim().replace(/^(?!https?:)/i, "https://").replace(/^http:/i, "https:")); return u.protocol === "https:" && !u.username && /^(g\.page|goo\.gl|maps\.app\.goo\.gl|share\.google|((www|maps|search)\.)?google\.com(\.br)?)$/.test(u.hostname) && u.href.length <= 600 ? u.href : ""; } catch (e) { return ""; } };
  const novoId = () => Math.random().toString(36).slice(2, 9);
  const lista = (l, e) => { const x = l.filter(Boolean); return x.length < 2 ? x.join("") : x.slice(0, -1).join(", ") + " " + (e || "e") + " " + x[x.length - 1]; };
  function tratamentosDe(esp) { const l = (esp || []).map(norm).filter(Boolean), r = TRATA.filter((t) => (l.length ? l.concat("avaliacao") : ["geral", "dentistica", "endo"]).some((e) => t[0].test(e))); return r.slice(0, 9).map(([, t, x]) => ({ t, x })); }

  /** A primeira versão do site, pronta para publicar, só com o que o Prontudoc já sabe da clínica. d = { clinica, cidade, esp, equipe:[{id,nome,cro,esp,foto}], convenios, whats, rt:{nome,cro}, marcar, area } */
  function gerar(d) {
    const nome = texto(d.clinica, 80) || "Clínica", tr = tratamentosDe(d.esp), so = (d.equipe || []).length < 2, conv = (d.convenios || []).length;
    const resumo = lista(tr.slice(0, 3).map((t, i) => (i ? t.t.toLowerCase() : t.t))) + (d.cidade ? " em " + texto(d.cidade, 60) : "") + ". Atendimento com hora marcada.";
    const s = (tipo, x) => Object.assign({ id: tipo, tipo, on: true, t: "", x: "" }, x);
    return arruma({ v: 1, estilo: { ...TEMAS[0][2], cor: "" }, botao: "", whats: d.whats || "", insta: "", horario: "", rt: d.rt || {},
      secoes: [
        s("capa", { t: d.cidade ? "Dentista em " + texto(d.cidade, 60) + "." : nome, x: resumo, f: "p:sorriso" }),
        s("sobre", { v: "larga", t: "Como é a primeira consulta", x: "Começa por uma conversa e um exame. A gente explica o que encontrou e o que dá para esperar.\nO plano de tratamento vai por escrito, etapa por etapa, e você decide com calma.", f: "p:recepcao" }),
        s("tratamentos", { t: "Tratamentos", itens: tr }),
        s("agendar", { fundo: "", t: "Próximos horários", x: "Escolha um e confirme pelo celular." }),
        s("etapas", { t: "Como funciona", itens: [{ t: "Você marca", x: "Pelo site ou pelo WhatsApp, no horário que preferir." }, { t: "A gente conversa", x: "Exame, dúvidas e um plano explicado passo a passo." }, { t: "Você decide", x: "O tratamento começa quando você se sentir seguro." }] }),
        s("equipe", { t: so ? "Quem cuida de você" : "Nossa equipe", equipe: d.equipe || [] }),
        s("galeria", { on: false, t: "Conheça o espaço", fotos: ["p:consultorio", "p:balcao", "p:sala"] }),
        s("antesdepois", { on: false, t: "Antes e depois", x: "Resultado de cada pessoa. O seu caso pode ser diferente." }),
        s("avaliacoes", { on: false, t: "Avaliações no Google", x: "Leia o que os pacientes escreveram." }),
        s("paciente", { fundo: "suave", t: "Já se trata aqui?", x: "Veja as próximas consultas, o que falta fazer e o orçamento." }),
        s("convenios", { on: !!conv, t: "Convênios" }),
        s("duvidas", { t: "Perguntas comuns", itens: [{ t: "Como marco uma consulta?", x: "Toque em Marcar consulta e escolha o dia e o horário. Se preferir, fale com a gente." }, { t: "O que levo na primeira consulta?", x: "Um documento com foto, a carteirinha do convênio, se tiver, e exames ou radiografias recentes." }, { t: "Preciso remarcar. E agora?", x: "Você mesmo muda ou desmarca por aqui, com antecedência." }] }),
        s("contato", { t: "Onde estamos", mapa: true }),
      ], paginas: [] });
  }
  /** Confere tudo o que veio do banco ou do editor: só os tipos conhecidos, com tamanho limitado e foto da clínica ou do banco pronto. */
  function arruma(c) {
    c = c && typeof c === "object" ? c : {}; const e = c.estilo || {}, um = (v, l) => (l.includes(v) ? v : l[0]), rt = c.rt || {};
    const secoes = (l, inicio) => { const ja = new Set(), ids = new Set(); return (Array.isArray(l) ? l : []).filter((s) => { if (!s || !Object.prototype.hasOwnProperty.call(TIPOS, s.tipo) || (UNICAS.has(s.tipo) && ja.has(s.tipo)) || (s.tipo === "capa" && !inicio)) return false; ja.add(s.tipo); return true; }).slice(0, LIM.secoes).map((s, n) => {
      let id = /^[a-z0-9-]{1,20}$/.test(s.id || "") ? s.id : novoId(); while (ids.has(id)) id = novoId(); ids.add(id); const k = TIPOS[s.tipo][1], r = { id, tipo: s.tipo, on: s.on !== false, t: texto(s.t, LIM.t) };
      if (VAR[s.tipo]) r.v = um(s.v || (!inicio && n % 2 ? "esq" : ""), VAR[s.tipo].map((v) => v[0])); if (s.tipo !== "capa") r.fundo = um(s.fundo == null ? FUNDO0[s.tipo] : s.fundo, FUNDOS.map((v) => v[0]));
      if (k.includes("x")) r.x = texto(s.x, LIM.x); if (k.includes("f")) r.f = fotoOk(s.f);
      if (s.tipo === "capa") Object.assign(r, { fc: fotoOk(s.fc), pos: ponto(s.pos, r.f === "p:sorriso" ? [76, 30] : [50, 50]), posc: ponto(s.posc, r.fc ? [50, 50] : ponto(s.pos, r.f === "p:sorriso" ? [76, 30] : [50, 50])), alt: um(s.alt, ALT.map((v) => v[0])), tx: um(s.tx, TXT.map((v) => v[0])), veu: um(s.veu, VEU.map((v) => v[0])) });
      if (s.tipo === "contato") Object.assign(r, { mapa: s.mapa === true, hora: s.hora !== false }); if (s.tipo === "avaliacoes") r.link = linkGoogle(s.link);
      if (s.tipo === "antesdepois") r.pares = (Array.isArray(s.pares) ? s.pares : []).slice(0, LIM.pares).map((p) => { const so = (f) => (fotoOk(f).startsWith("s:") ? f : ""); return { a: so(p && p.a), b: so(p && p.b), x: texto(p && p.x, 160), ok: !!p && p.ok === true }; });
      if (k.includes("i")) r.itens = (Array.isArray(s.itens) ? s.itens : []).slice(0, LIM.itens).map((i) => ({ t: texto(i && i.t, LIM.t), x: texto(i && i.x, 400) }));
      if (k.includes("g")) r.fotos = (Array.isArray(s.fotos) ? s.fotos : []).map(fotoOk).filter(Boolean).slice(0, LIM.fotos);
      if (k.includes("e")) r.equipe = (Array.isArray(s.equipe) ? s.equipe : []).slice(0, 20).map((p) => ({ id: texto(p && p.id, 40), on: !(p && p.on === false), nome: texto(p && p.nome, 80), cro: texto(p && p.cro, 40), esp: texto(p && p.esp, 90), f: fotoOk(p && p.f) })).filter((p) => p.nome);
      return r; }); };
    const nomes = new Set();
    return { v: 1, ...(fotoOk(c.logo).startsWith("s:") ? { logo: c.logo } : {}), estilo: { letra: um(e.letra, ["fina", "moderna", "leve"]), capa: um(e.capa, ["foto", "lado", "limpa", "cartao", "faixa", "banner"]), canto: um(e.canto, ["redondo", "suave", "reto"]), fundo: um(e.fundo, ["branco", "suave"]), foto: um(e.foto, FORMA.map((v) => v[0])), cor: /^#[0-9a-f]{6}$/i.test(e.cor || "") ? e.cor : "" },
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
  function cores(c, fundo) { let t = /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#26364d"; for (let i = 0; i < 20 && 1.05 / (luz(t) + 0.05) < 5.2; i++) t = mistura(t, "#101418", 0.12); const c1 = mistura(t, "#ffffff", 0.93), pg = fundo === "suave" ? mistura(t, "#ffffff", 0.95) : "#ffffff", br = pg === "#ffffff"; return { "--c": t, "--c1": c1, "--c2": mistura(t, "#ffffff", 0.82), "--ct": mistura(t, "#14181d", 0.62), "--pg": pg, "--pgt": pg + "dc", "--a": br ? c1 : "#ffffff", "--b": br ? "#ffffff" : pg }; } // --a: cartão sobre a página; --b: cartão dentro de uma faixa

  // ------------------------------------------------------------ desenho
  const IC = { wa: "M3 21l1.6-4.6A8.500 8.500 0 1 1 7.700 19.600zM9 9.500c0 3 2.500 5.500 5.500 5.500l1.200-1.400-2-1-1 .8c-1-.5-1.800-1.300-2.300-2.300l.8-1-1-2z", menu: "M4 8h16M4 16h16", x: "M6 6l12 12M18 6 6 18", seta: "M5 12h14M13 6l6 6-6 6", pino: "M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", fone: "M6 3.500h3.200l1.600 4.400-2.300 1.400a11 11 0 0 0 6.200 6.200l1.400-2.300 4.400 1.600v3.200a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4 5.700a2 2 0 0 1 2-2.200z", insta: "M8 3.500h8A4.500 4.500 0 0 1 20.500 8v8a4.500 4.500 0 0 1-4.500 4.500H8A4.500 4.500 0 0 1 3.500 16V8A4.500 4.500 0 0 1 8 3.500zM12 15.800a3.800 3.800 0 1 0 0-7.600 3.800 3.800 0 0 0 0 7.600zM17 7h.01", hora: "M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM12 7.500V12l3 2" };
  const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  /** raiz: onde desenhar · d: dados públicos (rota "clinica") · c: conteúdo · o: { base (pasta das fotos prontas), fotos (endereço das fotos da clínica), pagina, abrir(qual), ir(slug), previa } */
  function desenhar(raiz, d, c, o) {
    c = arruma(c); const doc = raiz.ownerDocument, est = c.estilo, pag = c.paginas.find((p) => p.on && p.slug === o.pagina) || null, L = (pag ? pag.secoes : c.secoes).filter((s) => s.on);
    const el = (t, cls, txt, at) => { const e = doc.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; for (const k in at || {}) if (at[k] != null) e.setAttribute(k, at[k]); return e; };
    const ic = (n) => { const s = doc.createElementNS("http://www.w3.org/2000/svg", "svg"), p = doc.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "sc-ic"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", IC[n]); s.appendChild(p); return s; };
    const urlDe = (f) => (f.startsWith("p:") ? o.base + "img/site/" + f.slice(2) + ".webp" : o.fotos + f.slice(2));
    const foto = (f, alt, cls) => { const i = el("img", cls || "", null, { alt: alt || "", loading: o.previa ? "eager" : "lazy", decoding: o.previa ? "sync" : "async" }); i.src = urlDe(f); i.onerror = () => { i.style.visibility = "hidden"; }; return i; };
    // na prévia, cada texto sabe de onde veio (data-k) e pode ser escrito ali mesmo; foto também diz qual é
    const liga = (e, k, eFoto) => { if (o.previa) { e.dataset.k = k; if (eFoto || e.tagName === "IMG") e.dataset.foto = "1"; else { e.setAttribute("contenteditable", "plaintext-only"); e.spellcheck = false; } } return e; };
    const paras = (cls, x) => { const b = el("div", cls); for (const p of String(x || "").split(/\n+/)) if (p.trim()) b.appendChild(el("p", "", p.trim())); return b; };
    const fora = (h, cls) => { const a = el("a", cls || "", null, { href: h, target: "_blank", rel: "noopener noreferrer" }); if (o.previa) a.onclick = (e) => e.preventDefault(); return a; };
    const num = c.whats ? (c.whats.length <= 11 ? "55" : "") + c.whats : "", zap = num && "https://wa.me/" + num, nome = d.clinica || "Clínica";
    const botao = (t, cls, fn) => { const b = el("button", "sc-b" + (cls ? " " + cls : ""), t, { type: "button" }); b.onclick = fn; return b; };
    const MARCAR = "Marcar consulta", TRATA_ = "Veja seu tratamento", agendar = (cls, t) => { if (d.marcar) return botao(t || MARCAR, cls, () => o.abrir("")); if (!zap) return null; const a = fora(zap, "sc-b" + (cls ? " " + cls : "")); a.textContent = t || MARCAR; return a; };
    const area = (cls) => (d.marcar && d.area ? botao(TRATA_, cls, () => o.abrir("area")) : null);
    const vai = (id) => (e) => { e.preventDefault(); const x = raiz.querySelector("#s-" + id); fechaMenu(); if (x) x.scrollIntoView({ behavior: "smooth", block: "start" }); };
    raiz.replaceChildren(); raiz.className = "sc sc-" + est.letra + " sc-canto-" + est.canto + " sc-capa-" + est.capa + (est.foto ? " sc-fo-" + est.foto : "") + (o.previa ? " sc-previa" : ""); const cs = cores(est.cor || d.cor, est.fundo); for (const k in cs) raiz.style.setProperty(k, cs[k]);

    // topo
    const top = el("header", "sc-topo"), marca = el("a", "sc-marca", null, { href: "#", "aria-label": nome + ", início" }), nav = el("nav", "sc-nav", null, { "aria-label": "Menu do site" }), acoes = el("div", "sc-acoes");
    if (c.logo) marca.appendChild(foto(c.logo, nome)); // R9.84: logo só do site
    else if (/^data:image\/(png|webp|jpeg);base64,/.test(d.logo || "")) { const l = el("img", "", null, { alt: nome }); l.src = d.logo; marca.appendChild(l); } else marca.textContent = nome;
    marca.onclick = (e) => { e.preventDefault(); o.ir(""); };
    const MENU = { sobre: "Sobre", tratamentos: "Tratamentos", equipe: "Equipe", galeria: "Fotos", contato: "Contato" };
    if (!pag) for (const s of L) if (MENU[s.tipo]) { const a = el("a", "", MENU[s.tipo], { href: "#" + s.id }); a.onclick = vai(s.id); nav.appendChild(a); }
    if (pag) { const a = el("a", "", "Início", { href: "#" }); a.onclick = (e) => { e.preventDefault(); fechaMenu(); o.ir(""); }; nav.appendChild(a); }
    for (const p of c.paginas) if (p.on) { const a = el("a", "", p.nome, { href: "#/" + p.slug, "aria-current": pag === p ? "page" : null }); a.onclick = (e) => { e.preventDefault(); fechaMenu(); o.ir(p.slug); }; nav.appendChild(a); }
        const men = el("button", "sc-men sc-bur", null, { type: "button", "aria-label": "Abrir o menu", "aria-expanded": "false" }); men.appendChild(ic("menu"));
    const fechaMenu = () => { top.classList.remove("on"); men.setAttribute("aria-expanded", "false"); men.replaceChildren(ic("menu")); }; men.onclick = () => { const on = top.classList.toggle("on"); men.setAttribute("aria-expanded", String(on)); men.replaceChildren(ic(on ? "x" : "menu")); };
    const wa = (cls) => { const w = fora(zap, cls); w.setAttribute("aria-label", "Conversar pelo WhatsApp"); w.appendChild(ic("wa")); return w; }, dois = () => [area("sc-v"), agendar("sc-p")].filter(Boolean); // R9.99: os dois botões de sempre, no alto e na barra do celular
    acoes.append(...dois()); if (zap) acoes.appendChild(wa("sc-men sc-zap")); acoes.appendChild(men); top.append(marca, nav, acoes);
    const main = el("main", "sc-main"); let banco = false; const usa = (f) => { if (/^p:/.test(f || "")) banco = true; return f; };

    const fotoTrat = c.secoes.flatMap((s) => (s.tipo === "galeria" ? s.fotos : [])).find((f) => /^s:/.test(f)) || "p:consultorio"; // tratamentos com foto: a do espaço da clínica, se houver
    const cab = (s, b) => { if (s.t) b.appendChild(liga(el("h2", "sc-t", s.t), "t")); if (s.x) b.appendChild(liga(paras("sc-x", s.x), "x")); return b; };
    const S = {
      capa(s) {
        const b = el("section", "sc-capa"), t = el("div", "sc-capa-t"), bs = el("div", "sc-bs"), temFoto = est.capa !== "limpa" && !!s.f, ban = est.capa === "banner" && temFoto, tx = !ban ? "sobre" : s.tx === "sobre" && s.alt === "inteira" ? "baixo" : s.tx; // imagem inteira não tem altura certa para o texto caber por cima
        t.appendChild(liga(el("h1", "", s.t || nome), "t")); if (s.x) t.appendChild(liga(paras("sc-x", s.x), "x"));
        for (const x of [agendar("sc-p sc-g", c.botao), area("sc-v sc-g")]) if (x) bs.appendChild(x); t.appendChild(bs);
        b.classList.add("sc-alt-" + s.alt, "sc-veu-" + s.veu); if (ban) b.classList.add("sc-tx-" + tx);
        if (temFoto) { const f = foto(usa(s.f), "", "sc-capa-f"), q = el("picture", "sc-capa-q"); f.loading = "eager"; f.setAttribute("fetchpriority", "high"); f.style.setProperty("--pos", s.pos.join("% ") + "%"); f.style.setProperty("--posc", s.posc.join("% ") + "%"); if (s.fc) q.appendChild(el("source", "", null, { media: "(max-width:760px)", srcset: urlDe(usa(s.fc)) })); q.appendChild(liga(f, "f")); b.appendChild(q); } else b.classList.add("sc-sem");
        b.appendChild(t); return b;
      },
      sobre(s) { const b = el("section", "sc-s sc-duas" + (s.f ? "" : " sc-uma")), t = el("div"); cab(s, t); b.appendChild(t); if (s.f) b.appendChild(liga(foto(usa(s.f), "", "sc-foto"), "f")); return b; },
      tratamentos(s) { if (!s.itens.some((i) => i.t)) return null; const b = el("section", "sc-s sc-col"), l = el("div", "sc-tr"), cb = el("div", "sc-cab"); cab(s, cb); if (cb.childNodes.length) b.appendChild(cb); if (s.v === "foto") cb.appendChild(foto(usa(fotoTrat), "", "sc-foto")); s.itens.forEach((i, n) => { if (!i.t) return; const x = el("div"); x.append(liga(el("h3", "", i.t), `itens.${n}.t`), liga(el("p", "", i.x), `itens.${n}.x`)); l.appendChild(x); }); b.appendChild(l); return b; },
      equipe(s) {
        const ps = s.equipe.filter((p) => p.on); if (!ps.length) return null; const b = el("section", "sc-s"), l = el("div", "sc-eq n" + Math.min(ps.length, 4)); cab(s, b);
        for (const p of ps) { const x = el("figure"), leg = el("figcaption"), so = p.nome.replace(/^dra?\.?\s+/i, "").split(/\s+/); const q = `equipe.${p.id || s.equipe.indexOf(p)}.`; x.appendChild(p.f ? liga(foto(usa(p.f), p.nome), q + "f") : liga(el("span", "sc-ini", (so[0][0] || "") + (so.length > 1 ? so[so.length - 1][0] : ""), { "aria-hidden": "true" }), q + "f", true)); leg.append(liga(el("b", "", p.nome), q + "nome")); if (p.esp) leg.appendChild(liga(el("span", "", p.esp), q + "esp")); if (p.cro) leg.appendChild(liga(el("small", "", p.cro), q + "cro")); x.appendChild(leg); l.appendChild(x); }
        b.appendChild(l); return b;
      },
      galeria(s) { if (!s.fotos.length) return null; const b = el("section", "sc-s"), l = el("div", "sc-gal n" + Math.min(s.fotos.length, 4)); cab(s, b); s.fotos.forEach((f, n) => l.appendChild(liga(foto(usa(f), /^s:/.test(f) ? "Foto da clínica" : ""), "fotos." + n))); b.appendChild(l); return b; },
      agendar(s) {
        const bt = agendar("sc-p sc-g", d.marcar ? "Ver todos os horários" : "Falar com a clínica"); if (!bt) return null; const b = el("section", "sc-s sc-faixa"), t = el("div", "sc-cab"), h = el("div", "sc-hs"); cab(s, t); t.appendChild(bt); b.appendChild(t);
        for (const x of d.marcar ? d.proximos || [] : []) { const [, m, dd] = x.dia.split("-"), l = el("div"), ps = el("div"); l.append(el("b", "", DIAS[new Date(x.dia + "T12:00:00").getDay()] + ", " + dd + "/" + m), ps); for (const v of x.vagas) ps.appendChild(botao(v, "sc-h", () => o.abrir(""))); h.appendChild(l); }
        if (h.childNodes.length) b.appendChild(h); else b.classList.add("sc-so"); return b;
      },
      paciente(s) { const a = area("sc-v sc-g"); if (!a) return null; const b = el("section", "sc-s sc-pac"), t = el("div"); cab(s, t); b.append(t, a); return b; },
      convenios(s) { const l = (d.convenios || []).filter(Boolean); if (!l.length) return null; const b = el("section", "sc-s sc-col"), x = el("div", "sc-conv"), cb = el("div", "sc-cab"); cab(s, cb); b.appendChild(cb); for (const n of l) x.appendChild(el("span", "", typeof n === "string" ? n : n.nome || "")); b.appendChild(x); return b; },
      duvidas(s) { const l = s.itens.filter((i) => i.t && i.x); if (!l.length) return null; const b = el("section", "sc-s sc-col sc-duv"), x = el("div"), cb = el("div", "sc-cab"); cab(s, cb); b.appendChild(cb); for (const i of l) { const n = s.itens.indexOf(i), q = el(o.previa ? "div" : "details", "sc-q"); q.append(liga(el(o.previa ? "div" : "summary", "sc-qt", i.t), `itens.${n}.t`), liga(paras("sc-r", i.x), `itens.${n}.x`)); x.appendChild(q); } b.appendChild(x); return b; }, // na prévia fica aberta, para escrever
      etapas(s) { const b = S.tratamentos(s); if (b) b.classList.add("sc-etp"); return b; },
      destaques(s) { const b = S.tratamentos(s); if (b) b.classList.add("sc-dst"); return b; },
      contato(s) {
        const b = el("section", "sc-s sc-col sc-cont"), l = el("div", "sc-ct"), cb = el("div", "sc-cab"); cab(s, cb); b.appendChild(cb); const lin = (n, t, a, h) => { const x = h ? fora(h) : el("div"); const tx = el("span"); tx.append(el("b", "", t)); if (a) tx.appendChild(el("small", "", a)); x.append(ic(n), tx); l.appendChild(x); };
        const uns = (d.unidades || []).filter((u) => u.endereco); const locais = uns.length ? uns : d.endereco ? [{ nome: "", endereco: d.endereco }] : []; for (const u of locais) lin("pino", u.endereco, u.nome ? u.nome + " · Como chegar" : "Como chegar", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(nome + ", " + u.endereco));
        const hr = c.horario || String(d.horario || "").replace(/^Atendimento: /, "").replace(/\.$/, ""); if (hr && s.hora) lin("hora", hr[0].toUpperCase() + hr.slice(1), "Horário de atendimento");
        if (d.telefone) lin("fone", d.telefone, "Ligar", "tel:+" + ((t) => (t.length <= 11 ? "55" + t : t))(String(d.telefone).replace(/\D/g, ""))); if (zap) lin("wa", "WhatsApp", "Conversar", zap); if (c.insta) lin("insta", "@" + c.insta, "Instagram", "https://www.instagram.com/" + c.insta + "/");
        if (!l.childNodes.length) return null; b.appendChild(l);
        if (s.mapa && locais.length) { const m = el("div", "sc-mapa"); m.append(ic("pino"), el("span", "", o.previa ? "O mapa do Google aparece aqui." : "Carregando o mapa")); if (!o.previa) m.appendChild(el("iframe", "", null, { src: "https://www.google.com/maps?output=embed&hl=pt-BR&q=" + encodeURIComponent(nome + ", " + locais[0].endereco), title: "Mapa", loading: "lazy", referrerpolicy: "no-referrer" })); b.appendChild(m); }
        return b;
      },
      // R9.99: só aparece o par com as duas fotos e a autorização marcada; na prévia aparecem todos, com o que falta
      antesdepois(s) {
        const ps = s.pares.filter((p) => (o.previa ? p.a || p.b : p.a && p.b && p.ok)); if (!ps.length) return null; const b = el("section", "sc-s"), l = el("div", "sc-ads n" + Math.min(ps.length, 2)); cab(s, b);
        for (const p of ps) {
          const n = s.pares.indexOf(p), f = el("figure"), q = el("div", "sc-ad"), r = el("input", "", null, { type: "range", min: "0", max: "100", value: "50", "aria-label": "Comparar antes e depois" }); q.style.setProperty("--p", "50%"); r.oninput = () => q.style.setProperty("--p", r.value + "%");
          for (const [k, t] of [["b", "Depois"], ["a", "Antes"]]) q.append(p[k] ? liga(foto(p[k], t, "sc-ad-" + k), `pares.${n}.${k}`) : el("i", "sc-ad-" + k), el("span", "sc-ad-l" + k, t)); q.append(r, el("u", "")); f.appendChild(q);
          if (p.x || !p.ok) f.appendChild(el("figcaption", "", p.ok ? p.x : "Falta marcar a autorização do paciente.")); l.appendChild(f);
        }
        b.append(l, el("p", "sc-nota", "Fotos publicadas com autorização.")); return b;
      },
      avaliacoes(s) { if (!s.link && !o.previa) return null; const b = el("section", "sc-s sc-pac"), t = el("div"), a = fora(s.link || "https://www.google.com/", "sc-b sc-v sc-g"); cab(s, t); a.textContent = s.link ? "Ver no Google" : "Falta o link do Google"; b.append(t, a); return b; },
      texto(s) { return S.sobre(s); },
    };
    if (pag) main.classList.add("sc-pag");
    for (const s of L) { const b = S[s.tipo](s); if (b) { if (s.v) b.classList.add("sc-v-" + s.v); if (s.fundo) b.classList.add("sc-fd", "sc-fd-" + s.fundo); b.id = "s-" + s.id; b.dataset.s = s.id; main.appendChild(b); } }
    // rodapé: quem é e quem responde pela clínica (Código de Ética Odontológica, art. 43); o Prontudoc só aparece aqui
    const fem = /^dra\b/i.test(c.rt.nome), pe = el("footer", "sc-pe"), dados = el("div"); dados.appendChild(el("b", "", nome)); for (const x of [c.rt.nome && "Responsável técnic" + (fem ? "a: " : "o: ") + c.rt.nome + ", cirurgi" + (fem ? "ã" : "ão") + "-dentista" + (c.rt.cro ? ", " + c.rt.cro : ""), d.cnpj, banco && "Algumas fotos são ilustrativas."]) if (x) dados.appendChild(el("span", "", x));
    const pr = fora(o.base + "legal.html#paciente"); pr.textContent = "Privacidade"; const fe = fora(o.base + "app"); fe.textContent = "Feito por Prontudoc"; const lk = el("div", "sc-pe-l"); lk.append(pr, fe); pe.append(dados, lk);
    raiz.append(top, main, pe); if (zap) { const w = wa("sc-wa"); raiz.appendChild(w); const capa = main.querySelector(".sc-capa"), IO = doc.defaultView.IntersectionObserver; if (capa && IO) { w.classList.add("sc-fora"); new IO((e) => w.classList.toggle("sc-fora", e[0].isIntersecting), { threshold: 0.35 }).observe(capa); } } // na abertura os botões já estão lá
    const bar = el("div", "sc-bar"); bar.append(...dois()); if (bar.childNodes.length) { raiz.appendChild(bar); raiz.classList.add("sc-combar"); }
    // o menu vira botão quando não cabe (muitas páginas, logo comprido), e não só no celular
    const JR = doc.defaultView, cabe = () => { if (!top.isConnected || top.classList.contains("on")) return; top.classList.remove("sc-aperta"); top.classList.toggle("sc-aperta", JR.innerWidth <= 1040 || nav.scrollWidth > nav.clientWidth + 1 || top.scrollWidth > top.clientWidth + 1); };
    cabe(); if (JR.ResizeObserver) new JR.ResizeObserver(cabe).observe(raiz); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(cabe);
    return c;
  }
  const API = { ALT, TXT, VEU, FORMA, linkGoogle, LIM, PRONTAS, TIPOS, UNICAS, VAR, FUNDOS, CORES, TEMAS, vestir, gerar, arruma, desenhar, fotosDe, tratamentosDe, cores, novoId, norm };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else g.PDSite = API;
})(typeof window !== "undefined" ? window : globalThis);
