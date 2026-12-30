// Prontudoc R8.80 · Conta do usuário (login e cadastro) no Supabase, só com fetch (sem biblioteca de fora).
// - Entrar com e-mail e senha, com o Google ou com a Apple (R8.85); criar conta (nome, e-mail, telefone, aceite de novidades opcional — LGPD).
// - A sessão fica em chrome.storage.local e é renovada sozinha: a pessoa não é deslogada.
// - A senha vai direto para o Supabase (guardada cifrada lá); o Prontudoc nunca guarda nem vê a senha.
// - A chave abaixo é a PÚBLICA (publishable): pode estar no código. As chaves secretas nunca entram aqui.
(function (root) {
  "use strict";
  const CFG = { url: "https://ysztktjvkdbskpsosfjp.supabase.co", chave: "sb_publishable_ugt0DI2qNcGS5-FXU29JZA_gRAC1Qrx" };
  // R9.49: painel do dono do Prontudoc. O login curto vira o e-mail da empresa (a senha nunca fica aqui) e a sessão é outra:
  // assim os dados da clínica deste aparelho nunca vão para a conta do dono. Quem é dono de verdade o servidor é que confere (dono_admins).
  const DONO = { logins: ["admin", "adminadmin"], email: "contato.prontudoc+admin@gmail.com", sessao: "pd.dono.sessao", volta: "https://vitorgermanoo.github.io/prontudoc-paciente/painel.html" };
  const ehDono = (l) => [...DONO.logins, DONO.email].includes(String(l || "").trim().toLowerCase()), emailDe = (l) => (ehDono(l) ? DONO.email : String(l || "").trim());
  const TERMOS = "2.2"; // legal.html. Mudou o texto? Suba a versão aqui e na página: quem já tem conta vê o aviso na próxima abertura (gtos.js)
  // de quem é a sessão desta página: data-dono (painel), data-lab (laboratório) e data-pac (paciente). Cada um guarda a sua, sem misturar
  const CHAVES = { colab: "pd.conta.sessao", lab: "pd.lab.sessao", pac: "pd.pac.sessao" }, SITE = DONO.volta.replace("painel.html", "");
  const marca = (a) => typeof document !== "undefined" && !!document.documentElement && !!document.documentElement.hasAttribute && document.documentElement.hasAttribute(a);
  let KEY = marca("data-dono") ? DONO.sessao : marca("data-lab") ? CHAVES.lab : marca("data-pac") ? CHAVES.pac : CHAVES.colab; const LAB = KEY === CHAVES.lab;
  /** A página de entrar serve aos dois lados: troca qual sessão ela lê e grava. */
  const lado = (l) => { KEY = CHAVES[l]; };
  /** De que lado é a conta. Quem usa os dois lados fica marcado (pac/colab) e não vê mais o aviso. */
  function tipoDe(u) { const md = (u && u.user_metadata) || {}, o = md.origem; return { pac: o === "paciente" || !!md.pac, colab: o !== "paciente" || !!md.colab, lab: o === "laboratorio" }; }
  const temChrome = () => typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
  async function ler() {
    try { if (temChrome()) return (await chrome.storage.local.get(KEY))[KEY] || null; } catch (e) { /* localStorage */ }
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; }
  }
  async function gravar(s, KEY_ = KEY) {
    try { if (temChrome()) { if (s) await chrome.storage.local.set({ [KEY_]: s }); else await chrome.storage.local.remove(KEY_); return; } } catch (e) { /* localStorage */ }
    try { if (s) localStorage.setItem(KEY_, JSON.stringify(s)); else localStorage.removeItem(KEY_); } catch (e) { /* ok */ }
  }

  // mensagens do Supabase em português, sem termos técnicos
  function msgErro(j, st) {
    const t = String((j && (j.msg || j.error_description || j.message || j.error)) || "").toLowerCase(), c = String((j && (j.error_code || j.code)) || "");
    if (/assinatura ativa/.test(t)) return "A assinatura do cartão ainda está ativa. Cancele em Meu plano e tente de novo.";
    if (/invalid login|invalid_credentials/.test(t + c)) return "Login ou senha incorretos.";
    if (/not confirmed|email_not_confirmed/.test(t + c)) return "Falta confirmar o e-mail com o código que enviamos.";
    if (/already registered|user_already_exists|already been registered/.test(t + c)) return "Já existe uma conta com este e-mail. Use “Entrar” ou “Esqueci a senha”.";
    if (/password.*(short|at least|characters)|weak_password/.test(t + c)) return "A senha precisa ter pelo menos 8 caracteres, com letras e números.";
    if (/rate limit|too many|over_email_send_rate_limit|over_request_rate_limit/.test(t + c) || st === 429) return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
    if (/not_authorized|not authorized/.test(t + c)) return "O nosso e-mail de confirmação não saiu agora. Entre com o Google ou fale com o Prontudoc.";
    if (/same_password|different from the old/.test(t + c)) return "Escolha uma senha diferente da atual.";
    if (/invalid.*email|email_address_invalid/.test(t + c)) return "Confira o e-mail digitado.";
    if (/signups? not allowed|signup_disabled/.test(t + c)) return "Novos cadastros estão desligados no momento.";
    if (/provider is not enabled|provider_disabled/.test(t + c)) return "Essa forma de entrar (Google ou Apple) ainda não foi ligada no servidor.";
    // R9.92: o nosso servidor já responde em português (server/prontudoc: { erro }). Aqui a internet funcionou: não se culpa ela
    return j && typeof j.erro === "string" && j.erro ? j.erro : "Não deu certo agora. Tente de novo em alguns minutos.";
  }
  async function api(caminho, { metodo = "POST", corpo, token, headers } = {}) {
    let r;
    try {
      r = await fetch(CFG.url + caminho, { method: metodo, headers: { apikey: CFG.chave, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...(headers || {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
    } catch (e) { const er = new Error("Sem conexão com o servidor. Confira a internet."); er.rede = true; throw er; }
    let j = null; try { j = await r.json(); } catch (e) { j = null; }
    if (!r.ok) { const er = new Error(msgErro(j, r.status)); er.status = r.status; er.dados = j; throw er; }
    return j;
  }
  const comSessao = (j) => ({ access_token: j.access_token, refresh_token: j.refresh_token, expira: Date.now() + (Number(j.expires_in) || 3600) * 1000, user: j.user || null });

  /** Endereço para onde o link do e-mail e o Google voltam (a própria página de conta da extensão). */
  function voltaPara(extra) { if (KEY === CHAVES.pac) return (root.PDWEB ? chrome.runtime.getURL("") : SITE + "app/") + "entrar.html?p=paciente" + String(extra || "").replace("?", "&"); if (LAB) return location.origin + location.pathname + (extra || ""); try { return chrome.runtime.getURL("conta.html") + (extra || ""); } catch (e) { return location.origin + "/conta.html" + (extra || ""); } }

  /** R9.76 · "Falar com um especialista" (sem conta): grava o pedido para a equipe do Prontudoc (docs/conta/26-supabase-contatos.sql). Devolve "ok", "confira" ou "muitos". */
  const pedirContato = (d) => api("/rest/v1/rpc/pedir_contato", { corpo: { p_nome: d.nome, p_email: d.email, p_telefone: d.telefone } });

  async function criarConta({ nome, email, senha, telefone, novidades, termos, codigo, origem }) {
    const dados = { nome: String(nome || "").trim(), telefone: String(telefone || "").trim(), novidades: !!novidades, novidades_em: novidades ? new Date().toISOString() : null, origem: origem || (LAB ? "laboratorio" : "extensao") };
    if (codigo) dados.codigo = codigo; // cupom ou indicação: usado uma vez, ao entrar
    if (termos) { dados.termos_versao = String(termos); dados.termos_em = new Date().toISOString(); } // aceite dos Termos de Uso (versão e data)
    const j = await api("/auth/v1/signup?redirect_to=" + encodeURIComponent(voltaPara("?confirmado=1")), { corpo: { email: String(email || "").trim(), password: senha, data: dados } });
    // projeto sem confirmação de e-mail: já volta com a sessão
    if (j && j.access_token) { await gravar(comSessao(j)); return { entrou: true }; }
    if (j && Array.isArray((j.user || j).identities) && !(j.user || j).identities.length) throw new Error(msgErro({ code: "user_already_exists" })); // o servidor não diz que o e-mail já tem conta: devolve sem identidade e não manda nada
    return { entrou: false, confirmar: true };
  }
  /** Confere e-mail e senha sem guardar nada: a página de entrar vê de que lado é a conta antes. */
  const provar = async (email, senha) => comSessao(await api("/auth/v1/token?grant_type=password", { corpo: { email: emailDe(email), password: senha } }));
  /** CPF só com números, ou "" se não for um CPF de verdade. */
  /** CNPJ válido, só com os 14 caracteres; aceita o novo, com letras. "" = não é. */
  const cnpjDe = (v) => { const c = String(v || "").toUpperCase().replace(/[^0-9A-Z]/g, ""); return /^[0-9A-Z]{12}\d{2}$/.test(c) && !/^(.)\1+$/.test(c) && [12, 13].every((n) => { let s = 0; for (let i = 0; i < n; i++) s += (c.charCodeAt(i) - 48) * (((n - 1 - i) % 8) + 2); return (s % 11 < 2 ? 0 : 11 - (s % 11)) === Number(c[n]); }) ? c : ""; };
  const cpfDe = (v) => { const c = /@/.test(v) ? "" : String(v || "").replace(/\D/g, ""); return /^\d{11}$/.test(c) && !/^(\d)\1+$/.test(c) && [9, 10].every((n) => { let s = 0; for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i); return ((s * 10) % 11) % 10 === Number(c[n]); }) ? c : ""; };
  /** R9.68 · quem é da equipe entra com o CPF (ou o e-mail do cadastro) e a senha. Devolve as sessões que a senha abriu, sem guardar: [] = nenhuma; mais de uma = trabalha em mais de uma clínica. */
  async function provarEquipe(login, senha) {
    let l = []; try { l = (await api("/rest/v1/rpc/equipe_login", { corpo: { p_login: login } })) || []; } catch (e) { if (e.status !== 404) throw e; } // 404 = falta o 23-supabase-login-equipe.sql
    const r = []; for (const email of l) try { r.push(await provar(email, senha)); } catch (e) { if (e.status !== 400) throw e; } return r;
  }
  /** Encerra no servidor uma sessão que só serviu para conferir a senha. */
  const fechar = (s) => api("/auth/v1/logout?scope=local", { token: s.access_token }).catch(() => {});
  const senhaForte = (s) => String(s || "").length >= 8 && /[a-z]/i.test(s) && /\d/.test(s);
  const daEquipe = (u) => ((u && u.user_metadata) || {}).origem === "equipe";
  /** O que mostrar no lugar do e-mail: o login da equipe tem um endereço interno, que não diz nada a ninguém. */
  const rotulo = (u) => (!u ? "" : daEquipe(u) ? "Entra com o CPF" : u.email || "Conta conectada");
  async function entrar(email, senha) { const s = await provar(email, senha); await gravar(s, ehDono(email) ? DONO.sessao : KEY); return s.user; }
  /** Escreve nos dados da conta de uma sessão já aberta (ex.: que ela é de paciente). */
  async function marcar(s, data) { s.user = await api("/auth/v1/user", { metodo: "PUT", corpo: { data }, token: s.access_token }); return s; }
  async function reenviar(email) { await api("/auth/v1/resend?redirect_to=" + encodeURIComponent(voltaPara("?confirmado=1")), { corpo: { type: "signup", email: String(email || "").trim() } }); }
  async function esqueci(email) { await api("/auth/v1/recover?redirect_to=" + encodeURIComponent(ehDono(email) ? DONO.volta : voltaPara("?nova-senha=1")), { corpo: { email: emailDe(email) } }); }
  /** R9.74: o e-mail leva um código de 8 números, sem link (link para endereço estranho ia para o spam). Devolve a sessão que o código abriu, sem guardar. tipo: "signup" (conta nova) ou "recovery" (senha nova). */
  async function porCodigo(tipo, login, codigo) {
    let j = null; try { j = await api("/auth/v1/verify", { corpo: { type: tipo, email: emailDe(login), token: String(codigo || "").replace(/\D/g, "") } }); } catch (e) { if (e.rede || e.status === 429 || e.status >= 500) throw e; }
    if (!j || !j.access_token) throw new Error("Código errado ou vencido. Confira ou peça outro."); return comSessao(j);
  }
  /** Troca a senha de quem já entrou, ou da sessão que o código abriu (dada). No login da equipe, a senha inicial deixa de valer. */
  async function novaSenha(senha, dada) { const s = dada || (await sessao()); if (!s) throw new Error("Entre de novo pelo link do e-mail."); const u = await api("/auth/v1/user", { metodo: "PUT", corpo: Object.assign({ password: senha }, daEquipe(s.user) ? { data: { trocar: false, termos_versao: TERMOS, termos_em: new Date().toISOString() } } : {}), token: s.access_token }); s.user = u; if (!dada) await gravar(s); return s; }

  /** Sessão válida (renova sozinha alguns minutos antes de vencer). Sem internet, mantém a última: a pessoa continua dentro. */
  async function sessao() {
    const s = await ler(); if (!s || !s.refresh_token) return null;
    if (Date.now() < (s.expira || 0) - 5 * 60 * 1000) return s;
    try { const j = await api("/auth/v1/token?grant_type=refresh_token", { corpo: { refresh_token: s.refresh_token } }); const n = comSessao(j); await gravar(n); return n; }
    catch (e) {
      if (![400, 401, 403, 404].includes(e.status)) return s; // só sai quando o servidor diz que a sessão acabou
      const a = await ler(); if (a && a.refresh_token !== s.refresh_token) return a; // outra aba renovou primeiro
      await gravar(null); return null;
    }
  }
  async function usuario() { const s = await sessao(); return s && s.user ? s.user : null; }
  async function sair() { const s = await ler(); await gravar(null); if (s && s.access_token) { try { await api("/auth/v1/logout?scope=local", { token: s.access_token }); } catch (e) { /* já saiu daqui */ } } }

  /** Aceite dos Termos de Uso. */
  async function aceitarTermos() {
    const s = await sessao(); if (!s) throw new Error("Entre na sua conta de novo.");
    const u = await api("/auth/v1/user", { metodo: "PUT", corpo: { data: { termos_versao: TERMOS, termos_em: new Date().toISOString() } }, token: s.access_token }); s.user = u; await gravar(s); return u;
  }
  /** Atualiza nome, telefone e o aceite de novidades (metadados da conta; a tabela "contas" acompanha pelo gatilho do banco). */
  async function salvarDados({ nome, telefone, novidades }) {
    const s = await sessao(); if (!s) throw new Error("Entre na sua conta de novo.");
    const ant = (s.user && s.user.user_metadata) || {};
    const data = { nome: String(nome || "").trim(), telefone: String(telefone || "").trim(), novidades: !!novidades, novidades_em: novidades ? (ant.novidades ? ant.novidades_em : new Date().toISOString()) : null };
    const u = await api("/auth/v1/user", { metodo: "PUT", corpo: { data }, token: s.access_token }); s.user = u; await gravar(s); return u;
  }

  /** Volta do Google ou do link do e-mail: #access_token=...&refresh_token=... no endereço. */
  async function lerRetorno(href, semGuardar) {
    const h = String(href || "").split("#")[1] || ""; if (!/access_token=/.test(h)) { const er = /error_description=([^&]+)/.exec(h); return er ? { erro: decodeURIComponent(er[1].replace(/\+/g, " ")) } : null; }
    const p = new URLSearchParams(h), tk = p.get("access_token"), rf = p.get("refresh_token");
    if (!tk || !rf) return null;
    let user = null; try { user = await api("/auth/v1/user", { metodo: "GET", token: tk }); } catch (e) { user = null; }
    const s = { access_token: tk, refresh_token: rf, expira: Date.now() + (Number(p.get("expires_in")) || 3600) * 1000, user }; if (!semGuardar) await gravar(s);
    return { ok: true, tipo: p.get("type") || "", sessao: s };
  }
  /** Entrar com Google ou Apple: janela própria do navegador (chrome.identity) quando existe; senão abre o provedor nesta aba e volta para conta.html. */
  // R8.87: quais formas de entrar estão ligadas no servidor (lista pública do Supabase); null = não deu para saber
  let provCache = null;
  async function provedores() {
    if (provCache) return provCache;
    try { const j = await api("/auth/v1/settings", { metodo: "GET" }); provCache = (j && j.external) || null; } catch (e) { provCache = null; }
    return provCache;
  }
  async function oauth(prov, nome, volta) { // volta: a página de entrar recebe a sessão sem guardar e confere o lado
    const ex = await provedores();
    if (ex && ex[prov] === false) throw new Error("Entrar com " + nome + " ainda não está disponível. Por enquanto, use o e-mail" + (prov === "apple" ? " ou o Google." : "."));
    const url = (v) => CFG.url + "/auth/v1/authorize?provider=" + prov + "&redirect_to=" + encodeURIComponent(v);
    const viaJanela = typeof chrome !== "undefined" && chrome.identity && chrome.identity.launchWebAuthFlow && chrome.identity.getRedirectURL;
    if (viaJanela) {
      let fim = null;
      try { fim = await new Promise((ok, no) => chrome.identity.launchWebAuthFlow({ url: url(chrome.identity.getRedirectURL("supabase")), interactive: true }, (u) => { const e = chrome.runtime.lastError; if (e || !u) { const er = new Error(e && /cancel|closed|did not approve/i.test(e.message) ? "Entrada com " + nome + " cancelada." : "sem-janela"); no(er); } else ok(u); })); }
      catch (e) { if (e.message !== "sem-janela") throw e; fim = null; } // navegador sem a janela própria (alguns no Android): segue pela própria aba
      if (fim) { const r = await lerRetorno(fim, !!volta); if (!r || r.erro) throw new Error(r && r.erro ? r.erro : nome + " não devolveu a entrada."); return volta ? r.sessao : true; }
    }
    window.top.location.href = url(volta || voltaPara()); // o Google não abre dentro de um quadro (a página inicial mostra "Entrar" num)
    return false;
  }
  const google = (volta) => oauth("google", "o Google", volta);
  const apple = (volta) => oauth("apple", "a Apple", volta); // R8.85: precisa do provedor Apple ligado no Supabase (conta Apple Developer)
  // R9.01: tabelas do servidor (marcação automática pelo WhatsApp etc.) com a sessão da conta; sem conta, não faz nada
  async function rest(caminho, opts) { const s = await sessao(); if (!s) { const er = new Error("Entre na sua conta Prontudoc."); er.semConta = true; throw er; } return restCom(s, caminho, opts); }
  /** O mesmo, com uma sessão que ainda não foi guardada (tela de entrar). */
  const restCom = (s, caminho, opts) => api("/rest/v1/" + caminho, Object.assign({ metodo: "GET" }, opts || {}, { token: s && s.access_token }));
  /** R9.45: função do servidor com a sessão da conta. */
  const servidor = (rota, corpo, token) => api("/functions/v1/" + rota, { corpo, token }); // sem a sessão guardada (R10.2)
  async function funcao(rota, corpo) { const s = await sessao(); if (!s) throw new Error("Entre na sua conta Prontudoc."); return api("/functions/v1/" + rota, { corpo, token: s.access_token }); }
  // R9.55 · excluir a conta (LGPD). O código vai para o e-mail da própria conta; o servidor só apaga quem acabou de entrar por ele (SQL 17).
  let prova = null; // entrada feita pelo código: vale para tentar de novo se a internet cair no meio
  async function pedirCodigo() { const u = await usuario(); if (!u || !u.email) throw new Error("Entre na sua conta de novo."); await api("/auth/v1/otp", { corpo: { email: u.email, create_user: false } }); return u.email; }
  async function tirarArquivos(token, pasta, balde = "backups") { // as cópias da nuvem ficam em pastas: lista e apaga até acabar
    for (let volta = 0; volta < 200; volta++) {
      const l = await api("/storage/v1/object/list/" + balde, { corpo: { prefix: pasta, limit: 500, offset: 0 }, token }); if (!Array.isArray(l) || !l.length) return;
      for (const x of l) if (!x.id) await tirarArquivos(token, pasta + "/" + x.name, balde); // sem id = pasta
      const arq = l.filter((x) => x.id).map((x) => pasta + "/" + x.name); if (!arq.length) return;
      await api("/storage/v1/object/" + balde, { metodo: "DELETE", corpo: { prefixes: arq }, token });
    }
  }
  async function excluirConta(codigo, palavra) {
    const u = await usuario(); if (!u || !u.email) throw new Error("Entre na sua conta de novo."); const cod = String(codigo || "").replace(/\D/g, "");
    if (!prova || prova.uid !== u.id || Date.now() - prova.em > 9 * 60 * 1000) {
      let j = null; try { j = await api("/auth/v1/verify", { corpo: { type: "email", email: u.email, token: cod } }); } catch (e) { if (e.rede || e.status === 429 || e.status >= 500) throw e; }
      if (!j || !j.access_token || !j.user || j.user.id !== u.id) throw new Error("Código errado ou vencido. Confira ou peça outro.");
      prova = { uid: u.id, token: j.access_token, em: Date.now() };
    }
    await api("/functions/v1/prontudoc/cartao", { corpo: { acao: "cancelar" }, token: prova.token }).catch(() => {}); // R9.82: a cobrança do cartão para antes; se não der, o banco não deixa excluir
    await tirarArquivos(prova.token, u.id); await tirarArquivos(prova.token, u.id, "whatsapp"); await tirarArquivos(prova.token, u.id, "sites"); // R9.60: fotos e arquivos das conversas; R9.73: fotos do site
    await api("/rest/v1/rpc/conta_excluir", { corpo: { p_palavra: palavra }, token: prova.token }); prova = null; await gravar(null);
  }
  root.SMConta = { SITE, lado, tipoDe, provar, marcar, guardar: gravar, voltaPara, pedirCodigo, pedirContato, excluirConta, CFG, DONO, ehDono, rest, funcao, servidor, criarConta, entrar, sair, sessao, usuario, cpfDe, cnpjDe, provarEquipe, fechar, senhaForte, daEquipe, rotulo, restCom, reenviar, esqueci, porCodigo, novaSenha, salvarDados, TERMOS, aceitarTermos, lerRetorno, google, apple, provedores, msgErro };
})(typeof window !== "undefined" ? window : globalThis);
