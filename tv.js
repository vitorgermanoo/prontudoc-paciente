// Prontudoc R9.62 · chamada na TV da recepção. JavaScript simples de propósito: navegador de TV costuma ser antigo.
// A TV não tem login: lê pelo código (função tv_ver do servidor). Recebe só o nome, a sala, o dentista e a marca da clínica. tv.html#demo mostra um exemplo; #vitrine é o mesmo exemplo sem som e sem botões, dentro da página inicial.
(function () {
  "use strict";
  var SB = "https://ysztktjvkdbskpsosfjp.supabase.co/rest/v1/rpc/tv_ver", CHAVE = "sb_publishable_ugt0DI2qNcGS5-FXU29JZA_gRAC1Qrx"; // chave pública, a mesma da extensão
  function $(i) { return document.getElementById(i); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ""; if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sem storage */ } return ""; }
  function limpa(s) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); }
  var vitrine = location.hash === "#vitrine", demo = vitrine || location.hash === "#demo", cod = demo ? "DEMO" : limpa(location.hash.slice(1)) || ls("pd.tv.cod"), primeira = true, t = 0, falhas = 0, ac = null, vez = 0;

  function som() {
    if (vitrine) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume();
      [[659, 0], [784, 0.2], [988, 0.4]].forEach(function (p) { var o = ac.createOscillator(), g = ac.createGain(), q = ac.currentTime + p[1]; o.type = "sine"; o.frequency.value = p[0]; g.gain.setValueAtTime(0.0001, q); g.gain.exponentialRampToValueAtTime(0.22, q + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, q + 1.3); o.connect(g); g.connect(ac.destination); o.start(q); o.stop(q + 1.4); });
    } catch (e) { /* sem som: o nome continua na tela */ }
  }
  function relogio() { var d = vitrine ? new Date(base * 1000) : new Date(); $("r").textContent = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }

  // a lista (8 últimos) fica sempre atrás; cada chamado novo cobre a tela por 5 segundos, um de cada vez
  var marca = {}, mv = "", fila = [], vistos = {}, mostrando = false, tf = 0, desenho = "";
  function hora(s) { var d = new Date(s * 1000); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function logo(clinica) { var i; if (/^data:image\//.test(marca.logo || "")) { i = el("img"); i.src = marca.logo; i.alt = clinica; } else i = el("b", "", clinica); return i; }
  function cor() { return /^#[0-9a-f]{6}$/i.test(marca.cor || "") ? marca.cor : "#1d1d1f"; }
  function pintar(d) {
    var l = (d.chamadas || []).slice(0, 8), clinica = d.clinica || "Recepção", novos = [], i;
    if (d.marca) marca = d.marca; if (d.mv) mv = d.mv;
    document.body.style.background = /^#[0-9a-f]{6}$/i.test(marca.fundo || "") ? marca.fundo : "#fff"; document.title = clinica; document.documentElement.style.setProperty("--c", cor());
    $("f").hidden = true; $("h").hidden = $("m").hidden = false; $("ac").hidden = vitrine; relogio();
    for (i = 0; i < l.length; i++) if (!vistos[l[i].id]) { vistos[l[i].id] = 1; novos.unshift(l[i]); }
    if (!primeira && novos.length) { fila = fila.concat(novos); proximo(clinica); }
    var id = clinica + mv + l.map(function (x) { return x.id; }).join(); if (id !== desenho) { desenho = id; $("cl").textContent = ""; $("cl").appendChild(logo(clinica)); lista(l); }
    primeira = false;
  }
  function lista(l) {
    var m = $("m"); m.textContent = ""; m.className = "entra";
    if (!l.length) { var v = el("div", "vazio"); v.appendChild(el("b", "", "Boas-vindas")); v.appendChild(el("p", "", "Quando for a sua vez, o seu nome aparece aqui.")); return m.appendChild(v); }
    var c = el("div", "cab"); c.appendChild(el("b", "", "Paciente")); c.appendChild(el("span", "", "Sala")); c.appendChild(el("i", "", "Horário")); m.appendChild(c);
    l.forEach(function (x, i) { var r = el("div", i ? "l" : "l um"), s = el("span", "", x.sala || "—"); if (i) s.style.color = cor(); else r.style.background = cor(); r.appendChild(el("b", "", x.nome)); r.appendChild(s); r.appendChild(el("i", "", x.em ? hora(x.em) : "")); m.appendChild(r); });
  }
  function proximo(clinica) {
    if (mostrando || !fila.length) return; mostrando = true; var x = fila.shift(), g = $("g"), s; g.textContent = ""; g.className = "";
    if (marca.logo) g.appendChild(logo(clinica)); g.appendChild(el("div", "k", "Paciente")); g.appendChild(el("div", "n" + (x.nome.length > 34 ? " p" : x.nome.length > 20 ? " m" : ""), x.nome));
    if (x.sala) { s = el("div", "s", x.sala); s.style.background = cor(); g.appendChild(s); } if (x.dent) g.appendChild(el("div", "d", x.dent));
    g.hidden = false; som(); tf = setTimeout(function () { g.className = "sai"; tf = setTimeout(function () { g.hidden = true; mostrando = false; proximo(clinica); }, 400); }, 5000);
  }
  function pedir(codigo, ok, no) {
    var x = new XMLHttpRequest(); x.open("POST", SB); x.timeout = 12000; x.setRequestHeader("apikey", CHAVE); x.setRequestHeader("Content-Type", "application/json");
    x.onload = function () { var v; try { v = JSON.parse(x.responseText); } catch (e) { v = undefined; } if (x.status === 200) ok(v); else no(x.status); };
    x.onerror = x.ontimeout = function () { no(0); }; x.send(JSON.stringify({ p_codigo: codigo, p_marca: codigo === cod ? mv : "" }));
  }
  function volta() {
    clearTimeout(t); if (!cod) return codigo(""); var meu = ++vez;
    if (demo) return pintar(exemplo());
    pedir(cod, function (d) {
      if (meu !== vez) return; falhas = 0; $("off").hidden = true;
      if (!d) { cod = ""; ls("pd.tv.cod", null); return codigo("Este código não vale mais. Peça o novo na Gestão."); }
      ls("pd.tv.cod", cod); pintar(d); t = setTimeout(volta, 4000);
    }, function () { if (meu !== vez) return; falhas++; if (falhas > 1) $("off").hidden = false; t = setTimeout(volta, Math.min(30000, 4000 * falhas)); });
  }
  function codigo(erro) { clearTimeout(t); clearTimeout(tf); vez++; primeira = true; mostrando = false; fila = []; vistos = {}; mv = desenho = ""; marca = {}; document.body.style.background = ""; $("g").hidden = $("h").hidden = $("m").hidden = $("ac").hidden = $("off").hidden = true; $("f").hidden = false; $("e").textContent = erro || ""; $("c").value = ""; $("c").focus(); }
  $("f").onsubmit = function (e) {
    e.preventDefault(); var c = limpa($("c").value); if (c.length !== 8) { $("e").textContent = "O código tem 8 letras e números."; return $("c").focus(); }
    $("e").textContent = "Ligando…"; som();
    pedir(c, function (d) { if (!d) { $("e").textContent = "Não achei esse código. Confira na Gestão."; return; } cod = c; $("e").textContent = ""; volta(); }, function () { $("e").textContent = "Sem internet agora. Tente de novo."; });
  };
  $("tr").onclick = function () { cod = ""; demo = false; ls("pd.tv.cod", null); try { history.replaceState(null, "", location.pathname); } catch (e) { /* ok */ } codigo(""); };
  var D = document.documentElement, abre = D.requestFullscreen || D.webkitRequestFullscreen || D.msRequestFullscreen;
  if (!abre) $("fs").hidden = true;
  $("fs").onclick = function () { som(); if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { var p = abre.call(D); if (p && p.catch) p.catch(function () {}); } };
  function trocouTela() { $("fs").textContent = document.fullscreenElement || document.webkitFullscreenElement ? "Sair da tela cheia" : "Tela cheia"; }
  document.addEventListener("fullscreenchange", trocouTela); document.addEventListener("webkitfullscreenchange", trocouTela);
  // os botões somem quando ninguém mexe; a tela não apaga (onde o navegador deixa)
  var q = 0; function mexeu() { document.body.className = ""; clearTimeout(q); q = setTimeout(function () { if ($("f").hidden) document.body.className = "quieto"; }, 6000); }
  ["mousemove", "keydown", "touchstart", "click"].forEach(function (n) { document.addEventListener(n, mexeu); }); mexeu();
  function acesa() { try { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request("screen").catch(function () {}); } catch (e) { /* ok */ } }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { acesa(); volta(); } else clearTimeout(t); }); acesa();
  setInterval(relogio, 5000);

  var N = [["Caio Barros", "Sala 1", "Dra. Marina Alves"], ["Clara Moreira", "Sala 2", "Dr. Paulo Lima"], ["Isabela Freitas", "Sala 3", "Dra. Renata Dias"], ["Davi Sampaio", "Sala 2", "Dr. Paulo Lima"], ["Helena Duarte", "Sala 1", "Dra. Marina Alves"]], k = 8, base = (vitrine ? new Date().setHours(8, 55, 0, 0) : Date.now()) / 1000;
  function exemplo() { var l = []; for (var i = 0; i < 8; i++) { var y = N[(((i - k) % 5) + 5) % 5]; l.push({ id: "d" + (k - i), nome: y[0], sala: y[1], dent: y[2], em: base - i * 540 }); } k++; t = setTimeout(volta, vitrine ? 8000 : k < 10 ? 3000 : 14000); return { clinica: "Clínica Sorriso", marca: { cor: "#2f6fb5" }, chamadas: l }; }
  volta();
})();
