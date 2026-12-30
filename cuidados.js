// Prontudoc R9.79 · cuidados do tratamento no celular do paciente. Abre com cuidados.html#d=…
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); }, E = self.SMEbooks, D = E.abreLink(location.hash);
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var SV = { ok: "M5 12.5l4.500 4.500L19 7.500", al: "M12 8v5M12 16.500v.01M10.300 4.300 2.900 17.200A2 2 0 0 0 4.600 20.200h14.800a2 2 0 0 0 1.700-3L13.700 4.300a2 2 0 0 0-3.400 0z", cal: "M4 9h16M8 3v4M16 3v4M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" };
  function sv(k) { var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", SV[k]); s.appendChild(p); return s; }
  function com(k, u) { [].forEach.call(u.children, function (li) { li.prepend(sv(k)); }); return u; }
  function lista(l, tag) { var u = el(tag || "ul"); l.forEach(function (x) { u.appendChild(el("li", "", x)); }); return u; }
  if (!D) { $("f").hidden = false; return; }
  if (/^#[0-9a-f]{6}$/i.test(D.o || "")) { var l = [1, 3, 5].map(function (i) { return parseInt(D.o.slice(i, i + 2), 16); }), r = document.documentElement.style; r.setProperty("--c", D.o); if (l[0] * 0.3 + l[1] * 0.59 + l[2] * 0.11 > 165) r.setProperty("--ct", "#1d1d1f"); }
  $("cl").textContent = D.c || ""; $("oi").textContent = D.q ? "O que vai ser feito" : "Agora é cuidar bem"; $("sub").textContent = (D.n ? D.n + ", " : "") + (D.q ? "veja como é e já deixe os cuidados guardados." : "guarde este link. Está tudo aqui para os próximos dias."); if (!D.n) $("sub").textContent = $("sub").textContent.replace(/^./, function (x) { return x.toUpperCase(); });
  var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})$/.exec(D.r || ""); if (m) { $("rt").hidden = false; $("rt").prepend(sv("cal")); $("rtD").textContent = new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) + ", às " + m[4]; }
  D.g.forEach(function (g) {
    var s = el("section"), h = el("h2", "ti"), u = 'url("' + self.PD_IC[g.ic] + '")', ic = el("i"), q = el("span", "tq"); ic.style.webkitMaskImage = u; ic.style.maskImage = u; q.appendChild(ic); h.append(q, el("span", "", g.titulo)); s.appendChild(h);
    var faz = function () { var c = el("div", "cu"); c.appendChild(com("ok", lista(g.depois))); return c; }, como = function (aberto) { var d = el("details"); if (aberto) d.open = true; d.append(el("summary", "", "Como é feito"), el("p", "", g.oque), lista(g.passos)); return d; };
    if (D.q) s.append(como(true), el("h3", "", "Cuidados depois"), faz()); else s.append(faz());
    s.append(el("h3", "", "Fale com a gente se tiver")); var a = el("div", "cu al"); a.appendChild(com("al", lista(g.alerta))); s.appendChild(a);
    s.appendChild(el("h3", "", "Dúvidas comuns")); if (!D.q) s.appendChild(como(false)); g.duvidas.forEach(function (q) { var d = el("details"); d.append(el("summary", "", q[0]), el("p", "", q[1])); s.appendChild(d); });
    $("gs").appendChild(s);
  });
  var t = String(D.t || "").replace(/\D/g, ""); if (t.length >= 10) { $("pe").hidden = false; $("wa").href = "https://wa.me/" + (t.length <= 11 ? "55" + t : t) + "?text=" + encodeURIComponent("Olá! Estou com uma dúvida sobre os cuidados do meu tratamento."); }
  $("m").hidden = false;
})();
