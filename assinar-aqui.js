// Prontudoc R9.99 · "Assinar aqui" no celular do paciente e a conferência pública pelo código. assinar.js chama; as contas são as de assina-aqui.js (cópia de src/shared).
// CPF e nascimento não saem daqui: o servidor recebe só a prova embaralhada com a chave do link. Nunca se pede senha.
window.PDAqui = (ctx) => {
  "use strict";
  const { D, rpc, el, fim, papel, abre, cores } = ctx, Q = window.SMAssinaAqui, app = document.getElementById("app"), clinica = (D && D.c) || "o consultório";
  const poe = (s) => { app.replaceChildren(s); scrollTo(0, 0); }, bt = (t, c, fn) => { const b = el("button", "bt " + (c || ""), t, { type: "button" }); b.onclick = fn; return b; };
  const campo = (rot, at) => { const l = el("label", "f"), i = el("input", "", null, { autocomplete: "off", inputmode: "numeric", ...at }); l.append(el("span", "", rot), i); return [l, i]; };
  const aviso = () => { const p = el("p", "aviso ruim", null, { role: "alert" }); p.hidden = true; return (t) => { if (t == null) return p; p.textContent = t; p.hidden = !t; }; };
  const PAROU = { nada: ["Este link não vale mais", "O consultório mandou outro ou cancelou o pedido."], usado: ["Você já assinou", "O documento já está com o consultório. Pode fechar esta página."], vencido: ["Este link venceu", "Peça um link novo ao consultório."], travado: ["Link travado por segurança", "Foram muitas tentativas. Peça um link novo ao consultório."], mudou: ["O documento mudou", "Peça um link novo ao consultório."] };
  const parou = (e) => { const x = PAROU[e]; if (x) fim(...x); return !!x; };
  const mCpf = (v) => Q.digitos(v).slice(0, 11).replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2").replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2"), mData = (v) => Q.digitos(v).slice(0, 8).replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2");
  const iso = (v) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v); if (!m) return ""; const s = m[3] + "-" + m[2] + "-" + m[1], d = new Date(s + "T12:00:00Z"); return !isNaN(d) && d.toISOString().slice(0, 10) === s ? s : ""; };
  let marca = D && D.m, cpf = "", prova = "";

  /** 1. Confirma quem é. Só então o servidor entrega o documento. */
  function entrada() {
    const s = el("section", "passo"), er = aviso(), [lc, c] = campo(D.r ? "CPF do responsável" : "Seu CPF", { maxlength: "14", placeholder: "000.000.000-00" }), [ln, n] = campo(D.r ? "Nascimento do paciente" : "Seu nascimento", { maxlength: "10", placeholder: "dd/mm/aaaa" });
    c.oninput = () => { c.value = mCpf(c.value); }; n.oninput = () => { n.value = mData(n.value); };
    const b = bt("Abrir o documento", "p", async () => {
      er(""); if (Q.digitos(c.value).length !== 11) { er("Confira o CPF."); return c.focus(); } if (!iso(n.value)) { er("Confira a data de nascimento."); return n.focus(); } b.disabled = true;
      try {
        cpf = c.value; if (D.demo) return ler({ d: D.x, marca: D.m }); prova = await Q.provaQuem(D.k, c.value, iso(n.value)); const v = await rpc("assina_abrir", { p_token: D.t, p_quem: prova });
        if (v.e === "quem") er("Os dados não são iguais aos da sua ficha. Confira ou fale com " + clinica + "."); else if (!parou(v.e)) { const j = await abre(v.doc); marca = j.marca; ler(j); }
      } catch (e) { er(e.message && !/decrypt|JSON|operation/i.test(e.name + e.message) ? e.message : "O link parece incompleto. Peça outro ao consultório."); } finally { b.disabled = false; }
    });
    s.append(PDMarca(D, marca), el("h1", "tit", "Olá" + (D.n ? ", " + D.n : "") + "!"), el("p", "sub", clinica + " pediu a sua assinatura: " + (D.d || "documento") + ". Confirme que é você."), lc, ln, er(), b, el("p", "tm", "Não pedimos senha. O CPF e o nascimento servem só para comparar com a sua ficha.")); poe(s);
  }
  /** 2. Lê, aceita e digita o código que veio na mensagem. j = { d: documento, marca, sd: assinatura do dentista, por } */
  function ler(j) {
    const s = el("section", "passo"), er = aviso(), ac = el("label", "ac"), ax = el("input", "", null, { type: "checkbox" }), [lk, k] = campo("Código de 6 números", { maxlength: "7", placeholder: "000 000" }); k.classList.add("cod"); k.oninput = () => { k.value = Q.falado(Q.digitos(k.value).slice(0, 6)); };
    ac.append(ax, el("span", "", Q.ACEITE));
    const b = bt("Assinar", "p", async () => {
      er(""); if (!ax.checked) { er("Marque que leu e concorda."); return ax.focus(); } if (Q.digitos(k.value).length !== 6) { er("Digite o código que veio na mensagem."); return k.focus(); } b.disabled = true;
      try {
        const rs = await Q.resumo(j.d), v = D.demo ? { e: "ok", cod: "EXEM-PLO0-0000", em: new Date().toISOString(), ip: "", ap: navigator.userAgent } : await rpc("assina_fazer", { p_token: D.t, p_quem: prova, p_cod: await Q.provaCod(D.k, k.value), p_resumo: rs });
        if (v.e === "ok") return pronto(j, rs, v); if (v.e === "codigo") er("O código não confere. Ele está na mensagem do consultório."); else if (!parou(v.e)) er("Não deu certo agora. Tente de novo.");
      } catch (e) { er(e.message); } finally { b.disabled = false; }
    });
    s.append(PDMarca(D, marca), el("h1", "tit", "Leia e assine"), papel(j.d), el("h2", "sec", "Assinar"), ac, lk, el("p", "tm cod-t", "O código está na mesma mensagem do link."), er(), b, el("p", "tm", Q.AVISO.split(". ")[0] + ". Para assinar pelo gov.br (nível avançado) ou no papel, avise o consultório.")); poe(s);
  }
  /** 3. Pronto. A cópia sai igual à da clínica, com a folha de assinatura. */
  function pronto(j, rs, v) {
    const f = el("div", "fim"), o = el("div", "ok"), s = el("section", "passo"); o.innerHTML = '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 12.5 4 4 8-9"/></svg>';
    const copia = bt("Guardar a minha cópia", "p", () => {
      const sigs = [{ papel: "paciente", nome: D.q, resp: !!D.r, cpf: Q.cpfOculto(cpf), prova: "link", por: j.por, cod: v.cod, em: v.em, ip: v.ip, ap: v.ap }].concat(j.sd || []), d = { ...j.d, data: new Date(j.d.data || v.em), folha: Q.folha(sigs, rs, location.origin + location.pathname) };
      const u = URL.createObjectURL(new Blob([SMPdf.pdf(SMPdf.termo(d))], { type: "application/pdf" })), a = el("a", "", null, { href: u, download: "Documento assinado.pdf" }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 120000);
    });
    f.append(o, el("h1", "tit", "Assinatura realizada"), el("p", "sub", "O documento já está com " + clinica + "."), el("p", "tm", "Código de verificação"), el("p", "cod-v", v.cod)); s.append(PDMarca(D, marca), f, D.demo ? "" : copia, el("p", "tm", "Guarde a sua cópia agora: este link não abre de novo.")); poe(s);
  }
  /** Conferência pública: o código impresso na folha mostra título, data e iniciais. Nenhum dado pessoal. */
  function conferir() {
    document.title = "Conferir assinatura"; cores("#1D1D1F"); /* R9.99: sem clínica aqui; não cair no azul padrão */ const s = el("section", "passo"), er = aviso(), r = el("div", "conf", null, { "aria-live": "polite" }), [l, c] = campo("Código de verificação", { maxlength: "14", placeholder: "0000-0000-0000", inputmode: "text", autocapitalize: "characters" });
    c.oninput = () => { c.value = c.value.toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 12).replace(/(.{4})(?=.)/g, "$1-"); };
    const b = bt("Conferir", "p", async () => {
      er(""); r.replaceChildren(); if (c.value.length !== 14) { er("O código tem 12 letras e números."); return c.focus(); } b.disabled = true;
      try {
        const v = await rpc("assina_conferir", { p_codigo: c.value }); if (!v) return er("Não achei esta assinatura. Confira o código na última folha.");
        const li = (a, x) => { const p = el("p"); p.append(el("span", "", a), el("b", "", x)); return p; }; r.append(el("h2", "sec", "Confere"), li("Documento", v.titulo), li("Assinado em", Q.quando(v.em)), li("Quem assinou", v.iniciais + (v.papel === "dentista" ? " (profissional)" : " (paciente ou responsável)")), li("Resumo (SHA-256)", v.resumo), el("p", "tm", "O resumo precisa ser igual ao que está na última folha do documento."));
      } catch (e) { er(e.message); } finally { b.disabled = false; }
    });
    s.append(el("h1", "tit", "Conferir assinatura"), el("p", "sub", "Digite o código que está na última folha do documento assinado no Prontudoc."), l, er(), b, r); poe(s);
  }
  if (!D) return conferir();
  cores(D.cor); if (D.demo) return entrada();
  if (!(window.crypto && crypto.subtle)) return fim("Abra em outro navegador", "Este navegador não tem a proteção necessária. Abra o link no Chrome ou no Safari.");
  rpc("assina_abrir", { p_token: D.t, p_quem: "" }).then((v) => { if (!parou(v.e)) entrada(); }, (e) => fim("Não abriu", e.message, bt("Tentar de novo", "p", () => location.reload())));
};
