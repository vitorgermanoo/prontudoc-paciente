// Prontudoc R9.37 · o paciente responde a anamnese no celular. As respostas saem daqui embaralhadas (AES-GCM) com a chave que veio no link,
// depois do "#": o servidor não recebe a chave e não consegue ler. Textos do link entram sempre como texto, nunca como HTML.
(() => {
  "use strict";
  const SB = "https://ysztktjvkdbskpsosfjp.supabase.co/rest/v1/rpc/", CHAVE = "sb_publishable_ugt0DI2qNcGS5-FXU29JZA_gRAC1Qrx"; // chave pública, a mesma da extensão
  const app = document.getElementById("app"), PR = window.SMProntuario;
  const el = (t, c, tx, at) => { const e = document.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; for (const k in at || {}) e.setAttribute(k, at[k]); return e; };
  const b64 = (u) => { let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }, de64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const tela = (...x) => { const p = el("section", "passo"); p.append(...x); app.replaceChildren(p); scrollTo(0, 0); };
  const fim = (tit, tx) => tela(...(D && window.PDMarca ? [PDMarca(D, G && G.marca)] : []), el("h1", "tit", tit), el("p", "sub", tx));
  async function rpc(nome, corpo) {
    let r; try { r = await fetch(SB + nome, { method: "POST", headers: { apikey: CHAVE, "Content-Type": "application/json" }, body: JSON.stringify(corpo) }); } catch (e) { throw new Error("Sem conexão agora. Confira a internet e toque de novo. Suas respostas continuam aqui."); }
    if (!r.ok) throw new Error("Não deu certo agora. Tente de novo em alguns minutos. Suas respostas continuam aqui."); return r.json();
  }
  let D = null; try { D = JSON.parse(new TextDecoder().decode(de64(/[#&]a=([\w-]+)/.exec(location.hash)[1]))); if (!/^[\w-]{20,}$/.test(D.t) || de64(D.k).length !== 32) D = null; } catch (e) { D = null; }
  if (location.hash === "#demo") D = PDMarca.exemplo;

  function cores(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || "")) hex = "#4A5560"; let c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const lum = (v) => { const [r, g, b] = v.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    while (1.05 / (lum(c) + 0.05) < 5) c = c.map((x) => Math.floor(x * 0.94)); document.documentElement.style.setProperty("--c", `rgb(${c.join(",")})`);
  }
  let G = null; // R9.42: marca da clínica (gov_links). Sem isso, a página segue igual
  async function abrirG() {
    if (!/^[\w-]{20,}$/.test(D.g || "")) return;
    try { const v = await rpc("gov_ver", { p_token: D.g }); if (!v || v.e !== "ok") return; const u = de64(v.doc), ch = await crypto.subtle.importKey("raw", de64(D.k), "AES-GCM", false, ["decrypt"]); G = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, ch, u.slice(12)))); } catch (e) { G = null; }
  }
  function ficha() {
    const inf = !!D.i, R = {}, caixas = [], quem = D.c || "o consultório", s = el("section", "passo"), pg = el("div", "prog", null, { role: "progressbar", "aria-label": "Perguntas respondidas" }), pi = el("i"); pg.append(pi);
    const anda = () => { const n = caixas.filter(([k]) => R[k]).length; pi.style.width = (100 * n) / (caixas.length || 1) + "%"; pg.setAttribute("aria-valuenow", String(Math.round((100 * n) / (caixas.length || 1)))); };
    s.append(PDMarca(D, G && G.marca), pg, el("h1", "tit", "Olá" + (D.n && !inf ? ", " + D.n : "") + "!"), el("p", "sub", (inf ? "Responda sobre a saúde da criança" + (D.n ? " (" + D.n + ")" : "") : "Responda sobre a sua saúde") + " antes da consulta. Leva uns 3 minutos. As respostas vão só para " + quem + "."));
    for (const [tit, qs] of inf ? PR.ANAMNESE_INFANTIL : PR.ANAMNESE_ADULTO) {
      if (/feito pelo dentista/i.test(tit)) continue; s.append(el("h2", "sec", tit === "O que o paciente sente" ? "O que você sente" : tit));
      qs.forEach(([k, rot, tipo, o = {}]) => {
        if (k === "gostos" && !inf) rot = "Do que você gosta? (música, time, passeio…)";
        if ((o.fem && D.h) || k === "convOdonto") return; const q = el("div", "pq"), id = "q-" + k;
        if (tipo === "ta") { const l = el("label", "", rot + " (opcional)", { for: id }), t = el("textarea", "cp", null, { id, maxlength: "1000" }); t.oninput = () => { R[k] = t.value; }; q.append(l, t); s.append(q); return; }
        const op = el("div", "op", null, { role: "group", "aria-labelledby": id }), det = tipo === "sn" && o.det ? el("input", "cp", null, { placeholder: o.lista ? o.outra || "Outro: escreva aqui" : o.det, "aria-label": rot + " " + o.det, maxlength: "300" }) : null, chips = o.lista ? el("div", "chs") : null; if (det) { det.hidden = true; det.oninput = () => { R[k].d = o.lista ? junta() : det.value; }; }
        const marc = (g) => [...chips.querySelectorAll(g + ' button[aria-pressed="true"]')].map((b) => b.textContent), junta = () => [...marc(".al"), det.value.trim()].filter(Boolean).join("; ");
        if (chips) { chips.hidden = true; for (const [g, ts, cl] of [...o.lista.map(([g, ts]) => [g, ts, "al"]), ...(o.reac ? [["O que aconteceu na reação?", o.reac, "re"]] : [])]) { const w = el("div", "chg " + cl, null, { role: "group", "aria-label": g || o.det }); w.append(el("small", "", g || o.det)); for (const t of ts) { const b = el("button", "", t, { type: "button", "aria-pressed": "false" }); b.onclick = () => { const v = b.getAttribute("aria-pressed") !== "true"; if (o.um) for (const y of w.querySelectorAll("button")) y.setAttribute("aria-pressed", "false"); b.setAttribute("aria-pressed", String(v)); R[k].d = junta(); if (o.reac) R[k].r = marc(".re").join("; "); q.classList.remove("falta"); }; w.append(b); } chips.append(w); } }
        for (const [v, t] of tipo === "sn" ? [["s", "Sim"], ["n", "Não"]] : o.op.map((x) => [x, x === "Não sabe / não aferida" ? "Não sei" : x])) {
          const b = el("button", "", t, { type: "button", "aria-pressed": "false" }); b.onclick = () => { R[k] = tipo === "sn" ? Object.assign({ v, d: det ? (chips ? junta() : det.value) : "" }, o.reac ? { r: marc(".re").join("; ") } : {}) : v; [...op.children].forEach((y) => y.setAttribute("aria-pressed", String(y === b))); q.classList.remove("falta"); anda(); if (det) { det.hidden = v !== "s" || !!o.so; if (chips) chips.hidden = v !== "s"; else if (v === "s") det.focus(); } }; op.append(b);
        }
        q.append(el("b", "", rot, { id }), op); if (chips) q.append(chips); if (det) q.append(det); s.append(q); caixas.push([k, q]);
      });
    }
    let como = ""; const qo = el("div", "pq"), oo = el("div", "op", null, { role: "group", "aria-labelledby": "q-como" }); // R9.82: não pergunta se a clínica já sabe (D.o)
    for (const v of PR.ORIGENS) { const b = el("button", "", v === "Indicação de paciente" ? "Um paciente indicou" : v, { type: "button", "aria-pressed": "false" }); b.onclick = () => { como = como === v ? "" : v; [...oo.children].forEach((y) => y.setAttribute("aria-pressed", String(y === b && !!como))); }; oo.append(b); }
    qo.append(el("b", "", "Como conheceu a clínica? (opcional)", { id: "q-como" }), oo);
    const nome = el("input", "cp", null, { id: "nome", autocomplete: "name", maxlength: "120" }), qn = el("div", "pq"), ac = el("label", "ac"), ck = el("input", "", null, { type: "checkbox" }), er = el("p", "aviso ruim", null, { role: "alert" }), bt = el("button", "bt p", "Enviar", { type: "button" });
    er.hidden = true; qn.append(el("label", "", inf ? "Nome do responsável" : "Seu nome completo", { for: "nome" }), nome);
    const pv = el("a", "", "Política de Privacidade", { href: "legal.html#paciente", target: "_blank", rel: "noopener" }), at = el("span", "", "Declaro que as respostas são verdadeiras e autorizo " + quem + " a usar estes dados de saúde no " + (inf ? "atendimento da criança" : "meu atendimento") + ", como explica a "); at.append(pv, "."); ac.append(ck, at);
    const erro = (t, q) => { er.textContent = t; er.hidden = false; if (q) { q.classList.add("falta"); q.scrollIntoView({ block: "center", behavior: "smooth" }); } };
    const recebido = () => fim("Recebido, obrigado!", "Suas respostas já estão com " + quem + ". Pode fechar esta página. Se algo mudar, avise no dia da consulta.");
    bt.onclick = async () => {
      er.hidden = true; const f = caixas.filter(([k]) => !R[k]); caixas.forEach(([k, q]) => q.classList.toggle("falta", !R[k]));
      if (f.length) return erro(f.length === 1 ? "Falta responder 1 pergunta." : "Faltam " + f.length + " perguntas.", f[0][1]);
      if (nome.value.trim().length < 3) return erro("Escreva o nome completo.", qn); qn.classList.remove("falta"); if (!ck.checked) return erro("Marque a declaração para enviar.");
      if (D.demo) { removeEventListener("beforeunload", segura); return recebido(); }
      bt.disabled = true; bt.textContent = "Enviando…";
      try {
        const iv = crypto.getRandomValues(new Uint8Array(12)), ch = await crypto.subtle.importKey("raw", de64(D.k), "AES-GCM", false, ["encrypt"]), corpo = { v: 1, r: R, ...(como ? { como } : {}), nome: inf ? "" : nome.value.trim(), resp: inf ? nome.value.trim() : "" };
        const c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, ch, new TextEncoder().encode(JSON.stringify(corpo)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12);
        if (await rpc("anam_enviar", { p_token: D.t, p_cifra: b64(u) })) { removeEventListener("beforeunload", segura); return recebido(); }
        removeEventListener("beforeunload", segura); fim("Este link já foi usado ou venceu", "Peça um link novo para " + quem + ".");
      } catch (e) { erro(e.message); bt.disabled = false; bt.textContent = "Enviar"; }
    };
    const segura = (e) => { if (Object.keys(R).length) e.preventDefault(); }; addEventListener("beforeunload", segura);
    s.append(el("h2", "sec", "Para terminar"), ...(D.o ? [] : [qo]), qn, ac, er, bt, el("p", "tm", "Suas respostas são embaralhadas neste celular antes de sair. Dúvidas sobre os seus dados: fale com " + quem + ".")); app.replaceChildren(s);
  }
  (async () => {
    if (!D) return fim("Link incompleto", "Abra o link inteiro que o consultório mandou pelo WhatsApp."); cores(D.cor); document.title = "Ficha de saúde" + (D.c ? " · " + D.c : "");
    if (D.demo) { G = { marca: D.m }; return ficha(); }
    if (!(window.crypto && crypto.subtle)) return fim("Abra em outro navegador", "Este navegador não tem a proteção necessária. Abra o link no Chrome ou no Safari.");
    try { const v = await rpc("anam_ver", { p_token: D.t }); if (v !== "ok") return fim(v === "vencido" ? "Este link venceu" : "Este link já foi usado", "Peça um link novo para " + (D.c || "o consultório") + "."); } catch (e) { const b = el("button", "bt p", "Tentar de novo", { type: "button" }); b.onclick = () => location.reload(); return tela(el("h1", "tit", "Não abriu"), el("p", "sub", "Confira a internet e tente de novo."), b); }
    await abrirG(); ficha();
  })();
})();
