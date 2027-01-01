// Prontudoc R9.50 · abre o Prontudoc por link. As telas vêm num pacote só (app-codigo.bin) e ficam guardadas: depois da primeira vez abre até sem internet.
// As imagens são buscadas uma a uma, só quando aparecem, de dentro dos pacotes app-imagens-N.png (só o nome é de imagem: o GitHub compacta os .bin e aí o pedaço pedido vinha errado em alguns navegadores, como o Opera do tablet).
const VERSAO = "1.5.262-38d6d4b2", RAIZ = new URL("./", self.location).href, APP = RAIZ + "app/", COD = "pd-codigo-" + VERSAO, IMG = "pd-imagens-5b5eb8457e";
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src * data: blob:; media-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self' data: blob: https://ysztktjvkdbskpsosfjp.supabase.co wss://ysztktjvkdbskpsosfjp.supabase.co https://generativelanguage.googleapis.com https://api.openai.com https://openrouter.ai https://commons.wikimedia.org https://upload.wikimedia.org; frame-src 'self' data: blob: https:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'";
const cabeca = (tipo, html) => Object.assign({ "Content-Type": tipo, "X-Content-Type-Options": "nosniff" }, html ? { "Content-Security-Policy": CSP, "Referrer-Policy": "no-referrer" } : {});
async function instalar() {
  const r = await fetch(RAIZ + "app-codigo.bin?v=" + VERSAO, { cache: "no-store" }); if (!r.ok) throw new Error("pacote " + r.status);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), n = new DataView(b).getUint32(0), ind = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), c = await caches.open(COD), onde = new Map(ind.map((x) => [x[0], x])), parte = (x) => new Uint8Array(b, 4 + n + x[2], x[3]);
  // R10.4: "juntos" (de = -1) são vários .js num arquivo só; cada um no seu try, para o erro de um não parar os outros
  const corpo = (x) => (x[2] < 0 ? new Blob(x[3].flatMap((f) => ["try{", parte(onde.get(f)), "\n}catch(e){setTimeout(()=>{throw e})}\n"])) : parte(x));
  await Promise.all(ind.map((x) => c.put(APP + x[0], new Response(corpo(x), { headers: cabeca(x[1], x[1].startsWith("text/html")) }))));
}
self.addEventListener("install", (e) => e.waitUntil(instalar()));
self.addEventListener("message", (e) => { if (e.data === "entrar") self.skipWaiting(); });
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (/^pd-(codigo|imagens)-/.test(k) && k !== COD && k !== IMG) await caches.delete(k); await self.clients.claim(); })()));
let imagens = null;
async function imagem(p, chave) {
  imagens = imagens || (await (await caches.match(APP + "link/imagens.json", { cacheName: COD })).json()); const i = imagens[p]; if (!i) return null;
  const [n, tipo, de, tam] = i, c = await caches.open(IMG), tem = await c.match(chave); if (tem) return tem;
  const r = await fetch(RAIZ + "app-imagens-" + n + ".png?v=" + IMG, { headers: { Range: `bytes=${de}-${de + tam - 1}` } }); if (!r.ok) return Response.error();
  let b = await r.arrayBuffer(); if (r.status !== 206) b = b.slice(de, de + tam); if (b.byteLength !== tam) return Response.error();
  const ok = new Response(b, { headers: cabeca(tipo) }); await c.put(chave, ok.clone()).catch(() => {}); return ok;
}
let refaz = null; // R9.67: o aparelho apagou o pacote guardado (falta de espaço): baixa de novo, em vez de abrir a tela em branco
async function responder(req, u) {
  if (!(await caches.has(COD))) await (refaz = refaz || instalar().finally(() => { refaz = null; })).catch(() => {});
  const p = decodeURIComponent(u.pathname.slice(new URL(APP).pathname.length)) || "gtos.html", chave = APP + p;
  return (await caches.match(chave, { cacheName: COD })) || (await imagem(p, chave)) || new Response("Não encontrado", { status: 404 });
}
self.addEventListener("fetch", (e) => { const u = new URL(e.request.url); if (u.href.startsWith(APP) && /^(GET|HEAD)$/.test(e.request.method)) e.respondWith(responder(e.request, u)); });
