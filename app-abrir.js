// Prontudoc R9.50 · primeira tela do link: prepara o Prontudoc neste navegador e entra. Também é o "404" do site: quem chega direto numa tela (link do e-mail) passa por aqui e continua.
(async () => {
  "use strict";
  const raiz = new URL("./", document.currentScript.src).href, tx = document.getElementById("tx"), dentro = location.href.startsWith(raiz + "app/"), entrada = /\/app(\.html)?\/?$/.test(location.pathname);
  const fim = (t) => { tx.textContent = t; document.body.classList.add("parou"); };
  if (!dentro && !entrada) return fim("Esta página não existe.");
  const cod = new URLSearchParams(location.search).get("codigo"); if (cod && /^[\w-]{3,24}$/.test(cod)) try { localStorage.setItem("pd.codigo", cod.toUpperCase()); } catch (e) { /* sem espaço: a pessoa digita */ }
  if (!("serviceWorker" in navigator) || typeof DecompressionStream === "undefined") return fim("Este navegador não abre o Prontudoc. Atualize-o ou use Chrome, Edge, Opera ou Safari, fora da janela anônima.");
  try {
    const r = await navigator.serviceWorker.register(raiz + "app-sw.js", { scope: raiz + "app/", updateViaCache: "none" });
    const ate = (p, ms) => Promise.race([p.catch(() => {}), new Promise((ok) => setTimeout(ok, ms))]);
    if (r.active && !r.waiting) await ate(r.update(), 4000); // já entra na versão nova; sem internet, segue com a guardada
    const novo = r.installing || r.waiting, pronto = novo && new Promise((ok, no) => { const v = () => { if (novo.state === "installed") novo.postMessage("entrar"); if (novo.state === "activated") ok(); if (novo.state === "redundant") no(new Error("instalação")); }; novo.addEventListener("statechange", v); v(); });
    if (novo) await (r.active ? ate(pronto, 12000) : pronto);
    if (dentro && sessionStorage.getItem("pd.abriu") === location.href) return fim("Esta página não existe."); // já preparou e mesmo assim não achou
    if (dentro) { sessionStorage.setItem("pd.abriu", location.href); location.reload(); } else location.replace(raiz + "app/gtos.html" + location.hash);
  } catch (e) { fim("Não deu para abrir agora. Confira a internet e recarregue a página."); }
})();
