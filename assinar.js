// Prontudoc R9.41 · o paciente assina pelo gov.br. Aqui ele baixa o PDF, vai ao site do governo e devolve o arquivo assinado, embaralhado com a chave
// que veio no link, depois do "#" (o servidor não recebe a chave). Esta página nunca pede CPF nem senha: o login é só no site do governo.
(() => {
  "use strict";
  const SB = "https://ysztktjvkdbskpsosfjp.supabase.co/rest/v1/rpc/", CHAVE = "sb_publishable_ugt0DI2qNcGS5-FXU29JZA_gRAC1Qrx"; // chave pública, a mesma da extensão
  const app = document.getElementById("app"), MAX = 3e6;
  const el = (t, c, tx, at) => { const e = document.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; for (const k in at || {}) e.setAttribute(k, at[k]); return e; };
  const b64 = (u) => { let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }, de64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const fim = (tit, tx, ...mais) => { const p = el("section", "passo"); p.append(el("h1", "tit", tit), el("p", "sub", tx), ...mais); app.replaceChildren(p); scrollTo(0, 0); };
  const chave = (uso) => crypto.subtle.importKey("raw", de64(D.k), "AES-GCM", false, [uso]);
  async function rpc(nome, corpo) {
    let r; try { r = await fetch(SB + nome, { method: "POST", headers: { apikey: CHAVE, "Content-Type": "application/json" }, body: JSON.stringify(corpo) }); } catch (e) { throw new Error("Sem conexão agora. Confira a internet e tente de novo."); }
    if (!r.ok) throw new Error("Não deu certo agora. Tente de novo em alguns minutos."); return r.json();
  }
  let D = null; try { D = JSON.parse(new TextDecoder().decode(de64(/[#&]s=([\w-]+)/.exec(location.hash)[1]))); if (!/^[\w-]{20,}$/.test(D.t) || de64(D.k).length !== 32) D = null; } catch (e) { D = null; }
  function cores(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) hex = "#4A5560"; let c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const lum = (v) => { const [r, g, b] = v.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    while (1.05 / (lum(c) + 0.05) < 5) c = c.map((x) => Math.floor(x * 0.94)); document.documentElement.style.setProperty("--c", `rgb(${c.join(",")})`);
  }
  // a mesma conferência de src/shared/termos.js (conferirPdf); a clínica confere de novo quando o arquivo chega
  const assinado = (s) => /\/ByteRange\s*\[\s*\d+\s+\d+\s+\d+\s+\d+/.test(s) && /\/Contents\s*<[0-9a-fA-F]{200}/.test(s);

  function pagina(pdf) {
    const quem = D.c || "O consultório", url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" })), nome = String(D.d || "Documento").normalize("NFD").replace(/[^A-Za-z0-9 ]/g, "").trim().slice(0, 60) + ".pdf";
    const passo = (n, tit, ...x) => { const s = el("section", "ps"), d = el("div"); d.append(...x); s.append(el("i", "", String(n), { "aria-hidden": "true" }), el("h2", "", tit), d); s.feito = () => { s.classList.add("ok"); s.firstChild.textContent = "✓"; }; return s; };
    const bx = el("a", "bt p", "Baixar o documento", { href: url, download: nome }), p1 = passo(1, "Leia e baixe", el("p", "", "Leia com calma. Se tiver dúvida, fale com o consultório antes de assinar."), bx); bx.onclick = () => p1.feito();
    const ol = el("ol"); for (const t of ["Entre com a conta gov.br de " + (D.q || "quem vai assinar") + ".", "Escolha o documento que você baixou.", "Coloque o selo no espaço da última folha e confirme.", "Baixe o documento assinado e volte para esta página."]) ol.append(el("li", "", t));
    const go = el("a", "bt p", "Abrir o site do governo", { href: "https://assinador.iti.br", target: "_blank", rel: "noopener noreferrer" }), p2 = passo(2, "Assine no gov.br", ol, go); go.onclick = () => p2.feito();
    const inp = el("input", "", null, { type: "file", accept: "application/pdf,.pdf", hidden: "" }), er = el("p", "aviso ruim", null, { role: "alert" }), bt = el("button", "bt p", "Escolher o documento assinado", { type: "button" }), p3 = passo(3, "Devolva o assinado", el("p", "", "Ele vai direto para " + (D.c || "o consultório") + "."), bt, inp, er); er.hidden = true;
    const erro = (t) => { er.textContent = t; er.hidden = false; }; bt.onclick = () => inp.click();
    inp.onchange = async () => {
      const f = inp.files[0]; inp.value = ""; if (!f) return; er.hidden = true; if (f.size > MAX) return erro("O arquivo é grande demais. Escolha o PDF baixado do site do governo.");
      const u = new Uint8Array(await f.arrayBuffer()), s = new TextDecoder("latin1").decode(u);
      if (!s.slice(0, 1100).includes("%PDF-")) return erro("Este arquivo não é um PDF. Escolha o que você baixou do site do governo."); if (!assinado(s)) return erro("Este PDF ainda não está assinado. Escolha o que você baixou depois de assinar.");
      bt.disabled = true; bt.textContent = "Enviando…";
      try {
        const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await chave("encrypt"), new TextEncoder().encode(JSON.stringify({ pdf: b64(u) })))), z = new Uint8Array(12 + c.length); z.set(iv); z.set(c, 12);
        if (await rpc("gov_enviar", { p_token: D.t, p_cifra: b64(z) })) return fim("Pronto, obrigado!", "O documento assinado foi enviado. Guarde a sua cópia. Pode fechar esta página.");
        fim("Este link já foi usado ou venceu", "Peça um link novo ao consultório.");
      } catch (e) { erro(e.message); bt.disabled = false; bt.textContent = "Escolher o documento assinado"; }
    };
    const aj = (t, ...x) => { const d = el("details"), p = el("p"); p.append(...x); d.append(el("summary", "", t), p); return d; };
    const s = el("section", "passo"); s.append(el("h1", "tit", "Olá" + (D.n ? ", " + D.n : "") + "!"), el("p", "sub", quem + " mandou um documento para você assinar: " + (D.d || "documento") + ". É grátis e são 3 passos."), p1, p2, p3, el("h2", "sec", "Precisa de ajuda?"),
      aj("Esqueci a senha do gov.br", "Abra ", el("a", "", "acesso.gov.br", { href: "https://acesso.gov.br", target: "_blank", rel: "noopener noreferrer" }), ", digite o seu CPF e siga a opção de recuperar a conta."),
      aj("O site diz que a minha conta não pode assinar", "A conta precisa ser prata ou ouro. O próprio gov.br mostra como aumentar o nível, por exemplo pelo reconhecimento facial no aplicativo gov.br."),
      aj("Não consigo ou prefiro papel", "Sem problema. Avise o consultório: eles imprimem e você assina à caneta."),
      el("p", "tm", "Esta página não pede CPF nem senha. O login é só no site do governo."));
    app.replaceChildren(s);
  }
  (async () => {
    if (!D) return fim("Link incompleto", "Abra o link inteiro que o consultório mandou pelo WhatsApp."); cores(D.cor);
    if (!(window.crypto && crypto.subtle)) return fim("Abra em outro navegador", "Este navegador não tem a proteção necessária. Abra o link no Chrome ou no Safari.");
    const denovo = () => { const b = el("button", "bt p", "Tentar de novo", { type: "button" }); b.onclick = () => location.reload(); return b; };
    let v; try { v = await rpc("gov_ver", { p_token: D.t }); } catch (e) { return fim("Não abriu", e.message, denovo()); }
    if (!v || v.e !== "ok") return fim(v && v.e === "vencido" ? "Este link venceu" : "Este link já foi usado", "Peça um link novo ao consultório.");
    try { const u = de64(v.doc), j = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, await chave("decrypt"), u.slice(12)))); pagina(de64(j.pdf)); } catch (e) { fim("Não abriu", "O link parece incompleto. Peça outro ao consultório."); }
  })();
})();
