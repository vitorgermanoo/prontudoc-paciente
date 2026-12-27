// Prontudoc R9.82 · volta da página do cartão (cartao.html?r=ok|nao|venceu)
(function () {
  const r = new URLSearchParams(location.search).get("r"), T = { nao: ["O cartão não foi salvo.", "Nada foi cobrado. Volte ao Prontudoc e toque em Abrir de novo quando quiser."], venceu: ["O tempo acabou.", "Nada foi cobrado. Volte ao Prontudoc e comece de novo."] };
  if (!T[r]) return; document.getElementById("t").textContent = T[r][0]; document.getElementById("x").textContent = T[r][1]; document.getElementById("m").className = "no";
})();
