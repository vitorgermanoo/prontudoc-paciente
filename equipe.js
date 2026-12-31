// Prontudoc R10.2 · convite da equipe (equipe.html#CÓDIGO): a pessoa preenche os dados e cria a senha. A senha vai direto para o servidor de login; a clínica e o Prontudoc não veem.
(() => {
  "use strict";
  const API = "https://ysztktjvkdbskpsosfjp.supabase.co/functions/v1/prontudoc/convite", ENTRAR = "app/entrar.html?p=colaborador", TERMOS = "2.2", demo = location.hash === "#demo", tela = document.getElementById("tela");
  const codigo = location.hash.slice(1).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10), dig = (t) => String(t || "").replace(/\D/g, ""), UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");
  const ESP = [["geral", "Clínica geral"], ["dentistica", "Dentística"], ["protese", "Prótese"], ["perio", "Periodontia"], ["endo", "Endodontia"], ["implanto", "Implantodontia"], ["cirurgia", "Cirurgia"], ["orto", "Ortodontia"], ["odontoped", "Odontopediatria"], ["hof", "Harmonização"], ["estomato", "Estomatologia"], ["radiologia", "Radiologia"], ["dtm", "DTM e dor"], ["pne", "Necessidades especiais"], ["sono", "Sono"]];
  const mcpf = (v) => dig(v).slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2"), mfone = (v) => { const d = dig(v).slice(0, 11), k = d.length > 10 ? 7 : 6; return d.length < 3 ? d : "(" + d.slice(0, 2) + ") " + d.slice(2, k) + (d.length > k ? "-" + d.slice(k) : ""); };
  const cpfOk = (c) => { c = dig(c); return c.length === 11 && !/^(\d)\1+$/.test(c) && [9, 10].every((n) => { let t = 0; for (let i = 0; i < n; i++) t += c[i] * (n + 1 - i); return ((t * 10) % 11) % 10 === +c[n]; }); };
  const el = (t, c, x, a) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; for (const k in a || {}) e.setAttribute(k, a[k]); return e; };
  const D = { nome: "", cpf: "", rg: "", fone: "", email: "", titulo: "Dra.", cro: { uf: "SP", numero: "" }, esp: [], resp: { dias: [], emergencia: "", sistema: "", obs: "" }, senha: "", ok: false }; let c = null, passo = 0;

  async function pede(corpo) {
    if (demo) { await new Promise((r) => setTimeout(r, 500)); return corpo.acao === "ver" ? { clinica: "Clínica Aurora", nome: "Dra. Marina Alves", funcao: "dent", novo: true } : { ok: true }; }
    let r, j = null; try { r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }); } catch (e) { throw Object.assign(new Error("Sem internet agora. Confira a conexão e tente de novo."), { rede: true }); }
    try { j = await r.json(); } catch (e) { /* sem corpo */ } if (!r.ok) throw Object.assign(new Error((j && j.erro) || "Não deu certo agora. Tente de novo em instantes."), { status: r.status }); return j;
  }
  const bt = (t, cls, fn) => { const b = el("button", "bt " + (cls || ""), t, { type: "button" }); b.onclick = fn; return b; };
  /** Campo com nome em cima. `o` = [objeto, chave]; mascara opcional. */
  function campo(rot, o, a, mascara) { const l = el("label", "f"), i = el("input", "", null, a); l.append(el("span", "", rot), i); i.value = mascara ? mascara(o[0][o[1]]) : o[0][o[1]]; i.oninput = () => { if (mascara) i.value = mascara(i.value); o[0][o[1]] = i.value; }; return l; }
  function escolhe(rot, ops, tem, muda, um) { const f = el("fieldset", "gp"), g = el("div"); f.append(el("legend", "", rot), g); for (const [v, t] of ops) { const b = el("button", "", t, { type: "button", "aria-pressed": String(tem(v)) }); b.onclick = () => { muda(v); for (const x of g.children) if (um) x.setAttribute("aria-pressed", String(x === b)); if (!um) b.setAttribute("aria-pressed", String(tem(v))); }; g.appendChild(b); } return f; }
  const vira = (l, v) => { const i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1); };
  function mostra(tit, sub, ...resto) {
    const s = el("section", "passo"), h = el("h1", "tit" + (passo ? "" : " g"), tit, { tabindex: "-1" }); s.append(h); if (sub) s.appendChild(el("p", "sub", sub)); s.append(...resto);
    if (passo) { const t = el("div", "topo"), v = el("button", "vol", null, { type: "button", "aria-label": "Voltar" }), b = el("div", "barra", null, { role: "progressbar", "aria-label": "Passo " + passo + " de " + PASSOS.length, "aria-valuenow": passo, "aria-valuemin": 1, "aria-valuemax": PASSOS.length }), i = el("i"); v.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.500 6-6 6 6 6"/></svg>'; v.onclick = () => { passo--; pinta(); }; i.style.width = (100 * passo) / PASSOS.length + "%"; b.appendChild(i); t.append(v, b); s.prepend(t); }
    tela.replaceChildren(s); scrollTo(0, 0); h.focus({ preventScroll: true });
  }
  const erro = () => el("p", "er", "", { role: "alert" });
  /** Passo com "Continuar": `ver` devolve o aviso, ou "" quando está tudo certo. */
  function segue(ver, texto, faz) { const e = erro(), b = bt(texto || "Continuar", "p", async () => { const m = ver(); e.textContent = m; if (m) return; if (!faz) { passo++; return pinta(); } b.disabled = true; b.textContent = "Um instante…"; try { await faz(); } catch (x) { e.textContent = x.message; b.disabled = false; b.textContent = texto; } }); return [e, b]; }

  const dados = () => mostra("Os seus dados", "Só o administrador da clínica vê o CPF, o RG e os contatos.",
    campo("Nome completo", [D, "nome"], { autocomplete: "name", autocapitalize: "words", maxlength: "90" }),
    grade("du", campo("CPF", [D, "cpf"], { inputmode: "numeric", placeholder: "000.000.000-00", autocomplete: "off" }, mcpf), campo("RG", [D, "rg"], { placeholder: "00.000.000-0", autocomplete: "off", maxlength: "20" })),
    grade("du", campo("WhatsApp", [D, "fone"], { type: "tel", inputmode: "tel", placeholder: "(11) 90000-0000", autocomplete: "tel-national" }, mfone), campo("E-mail", [D, "email"], { type: "email", inputmode: "email", autocapitalize: "none", placeholder: "voce@email.com", autocomplete: "email", maxlength: "120" })),
    ...segue(() => { D.nome = D.nome.trim(); D.email = D.email.trim(); return D.nome.split(/\s+/).length < 2 ? "Escreva o nome e o sobrenome." : !cpfOk(D.cpf) ? "Confira o CPF: o número não está certo." : dig(D.rg).length < 5 ? "Escreva o RG." : ![10, 11].includes(dig(D.fone).length) ? "Confira o WhatsApp com DDD." : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(D.email) ? "Confira o e-mail." : ""; }));
  function grade(cls, ...l) { const g = el("div", cls); g.append(...l); return g; }
  function registro() {
    mostra("O seu registro", "O CRO sai nas receitas, atestados e orçamentos que você fizer.", escolhe("Como assina", [["Dra.", "Dra."], ["Dr.", "Dr."]], (v) => D.titulo === v, (v) => { D.titulo = v; }, true),
      grade("du tr", campo("UF", [D.cro, "uf"], { autocapitalize: "characters", autocomplete: "off" }, (v) => v.replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase()), campo("Número do CRO", [D.cro, "numero"], { inputmode: "numeric", autocomplete: "off" }, (v) => dig(v).slice(0, 10))), escolhe("O que você atende", ESP, (v) => D.esp.includes(v), (v) => vira(D.esp, v)),
      ...segue(() => (!UFS.includes(D.cro.uf) ? "Confira o estado do CRO. Exemplo: SP." : !D.cro.numero ? "Escreva o número do CRO." : !D.esp.length ? "Marque pelo menos uma área." : "")));
  }
  const sobre = () => mostra("Um pouco sobre você", "Rapidinho. Ajuda a clínica a se organizar.", escolhe("Em quais dias você trabalha?", ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((x) => [x, x]), (v) => D.resp.dias.includes(v), (v) => vira(D.resp.dias, v)),
    ...(["asb", "tsb"].includes(c.funcao) ? [escolhe("Você realiza radiografias?", [[true, "Sim"], [false, "Não"]], (v) => D.resp.raio === v, (v) => { D.resp.raio = v; }, true)] : []),
    campo("Em uma emergência, quem avisamos? (opcional)", [D.resp, "emergencia"], { placeholder: "Nome e telefone", maxlength: "90", autocomplete: "off" }), campo("Já usou outro sistema de clínica? (opcional)", [D.resp, "sistema"], { placeholder: "Qual?", maxlength: "60", autocomplete: "off" }), campo("Algo que a clínica precisa saber? (opcional)", [D.resp, "obs"], { placeholder: "Ex.: horário de saída, alergia", maxlength: "300", autocomplete: "off" }),
    ...segue(() => (!D.resp.dias.length ? "Marque os dias em que você trabalha." : ["asb", "tsb"].includes(c.funcao) && typeof D.resp.raio !== "boolean" ? "Responda se você realiza radiografias." : "")));
  function senha() {
    const REQ = [["8 caracteres ou mais", (s) => s.length >= 8], ["Uma letra", (s) => /[a-z]/i.test(s)], ["Um número", (s) => /\d/.test(s)]], l = campo(c.novo ? "Senha" : "Senha nova", [D, "senha"], { type: "password", autocomplete: "new-password", maxlength: "72" }), i = l.querySelector("input"), rq = el("ul", "rq"), li = REQ.map(([t]) => el("li", "", t)), v = el("button", "", "Mostrar", { type: "button" }), cx = el("div", "sn"), conta = () => REQ.forEach((r, k) => li[k].classList.toggle("ok", r[1](i.value)));
    rq.append(...li); i.addEventListener("input", conta); conta(); v.onclick = () => { const p = i.type === "password"; i.type = p ? "text" : "password"; v.textContent = p ? "Esconder" : "Mostrar"; }; cx.append(l, v);
    const cpf = c.novo ? [] : [campo("Confirme o seu CPF", [D, "cpf"], { inputmode: "numeric", placeholder: "000.000.000-00", autocomplete: "off" }, mcpf)];
    const ac = el("label", "ac"), k = el("input", "", null, { type: "checkbox" }), tx = el("span"); k.checked = D.ok; k.onchange = () => { D.ok = k.checked; }; tx.append("Li e aceito os ", el("a", "", "Termos de Uso", { href: "legal.html#termos", target: "_blank", rel: "noopener" }), " e li a ", el("a", "", "Política de Privacidade", { href: "legal.html#privacidade", target: "_blank", rel: "noopener" }), "."); ac.append(k, tx);
    mostra(c.novo ? "Crie a sua senha" : "Crie uma senha nova", "Você vai entrar com o seu CPF e esta senha.", ...cpf, cx, rq, el("p", "sig", "Só você sabe esta senha. Nem o Prontudoc nem o administrador da clínica têm acesso a ela. Se esquecer, toque em “Esqueci a senha” ou peça um link novo ao administrador."), ...(c.novo ? [ac] : []),
      ...segue(() => (!c.novo && !cpfOk(D.cpf) ? "Confira o CPF: o número não está certo." : !REQ.every((r) => r[1](D.senha)) ? "A senha precisa ter pelo menos 8 caracteres, com letras e números." : c.novo && !D.ok ? "Para continuar, aceite os Termos de Uso." : ""), c.novo ? "Terminar o cadastro" : "Salvar a senha", async () => {
        await pede({ acao: "criar", codigo, termos: TERMOS, nome: D.nome, cpf: dig(D.cpf), rg: D.rg, fone: dig(D.fone), email: D.email, senha: D.senha, ...(c.funcao === "dent" ? { titulo: D.titulo, cro: D.cro, esp: D.esp } : {}), resp: D.resp }); D.senha = ""; if (!demo) history.replaceState(null, "", location.pathname); fim();
      }));
  }
  function fim() {
    passo = 0; const f = el("div", "fim"), o = el("div", "ok"); o.innerHTML = '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.500 12.500 4.300 4.300 8.700-9.300"/></svg>'; f.appendChild(o);
    const a = el("a", "bt p", "Entrar no Prontudoc", { href: ENTRAR }); mostra(c.novo ? "Tudo pronto" : "Senha nova salva", "Entre com o seu CPF e a senha que você acabou de criar. Funciona no celular, no tablet e no computador.", a); tela.querySelector("section").prepend(f); tela.querySelector("section").style.textAlign = "center";
  }
  let PASSOS = [];
  const pinta = () => (passo ? PASSOS[passo - 1]() : inicio());
  function inicio() { const n = String(c.nome || "").replace(/^(dra?|dr)\.?\s+/i, "").split(" ")[0]; mostra((n ? "Olá, " + n + "." : "Olá.") + (c.novo ? "" : " Vamos trocar a sua senha."), c.novo ? (c.clinica || "A clínica") + " convidou você para a equipe. Preencha os seus dados e crie a sua senha. Leva uns 2 minutos." : (c.clinica || "A clínica") + " mandou este link para você criar outra senha.", bt("Começar", "p", () => { passo = 1; pinta(); })); }
  async function abre() {
    if (codigo.length !== 10 && !demo) { c = { novo: true }; return mostra("Abra pelo link do convite", "Toque no link que a clínica mandou para você. Se ele não abrir, peça outro ao administrador."); }
    try { c = await pede({ acao: "ver", codigo }); } catch (e) { return mostra(e.status === 404 ? "Este convite não vale mais" : "Não deu para abrir agora", e.status === 404 ? "Ele já foi usado ou passou dos 7 dias. Peça um link novo ao administrador da clínica. Já criou a senha? É só entrar." : e.message, ...(e.status === 404 ? [el("a", "bt p", "Entrar no Prontudoc", { href: ENTRAR })] : [bt("Tentar de novo", "p", abre)])); }
    const sem = String(c.nome || "").replace(/^(dra?|dr)\.?\s+/i, ""); D.nome = sem; if (/^dr\.?\s/i.test(c.nome || "")) D.titulo = "Dr."; PASSOS = c.novo ? [dados, ...(c.funcao === "dent" ? [registro] : []), sobre, senha] : [senha]; inicio();
  }
  addEventListener("hashchange", () => location.reload()); // outro convite aberto na mesma aba
  abre();
})();
