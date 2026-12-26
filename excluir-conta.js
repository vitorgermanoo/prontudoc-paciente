// R9.55 · Excluir a conta (LGPD): a mesma janela na Minha conta (dono da clínica ou equipe com login próprio) e na página do laboratório.
// 1) o que sai e o que fica; 2) código que chega no e-mail + a palavra EXCLUIR; 3) pronto. Quem confere o código é o servidor (SQL 17).
(function (root) {
  "use strict";
  const CSS = `.xc{width:min(460px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;border:0;border-radius:26px;background:var(--surface,#fff);color:var(--text,#1c1f24);box-shadow:0 30px 80px -20px rgba(0,0,0,.45);font:500 14.5px/1.5 var(--sans,"PD Montserrat",Montserrat,system-ui,sans-serif)}.xc::backdrop{background:rgba(20,22,28,.42);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.xc form{display:grid;gap:14px;padding:24px 22px 22px;margin:0}.xc h2{margin:0;font-size:20px;line-height:1.25;font-weight:650;letter-spacing:-.02em}.xc p{margin:0}.xc ul{display:grid;gap:8px;margin:0;padding:0;list-style:none}.xc li{display:grid;grid-template-columns:20px minmax(0,1fr);gap:9px}.xc li svg{width:18px;height:18px;margin-top:2px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.xc li.sai svg{color:#c93c37}.xc li.fica svg{color:#2FA36F}
.xc .lei{padding:13px 15px;border-radius:16px;background:color-mix(in srgb,#E8B84A 17%,transparent);font-size:13.5px}.xc .lei button{margin-top:9px}.xc label{display:grid;gap:5px;font-size:13px;font-weight:600}.xc input:not([type=checkbox]){box-sizing:border-box;width:100%;min-height:48px;padding:0 14px;border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:14px;background:color-mix(in srgb,currentColor 4%,transparent);color:inherit;font:600 16px/1 inherit;font-family:inherit}.xc .cod{letter-spacing:.32em;text-align:center;font-size:21px!important}
.xc .ck{display:grid;grid-template-columns:22px minmax(0,1fr);gap:10px;align-items:start;font-size:13.5px;font-weight:500}.xc .ck input{width:20px;height:20px;margin:1px 0 0;accent-color:#c93c37}.xc .er{color:#c93c37;font-size:13.5px;font-weight:600}.xc .er:empty{display:none}.xc .b{display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}.xc button{min-height:46px;padding:0 18px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:15px;background:none;color:inherit;font:600 14.5px/1.15 inherit;font-family:inherit;cursor:pointer}.xc .b button{flex:1 1 auto}.xc button.x{border-color:transparent;background:#c93c37;color:#fff}.xc button:disabled{opacity:.42;cursor:default}.xc .lk{min-height:40px;padding:0 4px;border:0;justify-self:start;text-decoration:underline;font-size:13.5px}.xc :focus-visible{outline:3px solid color-mix(in srgb,currentColor 35%,transparent);outline-offset:2px}`;
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>', OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
  const T = {
    dono: { sai: ["O seu login, o plano e as cópias guardadas na nuvem.", "As fichas, a agenda online, o site do paciente, as conversas e os pedidos ao laboratório que estão no servidor.", "O acesso da equipe e dos laboratórios ligados a esta conta."], fica: ["O que está gravado neste aparelho, a não ser que você marque a última opção."] },
    equipe: { sai: ["O seu login, nome, e-mail e telefone.", "O seu acesso à clínica e os dados dela neste aparelho."], fica: ["Os atendimentos que você fez continuam na ficha dos pacientes: o prontuário é guardado pela clínica, como a lei pede."] },
    paciente: { sai: ["O seu login, nome e e-mail.", "O seu acesso ao tratamento, em todas as clínicas."], fica: ["A sua ficha continua em cada clínica: o prontuário é guardado por ela, como a lei pede."] },
    lab: { sai: ["O login, o cadastro e a tabela de preços do laboratório.", "O acesso aos pedidos, mensagens e fotos das clínicas."], fica: ["As clínicas continuam com os pedidos delas."] },
  };
  const e = (t, c, x, a) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; for (const k in a || {}) n.setAttribute(k, a[k]); return n; };
  /** Esconde o meio do e-mail: an•••@gmail.com */
  const mascara = (m) => String(m || "").replace(/^(.{1,2})[^@]*(@.*)$/, "$1•••$2");

  /** papel: "dono" | "equipe" | "lab" | "paciente"; copia(): abre o backup (só do dono); fim({ aparelho }): depois de excluída. */
  function abrir({ papel, copia, fim }) {
    const K = root.SMConta, d = e("dialog", "xc", null, { "aria-labelledby": "xcT" }), t = T[papel] || T.dono; let espera = 0;
    if (!document.getElementById("xcCss")) document.head.appendChild(e("style", "", CSS, { id: "xcCss" }));
    const fechar = () => { clearInterval(espera); d.close(); d.remove(); }; d.addEventListener("cancel", (ev) => { ev.preventDefault(); if (!d.dataset.ocupado) fechar(); });
    const tela = (tit, ...filhos) => { const f = e("form"); f.append(e("h2", "", tit, { id: "xcT" }), ...filhos.filter(Boolean)); d.replaceChildren(f); return f; };
    const linhas = () => { const u = e("ul"); for (const [c, l, ic] of [["sai", t.sai, X], ["fica", t.fica, OK]]) for (const x of l) { const li = e("li", c); li.innerHTML = ic; li.appendChild(e("span", "", x)); u.appendChild(li); } return u; };
    const ck = (txt) => { const l = e("label", "ck"), i = e("input", "", null, { type: "checkbox" }); l.append(i, e("span", "", txt)); l.i = i; return l; };

    function passo1() {
      const er = e("p", "er", "", { role: "alert" }), b = e("div", "b"), volta = e("button", "", "Voltar", { type: "button" }), vai = e("button", "x", "Mandar o código", { type: "submit" }); volta.onclick = fechar; b.append(volta, vai);
      let lei = null; if (papel === "dono") { lei = e("div", "lei"); lei.append(e("p", "", "A lei pede que o prontuário do paciente fique guardado por pelo menos 20 anos depois do último registro (Lei 13.787/2018). Baixe uma cópia antes: depois de excluir, ninguém consegue recuperar.")); if (copia) { const c = e("button", "", "Baixar uma cópia", { type: "button" }); c.onclick = () => { fechar(); copia(); }; lei.appendChild(c); } }
      const sei = ck(papel === "dono" ? "Já guardei a minha cópia (ou não preciso dela) e sei que isto não tem volta." : "Sei que isto não tem volta."); vai.disabled = true; sei.i.onchange = () => { vai.disabled = !sei.i.checked; };
      const f = tela("Excluir a conta", e("p", "", "O que sai para sempre e o que fica:"), linhas(), lei, sei, er, b);
      f.onsubmit = async (ev) => { ev.preventDefault(); vai.disabled = true; er.textContent = ""; try { passo2(await K.pedirCodigo()); } catch (x) { er.textContent = x.message; vai.disabled = false; } };
    }
    function passo2(email) {
      const er = e("p", "er", "", { role: "alert" }), cod = e("input", "cod", null, { inputmode: "numeric", autocomplete: "one-time-code", maxlength: "10", "aria-label": "Código do e-mail" }), pal = e("input", "", null, { autocomplete: "off", autocapitalize: "characters", spellcheck: "false", maxlength: "12" });
      const l1 = e("label", "", "Código que chegou no e-mail"), l2 = e("label", "", "Escreva EXCLUIR para confirmar"); l1.appendChild(cod); l2.appendChild(pal);
      const ap = papel === "dono" ? ck("Apagar também os pacientes, a agenda e o financeiro deste aparelho.") : null;
      const b = e("div", "b"), volta = e("button", "", "Desistir", { type: "button" }), vai = e("button", "x", "Excluir para sempre", { type: "submit" }); volta.onclick = fechar; b.append(volta, vai);
      const pode = () => { vai.disabled = !(cod.value.replace(/\D/g, "").length >= 6 && pal.value.trim().toUpperCase() === "EXCLUIR"); }; cod.oninput = () => { cod.value = cod.value.replace(/\D/g, ""); pode(); }; pal.oninput = pode; pode();
      const de = e("button", "lk", "", { type: "button" }); let s = 60; const conta = () => { de.disabled = s > 0; de.textContent = s > 0 ? "Mandar outro código em " + s + " s" : "Mandar outro código"; s--; }; clearInterval(espera); conta(); espera = setInterval(conta, 1000);
      de.onclick = async () => { s = 60; conta(); er.textContent = ""; try { await K.pedirCodigo(); } catch (x) { er.textContent = x.message; } };
      const f = tela("Confirme pelo e-mail", e("p", "", "Mandamos um código para " + mascara(email) + ". Olhe também na caixa de spam."), l1, de, l2, ap, er, b); setTimeout(() => cod.focus(), 40);
      f.onsubmit = async (ev) => {
        ev.preventDefault(); if (vai.disabled) return; d.dataset.ocupado = "1"; vai.disabled = volta.disabled = true; vai.textContent = "Excluindo…"; er.textContent = "";
        try { await K.excluirConta(cod.value, pal.value); clearInterval(espera); passo3(!!(ap && ap.i.checked)); }
        catch (x) { er.textContent = x.message; delete d.dataset.ocupado; volta.disabled = false; vai.textContent = "Excluir para sempre"; pode(); }
      };
    }
    async function passo3(aparelho) {
      let falhou = ""; try { await fim({ aparelho }); } catch (x) { falhou = "A conta saiu do servidor, mas este aparelho não limpou tudo. Limpe os dados do site ou desinstale o Prontudoc."; }
      const b = e("div", "b"), ok = e("button", "", "Fechar", { type: "submit" }); b.appendChild(ok); delete d.dataset.ocupado;
      const f = tela("Conta excluída", e("p", "", aparelho ? "A conta saiu do servidor e os dados saíram deste aparelho." : "A conta saiu do servidor. Se um dia quiser voltar, é só criar uma nova."), falhou ? e("p", "er", falhou) : null, b); const sai = (ev) => { if (ev) ev.preventDefault(); location.href = papel === "lab" ? location.pathname : root.top !== root ? (root.top.location.reload(), location.href) : "gtos.html"; }; f.onsubmit = sai; d.addEventListener("cancel", sai); ok.focus();
    }
    document.body.appendChild(d); passo1(); d.showModal();
  }

  /** Limpa os dados da clínica deste aparelho (só os bancos e chaves do Prontudoc; o painel do dono e o laboratório usam outras chaves). */
  async function limparAparelho() {
    for (const nome of ["prontudoc-prisma", "pd-fichas", "prontudoc-apresenta"]) await new Promise((ok, no) => { const r = indexedDB.open(nome); r.onerror = () => no(r.error); r.onsuccess = () => { const b = r.result, l = [...b.objectStoreNames]; if (!l.length) { b.close(); return ok(); } const t = b.transaction(l, "readwrite"); for (const n of l) t.objectStore(n).clear(); t.oncomplete = () => { b.close(); ok(); }; t.onerror = () => { b.close(); no(t.error); }; }; });
    const g = await chrome.storage.local.get(null); await chrome.storage.local.remove(Object.keys(g).filter((k) => !/^pd\.(dono|lab)\.sessao$/.test(k)));
    for (const k of Object.keys(localStorage)) if (/^(pd|prontudoc)[.\-:]/.test(k) && !/^pd\.(dono|lab)\./.test(k)) localStorage.removeItem(k);
  }
  root.SMExcluir = { abrir, limparAparelho, mascara };
})(typeof window !== "undefined" ? window : globalThis);
