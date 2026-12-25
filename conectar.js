// Prontudoc R9.22 · só funciona depois que a Prontudoc for aprovada na Meta (Provedor de Tecnologia). Ainda não provado com a Meta de verdade.
(() => {
  "use strict";
  const API = "https://ysztktjvkdbskpsosfjp.supabase.co/functions/v1/prontudoc/conectar", convite = location.hash.slice(1), b = document.getElementById("ir"), m = document.getElementById("msg");
  history.replaceState(null, "", location.pathname);
  const diz = (t, ruim) => { m.className = "aviso" + (ruim ? " ruim" : ""); m.textContent = t; };
  let dados = null, code = "";
  async function terminar() {
    if (!dados || !code) return; b.disabled = true; diz("Terminando a conexão…");
    try { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ convite, code }, dados)) }), j = await r.json(); if (!r.ok) throw new Error(j.erro); diz("Pronto! WhatsApp conectado: " + (j.numero || "") + ". Pode fechar esta página."); b.remove(); } catch (e) { diz(e.message || "Não deu certo. Abra de novo pelo Prontudoc.", true); }
  }
  addEventListener("message", (e) => {
    let h = ""; try { h = new URL(e.origin).hostname; } catch (x) { return; } if (h !== "facebook.com" && !h.endsWith(".facebook.com")) return;
    let d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (x) { return; } if (!d || d.type !== "WA_EMBEDDED_SIGNUP") return;
    if (/^FINISH/.test(d.event || "") && d.data && d.data.waba_id) { dados = { waba_id: String(d.data.waba_id), phone_number_id: d.data.phone_number_id ? String(d.data.phone_number_id) : undefined }; terminar(); } else if (d.event === "CANCEL") diz("A conexão foi cancelada. Toque para tentar de novo.", true);
  });
  (async () => {
    if (!convite) return diz("Abra esta página pelo Prontudoc: Agenda › Marcação automática.", true);
    let c; try { c = await (await fetch(API)).json(); } catch (e) { c = null; } if (!c || !c.app_id || !c.config_id) return diz("O servidor ainda não está pronto para conectar o WhatsApp.", true);
    window.fbAsyncInit = () => { FB.init({ appId: c.app_id, autoLogAppEvents: false, xfbml: false, version: "v27.0" }); b.disabled = false; };
    const s = document.createElement("script"); s.src = "https://connect.facebook.net/pt_BR/sdk.js"; s.async = true; s.crossOrigin = "anonymous"; s.onerror = () => diz("Não deu para abrir a Meta. Confira a internet ou o bloqueador de anúncios.", true); document.head.append(s);
    b.onclick = () => FB.login((r) => { if (r.authResponse && r.authResponse.code) { code = r.authResponse.code; terminar(); } else diz("A conexão não terminou. Toque de novo e vá até Concluir.", true); }, { config_id: c.config_id, response_type: "code", override_default_response_type: true, extras: { setup: {}, featureType: "whatsapp_business_app_onboarding", sessionInfoVersion: "3" } });
  })();
})();
