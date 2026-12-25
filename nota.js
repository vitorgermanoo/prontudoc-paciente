// Prontudoc R9.62 · a nota do paciente depois da consulta (nota.html#código). nota.html#demo mostra um exemplo, sem enviar.
(function () {
  "use strict";
  var SB = "https://ysztktjvkdbskpsosfjp.supabase.co/rest/v1/rpc/", CH = "sb_publishable_ugt0DI2qNcGS5-FXU29JZA_gRAC1Qrx", $ = function (i) { return document.getElementById(i); }, cod = location.hash.slice(1), demo = cod === "demo", nota = 0;
  function rpc(f, c) { return fetch(SB + f, { method: "POST", headers: { apikey: CH, "Content-Type": "application/json" }, body: JSON.stringify(c) }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
  function fim(t, p) { $("q").hidden = true; $("f").hidden = false; $("ft").textContent = t; $("fp").textContent = p; }
  var R = ["", "Muito ruim", "Ruim", "Mais ou menos", "Bom", "Muito bom"];
  for (var i = 1; i <= 5; i++) (function (n) {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false"); b.setAttribute("aria-label", n + " de 5: " + R[n]); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.8 5.9 6.4.9-4.6 4.5 1.1 6.4L12 17.2l-5.7 3.1 1.1-6.4L2.8 9.4l6.4-.9z"/></svg>';
    b.onclick = function () { nota = n; [].forEach.call($("e").children, function (x, k) { x.className = k < n ? "on" : ""; x.setAttribute("aria-checked", String(k === n - 1)); }); $("r").textContent = R[n]; $("t").placeholder = n <= 3 ? "O que podemos melhorar? (opcional)" : "Quer contar mais? (opcional)"; $("x").hidden = false; };
    $("e").appendChild(b);
  })(i);
  $("g").onclick = function () {
    if (!nota) return; if (demo) return fim("Obrigado!", "Exemplo: nada foi enviado."); $("g").disabled = true; $("er").textContent = "";
    rpc("nota_dar", { p_codigo: cod, p_nota: nota, p_texto: $("t").value }).then(function (ok) { fim(ok ? "Obrigado!" : "Este link já foi usado", ok ? "A sua resposta chegou à clínica." : "Cada link vale para uma resposta."); }).catch(function () { $("g").disabled = false; $("er").textContent = "Não deu para enviar. Confira a internet e tente de novo."; });
  };
  function abre(c) { $("cl").textContent = c || ""; $("q").hidden = false; }
  if (demo) return abre("Clínica Sorriso");
  if (!/^[0-9a-f]{24}$/.test(cod)) return fim("Link incompleto", "Abra o link inteiro que a clínica mandou.");
  rpc("nota_ver", { p_codigo: cod }).then(function (d) { if (!d) fim("Este link não vale mais", "Ele vale por 30 dias."); else if (d.dada) fim("Você já respondeu", "Obrigado! A sua resposta chegou à clínica."); else abre(d.clinica); }).catch(function () { fim("Sem internet agora", "Tente abrir o link de novo daqui a pouco."); });
})();
