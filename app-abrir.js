// Prontudoc R9.50 · primeira tela do link: prepara o Prontudoc neste navegador e entra. Também é o "404" do site: quem chega direto numa tela (link do e-mail) passa por aqui e continua.
(async () => {
  "use strict";
  const raiz = new URL("./", document.currentScript.src).href, tx = document.getElementById("tx"), dentro = location.href.startsWith(raiz + "app/"), entrada = /\/app(\.html)?\/?$/.test(location.pathname);
  const fim = (t) => { tx.textContent = t; document.body.classList.add("parou"); };
  if (!dentro && !entrada) { // R9.73: /nome-da-clinica é o site dela
    if (!location.href.startsWith(raiz) || !/^[a-z0-9-]{3,40}\/?$/.test(location.pathname.slice(new URL(raiz).pathname.length))) { document.documentElement.classList.remove("q"); return fim("Esta página não existe."); }
    document.head.querySelectorAll("style,link").forEach((x) => x.remove()); document.body.replaceChildren(); document.title = ""; const c = document.createElement("link"); c.rel = "stylesheet"; c.href = raiz + "site-clinica.css"; document.head.appendChild(c);
    const poe = (f) => new Promise((ok, no) => { const x = document.createElement("script"); x.src = raiz + f; x.onload = ok; x.onerror = no; document.body.appendChild(x); });
    try { await poe("site-clinica.js"); await poe("clinica.js"); } catch (e) { document.body.textContent = "Não deu para abrir agora. Recarregue a página."; } document.documentElement.classList.remove("q"); return;
  }
  document.documentElement.classList.remove("q");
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
