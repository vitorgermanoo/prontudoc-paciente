// Prontudoc R9.73 · resultado da ligação com o Google Agenda (google.html?r=ok|venceu|recusou|falhou)
(function () {
  const r = new URLSearchParams(location.search).get("r"), T = { venceu: ["O tempo acabou.", "Volte ao Prontudoc, abra Agenda, Google Agenda, e toque em Conectar de novo."], recusou: ["Não foi conectado.", "O Google não recebeu a permissão. Volte ao Prontudoc e toque em Conectar. Na tela do Google, deixe a permissão da agenda marcada."], falhou: ["Não deu certo agora.", "O Google não respondeu como devia. Volte ao Prontudoc e tente de novo em alguns minutos."] };
  if (r === "ok") return; const [t, x] = T[r] || T.falhou, $ = (i) => document.getElementById(i); $("t").textContent = t; $("x").textContent = x; $("s").setAttribute("d", "m9.5 12.5 5 5M14.5 12.5l-5 5"); $("m").className = "no";
})();
