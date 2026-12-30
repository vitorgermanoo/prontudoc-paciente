// Prontudoc R9.82 · volta da página do cartão (cartao.html?r=ok|nao|venceu). R9.99: v=app = veio na mesma aba (celular), então volta sozinho para o Prontudoc.
// Isto não diz que pagou: só avisa a tela de assinar para conferir com o servidor agora.
(function () {
  const q = new URLSearchParams(location.search), r = q.get("r"), T = { nao: ["O cartão não foi salvo.", "Nada foi cobrado. Volte ao Prontudoc e toque em Abrir de novo quando quiser."], venceu: ["O tempo acabou.", "Nada foi cobrado. Volte ao Prontudoc e comece de novo."] };
  if (T[r]) { document.getElementById("t").textContent = T[r][0]; document.getElementById("x").textContent = T[r][1]; document.getElementById("m").className = "no"; }
  try { localStorage.setItem("pd.cartao", T[r] ? r : "ok"); } catch (e) { /* sem espaço: a tela confere sozinha */ }
  if (q.get("v") === "app") setTimeout(() => location.replace("app/gtos.html"), 700); else setTimeout(() => window.close(), 1600); // aba aberta pela pessoa não fecha: fica o recado
})();
