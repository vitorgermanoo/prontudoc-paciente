// Prontudoc R9.62 · chamada na TV da recepção. JavaScript simples de propósito: navegador de TV costuma ser antigo.
// A TV não tem login: lê pelo código (função tv_ver do servidor). Recebe só o nome, a sala, o dentista e a marca da clínica. tv.html#demo mostra um exemplo; #vitrine é o mesmo exemplo sem som e sem botões, dentro da página inicial.
(function () {
  "use strict";
  var SB = "https://ysztktjvkdbskpsosfjp.supabase.co/rest/v1/rpc/tv_ver", CHAVE = "sb_publishable_ugt0DI2qNcGS5-FXU29JZA_gRAC1Qrx"; // chave pública, a mesma da extensão
  function $(i) { return document.getElementById(i); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ""; if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sem storage */ } return ""; }
  function limpa(s) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); }
  var NS = "http://www.w3.org/2000/svg", vitrine = location.hash === "#vitrine", demo = vitrine || location.hash === "#demo", cod = demo ? "DEMO" : limpa(location.hash.slice(1)) || ls("pd.tv.cod"), primeira = true, t = 0, falhas = 0, ac = null, vez = 0;

  function libera() { if (vitrine) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) { /* TV sem som */ } }
  // R10.2: um toque de sino macio, de duas notas, e só quando alguém é chamado. O filtro tira o brilho que incomoda
  function som() {
    if (vitrine) return; libera();
    try {
      var f = ac.createBiquadFilter(), v = ac.createGain(); f.type = "lowpass"; f.frequency.value = 2400; v.gain.value = 0.5; f.connect(v); v.connect(ac.destination);
      [[523.25, 0], [783.99, 0.34]].forEach(function (p) { [[1, 0.34, 2.2], [2, 0.07, 1.1], [3, 0.025, 0.6]].forEach(function (h) { var o = ac.createOscillator(), g = ac.createGain(), q = ac.currentTime + 0.05 + p[1]; o.type = "sine"; o.frequency.value = p[0] * h[0]; g.gain.setValueAtTime(0.0001, q); g.gain.exponentialRampToValueAtTime(h[1], q + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, q + h[2]); o.connect(g); g.connect(f); o.start(q); o.stop(q + h[2] + 0.1); }); });
    } catch (e) { /* sem som: o nome continua na tela */ }
  }
  var DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"], MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function relogio() { var d = vitrine ? new Date(base * 1000) : new Date(); $("r").textContent = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); $("dt").textContent = DIAS[d.getDay()] + ", " + d.getDate() + " de " + MESES[d.getMonth()]; }

  // quem foi chamado agora e os 6 anteriores ficam sempre atrás; cada chamado novo cobre a tela por 5 segundos, um de cada vez
  var marca = {}, mv = "", fila = [], vistos = {}, mostrando = false, tf = 0, desenho = "", noite = false, quieto = false;
  function veste() { document.body.className = (noite ? "noite " : "") + (quieto ? "quieto" : ""); }
  function hora(s) { var d = new Date(s * 1000); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function logo(clinica) { var i; if (/^data:image\//.test(marca.logo || "")) { i = el("img"); i.src = marca.logo; i.alt = clinica; } else i = el("b", "", clinica); return i; }
  function hex(v, x) { return /^#[0-9a-f]{6}$/i.test(v || "") ? v : x; }
  function cor() { return hex(marca.cor, "#1d1d1f"); }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function clara(h) { var c = rgb(h); return (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 > 165; } // cor clara pede letra escura
  function sobre(h) { return clara(h) ? "#10242b" : "#fff"; }
  function com(h, a) { return "rgba(" + rgb(h).join() + "," + a + ")"; }
  function mancha(x, y, a) { return "radial-gradient(ellipse 62% 80% at " + x + "% " + y + "%," + com(cor(), a) + "," + com(cor(), 0) + " 72%)"; }
  function pintar(d) {
    var l = (d.chamadas || []).slice(0, 8), clinica = d.clinica || "Recepção", novos = [], i;
    if (d.marca) marca = d.marca; if (d.mv) mv = d.mv;
    var fundo = hex(marca.fundo, "#ffffff"); noite = !clara(fundo); document.body.style.background = [mancha(0, 0, 0.2), mancha(100, 12, 0.1), mancha(70, 112, 0.18), fundo].join(); veste(); document.title = clinica;
    $("f").hidden = true; $("h").hidden = $("m").hidden = false; $("ac").hidden = vitrine; relogio(); qrCode(marca.qr);
    for (i = 0; i < l.length; i++) if (!vistos[l[i].id]) { vistos[l[i].id] = 1; novos.unshift(l[i]); }
    if (!primeira && novos.length) { fila = fila.concat(novos); proximo(clinica); }
    var id = clinica + mv + l.map(function (x) { return x.id; }).join(); if (id !== desenho) { desenho = id; $("cl").textContent = ""; $("cl").appendChild(logo(clinica)); lista(l); }
    primeira = false;
  }
  function foto(x) { var u = (marca.fotos || {})[x.dent], i; if (!/^data:image\/jpeg;base64,/.test(u || "")) return null; i = el("img", "ft"); i.src = u; i.alt = ""; return i; }
  function svg(vb) { var s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", vb); return s; }
  function forma(s, t, o) { var e = document.createElementNS(NS, t), k; for (k in o) e.setAttribute(k, o[k]); s.appendChild(e); return e; }
  /** O símbolo do Instagram (o traço branco no degradê deles), no meio do código. */
  function insta() {
    var s = svg("0 0 48 48"), d = forma(s, "defs", {}), g = forma(d, "radialGradient", { id: "ig", cx: "0.27", cy: "1.05", r: "1.15" }); [["0", "#FFD600"], [".25", "#FF7A00"], [".5", "#FF0169"], [".78", "#D300C5"], ["1", "#7638FA"]].forEach(function (c) { forma(g, "stop", { offset: c[0], "stop-color": c[1] }); });
    forma(s, "rect", { width: 48, height: 48, rx: 12, fill: "url(#ig)" }); forma(s, "rect", { x: 10, y: 10, width: 28, height: 28, rx: 8.5, fill: "none", stroke: "#fff", "stroke-width": 3.4 }); forma(s, "circle", { cx: 24, cy: 24, r: 6.9, fill: "none", stroke: "#fff", "stroke-width": 3.4 }); forma(s, "circle", { cx: 32, cy: 16, r: 2.1, fill: "#fff" }); return s;
  }
  var qrAtual = "", QR = $("qr");
  function qrCode(q) {
    var c = QR, k = q && q.d && /^[Mhvz0-9 -]+$/.test(q.d) ? q.d + q.t : ""; c.hidden = !k; if (k === qrAtual) return; qrAtual = k; c.textContent = ""; if (!k) return;
    var tx = el("div", "tx"), qd = el("div", "qd"), s = svg("-1 -1 " + (q.n + 2) + " " + (q.n + 2)), i; tx.appendChild(el("b", "", q.t)); tx.appendChild(el("small", "", q.ig ? "Aponte a câmera e siga no Instagram" : "Aponte a câmera do celular")); forma(s, "path", { d: q.d, fill: "#000", "shape-rendering": "crispEdges" }); qd.appendChild(s); if (q.ig) { i = el("span", "ig"); i.appendChild(insta()); qd.appendChild(i); } c.appendChild(tx); c.appendChild(qd);
  }
  function tam(n) { return n.length > 34 ? "p" : n.length > 20 ? "m" : ""; }
  function lista(l) {
    var m = $("m"), c = cor(); if (m.contains(QR)) m.parentNode.insertBefore(QR, m.nextSibling); m.textContent = ""; m.className = "entra";
    if (!l.length) { var v = el("div", "vazio"); v.appendChild(el("b", "", "Boas-vindas")); v.appendChild(el("p", "", "Quando for a sua vez, o seu nome aparece aqui.")); return m.appendChild(v); }
    var u = l[0], um = el("div", "um"), pe = el("p"), s, ft = foto(u); um.style.background = c; um.style.color = sobre(c);
    um.appendChild(el("small", "", u.em ? "Chamada das " + hora(u.em) : "Chamada de agora")); um.appendChild(el("b", tam(u.nome), u.nome)); if (u.sala) { s = el("span", "", u.sala); s.style.background = sobre(c); s.style.color = clara(c) ? "#fff" : c; pe.appendChild(s); } if (ft) { um.className += " cf"; pe.insertBefore(ft, pe.firstChild); } pe.appendChild(document.createTextNode(u.dent || "")); um.appendChild(pe); m.appendChild(um);
    if (l.length < 2) return; var ou = el("div", "ou"); ou.appendChild(el("h2", "", "Chamados antes"));
    l.slice(1, QR.hidden ? 7 : 5).forEach(function (x) { var r = el("div", "l"), s; r.appendChild(el("b", "", x.nome)); if (x.sala) { s = el("span", "", x.sala); s.style.background = noite ? "rgba(255,255,255,.18)" : com(c, 0.13); s.style.color = noite ? "#fff" : clara(c) ? "#10242b" : c; r.appendChild(s); } r.appendChild(el("i", "", x.em ? hora(x.em) : "")); ou.appendChild(r); }); m.appendChild(ou); if (!QR.hidden) ou.appendChild(QR);
  }
  function proximo(clinica) {
    if (mostrando || !fila.length) return; mostrando = true; var x = fila.shift(), g = $("g"), c = cor(), s; g.textContent = ""; g.className = ""; g.style.background = c; g.style.color = sobre(c); g.appendChild(el("i", "o")); g.appendChild(el("i", "o b"));
    var ft = foto(x), cx = el("div", "c"), tx = el("div", "tx"); if (marca.logo && !ft) g.appendChild(logo(clinica)); if (ft) { g.className = "com"; cx.appendChild(ft); }
    tx.appendChild(el("div", "k", "Paciente")); tx.appendChild(el("div", "n " + tam(x.nome), x.nome));
    if (x.sala) { s = el("div", "s", x.sala); s.style.background = sobre(c); s.style.color = clara(c) ? "#fff" : c; tx.appendChild(s); } if (x.dent) tx.appendChild(el("div", "d", x.dent)); cx.appendChild(tx); g.appendChild(cx);
    g.hidden = false; som(); tf = setTimeout(function () { g.className += " sai"; tf = setTimeout(function () { g.hidden = true; mostrando = false; proximo(clinica); }, 400); }, 5000);
  }
  function pedir(codigo, ok, no) {
    var x = new XMLHttpRequest(); x.open("POST", SB); x.timeout = 12000; x.setRequestHeader("apikey", CHAVE); x.setRequestHeader("Content-Type", "application/json");
    x.onload = function () { var v; try { v = JSON.parse(x.responseText); } catch (e) { v = undefined; } if (x.status === 200) ok(v); else no(x.status); };
    x.onerror = x.ontimeout = function () { no(0); }; x.send(JSON.stringify({ p_codigo: codigo, p_marca: codigo === cod ? mv : "", p_ult: codigo === cod && ++volts % 15 ? ult : "" }));
  }
  function volta() {
    clearTimeout(t); if (!cod) return codigo(""); var meu = ++vez;
    if (demo) return pintar(exemplo());
    pedir(cod, function (d) {
      if (meu !== vez) return; falhas = 0; $("off").hidden = true; ls("pd.tv.cod", cod);
      // R10.2: ligou uma vez, fica ligada. "Código não existe" só vale depois de 10 respostas seguidas (quem desligou foi a clínica)
      if (!d) { if (++nada < 10) { t = setTimeout(volta, 4000); return; } nada = 0; cod = ""; ls("pd.tv.cod", null); ls("pd.tv.tela", null); return codigo("A clínica desligou esta TV. Para ligar de novo, peça o código na Gestão."); }
      nada = 0; if (!d.igual) { ult = ((d.chamadas || [])[0] || {}).id || ""; pintar(d); ls("pd.tv.tela", JSON.stringify({ c: cod, clinica: d.clinica, marca: marca, mv: mv, chamadas: d.chamadas })); } t = setTimeout(volta, 4000);
    }, function (st) { if (meu !== vez) return; falhas++; if (falhas > 2) $("off").hidden = false; if (st === 404 || st === 400) ult = ""; t = setTimeout(volta, Math.min(20000, 4000 * falhas)); });
  }
  var ult = "", volts = 0, nada = 0;
  // a última tela fica guardada: faltou luz ou internet, a TV volta já com o logo e a lista, sem pedir nada
  function guardada() { var g; try { g = JSON.parse(ls("pd.tv.tela")); } catch (e) { g = null; } if (g && g.c === cod) { pintar(g); primeira = true; } }
  function codigo(erro) { clearTimeout(t); clearTimeout(tf); vez++; primeira = true; mostrando = false; fila = []; vistos = {}; mv = desenho = ""; marca = {}; noite = false; veste(); document.body.style.background = ""; $("g").hidden = $("h").hidden = $("m").hidden = $("ac").hidden = $("off").hidden = true; $("f").hidden = false; $("e").textContent = erro || ""; $("c").value = ""; $("c").focus(); }
  $("f").onsubmit = function (e) {
    e.preventDefault(); var c = limpa($("c").value); if (c.length !== 8) { $("e").textContent = "O código tem 8 letras e números."; return $("c").focus(); }
    $("e").textContent = "Ligando…"; libera();
    pedir(c, function (d) { if (!d) { $("e").textContent = "Não achei esse código. Confira na Gestão."; return; } cod = c; $("e").textContent = ""; volta(); }, function () { $("e").textContent = "Sem internet agora. Tente de novo."; });
  };
  var D = document.documentElement, abre = D.requestFullscreen || D.webkitRequestFullscreen || D.msRequestFullscreen;
  if (!abre) $("fs").hidden = true;
  function cheia() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  $("fs").onclick = function () { libera(); if (cheia()) return; var p = abre.call(D); if (p && p.catch) p.catch(function () {}); };
  // R10.2: em tela cheia o botão some e um aviso conta, por 10 segundos, como sair
  var tD = 0, toque = "ontouchstart" in window;
  function trocouTela() {
    var c = cheia(), d = $("dica"); clearTimeout(tD); $("fs").hidden = c; d.className = ""; d.hidden = !c; if (!c) return;
    d.textContent = toque ? "Para sair da tela cheia, toque duas vezes na tela" : "Para sair da tela cheia, aperte Esc"; tD = setTimeout(function () { d.className = "sai"; tD = setTimeout(function () { d.hidden = true; }, 500); }, 10000);
  }
  document.addEventListener("dblclick", function () { if (cheia()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); });
  document.addEventListener("fullscreenchange", trocouTela); document.addEventListener("webkitfullscreenchange", trocouTela);
  // os botões somem quando ninguém mexe; a tela não apaga (onde o navegador deixa)
  var q = 0; function mexeu() { quieto = false; veste(); clearTimeout(q); q = setTimeout(function () { if ($("f").hidden) { quieto = true; veste(); } }, 6000); }
  ["mousemove", "keydown", "touchstart", "click"].forEach(function (n) { document.addEventListener(n, mexeu); }); mexeu();
  function acesa() { try { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request("screen").catch(function () {}); } catch (e) { /* ok */ } }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { acesa(); volta(); } else clearTimeout(t); }); acesa();
  setInterval(relogio, 5000); if (!demo) document.addEventListener("click", libera);
  // a página fica guardada na TV (portal/tv-sw.js): sem internet ela abre do mesmo jeito. E, de madrugada, recarrega sozinha para não ficar velha nem pesada
  if (!demo && "serviceWorker" in navigator) try { navigator.serviceWorker.register("tv-sw.js", { scope: "tv.html" }).catch(function () {}); } catch (e) { /* TV antiga */ }
  var nasceu = Date.now(); if (!demo) setInterval(function () { if (new Date().getHours() === 4 && Date.now() - nasceu > 36e5 * 6 && !falhas && !mostrando && !cheia()) location.reload(); }, 6e5);

  var N = [["Caio Barros", "Sala 1", "Dra. Marina Alves"], ["Clara Moreira", "Sala 2", "Dr. Paulo Lima"], ["Isabela Freitas", "Sala 3", "Dra. Renata Dias"], ["Davi Sampaio", "Sala 2", "Dr. Paulo Lima"], ["Helena Duarte", "Sala 1", "Dra. Marina Alves"]], k = 8, base = (vitrine ? new Date().setHours(8, 55, 0, 0) : Date.now()) / 1000;
  function exemplo() { var l = []; for (var i = 0; i < 8; i++) { var y = N[(((i - k) % 5) + 5) % 5]; l.push({ id: "d" + (k - i), nome: y[0], sala: y[1], dent: y[2], em: base - i * 540 }); } k++; t = setTimeout(volta, vitrine ? 8000 : k < 10 ? 3000 : 14000); return { clinica: "Clínica Sorriso", marca: { cor: "#2f6fb5" }, chamadas: l }; }
  if (!demo && cod) guardada(); volta();
})();
