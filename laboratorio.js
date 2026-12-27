// Prontudoc R9.55 · página do laboratório de prótese. Só mostra o que o servidor devolve (docs/conta/16-supabase-laboratorio.sql):
// os pedidos das clínicas que convidaram este laboratório, com o primeiro nome e a inicial do paciente. Sempre clara; só em português, como o site do paciente.
(function () {
  "use strict";
  const K = window.SMConta, LL = window.SMLabLista, LP = window.SMLabPecas, { h, sv } = LP, E = LL.ETAPAS, app = document.getElementById("app"), q = new URLSearchParams(location.search), exemplo = q.get("exemplo") === "1";
  const I = {
    trab: '<path d="M9 3h6M10 3v6l-5.500 9.500A1.700 1.700 0 0 0 6 21h12a1.700 1.700 0 0 0 1.500-2.500L14 9V3"/><path d="M7.500 15h9"/>', tab: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M3.500 10h17M10 10v9"/>', clin: '<path d="M4 20V8.500L12 4l8 4.500V20"/><path d="M9 20v-5h6v5M12 8.500v3M10.500 10h3"/>', eu: '<circle cx="12" cy="8.500" r="3.700"/><path d="M5 20c.7-3.800 3.300-5.800 7-5.800s6.300 2 7 5.800"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', mais: '<path d="M12 5v14M5 12h14"/>', lupa: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', vai: '<path d="M9.500 5 16 12l-6.500 7"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', sair: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', rel: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', msg: '<path d="M5 5.500h14a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500h-7L7.500 20v-3.500H5A1.500 1.500 0 0 1 3.500 15V7A1.500 1.500 0 0 1 5 5.500Z"/>', wa: '<path d="M4 20l1.300-4A8 8 0 1 1 8.200 18.800Z"/><path d="M9 8.800c.3 3 2.700 5.400 5.700 5.900l1-1.600-2-1-.9.800a5 5 0 0 1-1.900-1.900l.8-.9-1-2Z"/>', lixo: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.500 10.500v5.500M13.500 10.500v5.500"/>', olho: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/>', olhoF: '<path d="M4 4.500l16 15M9.500 6a9 9 0 0 1 2.500-.4C18 5.600 21.500 12 21.500 12a16 16 0 0 1-3 3.600M6.200 8A15.500 15.500 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 3.700-.8M10 10.200a2.800 2.800 0 0 0 3.900 3.900"/>', convite: '<path d="M4 8.500 12 13l8-4.500M4.500 6h15a.8.8 0 0 1 .8.800v10.400a.8.8 0 0 1-.8.800h-15a.8.8 0 0 1-.8-.8V6.800a.8.8 0 0 1 .8-.8Z"/>',
  };
  const ic = (n, cor) => { const s = h("span.ic" + (cor ? ".c-" + cor : ""), { "aria-hidden": "true" }); s.append(...sv(I[n]).childNodes); return s; };
  const bt = (tx, icone, fn, c, at) => h("button.bt" + (c ? "." + c : ""), Object.assign({ type: "button", onclick: fn }, at), icone && ic(icone), tx), icBt = (rot, icone, fn) => h("button.icb", { type: "button", "aria-label": rot, title: rot, onclick: fn }, ic(icone));
  const recado = (t, ruim) => { const e = h("div.recado" + (ruim ? ".ruim" : ""), t); document.getElementById("recados").append(e); setTimeout(() => e.remove(), ruim ? 6000 : 3200); };
  const inp = (v, at) => { const e = h("input", Object.assign({ type: "text" }, at)); e.value = v == null ? "" : v; return e; }, campo = (rot, el, dica) => h("label.cp", h("span", rot), el, dica && h("small", dica)), bloco = (rot, ...k) => h("div.cp", h("span", rot), ...k);
  const brl = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), num = (t) => { t = String(t).replace(/[R$\s]/g, ""); if (t.includes(",")) t = t.replace(/\./g, "").replace(",", "."); return Math.round((Number(t) || 0) * 100) / 100; }, vir = (v) => (Number(v) ? Number(v).toFixed(2).replace(".", ",") : "");
  const iso = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), hojeISO = () => iso(new Date()), somaDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); }, dias = (s) => (s ? Math.round((new Date(s + "T12:00") - new Date(hojeISO() + "T12:00")) / 864e5) : null), plural = (n, a, b) => n + " " + (n === 1 ? a : b);
  const guarda = { ler(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, por(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem espaço */ } } };
  const senhaCampo = (at) => { const i = inp("", Object.assign({ type: "password", maxlength: 72 }, at)), b = h("button.olho", { type: "button", "aria-label": "Mostrar a senha", "aria-pressed": "false", onclick: () => { const v = i.type === "password"; i.type = v ? "text" : "password"; b.replaceChildren(ic(v ? "olhoF" : "olho")); b.setAttribute("aria-label", v ? "Esconder a senha" : "Mostrar a senha"); b.setAttribute("aria-pressed", String(v)); } }, ic("olho")); return { i, el: h("span.senha", i, b) }; };

  // ------------------------------------------------------------ janela
  function janela(titulo, monta, c, aoFechar) {
    const antes = document.activeElement, corpo = h("div.jc"), pe = h("div.jp"), cx = h("div.jan" + (c ? "." + c : ""), { role: "dialog", "aria-modal": "true", "aria-label": titulo }), v = h("div.veu", { onclick: (e) => { if (e.target === v) fechar(); } }, cx);
    const tecla = (e) => { const l = document.querySelectorAll(".veu"); if (e.key === "Escape" && l[l.length - 1] === v && !document.querySelector(".lp-ver")) fechar(); }, fechar = () => { if (!v.isConnected) return; v.remove(); removeEventListener("keydown", tecla); document.documentElement.classList.toggle("travada", !!document.querySelector(".veu")); if (aoFechar) aoFechar(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); };
    cx.append(h("header.jh", h("h2", titulo), icBt("Fechar", "x", fechar)), corpo, pe); document.body.append(v); document.documentElement.classList.add("travada"); addEventListener("keydown", tecla); monta(corpo, pe, fechar); if (!pe.childNodes.length) pe.remove(); (cx.querySelector("[data-foco]") || cx.querySelector(".jh button")).focus({ preventScroll: true }); return fechar;
  }
  const pergunta = (titulo, texto, sim, fn) => janela(titulo, (c, pe, fechar) => { c.append(h("p", texto)); const b = bt(sim, null, async () => { b.disabled = true; try { await fn(); fechar(); } catch (e) { b.disabled = false; recado(e.message, true); } }, "ruim"); pe.append(bt("Cancelar", null, fechar), b); });

  // ------------------------------------------------------------ servidor
  let D = null, aba = "trab", fClin = "", fEt = "", busca = "", aberto = null, relogio = 0;
  const srv = async (nome, corpo) => {
    if (exemplo) return X[nome](corpo || {});
    try { return await K.rest("rpc/" + nome, { metodo: "POST", corpo: corpo || {} }); }
    catch (e) { if (e.semConta || e.status === 401) { telaEntrar("Entre de novo para continuar."); throw new Error("Entre de novo para continuar."); } if (e.status === 404) throw new Error("O laboratório ainda está sendo ligado no servidor. Tente mais tarde."); if (/42501/.test(JSON.stringify(e.dados || ""))) throw new Error("Esta clínica não está mais ligada ao seu laboratório."); throw e; }
  };
  const chave = (p) => p.conta + "|" + p.id, clinica = (id) => D.clinicas.find((c) => c.conta === id) || { nome: "Clínica" }, pedidoDe = (k) => D.pedidos.find((p) => chave(p) === k), msgsDe = (p) => D.msgs.filter((m) => m.conta === p.conta && m.pedido === p.id);
  // o que já foi visto fica neste aparelho; na primeira vez, só o que ainda não começou conta como novo
  let lido = guarda.ler("pd.lab.lido", null);
  const guardaLido = () => { if (!exemplo) guarda.por("pd.lab.lido", lido); }, ultN = (p) => Math.max(0, ...msgsDe(p).map((m) => m.n)), novasDe = (p) => msgsDe(p).filter((m) => m.de === "clinica" && m.n > (lido[chave(p)] || 0)).length, ehNovo = (p) => !(chave(p) in lido) && !p.porLab, viu = (p) => { lido[chave(p)] = Math.max(ultN(p), lido[chave(p)] || 0); guardaLido(); };
  async function buscar(tudo) {
    const r = await srv("lab_ver", { p_marca: D && !tudo ? D.marca : "" }); if (!r || r.igual) return false;
    r.eu = r.eu || { nome: "", fone: "", tabela: [] }; for (const p of r.pedidos) p.etapa = Number(p.etapa) || 0; D = r;
    if (!lido) { lido = {}; for (const p of D.pedidos) if (p.etapa > 0) lido[chave(p)] = ultN(p); guardaLido(); }
    return true;
  }
  /** Olha o servidor de tempo em tempo com a página aberta; se nada mudou, a resposta é uma linha só. */
  async function volta() { clearTimeout(relogio); if (!D || document.hidden) return; try { if (await buscar()) { desenhar(); if (aberto) aberto(); } } catch (e) { /* sem internet: tenta na próxima */ } if (D) relogio = setTimeout(volta, 12000); }
  const agora = async () => { await buscar(true); desenhar(); if (aberto) aberto(); };
  const mexer = async (p, dados) => { const id = await srv("lab_mexer", { p_conta: p.conta, p_id: p.id || "", p_dados: dados }); await agora(); return id; };

  // ------------------------------------------------------------ trabalhos
  const prazo = (p) => { const d = dias(p.entrega); return p.etapa === 4 ? "Entregue" : d == null ? "Sem data" : d < 0 ? "Atrasado " + plural(-d, "dia", "dias") : d === 0 ? "Entregar hoje" : d === 1 ? "Entregar amanhã" : p.entrega.slice(8) + "/" + p.entrega.slice(5, 7) + " · em " + d + " dias"; };
  const COR_ET = ["azul", "lab", "amar", "teal", "verde"], chipEt = (p) => h("span.chip.c-" + COR_ET[p.etapa], h("i"), p.etapa === 0 ? "A começar" : E[p.etapa]);
  const vivo = (p) => p.etapa < 4;
  function cartao(p) {
    const n = novasDe(p), d = dias(p.entrega), ult = msgsDe(p).filter((m) => m.tipo !== "etapa").slice(-1)[0];
    return h("button.tb" + (vivo(p) && d != null && d < 0 ? ".atras" : "") + (n || ehNovo(p) ? ".nv" : ""), { type: "button", onclick: () => abrir(chave(p), n > 0) },
      h("span.tb-h", h("b", p.trab), ehNovo(p) ? h("em.novo", "Novo") : n ? h("em", String(n)) : null), h("span.tb-s", [p.pac, D.clinicas.length > 1 ? clinica(p.conta).nome : ""].filter(Boolean).join(" · ")),
      h("span.tb-c", p.cor && LL.TOM[p.cor] && h("span.mini", LP.bola(p.cor), p.cor), p.dentes && h("span.mini", p.dentes), Number(p.valor) > 0 && h("span.mini", brl(p.valor))), ult && h("span.tb-m", (ult.de === "lab" ? "Você: " : "") + (ult.tipo === "foto" ? "Foto" : ult.txt)), h("span.tb-p", chipEt(p), h("small", prazo(p))));
  }
  function telaTrab() {
    const vv = D.pedidos.filter(vivo), n = (f) => vv.filter(f).length, hr = new Date().getHours();
    if (!D.clinicas.length) return [h("div.ola", h("div", h("h1", "Boas-vindas, " + D.eu.nome), h("p", "Falta ligar a primeira clínica."))), h("section.card.vz", ic("convite", "lab"), h("h2", "Tem um convite?"), h("p", "A clínica manda um link ou um código pelo WhatsApp. Abra o link neste aparelho ou digite o código."), bt("Digitar o código", null, conviteTela, "pri"))];
    const kpi = (v, rot, icone, cor, f) => h("button.kpi", { type: "button", "aria-pressed": String(fEt === f), onclick: () => { fEt = fEt === f ? "" : f; desenhar(); } }, ic(icone, cor), h("span", rot), h("b", String(v)));
    const FE = { novo: (p) => p.etapa === 0, fazendo: (p) => p.etapa === 1 || p.etapa === 2, semana: (p) => { const d = dias(p.entrega); return d != null && d >= 0 && d <= 7; }, atras: (p) => (dias(p.entrega) || 0) < 0 };
    const cx = h("div.tbs"), pinta = () => {
      const f = busca && LL.semAc(busca), l = D.pedidos.filter((p) => (!fClin || p.conta === fClin) && (!fEt || (vivo(p) && FE[fEt](p))) && (!f || LL.semAc([p.pac, p.trab, p.dentes, clinica(p.conta).nome, LL.os4(p.num)].join(" ")).includes(f))).sort((a, b) => String(a.entrega || "9").localeCompare(String(b.entrega || "9")));
      const g = [["Atrasados", l.filter((p) => vivo(p) && p.etapa !== 3 && (dias(p.entrega) || 0) < 0)], ["Para hoje e amanhã", l.filter((p) => vivo(p) && p.etapa !== 3 && dias(p.entrega) != null && dias(p.entrega) >= 0 && dias(p.entrega) < 2)], ["Próximos dias", l.filter((p) => vivo(p) && p.etapa !== 3 && (dias(p.entrega) == null || dias(p.entrega) >= 2))], ["Prontos, esperando a clínica receber", l.filter((p) => p.etapa === 3)], ["Entregues", l.filter((p) => p.etapa === 4).reverse()]].filter((x) => x[1].length);
      cx.replaceChildren(...(g.length ? g.map(([t, x]) => h("section", h("h2.gr", t, h("small", String(x.length))), h("div.tb-g", x.map(cartao)))) : [h("p.vazio", D.pedidos.length ? "Nada com este filtro." : "Os pedidos das clínicas aparecem aqui.")]));
    };
    const b = inp(busca, { type: "search", placeholder: "Paciente, trabalho ou clínica", "aria-label": "Buscar trabalho", oninput: (e) => { busca = e.target.value; pinta(); } }); pinta();
    return [h("div.ola", h("div", h("h1", hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite"), h("p", D.eu.nome)), bt("Novo trabalho", "mais", novoTrab, "pri")),
      h("div.kpis", kpi(n(FE.novo), "A começar", "convite", "azul", "novo"), kpi(n(FE.fazendo), "Em produção", "trab", "lab", "fazendo"), kpi(n(FE.semana), "Entregar em 7 dias", "rel", "teal", "semana"), kpi(n(FE.atras), "Atrasados", "rel", "verm", "atras")),
      h("label.busca", ic("lupa"), b), D.clinicas.length > 1 && h("div.fil", { role: "group", "aria-label": "Clínica" }, [{ conta: "", nome: "Todas as clínicas" }, ...D.clinicas].map((c) => h("button", { type: "button", "aria-pressed": String(c.conta === fClin), onclick: () => { fClin = c.conta; desenhar(); } }, c.nome, c.conta && h("small", String(vv.filter((p) => p.conta === c.conta).length))))), cx];
  }
  /** Um trabalho: dados à esquerda, conversa à direita (no celular, um de cada vez). */
  function abrir(k, naConversa) {
    let p = pedidoDe(k); if (!p) return; const marcas = novasDe(p); let vista = naConversa ? "conversa" : "dados", conv = null, sujo = {}; viu(p); desenhar();
    const lado = h("div.det"), dados = h("div.det-d"), seg = h("div.seg.so-cel", { role: "tablist" });
    const mostra = (v) => { vista = v; lado.dataset.v = v; for (const b of seg.children) b.setAttribute("aria-checked", String(b.dataset.k === v)); if (v === "conversa") { const l = conv.querySelector(".lp-ls"); l.scrollTop = l.scrollHeight; } };
    const muda = async (d, dito) => { try { await mexer(p, d); if (dito) recado(dito); } catch (e) { recado(e.message, true); } };
    const pintaDados = () => {
      const fim = p.etapa === 4, vaI = inp(sujo.valor != null ? sujo.valor : vir(p.valor), { inputmode: "decimal", placeholder: "Combinar", disabled: fim }), enI = inp(p.entrega || "", { type: "date", disabled: fim }), ob = h("textarea", { rows: 3, maxlength: 1000, placeholder: "Material usado, ajuste, o que a clínica precisa saber" }); ob.value = sujo.obsLab != null ? sujo.obsLab : p.obsLab || "";
      vaI.oninput = () => { sujo.valor = vaI.value; }; vaI.onchange = () => { delete sujo.valor; muda({ valor: num(vaI.value) }, "Valor salvo. A clínica já vê."); }; enI.onchange = () => { if (/^20\d\d-/.test(enI.value)) muda({ entrega: enI.value }, "Data salva. A clínica já vê."); };
      const salvaOb = bt("Salvar observação", null, async () => { const t = ob.value.trim(); delete sujo.obsLab; await muda({ obsLab: t }, "Observação salva. A clínica já vê."); }); salvaOb.hidden = sujo.obsLab == null; ob.oninput = () => { sujo.obsLab = ob.value; salvaOb.hidden = false; };
      dados.replaceChildren(h("p.quem", h("b", p.pac), " · " + clinica(p.conta).nome + (p.num ? " · " + LL.os4(p.num) : "")),
        h("div.ets", { role: "group", "aria-label": "Etapa" }, E.map((t, i) => h("button" + (i < p.etapa ? ".foi" : ""), { type: "button", "aria-pressed": String(i === p.etapa), disabled: fim || i === 4, onclick: () => i !== p.etapa && muda({ etapa: i }, "Etapa: " + E[i] + ". A clínica já vê.") }, h("i", i < p.etapa ? ic("ok") : String(i + 1)), h("span", i === 0 ? "Recebido" : t)))),
        h("p.nota", fim ? "A clínica confirmou que recebeu este trabalho." : p.etapa === 3 ? "Pronto. A clínica marca “Entregue” quando receber." : "Toque na etapa em que o trabalho está."),
        h("div.par", campo("Entrega", enI), campo("Valor (R$)", vaI)), p.dentes && bloco("Dentes", LP.numeros(p.dentes).length ? LP.arcada(p.dentes) : null, h("p.vl", p.dentes)), p.cor && bloco("Cor", h("p.vl.cor", LP.bola(p.cor), p.cor)), p.obs && bloco("Pedido da clínica", h("p.obs", p.obs)), h("label.cp", h("span", "Sua observação"), ob), salvaOb);
    };
    const fecha = janela(p.trab, (c) => {
      conv = LP.conversa({ eu: "lab", msgs: () => (p ? msgsDe(p) : []), enviar: async (t, f) => { await srv("lab_falar", { p_conta: p.conta, p_pedido: p.id, p_txt: t || "", p_foto: f || null }); await buscar(true); p = pedidoDe(k) || p; viu(p); }, foto: (n) => srv("lab_foto", { p_n: n }), erro: (e) => recado(e.message, true), vazio: "Tire uma dúvida ou mande uma foto. A clínica recebe na hora." });
      for (const [kk, t] of [["dados", "Trabalho"], ["conversa", "Conversa"]]) seg.append(h("button", { type: "button", role: "radio", "data-k": kk, onclick: () => mostra(kk) }, t, kk === "conversa" && marcas ? h("em", String(marcas)) : null));
      pintaDados(); lado.append(dados, conv); c.append(seg, lado); mostra(vista);
    }, "lado.larga", () => { aberto = null; desenhar(); });
    aberto = () => { const n = pedidoDe(k); if (!n) { fecha(); recado("Este pedido saiu da sua lista."); return; } p = n; viu(p); if (!dados.contains(document.activeElement) || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) pintaDados(); conv.pinta(); };
  }
  const escolherTrab = (fn) => janela("Trabalho", (c, pe, fechar) => { c.append(LP.trabalhos({ tabela: D.eu.tabela, meus: D.pedidos.map((p) => p.trab), brl, aoEscolher: (n, t) => { fechar(); fn(n, t); } })); }, "alta");
  function novoTrab() {
    const v = { conta: fClin || D.clinicas[0].conta, trab: "", dentes: "", cor: "" }, pac = inp("", { placeholder: "Nome do paciente", maxlength: 80, autocomplete: "off", "data-foco": "" }), tr = h("button.campo", { type: "button", onclick: () => escolherTrab((n, t) => { v.trab = n; tr.replaceChildren(h("span", n), ic("vai")); if (t) { if (t.v) va.value = vir(t.v); if (t.d) en.value = somaDias(Number(t.d)); } }) }, h("span.ph", "Escolher ou escrever"), ic("vai"));
    const va = inp("", { inputmode: "decimal", placeholder: "Combinar" }), en = inp(somaDias(7), { type: "date" }), ob = h("textarea", { rows: 2, maxlength: 1000, placeholder: "Opcional" }), de = inp("", { placeholder: "Toque nos dentes ou escreva", maxlength: 80 }), arc = LP.arcada("", (t) => { de.value = t; }); de.oninput = () => arc.poe(de.value);
    janela("Novo trabalho", (c, pe, fechar) => {
      if (D.clinicas.length > 1) { const s = h("select", D.clinicas.map((x) => h("option", { value: x.conta }, x.nome))); s.value = v.conta; s.onchange = () => { v.conta = s.value; }; c.append(campo("Clínica", s)); }
      c.append(campo("Paciente", pac, "Você passa a ver só o primeiro nome."), bloco("Trabalho", tr), bloco("Dentes", arc, de), bloco("Cor", LP.cores("", (x) => { v.cor = x; })), h("div.par", campo("Entrega", en), campo("Valor (R$)", va)), campo("Observação", ob));
      const b = bt("Lançar trabalho", "ok", async () => { if (pac.value.trim().length < 2) { recado("Escreva o nome do paciente.", true); return pac.focus(); } if (!v.trab) { recado("Escolha o trabalho.", true); return tr.focus(); } if (!v.cor) return recado("Escolha a cor. Se não precisar, marque “Não se aplica”.", true); b.disabled = true; try { await mexer({ conta: v.conta }, { pac: pac.value.trim(), trab: v.trab, dentes: de.value.trim(), cor: v.cor, entrega: en.value, valor: num(va.value), obsLab: ob.value.trim() }); fechar(); recado("Lançado. A clínica já vê."); } catch (e) { b.disabled = false; recado(e.message, true); } }, "pri"); pe.append(bt("Cancelar", null, fechar), b);
    }, "alta");
  }

  // ------------------------------------------------------------ tabela de preços
  let salvando = 0;
  const salvarEu = async (dito) => { try { await srv("lab_salvar", { p_nome: D.eu.nome, p_fone: D.eu.fone, p_tabela: D.eu.tabela }); await buscar(true); if (dito) recado(dito); return true; } catch (e) { recado(e.message, true); return false; } };
  function telaTab() {
    const t = () => D.eu.tabela, st = h("small.st", { role: "status" }, "Salva sozinha"), cx = h("div"), padrao = new Set(LL.todos().map(LL.semAc)); let f = "";
    const agenda = () => { st.textContent = "Salvando…"; clearTimeout(salvando); salvando = setTimeout(async () => { const l = t(); if (await salvarEu()) { st.textContent = "Salvo"; D.eu.tabela = D.eu.tabela.length ? D.eu.tabela : l; } else st.textContent = "Não salvou. Confira a internet."; }, 900); };
    const linha = (n, meu) => {
      const x = LL.daTabela(t(), n), v = inp(x ? vir(x.v) : "", { inputmode: "decimal", placeholder: "Preço", "aria-label": "Preço de " + n }), d = inp(x && x.d ? x.d : "", { inputmode: "numeric", placeholder: "0", maxlength: 3, "aria-label": "Prazo em dias de " + n });
      const grava = () => { const o = { n, v: num(v.value), d: Math.min(365, Math.max(0, parseInt(d.value, 10) || 0)) }, l = t().filter((y) => LL.semAc(y.n) !== LL.semAc(n)); if (o.v || o.d || meu) l.push(o); D.eu.tabela = l; r.classList.toggle("on", !!(o.v || o.d)); agenda(); }; v.oninput = d.oninput = grava; v.onblur = () => { v.value = vir(num(v.value)); };
      const r = h("div.tl" + (x && (x.v || x.d) ? ".on" : ""), h("span", n, meu && h("small", "Escrito por você")), h("label.rs", h("i", "R$"), v), h("label.ds", d, h("i", "dias")), meu ? icBt("Tirar " + n, "lixo", () => { D.eu.tabela = t().filter((y) => y.n !== n); agenda(); pinta(); }) : null); return r;
    };
    const pinta = () => { const q2 = LL.semAc(f), casa = (n) => !q2 || LL.semAc(n).includes(q2), meus = t().map((x) => x.n).filter((n) => !padrao.has(LL.semAc(n)) && casa(n)), g = [["Escritos por você", meus, true], ...Object.entries(LL.TRABALHOS).map(([a, l]) => [a, l.filter(casa)])].filter((x) => x[1].length); cx.replaceChildren(...(g.length ? g.map(([a, l, meu]) => h("section.card.tls", h("h2", a), l.map((n) => linha(n, meu)))) : [h("p.vazio", "Nada com este nome. Toque em “Escrever procedimento” para criar.")])); };
    const escrever = () => janela("Escrever procedimento", (c, pe, fechar) => { const n = inp(f, { maxlength: 160, placeholder: "Ex.: Coroa impressa para prova", "data-foco": "" }), v = inp("", { inputmode: "decimal", placeholder: "Combinar" }), d = inp("", { inputmode: "numeric", placeholder: "Ex.: 5", maxlength: 3 }); c.append(campo("Nome", n), h("div.par", campo("Preço (R$)", v), campo("Prazo (dias)", d))); pe.append(bt("Cancelar", null, fechar), bt("Salvar", "ok", () => { const nome = n.value.trim(); if (nome.length < 2) return n.focus(); D.eu.tabela = t().filter((x) => LL.semAc(x.n) !== LL.semAc(nome)).concat({ n: nome, v: num(v.value), d: parseInt(d.value, 10) || 0 }); fechar(); f = b.value = ""; agenda(); pinta(); }, "pri")); });
    const b = inp("", { type: "search", placeholder: "Buscar procedimento", "aria-label": "Buscar procedimento", oninput: (e) => { f = e.target.value.trim(); pinta(); } }); pinta();
    return [h("div.ola", h("div", h("h1", "Minha tabela"), h("p", "Preço e prazo de cada trabalho. A clínica já vê o valor quando faz o pedido. ", st)), bt("Escrever procedimento", "mais", escrever, "pri")), h("label.busca", ic("lupa"), b), cx];
  }

  // ------------------------------------------------------------ clínicas e cadastro
  const zap = (f) => { let n = String(f || "").replace(/\D/g, ""); if (n.length === 10 || n.length === 11) n = "55" + n; return n.length > 11 ? "https://wa.me/" + n : ""; };
  const soCodigo = (v) => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  const codCampo = (v) => { const por = (x) => { const c = soCodigo(x); return c.length > 5 ? c.slice(0, 5) + "-" + c.slice(5) : c; }, i = inp(por(v), { placeholder: "XXXXX-XXXXX", maxlength: 24, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "data-foco": "" }); i.classList.add("cod"); i.oninput = () => { if (i.selectionStart === i.value.length) i.value = por(i.value); }; return i; };
  function conviteTela() { const i = codCampo(""); janela("Código do convite", (c, pe, fechar) => { c.append(campo("Digite o código que a clínica mandou", i)); const b = bt("Ligar a clínica", "ok", async () => { b.disabled = true; if (await usarConvite(i.value)) { fechar(); await agora(); } else b.disabled = false; }, "pri"); i.onkeydown = (e) => { if (e.key === "Enter") b.click(); }; pe.append(bt("Cancelar", null, fechar), b); }); }
  /** true = ligou; false = o convite não vale mais; undefined = não deu para perguntar (sem internet): ele continua guardado. */
  async function usarConvite(cod) { const c = soCodigo(cod); if (c.length !== 10) { recado("O código tem 10 letras e números.", true); return false; } try { const n = await srv("lab_entrar", { p_codigo: c }); if (n) { recado("Pronto! " + n + " está ligada ao seu laboratório."); return true; } recado("Este convite já foi usado ou venceu. Peça outro à clínica.", true); } catch (e) { recado(e.message, true); return undefined; } return false; }
  function telaClin() {
    return [h("div.ola", h("div", h("h1", "Clínicas"), h("p", D.clinicas.length ? plural(D.clinicas.length, "clínica ligada", "clínicas ligadas") + " ao seu laboratório" : "Nenhuma clínica ligada ainda")), bt("Tenho um convite", "convite", conviteTela, "pri")),
      D.clinicas.length ? h("div.cls", D.clinicas.map((c) => { const l = D.pedidos.filter((p) => p.conta === c.conta && vivo(p)), z = zap(c.fone); return h("section.card.cln", h("span.av", (c.nome[0] || "C").toUpperCase()), h("div", h("h2", c.nome), h("small", plural(l.length, "trabalho em andamento", "trabalhos em andamento"))), h("div.cln-b", bt("Ver trabalhos", null, () => { fClin = c.conta; fEt = ""; ir("trab"); }), z && h("a.bt", { href: z, target: "_blank", rel: "noopener noreferrer" }, ic("wa"), "WhatsApp")), icBt("Sair de " + c.nome, "sair", () => pergunta("Sair da clínica", "Você deixa de ver os pedidos de " + c.nome + ". Para voltar, a clínica precisa mandar outro convite.", "Sair", async () => { await srv("lab_sair", { p_conta: c.conta }); if (fClin === c.conta) fClin = ""; await agora(); }))); })) : h("p.vazio", "Quando uma clínica convidar o seu laboratório, ela aparece aqui.")];
  }
  function telaEu() {
    const n = inp(D.eu.nome, { maxlength: 120, autocomplete: "organization" }), f = inp(D.eu.fone, { type: "tel", maxlength: 20, autocomplete: "tel" }), b = bt("Salvar", "ok", async () => { if (n.value.trim().length < 2) return n.focus(); b.disabled = true; D.eu.nome = n.value.trim(); D.eu.fone = f.value.trim(); if (await salvarEu("Salvo.")) desenhar(); b.disabled = false; }, "pri");
    return [h("div.ola", h("h1", "Meu laboratório")), h("section.card.eu", campo("Nome do laboratório", n), campo("WhatsApp", f, "As clínicas ligadas veem este número."), b), h("section.card.eu", h("h2", "Sua entrada"), h("p.nota", D.email || "Exemplo, sem conta"), bt("Sair", "sair", async () => { if (!exemplo) await K.sair(); location.href = location.pathname; }), h("button.lnk", { type: "button", onclick: () => SMInstalar.abrir() }, "Pôr na tela inicial"), h("button.lnk", { type: "button", onclick: privacidade }, "Privacidade e sigilo"), h("a.lnk", { href: "legal.html", target: "_blank", rel: "noopener" }, "Termos e Política de Privacidade"), exemplo ? null : h("button.lnk", { type: "button", onclick: () => SMExcluir.abrir({ papel: "lab", fim: async () => {} }) }, "Excluir a conta"))];
  }
  const privacidade = () => janela("Privacidade e sigilo", (c, pe, fechar) => { for (const [t, x] of [["O que guardamos", "Nome do laboratório, WhatsApp, e-mail de entrada, sua tabela de preços e as mensagens e fotos de cada trabalho. A senha fica embaralhada e ninguém consegue ler."], ["O que você vê", "Só os pedidos das clínicas que convidaram o seu laboratório, com o primeiro nome e a inicial do paciente. Você não tem acesso ao prontuário."], ["Seu compromisso", "Os dados e as fotos servem só para fazer o trabalho pedido. Não publique, não repasse e não use para outra coisa sem autorização da clínica."], ["Por quanto tempo", "As fotos somem 60 dias depois da entrega. Ao sair de uma clínica, você deixa de ver os pedidos dela na hora."]]) c.append(h("h3", t), h("p", x)); pe.append(bt("Entendi", null, fechar, "pri")); });

  // ------------------------------------------------------------ casca
  const PARTES = [["trab", "Trabalhos", "trab", "lab", telaTrab], ["tab", "Minha tabela", "tab", "teal", telaTab], ["clin", "Clínicas", "clin", "azul", telaClin], ["eu", "Meu laboratório", "eu", "laranja", telaEu]];
  const marca = () => h("div.marca", h("img", { src: "img/prontudoc-app.png", alt: "" }), h("div", h("h1", "Prontudoc Lab"), h("small", D && D.eu.nome ? D.eu.nome : "Para laboratórios de prótese")));
  const ir = (a) => { aba = a; desenhar(true); };
  // R9.78: no celular e no tablet em pé, a barra solta (barra-cel.js)
  let barraCel = null; const CORB = { lab: "#8B4A8F", teal: "#168A96", azul: "#3F6FC9", laranja: "#DB6F55" };
  function barra(nv) {
    barraCel = barraCel || PDBarra.monta({ rotulo: "Partes", larg: 680 }); if (!D) return barraCel.pinta([]);
    const faz = (id, nome, i, cor, ir) => ({ id, nome, svg: ic(i).innerHTML, cor, ir });
    barraCel.pinta([...PARTES.map(([k, t, i, c]) => ({ ...faz(k, k === "eu" ? "Perfil" : k === "tab" ? "Tabela" : t, i, CORB[c], () => ir(k)), ativo: aba === k, aviso: k === "trab" && nv ? String(nv) : "", fixo: true })),
      faz("novo", "Novo trabalho", "mais", "#8B4A8F", novoTrab), faz("conv", "Tenho um convite", "convite", "#B07F16", conviteTela), faz("inst", "Pôr na tela inicial", "ok", "#1B8F66", () => SMInstalar.abrir()), faz("priv", "Privacidade", "eu", "#6F7885", privacidade)]);
  }
  function desenhar(topo) {
    if (!D) return; const foco = document.activeElement, digitando = foco && app.contains(foco) && /INPUT|TEXTAREA/.test(foco.tagName); if (digitando && !topo) return; // não tira a pessoa do que está escrevendo
    const nv = D.pedidos.filter((p) => novasDe(p) || ehNovo(p)).length; document.title = (nv ? "(" + nv + ") " : "") + "Prontudoc Lab"; app.className = "app";
    app.replaceChildren(h("header.topo-b", marca(), h("nav", { "aria-label": "Partes" }, PARTES.map(([k, t, i, c]) => h("button", { type: "button", "aria-current": aba === k ? "page" : null, "aria-label": t, onclick: () => ir(k) }, ic(i, c), h("span", t === "Meu laboratório" ? "Perfil" : t === "Minha tabela" ? "Tabela" : t), k === "trab" && nv ? h("em", String(nv)) : null)))), !exemplo ? "" : h("p.faixa", "Exemplo com nomes inventados.", h("button", { type: "button", onclick: () => { location.href = location.pathname; } }, "Entrar de verdade")), h("main", PARTES.find((x) => x[0] === aba)[4]())); barra(nv); if (topo) scrollTo(0, 0);
  }
  const fora = (...k) => { D = null; clearTimeout(relogio); if (barraCel) barra(0); app.className = "app fora"; app.replaceChildren(h("div.card.entrar", marca(), ...k)); };
  const formulario = (rot, campos, fn, ...depois) => { const er = h("p.erro", { role: "alert" }), b = h("button.bt.pri.larg", { type: "submit" }, rot); return h("form", { novalidate: "", onsubmit: async (e) => { e.preventDefault(); er.textContent = ""; b.disabled = true; try { await fn(); } catch (x) { er.textContent = x.message; } b.disabled = false; } }, campos, er, b, depois); };
  const senhaOk = (s) => s.length >= 8 && /[a-z]/i.test(s) && /\d/.test(s);
  /** Primeiro passo de quem abriu o link do convite: digitar o código. Depois cria a entrada (ou entra) e a clínica já aparece ligada. */
  function telaConvite() {
    const i = codCampo(guarda.ler("pd.lab.convite", "")), cp = campo("Código do convite", i, "Está na mensagem que a clínica mandou, com 10 letras e números.");
    fora(h("p.sub", "Uma clínica convidou o seu laboratório. Digite o código para começar."), formulario("Continuar", [cp], async () => { const c = soCodigo(i.value); if (c.length !== 10) { i.focus(); throw new Error("O código tem 10 letras e números."); } guarda.por("pd.lab.convite", c); await comecar(); }), h("button.lnk", { type: "button", onclick: () => { guarda.por("pd.lab.convite", null); telaEntrar("", false); } }, "Entrar sem código")); i.focus({ preventScroll: true });
  }
  function telaEntrar(aviso, criar = !!guarda.ler("pd.lab.convite", "")) {
    const conv = guarda.ler("pd.lab.convite", ""), m = inp("", { type: "email", autocomplete: "email", inputmode: "email", maxlength: 120 }), s = senhaCampo({ autocomplete: criar ? "new-password" : "current-password" }), n = inp("", { maxlength: 120, autocomplete: "organization" }), t = inp("", { type: "tel", maxlength: 20, autocomplete: "tel" }), ac = h("input", { type: "checkbox" });
    const g = h("button.bt.larg.goo", { type: "button", hidden: "", onclick: async () => { try { await K.google(); } catch (e) { recado(e.message, true); } } }, "Continuar com o Google"); if (!exemplo) K.provedores().then((p) => { if (p && p.google) g.hidden = false; });
    fora(conv ? h("p.conv", ic("convite", "lab"), h("span", h("b", "Uma clínica convidou o seu laboratório"), h("small", criar ? "Crie a sua entrada para ver os pedidos." : "Entre para ver os pedidos."))) : h("p.sub", aviso || "Pedidos das clínicas, etapas, preços e conversa em um só lugar."),
      h("div.seg", { role: "radiogroup" }, [["Criar entrada", true], ["Já tenho", false]].map(([r, v]) => h("button", { type: "button", role: "radio", "aria-checked": String(criar === v), onclick: () => telaEntrar("", v) }, r))),
      criar ? formulario("Criar entrada", [campo("Nome do laboratório", n), campo("WhatsApp", t), campo("E-mail", m), campo("Crie uma senha", s.el, "Pelo menos 8 caracteres, com letras e números."), h("label.chk", ac, h("span", "Li e concordo com a ", h("button.lnk-i", { type: "button", onclick: privacidade }, "privacidade e o sigilo"), ", os ", h("a.lnk-i", { href: "legal.html#termos", target: "_blank", rel: "noopener" }, "Termos de Uso"), " e a ", h("a.lnk-i", { href: "legal.html#privacidade", target: "_blank", rel: "noopener" }, "Política de Privacidade"), "."))], async () => {
        if (n.value.trim().length < 2) { n.focus(); throw new Error("Escreva o nome do laboratório."); } if (!/^\S+@\S+\.\S+$/.test(m.value.trim())) { m.focus(); throw new Error("Confira o e-mail."); } if (!senhaOk(s.i.value)) { s.i.focus(); throw new Error("A senha precisa de 8 caracteres, com letras e números."); } if (!ac.checked) throw new Error("Falta marcar que leu e concorda.");
        guarda.por("pd.lab.novo", { nome: n.value.trim(), fone: t.value.trim() }); const r = await K.criarConta({ nome: n.value.trim(), telefone: t.value.trim(), email: m.value.trim(), senha: s.i.value, termos: "lab-1.1" }); if (r.entrou) return comecar();
        telaCodigo("signup", m.value.trim());
      }) : formulario("Entrar", [campo("E-mail", m), campo("Senha", s.el)], async () => { if (K.cpfDe(m.value)) throw new Error("CPF é o login da equipe da clínica. Entre pela página inicial do Prontudoc."); await K.entrar(m.value, s.i.value); await comecar(); }, h("button.lnk", { type: "button", onclick: async () => { if (!/^\S+@\S+\.\S+$/.test(m.value.trim())) { recado("Escreva o e-mail primeiro.", true); return m.focus(); } try { await K.esqueci(m.value); telaCodigo("recovery", m.value.trim()); } catch (e) { recado(e.message, true); } } }, "Esqueci a senha")),
      g, !conv && h("button.lnk", { type: "button", onclick: telaConvite }, "Tenho o código de um convite"), h("button.lnk", { type: "button", onclick: () => { location.search = "?exemplo=1"; } }, "Ver um exemplo antes"));
  }
  /** R9.74: código do e-mail. Conta nova: entra. Senha esquecida: cria outra. */
  function telaCodigo(tipo, e) {
    const c = inp("", { inputmode: "numeric", autocomplete: "one-time-code", maxlength: 12 }), conf = tipo === "signup";
    fora(h("div.vz", ic("convite", "lab"), h("h2", "Digite o código"), h("p", (conf ? "Enviamos um código de 8 números para " : "Se houver uma conta com este e-mail, o código chega em até 2 minutos: ") + e + ". Olhe também o spam.")),
      formulario("Continuar", [campo("Código do e-mail", c)], async () => { await K.guardar(await K.porCodigo(tipo, e, c.value)); if (conf) await comecar(); else telaSenha(); }),
      h("button.lnk", { type: "button", onclick: async () => { try { await (conf ? K.reenviar(e) : K.esqueci(e)); recado("Mandamos outro código."); } catch (x) { recado(x.message, true); } } }, "Mandar de novo"), h("button.lnk", { type: "button", onclick: () => telaEntrar("", false) }, "Voltar")); c.focus({ preventScroll: true });
  }
  function telaSenha() { const s = senhaCampo({ autocomplete: "new-password" }); fora(formulario("Salvar e entrar", [campo("Crie a senha nova", s.el, "Pelo menos 8 caracteres, com letras e números.")], async () => { if (!senhaOk(s.i.value)) throw new Error("A senha precisa de 8 caracteres, com letras e números."); await K.novaSenha(s.i.value); await comecar(); })); }
  function telaNome() { const u = guarda.ler("pd.lab.novo", {}), n = inp(u.nome || "", { maxlength: 120, autocomplete: "organization" }), t = inp(u.fone || "", { type: "tel", maxlength: 20, autocomplete: "tel" }), d = D, clinica = K.tipoDe && !K.tipoDe(D.usuario).lab; // R9.68: entrou com uma conta que não é de laboratório
    fora(clinica && h("p.conv", ic("clin", "lab"), h("span", h("b", "Esta conta não é de laboratório"), h("small", "Se continuar, ela passa a ter também a página de laboratório."))), formulario("Continuar", [campo("Nome do laboratório", n), campo("WhatsApp", t, "As clínicas ligadas veem este número.")], async () => { if (n.value.trim().length < 2) throw new Error("Escreva o nome do laboratório."); await srv("lab_salvar", { p_nome: n.value.trim(), p_fone: t.value.trim(), p_tabela: d.eu.tabela }); guarda.por("pd.lab.novo", null); await comecar(); }), clinica && h("button.lnk", { type: "button", onclick: async () => { await K.sair(); telaEntrar("", false); } }, "Entrar com outra conta")); }
  async function comecar() {
    if (!exemplo) { const u = await K.usuario(); if (!u) return telaEntrar(); const conv = guarda.ler("pd.lab.convite", ""); if (conv && (await usarConvite(conv)) !== undefined) guarda.por("pd.lab.convite", null); }
    try { await buscar(true); } catch (e) { if (!app.querySelector(".entrar")) fora(h("div.vz", h("p", e.message), bt("Tentar de novo", null, () => location.reload(), "pri"))); return; }
    if (!exemplo) { const u = await K.usuario(); if (D) { D.email = u && u.email; D.usuario = u; } } const novo = guarda.ler("pd.lab.novo", null);
    if (!D.eu.nome) { if (novo && novo.nome) { D.eu.nome = novo.nome; D.eu.fone = novo.fone || ""; guarda.por("pd.lab.novo", null); await salvarEu(); } else return telaNome(); }
    desenhar(true); clearTimeout(relogio); relogio = setTimeout(volta, 12000);
  }

  // ------------------------------------------------------------ exemplo (nomes inventados, nada sai do aparelho)
  const X = (() => {
    const em = (min) => new Date(Date.now() - min * 6e4).toISOString(); let marcaN = 1, nMsg = 40;
    const s = { eu: { nome: "Arte Oral Prótese", fone: "(15) 90000-0000", tabela: [{ n: "Coroa de zircônia", v: 380, d: 7 }, { n: "Placa de bruxismo", v: 140, d: 4 }, { n: "Protocolo em zircônia", v: 4200, d: 20 }, { n: "Coroa impressa para prova estética", v: 90, d: 2 }] }, clinicas: [{ conta: "c1", lab: "l1", nome: "Clínica Aurora", fone: "(15) 90000-0001" }, { conta: "c2", lab: "l2", nome: "Studio Sorriso Leve", fone: "(11) 90000-0002" }],
      pedidos: [["c1", "p1", 12, "Ana E.", "Coroa de zircônia", "11, 21", "A2", 1, 3, 760, "Bordo incisal fino, sem mamelos. O escaneamento vai pelo portal."], ["c2", "p2", 48, "Bruno L.", "Placa de bruxismo", "Superior", "Não se aplica", 0, 4, 0, "Paciente aperta muito à noite."], ["c1", "p3", 11, "Carla M.", "Coroa sobre implante em zircônia", "36", "A3", 2, -1, 520, ""], ["c2", "p4", 47, "Davi T.", "Faceta em cerâmica", "12, 11, 21, 22", "BL2", 3, 1, 1900, ""], ["c1", "p5", 13, "Elisa P.", "Prótese total", "Superior", "A3", 0, 9, 0, "Montagem para prova na semana que vem."], ["c2", "p6", 45, "Fábio R.", "Onlay / overlay", "46", "A3,5", 4, -6, 290, ""]].map(([conta, id, num2, pac, trab, dentes, cor, etapa, ent, valor, obs]) => ({ conta, id, num: num2, pac, trab, dentes, cor, etapa, entrega: somaDias(ent), valor, obs, obsLab: "" })),
      msgs: [{ n: 11, conta: "c1", pedido: "p1", de: "clinica", quem: "Dra. Helena", tipo: "txt", txt: "Segue o caso da Ana. Pode caprichar no terço incisal.", em: em(1600) }, { n: 12, conta: "c1", pedido: "p1", de: "lab", quem: "Arte Oral Prótese", tipo: "etapa", txt: "Em produção", em: em(1500) }, { n: 13, conta: "c1", pedido: "p1", de: "clinica", quem: "Dra. Helena", tipo: "txt", txt: "Se precisar, mando uma foto da escala junto do dente.", em: em(42) }, { n: 14, conta: "c1", pedido: "p3", de: "lab", quem: "Arte Oral Prótese", tipo: "etapa", txt: "Prova", em: em(900) }] };
    const anda = () => { marcaN++; }, acha = (c) => s.pedidos.find((p) => p.conta === c.p_conta && p.id === (c.p_id || c.p_pedido)), diz = (c, id, tipo, txt, foto) => s.msgs.push({ n: ++nMsg, conta: c, pedido: id, de: "lab", quem: s.eu.nome, tipo, txt, foto, em: em(0) });
    return {
      lab_ver: ({ p_marca }) => (p_marca === String(marcaN) ? { igual: true } : JSON.parse(JSON.stringify(Object.assign({ marca: String(marcaN) }, s, { msgs: s.msgs.map((m) => Object.assign({}, m, { foto: undefined })) })))), lab_foto: ({ p_n }) => (s.msgs.find((m) => m.n === p_n) || {}).foto || null,
      lab_mexer: (c) => { let p = acha(c); if (!p) { p = Object.assign({ conta: c.p_conta, id: "x" + ++nMsg, num: 60 + nMsg, etapa: 1, porLab: true, obs: "" }, c.p_dados, { pac: c.p_dados.pac.split(" ").map((x, i) => (i ? x[0].toUpperCase() + "." : x)).slice(0, 2).join(" ") }); s.pedidos.push(p); diz(p.conta, p.id, "etapa", "Trabalho lançado pelo laboratório"); } else { if (c.p_dados.etapa != null && c.p_dados.etapa !== p.etapa) diz(p.conta, p.id, "etapa", E[c.p_dados.etapa]); Object.assign(p, c.p_dados); } anda(); return p.id; },
      lab_falar: (c) => { diz(c.p_conta, c.p_pedido, c.p_foto ? "foto" : "txt", c.p_txt, c.p_foto); anda(); return nMsg; }, lab_salvar: (c) => { s.eu = { nome: c.p_nome, fone: c.p_fone, tabela: c.p_tabela }; anda(); }, lab_entrar: () => null, lab_sair: ({ p_conta }) => { s.clinicas = s.clinicas.filter((c) => c.conta !== p_conta); s.pedidos = s.pedidos.filter((p) => p.conta !== p_conta); anda(); },
    };
  })();

  document.addEventListener("visibilitychange", () => { if (!document.hidden && D) volta(); }); addEventListener("online", () => { if (D) volta(); });
  (async () => {
    const m = /^#convite(?:=([A-Za-z0-9-]{10,14}))?$/.exec(location.hash); if (m && m[1]) guarda.por("pd.lab.convite", m[1]);
    if (exemplo) { lido = { "c1|p1": 12, "c1|p3": 14, "c2|p4": 0, "c1|p5": 0, "c2|p6": 0 }; return comecar(); }
    const r = await K.lerRetorno(location.href).catch(() => null), nova = q.has("nova-senha"); if (location.hash || location.search) history.replaceState(null, "", location.pathname);
    if (r && r.erro) return telaEntrar("Este link já foi usado ou venceu. Entre com o e-mail e a senha."); if (r && r.ok && (nova || r.tipo === "recovery")) return telaSenha();
    if (m) return telaConvite();
    await comecar();
  })();
})();
