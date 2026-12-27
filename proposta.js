// Prontudoc R9.79 · a proposta no celular do paciente. Abre com proposta.html#código.chave; proposta.html#demo é um exemplo, sem enviar nada.
(function () {
  "use strict";
  var SB = "https://ysztktjvkdbskpsosfjp.supabase.co/rest/v1/rpc/", CH = "sb_publishable_ugt0DI2qNcGS5-FXU29JZA_gRAC1Qrx", $ = function (i) { return document.getElementById(i); }, h = location.hash.slice(1), demo = h === "demo", m = /^([0-9a-f]{24})\.([\w-]{22})$/.exec(h), D = null, op = 0, forma = "vista";
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function rpc(f, c) { return fetch(SB + f, { method: "POST", headers: { apikey: CH, "Content-Type": "application/json" }, body: JSON.stringify(c) }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
  function brl(v) { return (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }
  function bytes(s) { return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), function (c) { return c.charCodeAt(0); }); }
  function abreCifra(d, k) { var u = bytes(d); return crypto.subtle.importKey("raw", bytes(k + "=="), "AES-GCM", false, ["decrypt"]).then(function (c) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(0, 12) }, c, u.subarray(12)); }).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }); }
  function whats(t) { var n = (D && D.c.t) || ""; return n.length >= 10 ? "https://wa.me/" + (n.length <= 11 ? "55" + n : n) + "?text=" + encodeURIComponent(t) : ""; }
  function fim(t, p, msg, volta) { $("m").hidden = true; $("f").hidden = false; $("fT").textContent = t; $("fP").textContent = p; var w = msg && whats(msg); $("wa").hidden = !w; if (w) $("wa").href = w; $("vo").hidden = !volta; scrollTo(0, 0); }
  function cor(c) { if (!/^#[0-9a-f]{6}$/i.test(c || "")) return; var l = [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }), r = document.documentElement.style; r.setProperty("--c", c); if (l[0] * 0.3 + l[1] * 0.59 + l[2] * 0.11 > 165) { r.setProperty("--ct", "#1d1d1f"); } }
  var imagem = function (s) { return /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s || ""); };
  function total() { var v = D.ops[op].v; $("v1").textContent = forma === "vista" ? brl(v.vista) : v.n + "x de " + brl(v.parcela); $("v2").textContent = forma === "vista" ? (v.desc ? "à vista, com " + v.desc + "% de desconto" : "à vista") : "sem juros · total " + brl(v.total); }
  function formas() {
    var g = $("fm"), l = D.ops[op].v.n > 1 ? [["vista", "À vista"], ["parcelado", "Parcelado"]] : [["vista", "À vista"]]; if (l.length < 2) forma = "vista"; g.textContent = ""; g.hidden = l.length < 2;
    l.forEach(function (x) { var b = el("button", "", x[1]); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(x[0] === forma)); b.onclick = function () { forma = x[0]; [].forEach.call(g.children, function (y) { y.setAttribute("aria-checked", String(y === b)); }); total(); }; g.appendChild(b); }); total();
  }
  function opcoes() {
    var bx = $("ops"), varias = D.ops.length > 1; $("opT").textContent = varias ? "Escolha a sua opção" : "O que vamos fazer"; bx.textContent = ""; if (varias) { bx.setAttribute("role", "radiogroup"); bx.setAttribute("aria-label", "Opções de tratamento"); }
    D.ops.forEach(function (o, k) {
      var c = el(varias ? "button" : "div", "op"); if (varias) { c.type = "button"; c.setAttribute("role", "radio"); c.setAttribute("aria-checked", String(k === op)); c.onclick = function () { op = k; [].forEach.call(bx.children, function (y, i) { y.setAttribute("aria-checked", String(i === k)); }); formas(); }; var t = el("span", "tl", o.t || "Opção " + o.k); if (o.rec) t.appendChild(el("em", "", "Recomendada")); c.appendChild(t); }
      o.f.forEach(function (f) { var z = el("div", "fz"); if (f[0]) z.appendChild(el("b", "", f[0])); if (f[1]) z.appendChild(el("small", "", f[1])); var u = el("ul"); f[2].forEach(function (i) { var li = el("li"); if (i[0]) li.appendChild(el("i", "", i[0])); li.appendChild(el("span", "", i[1])); li.appendChild(el("span", "", i[2] ? brl(i[2]) : "")); u.appendChild(li); }); z.appendChild(u); c.appendChild(z); });
      if (o.vant) c.appendChild(el("p", "vt", o.vant)); if (o.lim) c.appendChild(el("p", "vt", "Vale saber: " + o.lim)); bx.appendChild(c);
    });
  }
  function mostra() {
    cor(D.cor); $("cl").textContent = D.c.n; $("dt").textContent = D.c.d && D.c.d !== D.c.n ? D.c.d : ""; $("oi").textContent = D.nome ? D.nome + ", este é o seu plano." : "Este é o seu plano."; $("rec").textContent = D.recado || "Feito para você, no seu tempo. Veja com calma.";
    if (D.foto && imagem(D.foto.a) && imagem(D.foto.b)) {
      $("sFoto").hidden = false; $("fA").src = D.foto.a; $("fB").src = D.foto.b; $("ftT").textContent = D.foto.sim ? "O seu sorriso pode ficar assim" : "O seu antes e depois"; $("tb").textContent = D.foto.sim ? "Simulação" : "Depois"; $("ftN").textContent = D.foto.sim ? "É uma simulação feita por computador para ajudar na conversa. Não é promessa: o resultado depende do seu caso." : "Fotos suas. Só abre quem tem este link."; $("rg").oninput = function () { $("cmp").style.setProperty("--p", this.value + "%"); };
    }
    op = Math.max(0, D.ops.findIndex(function (o) { return o.rec; })); opcoes(); formas();
    if (D.ex && D.ex.length) { $("sEx").hidden = false; D.ex.forEach(function (x) { var d = el("details"); d.append(el("summary", "", x[0]), el("p", "", x[1])); $("ex").appendChild(d); }); }
    if (/^\d{4}-\d{2}-\d{2}$/.test(D.valido || "")) $("val").textContent = "Valores válidos até " + D.valido.split("-").reverse().join("/") + ".";
    $("m").hidden = false;
  }
  var txt = function () { var o = D.ops[op]; return "Olá! Vi a proposta e quero fazer" + (o.k ? " a opção " + o.k + " (" + o.t + ")" : " o tratamento") + ", " + (forma === "vista" ? "à vista" : "parcelado") + "."; };
  function manda(r) {
    var o = D.ops[op], foi = function () { r === "quero" ? fim("Que bom!", "A clínica já recebeu o seu aviso e vai falar com você para marcar.", txt()) : fim("Vamos conversar", "A clínica já sabe que você tem uma dúvida.", "Olá! Vi a proposta e tenho uma dúvida.", true); };
    if (demo) return foi(); $("sim").disabled = $("duv").disabled = true; $("er").textContent = "";
    rpc("proposta_responder", { p_codigo: m[1], p_resposta: r, p_opcao: o.k || "", p_forma: forma }).then(foi).catch(function () { $("er").textContent = "Não deu para enviar. Confira a internet e tente de novo."; }).then(function () { $("sim").disabled = $("duv").disabled = false; });
  }
  $("sim").onclick = function () { manda("quero"); }; $("duv").onclick = function () { manda("duvida"); }; $("vo").onclick = function () { $("f").hidden = true; $("m").hidden = false; };
  if (demo) {
    var cx = function (d) { var c = document.createElement("canvas"); c.width = 720; c.height = 480; var g = c.getContext("2d"), a = g.createLinearGradient(0, 0, 720, 480); a.addColorStop(0, d ? "#dfeaff" : "#e9e2da"); a.addColorStop(1, d ? "#f3e4ff" : "#d8cec2"); g.fillStyle = a; g.fillRect(0, 0, 720, 480); g.fillStyle = d ? "#fff" : "#efe3c4"; for (var i = -3; i < 3; i++) { g.beginPath(); g.roundRect(360 + i * 78 + 3, 180 + Math.abs(i + 0.5) * 6, 72, 110 - Math.abs(i + 0.5) * 10, 22); g.fill(); } return c.toDataURL("image/jpeg", 0.8); };
    D = { nome: "Ana", c: { n: "Clínica Sorriso", d: "Dra. Lia Prado", t: "" }, cor: "#2E5C84", foto: { a: cx(0), b: cx(1), sim: 1 }, recado: "", valido: "", ex: [["Clareamento dental", "O clareamento deixa os dentes mais brancos com um gel que age por dentro do esmalte, sem desgastar o dente."]], ops: [{ k: "A", t: "Tratamento ideal", rec: 1, vant: "O mais completo e duradouro para o caso.", lim: "Maior custo.", f: [["", "", [["11", "Faceta de porcelana", 1800], ["21", "Faceta de porcelana", 1800]]]], v: { total: 3600, n: 10, parcela: 360, vista: 3420, desc: 5 } }, { k: "B", t: "Mais em conta", rec: 0, vant: "Feita na hora, sem laboratório.", lim: "Pode manchar com o tempo.", f: [["", "", [["11", "Faceta em resina", 600], ["21", "Faceta em resina", 600]]]], v: { total: 1200, n: 10, parcela: 120, vista: 1140, desc: 5 } }] };
    return mostra();
  }
  if (!m) return fim("Link incompleto", "Abra o link inteiro que a clínica mandou.");
  rpc("proposta_ver", { p_codigo: m[1] }).then(function (r) {
    if (!r) return fim("Esta proposta não vale mais", "Peça à clínica para mandar uma nova.");
    return abreCifra(r.dados, m[2]).then(function (x) { D = x; mostra(); if (r.resposta === "quero") { op = Math.max(0, D.ops.findIndex(function (o) { return o.k === (r.opcao || ""); })); forma = r.forma || "vista"; fim("Você já respondeu", "A clínica já sabe que você quer fazer.", txt()); } }, function () { fim("Link incompleto", "Abra o link inteiro que a clínica mandou."); });
  }).catch(function () { fim("Sem internet agora", "Tente abrir o link de novo daqui a pouco."); });
})();
