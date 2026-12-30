// Prontudoc R9.41 · o paciente assina pelo gov.br. Aqui ele lê o documento, vai ao site do governo e devolve o arquivo assinado, embaralhado com a chave
// que veio no link, depois do "#" (o servidor não recebe a chave). No caminho do gov.br, esta página não pede CPF nem senha: o login é só no site do governo.
(() => {
  "use strict";
  const SB = "https://ysztktjvkdbskpsosfjp.supabase.co/rest/v1/rpc/", CHAVE = "sb_publishable_ugt0DI2qNcGS5-FXU29JZA_gRAC1Qrx"; // chave pública, a mesma da extensão
  const app = document.getElementById("app"), MAX = 3e6;
  const el = (t, c, tx, at) => { const e = document.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; for (const k in at || {}) e.setAttribute(k, at[k]); return e; };
  const b64 = (u) => { let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }, de64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const fim = (tit, tx, ...mais) => { const p = el("section", "passo"); if (D) p.append(PDMarca(D, marca)); p.append(el("h1", "tit", tit), el("p", "sub", tx), ...mais); app.replaceChildren(p); scrollTo(0, 0); };
  const chave = (uso) => crypto.subtle.importKey("raw", de64(D.k), "AES-GCM", false, [uso]);
  async function rpc(nome, corpo) {
    let r; try { r = await fetch(SB + nome, { method: "POST", headers: { apikey: CHAVE, "Content-Type": "application/json" }, body: JSON.stringify(corpo) }); } catch (e) { throw new Error("Sem conexão agora. Confira a internet e tente de novo."); }
    if (!r.ok) throw new Error("Não deu certo agora. Tente de novo em alguns minutos."); return r.json();
  }
  let marca = null, D = null; try { D = JSON.parse(new TextDecoder().decode(de64(/[#&]s=([\w-]+)/.exec(location.hash)[1]))); if (!/^[\w-]{20,}$/.test(D.t) || de64(D.k).length !== 32) D = null; } catch (e) { D = null; }
  if (/^#(demo|aqui-demo)/.test(location.hash)) { D = { ...PDMarca.exemplo }; if (location.hash === "#aqui-demo") D.a = 1; if (location.hash === "#demo=a") try { D.x = JSON.parse(sessionStorage.getItem("pd.texto.demo")) || D.x; } catch (e) { /* fica o orçamento */ } }
  function cores(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) hex = "#4A5560"; let c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const lum = (v) => { const [r, g, b] = v.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    while (1.05 / (lum(c) + 0.05) < 5) c = c.map((x) => Math.floor(x * 0.94)); document.documentElement.style.setProperty("--c", `rgb(${c.join(",")})`);
  }
  // a mesma conferência de src/shared/termos.js (conferirPdf); a clínica confere de novo quando o arquivo chega
  const assinado = (s) => /\/ByteRange\s*\[\s*\d+\s+\d+\s+\d+\s+\d+/.test(s) && /\/Contents\s*<[0-9a-fA-F]{200}/.test(s);

  // R9.43: um botão só. Ele baixa o documento e abre o gov.br; quando a pessoa volta, esta página já está pedindo o arquivo assinado.
  // O site do governo não abre dentro de outra página (X-Frame-Options) nem avisa quando a pessoa termina: por isso o PDF assinado precisa ser escolhido aqui.
  // R9.44: o documento já aparece escrito. x = { titulo, linhas, itens, codigo }: os mesmos dados que geraram o PDF, vindos no mesmo pacote embaralhado.
  function papel(x) {
    const f = el("article", "doc", null, { "aria-label": "Documento" }), lista = (l) => { const u = el("ul"); for (const i of l || []) u.append(el("li", "", i)); return u; };
    f.append(el("h2", "", x.titulo)); for (const l of x.linhas || []) f.append(el("p", "doc-q", l));
    for (const s of x.itens || []) { f.append(el("h3", "", s.t)); for (const p of s.p || []) f.append(el("p", "", p)); if (s.l) f.append(lista(s.l)); for (const g of s.g || []) f.append(el("h4", "", g.t), lista(g.l)); }
    if (x.codigo) f.append(el("small", "", "Código do documento: " + x.codigo)); return f;
  }
  function pagina(pdf, m, x, soVer) {
    const quem = D.c || "o consultório", url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" })), nome = String(D.d || "Documento").normalize("NFD").replace(/[^A-Za-z0-9 ]/g, "").trim().slice(0, 60) + ".pdf";
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
    const baixa = () => { const a = el("a", "", null, { href: url, download: nome }); document.body.append(a); a.click(); a.remove(); };
    const gov = (t, c) => el("a", "bt " + c, t, D.demo ? { href: "#demo" } : { href: "https://assinador.iti.br", target: "_blank", rel: "noopener noreferrer" });
    const passos = (l) => { const o = el("ol", "pas"); for (const [t, x] of l) { const li = el("li"), d = el("div"); d.append(el("b", "", t), el("span", "", x)); li.append(d); o.append(li); } return o; };
    const aj = (t, ...x) => { const d = el("details"), p = el("p"); p.append(...x); d.append(el("summary", "", t), p); return d; };
    const ajuda = () => [el("h2", "sec", "Precisa de ajuda?"),
      aj("Esqueci a senha do gov.br", "Abra ", el("a", "", "acesso.gov.br", { href: "https://acesso.gov.br", target: "_blank", rel: "noopener noreferrer" }), ", digite o seu CPF e siga a opção de recuperar a conta."),
      aj("O site diz que a minha conta não pode assinar", "A conta precisa ser prata ou ouro. O próprio gov.br mostra como aumentar o nível, por exemplo pelo reconhecimento facial no aplicativo gov.br."),
      aj("Não consigo assinar por aqui", "Sem problema. Toque em Assinar na consulta: o consultório imprime e você assina à caneta."),
      el("p", "tm", "Esta página não pede CPF nem senha. O login é só no site do governo.")];

    if (soVer) { // R9.86: receita, pedido ou atestado: só ler e guardar
      const s = el("section", "passo"), b = el("button", "bt", "Guardar no aparelho", { type: "button" }); b.onclick = baixa; document.title = D.d || "Documento";
      s.append(PDMarca(D, m), el("h1", "tit", "Olá" + (D.n ? ", " + D.n : "") + "!"), el("p", "sub", quem + " mandou para você: " + (D.d || "documento") + "."), el("a", "bt p", "Abrir o documento", { href: url, target: "_blank", rel: "noopener" }), b, el("p", "tm", "O link vale 15 dias. Guarde a sua cópia.")); return app.replaceChildren(s);
    }
    const final = (tit, tx) => { const f = el("div", "fim"), o = el("div", "ok"), v = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); for (const [k, x] of Object.entries({ viewBox: "0 0 24 24", width: 46, height: 46, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) v.setAttribute(k, x); p.setAttribute("d", "m6 12.5 4 4 8-9"); v.append(p); o.append(v);
        f.append(o, el("h1", "tit", tit), el("p", "sub", tx)); const x = el("section", "passo"); x.append(PDMarca(D, m), f); app.replaceChildren(x); scrollTo(0, 0); };
    const devolve = async (o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await chave("encrypt"), new TextEncoder().encode(JSON.stringify(o)))), z = new Uint8Array(12 + c.length); z.set(iv); z.set(c, 12); return rpc("gov_enviar", { p_token: D.t, p_cifra: b64(z) }); }, usado = () => fim("Este link já foi usado ou venceu", "Peça um link novo ao consultório.");
    /** Prefere assinar à caneta: avisa o consultório, que vê isso na ficha. Gasta o link. */
    function naConsulta() {
      const s = el("section", "passo"), er = el("p", "aviso ruim", null, { role: "alert" }), b = el("button", "bt p", "Avisar o consultório", { type: "button" }), vt = el("button", "bt", "Voltar ao documento", { type: "button" }); er.hidden = true; vt.onclick = inicio;
      const ok = () => final("Combinado", "Avisamos " + quem + ". Você assina à caneta na consulta. Pode fechar esta página.");
      b.onclick = async () => { if (D.demo) return ok(); b.disabled = true; er.hidden = true; try { if (await devolve({ consulta: true })) return ok(); usado(); } catch (e) { er.textContent = e.message; er.hidden = false; b.disabled = false; } };
      s.append(PDMarca(D, m), el("h1", "tit", "Assinar na consulta?"), el("p", "sub", "O consultório imprime o documento e você assina à caneta. Se mudar de ideia depois, peça um link novo."), er, b, vt); app.replaceChildren(s); scrollTo(0, 0);
    }
    function inicio() {
      const s = el("section", "passo"), go = gov("Assinar com gov.br", "p"), pe = el("div", "assina"), cons = el("button", "bt", "Assinar na consulta", { type: "button" }); let baixou = false; cons.onclick = naConsulta;
      pe.append(go, cons);
      go.onclick = (e) => {
        if (D.demo) { e.preventDefault(); return volta(); }
        // no iPhone o aviso de download some se outra página abrir junto: primeiro baixa, depois abre
        if (apple && !baixou) { e.preventDefault(); baixou = true; baixa(); return guardou(); }
        if (!baixou) baixa(); setTimeout(volta, 900);
      };
      s.append(PDMarca(D, m), el("h1", "tit", "Olá" + (D.n ? ", " + D.n : "") + "!"), el("p", "sub", "Leia o documento e assine no fim. É grátis e leva uns 2 minutos."), x ? papel(x) : el("a", "bt", "Ler o documento", { href: url, target: "_blank", rel: "noopener" }), el("h2", "sec", "Como assinar"),
        passos([["Toque em Assinar com gov.br", "O documento vai para o seu celular e o site do governo abre."], ["Entre e assine", "Use a conta de " + (D.q || "quem vai assinar") + ". Escolha “" + nome + "”, ponha o selo na última folha e baixe o assinado."], ["Volte para cá", "Esta página fica esperando. É só enviar o arquivo."]]), ...ajuda(), pe);
      app.replaceChildren(s); scrollTo(0, 0);
    }
    /** iPhone e iPad (R9.86): o documento já foi para o aparelho; a tela seguinte só tem o botão do governo e diz qual arquivo escolher lá. */
    function guardou() {
      const s = el("section", "passo"), go = gov("Abrir o gov.br", "p"), de = el("button", "bt", "Baixar de novo", { type: "button" }); de.onclick = baixa; go.onclick = (e) => { if (D.demo) e.preventDefault(); setTimeout(volta, 900); };
      s.append(PDMarca(D, m), el("h1", "tit", "Agora é só entrar e assinar"), el("p", "sub", "Se aparecer um aviso, toque em Transferir."),
        passos([["Entre no gov.br", "O site do governo abre já na entrada. Use a conta de " + (D.q || "quem vai assinar") + "."], ["Escolha o arquivo", "Toque em Escolher arquivo e depois em Transferências. O nome é “" + nome + "”."], ["Assine e baixe", "Ponha o selo na última folha, assine, baixe e volte para cá."]]), go, de, ...ajuda()); app.replaceChildren(s); scrollTo(0, 0);
    }
    function volta() {
      const s = el("section", "passo"), inp = el("input", "", null, { type: "file", accept: "application/pdf,.pdf", hidden: "" }), er = el("p", "aviso ruim", null, { role: "alert" }), rot = "Enviar o documento assinado", b = el("button", "bt p", rot, { type: "button" }); er.hidden = true;
      const erro = (t) => { er.textContent = t; er.hidden = false; }, de = el("button", "bt", "Voltar ao documento", { type: "button" }); de.onclick = inicio;
      const feito = () => final("Assinatura realizada", "O documento já foi para " + quem + ". Guarde a sua cópia. Pode fechar esta página.");
      b.onclick = () => (D.demo ? feito() : inp.click());
      inp.onchange = async () => {
        const f = inp.files[0]; inp.value = ""; if (!f) return; er.hidden = true; if (f.size > MAX) return erro("O arquivo é grande demais. Escolha o PDF baixado do site do governo.");
        const u = new Uint8Array(await f.arrayBuffer()), t = new TextDecoder("latin1").decode(u);
        if (!t.slice(0, 1100).includes("%PDF-")) return erro("Este arquivo não é um PDF. Escolha o que você baixou do site do governo."); if (!assinado(t)) return erro("Este PDF ainda não está assinado. Escolha o que você baixou depois de assinar.");
        b.disabled = true; b.textContent = "Enviando…";
        try {
                    if (await devolve({ pdf: b64(u) })) return feito(); usado();
        } catch (e) { erro(e.message); b.disabled = false; b.textContent = rot; }
      };
      s.append(PDMarca(D, m), el("h1", "tit", "Já assinou?"), el("p", "sub", "Escolha o arquivo que você baixou do gov.br depois de assinar. Ele costuma ser o primeiro da lista."), inp, er, b, de, ...ajuda()); app.replaceChildren(s); scrollTo(0, 0);
    }
    inicio();
  }
  (async () => {
    // R9.99: assinar aqui mesmo (D.a) e conferir pelo código (#conferir) ficam em assinar-aqui.js
    if ((D && D.a) || (!D && location.hash === "#conferir")) return PDAqui({ D, rpc, el, fim, papel, cores, abre: async (doc) => { const u = de64(doc); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, await chave("decrypt"), u.slice(12)))); } });
    if (!D) return fim("Link incompleto", "Abra o link inteiro que o consultório mandou pelo WhatsApp."); cores(D.cor);
    if (D.demo) return pagina(new TextEncoder().encode("%PDF-1.4"), D.m, D.x);
    if (!(window.crypto && crypto.subtle)) return fim("Abra em outro navegador", "Este navegador não tem a proteção necessária. Abra o link no Chrome ou no Safari.");
    const denovo = () => { const b = el("button", "bt p", "Tentar de novo", { type: "button" }); b.onclick = () => location.reload(); return b; };
    let v; try { v = await rpc("gov_ver", { p_token: D.t }); } catch (e) { return fim("Não abriu", e.message, denovo()); }
    if (!v || v.e !== "ok") return fim(v && v.e === "vencido" ? "Este link venceu" : "Este link já foi usado", "Peça um link novo ao consultório.");
    try { const u = de64(v.doc), j = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, await chave("decrypt"), u.slice(12)))); let p = j.pdf; if (!p) try { p = sessionStorage.getItem("pd.ficha." + D.t); j.txt = JSON.parse(sessionStorage.getItem("pd.texto." + D.t)); } catch (e) { p = p || ""; } // a anamnese nasce no celular (anamnese.js)
      marca = j.marca; if (!p) return fim("Suas respostas já chegaram", "Falta só a assinatura. Dá para assinar na consulta, sem problema."); pagina(de64(p), j.marca, j.txt, j.ver); } catch (e) { fim("Não abriu", "O link parece incompleto. Peça outro ao consultório."); }
  })();
})();
