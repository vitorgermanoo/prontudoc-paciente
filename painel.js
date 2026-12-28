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
  root.SMConta = { SITE, lado, tipoDe, provar, marcar, guardar: gravar, voltaPara, pedirCodigo, pedirContato, excluirConta, CFG, DONO, ehDono, rest, funcao, criarConta, entrar, sair, sessao, usuario, cpfDe, cnpjDe, provarEquipe, fechar, senhaForte, daEquipe, rotulo, restCom, reenviar, esqueci, porCodigo, novaSenha, salvarDados, TERMOS, aceitarTermos, lerRetorno, google, apple, provedores, msgErro };
})(typeof window !== "undefined" ? window : globalThis);

// Prontudoc · planos e especialidades (R9.07).
// Planos (R9.68): Essencial (1 dentista + 1 recepção), Clínica (até 4 dentistas) e Completo (sem limite). Teste grátis de 30 dias no plano Clínica, um por CPF e por endereço (R9.78, docs/conta/27). O teste é sem cartão até o dono mudar a regra (docs/conta/31). Assinar é no cartão, todo mês, pelo Asaas (R9.83).
// Especialidades: o que cada dentista lança no odontograma (o resto aparece apagadinho). O dono da clínica pode mudar por dentista ("pode").
(function (root) {
  const DIAS_GRATIS = 30;
  // R9.68: os ids continuam solo/equipe/clinica para não perder o que já foi salvo. Atenção: "equipe" é o plano Clínica e "clinica" é o Completo.
  // O clínico geral vem em todos. "esp" = quantas especialidades a clínica pode ligar (Infinity = todas).
  const PLANOS = [
    { id: "solo", nome: "Essencial", mes: 89.9, ano: 899, dentistas: 1, equipe: 1, unidades: 1, esp: 1, espTx: "1 especialidade à sua escolha", cabe: "1 dentista e 1 na recepção", para: "Para o dentista que atende sozinho.", mais: "Tudo para atender no dia a dia:",
      tem: ["Prontuário, odontograma e orçamento", "1 especialidade: Orto, Endo, Implante ou HOF", "Agenda com lembrete no WhatsApp", "Agendamento pelo link e área do paciente", "Receitas e encaminhamentos", "Financeiro simples e cópia na nuvem", "Tomografia", "Libras"] },
    { id: "equipe", nome: "Clínica", mes: 149.9, ano: 1499, dentistas: 4, equipe: 4, unidades: 1, esp: Infinity, espTx: "Quantas especialidades quiser", dest: true, cabe: "Até 4 dentistas e 4 na equipe", para: "Para o consultório que tem equipe.", mais: "Tudo do Essencial, e mais:",
      tem: ["Site da clínica, pronto e hospedado", "Quantas especialidades quiser", "Pronix, assistente de IA", "WhatsApp que responde sozinho (não entra no teste grátis)", "Comissão e pagamento da equipe*", "Laboratório, estoque e esterilização", "Chat da equipe", "Salas e TV de chamada"] },
    { id: "clinica", nome: "Completo", mes: 249.9, ano: 2499, dentistas: Infinity, equipe: Infinity, unidades: Infinity, esp: Infinity, espTx: "Quantas especialidades quiser", para: "Para a clínica grande ou rede.", mais: "Tudo do Clínica, e mais:",
      tem: ["Dentistas, equipe e unidades sem limite", "Metas do mês e lucro por procedimento", "Metas da equipe e de quem avalia", "Orçamentos parados para recuperar", "Encaixe: quem chamar quando abre vaga", "Risco de falta de cada paciente", "Glosa do convênio e parcelas atrasadas", "Notas que os pacientes dão", "Suporte prioritário"] },
  ];
  const AVISO = "* O Prontudoc calcula os valores. Quem paga a equipe é a própria clínica.";
  // tabela "O que tem em cada plano": texto, Essencial, Clínica, Completo (true = tem, false = não tem). Linha só com o texto = título do grupo
  const T = true, F = false, COMPARA = [["A clínica"], ["Dentistas", "1", "até 4", "sem limite"], ["Recepção e auxiliares", "1", "até 4", "sem limite"], ["Unidades", "1", "1", "sem limite"], ["Especialidades: Orto, Endo, Implante e HOF", "1 à escolha", "quantas quiser", "quantas quiser"],
    ["No atendimento"], ["Prontuário, odontograma e orçamento", T, T, T], ["Receitas e encaminhamentos", T, T, T], ["Agendamento pelo link e área do paciente", T, T, T], ["Tomografia", T, T, T], ["Libras", T, T, T], ["Pronix, assistente de IA", F, T, T],
    ["Agenda e equipe"], ["Agenda com lembrete no WhatsApp", T, T, T], ["Ligação com o Google Agenda", T, T, T], ["Site da clínica, pronto e hospedado", F, T, T], ["WhatsApp que responde sozinho (não entra no teste grátis)", F, T, T], ["Chat, salas e TV de chamada", F, T, T], ["Laboratório, estoque e esterilização", F, T, T], ["Encaixe: quem chamar quando abre vaga", F, F, T], ["Risco de falta de cada paciente", F, F, T], ["Notas que os pacientes dão", F, F, T],
    ["Dinheiro"], ["Financeiro simples e cópia na nuvem", T, T, T], ["Comissão e pagamento da equipe*", F, T, T], ["Metas do mês e lucro por procedimento", F, F, T], ["Metas da equipe e de quem avalia", F, F, T], ["Orçamentos parados para recuperar", F, F, T], ["Glosa do convênio e parcelas atrasadas", F, F, T],
    ["Ajuda"], ["Suporte prioritário", F, F, T]];
  // R9.68: o que cada plano pago NÃO tem. No teste grátis vale o plano Clínica (quem começou antes da R9.78 segue com tudo liberado); nada é apagado, só some da tela, e volta ao mudar de plano.
  const SO_COMPLETO = ["metas", "parados", "encaixe", "risco", "glosa", "notas"], FORA = { solo: ["site", "pronix", "whats", "chat", "lab", "salas", "comissao"].concat(SO_COMPLETO), equipe: SO_COMPLETO, clinica: [] };
  let fora = [];
  /** O plano em uso tem esta função? Antes de "pronto" responde que sim. */
  const tem = (f) => !fora.includes(f);
  const SO_PAGO = ["whats"], NO_TESTE = FORA.equipe.concat(SO_PAGO); // R9.93: o WhatsApp que responde sozinho só entra com o plano pago
  async function conferir() { const st = await status(), novo = (st.fase === "ativo" ? FORA[st.plano.id] : st.fase === "teste" && (st.novo ? NO_TESTE : SO_PAGO)) || []; if (novo === fora) return; fora = novo; if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event("pd:plano")); }
  // Especialidades do CFO usadas no consultório + clínico geral. "k": o que lança no odontograma (chaves do odontograma.js).
  const ESPECIALIDADES = [
    { id: "geral", nome: "Clínica geral", k: ["R", "GI", "SE", "C", "E", "T", "X", "F", "CAP", "CDV"] }, // tudo o básico; implante não
    { id: "avaliador", nome: "Dentista avaliador", k: [] }, // R9.61: avalia e lança para todos; não é especialidade do CFO: não sai em documento nem no site
    { id: "dentistica", nome: "Dentística", k: ["R", "GI", "SE", "F", "CAP", "CDV"] },
    { id: "protese", nome: "Prótese", k: ["C", "F"] }, // + placa de bruxismo, PPR e PT nos extras
    { id: "perio", nome: "Periodontia", k: ["GP", "GE", "ENX"] }, // + raspagem nos extras
    { id: "endo", nome: "Endodontia", k: ["E", "T", "R", "CAP", "CDV"] },
    { id: "implanto", nome: "Implantodontia", k: ["I", "X", "ENX"] },
    { id: "cirurgia", nome: "Cirurgia (bucomaxilo)", k: ["X", "ENX"] },
    { id: "orto", nome: "Ortodontia", k: [] }, // lança na aba Ortodontia
    { id: "odontoped", nome: "Odontopediatria", k: ["R", "GI", "SE", "E", "X", "CAP"] },
    { id: "hof", nome: "Harmonização orofacial", k: [] }, // lança na aba HOF
    { id: "estomato", nome: "Estomatologia", k: ["X"] },
    { id: "radiologia", nome: "Radiologia", k: [] },
    { id: "dtm", nome: "DTM e dor orofacial", k: [] },
    { id: "pne", nome: "Pacientes com necessidades especiais", k: ["R", "GI", "SE", "X"] },
    { id: "sono", nome: "Odontologia do sono", k: [] },
  ];
  const espDe = (id) => ESPECIALIDADES.find((e) => e.id === id || e.nome === id) || null;
  /** O que a pessoa lança no odontograma: null = tudo (dono ou sem especialidade); Set = só essas chaves. */
  function areaDe(p) {
    if (!p || p.funcao !== "dent") return null;
    if (Array.isArray(p.pode) && p.pode.length) return new Set(p.pode); // o dono escolheu à mão
    const esp = (p.esp || []).map(espDe).filter(Boolean); if (!esp.length || esp.some((e) => e.id === "avaliador")) return null;
    return new Set(esp.flatMap((e) => e.k));
  }
  // R9.61: de quem é cada paciente. O que falta fazer na especialidade da pessoa põe o paciente no alto da lista dela.
  const SO = { implanto: /implante/i, endo: /endodont|canal|pulp/i, perio: /raspagem|periodont|gengiv/i, protese: /coroa|pr[oó]tese|faceta|onlay|inlay|protocolo/i, cirurgia: /exodont|extra[cç]|cirurg|enxerto/i, orto: /ortod|aparelho|alinhador/i, hof: /^hof|orofacial|toxina|preenchimento/i, dentistica: /restaura|faceta|clareamento/i, dtm: /bruxismo|dtm/i, estomato: /bi[oó]psia/i };
  /** null = não é dele; { t } = é dele, e t diz o que está esperando por ele (ou ""). */
  function pacienteDe(eu, pac, its, ags) {
    const falta = (its || []).filter((i) => i.status !== "feito"), esp = eu.esp || [], deE = (i) => (/^aval-/.test(i.c || "") ? i.c.slice(5) : ""), av = falta.find((i) => deE(i) && (i.para ? i.para === eu.id : esp.includes(deE(i)))), x = av || falta.find((i) => !deE(i) && esp.some((e) => SO[e] && SO[e].test(i.nome + " " + (i.cat || ""))));
    if (x) return { t: x.nome }; if (esp.includes("odontoped") && pac.tipo === "infantil") return { t: "" };
    return pac.por === eu.id || (its || []).some((i) => i.por === eu.id || i.fez === eu.id) || (ags || []).some((a) => a.dent === eu.id) ? { t: "" } : null;
  }
  // R9.86: quem pode fazer cada procedimento, para a Agenda só mostrar os dentistas habilitados. A categoria da tabela decide; o nome acrescenta quem também faz.
  const FAZ = { cirurgia: ["cirurgia"], dentistica: ["dentistica"], estetica: ["dentistica"], endodontia: ["endo"], implantodontia: ["implanto"], odontopediatria: ["odontoped"], ortodontia: ["orto"], periodontia: ["perio"], protese: ["protese"], "dtm e dor orofacial": ["dtm"], "harmonizacao orofacial": ["hof"], hof: ["hof"], sedacao: ["cirurgia", "pne"] };
  const TAMBEM = [[/implant/, ["implanto"]], [/coroa|protese|trabalho protetic|protocolo|ponte|onlay|inlay|pino|nucleo|endocrown/, ["protese"]], [/enxerto|regenera|fibrina|seio maxilar|alveoloplastia|preservacao de alveolo/, ["cirurgia", "implanto", "perio"]], [/gengiv|raspagem|recobrimento|frenec|aumento de coroa/, ["perio"]], [/frenec|ulec|exodont|biops/, ["cirurgia"]], [/exodontia.*deciduo|dentes? deciduo/, ["odontoped"]],
    [/faceta|lente|restaura|clareamento|diastema/, ["dentistica"]], [/faceta|lente/, ["protese"]], [/endodont|canal|pulp|apic/, ["endo"]], [/biops/, ["estomato"]], [/ronco|apneia/, ["sono"]], [/placa.*(bruxismo|estabiliz)|oclusal|temporomandib/, ["dtm", "protese"]], [/braquete|ancoragem|tracionamento/, ["orto"]], [/toxina|hialuronico|bichectomia/, ["hof"]]];
  /** null = qualquer dentista faz (consulta, prevenção, urgência, radiografia). Senão, as especialidades habilitadas. */
  function quemFaz(i) {
    const c = root.SMProc && i.c ? root.SMProc.porCodigo(i.c) : null, l = FAZ[semAc((c && c.cat) || i.cat)], n = semAc(i.nome); if (!l && !/^clinico geral$/.test(semAc(i.cat))) return null;
    const mais = l === FAZ.hof || l === FAZ["harmonizacao orofacial"] ? [] : TAMBEM.filter(([r]) => r.test(n)).flatMap((x) => x[1]); return l || mais.length ? [...new Set((l || []).concat(mais))] : null;
  }
  /** A pessoa pode fazer este procedimento? Clínica geral faz tudo; sem especialidade marcada, não dá para saber: aparece. Avaliação com especialista é só com ele. */
  function podeFazer(p, i) {
    const esp = (p && p.esp) || [], av = /^aval-(.+)$/.exec(i.c || ""); if (!esp.length || (i.para && i.para === p.id)) return true;
    if (av) return esp.includes(av[1]) || (av[1] === "avaliador" && esp.includes("geral")); if (esp.includes("geral")) return true;
    const q = quemFaz(i); return q ? q.some((e) => esp.includes(e)) : esp.some((e) => e !== "avaliador");
  }
  const get = async (k) => { try { return (await chrome.storage.local.get(k))[k]; } catch (e) { return undefined; } };
  async function atual() { const p = (await get("pd.plano")) || null; return p && PLANOS.find((x) => x.id === p.id) ? p : null; }
  async function escolher(id) { const p = (await atual()) || {}; const novo = { id, inicio: p.inicio || Date.now() }; try { await chrome.storage.local.set({ "pd.plano": novo }); } catch (e) { /* fora da extensão */ } return novo; }
  const diasRestantes = (p, agora) => (p && p.inicio ? Math.max(0, DIAS_GRATIS - Math.floor(((agora || Date.now()) - p.inicio) / 864e5)) : DIAS_GRATIS);
  const planoDe = (id) => PLANOS.find((x) => x.id === id) || null;
  /** Pessoa da equipe que está usando agora (localStorage "pd.usuario"); null = o dono. */
  async function quemUsa() {
    let id = ""; try { id = localStorage.getItem("pd.usuario") || ""; } catch (e) { id = ""; }
    if (!id) return null; const eq = (await get("pd.equipe")) || {};
    return (eq.pessoas || []).find((x) => x.id === id) || null;
  }
  // R9.12: atalhos do lançamento (o que fica na tela principal do odontograma): cada pessoa escolhe e ordena os dela (chave com o id de quem usa);
  // sem escolha, o padrão vem da especialidade. "dente" = procedimentos no dente; "extra" = sem dente (raspagem, PPR e PT ficam para todos).
  const ATALHOS = {
    dente: { base: ["R", "C", "E", "T", "I", "X", "F"], esp: { endo: ["E", "T", "R", "CAP"], implanto: ["I", "X", "ENX"], odontoped: ["R", "GI", "SE", "X", "CAP"], protese: ["C", "F", "I"], dentistica: ["R", "F", "GI", "CDV"], perio: ["GP", "GE", "R"], cirurgia: ["X", "I", "ENX"] } },
    extra: { base: ["RASP", "PPR", "PT", "CLAR", "FL"], esp: { orto: ["ORTO"], protese: ["PB", "PR"], implanto: ["PR"], perio: ["GP", "GE"], dtm: ["PB"], geral: ["PB"] } },
  };
  const semAc = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  /** Especialidades de quem está usando: a pessoa da equipe (dentista) ou, no administrador, o texto do perfil. */
  async function espAtual() {
    const p = await quemUsa(); if (p) return p.funcao === "dent" ? (p.esp || []).slice() : [];
    const t = semAc(((await get("perfil")) || {}).especialidade); if (!t) return [];
    return ESPECIALIDADES.filter((e) => { const w = semAc(e.nome).split(/[ (]/)[0]; return w.length > 3 && t.includes(w.slice(0, 6)); }).map((e) => e.id);
  }
  const lsGet = (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  const atalhos = {
    padrao(tipo, esp) {
      const A = ATALHOS[tipo], ex = (esp || []).filter((e) => A.esp[e]).flatMap((e) => A.esp[e]);
      return [...new Set(tipo === "dente" ? (ex.length ? ex : A.base) : A.base.concat(ex))];
    },
    chave(tipo) { const u = lsGet("pd.usuario"); return (tipo === "dente" ? "pd.lancFav" : "pd.extrasFav") + (u ? "." + u : ""); },
    tem: (tipo) => !!lsGet(atalhos.chave(tipo)),
    ler(tipo, esp) { const v = lsGet(atalhos.chave(tipo)); return v ? v.split(",").filter(Boolean) : atalhos.padrao(tipo, esp); },
    // R9.55: a escolha também fica em "proc.atalhos.<tipo>.<quem>", que vai para os outros aparelhos; o localStorage é só a cópia rápida deste
    longe: (tipo) => "proc.atalhos." + tipo + "." + (lsGet("pd.usuario") || "dono"),
    async gravar(tipo, lista) { try { if (lista) localStorage.setItem(atalhos.chave(tipo), lista.join(",")); else localStorage.removeItem(atalhos.chave(tipo)); await chrome.storage.local.set({ [atalhos.longe(tipo)]: lista || [] }); } catch (e) { /* sem storage */ } },
    async carregar() { try { for (const tipo of ["dente", "extra"]) { const k = atalhos.longe(tipo), v = (await chrome.storage.local.get(k))[k], c = atalhos.chave(tipo), aqui = lsGet(c); if (Array.isArray(v)) { if (v.length) localStorage.setItem(c, v.join(",")); else localStorage.removeItem(c); } else if (aqui) await chrome.storage.local.set({ [k]: aqui.split(",").filter(Boolean) }); } } catch (e) { /* sem storage */ } },
  };
  const brl = (v) => "R$ " + (Number.isInteger(v) ? v.toLocaleString("pt-BR") : v.toFixed(2).replace(".", ","));
  // R9.10: senha de cada pessoa (qualquer texto, não só 4 números). Guardada como SHA-256 com sal ("s1:sal:hash"), nunca o texto;
  // senhas antigas de 4 números (texto puro) continuam valendo até a pessoa trocar.
  const hex = (b) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
  async function hashSenha(v, sal) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sal + ":" + v))); }
  const senha = {
    async gerar(v) { v = String(v || ""); if (!v) return ""; const sal = hex(crypto.getRandomValues(new Uint8Array(8))); return "s1:" + sal + ":" + (await hashSenha(v, sal)); },
    async conferir(v, guardada) { if (!guardada) return true; const g = String(guardada); if (!g.startsWith("s1:")) return String(v || "") === g; const [, sal, h] = g.split(":"); return (await hashSenha(String(v || ""), sal)) === h; },
    tem: (g) => !!g,
  };

  // ---------------------------------------------------------------- R9.08: situação do plano, selo, painel e agradecimento
  // R9.84: os mesmos desenhos da página do colaborador
  const DIA = 864e5, selo = (id, cls) => `<span class="pp-selo${cls ? " " + cls : ""}" aria-hidden="true"><img src="assets/landing/plano-${planoDe(id) ? id : "solo"}.svg" alt=""></span>`;
  // R9.78: p.teste vem do servidor (assinatura.js): "novo" = a data do servidor é que vale; "falta" = ainda não começou; sem nada = conta de antes, 30 dias do 1º uso
  /** { fase: "teste" | "ativo" | "fim", dias, plano, ate } — teste: 30 dias do 1º uso; ativo: assinatura paga até "ate". */
  async function status(agora) {
    agora = agora || Date.now(); const p = (await get("pd.plano")) || {}, ini = Number(await get("pd.teste.inicio")) || p.inicio || agora;
    const plano = planoDe(p.id) || null, a = p.assinado;
    const cobra = p.cartao && p.cartao.ativa ? new Date(p.cartao.dia + "T12:00:00").getTime() : 0; // R9.82: o dia do cartão; "ate" tem 3 dias de folga
    if (a && a.ate > agora) return { fase: "ativo", cobra, dias: Math.max(1, Math.ceil(((cobra || a.ate) - agora) / DIA)), plano: planoDe(a.id || p.id) || plano || PLANOS[0], ate: a.ate, ciclo: a.ciclo, vitalicio: !!a.vitalicio };
    const dias = Math.max(0, p.teste ? 0 : DIAS_GRATIS - Math.floor((agora - ini) / DIA), Math.ceil(((p.gratisAte || 0) - agora) / DIA)); // R9.49: ou o tempo grátis que o Prontudoc deu
    const escolha = planoDe(p.escolha); // R9.92: tocou em Assinar e ainda não pagou
    return dias > 0 ? { fase: "teste", dias, plano, novo: !!p.teste, escolha } : { fase: "fim", dias: 0, plano, falta: p.teste === "falta", escolha };
  }
  // só para teste e demonstração: a assinatura de verdade vem do servidor (assinatura.js)
  async function assinar(id, ciclo) {
    const p = (await get("pd.plano")) || {}, agora = Date.now(), ate = agora + (ciclo === "ano" ? 365 : 30) * DIA;
    const novo = Object.assign({}, p, { id, inicio: p.inicio || agora, assinado: { id, ciclo: ciclo === "ano" ? "ano" : "mes", desde: agora, ate }, celebrar: true });
    try { await chrome.storage.local.set({ "pd.plano": novo }); } catch (e) { /* fora da extensão */ } return novo;
  }
  const dataBR = (t) => new Date(t).toLocaleDateString("pt-BR");
  const frase = (st) => (st.escolha ? `Plano ${st.escolha.nome} escolhido. ` : "") + situacao(st);
  const situacao = (st) => st.vitalicio ? `Plano ${st.plano.nome} vitalício, sem mensalidade` : st.fase === "ativo" ? `Plano ${st.plano.nome} ativo · ${st.cobra ? "renova em" : "até"} ${dataBR(st.cobra || st.ate)} (${st.dias === 1 ? "1 dia" : st.dias + " dias"})`
    : st.fase === "teste" && st.novo ? (st.dias === 1 ? "Teste grátis do plano Clínica: último dia" : `Teste grátis do plano Clínica: faltam ${st.dias} dias`) : st.falta ? "O teste grátis ainda não começou" : st.fase === "teste" ? (st.dias === 1 ? "Teste grátis: último dia" : `Teste grátis: faltam ${st.dias} dias`) : "O teste grátis terminou";
  const CSS = `.pp-selo{display:inline-grid;place-items:center;width:22px;height:22px;flex:none}
.pp-selo{width:24px;height:24px}.pp-selo img{width:100%;height:100%;display:block;object-fit:contain}.pp-h .pp-selo{width:44px;height:44px}.pp-card .pp-selo{width:34px;height:34px}.pp-obox .pp-selo{padding:18px;box-sizing:border-box;border-radius:50%;background:#fff}
.pp-seg{display:grid;grid-template-columns:repeat(2,1fr);width:min(340px,100%);margin:0 auto 18px;box-sizing:border-box;gap:4px;padding:4px;border-radius:99px;background:var(--surface-2,#f6f8f9)}.pp-seg button{min-width:0;height:38px;padding:0 6px;border:0;border-radius:99px;background:none;color:var(--text-2,#4c5a66);font:600 12.5px/1 var(--sans,inherit);cursor:pointer}.pp-seg button[aria-pressed=true]{background:var(--surface,#fff);color:var(--text,#16202a);box-shadow:0 1px 4px rgba(20,40,60,.14)}.pp-card .pp-ac{display:grid;grid-template-columns:1fr 1.7fr}.pp-card .pp-ac .pp-btn{padding:0 8px}.pp-card .pp-e{color:var(--danger,#b3261e)}.pp-btn[hidden],.pp-cards[hidden]{display:none}
.pp-selo.pp-big{width:104px;height:104px}
.pp-chip{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 12px 0 6px;border-radius:999px;border:1px solid var(--line,#dde3e6);background:var(--surface,#fff);color:var(--text,#16202a);font:600 12.5px/1 var(--sans,inherit);cursor:pointer;white-space:nowrap}
.pp-chip.teste{padding-left:12px}.pp-chip.fim5{border-color:#E2B24A;background:#FFF8E6;color:#7A5410}
.pp-chip.pp-c-equipe{border-color:color-mix(in srgb,#2BA6C9 55%,transparent)}
.pp-bg{position:fixed;inset:0;z-index:2147483000;background:rgba(10,20,26,.42);display:grid;place-items:center;padding:16px;animation:ppIn .18s ease}
.pp-box{width:min(980px,100%);box-sizing:border-box;max-height:calc(100dvh - 32px);overflow:auto;background:var(--surface,#fff);color:var(--text,#16202a);border-radius:34px;box-shadow:0 40px 100px rgba(20,24,60,.28);padding:26px;font-family:var(--sans,inherit)}
.pp-h{display:flex;align-items:center;gap:12px;margin-bottom:14px}.pp-h b{font-size:19px}.pp-h small{display:block;color:var(--text-2,#4c5a66);font-size:13px;margin-top:3px}.pp-x{margin-left:auto;width:36px;height:36px;border-radius:50%;border:1px solid var(--line,#dde3e6);background:none;color:inherit;font-size:18px;cursor:pointer}
.pp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.pp-card{position:relative;display:flex;flex-direction:column;gap:8px;padding:22px 20px 18px;border:1px solid var(--line,#dde3e6);border-radius:28px;background:var(--surface,#fff)}
.pp-card .t{display:flex;align-items:center;gap:10px;font-weight:600;font-size:18px}.pp-card .v{margin:4px 0 6px;font-size:25px;font-weight:700;letter-spacing:-.02em}.pp-card .v em{display:block;min-height:17px;margin-top:4px;font:500 12.5px/1.35 var(--sans,inherit);letter-spacing:0;color:var(--text-2,#4c5a66)}.pp-card .v small{font-size:12px;font-weight:600;color:var(--text-2,#4c5a66)}
.pp-card>p{margin:0;font-size:13.5px;color:var(--text-2,#4c5a66);line-height:1.4}.pp-card ul{margin:0;padding:0;list-style:none;font-size:13.5px;line-height:1.4;flex:1}.pp-card li,.pp-res li{position:relative;padding:5px 0 5px 24px}.pp-card li::before,.pp-res li::before{content:"";position:absolute;left:4px;top:9px;width:5px;height:9px;border:solid #7A5FD6;border-width:0 2px 2px 0;transform:rotate(45deg)}
.pp-mais{margin-top:8px;font-size:13.5px;font-weight:600}
.pp-card.dest{border-color:transparent;background:radial-gradient(80% 70% at 0% 0%,rgba(150,205,255,.5),transparent 70%),radial-gradient(70% 70% at 100% 0%,rgba(196,170,255,.48),transparent 70%),radial-gradient(80% 70% at 100% 100%,rgba(255,196,170,.45),transparent 70%),radial-gradient(70% 60% at 0% 100%,rgba(170,240,215,.4),transparent 70%),var(--surface,#fff)}
.pp-todos{margin:12px 0 0;padding:10px 12px;border-radius:14px;background:var(--surface-2,#f6f8f9);font-size:12.5px;line-height:1.5;color:var(--text-2,#4c5a66)}.pp-todos b{color:var(--text,#16202a)}
.pp-card .tag{position:absolute;top:10px;right:10px;font:700 10.5px/1 var(--sans,inherit);padding:4px 8px;border-radius:99px;background:color-mix(in srgb,var(--surface,#fff) 72%,transparent);color:var(--text,#16202a)}
.pp-bg{--pp:#1D1D1F;--pp-t:#fff}[data-theme="dark"] .pp-bg{--pp:#F5F5F7;--pp-t:#1D1D1F}
.pp-btn{height:46px;border-radius:99px;border:0;background:var(--pp,#1D1D1F);color:var(--pp-t,#fff);font:700 13.5px/1 var(--sans,inherit);cursor:pointer;text-decoration:none;display:grid;place-items:center}.pp-btn.gh{background:color-mix(in srgb,var(--text,#16202a) 7%,transparent);color:var(--text,#16202a)}
.pp-cartao{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin:0 0 14px;padding:14px 16px;border-radius:18px;background:var(--surface-2,#f6f8f9)}.pp-cartao>div:first-child{flex:1 1 190px;min-width:0}.pp-cartao b{display:block;font-size:15px}.pp-cartao small{display:block;margin-top:3px;color:var(--text-2,#4c5a66);font-size:13px;line-height:1.4}.pp-cartao .pp-btn{padding:0 16px;white-space:nowrap}.pp-ac{display:flex;flex-wrap:wrap;gap:8px}
.pp-pg{display:grid;grid-template-columns:minmax(0,.86fr) minmax(0,1fr);gap:26px;align-items:stretch}.pp-pg b,.pp-pg h2{font-weight:600}
.pp-res{display:flex;flex-direction:column;gap:6px;padding:28px 26px;border-radius:28px;background:radial-gradient(80% 70% at 0% 0%,rgba(150,205,255,.5),transparent 70%),radial-gradient(70% 70% at 100% 0%,rgba(196,170,255,.48),transparent 70%),radial-gradient(80% 70% at 100% 100%,rgba(255,196,170,.45),transparent 70%),radial-gradient(70% 60% at 0% 100%,rgba(170,240,215,.4),transparent 70%),var(--surface-2,#f6f8f9)}.pp-res .pp-selo{width:46px;height:46px}.pp-res h2{margin:10px 0 0;font-size:26px;line-height:1.15;letter-spacing:-.02em}.pp-res p{margin:0;font-size:14px;line-height:1.45;color:var(--text-2,#4c5a66)}.pp-res ul{margin:14px 0 0;padding:0;list-style:none;font-size:14px;line-height:1.4}
.pp-fz{display:flex;flex-direction:column;gap:10px;min-width:0}.pp-op{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;min-height:68px;padding:10px 16px;border:1px solid var(--line,#dde3e6);border-radius:22px;background:var(--surface,#fff);color:inherit;font:inherit;text-align:left;cursor:pointer}.pp-op::before{content:"";flex:none;width:18px;height:18px;box-sizing:border-box;border:1.5px solid var(--text-3,#9aa5ad);border-radius:50%}.pp-op[aria-checked=true]{border-color:var(--pp);box-shadow:0 0 0 1px var(--pp)}.pp-op[aria-checked=true]::before{border:5.5px solid var(--pp)}
.pp-op span{flex:1;min-width:0;font-size:15px;font-weight:600}.pp-op small{display:block;margin-top:2px;font-size:12.5px;font-weight:500;color:var(--text-2,#4c5a66)}.pp-op strong{font-size:16px;font-weight:700;text-align:right;white-space:nowrap}.pp-op strong small{font-weight:500}
.pp-hoje{margin:4px 0 0;padding:12px 16px;border-radius:18px;background:var(--surface-2,#f6f8f9);font-size:14px;line-height:1.5}.pp-fz .pp-btn{height:54px;font-size:16px;font-weight:600}.pp-fz .pp-btn:disabled{opacity:.6}.pp-pe{margin:0;text-align:center;font-size:12.5px;line-height:1.5;color:var(--text-2,#4c5a66)}.pp-e{margin:0;font-size:13.5px;line-height:1.45;color:var(--danger,#b3261e)}.pp-e:empty{display:none}
.pp-vol{display:grid;place-items:center;flex:none;width:36px;height:36px;padding:0;border:1px solid var(--line,#dde3e6);border-radius:50%;background:none;color:inherit;cursor:pointer}.pp-vol svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
[data-theme="dark"] .pp-bg .pp-selo img{filter:invert(1)}@media (min-width:761px) and (max-width:1020px){.pp-grid:not(.um)>.pp-card>p{min-height:2.8em}}@media (min-width:761px){.pp-grid.um .pp-card ul{columns:2;column-gap:24px}.pp-grid.um .pp-card li{break-inside:avoid}}.pp-fimp .pp-btn{flex:1 1 auto}.pp-card .pp-selo{width:40px;height:40px}.pp-card details{font-size:13.5px}.pp-card summary,.pp-lk{padding:9px 0;border:0;background:none;color:var(--text-2,#4c5a66);font:600 13px/1.3 var(--sans,inherit);cursor:pointer;list-style:none;text-align:left}.pp-card summary::-webkit-details-marker{display:none}.pp-card details[open] summary{display:none}
.pp-meu{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:6px 18px;padding:24px 26px;border-radius:28px;background:radial-gradient(80% 90% at 0% 0%,rgba(150,205,255,.5),transparent 70%),radial-gradient(70% 90% at 100% 0%,rgba(196,170,255,.48),transparent 70%),radial-gradient(80% 90% at 100% 100%,rgba(255,196,170,.45),transparent 70%),radial-gradient(70% 80% at 0% 100%,rgba(170,240,215,.4),transparent 70%),var(--surface,#fff)}.pp-meu .pp-selo{width:54px;height:54px}.pp-meu b{display:block;font-size:22px;font-weight:600;letter-spacing:-.02em}.pp-meu small{display:block;margin-top:4px;font-size:14px;line-height:1.45;color:var(--text-2,#4c5a66)}.pp-meu .pp-btn{padding:0 22px}
.pp-sub{margin:26px 4px 12px;font-size:17px;font-weight:600}.pp-grid.dois{grid-template-columns:repeat(2,minmax(0,1fr))}.pp-grid.um{grid-template-columns:minmax(0,1fr)}.pp-grid[hidden]{display:none}.pp-lk{display:block;margin:6px auto 0;padding:12px 16px;text-align:center;font-weight:500}.pp-fimp{margin-top:34px;padding-top:12px;border-top:1px solid var(--line,#dde3e6)}
.pp-nota{margin:12px 0 0;font-size:12px;color:var(--text-2,#4c5a66)}
.pp-obg{position:fixed;inset:0;z-index:2147483001;display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,rgba(20,146,168,.35),rgba(6,16,22,.72));animation:ppIn .25s ease}
.pp-obox{position:relative;text-align:center;color:#fff;padding:30px 26px;max-width:420px;font-family:var(--sans,inherit)}
.pp-obox:focus{outline:none}
.pp-obox .pp-selo{animation:ppPop .7s cubic-bezier(.34,1.56,.64,1) both}.pp-obox h2{margin:18px 0 6px;font-size:26px;animation:ppSobe .5s .25s both}.pp-obox p{margin:0 0 18px;opacity:.9;animation:ppSobe .5s .35s both}
.pp-obox .pp-btn{display:inline-grid;padding:0 26px;animation:ppSobe .5s .45s both}
.pp-conf{position:absolute;width:8px;height:14px;border-radius:2px;top:-10px;animation:ppCai 2.6s linear forwards}
@keyframes ppIn{from{opacity:0}}@keyframes ppPop{from{transform:scale(.3) rotate(-20deg);opacity:0}}@keyframes ppSobe{from{transform:translateY(12px);opacity:0}}
@keyframes ppCai{to{transform:translateY(110vh) rotate(720deg);opacity:.2}}
@media (max-width:760px){.pp-bg{padding:10px}.pp-box{max-height:calc(100dvh - 20px);padding:18px;border-radius:30px}.pp-grid,.pp-pg{grid-template-columns:minmax(0,1fr);gap:12px}.pp-card{padding:16px;border-radius:24px}.pp-card>.t{padding-right:92px}.pp-grid.dois,.pp-grid.um{grid-template-columns:minmax(0,1fr)}.pp-meu{grid-template-columns:auto minmax(0,1fr);padding:20px}.pp-meu .pp-btn{grid-column:1/-1;margin-top:8px}.pp-card:not(.pp-aberto){cursor:pointer}.pp-card:not(.pp-aberto)>:is(ul,details,.pp-mais,.pp-btn,.pp-ac,.pp-troca){display:none}.pp-card:not(.pp-aberto) .v{margin:0;font-size:20px}.pp-res{padding:18px}.pp-res ul{display:none}.pp-res h2{margin:0;font-size:21px}.pp-res{display:grid;grid-template-columns:auto 1fr;column-gap:14px;align-items:center}.pp-res .pp-selo{grid-row:1/3}}
`;
  function estilo() { if (typeof document === "undefined" || document.getElementById("ppCss")) return; const s = document.createElement("style"); s.id = "ppCss"; s.textContent = CSS; document.head.appendChild(s); }
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  /** Chip para a barra de cima: "Teste grátis: N dias" ou o selo + "Plano Clínica". Toque abre o painel. */
  async function chip() {
    estilo(); const st = await status(), b = h("button", "pp-chip"); b.type = "button"; b.id = "ppChip";
    if (st.fase === "ativo") { b.classList.add("pp-c-" + st.plano.id); b.innerHTML = selo(st.plano.id); b.append("Plano " + st.plano.nome); }
    else { b.classList.add("teste"); if (st.dias <= 5) b.classList.add("fim5"); b.textContent = st.fase === "fim" ? "Escolher plano" : st.dias === 1 ? "Teste grátis: último dia" : `Teste grátis: ${st.dias} dias`; }
    b.title = frase(st); b.onclick = painel; return b;
  }
  const diaDe = (d) => d.split("-").reverse().join("/");
  /** R9.93 · o fim da janela: "Cancelar plano" pergunta ali mesmo e para a renovação. O que já foi pago continua valendo. */
  function blocoCancelar(ca, pronto) {
    const b = h("div", "pp-fimp"), lk = h("button", "pp-lk", "Cancelar plano"); lk.type = "button"; b.append(lk);
    lk.onclick = () => {
      const q = h("div", "pp-cartao"), fr = h("div"), sim = h("button", "pp-btn gh", "Sim, cancelar"), nao = h("button", "pp-btn", "Continuar com o plano"), ac = h("div", "pp-ac"); sim.type = nao.type = "button"; ac.append(sim, nao); q.setAttribute("role", "group");
      fr.append(h("b", "", "Cancelar a renovação automática?"), h("small", "", ca.atrasada ? "Nada mais será cobrado no cartão." : ca.pago ? "Você usa até " + diaDe(ca.dia) + ", que já está pago. Depois, nada mais é cobrado." : "Você não paga nada e usa até " + diaDe(ca.dia) + ".")); q.append(fr, ac); b.replaceChildren(q); nao.onclick = () => { b.replaceChildren(lk); lk.focus(); }; nao.focus(); q.scrollIntoView({ block: "center" });
      sim.onclick = async () => { sim.disabled = nao.disabled = true; try { const r = await root.SMAssinatura.cartao({ acao: "cancelar" }); await chrome.storage.local.set({ "pd.plano": Object.assign({}, await get("pd.plano"), { cartao: r }) }); pronto(); } catch (e) { sim.disabled = nao.disabled = false; fr.lastChild.textContent = (e && e.message) || "Não deu certo agora. Tente de novo."; } };
    };
    return b;
  }
  /** R9.92 · o valor na hora, com o que o aparelho já sabe (teste, mês pago, desconto). O servidor confere por trás e é ele que manda no valor cobrado. */
  function previa(p, pl, st, agora = Date.now()) {
    const d = pl.desconto, x = d && Number(d.v) > 0 ? d : null, cent = (v) => Math.round(v * 100), menos = (v, m) => (!x ? v : Math.max(0, x.tipo === "pct" ? Math.round((cent(v) * (100 - x.v)) / 100) : cent(v) - cent(x.v) * m) / 100);
    const a = pl.assinado, ate = Math.max(pl.gratisAte || 0, st.fase === "ativo" && a && !a.vitalicio ? a.ate : 0, st.fase === "teste" ? agora + st.dias * DIA : 0), hoje = !(ate > agora), dia = new Date(hoje ? agora : ate).toLocaleDateString("sv"), vale = x && (!x.ate || x.ate >= new Date(dia + "T12:00:00").getTime());
    const base = pl.valor != null && st.plano && st.plano.id === p.id ? pl.valor : p.mes, valor = vale ? menos(base, 1) : base;
    return { valor, dia, hoje, ano: x && !x.ate ? menos(base === p.mes ? p.ano : base * 10, 12) : base === p.mes ? p.ano : base * 10, ...(vale && x.ate ? { depois: base, descontoAte: new Date(x.ate).toLocaleDateString("sv") } : {}) };
  }
  /** Na mesma janela: o plano de um lado, como pagar do outro e um botão só. O pagamento é na página do Asaas. */
  async function assinarNoCartao(bx, p, fecha, forma = "mes") {
    const S = root.SMAssinatura, pl = (await get("pd.plano")) || {}, st = await status(), resto = [...bx.children], tela = h("div"), hd = h("div", "pp-h"), pg = h("div", "pp-pg"), re = h("div", "pp-res"), f = h("form", "pp-fz"), ops = h("div", "pp-fz"), hj = h("p", "pp-hoje"), msg = h("p", "pp-e"), ir = h("button", "pp-btn", "Ir para o pagamento"), pe = h("p", "pp-pe");
    let r = previa(p, pl, st), quer = false;
    const vo = h("button", "pp-vol"), x = h("button", "pp-x", "×"), tt = h("div"); vo.type = x.type = "button"; vo.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg>'; vo.setAttribute("aria-label", "Voltar"); x.setAttribute("aria-label", "Fechar"); x.onclick = fecha; vo.onclick = () => { tela.replaceWith(...resto); bx.scrollTop = 0; };
    tt.append(h("b", "", "Assinar")); hd.append(vo, tt, x); re.innerHTML = selo(p.id); const ul = h("ul"); for (const i of p.tem.slice(0, 5)) ul.appendChild(h("li", "", i)); re.append(h("h2", "", "Plano " + p.nome), h("p", "", p.para), ul);
    ops.setAttribute("role", "radiogroup"); ops.setAttribute("aria-label", "Como pagar"); f.noValidate = true; ir.type = "submit"; msg.setAttribute("role", "alert"); hj.setAttribute("aria-live", "polite");
    const op = {}; for (const [k, t] of [["mes", "Mensal"], ["ano", "Anual no cartão"], ["pix", "Anual no Pix"]]) { const b = h("button", "pp-op"), l = h("span", "", t), v = h("strong"); b.type = "button"; b.setAttribute("role", "radio"); l.append(h("small")); b.append(l, v); b.onclick = () => { forma = k; pinta(); }; op[k] = b; ops.append(b); }
    const pinta = () => {
      const poe = (k, sub, v, dep) => { const b = op[k]; b.setAttribute("aria-checked", String(k === forma)); b.querySelector("span small").textContent = sub; b.querySelector("strong").replaceChildren(v, ...(dep ? [h("small", "", dep)] : [])); };
      poe("mes", "No cartão. Cancele quando quiser.", brl(r.valor), "por mês"); poe("ano", "2 meses grátis", "12x " + brl(Math.ceil((r.ano * 100) / 12) / 100), brl(r.ano) + " no total"); poe("pix", "2 meses grátis", brl(r.ano), "uma vez");
      const dia = r.dia.split("-").reverse().join("/");
      hj.textContent = quer ? "As assinaturas abrem no lançamento. Toque em Quero assinar e a nossa equipe avisa você. O seu acesso continua igual." : forma !== "mes" ? (r.hoje ? "Você paga hoje e usa por um ano. Não renova sozinho." : "Você paga hoje. O ano começa em " + dia + ", quando acaba o que você já tem.") : r.hoje ? "Hoje: " + brl(r.valor) + ". Depois, todo mês, até você cancelar." : "Hoje: R$ 0. A primeira cobrança é em " + dia + ".";
      if (!quer && forma === "mes" && r.depois) hj.append(" ", h("span", "", "Depois de " + r.descontoAte.split("-").reverse().join("/") + ": " + brl(r.depois) + " por mês."));
      ir.textContent = quer ? "Quero assinar" : "Ir para o pagamento"; pe.textContent = quer ? "" : "Pagamento seguro pelo Asaas. O Prontudoc não vê o número do cartão."; ops.hidden = quer;
    };
    f.append(ops, hj, msg, ir, pe); pg.append(re, f); tela.append(hd, pg); bx.replaceChildren(tela); bx.scrollTop = 0; pinta(); vo.focus();
    try { await chrome.storage.local.set({ "pd.plano": Object.assign({}, await get("pd.plano"), { escolha: p.id }) }); } catch (e) { /* fora da extensão */ }
    const ja = async () => { await S.sincronizar(true).catch(() => {}); if (!bx.isConnected) return; fecha(); painel(); };
    /** Troca o valor da tela pelo do servidor. true = mudou */
    const doServidor = (y) => { const n = Object.assign({}, r, { valor: forma === "mes" || y.st === "dados" ? y.valor : r.valor, dia: y.dia, hoje: y.hoje, ano: y.ano || (forma !== "mes" ? y.valor : r.ano) }); if (y.st === "dados") { delete n.depois; delete n.descontoAte; if (y.depois) Object.assign(n, { depois: y.depois, descontoAte: y.descontoAte }); } const mudou = n.valor !== r.valor || n.ano !== r.ano || n.hoje !== r.hoje; r = n; pinta(); return mudou; };
    S.cartao({ acao: "assinar", plano: p.id }).then((y) => { if (!tela.isConnected || ir.disabled || !f.contains(ir)) return; if (y.ativa || y.anual) return ja(); if (!y.ligado) { quer = true; return pinta(); } doServidor(y); }).catch(() => {});
    f.onsubmit = async (e) => {
      e.preventDefault(); if (ir.disabled) return; msg.textContent = ""; ir.disabled = true;
      if (quer) { try { await S.recado("Quero assinar o plano " + p.nome + "."); hj.textContent = "Pedido enviado. A nossa equipe vai chamar você."; ir.remove(); } catch (y) { ir.disabled = false; msg.textContent = (y && y.message) || "Não deu certo agora. Tente de novo."; } return; }
      // a aba abre já no toque: depois de esperar o servidor, o Safari bloqueia
      const w = root.open("", "_blank"); ir.textContent = "Abrindo o pagamento"; for (const b of ops.children) b.disabled = true; const solta = () => { ir.disabled = false; for (const b of ops.children) b.disabled = false; };
      try {
        const y = await S.cartao({ acao: "assinar", plano: p.id, forma, ir: true });
        if (y.ativa || y.anual) { if (w) w.close(); return ja(); } if (!y.ligado) { if (w) w.close(); quer = true; solta(); return pinta(); } if (y.st !== "ir") throw new Error(y.erro);
        if (doServidor(y)) { if (w) w.close(); solta(); msg.textContent = "O valor foi atualizado. Confira e toque de novo."; return; }
        const vai = h("a", "pp-btn", "Ir para o pagamento"); vai.href = y.link; vai.target = "_blank"; vai.rel = "noopener"; ir.replaceWith(vai); ops.remove(); hj.textContent = "O pagamento abre em outra aba."; S.espera(f, hj, vai, () => { fecha(); painel(); });
        if (w) { try { w.opener = null; w.location.replace(y.link); vai.onclick(); } catch (z) { w.close(); } }
      } catch (y) { if (w) w.close(); solta(); pinta(); msg.textContent = (y && y.message) || "Não deu certo agora. Tente de novo."; }
    };
  }
  /** R9.84 · trocar de plano com a assinatura ativa: mostra o novo valor e o dia, e confirma ali mesmo. */
  async function trocarPlano(b, p, fecha) {
    const S = root.SMAssinatura, txt = b.textContent, no = b.parentNode; b.disabled = true; const erro = (e) => { b.disabled = false; b.textContent = txt; no.querySelectorAll(".pp-e").forEach((x) => x.remove()); const m = h("p", "pp-e", (e && e.message) || "Não deu certo agora. Tente de novo."); m.setAttribute("role", "alert"); b.after(m); };
    try {
      const r = await S.cartao({ acao: "trocar", plano: p.id }); if (r.st !== "confirma") throw new Error(r.erro);
      const fr = h("p", "pp-troca", "O plano muda agora. A partir de " + S.diaBR(r.dia) + ", o cartão cobra " + brl(r.valor) + " por mês."), nao = h("button", "pp-btn gh", "Voltar"), ac = h("div", "pp-ac"); fr.setAttribute("role", "status"); nao.type = "button"; b.disabled = false; b.textContent = "Confirmar a troca"; b.before(fr); b.replaceWith(ac); ac.append(nao, b);
      nao.onclick = () => { fr.remove(); b.textContent = txt; ac.replaceWith(b); b.onclick = () => trocarPlano(b, p, fecha); };
      b.onclick = async () => { b.disabled = nao.disabled = true; try { await S.cartao({ acao: "trocar", plano: p.id, sim: true }); await S.sincronizar(true).catch(() => {}); fecha(); painel(); } catch (e) { nao.disabled = false; erro(e); b.textContent = "Confirmar a troca"; } };
    } catch (e) { erro(e); }
  }
  /** Janela do plano. Sem plano: os três para escolher. Com plano (R9.93): o que a pessoa tem, os que vêm acima e, lá embaixo, cancelar. o.cancelar = já abre na pergunta. */
  async function painel(o) {
    // R9.92: a assinatura mora na Central; nas telas de dentro dela, a janela abre na própria Central
    if (!root.SMAssinatura) { try { if (root.top !== root && root.top.SMAssinatura) return root.top.SMPlanos.painel(o); } catch (e) { /* outra origem */ } }
    estilo(); const st = await status(), pl = (await get("pd.plano")) || {}, ct = pl.cartao, ca = ct && ct.ativa ? ct : null, meu = ca ? planoDe(ca.plano) || planoDe("equipe") : st.fase === "ativo" ? st.plano : null;
    const bg = h("div", "pp-bg"), bx = h("div", "pp-box"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-modal", "true"); bx.setAttribute("aria-label", meu ? "Meu plano" : "Escolha o seu plano");
    const fecha = () => { bg.remove(); removeEventListener("keydown", esc); }, esc = (e) => { if (e.key === "Escape") fecha(); }, denovo = () => { fecha(); painel(); };
    const x = h("button", "pp-x", "×"), hd = h("div", "pp-h"), tx = h("div"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.onclick = fecha;
    tx.append(h("b", "", meu ? "Meu plano" : "Escolha o seu plano"), ...(meu ? [] : [h("small", "", situacao(st))])); hd.append(tx, x); bx.append(hd);
    const d = pl.desconto && (!pl.desconto.ate || pl.desconto.ate > Date.now()) ? pl.desconto : null; // R9.49
    if (d && !st.vitalicio) { const av = h("p", "pp-todos pp-desc"); av.append(h("b", "", "Você tem " + (d.tipo === "pct" ? String(d.v).replace(".", ",") + "%" : brl(d.v)) + " de desconto"), d.ate ? " até " + dataBR(d.ate) + "." : " no seu plano."); av.style.margin = "0 0 14px"; bx.append(av); }
    let ano = false; const precos = [], preco = () => { for (const [v, p] of precos) v.replaceChildren(brl(ano ? p.ano / 12 : p.mes), h("small", "", " /mês"), h("em", "", ano ? brl(p.ano) + " por ano, em até 12x" : "ou " + brl(p.ano / 12) + " por mês no anual")); };
    const abre = (p) => (!root.SMAssinatura ? root.open("gtos.html", "_blank") : assinarNoCartao(bx, p, fecha, ano ? "ano" : "mes"));
    const itens = (l) => { const u = h("ul"); for (const i of l) u.appendChild(h("li", "", i)); return u; };
    const grade = (l) => {
      const g = h("div", "pp-grid" + (l.length === 2 ? " dois" : l.length === 1 ? " um" : "")), dest = meu ? null : st.escolha ? st.escolha.id : "equipe";
      for (const p of l) {
        const forte = p.dest || l.length === 1, c = h("div", "pp-card pp-k-" + p.id + (forte ? " dest" : "") + (p.id === dest || l.length === 1 ? " pp-aberto" : "")), t = h("div", "t"), v = h("div", "v"), bt = h("button", "pp-btn" + (forte ? "" : " gh"), (meu ? "Mudar para o " : "Assinar o ") + p.nome), mais = h("details");
        t.innerHTML = selo(p.id); t.append(p.nome); precos.push([v, p]); bt.type = "button"; bt.onclick = () => (ca ? trocarPlano(bt, p, fecha) : abre(p)); mais.append(h("summary", "", "Ver tudo"), itens(p.tem.slice(4)));
        c.addEventListener("click", () => { for (const y of g.children) y.classList.toggle("pp-aberto", y === c); }); // no celular, só o plano tocado fica aberto
        if (st.escolha && !meu && p.id === st.escolha.id) c.append(h("span", "tag", "Sua escolha")); else if (p.dest && !meu) c.append(h("span", "tag", "Melhor escolha"));
        c.append(t, h("p", "", p.para), v, bt, h("b", "pp-mais", p.mais), itens(p.tem.slice(0, 4)), mais); g.append(c);
      }
      return g;
    };
    if (!meu) {
      const sg = h("div", "pp-seg"); sg.setAttribute("role", "group"); sg.setAttribute("aria-label", "Mensal ou anual");
      for (const [a, t] of [["0", "Mensal"], ["1", "Anual, 2 meses grátis"]]) { const b = h("button", "", t); b.type = "button"; b.setAttribute("aria-pressed", String(a === "0")); b.onclick = () => { ano = a === "1"; for (const y of sg.children) y.setAttribute("aria-pressed", String(y === b)); preco(); }; sg.append(b); }
      if (ct && ct.cancelada) bx.append(h("p", "pp-todos", "Assinatura cancelada. Nada mais será cobrado no cartão."));
      bx.append(sg, grade(PLANOS)); if (st.fase !== "ativo") bx.append(h("p", "pp-todos", "O WhatsApp que responde sozinho não entra no teste grátis. Ele começa com o plano Clínica ou Completo pago."));
    } else {
      const n = PLANOS.indexOf(meu), cima = st.vitalicio ? [] : PLANOS.slice(n + 1), baixo = st.vitalicio ? [] : PLANOS.slice(0, n), eu = h("div", "pp-meu"), f = h("div"), anual = !ca && st.ciclo === "ano";
      f.append(h("b", "", "Plano " + meu.nome), h("small", "", st.vitalicio ? "Vitalício, sem mensalidade." : ca ? (ca.atrasada ? "O cartão não passou. A cobrança de " + diaDe(ca.dia) + " ainda não foi paga." : (ca.pago ? "Renova sozinho em " : "Primeira cobrança em ") + diaDe(ca.dia) + ", " + brl(ca.valor) + " no cartão.") : anual ? "Ano pago até " + dataBR(st.ate) + ". Não renova sozinho." : "Renovação desligada. Você usa até " + dataBR(st.ate) + "."));
      eu.innerHTML = selo(meu.id); eu.append(f); if (!ca && !st.vitalicio && (!anual || st.dias <= 30)) { const b = h("button", "pp-btn", anual ? "Renovar" : "Ligar a renovação"); b.type = "button"; b.onclick = () => { ano = anual; abre(meu); }; eu.append(b); } bx.append(eu);
      if (cima.length) bx.append(h("p", "pp-sub", "Cresça quando quiser"), grade(cima));
      if (baixo.length) { const g = grade(baixo), lk = h("button", "pp-lk", "Ver planos menores"); g.hidden = true; lk.type = "button"; lk.onclick = () => { g.hidden = false; lk.remove(); g.scrollIntoView({ block: "center" }); }; bx.append(lk, g); }
    }
    bx.append(h("p", "pp-nota", AVISO), h("p", "pp-nota", "Ver, imprimir e exportar os seus prontuários é sempre liberado, com ou sem plano. Dúvidas: contato.prontudoc@gmail.com."));
    const fim = ca && blocoCancelar(ca, denovo); if (fim) bx.append(fim);
    preco(); bg.appendChild(bx); bg.onclick = (e) => { if (e.target === bg) fecha(); }; addEventListener("keydown", esc); document.body.appendChild(bg); x.focus(); if (fim && o && o.cancelar) fim.firstChild.click();
  }
  /** Agradecimento quando a assinatura entra (selo grande, confete curto). */
  async function celebrar() {
    estilo(); const st = await status(); if (st.fase !== "ativo") return;
    const bg = h("div", "pp-obg"), bx = h("div", "pp-obox"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-modal", "true");
    bx.innerHTML = selo(st.plano.id, "pp-big"); bx.append(h("h2", "", "Obrigado por confiar no Prontudoc!"), h("p", "", "O seu plano " + st.plano.nome + " está ativo. Bom trabalho e ótimos atendimentos."));
    const ok = h("button", "pp-btn", "Começar"); ok.type = "button"; bx.appendChild(ok);
    const cores = st.plano.id === "clinica" ? ["#E9C46A", "#F2D58A", "#fff", "#B8923A"] : ["#1BA3BA", "#7FD6E3", "#fff", "#2D7FD3"];
    for (let i = 0; i < 36; i++) { const c = h("i", "pp-conf"); c.style.left = Math.random() * 100 + "vw"; c.style.background = cores[i % cores.length]; c.style.animationDelay = Math.random() * 0.8 + "s"; c.style.animationDuration = 2 + Math.random() * 1.6 + "s"; bg.appendChild(c); }
    bg.appendChild(bx); bx.tabIndex = -1; document.body.appendChild(bg); bx.focus();
    ok.onclick = async () => { bg.remove(); try { const p = (await get("pd.plano")) || {}; delete p.celebrar; await chrome.storage.local.set({ "pd.plano": p }); } catch (e) { /* ok */ } };
  }
  const pronto = conferir().catch(() => {});
  try { chrome.storage.onChanged.addListener((c, a) => { if (a === "local" && (c["pd.plano"] || c["pd.teste.inicio"])) conferir().catch(() => {}); }); } catch (e) { /* fora da extensão */ }
  root.SMPlanos = { previa, atalhos, espAtual, senha, DIAS_GRATIS, PLANOS, AVISO, COMPARA, tem, pronto, ESPECIALIDADES, espDe, quemFaz, podeFazer, areaDe, pacienteDe, atual, escolher, diasRestantes, planoDe, quemUsa, brl, status, assinar, frase, selo, chip, painel, celebrar, estilo };
})(typeof globalThis !== "undefined" ? globalThis : this);

// Prontudoc R9.49 · contas do painel do dono, sem tela: situação de cada cliente, receita mensal, gastos do mês e divisão entre os sócios.
// Dinheiro sempre em centavos inteiros por dentro; datas "AAAA-MM-DD" e meses "AAAA-MM" em texto (comparam certo e não mudam com o fuso).
(function (root) {
  "use strict";
  const cts = (v) => Math.round((Number(v) || 0) * 100), p2 = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const mais = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return iso(x); };
  /** Soma meses sem pular: 31/01 + 1 mês = 28/02. */
  const maisMeses = (d, n) => { const [y, m, dia] = d.split("-").map(Number), a = new Date(y, m - 1 + n, 1, 12), fim = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate(); return iso(new Date(a.getFullYear(), a.getMonth(), Math.min(dia, fim), 12)); };
  const moverMes = (m, n) => maisMeses(m + "-01", n).slice(0, 7);
  const entreMeses = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
  const dias = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);

  const precoDe = (planos, id, ciclo) => { const p = (planos || []).find((x) => x.id === id); return p ? (ciclo === "ano" ? p.ano : p.mes) : 0; };
  const temDesconto = (a, hoje) => !!(a && a.desconto_tipo && Number(a.desconto) > 0 && (!a.desconto_ate || a.desconto_ate >= hoje));
  /** Valor da próxima cobrança (com desconto), no ciclo da assinatura. */
  function cobranca(a, planos, hoje) {
    if (!a || a.situacao === "vitalicio") return 0;
    const cheio = cts(a.valor != null && a.valor !== "" ? a.valor : precoDe(planos, a.plano, a.ciclo)); if (!temDesconto(a, a.ate > hoje ? a.ate : hoje)) return cheio / 100; // vale o desconto do dia da cobrança
    return Math.max(0, a.desconto_tipo === "pct" ? Math.round(cheio * (100 - Math.min(100, Number(a.desconto))) / 100) : cheio - cts(a.desconto)) / 100;
  }
  /** { s: vitalicio | ativo | vencido | teste | fim | cancelado, ate, dias } — "dias" até acabar (negativo = já passou). */
  function situacao(c, hoje) {
    const a = c.a || {}, d = (ate) => ({ ate, dias: ate ? dias(hoje, ate) : null });
    if (a.situacao === "vitalicio") return { s: "vitalicio", ate: null, dias: null };
    if (a.situacao === "cancelado") return Object.assign({ s: "cancelado" }, d(a.ate));
    if (a.situacao === "ativo") { const ate = a.gratis_ate && a.gratis_ate > (a.ate || "") ? a.gratis_ate : a.ate; return Object.assign({ s: ate && ate >= hoje ? "ativo" : "vencido" }, d(ate)); }
    const t = [a.gratis_ate, c.uso && c.uso.teste_ate, c.criado_em && mais(String(c.criado_em).slice(0, 10), 30)].filter(Boolean).sort().pop();
    return Object.assign({ s: t && t >= hoje ? "teste" : "fim" }, d(t));
  }
  /** Receita mensal prevista: só quem paga e está em dia; o anual conta 1/12. */
  function receitaMensal(clientes, planos, hoje) { return clientes.reduce((t, c) => { if (situacao(c, hoje).s !== "ativo") return t; const v = cts(cobranca(c.a, planos, hoje)); return t + (c.a.ciclo === "ano" ? Math.round(v / 12) : v); }, 0) / 100; }
  /** Como a clínica está: bem | atencao | parada | nova (ainda não abriu esta versão). */
  function saude(uso, hoje) {
    if (!uso || !uso.visto_em) return { n: "nova", t: "Sem dados de uso ainda" };
    const d = dias(String(uso.visto_em).slice(0, 10), hoje), q = Number(uso.consultas30) || 0;
    if (d > 14) return { n: "parada", t: "Não abre há " + d + " dias" };
    if (d > 5) return { n: "atencao", t: "Não abre há " + d + " dias" };
    return q < 5 ? { n: "atencao", t: q === 1 ? "Só 1 consulta em 30 dias" : "Só " + q + " consultas em 30 dias" } : { n: "bem", t: q + " consultas em 30 dias" };
  }
  // R9.50: e-mails prontos. O dono pode mudar assunto e texto (config.emails); {nome}, {clinica}, {data}, {valor} e {link} são trocados na hora.
  const FIMTX = "\n\nQualquer dúvida, é só responder este e-mail.\n\nEquipe Prontudoc";
  const EMAILS = [
    { id: "bem", nome: "Boas-vindas", assunto: "Bem-vindo ao Prontudoc", texto: "Olá, {nome}!\n\nSua conta está pronta e o teste do plano Clínica vai até {data}.\n\nPara começar, siga os Primeiros passos na tela Hoje: perfil, horários e o primeiro paciente.\n\nAbrir o Prontudoc: {link}" + FIMTX },
    { id: "t7", nome: "Falta 1 semana de teste", assunto: "Falta 1 semana do seu teste do Prontudoc", texto: "Olá, {nome}!\n\nO teste grátis do Prontudoc vai até {data}. Está dando para usar tudo o que você precisa?\n\nSe quiser, ajudamos a trazer os pacientes do sistema antigo ou a treinar a recepção." + FIMTX },
    { id: "t3", nome: "Faltam poucos dias de teste", assunto: "Seu teste do Prontudoc acaba em {data}", texto: "Olá, {nome}!\n\nO teste grátis acaba em {data}. Para continuar sem parar a agenda, escolha o plano em “Meu plano”, no menu do seu nome.\n\nOs seus pacientes continuam guardados.\n\nAbrir o Prontudoc: {link}" + FIMTX },
    { id: "ultimo", nome: "Último dia de teste", assunto: "Último dia do seu teste do Prontudoc", texto: "Olá, {nome}!\n\nO teste grátis do Prontudoc acaba em {data}. Responda este e-mail com o plano que você quer e deixamos tudo ligado.\n\nOs seus pacientes continuam guardados." + FIMTX },
    { id: "fim", nome: "O teste acabou", assunto: "Seus pacientes continuam guardados no Prontudoc", texto: "Olá, {nome}!\n\nO teste grátis acabou em {data}, mas nada foi apagado. Escolha um plano e siga de onde parou.\n\nFaltou alguma coisa para a sua clínica? Conte para nós: isso nos ajuda a melhorar." + FIMTX },
    { id: "vence", nome: "Plano perto de vencer", assunto: "Seu plano do Prontudoc vence em {data}", texto: "Olá, {nome}!\n\nO plano da {clinica} vence em {data}. O valor da próxima mensalidade é {valor}.\n\nResponda este e-mail para receber os dados do pagamento." + FIMTX },
    { id: "venceu", nome: "Pagamento em atraso", assunto: "O plano da {clinica} venceu", texto: "Olá, {nome}!\n\nO plano venceu em {data} e o pagamento de {valor} ainda não apareceu aqui. Se já pagou, mande o comprovante e liberamos na hora.\n\nOs seus pacientes continuam guardados." + FIMTX },
    { id: "volta", nome: "Parou de usar", assunto: "Sentimos sua falta no Prontudoc", texto: "Olá, {nome}!\n\nVimos que a {clinica} não abre o Prontudoc há alguns dias. Ficou alguma dúvida ou faltou alguma coisa?\n\nPodemos marcar 10 minutos para ajudar.\n\nAbrir o Prontudoc: {link}" + FIMTX },
    { id: "novidade", nome: "Novidade", assunto: "Novidade no Prontudoc", texto: "Olá, {nome}!\n\nTemos uma novidade no Prontudoc:\n\n\n\nAbrir o Prontudoc: {link}" + FIMTX },
  ];
  /** Troca {nome} e os outros; sem nome, "Olá, !" vira "Olá!". */
  const preencher = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => (v[k] == null ? m : v[k])).replace(/, !/g, "!");
  /** Qual e-mail faz sentido mandar hoje para esta clínica ("" = nenhum). Espera sit e saude prontos. */
  function emailDe(c, hoje) {
    const { s, dias: d } = c.sit;
    if (s === "teste") return d <= 1 ? "ultimo" : d <= 3 ? "t3" : d <= 7 ? "t7" : c.criado_em && dias(String(c.criado_em).slice(0, 10), hoje) <= 3 ? "bem" : c.saude.n === "parada" ? "volta" : "";
    if (s === "fim") return d >= -30 ? "fim" : ""; if (s === "vencido") return "venceu"; if (s === "ativo" && d <= 5) return "vence";
    return /ativo|vitalicio/.test(s) && c.saude.n === "parada" ? "volta" : "";
  }
  /** Quanto este gasto pesa no mês. Mensal: todo mês entre início e fim; anual: no mês do aniversário; parcelas: N meses seguidos. */
  function gastoNoMes(g, mes) {
    const ini = String(g.inicio).slice(0, 7), k = entreMeses(ini, mes); if (k < 0 || (g.fim && mes > String(g.fim).slice(0, 7))) return 0;
    const r = g.repete || "mes"; return (r === "mes" || (r === "uma" && k === 0) || (r === "ano" && k % 12 === 0) || (r === "parcelas" && k < Number(g.parcelas))) ? cts(g.valor) / 100 : 0;
  }
  /** Divide centavos pelos sócios: a sobra do arredondamento fica com quem tem a maior parte. */
  function dividir(total, socios) {
    const t = cts(total), l = socios.map((s) => ({ s, v: Math.trunc(t * (Number(s.pct) || 0) / 100) })); if (!l.length) return [];
    const maior = l.reduce((a, b) => (Number(b.s.pct) > Number(a.s.pct) ? b : a)); if (Math.round(socios.reduce((x, s) => x + (Number(s.pct) || 0), 0) * 100) === 10000) maior.v += t - l.reduce((x, y) => x + y.v, 0);
    return l.map((x) => ({ id: x.s.id, nome: x.s.nome, pct: Number(x.s.pct) || 0, valor: x.v / 100 }));
  }
  /** O mês fechado: recebido − imposto − gastos = lucro; o lucro menos a reserva é dividido. Prejuízo também se divide (sem reserva). */
  function mes(d, m) {
    const cfg = d.cfg || {}, rec = d.pagamentos.filter((p) => String(p.data).slice(0, 7) === m).reduce((t, p) => t + cts(p.valor), 0);
    const imposto = Math.round(rec * (Number(cfg.imposto) || 0) / 100), gastos = d.gastos.reduce((t, g) => t + cts(gastoNoMes(g, m)), 0), lucro = rec - imposto - gastos;
    const reserva = lucro > 0 ? Math.round(lucro * (Number(cfg.reserva) || 0) / 100) : 0, dv = lucro - reserva;
    return { mes: m, recebido: rec / 100, imposto: imposto / 100, gastos: gastos / 100, lucro: lucro / 100, reserva: reserva / 100, dividir: dv / 100, partes: dividir(dv / 100, cfg.socios || []) };
  }
  /** Saldo de cada sócio até o fim do mês: soma das partes de todos os meses menos o que já retirou.
   *  shortcut: usa a porcentagem de hoje para os meses antigos; se um dia a divisão mudar, guardar a porcentagem por mês. */
  function saldos(d, ate) {
    const ds = [...d.pagamentos.map((p) => p.data), ...d.gastos.map((g) => g.inicio), ...d.retiradas.map((r) => r.data)].map((x) => String(x).slice(0, 7)).sort(), out = {}; for (const s of (d.cfg || {}).socios || []) out[s.id] = 0;
    if (ds.length) for (let m = ds[0]; m <= ate; m = moverMes(m, 1)) for (const p of mes(d, m).partes) out[p.id] += cts(p.valor);
    for (const r of d.retiradas) if (r.socio in out && String(r.data).slice(0, 7) <= ate) out[r.socio] -= cts(r.valor);
    for (const k in out) out[k] /= 100; return out;
  }
  /** Junta o mesmo erro de várias clínicas numa linha só, o mais recente primeiro. */
  function juntarErros(l) {
    const m = new Map();
    for (const e of l) { const k = e.tipo === "relato" ? e.conta_id + e.marca : e.marca, x = m.get(k) || { marca: e.marca, tipo: e.tipo, msg: e.msg, pagina: e.pagina, n: 0, contas: [], versoes: new Set(), estado: "resolvido", primeiro: e.primeiro, ultimo: e.ultimo }; m.set(k, x);
      x.n += Number(e.n) || 1; x.contas.push(e.conta_id); if (e.versao) x.versoes.add(e.versao); if (e.ultimo > x.ultimo) x.ultimo = e.ultimo; if (e.primeiro < x.primeiro) x.primeiro = e.primeiro;
      if (e.estado === "novo" || (e.estado === "vendo" && x.estado !== "novo")) x.estado = e.estado; }
    return [...m.values()].map((x) => Object.assign(x, { versoes: [...x.versoes].sort() })).sort((a, b) => String(b.ultimo).localeCompare(String(a.ultimo)));
  }
  const API = { iso, mais, maisMeses, moverMes, entreMeses, dias, precoDe, temDesconto, cobranca, situacao, receitaMensal, saude, gastoNoMes, dividir, mes, saldos, juntarErros, EMAILS, preencher, emailDe };
  root.SMDonoCalc = API; if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof globalThis !== "undefined" ? globalThis : this);

/* Prontudoc (R8.86) — listas de escolha (<select>) com o visual do site, em vez da lista do Windows/Android.
   O <select> de verdade continua na página (guarda o valor, dispara input/change, funciona com formulários e testes);
   este script só troca a seta e abre um painel próprio no lugar da lista do sistema. Fica fora: select múltiplo,
   select com size > 1 e quem tiver a classe .no-sd. Campos de texto com sugestões (<input list>) também usam o painel:
   o atributo list vira data-sd-list, para o navegador não abrir a lista escura dele.
   R9.78: data, mês e hora também abrem o painel do Prontudoc (calendário). Em tela de toque o campo não recebe o dedo (pointer-events:none): o iPhone
   abria a lista dele junto com a nossa, e lá não adianta cancelar o mousedown. Quem acha o campo tocado é a posição do dedo (campoNoPonto). */
(function () {
  "use strict";
  if (window.SMSeletor) return;
  const SETA = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%233E7096' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;
  const CSS = `
select:not([multiple]):not([size]):not(.no-sd){-webkit-appearance:none!important;appearance:none!important;padding-right:30px!important;background-image:${SETA}!important;background-repeat:no-repeat!important;background-position:right 9px center!important;background-size:15px 15px!important;cursor:pointer}
input[data-sd-list]{padding-right:30px!important;background-image:${SETA}!important;background-repeat:no-repeat!important;background-position:right 9px center!important;background-size:15px 15px!important}
[data-theme="dark"] select:not([multiple]):not([size]):not(.no-sd),[data-theme="dark"] input[data-sd-list]{background-image:${SETA.replace(/%23\w{6}/, "%23AEB4BE")}!important}
select:not([multiple]):not([size]):not(.no-sd):disabled{cursor:not-allowed;opacity:.6}
.sd-pop{position:fixed;z-index:2147483000;min-width:160px;max-width:min(420px,calc(100vw - 16px));display:flex;flex-direction:column;background:var(--surface,#fff);color:var(--text,#18343A);border:1px solid var(--line,#D3E3E7);border-radius:14px;box-shadow:0 14px 38px rgba(16,40,44,.18),0 2px 6px rgba(16,40,44,.08);padding:6px;font:inherit;font-size:14px;animation:sdIn .14s cubic-bezier(.2,.8,.2,1);transform-origin:top center}
.sd-pop.cima{transform-origin:bottom center}
@keyframes sdIn{from{opacity:0;transform:scale(.97) translateY(-4px)}to{opacity:1;transform:none}}
.sd-busca{margin:0 0 6px;padding:8px 10px;border:1px solid var(--line,#D3E3E7);border-radius:10px;background:var(--surface-2,#F4F9FA);color:inherit;font:inherit;font-size:14px;outline:none;width:100%;box-sizing:border-box}
.sd-busca:focus{border-color:var(--pd,#3E7096);box-shadow:0 0 0 3px var(--pd-soft,rgba(62,112,150,.12))}
.sd-lista{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;outline:none}
.sd-op{display:flex;align-items:center;gap:8px;padding:9px 10px;border-radius:9px;cursor:pointer;line-height:1.25;user-select:none}
.sd-op .sd-ok{width:16px;flex:0 0 16px;opacity:0;color:var(--pd,#3E7096)}
.sd-op[aria-selected="true"] .sd-ok{opacity:1}
.sd-op[aria-selected="true"]{font-weight:600;color:var(--pd-text,#2C5674)}
.sd-op.ativo{background:var(--pd-soft,rgba(62,112,150,.12))}
.sd-op[aria-disabled="true"]{opacity:.45;cursor:default}
.sd-grupo{padding:8px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3,#58767C)}
.sd-pop.sd-lingua{padding:8px;border:0;border-radius:24px;font-size:15px}.sd-lingua .sd-op{padding:12px 14px;border-radius:16px}.sd-lingua .sd-op[aria-selected="true"]{background:linear-gradient(100deg,#DDEBFF,#E9E1FF 55%,#FFEDE2);color:#17181C}.sd-lingua .sd-op[aria-selected="true"] .sd-ok{color:#17181C}
html.sd-toque :is(select:not([multiple]):not([size]):not(.no-sd),input:is([type=date],[type=month],[type=time]):not(.no-sd)){pointer-events:none!important}
input:is([type=date],[type=month],[type=time])::-webkit-calendar-picker-indicator{display:none!important;-webkit-appearance:none}
input:is([type=date],[type=month],[type=time]){-webkit-appearance:none;appearance:none;box-sizing:border-box;min-width:0;max-width:100%} /* R9.87: no iPhone o campo do sistema tem largura própria e saía da tela */
input:is([type=date],[type=month],[type=time])::-webkit-date-and-time-value{margin:0;text-align:start}
[data-glass="intense"] .sd-pop{border-color:transparent;background:linear-gradient(165deg,rgba(255,255,255,.82),rgba(255,255,255,.66));-webkit-backdrop-filter:blur(8px) saturate(1.5);backdrop-filter:blur(8px) saturate(1.5);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.8),inset 1.5px 1.5px 1px -1px #fff,inset -1.5px -1.5px 1px -1px rgba(255,255,255,.9),0 0 0 .5px rgba(20,24,34,.12),0 22px 48px -18px rgba(20,24,34,.42)}
[data-theme="dark"][data-glass="intense"] .sd-pop{background:linear-gradient(165deg,rgba(70,72,82,.8),rgba(34,35,41,.74));box-shadow:inset 0 0 0 .5px rgba(255,255,255,.18),inset 1.5px 1.5px 1px -1px rgba(255,255,255,.5),0 22px 48px -18px rgba(0,0,0,.9)}
.sd-pop{border-radius:22px}.sd-op{border-radius:15px}
.sd-veu{position:fixed;inset:0;z-index:2147482990;background:rgba(24,28,38,.2);touch-action:none;animation:sdVeu .2s}@keyframes sdVeu{from{opacity:0}}
html[data-fosco="on"]:not(.pb-leve) .sd-veu{background:rgba(24,28,38,.07);-webkit-backdrop-filter:blur(6px)!important;backdrop-filter:blur(6px)!important} /* !important: o glass.css desliga tudo quando o Windows está sem transparência, e o dono quer o fundo desfocado também no PC */
[data-theme="dark"] .sd-veu.sd-veu{background:rgba(0,0,0,.36)}
html[data-fosco="on"]:not(.pb-leve) .sd-veu.dentro.dentro{background:transparent} /* sem emenda com o menu e o topo da Central, que só embaçam */
.sd-solto{box-sizing:border-box!important;position:fixed!important;inset:auto!important;z-index:2147483000!important;margin:0!important;left:var(--sx)!important;top:var(--sy)!important;max-height:calc(100dvh - var(--sy) - 12px);overflow:auto}
.sd-conf{position:fixed;inset:0;margin:auto;width:min(360px,calc(100vw - 40px));height:max-content;box-sizing:border-box;border:0;border-radius:30px;padding:24px 20px 18px;background:var(--surface,#fff);color:var(--text,#1D1D1F);box-shadow:0 30px 70px -20px rgba(0,0,0,.45);font:inherit;animation:sdIn .18s cubic-bezier(.2,.8,.2,1)}.sd-conf::backdrop{background:rgba(18,20,26,.32);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.sd-conf p{margin:0 4px 20px;font-size:16px;line-height:1.45;text-align:center;text-wrap:balance}.sd-conf div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.sd-conf button{appearance:none;min-height:48px;padding:8px 12px;border:0;border-radius:24px;background:color-mix(in srgb,var(--text,#1D1D1F) 9%,transparent);color:inherit;font:600 15px/1.2 inherit;font-family:inherit;cursor:pointer}.sd-conf button.s{background:var(--text,#1D1D1F);color:var(--surface,#fff)}.sd-conf button:focus-visible{outline:2px solid #6E8BFF;outline-offset:2px}
@media (prefers-reduced-transparency:reduce){[data-glass="intense"] .sd-pop{background:var(--surface,#fff)!important;-webkit-backdrop-filter:none;backdrop-filter:none}}
.sd-pop.sd-cal{box-sizing:border-box;width:308px;max-width:calc(100vw - 16px);padding:12px;-webkit-user-select:none;user-select:none}.sd-cal button{appearance:none;display:grid;place-items:center;min-width:0;height:40px;margin:0;padding:0;border:0;border-radius:20px;background:none;color:inherit;font:inherit;font-size:14.5px;font-variant-numeric:tabular-nums;cursor:pointer;touch-action:manipulation}
.sd-cal button:hover{background:color-mix(in srgb,currentColor 7%,transparent)}.sd-cal button:focus-visible{outline:2px solid currentColor;outline-offset:-2px}.sd-cal button:disabled{opacity:.28;cursor:default}
.sd-ch{display:grid;grid-template-columns:40px minmax(0,1fr) 40px;align-items:center;margin-bottom:6px}.sd-ch .sd-ti{font-size:15.5px;font-weight:650}.sd-ti::first-letter{text-transform:uppercase}.sd-ch svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sd-cg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:1px}.sd-cg.meses{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.sd-cg.meses button{height:48px}.sd-cg.meses button::first-letter{text-transform:uppercase}.sd-cg i{padding:6px 0;color:var(--text-2,#5A5F69);font-size:11.5px;font-style:normal;font-weight:600;text-align:center}
.sd-cal .hoje{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,currentColor 35%,transparent)}.sd-cal button[aria-pressed="true"]{background:var(--bt-c,var(--tx,#17181C));color:#fff;font-weight:650;box-shadow:none}
.sd-cp{display:flex;justify-content:space-between;margin-top:8px}.sd-cp button{padding:0 16px!important;font-weight:600!important}
.sd-hr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;height:264px}.sd-hr>div{display:grid;grid-auto-rows:44px;align-content:start;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;border-radius:16px;background:color-mix(in srgb,currentColor 5%,transparent)}.sd-hr button{height:44px;font-size:17px}
.sd-vazio{padding:10px;color:var(--text-3,#58767C)}
html[data-modo=toque] .sd-op{padding:12px 12px}
@media not all{.sd-pop{animation:none}}`;
  const st = document.createElement("style"); st.id = "sd-css"; st.textContent = CSS;
  (document.head || document.documentElement).appendChild(st);

  const OK = '<svg class="sd-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const serve = (el) => el && el.tagName === "SELECT" && !el.multiple && !(el.size > 1) && !el.classList.contains("no-sd") && !el.disabled;
  const ehData = (el) => !!el && el.tagName === "INPUT" && /^(date|month|time)$/.test(el.type) && !el.classList.contains("no-sd") && !el.disabled && !el.readOnly;
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), DEDO = IOS || matchMedia("(pointer:coarse)").matches;
  if (DEDO) document.documentElement.classList.add("sd-toque");
  const foco = (el) => { if (!DEDO) try { el.focus({ preventScroll: true }); } catch (e) { /* ok */ } }; // no celular, dar foco abriria o do sistema
  let aberto = null; // { sel, pop, lista, itens, ativo, busca }

  /** R9.86 · menu que abre de um botão: na frente de tudo, com o resto da tela desfocado e sem toque. Tocar fora só fecha. Devolve quem desfaz.
   *  O menu sai do lugar enquanto está aberto (barra presa e vidro o cobriam) e volta ao fechar. Dentro da Central, o que está em volta embaça junto (data-menu). */
  let apertado = false; for (const [n, v] of [["pointerdown", true], ["pointerup", false], ["pointercancel", false]]) document.addEventListener(n, () => { apertado = v; }, true);
  const noVeu = (t) => !!(t && t.closest && t.closest(".sd-veu"));
  function veu(pop, fecha) {
    const lar = casa(pop), v = document.createElement("div"), lugar = document.createComment("menu"), para = (e) => e.preventDefault();
    let quadro = null, fora = null; try { quadro = window.frameElement; fora = quadro && parent.document; } catch (e) { quadro = null; }
    v.className = "sd-veu" + (quadro ? " dentro" : ""); v.onclick = () => fecha(); for (const n of ["wheel", "touchmove"]) v.addEventListener(n, para, { passive: false });
    if (apertado) { v.style.pointerEvents = "none"; document.addEventListener("pointerup", () => setTimeout(() => { v.style.pointerEvents = ""; }, 0), { capture: true, once: true }); } // o clique que abriu ainda termina no botão dele
    if (pop.parentNode !== lar) { const r = pop.getBoundingClientRect(); pop.before(lugar); pop.style.setProperty("--sx", Math.max(8, Math.min(innerWidth - r.width - 8, r.left)) + "px"); pop.style.setProperty("--sy", Math.max(8, r.top) + "px"); pop.style.width = r.width + "px"; pop.classList.add("sd-solto"); }
    lar.append(v, pop); if (quadro) { quadro.setAttribute("data-menu", ""); fora.addEventListener("pointerdown", fecha, true); }
    const tira = () => {
      v.remove(); if (lugar.parentNode) { lugar.replaceWith(pop); pop.classList.remove("sd-solto"); pop.style.width = ""; }
      if (quadro) { fora.removeEventListener("pointerdown", fecha, true); quadro.toggleAttribute("data-menu", !!document.querySelector(".sd-veu")); } removeEventListener("pagehide", tira);
    };
    addEventListener("pagehide", tira); return tira;
  }

  function fechar(volta) {
    if (!aberto) return;
    const { sel, pop, tira } = aberto; aberto = null; if (tira) tira(); pop.remove();
    sel.removeAttribute("aria-expanded");
    if (volta) foco(sel);
  }
  function escolher(i) {
    if (!aberto) return;
    const { sel, itens } = aberto, it = itens[i]; if (!it || it.op.disabled) return;
    let mudou;
    if (sel.tagName === "INPUT") { mudou = sel.value !== it.op.value; sel.value = it.op.value; }
    else { mudou = sel.selectedIndex !== it.idx; sel.selectedIndex = it.idx; }
    fechar(true);
    if (mudou) { sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); }
  }
  function marcar(i, rola) {
    if (!aberto) return;
    const { itens } = aberto; const vis = itens.filter((x) => !x.el.hidden && !x.op.disabled); if (!vis.length) return;
    itens.forEach((x) => x.el.classList.remove("ativo"));
    const it = itens[i] && !itens[i].el.hidden ? itens[i] : vis[0];
    it.el.classList.add("ativo"); aberto.ativo = itens.indexOf(it);
    aberto.lista.setAttribute("aria-activedescendant", it.el.id);
    if (rola) it.el.scrollIntoView({ block: "nearest" });
  }
  function mover(d) {
    if (!aberto) return;
    const { itens } = aberto; const vis = itens.filter((x) => !x.el.hidden && !x.op.disabled); if (!vis.length) return;
    const atual = vis.indexOf(itens[aberto.ativo]);
    const prox = vis[Math.max(0, Math.min(vis.length - 1, atual < 0 ? 0 : atual + d))];
    marcar(itens.indexOf(prox), true);
  }
  function posiciona() {
    if (!aberto) return;
    const { sel, pop } = aberto, r = sel.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth;
    if (!r.width && !r.height && !aberto.cal) return fechar(false);
    if (aberto.cal) { // calendário: tamanho próprio, sempre inteiro na tela
      const a = aberto.ancora ? aberto.ancora.getBoundingClientRect() : r, w = pop.offsetWidth, h = pop.offsetHeight, y = a.bottom + 6 + h <= vh - 8 ? a.bottom + 6 : a.top - 6 - h >= 8 ? a.top - 6 - h : Math.max(8, (vh - h) / 2);
      pop.style.left = Math.max(8, Math.min(vw - w - 8, a.left)) + "px"; pop.style.top = Math.round(y) + "px"; return;
    }
    const baixo = vh - r.bottom - 10, cima = r.top - 10, emCima = baixo < 220 && cima > baixo;
    pop.classList.toggle("cima", emCima);
    pop.style.minWidth = Math.max(160, Math.round(r.width)) + "px";
    pop.style.maxHeight = Math.max(160, Math.min(360, emCima ? cima : baixo)) + "px";
    const w = pop.offsetWidth; pop.style.left = Math.max(8, Math.min(vw - w - 8, Math.round(r.left))) + "px";
    if (emCima) { pop.style.top = ""; pop.style.bottom = Math.round(vh - r.top + 4) + "px"; } else { pop.style.bottom = ""; pop.style.top = Math.round(r.bottom + 4) + "px"; }
  }
  const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  const opsDe = (sel) => {
    if (sel.tagName === "SELECT") return Array.from(sel.options);
    const dl = document.getElementById(sel.dataset.sdList || "");
    return dl ? Array.from(dl.querySelectorAll("option")).map((o) => ({ value: o.value, textContent: o.label || o.value, disabled: o.disabled, hidden: false, parentElement: null })) : [];
  };
  function abrir(sel, filtro) {
    const texto = sel.tagName === "INPUT";
    if (aberto && aberto.sel === sel && !texto) return fechar(true);
    fechar(false);
    const pop = document.createElement("div"); pop.className = "sd-pop" + (sel && sel.matches("[data-language-select]") ? " sd-lingua" : "");
    const lista = document.createElement("div"); lista.className = "sd-lista"; lista.setAttribute("role", "listbox"); lista.tabIndex = -1;
    const nome = sel.getAttribute("aria-label") || sel.title || (sel.labels && sel.labels[0] && sel.labels[0].textContent.trim()) || "";
    if (nome) lista.setAttribute("aria-label", nome);
    const itens = []; const uid = "sd" + Math.random().toString(36).slice(2, 7);
    let grupo = null;
    const q = texto && filtro ? norm(sel.value) : "";
    opsDe(sel).forEach((op, idx) => {
      if (op.hidden || (q && !norm(op.textContent).includes(q))) return;
      const g = op.parentElement && op.parentElement.tagName === "OPTGROUP" ? op.parentElement : null;
      if (g !== grupo) { grupo = g; if (g) { const h = document.createElement("div"); h.className = "sd-grupo"; h.textContent = g.label; h.setAttribute("role", "presentation"); lista.appendChild(h); } }
      const el = document.createElement("div"); el.className = "sd-op"; el.id = uid + "-" + idx; el.setAttribute("role", "option");
      el.setAttribute("aria-selected", String(texto ? op.value === sel.value : idx === sel.selectedIndex)); if (op.disabled) el.setAttribute("aria-disabled", "true");
      el.innerHTML = OK; const tx = document.createElement("span"); tx.textContent = op.textContent.trim() || "—"; el.appendChild(tx);
      const i = itens.length; itens.push({ op, idx, el, txt: norm(op.textContent) });
      el.addEventListener("pointermove", () => { if (!op.disabled && aberto && aberto.ativo !== i) marcar(i, false); });
      el.addEventListener("click", (e) => { e.preventDefault(); escolher(i); });
      lista.appendChild(el);
    });
    if (texto && !itens.length) return;
    let busca = null;
    if (!texto && itens.length > 10) {
      busca = document.createElement("input"); busca.type = "search"; busca.className = "sd-busca"; busca.placeholder = "Buscar…"; busca.setAttribute("aria-label", "Buscar na lista");
      busca.addEventListener("input", () => {
        const q = norm(busca.value); let n = 0;
        itens.forEach((x) => { x.el.hidden = !!q && !x.txt.includes(q); if (!x.el.hidden) n++; });
        lista.querySelectorAll(".sd-grupo").forEach((h) => { let p = h.nextElementSibling, vis = false; while (p && !p.classList.contains("sd-grupo")) { if (!p.hidden) vis = true; p = p.nextElementSibling; } h.hidden = !vis; });
        let v = lista.querySelector(".sd-vazio"); if (!n && !v) { v = document.createElement("div"); v.className = "sd-vazio"; v.textContent = "Nada encontrado"; lista.appendChild(v); } else if (n && v) v.remove();
        marcar(itens.findIndex((x) => !x.el.hidden && !x.op.disabled), true);
      });
      pop.appendChild(busca);
    }
    pop.appendChild(lista);
    pop.addEventListener("mousedown", (e) => { if (e.target !== busca) e.preventDefault(); }); // não tira o foco do campo
    casa(sel).appendChild(pop);
    aberto = { sel, pop, lista, itens, ativo: -1, busca, tira: texto ? null : veu(pop, () => fechar(false)) }; // quem está digitando com sugestões continua vendo a tela
    sel.setAttribute("aria-expanded", "true");
    posiciona();
    if (texto) { const j = itens.findIndex((x) => x.op.value === sel.value); if (j >= 0) marcar(j, true); else aberto.ativo = -1; }
    else marcar(Math.max(0, itens.findIndex((x) => x.idx === sel.selectedIndex)), true);
    if (busca && !matchMedia("(pointer:coarse)").matches) busca.focus({ preventScroll: true });
  }

  const casa = (el) => (el.closest && el.closest("dialog[open]")) || document.body; // dentro de uma janela, o painel nasce nela para não ficar atrás

  // ---- R9.78 · data, mês e hora
  const p2 = (n) => String(n).padStart(2, "0"), iso = (a, m, d) => a + "-" + p2(m + 1) + (d ? "-" + p2(d) : ""), SETAS = ["m15 5-7 7 7 7", "m9 5 7 7-7 7"];
  function abrirData(sel, ancora) {
    if (aberto && aberto.sel === sel) return fechar(true); fechar(false);
    const tipo = sel.type, pop = document.createElement("div"), lingua = document.documentElement.lang || "pt-BR", agora = new Date(), hoje = iso(agora.getFullYear(), agora.getMonth(), agora.getDate());
    pop.className = "sd-pop sd-cal"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", sel.getAttribute("aria-label") || (tipo === "time" ? "Escolher a hora" : "Escolher a data"));
    const base = /^\d{4}-\d{2}/.test(sel.value) ? sel.value : /^\d{4}-\d{2}/.test(sel.min) && sel.min.slice(0, 7) > hoje.slice(0, 7) ? sel.min : /^\d{4}-\d{2}/.test(sel.max) && sel.max.slice(0, 7) < hoje.slice(0, 7) ? sel.max : hoje;
    let ano = +base.slice(0, 4), mes = +base.slice(5, 7) - 1, anos = tipo === "month";
    const bt = (tx, fn, nome) => { const b = document.createElement("button"); b.type = "button"; if (/^m\d/.test(tx)) b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${tx}"/></svg>`; else b.textContent = tx; if (nome) b.setAttribute("aria-label", nome); b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fn(); }; return b; };
    const poe = (v, fica) => { const mudou = sel.value !== v; sel.value = v; if (!fica) fechar(true); if (mudou) { sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); } };
    const fora = (v) => (sel.min && v < sel.min.slice(0, v.length)) || (sel.max && v > sel.max.slice(0, v.length));
    function pinta() {
      if (tipo === "time") {
        const cx = document.createElement("div"); cx.className = "sd-hr"; const passo = Math.max(5, Math.round((Number(sel.step) || 300) / 60)), tem = /^\d\d:\d\d/.test(sel.value); let hh = tem ? sel.value.slice(0, 2) : null, mm = tem ? sel.value.slice(3, 5) : null;
        const col = (n, pas, nome, usa) => { const c = document.createElement("div"); c.setAttribute("role", "group"); c.setAttribute("aria-label", nome); for (let i = 0; i < n; i += pas) { const v = p2(i), b = bt(v, () => usa(v)); b.dataset.v = v; c.append(b); } return c; };
        const H = col(24, 1, "Hora", (v) => { hh = v; poe(hh + ":" + (mm || "00"), true); marca(); }), M = col(60, passo, "Minutos", (v) => { mm = v; poe((hh || "08") + ":" + v); });
        const marca = () => { for (const [c, v] of [[H, hh], [M, mm]]) for (const b of c.children) b.setAttribute("aria-pressed", String(b.dataset.v === v)); }; marca();
        cx.append(H, M); pop.replaceChildren(cx); requestAnimationFrame(() => { for (const [c, v] of [[H, hh || "08"], [M, mm]]) { const b = [...c.children].find((x) => x.dataset.v === v); if (b) c.scrollTop = b.offsetTop - c.offsetTop - 110; } }); return;
      }
      const cab = document.createElement("div"), g = document.createElement("div"), anda = (d) => { if (anos) ano += d; else { mes += d; if (mes < 0) { mes = 11; ano--; } if (mes > 11) { mes = 0; ano++; } } pinta(); posiciona(); };
      cab.className = "sd-ch"; g.className = "sd-cg" + (anos ? " meses" : "");
      const ti = bt(anos ? String(ano) : new Date(ano, mes, 1).toLocaleDateString(lingua, { month: "long", year: "numeric" }), () => { if (tipo === "date") { anos = !anos; pinta(); posiciona(); } }, null); ti.className = "sd-ti"; cab.append(bt(SETAS[0], () => anda(-1), anos ? "Ano anterior" : "Mês anterior"), ti, bt(SETAS[1], () => anda(1), anos ? "Próximo ano" : "Próximo mês"));
      if (anos) for (let m = 0; m < 12; m++) { const v = iso(ano, m), b = bt(new Date(ano, m, 1).toLocaleDateString(lingua, { month: "short" }).replace(".", ""), () => { if (tipo === "month") return poe(v); mes = m; anos = false; pinta(); posiciona(); }); b.setAttribute("aria-pressed", String(sel.value.slice(0, 7) === v)); if (v === hoje.slice(0, 7)) b.classList.add("hoje"); b.disabled = fora(v); g.append(b); }
      else {
        for (let d = 0; d < 7; d++) { const i = document.createElement("i"); i.textContent = new Date(2023, 0, 1 + d).toLocaleDateString(lingua, { weekday: "short" }).replace(".", "").slice(0, 3); g.append(i); }
        const n = new Date(ano, mes + 1, 0).getDate(), ini = new Date(ano, mes, 1).getDay();
        for (let d = 1; d <= n; d++) { const v = iso(ano, mes, d), b = bt(String(d), () => poe(v)); if (d === 1) b.style.gridColumnStart = ini + 1; b.setAttribute("aria-pressed", String(sel.value === v)); b.setAttribute("aria-label", new Date(ano, mes, d).toLocaleDateString(lingua, { dateStyle: "full" })); if (v === hoje) b.classList.add("hoje"); b.disabled = fora(v); g.append(b); }
      }
      const pe = document.createElement("div"); pe.className = "sd-cp"; const h = tipo === "month" ? hoje.slice(0, 7) : hoje; if (!sel.required) pe.append(bt("Limpar", () => poe(""))); if (!fora(h)) pe.append(bt(tipo === "month" ? "Este mês" : "Hoje", () => poe(h)));
      pop.replaceChildren(cab, g, pe);
    }
    pinta(); pop.addEventListener("mousedown", (e) => e.preventDefault()); casa(sel).appendChild(pop); aberto = { sel, pop, lista: pop, itens: [], ativo: -1, cal: pinta, ancora, tira: veu(pop, () => fechar(false)) }; sel.setAttribute("aria-expanded", "true"); posiciona();
  }
  const abreCampo = (el) => (el.tagName === "SELECT" ? abrir(el) : ehData(el) ? abrirData(el) : 0), nosso = (el) => serve(el) || ehData(el);
  { const p = HTMLInputElement.prototype, antes = p.showPicker; p.showPicker = function () { if (!ehData(this)) return antes ? antes.call(this) : undefined; let a = this; while (a && !a.getBoundingClientRect().width) a = a.parentElement; abrirData(this, a === this ? null : a); }; } // botões de calendário que chamavam o do sistema
  /** Tela de toque: qual campo está debaixo do dedo (o campo não recebe o toque, quem recebe é o que está em volta dele). */
  function campoNoPonto(e) { const c = e.target && e.target.nodeType === 1 && !e.target.closest(".sd-pop") ? e.target : null; if (!c) return null; for (const s of c.querySelectorAll("select,input[type=date],input[type=month],input[type=time]")) { if (!nosso(s)) continue; const r = s.getBoundingClientRect(); if (r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { const cs = getComputedStyle(s); if (cs.visibility !== "hidden" && cs.opacity !== "0") return s; } } return null; }
  let dedo = null, mudo = 0, onde = null;
  if (DEDO) {
    document.addEventListener("pointerdown", (e) => { const s = campoNoPonto(e); dedo = s && { s, x: e.clientX, y: e.clientY, id: e.pointerId, era: !!aberto && aberto.sel === s }; if (aberto && !aberto.pop.contains(e.target) && !s && !noVeu(e.target)) fechar(false); }, true);
    document.addEventListener("pointercancel", () => { dedo = null; }, true);
    document.addEventListener("pointerup", (e) => { const d = dedo; dedo = null; if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return; mudo = Date.now() + 700; onde = d; if (d.era) fechar(false); else abreCampo(d.s); }, true);
    // o clique que o navegador inventa depois do toque não pode fechar o painel, nem ir para o que ficou embaixo
    document.addEventListener("click", (e) => { if (Date.now() < mudo && e.isTrusted && Math.hypot(e.clientX - onde.x, e.clientY - onde.y) < 14) { mudo = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }

  // abre no lugar da lista do sistema (mouse, toque e caneta chegam aqui como mousedown)
  document.addEventListener("mousedown", (e) => {
    if (Date.now() < mudo) return;
    const dt = e.target && e.target.closest ? e.target.closest("input") : null; if (ehData(dt) && e.button === 0) { if (!aberto || aberto.sel !== dt) abrirData(dt); return; } // no computador dá para digitar e também escolher
    const sel = e.target && e.target.closest ? e.target.closest("select") : null;
    if (serve(sel) && e.button === 0) { e.preventDefault(); foco(sel); abrir(sel); return; }
    const inp = e.target && e.target.closest ? e.target.closest("input[data-sd-list]") : null;
    if (inp && e.button === 0 && !inp.disabled && !inp.readOnly) { if (aberto && aberto.sel === inp) fechar(false); else setTimeout(() => abrir(inp, false), 0); return; }
    if (aberto && !aberto.pop.contains(e.target) && !noVeu(e.target)) fechar(false); // o véu fecha no clique, para o clique não cair no que está atrás
  }, true);
  // R8.87: tocar no texto do rótulo de uma lista abre a lista do site (no Windows, o rótulo abria a do sistema)
  document.addEventListener("click", (e) => {
    const lb = e.target && e.target.closest ? e.target.closest("label") : null, c = lb && lb.control;
    if (!c || !nosso(c) || c.contains(e.target)) return;
    e.preventDefault(); foco(c); if (!aberto || aberto.sel !== c) abreCampo(c);
  }, true);
  document.addEventListener("touchstart", (e) => { if (!DEDO && aberto && !aberto.pop.contains(e.target) && !aberto.sel.contains(e.target) && !noVeu(e.target)) fechar(false); }, { capture: true, passive: true });
  // teclado: Espaço, Enter, Alt+↓ ou F4 abrem; dentro do painel, setas, Enter, Esc e Tab
  document.addEventListener("keydown", (e) => {
    if (aberto) {
      const k = e.key;
      if (aberto.cal) { if (k === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(true); } else if (k === "Tab" && !aberto.pop.contains(e.target)) fechar(false); return; }
      if (k === "ArrowDown" || k === "ArrowUp") { e.preventDefault(); mover(k === "ArrowDown" ? 1 : -1); return; }
      if ((k === "Home" || k === "End") && e.target !== aberto.busca) { e.preventDefault(); const vis = aberto.itens.filter((x) => !x.el.hidden && !x.op.disabled); const it = k === "Home" ? vis[0] : vis[vis.length - 1]; if (it) marcar(aberto.itens.indexOf(it), true); return; }
      if (aberto.sel.tagName === "INPUT" && (k === " " || (k === "Enter" && aberto.ativo < 0))) { if (k === "Enter") fechar(false); return; }
      if (k === "Enter" || (k === " " && e.target !== aberto.busca)) { e.preventDefault(); escolher(aberto.ativo); return; }
      if (k === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(true); return; }
      if (k === "Tab") { fechar(false); return; }
      if (!aberto.busca && aberto.sel.tagName !== "INPUT" && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { // pula para a opção que começa com a letra
        const q = norm(k), it = aberto.itens.find((x, i) => i > aberto.ativo && x.txt.startsWith(q) && !x.op.disabled) || aberto.itens.find((x) => x.txt.startsWith(q) && !x.op.disabled);
        if (it) { e.preventDefault(); marcar(aberto.itens.indexOf(it), true); }
      }
      return;
    }
    const sel = e.target;
    if (ehData(sel) && (e.key === "F4" || e.key === "Enter" || (e.altKey && e.key === "ArrowDown"))) { e.preventDefault(); abrirData(sel); return; }
    if (sel && sel.matches && sel.matches("input[data-sd-list]") && e.key === "ArrowDown" && !sel.readOnly) { e.preventDefault(); abrir(sel, false); return; }
    if (serve(sel) && (e.key === " " || e.key === "Enter" || e.key === "F4" || (e.altKey && (e.key === "ArrowDown" || e.key === "ArrowUp")))) { e.preventDefault(); abrir(sel); }
  }, true);
  document.addEventListener("input", (e) => { const t = e.target; if (aberto && aberto.cal && aberto.sel === t && e.isTrusted && t.type === "time") aberto.cal(); if (t && t.matches && t.matches("input[data-sd-list]") && e.isTrusted) abrir(t, true); }, true);
  // tira o list= dos campos de texto (a lista do navegador é escura e do sistema) e guarda o id para o painel
  const converte = (raiz) => {
    const els = raiz.matches && raiz.matches("input[list]") ? [raiz] : raiz.querySelectorAll ? raiz.querySelectorAll("input[list]") : [];
    for (const i of els) { if (i.classList.contains("no-sd")) continue; i.dataset.sdList = i.getAttribute("list"); i.removeAttribute("list"); i.setAttribute("autocomplete", "off"); i.setAttribute("aria-autocomplete", "list"); }
  };
  const vigia = () => { converte(document); new MutationObserver((rs) => { for (const r of rs) { if (r.type === "attributes") converte(r.target); else for (const n of r.addedNodes) if (n.nodeType === 1) converte(n); } }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["list"] }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", vigia, { once: true }); else vigia();
  window.addEventListener("resize", () => fechar(false));
  window.addEventListener("blur", () => fechar(false));
  document.addEventListener("scroll", (e) => { if (aberto && !aberto.pop.contains(e.target)) posiciona(); }, true);

  /** R9.78: pergunta com a janela do Prontudoc, no lugar do confirm do sistema. Resolve true/false. */
  function confirma(msg, sim = "Confirmar") {
    return new Promise((ok) => {
      const d = document.createElement("dialog"), p = document.createElement("p"), pe = document.createElement("div"), b = (t, v) => { const x = document.createElement("button"); x.type = "button"; x.textContent = t; x.onclick = () => d.close(v); pe.append(x); return x; };
      d.className = "sd-conf"; p.textContent = msg; const nao = b("Cancelar", ""); b(sim, "s").className = "s"; d.append(p, pe); d.setAttribute("aria-label", msg);
      d.onclick = (e) => { if (e.target === d) d.close(""); }; d.onclose = () => { d.remove(); ok(d.returnValue === "s"); };
      document.body.append(d); d.showModal(); nao.focus();
    });
  }

  window.SMSeletor = { abrir, abrirData, fechar, confirma, veu };
})();

// Prontudoc R9.78 · esticar e puxar: o botão cresce ao toque, acompanha o dedo como borracha e volta em mola. Vale com e sem Liquid Glass.
// Só visual: usa as propriedades translate e scale (não mexe no transform de ninguém) e não muda nenhum clique. "Animações" desligadas = nada acontece.
(function () {
  "use strict";
  if (window.PDElastico) return;
  const off = () => document.documentElement.dataset.anim === "off", LIN = window.CSS && CSS.supports && CSS.supports("transition-timing-function", "linear(0,1)");
  /** Curva de mola para o Web Animations. z = quanto balança (menor balança mais). Sem linear() (aparelho antigo), uma curva parecida. */
  function mola(z) {
    if (!LIN) return "cubic-bezier(.3,1.4,.5,1)";
    const w = 6.5 / z, wd = w * Math.sqrt(1 - z * z), p = [];
    for (let i = 0; i <= 36; i++) { const t = i / 36; p.push(i === 36 ? 1 : +(1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))).toFixed(4)); }
    return "linear(" + p.join(",") + ")";
  }
  const VOLTA = mola(0.42);
  /** Borracha: quanto mais longe o dedo, menos o botão anda; nunca passa de m. */
  const borracha = (d, m) => Math.sign(d) * m * (1 - 1 / (Math.abs(d) * 0.55 / m + 1));
  function estica(e, dx, dy, m, base) {
    const x = borracha(dx, m), y = borracha(dy, m), b = base || 1, kx = Math.min(0.22, Math.abs(x) / Math.max(40, e.offsetWidth) * 0.9), ky = Math.min(0.22, Math.abs(y) / Math.max(40, e.offsetHeight) * 0.9);
    e.style.translate = x.toFixed(1) + "px " + y.toFixed(1) + "px"; e.style.scale = (b + kx - ky * 0.45).toFixed(3) + " " + (b + ky - kx * 0.45).toFixed(3);
  }
  function volta(e) {
    const de = { translate: e.style.translate || "0px 0px", scale: e.style.scale || "1 1" }; e.style.translate = ""; e.style.scale = "";
    if (!off() && e.animate) e.animate([de, { translate: "0px 0px", scale: "1 1" }], { duration: 620, easing: VOLTA });
  }
  const SEL = ".btn,.bt,.pg-btn,.fc-btn,.cl-btn,.ct-ic,.ct-busca,.zp-op,.im-fab,.rx-pgo,.lp-big,.ap-tools button,.ap-volta";
  let t = null;
  const fim = (e) => { if (t && (!e || e.pointerId === t.id)) { const b = t.b; t = null; volta(b); } };
  addEventListener("pointerdown", (e) => {
    if (t || e.button || off()) return; const b = e.target.closest && e.target.closest(SEL); if (!b || b.disabled || b.draggable || b.closest(".pb-raiz")) return;
    t = { b, id: e.pointerId, x: e.clientX, y: e.clientY, k: b.offsetWidth > 200 ? 1.02 : 1.06 }; estica(b, 0, 0, 12, t.k); if (b.animate) b.animate([{ scale: "1 1" }, { scale: t.k + " " + t.k }], { duration: 160, easing: "ease-out" });
  }, { passive: true, capture: true });
  addEventListener("pointermove", (e) => { if (t && e.pointerId === t.id) estica(t.b, e.clientX - t.x, e.clientY - t.y, 12, t.k); }, { passive: true, capture: true });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, fim, { passive: true, capture: true }); addEventListener("blur", () => fim());
  window.PDElastico = { mola, borracha, estica, volta, off };
})();

// Prontudoc R9.78 · a barra solta de baixo (celular, e tablet em pé), uma só para o sistema, o paciente, o painel e o protético:
// dois atalhos, o botão do meio, dois atalhos. O botão do meio é uma gota que estica e vira o painel com o resto. O dedo pode arrastar a lente entre os atalhos.
// const b = PDBarra.monta({ rotulo, larg }); b.pinta([{ id, nome, svg, cor, ativo, aviso, fixo, ir }]); b.rodape(no); quem usa só diz os itens. Estilo: styles/barra-cel.css.
(function () {
  "use strict";
  if (window.PDBarra) return;
  const R = document.documentElement, E = window.PDElastico, FORTE = E.mola(0.62), FIRME = E.mola(0.72), FECHA = E.mola(0.84), nav0 = navigator;
  const APPLE = /Mac|iPhone|iPad|iPod/.test((nav0.userAgentData && nav0.userAgentData.platform) || nav0.platform || "") || /Mac OS X|iPhone|iPad/.test(nav0.userAgent || "");
  if (nav0.deviceMemory && nav0.deviceMemory <= 2) R.classList.add("pb-leve"); // tablet fraco: sem desfocar a tela inteira
  // em pé pela página; escrevendo, pelo aparelho (no Android o teclado encolhe a página e ela pareceria deitada)
  const emPe = () => { if (innerHeight > innerWidth) return true; const a = document.activeElement, o = window.screen && screen.orientation; return !!a && /^(INPUT|TEXTAREA|IFRAME)$/.test(a.tagName) && !!o && /^portrait/.test(o.type || "") && innerWidth <= Math.min(screen.width, screen.height) + 1; };
  const no = (tag, cls, at) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k in at) e.setAttribute(k, at[k]); return e; };
  function monta(op) {
    const raiz = no("div", "pb-raiz"), veu = no("div", "pb-veu"), nav = no("nav", "pb-ba", { "aria-label": op.rotulo || "Menu" }), lente = no("i", "pb-lente", { "aria-hidden": "true" }), gota = no("div", "pb-g"), cor = no("i", "pb-cor", { "aria-hidden": "true" }), pn = no("div", "pb-p"), grade = no("div", "pb-gr"), pe = no("div", "pb-pe"), bt = no("button", "pb-bt", { type: "button", "aria-expanded": "false", "aria-label": "Mais opções" });
    bt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 7.500 12 12"/><path d="M16.500 7.500 12 12"/><path d="M7.500 16.500 12 12"/><path d="M16.500 16.500 12 12"/></svg>';
    pn.append(grade, pe); pn.inert = true; gota.append(cor, pn, bt); raiz.append(veu, nav, gota); document.body.append(raiz);
    let itens = [], sinal = "", aberta = false, ligada = false, lx = null, dr = null, ignora = 0;
    const px = (n) => n + "px", botoes = () => [...nav.querySelectorAll(".pb-i")], ativo = () => nav.querySelector('.pb-i[aria-current="page"]'), T = (x, a, b) => `translateX(${x}px) scale(${a},${b})`;
    function lugar(de) { // a lente vai para o atalho aberto, esticando no caminho
      const a = ativo(); lente.classList.toggle("fora", !a); if (!a || !a.offsetWidth) { lx = null; return; }
      const x = a.offsetLeft, o = de == null ? lx : de; lente.style.width = px(a.offsetWidth); lente.style.transform = T(x, 1, 1); lx = x;
      if (o != null && Math.abs(o - x) > 1 && !E.off()) lente.animate([{ transform: T(o, 1, 1) }, { transform: T((o + x) / 2, 1 + Math.min(0.45, Math.abs(x - o) / a.offsetWidth * 0.16), 0.86), offset: 0.36 }, { transform: T(x, 1, 1) }], { duration: 560, easing: FIRME });
    }
    function peca(it, cls) {
      const b = no("button", cls, { type: "button", "data-id": it.id }), s = no("span", "pb-ic", { "aria-hidden": "true" }), n = no("span", "pb-n"); s.innerHTML = it.svg; n.textContent = it.nome; if (it.cor) b.style.setProperty("--c", it.cor); b.append(s, n);
      b.onclick = () => { if (Date.now() < ignora) return; if (aberta) abre(false); const x = itens.find((y) => y.id === it.id); if (x) x.ir(); }; return b;
    }
    function pinta(l) {
      itens = l; raiz.toggleAttribute("data-vazia", !l.length); if (!l.length && aberta) abre(false); const fx = l.filter((i) => i.fixo).slice(0, 4), resto = l.filter((i) => !fx.includes(i)), s = JSON.stringify([fx, resto].map((g) => g.map((i) => [i.id, i.nome, i.svg, i.cor])));
      if (s !== sinal) {
        sinal = s; const m = Math.ceil(fx.length / 2), lado = (g) => { const d = no("div", "pb-l"); d.append(...g.map((i) => peca(i, "pb-i"))); return d; };
        nav.replaceChildren(lente, lado(fx.slice(0, m)), no("i", "pb-vao"), lado(fx.slice(m))); grade.replaceChildren(...resto.map((i, k) => { const b = peca(i, "pb-m"); b.style.setProperty("--k", k); return b; })); lx = null;
      }
      for (const b of raiz.querySelectorAll("[data-id]")) { const i = l.find((x) => x.id === b.dataset.id); if (i.ativo) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); if (i.aviso) b.dataset.aviso = i.aviso === true ? "" : i.aviso; else delete b.dataset.aviso; }
      gota.classList.toggle("dentro", resto.some((i) => i.ativo)); gota.toggleAttribute("data-aviso", resto.some((i) => i.aviso)); if (!dr) lugar();
    }
    function abre(on) {
      if (on === aberta || (on && !ligada)) return; aberta = on; const c = getComputedStyle(gota), de = { width: c.width, height: c.height, borderRadius: c.borderTopLeftRadius, bottom: c.bottom };
      for (const a of gota.getAnimations()) a.cancel();
      const W = Math.min(innerWidth - 24, 420); pn.style.width = px(W); const H = pn.offsetHeight;
      gota.classList.toggle("aberta", on); R.classList.toggle("pb-aberta", on); gota.style.width = on ? px(W) : ""; gota.style.height = on ? px(H) : ""; pn.inert = !on; bt.setAttribute("aria-expanded", String(on)); bt.setAttribute("aria-label", on ? "Fechar" : "Mais opções");
      if (E.off()) return; const f = getComputedStyle(gota), ate = { width: f.width, height: f.height, borderRadius: f.borderTopLeftRadius, bottom: f.bottom }; // a altura chega antes da largura: é isso que faz parecer uma gota
      const an = (k, ms, easing, meio) => gota.animate(meio ? [{ [k]: de[k] }, { [k]: meio, offset: 0.3 }, { [k]: ate[k] }] : [{ [k]: de[k] }, { [k]: ate[k] }], { duration: ms, easing });
      if (on) { an("height", 640, FORTE); an("width", 700, FIRME); an("borderRadius", 560, "ease-out", "96px"); an("bottom", 500, FIRME); } else { an("height", 460, FECHA); an("width", 420, FECHA); an("borderRadius", 420, "ease-in-out", "70px"); an("bottom", 420, FECHA); }
    }
    bt.onclick = () => { if (Date.now() < ignora) return; abre(!aberta); }; veu.onclick = () => abre(false);
    addEventListener("keydown", (e) => { if (e.key === "Escape" && aberta) { abre(false); bt.focus(); } });
    // ---- dedo na barra: a lente acompanha e estica com a velocidade; passou da ponta, a barra inteira puxa
    nav.addEventListener("pointerdown", (e) => { if (e.button || dr) return; const r = nav.getBoundingClientRect(), b = botoes()[0]; dr = { id: e.pointerId, x: e.clientX, y: e.clientY, ux: e.clientX, ut: e.timeStamp, v: 0, r, w: b ? b.offsetWidth : 60 }; nav.classList.add("viva"); });
    nav.addEventListener("pointermove", (e) => {
      if (!dr || e.pointerId !== dr.id) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y;
      if (!dr.anda) { if (Math.hypot(dx, dy) < 8 || E.off()) return; dr.anda = true; try { nav.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } for (const a of lente.getAnimations()) a.cancel(); lente.classList.remove("fora"); lente.style.width = px(dr.w); }
      const dt = Math.max(1, e.timeStamp - dr.ut); dr.v = dr.v * 0.7 + ((e.clientX - dr.ux) / dt) * 0.3; dr.ux = e.clientX; dr.ut = e.timeStamp;
      const quer = e.clientX - dr.r.left - dr.w / 2, x = Math.max(4, Math.min(dr.r.width - 4 - dr.w, quer)), k = Math.min(0.3, Math.abs(dr.v) * 0.22); dr.lx = x; lente.style.transform = T(x, 1.05 + k, 1.05 - k * 0.5); E.estica(nav, quer - x, dy, 11, 1.012);
      const s = perto(x + dr.w / 2); for (const b of botoes()) b.classList.toggle("sob", b === s); gota.classList.toggle("sob", s === bt);
    });
    const perto = (c) => { if (Math.abs(c - dr.r.width / 2) < 30) return bt; let m = null, d = 1e9; for (const b of botoes()) { const q = Math.abs(b.offsetLeft + b.offsetWidth / 2 - c); if (q < d) { d = q; m = b; } } return m; };
    const solta = (e) => {
      if (!dr || e.pointerId !== dr.id) return; const d = dr, s = d.anda && e.type === "pointerup" ? perto(d.lx + d.w / 2) : null; dr = null; nav.classList.remove("viva"); for (const b of botoes()) b.classList.remove("sob"); gota.classList.remove("sob"); if (!d.anda) return;
      E.volta(nav); ignora = 0; lx = d.lx; if (s === bt) abre(true); else if (s) s.onclick(); ignora = Date.now() + 80; setTimeout(() => { if (!dr) lugar(lx); }, 60);
    };
    for (const n of ["pointerup", "pointercancel"]) nav.addEventListener(n, solta);
    // ---- dedo na gota: puxa para qualquer lado; para cima abre, com o painel aberto para baixo fecha
    let g = null;
    gota.addEventListener("pointerdown", (e) => { if (g || e.button || E.off() || e.target.closest("select")) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (!aberta) { gota.classList.add("press"); E.estica(gota, 0, 0, 16, 1.12); } });
    addEventListener("pointermove", (e) => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.hypot(dx, dy) > 8) g.anda = true; if (!g.anda) return; if (!aberta && dy < -38) { largaG(); ignora = Date.now() + 500; return abre(true); } E.estica(gota, dx, aberta && dy < 0 ? dy * 0.4 : dy, aberta ? 34 : 16, aberta ? 1 : 1.12); }, { passive: true });
    function largaG() { g = null; gota.classList.remove("press"); E.volta(gota); }
    for (const n of ["pointerup", "pointercancel"]) addEventListener(n, (e) => { if (!g || e.pointerId !== g.id) return; const dy = e.clientY - g.y, a = g.anda; largaG(); if (a && aberta && Math.abs(dy) > 14) { ignora = Date.now() + 80; if (dy > 70 && n === "pointerup") abre(false); } });
    // ---- quando aparece
    function ajusta() { const on = innerWidth <= (op.larg || 560) || (nav0.maxTouchPoints > 0 && innerWidth <= 1100 && emPe()); if (!on && aberta) abre(false); if (on !== ligada) { ligada = on; R.classList.toggle("pb-on", on); if (op.mudou) op.mudou(on); } if (aberta) abre(false); lx = null; if (!dr) lugar(); }
    const vidro = () => R.classList.toggle("pb-vidro", R.dataset.glass ? R.dataset.glass !== "off" : APPLE);
    const escreve = () => { const a = document.activeElement; R.classList.toggle("pb-escreve", nav0.maxTouchPoints > 0 && !!a && !raiz.contains(a) && a.matches('textarea,[contenteditable="true"],input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=file],[type=color],[type=date],[type=time],[type=month])')); }; // teclado aberto: a barra desce
    addEventListener("focusin", escreve); addEventListener("focusout", () => setTimeout(escreve, 60));
    addEventListener("smglass", vidro); vidro(); let larg = innerWidth; addEventListener("resize", () => { if (innerWidth !== larg || !ligada) { larg = innerWidth; ajusta(); } }); addEventListener("orientationchange", () => setTimeout(ajusta, 250)); ajusta();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dr) lugar(); });
    return { pinta, abre, rodape: (n) => pe.replaceChildren(...(n ? [n] : [])), ligada: () => ligada, aberta: () => aberta, altura: () => (ligada && nav.offsetHeight ? Math.round(nav.offsetHeight + (parseFloat(getComputedStyle(nav).bottom) || 0)) : 0) };
  }
  window.PDBarra = { monta };
})();

// Prontudoc R9.49 · dados inventados para ver o painel do dono sem entrar (dono.html?exemplo=1). Nada aqui é de cliente de verdade.
(function (root) {
  "use strict";
  root.SMDonoExemplo = function () {
    const X = root.SMDonoCalc, h = X.iso(new Date()), d = (n) => X.mais(h, n), t = (n) => d(n) + "T10:00:00Z";
    const C = [["Clínica Sorriso Claro", "Marina Prado", "São Paulo/SP", "equipe", "ativo", 14, 212, 4], ["Odonto Vila Nova", "Rafael Lins", "Campinas/SP", "solo", "ativo", 3, 96, 1], ["Instituto Dentário Serra", "Paula Reis", "Belo Horizonte/MG", "clinica", "ativo", 21, 540, 9], ["Consultório Dra. Bia", "Beatriz Nunes", "Santos/SP", "solo", "teste", 4, 38, 1], ["Dente de Leite Kids", "Caio Moura", "Curitiba/PR", "solo", "teste", 19, 12, 2], ["Clínica Bem Viver", "Lívia Ramos", "Recife/PE", "equipe", "vitalicio", 0, 130, 3], ["Orto Center", "Diego Sales", "Goiânia/GO", "equipe", "vencido", -4, 74, 3], ["Studio Oral", "Nina Torres", "Porto Alegre/RS", "solo", "ativo", 26, 2, 1]];
    const contas = C.map(([, nome], i) => ({ id: "c" + i, nome, email: nome.split(" ")[0].toLowerCase() + "@exemplo.com", telefone: "(11) 90000-000" + i, criado_em: t(-[210, 150, 300, 26, 11, 95, 120, 60][i]), confirmado: true, entrou_em: t(-1), equipe_de: null }));
    contas.push({ id: "c9", nome: "Téo Recepção", email: "teo@exemplo.com", telefone: "", criado_em: t(-40), confirmado: true, entrou_em: t(-2), equipe_de: "c0" });
    const uso = C.map(([clinica, , cidade, plano, s, n, q, dent], i) => ({ conta_id: "c" + i, clinica, cidade, endereco: "Rua Exemplo, " + (100 + i), unidades: i === 2 ? [{ nome: "Unidade Serra", endereco: "Rua A, 1" }, { nome: "Unidade Centro", endereco: "Rua B, 2" }] : [], dentistas: dent, equipe: dent > 1 ? 2 : 1, pacientes: q * 6, consultas30: q, plano, teste_ate: s === "teste" ? d(n) : null, versao: i % 3 ? "1.5.193" : "1.5.192", aparelho: i % 2 ? "Chrome no Android" : "Opera no computador", primeira_em: t(-60), visto_em: t(i === 7 ? -18 : i === 4 ? -7 : 0) }));
    const assinaturas = C.map(([, , , plano, s, n], i) => ({ conta_id: "c" + i, plano, ciclo: i === 2 ? "ano" : "mes", situacao: s === "vencido" ? "ativo" : s, desde: d(-200), ate: /ativo|vencido/.test(s) ? d(n) : null, gratis_ate: null, valor: null, desconto_tipo: i === 1 ? "pct" : null, desconto: i === 1 ? 20 : null, desconto_ate: i === 1 ? d(40) : null, nota: i === 0 ? "Quer treinar a recepção em janeiro." : "" })).filter((a) => a.situacao !== "teste");
    const pagamentos = [], m0 = h.slice(0, 7);
    for (let k = 11; k >= 0; k--) { const m = X.moverMes(m0, -k); [[0, 199, 0], [1, 99, 5], [6, 199, 4], [7, 99, 2], [2, 3990, 10]].forEach(([i, v, de]) => { if (12 - k > de && (i !== 2 || k === 1) && !(i === 6 && k === 0)) pagamentos.push({ id: "p" + k + i, conta_id: "c" + i, quem: C[i][0], data: m + "-0" + (i + 1), valor: v, forma: i % 2 ? "Cartão" : "Pix", obs: "" }); }); }
    const ini = X.moverMes(m0, -11) + "-05";
    return { hoje: h, contas, uso, assinaturas, pagamentos,
      gastos: [["Servidor Supabase", "Servidor", 135, "mes"], ["Domínio e e-mail", "Servidor", 120, "ano"], ["Anúncios", "Marketing", 60, "mes"], ["Contador", "Contabilidade", 90, "mes"]].map(([nome, categoria, valor, repete], i) => ({ id: "g" + i, nome, categoria, valor, repete, parcelas: null, inicio: ini, fim: null })),
      retiradas: [{ id: "r1", socio: "s1", data: d(-35), valor: 1500, obs: "" }, { id: "r2", socio: "s2", data: d(-35), valor: 500, obs: "" }],
      erros: [{ conta_id: "c0", marca: "a", tipo: "auto", msg: "Cannot read properties of null (reading (texto))", pagina: "agenda.html · agenda.js:412", versao: "1.5.192", aparelho: "Opera no computador", n: 7, estado: "novo", primeiro: t(-3), ultimo: t(0) }, { conta_id: "c3", marca: "a", tipo: "auto", msg: "Cannot read properties of null (reading (texto))", pagina: "agenda.html · agenda.js:412", versao: "1.5.192", aparelho: "Chrome no Android", n: 2, estado: "novo", primeiro: t(-2), ultimo: t(-1) }, { conta_id: "c1", marca: "b", tipo: "relato", msg: "O orçamento não imprime no tablet, fica uma folha em branco.", pagina: "pacientes", versao: "1.5.193", aparelho: "Chrome no Android", n: 1, estado: "vendo", primeiro: t(-1), ultimo: t(-1) }],
      avisos: [{ id: 1, conta_id: "c1", tipo: "desconto", titulo: "Você ganhou um desconto", texto: "20% de desconto até " + d(40).split("-").reverse().join("/") + ".", criado_em: t(-5), visto_em: t(-4) }],
      historico: [{ id: 1, conta_id: "c1", texto: "Desconto de 20% por 2 meses", criado_em: t(-5) }],
      cupons: [{ codigo: "SORRISO30", tipo: "gratis", valor: 30, meses: null, limite: 50, usos: 12, validade: d(60), ativo: true }, { codigo: "CONGRESSO20", tipo: "pct", valor: 20, meses: 3, limite: null, usos: 4, validade: null, ativo: true }],
      usos: [{ conta_id: "c1", codigo: "PD7A21F0", quem: "c0", criado_em: t(-150), premiado_em: t(-120) }, { conta_id: "c3", codigo: "PD7A21F0", quem: "c0", criado_em: t(-26), premiado_em: null }],
      contatos: [{ id: 2, nome: "Dra. Helena Exemplo", email: "helena@exemplo.com", telefone: "11900000002", criado_em: t(0), falado_em: null }, { id: 1, nome: "Dr. Caio Exemplo", email: "caio@exemplo.com", telefone: "11900000001", criado_em: t(-2), falado_em: t(-1) }],
      cfg: { socios: [{ id: "s1", nome: "Sócio A", pct: 60 }, { id: "s2", nome: "Sócio B", pct: 40 }], imposto: 6, reserva: 10, meta: 20 } };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);

// R9.55: olhinho em todo campo de senha. A senha já começa escondida; o botão mostra e esconde. Vale para os campos que a tela cria depois.
(function () {
  "use strict";
  const ABERTO = '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', RISCO = '<path d="M4 4l16 16"/>';
  const CSS = ".pd-olho-w{position:relative;display:block;min-width:0;max-width:100%}.pd-olho-w>input{width:100%!important;box-sizing:border-box;padding-right:46px!important}.pd-olho{position:absolute;right:3px;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:40px;height:min(40px,100%);padding:0;border:0;border-radius:12px;background:none;color:inherit;opacity:.62;cursor:pointer}.pd-olho:hover,.pd-olho:focus-visible{opacity:1}.pd-olho svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.pd-olho-w>input::-ms-reveal{display:none}";
  function por(i) {
    if (i.dataset.olho || !i.parentNode || i.parentNode.querySelector("#verSenha,.olho")) return; i.dataset.olho = "1";
    const d = i.ownerDocument, w = d.createElement("span"), b = d.createElement("button"), foco = d.activeElement === i, cs = getComputedStyle(i);
    w.className = "pd-olho-w"; b.type = "button"; b.className = "pd-olho";
    // o campo que ficava numa linha com outros continua com a mesma largura
    const pai = getComputedStyle(i.parentNode); if (/flex/.test(pai.display) && !/column/.test(pai.flexDirection)) { if (cs.flexGrow !== "0") w.style.flex = "1 1 0"; else w.style.width = (parseFloat(cs.width) || 240) + "px"; }
    const pinta = () => { const v = i.type === "password"; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ABERTO + (v ? "" : RISCO) + "</svg>"; b.setAttribute("aria-label", v ? "Mostrar a senha" : "Esconder a senha"); b.title = v ? "Mostrar a senha" : "Esconder a senha"; };
    b.onclick = (e) => { e.preventDefault(); const p = i.selectionStart; i.type = i.type === "password" ? "text" : "password"; pinta(); i.focus(); try { i.setSelectionRange(p, p); } catch (er) { /* ok */ } };
    pinta(); i.replaceWith(w); w.append(i, b); if (foco) i.focus();
    if (i.form) i.form.addEventListener("submit", () => { i.type = "password"; pinta(); }, true); // some da tela ao enviar
  }
  const varre = (r) => { if (r.matches && r.matches('input[type="password"]')) por(r); else if (r.querySelectorAll) r.querySelectorAll('input[type="password"]').forEach(por); };
  function liga() {
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); varre(document);
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.isConnected) varre(n); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) liga(); else document.addEventListener("DOMContentLoaded", liga);
})();

// Prontudoc R9.49 · painel do dono: clientes, dinheiro da empresa, divisão entre os sócios, problemas e avisos.
// A tela não protege nada sozinha: quem decide o que pode ser lido é o servidor (docs/conta/11-supabase-dono.sql). Só em português: é de uso interno.
(function () {
  "use strict";
  const X = window.SMDonoCalc, K = window.SMConta, PL = window.SMPlanos, app = document.getElementById("app"), q = new URLSearchParams(location.search), EXT = location.protocol === "chrome-extension:" || !!window.PDWEB;
  let D = null, hoje = X.iso(new Date()), aba = "geral", mes = hoje.slice(0, 7), exemplo = q.get("exemplo") === "1", filtro = "todos", busca = "", errAba = "abertos", tabela = false;

  // ------------------------------------------------------------ peças
  const h = (tag, c, ...k) => { const [t, ...cl] = tag.split("."), e = document.createElement(t); if (cl.length) e.className = cl.join(" "); if (c && typeof c === "object" && !(c instanceof Node) && !Array.isArray(c)) { for (const [a, v] of Object.entries(c)) if (v === false || v == null) continue; else if (a.startsWith("on")) e[a] = v; else e.setAttribute(a, v === true ? "" : v); } else k.unshift(c); for (const x of k.flat(3)) if (x != null && x !== false) e.append(x); return e; };
  const poe = (onde, ...k) => { for (const x of k.flat(3)) if (x != null && x !== false) onde.append(x); };
  const I = {
    geral: '<path d="M4 19V11M9.300 19V5M14.700 19v-6M20 19V8"/>', clientes: '<path d="M4 20V8.500L12 4l8 4.500V20"/><path d="M9 20v-5h6v5M12 8.500v3M10.500 10h3"/>', dinheiro: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.500h18"/><circle cx="16.500" cy="15" r="1.200"/>',
    erros: '<ellipse cx="12" cy="13.500" rx="4.500" ry="6"/><path d="M12 7.500V19.500M9.500 7.500a2.500 2.500 0 0 1 5 0M7.500 11 4 9M7.500 14H3.500M8 17l-3 2.500M16.500 11 20 9M16.500 14h4M16 17l3 2.500"/>', avisos: '<path d="M4 10v4h3l8 4V6L7 10Z"/><path d="M18.500 9.500a4 4 0 0 1 0 5"/>', config: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', mais: '<path d="M12 5v14M5 12h14"/>', volta: '<path d="M14.500 5 8 12l6.500 7"/>', vai: '<path d="M9.500 5 16 12l-6.500 7"/>', lupa: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', baixar: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>', lixo: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13"/>', lapis: '<path d="M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500z"/>', atual: '<path d="M4 12a8 8 0 0 1 13.700-5.700L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.700L4 15.500M4 20v-4.500h4.500"/>', sair: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', copiar: '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V4.500H4V16h4"/>',
    pagar: '<circle cx="12" cy="12" r="8.500"/><path d="M14.800 9.200c-.5-1-1.500-1.500-2.800-1.500-1.600 0-2.700.8-2.700 2 0 2.900 5.600 1.400 5.600 4.400 0 1.300-1.200 2.200-2.900 2.200-1.400 0-2.600-.6-3-1.700M12 6v12"/>', desconto: '<path d="M4 12.500V5a1 1 0 0 1 1-1h7.500L20.500 12a1.600 1.600 0 0 1 0 2.300l-6.200 6.200a1.600 1.600 0 0 1-2.300 0Z"/><circle cx="8.500" cy="8.500" r="1.500"/>', gratis: '<rect x="3.500" y="9" width="17" height="11.500" rx="2"/><path d="M3.500 13h17M12 9v11.500M12 9C9 9 7 8 7 6.200S9.500 3.500 12 9c2.500-5.500 5-4.600 5-2.800S15 9 12 9Z"/>', vitalicio: '<path d="M7.500 8.500c-6 0-6 7 0 7 4 0 5-7 9-7 6 0 6 7 0 7-4 0-5-7-9-7Z"/>', plano: '<path d="M3.500 8.200 8 12l4-6.600 4 6.600 4.500-3.800L18.800 18H5.200Z"/>', zap: '<path d="M4 20l1.200-4A8 8 0 1 1 8.200 19Z"/><path d="M9 9.500c.3 3 2.500 5.200 5.500 5.500l1-1.700-2-1-.9.800c-.9-.4-1.500-1-1.900-1.900l.8-.9-1-2Z"/>', email: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="m4.500 7.500 7.500 6 7.500-6"/>', parar: '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>', alvo: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".8"/>', relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', tabela: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M3.500 10h17M3.500 14.500h17M10 5v14"/>',
  };
  const ic = (n, cor) => { const s = h("span.ic" + (cor ? ".c-" + cor : ""), { "aria-hidden": "true" }); s.innerHTML = `<svg viewBox="0 0 24 24">${I[n]}</svg>`; return s; };
  const bt = (tx, icone, fn, c) => h("button.bt" + (c ? "." + c : ""), { type: "button", onclick: fn, "aria-label": tx ? null : c }, icone && ic(icone), tx);
  const icBt = (rot, icone, fn, c) => h("button.icb" + (c ? "." + c : ""), { type: "button", "aria-label": rot, title: rot, onclick: fn }, ic(icone));
  const brl = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), dBR = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : ""), diaDe = (t) => (t ? X.iso(new Date(t)) : "");
  const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"], mesBR = (m) => MESES[+m.slice(5, 7) - 1] + " de " + m.slice(0, 4), plural = (n, um, varios) => n + " " + (n === 1 ? um : varios);
  const semAc = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const recado = (t, ruim) => { const e = h("div.recado" + (ruim ? ".ruim" : ""), t); document.getElementById("recados").append(e); setTimeout(() => e.remove(), ruim ? 6000 : 3200); };
  const cartao = (titulo, acao, ...k) => h("section.card", titulo && h("header.ch", h("h2", titulo), acao), ...k);
  const vazio = (t) => h("p.vazio", t);
  /** Janela. "monta(corpo, fechar)" pode devolver { rot, fn, ruim }: vira o botão de baixo e trava enquanto grava. */
  function janela(titulo, monta, lado) {
    const antes = document.activeElement, cx = h("div.jan" + (lado ? ".lado" : ""), { role: "dialog", "aria-modal": "true", "aria-label": titulo }), corpo = h("div.jc"), pe = h("div.jp"), v = h("div.veu", { onclick: (e) => { if (e.target === v) fechar(); } }, cx);
    const tecla = (e) => { const l = document.querySelectorAll(".veu"); if (l[l.length - 1] !== v) return; if (e.key === "Escape") fechar(); if (e.key === "Tab") { const f = [...cx.querySelectorAll("button,input,select,textarea,a[href]")].filter((x) => !x.disabled && x.offsetParent); if (!f.length) return; const p = f[0], u = f[f.length - 1]; if (e.shiftKey && document.activeElement === p) { u.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === u) { p.focus(); e.preventDefault(); } } };
    const fechar = () => { v.remove(); removeEventListener("keydown", tecla); if (antes && antes.isConnected) antes.focus(); };
    cx.append(h("header.jh", h("h2", titulo), icBt("Fechar", "x", fechar)), corpo, pe); document.body.append(v); addEventListener("keydown", tecla);
    const r = monta(corpo, fechar); if (r && r.rot) { const b = bt(r.rot, null, async () => { b.disabled = true; try { const f = await r.fn(); if (f !== false) fechar(); else b.disabled = false; } catch (e) { b.disabled = false; recado(e.message || "Não deu para salvar.", true); } }, r.ruim ? "ruim" : "pri"); pe.append(bt("Cancelar", null, fechar), b); } else pe.remove();
    ((!lado && corpo.querySelector("input:not([type=radio]),select,textarea")) || cx.querySelector("button")).focus(); return fechar;
  }
  const campo = (rot, el, dica) => h("label.cp", h("span", rot), el, dica && h("small", dica));
  const inp = (v, at) => { const e = h("input", Object.assign({ type: "text" }, at)); e.value = v == null ? "" : v; return e; };
  const sel = (ops, v) => { const e = h("select", ops.map(([id, t]) => h("option", { value: id }, t))); if (v != null) e.value = v; return e; };
  /** Botões de escolha única; .valor() devolve o escolhido. */
  const escolha = (ops, v, ao) => { let at = v; const e = h("div.seg", { role: "radiogroup" }); const pinta = () => e.replaceChildren(...ops.map(([id, t]) => h("button", { type: "button", role: "radio", "aria-checked": String(id === at), onclick: () => { at = id; pinta(); e.querySelector("[aria-checked=true]").focus(); if (ao) ao(at); } }, t))); pinta(); e.valor = () => at; return e; };
  /** "1.234,56" ou "1234.56" → 1234.56; NaN se não for número. */
  const num = (t) => { t = String(t).replace(/[R$\s]/g, ""); if (t.includes(",")) t = t.replace(/\./g, "").replace(",", "."); return t === "" ? NaN : Number(t); };
  const pedeNum = (el, rot, min = 0.01, max = 9999999) => { const n = num(el.value); if (!(n >= min && n <= max)) { el.focus(); throw new Error(rot + ": confira o número."); } return Math.round(n * 100) / 100; };
  const pedeData = (el) => { if (!/^20\d\d-\d\d-\d\d$/.test(el.value)) { el.focus(); throw new Error("Escolha a data."); } return el.value; };
  const csv = (nome, linhas) => { const c = (v) => { let t = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(t) && !/^-?\d+([.,]\d+)?$/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }, a = h("a", { href: URL.createObjectURL(new Blob(["\ufeff" + linhas.map((l) => l.map(c).join(";")).join("\r\n")], { type: "text/csv" })), download: nome + ".csv" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 120000); };
  const vir = (v) => (Number(v) || 0).toFixed(2).replace(".", ",");

  // ------------------------------------------------------------ dados
  const rest = (cam, metodo, corpo, headers) => K.rest(cam, { metodo: metodo || "GET", corpo, headers });
  // o servidor manda no máximo 1000 linhas por vez: busca em páginas até acabar
  async function tudo(tab, ordem) { const out = []; for (let i = 0; ; i += 1000) { const l = await rest(`dono_${tab}?select=*&order=${ordem}&limit=1000&offset=${i}`); out.push(...l); if (l.length < 1000) return out; } }
  async function carregar() {
    hoje = X.iso(new Date());
    if (exemplo) D = D || window.SMDonoExemplo();
    else {
      const [contas, assinaturas, uso, avisos, erros, pagamentos, gastos, retiradas, historico, cfg, cupons, usos, contatos] = await Promise.all([rest("rpc/dono_contas", "POST", {}), tudo("assinaturas", "conta_id"), tudo("uso", "conta_id"), tudo("avisos", "id.desc"), rest("dono_erros?select=*&order=ultimo.desc&limit=1000"), tudo("pagamentos", "data.desc,id"), tudo("gastos", "criado_em,id"), tudo("retiradas", "data.desc,id"), rest("dono_historico?select=*&order=id.desc&limit=1000"), rest("dono_config?select=c&id=eq.1"), tudo("cupons", "criado_em.desc,codigo"), tudo("usos", "criado_em.desc,conta_id"), tudo("contatos", "criado_em.desc,id")]);
      D = { contas, assinaturas, uso, avisos, erros, pagamentos, gastos, retiradas, historico, cupons, usos, contatos, cfg: (cfg[0] || {}).c || { socios: [] } };
    }
    const A = new Map(D.assinaturas.map((a) => [a.conta_id, a])), U = new Map(D.uso.map((u) => [u.conta_id, u]));
    D.clientes = D.contas.filter((c) => !c.equipe_de && !((c.lab || c.pac) && !U.has(c.id) && !A.has(c.id))).map((c) => { const a = A.get(c.id), uso = U.get(c.id), o = Object.assign({}, c, { a, uso }); o.sit = X.situacao(o, hoje); o.saude = X.saude(uso, hoje); o.rotulo = (uso && uso.clinica) || c.nome || c.email; return o; });
  }
  const cliente = (id) => D.clientes.find((c) => c.id === id) || (D.contas.find((c) => c.id === id) || null), nomeDe = (id) => { const c = cliente(id); return c ? c.rotulo || c.nome || c.email : "Conta apagada"; };
  async function recarregar() { try { await carregar(); } catch (e) { recado(e.message, true); } desenhar(); }
  /** Ação num cliente: no servidor é uma coisa só (assinatura + pagamento + aviso + histórico). */
  async function acao(c, muda, aviso, pago, texto) {
    if (exemplo) {
      if (muda) { let a = D.assinaturas.find((x) => x.conta_id === c.id); if (!a) D.assinaturas.push((a = { conta_id: c.id, ciclo: "mes", situacao: "teste" })); Object.assign(a, muda); }
      const em = new Date().toISOString(); if (pago) D.pagamentos.unshift(Object.assign({ id: "n" + Date.now(), conta_id: c.id }, pago)); if (aviso) D.avisos.unshift(Object.assign({ id: Date.now(), conta_id: c.id, criado_em: em }, aviso)); if (texto) D.historico.unshift({ id: Date.now(), conta_id: c.id, texto, criado_em: em });
    } else await rest("rpc/dono_acao", "POST", { p_conta: c.id, p_muda: muda || null, p_aviso: aviso || null, p_pago: pago || null, p_texto: texto || "" });
    recado(texto || "Pronto."); await recarregar(); if (aberto === c.id) ficha(c.id);
  }
  async function gravar(tab, obj, id) {
    if (exemplo) { const l = D[tab]; if (id) Object.assign(l.find((x) => x.id === id), obj); else l.unshift(Object.assign({ id: "n" + Date.now() }, obj)); }
    else await rest("dono_" + tab + (id ? "?id=eq." + encodeURIComponent(id) : ""), id ? "PATCH" : "POST", obj, { Prefer: "return=minimal" });
    await recarregar();
  }
  const apagar = (tab, o, nome) => janela("Apagar", (c) => { c.append(h("p", `Apagar “${nome}”? Não dá para desfazer.`)); return { rot: "Apagar", ruim: true, fn: async () => { if (exemplo) D[tab] = D[tab].filter((x) => x.id !== o.id); else await rest(`dono_${tab}?id=eq.${encodeURIComponent(o.id)}`, "DELETE", undefined, { Prefer: "return=minimal" }); recado("Apagado."); await recarregar(); } }; });
  async function salvarCfg(c) { if (exemplo) D.cfg = c; else await rest("dono_config?id=eq.1", "PATCH", { c }, { Prefer: "return=minimal" }); recado("Salvo."); await recarregar(); }

  // ------------------------------------------------------------ visão geral
  const SIT = { vitalicio: ["Vitalícia", "roxo"], ativo: ["Em dia", "verde"], vencido: ["Vencida", "verm"], teste: ["Em teste", "azul"], fim: ["Teste acabou", "amar"], cancelado: ["Cancelada", "cinza"] }, SAU = { bem: ["Usando bem", "verde"], atencao: ["Atenção", "amar"], parada: ["Parada", "verm"], nova: ["Sem dados", "cinza"] };
  const chip = ([t, c]) => h("span.chip.c-" + c, h("i"), t), planoNome = (id) => ((PL.PLANOS.find((p) => p.id === id) || {}).nome || "Sem plano");
  const prazo = (s) => (s.s === "vitalicio" ? "Para sempre" : s.dias == null ? "" : s.dias < 0 ? "Acabou há " + plural(-s.dias, "dia", "dias") : s.dias === 0 ? "Acaba hoje" : "Faltam " + plural(s.dias, "dia", "dias")).replace("Faltam 1 ", "Falta 1 ");
  function resolver() {
    const l = [], por = (f) => D.clientes.filter(f);
    for (const c of por((c) => c.sit.s === "vencido")) l.push(["verm", "pagar", c.rotulo + " está com o pagamento vencido", "Venceu em " + dBR(c.sit.ate) + " · " + brl(X.cobranca(c.a, PL.PLANOS, hoje)), () => ficha(c.id)]);
    for (const c of por((c) => c.sit.s === "ativo" && c.sit.dias <= 5)) l.push(["amar", "relogio", c.rotulo + " vence " + (c.sit.dias ? "em " + plural(c.sit.dias, "dia", "dias") : "hoje"), "Cobrar " + brl(X.cobranca(c.a, PL.PLANOS, hoje)), () => ficha(c.id)]);
    for (const c of por((c) => c.sit.s === "teste" && c.sit.dias <= 7)) l.push(["azul", "relogio", "O teste de " + c.rotulo + " está acabando", prazo(c.sit) + ". Boa hora para chamar no WhatsApp", () => ficha(c.id)]);
    const e = X.juntarErros(D.erros).filter((x) => x.estado === "novo"); if (e.length) l.push(["verm", "erros", plural(e.length, "problema novo", "problemas novos"), e[0].msg.slice(0, 90), () => ir("erros")]);
    for (const c of por((c) => c.saude.n === "parada" && /ativo|teste|vitalicio/.test(c.sit.s))) l.push(["amar", "clientes", c.rotulo + " parou de usar", c.saude.t + ". Pergunte se precisa de ajuda", () => ficha(c.id)]);
    return l;
  }
  function grafico() {
    const ms = []; for (let k = 11; k >= 0; k--) ms.push(X.mes(D, X.moverMes(hoje.slice(0, 7), -k)));
    const curto = (m) => MESES[+m.slice(5) - 1].slice(0, 3); let lado;
    if (tabela) lado = h("div.rola", h("table", h("thead", h("tr", ["Mês", "Recebido", "Gastos", "Lucro"].map((t) => h("th", t)))), h("tbody", ms.map((m) => h("tr", h("td", mesBR(m.mes)), h("td", brl(m.recebido)), h("td", brl(m.gastos + m.imposto)), h("td", brl(m.lucro)))))));
    else {
      const bruto = Math.max(100, ...ms.map((m) => Math.max(m.recebido, m.gastos + m.imposto))), pot = 10 ** Math.floor(Math.log10(bruto)), topo = [1, 2, 2.5, 5, 10].map((x) => x * pot).find((x) => x >= bruto), W = 720, H = 220, L = 46, B = 26, T = 10, y = (v) => T + (H - T - B) * (1 - v / topo), cw = (W - L) / 12, bw = Math.min(16, cw * .32);
      const barra = (x, v, c) => (v > 0 ? `<path class="${c}" d="M${x} ${y(0)}V${Math.min(y(0), y(v) + 4)}q0 -4 4 -4H${x + bw - 4}q4 0 4 4V${y(0)}Z"/>` : "");
      const curtoN = (v) => (v >= 1000 ? (v / 1000).toLocaleString("pt-BR") + " mil" : v.toLocaleString("pt-BR"));
      lado = h("div.graf"); lado.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Recebido e gastos dos últimos 12 meses">${[0, .5, 1].map((f) => `<path class="gr" d="M${L} ${y(topo * f)}H${W}"/><text x="${L - 8}" y="${y(topo * f) + 4}" text-anchor="end">${curtoN(topo * f)}</text>`).join("")}${ms.map((m, i) => { const x = L + cw * i + cw / 2; return `<g>${barra(x - bw - 1, m.recebido, "b1")}${barra(x + 1, m.gastos + m.imposto, "b2")}<text x="${x}" y="${H - 7}" text-anchor="middle">${curto(m.mes)}</text><rect class="alvo" data-i="${i}" tabindex="0" role="img" aria-label="${mesBR(m.mes)}: recebido ${brl(m.recebido)}, gastos ${brl(m.gastos + m.imposto)}" x="${L + cw * i}" y="0" width="${cw}" height="${H}"/></g>`; }).join("")}</svg>`;
      const dica = h("div.dica", { hidden: true }); lado.append(dica);
      const mostra = (r) => { const m = ms[+r.dataset.i]; dica.replaceChildren(h("b", mesBR(m.mes)), h("span", h("i.k1"), "Recebido ", h("b", brl(m.recebido))), h("span", h("i.k2"), "Gastos ", h("b", brl(m.gastos + m.imposto))), h("span", "Lucro ", h("b", brl(m.lucro)))); dica.hidden = false; const a = r.getBoundingClientRect(), p = lado.getBoundingClientRect(); dica.style.left = Math.max(0, Math.min(p.width - dica.offsetWidth, a.left - p.left + a.width / 2 - dica.offsetWidth / 2)) + "px"; };
      for (const r of lado.querySelectorAll(".alvo")) { r.onpointerenter = r.onfocus = () => mostra(r); r.onpointerleave = r.onblur = () => (dica.hidden = true); }
    }
    return cartao("Dinheiro dos últimos 12 meses", h("div.ca", h("span.leg", h("i.k1"), "Recebido"), h("span.leg", h("i.k2"), "Gastos"), icBt(tabela ? "Ver o gráfico" : "Ver em tabela", tabela ? "geral" : "tabela", () => { tabela = !tabela; desenhar(); })), lado);
  }
  function telaGeral() {
    const m = X.mes(D, hoje.slice(0, 7)), n = (s) => D.clientes.filter((c) => c.sit.s === s).length, pag = n("ativo"), rs = resolver(), hr = new Date().getHours();
    const kpi = (icone, cor, rot, v, sub, fn) => h("button.kpi", { type: "button", onclick: fn }, ic(icone, cor), h("span", rot), h("b", v), h("small", sub));
    const sau = ["bem", "atencao", "parada", "nova"].map((k) => [k, D.clientes.filter((c) => c.saude.n === k).length]), foramTeste = D.clientes.filter((c) => /ativo|vencido|cancelado|fim/.test(c.sit.s)).length, conv = foramTeste ? Math.round((pag + n("vencido") + n("cancelado")) / foramTeste * 100) : null, meta = Number(D.cfg.meta) || 0;
    return [h("div.ola", h("div", h("h1", hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite"), h("p", mesBR(hoje.slice(0, 7)) + " · " + plural(D.clientes.length, "conta cadastrada", "contas cadastradas"))), bt("Abrir o Prontudoc", "vai", abrirPront)),
      h("div.kpis", kpi("pagar", "verde", "Receita mensal", brl(X.receitaMensal(D.clientes, PL.PLANOS, hoje)), plural(pag, "clínica pagando", "clínicas pagando"), () => { filtro = "ativo"; ir("clientes"); }), kpi("dinheiro", "azul", "Recebido no mês", brl(m.recebido), "Gastos " + brl(m.gastos + m.imposto), () => { mes = m.mes; ir("dinheiro"); }), kpi("geral", m.lucro < 0 ? "verm" : "teal", "Lucro do mês", brl(m.lucro), m.partes.map((p) => p.nome + " " + brl(p.valor)).join(" · "), () => { mes = m.mes; ir("dinheiro"); }), kpi("relogio", "amar", "Em teste grátis", String(n("teste")), n("vitalicio") ? plural(n("vitalicio"), "conta vitalícia", "contas vitalícias") : "Nenhuma conta vitalícia", () => { filtro = "teste"; ir("clientes"); })),
      h("div.duas", h("div", grafico(), cartao("Como as clínicas estão", null, h("div.saude", sau.map(([k, v]) => h("button.sau.c-" + SAU[k][1], { type: "button", onclick: () => { filtro = "s:" + k; ir("clientes"); } }, h("b", String(v)), h("span", h("i"), SAU[k][0])))), h("div.linhas", h("p", "Do teste para o plano pago", h("b", conv == null ? "Ainda sem dados" : conv + "%")), h("p", "Meta de clínicas pagando", h("b", meta ? pag + " de " + meta : "Defina em Configurações"))), meta > 0 && h("div.meta", { role: "progressbar", "aria-valuenow": pag, "aria-valuemax": meta }, h("i", { style: "width:" + Math.min(100, pag / meta * 100) + "%" })))),
        cartao("Para resolver", rs.length ? h("span.conta", String(rs.length)) : null, rs.length ? h("div.lista", rs.slice(0, 12).map(([cor, i, t, s, fn]) => h("button.lin", { type: "button", onclick: fn }, ic(i, cor), h("span.tx", h("b", t), h("small", s))))) : vazio("Tudo em dia. Nada para resolver agora.")))];
  }

  // ------------------------------------------------------------ clientes
  let aberto = null, fecharFicha = null;
  const FIL = [["todos", "Todos"], ["ativo", "Em dia"], ["vencido", "Vencidas"], ["teste", "Em teste"], ["fim", "Teste acabou"], ["vitalicio", "Vitalícias"], ["cancelado", "Canceladas"], ["s:parada", "Paradas"], ["equipe", "Equipe e laboratórios"]];
  /** R9.76 · quem pediu "Falar com um especialista" na página inicial. */
  const semFalar = () => (D.contatos || []).filter((c) => !c.falado_em);
  function cartaoContatos() {
    const l = [...semFalar(), ...(D.contatos || []).filter((c) => c.falado_em).slice(0, 5)]; if (!l.length) return false;
    const muda = async (c, metodo, corpo, tx) => { try { if (!exemplo) await rest("dono_contatos?id=eq." + c.id, metodo, corpo); if (metodo === "DELETE") D.contatos.splice(D.contatos.indexOf(c), 1); else Object.assign(c, corpo); desenhar(); recado(tx); } catch (e) { recado(e.message, true); } };
    return cartao("Querem falar com a equipe", null, h("div.lista", l.map((c) => h("div.lin.ct" + (c.falado_em ? ".foi" : ""), h("span.av", c.nome[0].toUpperCase()), h("span.tx", h("b", c.nome), h("small", c.email + " · " + dBR(diaDe(c.criado_em)))),
      icBt("WhatsApp de " + c.nome, "zap", () => open("https://wa.me/" + (c.telefone.length <= 11 ? "55" : "") + c.telefone, "_blank", "noopener")), icBt("E-mail para " + c.nome, "email", () => { location.href = "mailto:" + encodeURIComponent(c.email); }),
      c.falado_em ? icBt("Apagar " + c.nome, "lixo", () => janela("Apagar o pedido", (x) => { x.append(h("p", "O contato de " + c.nome + " sai do painel. Não dá para desfazer.")); return { rot: "Apagar", ruim: true, fn: () => muda(c, "DELETE", undefined, "Apagado.") }; })) : bt("Já falei", null, () => muda(c, "PATCH", { falado_em: new Date().toISOString() }, "Marcado."))))));
  }
  function telaClientes() {
    const cx = h("div.lista.cli"), n = (f) => (f === "todos" ? D.clientes.length : f === "equipe" ? D.contas.length - D.clientes.length : D.clientes.filter((c) => passa(c, f)).length), passa = (c, f) => f === "todos" || (f.startsWith("s:") ? c.saude.n === f.slice(2) : c.sit.s === f);
    const lista = () => (filtro === "equipe" ? D.contas.filter((c) => !D.clientes.some((x) => x.id === c.id)) : D.clientes.filter((c) => passa(c, filtro))).filter((c) => !busca || semAc([c.rotulo, c.nome, c.email, c.telefone, c.uso && c.uso.cidade].join(" ")).includes(semAc(busca)));
    const pinta = () => { const l = lista(); cx.replaceChildren(...(l.length ? l.map((c) => (!c.sit ? h("div.lin.cl", h("span.av", (c.nome || c.email)[0].toUpperCase()), h("span.tx", h("b", c.nome || c.email), h("small", c.email)), h("span.dir", h("small", c.equipe_de ? "Equipe de " + nomeDe(c.equipe_de) : "Laboratório de prótese"))) : h("button.lin.cl", { type: "button", onclick: () => ficha(c.id) }, h("span.av", c.rotulo[0].toUpperCase()), h("span.tx", h("b", c.rotulo), h("small", h("span.nm", c.email + " · "), [c.nome !== c.rotulo && c.nome, c.uso && c.uso.cidade].filter(Boolean).join(" · "))), h("span.us", h("i.pt.c-" + SAU[c.saude.n][1]), c.saude.t), h("span.dir", chip(SIT[c.sit.s]), h("small", /ativo|vencido/.test(c.sit.s) ? planoNome(c.a.plano) + " · " + brl(X.cobranca(c.a, PL.PLANOS, hoje)) + (c.a.ciclo === "ano" ? "/ano" : "") : prazo(c.sit)))))) : [vazio(D.contas.length ? "Ninguém aqui com esse filtro." : "Nenhuma clínica cadastrada ainda.")])); };
    const b = inp(busca, { type: "search", placeholder: "Buscar por clínica, nome, e-mail ou cidade", "aria-label": "Buscar cliente", oninput: (e) => { busca = e.target.value; pinta(); } }); pinta();
    return [h("div.ola", h("h1", "Clientes"), bt("Planilha", "baixar", () => csv("clientes-prontudoc", [["Clínica", "Responsável", "E-mail", "Telefone", "Endereço", "Cidade", "Plano", "Situação", "Até", "Valor", "Pacientes", "Consultas em 30 dias", "Desde"], ...D.clientes.map((c) => [c.rotulo, c.nome, c.email, c.telefone, c.uso && c.uso.endereco, c.uso && c.uso.cidade, planoNome(c.a && c.a.plano), SIT[c.sit.s][0], dBR(c.sit.ate), vir(X.cobranca(c.a, PL.PLANOS, hoje)), c.uso && c.uso.pacientes, c.uso && c.uso.consultas30, dBR(diaDe(c.criado_em))])]))),
      cartaoContatos(), h("label.busca", ic("lupa"), b), h("div.fil", { role: "group", "aria-label": "Filtrar" }, FIL.concat(FIL.some((f) => f[0] === filtro) ? [] : [[filtro, SAU[filtro.slice(2)][0]]]).map(([f, t]) => h("button", { type: "button", "aria-pressed": String(f === filtro), onclick: () => { filtro = f; desenhar(); } }, t, h("small", String(n(f)))))), h("section.card.sem", cx)];
  }
  const avisoDesc = (a) => (a.desconto_tipo === "pct" ? Number(a.desconto).toLocaleString("pt-BR") + "%" : brl(a.desconto)) + " de desconto" + (a.desconto_ate ? " até " + dBR(a.desconto_ate) : "");
  function ficha(id) {
    if (fecharFicha) fecharFicha(); const c = cliente(id); if (!c || !c.sit) return; aberto = id; const a = c.a || {}, u = c.uso || {}, tel = String(c.telefone || "").replace(/\D/g, "");
    const fecha = janela(c.rotulo, (cp) => {
      const dado = (r, v) => v && h("p", h("span", r), h("b", v)), nota = h("textarea", { rows: 3, maxlength: 2000, placeholder: "Só vocês dois veem" }); nota.value = a.nota || "";
      poe(cp, h("div.topo", chip(SIT[c.sit.s]), chip([c.saude.t, SAU[c.saude.n][1]]), h("span", prazo(c.sit))),
        h("div.acoes", [["Registrar pagamento", "pagar", "verde", () => fPagar(c)], ["Dar desconto", "desconto", "laranja", () => fDesconto(c)], ["Dar tempo grátis", "gratis", "rosa", () => fGratis(c)], [a.situacao === "vitalicio" ? "Tirar a vitalícia" : "Conta vitalícia", "vitalicio", "roxo", () => fVitalicia(c)], ["Mudar o plano", "plano", "azul", () => fPlano(c)], ["Mandar aviso", "avisos", "teal", () => fAviso("c:" + c.id)], tel && ["WhatsApp", "zap", "verde", () => open("https://wa.me/" + (tel.length <= 11 ? "55" : "") + tel, "_blank", "noopener")], ["E-mail", "email", "azul", () => fEmail(c)]].filter(Boolean).map(([t, i, cor, fn]) => h("button.ac", { type: "button", onclick: fn }, ic(i, cor), t))),
        h("h3", "Assinatura"), h("div.dados", dado("Plano", planoNome(a.plano) + (a.plano && a.situacao !== "vitalicio" ? " · " + (a.ciclo === "ano" ? "anual" : "mensal") : "")), dado("Próxima cobrança", /ativo|vencido/.test(c.sit.s) && brl(X.cobranca(a, PL.PLANOS, hoje)) + " em " + dBR(c.sit.ate)), dado("Válido até", !/ativo|vencido/.test(c.sit.s) && c.sit.ate && dBR(c.sit.ate)), dado("Desconto", X.temDesconto(a, hoje) && avisoDesc(a)), dado("Escolheu no cadastro", !a.plano && u.plano && planoNome(u.plano))),
        h("h3", "Contato"), h("div.dados", dado("Responsável", c.nome), dado("E-mail", c.email + (c.confirmado ? "" : " (não confirmado)")), dado("Telefone", c.telefone), dado("Endereço", [u.endereco, u.cidade].filter(Boolean).join(" · ")), dado("Conta criada em", dBR(diaDe(c.criado_em))), dado("Aceita novidades", c.novidades ? "Sim" : "Não")),
        (u.unidades || []).length > 0 && [h("h3", "Clínicas cadastradas"), h("div.dados", u.unidades.map((x) => dado(x.nome, x.endereco || "Sem endereço")))],
        h("h3", "Uso"), u.visto_em ? h("div.dados", dado("Pacientes", String(u.pacientes || 0)), dado("Consultas em 30 dias", String(u.consultas30 || 0)), dado("Dentistas e equipe", (u.dentistas || 0) + " e " + (u.equipe || 0)), dado("Última vez aberto", dBR(diaDe(u.visto_em))), dado("Versão", u.versao), dado("Aparelho", u.aparelho)) : vazio("Aparece quando a clínica abrir a versão 1.5.193 ou mais nova."),
        h("h3", "Anotação"), nota, bt("Salvar anotação", null, () => acao(c, { nota: nota.value.trim() }, null, null, "Anotação salva").catch((e) => recado(e.message, true))),
        h("h3", "Pagamentos"), (() => { const l = D.pagamentos.filter((p) => p.conta_id === c.id); return l.length ? h("div.dados", l.slice(0, 12).map((p) => dado(dBR(p.data) + " · " + p.forma, brl(p.valor)))) : vazio("Nenhum pagamento registrado."); })(),
        h("h3", "Histórico"), (() => { const l = D.historico.filter((x) => x.conta_id === c.id && x.texto !== "Anotação salva"); return l.length ? h("div.dados", l.slice(0, 20).map((x) => dado(dBR(diaDe(x.criado_em)), x.texto))) : vazio("Nada por aqui ainda."); })(),
        !/cancelado|fim/.test(c.sit.s) && a.situacao !== "vitalicio" && h("button.bt.ruim.larg", { type: "button", onclick: () => janela("Cancelar a assinatura", (x) => { x.append(h("p", "O plano pago para agora e a clínica volta a ver a escolha de planos. Os dados dela continuam guardados.")); return { rot: "Cancelar a assinatura", ruim: true, fn: () => acao(c, { situacao: "cancelado", gratis_ate: null }, null, null, "Assinatura cancelada") }; }) }, "Cancelar a assinatura"));
    }, true);
    fecharFicha = () => { fecha(); fecharFicha = null; aberto = null; }; const v = [...document.querySelectorAll(".veu")].pop(), o = new MutationObserver(() => { if (!v.isConnected) { o.disconnect(); if (aberto === id) { aberto = null; fecharFicha = null; } } }); o.observe(document.body, { childList: true });
  }
  const FORMAS = ["Pix", "Cartão", "Boleto", "Transferência", "Dinheiro"].map((x) => [x, x]), PLOPS = PL.PLANOS.map((p) => [p.id, p.nome]);
  function fPagar(c) {
    janela("Registrar pagamento", (cp) => {
      const a = c.a || {}, pl = sel(PLOPS, a.plano || (c.uso && c.uso.plano) || "solo"), valor = inp("", { inputmode: "decimal" }), data = inp(hoje, { type: "date", max: hoje }), forma = sel(FORMAS), ate = h("p.nota"), avisar = h("input", { type: "checkbox", checked: true });
      const nova = () => { const base = a.situacao === "ativo" && a.ate && a.ate > hoje ? a.ate : a.situacao === "teste" && a.gratis_ate > hoje ? a.gratis_ate : (c.sit.s === "teste" && c.sit.ate) || hoje; return X.maisMeses(base, ci.valor() === "ano" ? 12 : 1); };
      const pinta = () => { valor.value = vir(X.cobranca(Object.assign({}, a, { situacao: "ativo", plano: pl.value, ciclo: ci.valor(), valor: pl.value === a.plano && ci.valor() === a.ciclo ? a.valor : null }), PL.PLANOS, hoje)); ate.textContent = "O plano fica valendo até " + dBR(nova()) + "."; }, ci = escolha([["mes", "Mensal"], ["ano", "Anual"]], a.ciclo || "mes", pinta); pl.onchange = pinta; pinta();
      cp.append(campo("Plano", pl), ci, h("div.par", campo("Valor recebido", valor), campo("Data", data)), campo("Forma", forma), ate, h("label.chk", avisar, "Avisar a clínica que o pagamento entrou"));
      return { rot: "Registrar", fn: () => { const v = pedeNum(valor, "Valor"), dt = pedeData(data), n = nova(); return acao(c, { situacao: "ativo", plano: pl.value, ciclo: ci.valor(), ate: n, desde: a.desde || dt, valor: pl.value === a.plano && ci.valor() === a.ciclo ? (a.valor == null ? null : a.valor) : null }, avisar.checked ? { tipo: "aviso", titulo: "Pagamento recebido", texto: `Obrigado! O plano ${planoNome(pl.value)} está valendo até ${dBR(n)}.` } : null, { quem: c.rotulo, data: dt, valor: v, forma: forma.value }, `Pagamento de ${brl(v)} (${planoNome(pl.value)}), até ${dBR(n)}`); } };
    });
  }
  function fDesconto(c) {
    janela("Dar desconto", (cp) => {
      const a = c.a || {}, v = inp("", { inputmode: "decimal", placeholder: "20" }), dur = sel([["1", "No próximo mês"], ["2", "Por 2 meses"], ["3", "Por 3 meses"], ["6", "Por 6 meses"], ["12", "Por 1 ano"], ["0", "Para sempre"]], "1"), msg = h("textarea", { rows: 3, maxlength: 1000 }), previa = h("p.nota"); let mexeu = false; msg.oninput = () => { mexeu = true; };
      const monta = () => { const base = [hoje, a.ate, c.sit.ate].filter(Boolean).sort().pop(), k = Number(dur.value); return { desconto_tipo: tp.valor(), desconto: num(v.value), desconto_ate: k ? X.mais(X.maisMeses(base, k), -1) : null }; };
      const pinta = () => { const d = monta(), ok = d.desconto > 0, base = Object.assign({}, a, { situacao: "ativo", plano: a.plano || (c.uso && c.uso.plano) || "solo", ciclo: a.ciclo || "mes" }); previa.textContent = ok ? `A cobrança cai de ${brl(X.cobranca(Object.assign({}, base, { desconto_tipo: null }), PL.PLANOS, hoje))} para ${brl(X.cobranca(Object.assign({}, base, d), PL.PLANOS, hoje))}.` : ""; if (!mexeu) msg.value = ok ? `Você recebeu ${tp.valor() === "pct" ? num(v.value).toLocaleString("pt-BR") + "%" : brl(num(v.value))} de desconto ${dur.value === "0" ? "no seu plano, sem prazo para acabar" : dur.value === "1" ? "na próxima mensalidade" : "por " + (dur.value === "12" ? "1 ano" : dur.value + " meses")}. Obrigado por usar o Prontudoc!` : ""; };
      const tp = escolha([["pct", "Porcentagem"], ["val", "Valor em reais"]], "pct", pinta); v.oninput = dur.onchange = pinta; pinta();
      poe(cp, tp, h("div.par", campo("Desconto", v), campo("Duração", dur)), previa, campo("O que aparece na tela da clínica", msg), X.temDesconto(a, hoje) && bt("Tirar o desconto de agora", "lixo", () => acao(c, { desconto_tipo: null, desconto: null, desconto_ate: null }, null, null, "Desconto retirado").catch((e) => recado(e.message, true))));
      return { rot: "Dar o desconto", fn: () => { const n = pedeNum(v, "Desconto", 0.01, tp.valor() === "pct" ? 100 : 99999), d = Object.assign(monta(), { desconto: n }); return acao(c, d, { tipo: "desconto", titulo: "Você ganhou um desconto", texto: msg.value.trim() }, null, avisoDesc(d)); } };
    });
  }
  function fGratis(c) {
    janela("Dar tempo grátis", (cp) => {
      const n = sel([["7", "7 dias"], ["15", "15 dias"], ["30", "1 mês"], ["60", "2 meses"], ["90", "3 meses"], ["180", "6 meses"], ["365", "1 ano"]], "30"), ate = h("p.nota"), fim = () => { const b = c.sit.ate && c.sit.ate > hoje ? c.sit.ate : hoje, k = Number(n.value); return k % 30 && k !== 365 ? X.mais(b, k) : X.maisMeses(b, k === 365 ? 12 : k / 30); }, pinta = () => (ate.textContent = "Fica liberado até " + dBR(fim()) + "."); n.onchange = pinta; pinta();
      cp.append(campo("Quanto tempo", n), ate, h("p.nota", "A clínica vê um aviso na tela contando o presente.")); const at = c.sit.s === "ativo" || c.sit.s === "vencido";
      return { rot: "Dar o tempo grátis", fn: () => { const t = n.selectedOptions[0].textContent, f = fim(); return acao(c, at ? { ate: f } : { situacao: "teste", gratis_ate: f }, { tipo: "gratis", titulo: "Você ganhou " + t + " grátis", texto: `O Prontudoc está liberado para você até ${dBR(f)}. Aproveite!` }, null, t + " grátis, até " + dBR(f)); } };
    });
  }
  function fVitalicia(c) {
    const a = c.a || {}, tem = a.situacao === "vitalicio";
    janela(tem ? "Tirar a vitalícia" : "Conta vitalícia", (cp) => {
      if (tem) { cp.append(h("p", "A conta deixa de ser vitalícia e ganha 30 dias para escolher um plano.")); return { rot: "Tirar a vitalícia", ruim: true, fn: () => acao(c, { situacao: "teste", gratis_ate: X.mais(hoje, 30) }, null, null, "Deixou de ser vitalícia") }; }
      const pl = sel(PLOPS, a.plano || "clinica"); cp.append(h("p", c.rotulo + " passa a usar sem pagar, sem prazo para acabar."), campo("Com qual plano", pl));
      return { rot: "Tornar vitalícia", fn: () => acao(c, { situacao: "vitalicio", plano: pl.value }, { tipo: "vitalicio", titulo: "Sua conta agora é vitalícia", texto: `O plano ${planoNome(pl.value)} é seu para sempre, sem mensalidade. Obrigado por fazer parte do Prontudoc!` }, null, "Conta vitalícia, plano " + planoNome(pl.value)) };
    });
  }
  function fPlano(c) {
    janela("Mudar o plano", (cp) => {
      const a = c.a || {}, pl = sel(PLOPS, a.plano || (c.uso && c.uso.plano) || "solo"), v = inp(a.valor == null ? "" : vir(a.valor), { inputmode: "decimal", placeholder: "Preço normal" }), p = h("p.nota"), pinta = () => (p.textContent = "Preço normal: " + brl(X.precoDe(PL.PLANOS, pl.value, ci.valor())) + (ci.valor() === "ano" ? " por ano." : " por mês.")), ci = escolha([["mes", "Mensal"], ["ano", "Anual"]], a.ciclo || "mes", pinta); pl.onchange = pinta; pinta();
      cp.append(campo("Plano", pl), ci, p, campo("Valor combinado", v, "Deixe vazio para cobrar o preço normal."), h("p.nota", "Muda só o plano e o valor. Para liberar o uso, registre o pagamento ou dê tempo grátis."));
      return { rot: "Salvar", fn: () => { const val = v.value.trim() ? pedeNum(v, "Valor combinado", 0) : null; return acao(c, { plano: pl.value, ciclo: ci.valor(), valor: val }, null, null, "Plano " + planoNome(pl.value) + (ci.valor() === "ano" ? " anual" : " mensal") + (val == null ? "" : ", " + brl(val))); } };
    });
  }

  // ------------------------------------------------------------ dinheiro
  const REP = { mes: "Todo mês", ano: "Todo ano", uma: "Uma vez", parcelas: "Parcelado" }, CATG = ["Servidor", "Marketing", "Contabilidade", "Ferramentas", "Equipe", "Impostos e taxas", "Equipamento", "Outros"].map((x) => [x, x]);
  function telaDinheiro() {
    const m = X.mes(D, mes), sal = X.saldos(D, mes), pg = D.pagamentos.filter((p) => String(p.data).slice(0, 7) === mes), gs = D.gastos.map((g) => ({ g, v: X.gastoNoMes(g, mes) })), ret = D.retiradas.filter((r) => String(r.data).slice(0, 7) === mes), socio = (id) => ((D.cfg.socios || []).find((s) => s.id === id) || { nome: id }).nome;
    const passo = (rot, v, c, sub) => h("div.ps" + (c ? "." + c : ""), h("span", rot, sub && h("small", sub)), h("b", brl(v))), linha = (t, s, v, ...bs) => h("div.lin", h("span.tx", h("b", t), h("small", s)), h("b.v", v), ...bs);
    return [h("div.ola", h("h1", "Financeiro"), h("div.mes", icBt("Mês anterior", "volta", () => { mes = X.moverMes(mes, -1); desenhar(); }), h("b", mesBR(mes)), icBt("Próximo mês", "vai", () => { mes = X.moverMes(mes, 1); desenhar(); })), bt("Planilha", "baixar", () => csv("financeiro-" + mes, [["Tipo", "Data", "Descrição", "Valor"], ...pg.map((p) => ["Entrada", dBR(p.data), p.quem || nomeDe(p.conta_id), vir(p.valor)]), ...(m.imposto ? [["Imposto", "", D.cfg.imposto + "%", vir(-m.imposto)]] : []), ...gs.filter((x) => x.v).map((x) => ["Gasto", "", x.g.nome + " (" + x.g.categoria + ")", vir(-x.v)]), ["Lucro", "", "", vir(m.lucro)], ...(m.reserva ? [["Reserva", "", D.cfg.reserva + "%", vir(-m.reserva)]] : []), ...m.partes.map((p) => ["Parte", "", p.nome + " (" + p.pct + "%)", vir(p.valor)]), ...ret.map((r) => ["Retirada", dBR(r.data), socio(r.socio), vir(-r.valor)])]))),
      h("div.duas.igual", cartao("O mês em uma conta", null, h("div.conta-mes", passo("Recebido", m.recebido), m.imposto > 0 && passo("Imposto", -m.imposto, "", D.cfg.imposto + "%"), passo("Gastos", -m.gastos), passo("Lucro", m.lucro, m.lucro < 0 ? "tot.ruim" : "tot"), m.reserva > 0 && passo("Reserva da empresa", -m.reserva, "", D.cfg.reserva + "%"), m.reserva > 0 && passo("Para dividir", m.dividir, "tot"))),
        cartao("Divisão entre os sócios", bt("Registrar retirada", "mais", fRetirada), h("div.socios", m.partes.map((p, i) => h("div.socio.s" + (i % 4), h("header", h("span.av", (p.nome || "?")[0]), h("span", h("b", p.nome), h("small", p.pct.toLocaleString("pt-BR") + "% do lucro"))), h("b.g", brl(p.valor)), h("small", "neste mês"), h("p", "Saldo para retirar", h("b", brl(sal[p.id])))))), h("div.div", { "aria-hidden": "true" }, m.partes.map((p, i) => h("i.s" + (i % 4), { style: "flex:" + p.pct }))), h("p.nota", "O saldo soma todos os meses e desconta o que cada um já retirou."))),
      cartao("Gastos", bt("Novo gasto", "mais", () => fGasto(), "pri"), D.gastos.length ? h("div.lista", gs.sort((a, b) => b.v - a.v).map(({ g, v }) => linha(g.nome, [g.categoria, REP[g.repete] + (g.repete === "parcelas" ? " em " + g.parcelas + "x" : ""), v ? "" : "não pesa neste mês", g.fim ? "até " + dBR(g.fim) : ""].filter(Boolean).join(" · "), brl(v || g.valor), icBt("Mudar " + g.nome, "lapis", () => fGasto(g)), icBt("Apagar " + g.nome, "lixo", () => apagar("gastos", g, g.nome))))) : vazio("Coloque aqui servidor, anúncios, contador e tudo o que a empresa paga.")),
      h("div.duas.igual", cartao("Entradas do mês", bt("Outra entrada", "mais", fEntrada), pg.length ? h("div.lista", pg.map((p) => linha(p.quem || nomeDe(p.conta_id), [dBR(p.data), p.forma, p.obs].filter(Boolean).join(" · "), brl(p.valor), icBt("Apagar entrada", "lixo", () => apagar("pagamentos", p, (p.quem || "entrada") + ", " + brl(p.valor)))))) : vazio("Nada entrou neste mês. O pagamento de uma clínica se registra na ficha dela, em Clientes.")),
        cartao("Retiradas do mês", null, ret.length ? h("div.lista", ret.map((r) => linha(socio(r.socio), [dBR(r.data), r.obs].filter(Boolean).join(" · "), brl(r.valor), icBt("Apagar retirada", "lixo", () => apagar("retiradas", r, socio(r.socio) + ", " + brl(r.valor)))))) : vazio("Ninguém retirou dinheiro neste mês.")))];
  }
  const noMes = () => (mes === hoje.slice(0, 7) ? hoje : mes + "-01");
  function fGasto(g) {
    janela(g ? "Mudar o gasto" : "Novo gasto", (cp) => {
      const o = g || {}, nome = inp(o.nome, { maxlength: 120, placeholder: "Servidor, anúncio, contador" }), cat = sel(CATG, o.categoria || "Servidor"), v = inp(o.valor ? vir(o.valor) : "", { inputmode: "decimal" }), ini = inp(o.inicio || noMes(), { type: "date" }), fim = inp(o.fim, { type: "date" }), n = inp(o.parcelas || 2, { type: "number", min: 2, max: 120 }), cn = campo("Quantas parcelas", n), cf = campo("Acaba em (opcional)", fim), pinta = () => { cn.hidden = rp.valor() !== "parcelas"; cf.hidden = !/mes|ano/.test(rp.valor()); }, rp = escolha([["mes", "Todo mês"], ["ano", "Todo ano"], ["uma", "Uma vez"], ["parcelas", "Parcelado"]], o.repete || "mes", pinta); pinta();
      cp.append(campo("O que é", nome), rp, h("div.par", campo("Valor", v, "No parcelado, o valor de cada parcela."), campo("Categoria", cat)), h("div.par", campo("Começa em", ini), cf, cn));
      return { rot: "Salvar", fn: async () => { if (!nome.value.trim()) { nome.focus(); throw new Error("Escreva o que é o gasto."); } const r = rp.valor(), x = { nome: nome.value.trim(), categoria: cat.value, valor: pedeNum(v, "Valor"), repete: r, parcelas: r === "parcelas" ? Math.trunc(pedeNum(n, "Parcelas", 2, 120)) : null, inicio: pedeData(ini), fim: /mes|ano/.test(r) && fim.value ? pedeData(fim) : null }; if (x.fim && x.fim < x.inicio) { fim.focus(); throw new Error("O fim precisa ser depois do começo."); } await gravar("gastos", x, o.id); recado("Gasto salvo."); } };
    });
  }
  function fEntrada() { janela("Outra entrada", (cp) => { const q2 = inp("", { maxlength: 120, placeholder: "Treinamento, consultoria" }), v = inp("", { inputmode: "decimal" }), dt = inp(noMes(), { type: "date" }), f = sel(FORMAS); cp.append(campo("De onde veio", q2), h("div.par", campo("Valor", v), campo("Data", dt)), campo("Forma", f)); return { rot: "Salvar", fn: async () => { if (!q2.value.trim()) { q2.focus(); throw new Error("Escreva de onde veio."); } await gravar("pagamentos", { quem: q2.value.trim(), valor: pedeNum(v, "Valor"), data: pedeData(dt), forma: f.value }); recado("Entrada salva."); } }; }); }
  function fRetirada() { janela("Registrar retirada", (cp) => { const s = sel((D.cfg.socios || []).map((x) => [x.id, x.nome])), v = inp("", { inputmode: "decimal" }), dt = inp(noMes(), { type: "date" }), o = inp("", { maxlength: 200 }), sal = h("p.nota"), pinta = () => (sal.textContent = "Saldo até " + mesBR(mes).toLowerCase() + ": " + brl(X.saldos(D, mes)[s.value])); s.onchange = pinta; pinta(); cp.append(campo("Quem retirou", s), sal, h("div.par", campo("Valor", v), campo("Data", dt)), campo("Observação (opcional)", o)); return { rot: "Salvar", fn: async () => { await gravar("retiradas", { socio: s.value, valor: pedeNum(v, "Valor"), data: pedeData(dt), obs: o.value.trim() }); recado("Retirada salva."); } }; }); }

  // ------------------------------------------------------------ problemas
  const EST = { novo: ["Novo", "verm"], vendo: ["Vendo", "amar"], resolvido: ["Resolvido", "verde"] };
  function telaErros() {
    const l = X.juntarErros(D.erros), vis = l.filter((e) => (errAba === "resolvidos" ? e.estado === "resolvido" : e.estado !== "resolvido"));
    const texto = (e) => `Problema no Prontudoc\nTipo: ${e.tipo === "relato" ? "contado por uma clínica" : "percebido sozinho"}\nMensagem: ${e.msg}\nOnde: ${e.pagina || "?"}\nVersões: ${e.versoes.join(", ") || "?"}\nVezes: ${e.n} em ${plural(e.contas.length, "clínica", "clínicas")}\nPrimeira vez: ${dBR(diaDe(e.primeiro))} · última: ${dBR(diaDe(e.ultimo))}`;
    const muda = async (e, estado) => { try { if (exemplo) D.erros.filter((x) => x.marca === e.marca && e.contas.includes(x.conta_id)).forEach((x) => (x.estado = estado)); else await rest(`dono_erros?marca=eq.${encodeURIComponent(e.marca)}&conta_id=in.(${e.contas.join(",")})`, "PATCH", { estado }, { Prefer: "return=minimal" }); await recarregar(); } catch (x) { recado(x.message, true); } };
    return [h("div.ola", h("h1", "Problemas"), escolha([["abertos", "Abertos"], ["resolvidos", "Resolvidos"]], errAba, (v) => { errAba = v; desenhar(); })),
      vis.length ? h("div.errs", vis.map((e) => h("article.card.err", h("header.ch", h("span.ch", chip(EST[e.estado]), h("small", e.tipo === "relato" ? "Contado por " + nomeDe(e.contas[0]) : plural(e.n, "vez", "vezes") + " em " + plural(e.contas.length, "clínica", "clínicas"))), h("small", dBR(diaDe(e.ultimo)))), h("p.msg", e.msg), h("small", [e.pagina, e.versoes.length && "versão " + e.versoes.join(", ")].filter(Boolean).join(" · ")), h("div.eb", e.estado === "novo" && bt("Estou vendo", null, () => muda(e, "vendo")), e.estado !== "resolvido" ? bt("Resolvido", "ok", () => muda(e, "resolvido"), "pri") : bt("Abrir de novo", null, () => muda(e, "novo")), bt("Copiar", "copiar", async () => { try { await navigator.clipboard.writeText(texto(e)); recado("Copiado. Cole na conversa com o Claude para corrigir."); } catch (x) { recado("Não deu para copiar.", true); } }), e.tipo === "relato" && bt("Ver a clínica", null, () => ficha(e.contas[0])))))) : cartao("", null, vazio(errAba === "resolvidos" ? "Nenhum problema resolvido ainda." : "Nenhum problema aberto. O Prontudoc avisa aqui sozinho quando uma tela falha.")),
      h("p.nota", "Os erros chegam sem nome nem dado de paciente. Se um problema resolvido acontecer de novo, ele volta para Abertos.")];
  }

  // ------------------------------------------------------------ avisos
  function fAviso(para) {
    janela("Mandar aviso", (cp) => {
      const grupos = { todos: () => true, teste: (c) => c.sit.s === "teste", ativo: (c) => c.sit.s === "ativo", parada: (c) => c.saude.n === "parada", fim: (c) => /fim|vencido/.test(c.sit.s) }, s = sel([["todos", "Todas as clínicas"], ["teste", "Quem está em teste"], ["ativo", "Quem está pagando"], ["fim", "Teste acabou ou vencida"], ["parada", "Quem parou de usar"], ...D.clientes.map((c) => ["c:" + c.id, c.rotulo])], para || "todos"), t = inp("", { maxlength: 120, placeholder: "Novidade no Prontudoc" }), x = h("textarea", { rows: 4, maxlength: 1000 }), n = h("p.nota"), quem = () => (s.value.startsWith("c:") ? D.clientes.filter((c) => "c:" + c.id === s.value) : D.clientes.filter(grupos[s.value])), pinta = () => (n.textContent = "Aparece uma vez na tela de " + plural(quem().length, "clínica", "clínicas") + ".");
      s.onchange = pinta; pinta(); cp.append(campo("Para quem", s), campo("Título", t), campo("Mensagem", x), n);
      return { rot: "Mandar", fn: async () => { const l = quem(); if (!t.value.trim()) { t.focus(); throw new Error("Escreva o título."); } if (!l.length) throw new Error("Nenhuma clínica nesse grupo."); const base = { tipo: "aviso", titulo: t.value.trim(), texto: x.value.trim() }; if (exemplo) l.forEach((c, i) => D.avisos.unshift(Object.assign({ id: Date.now() + i, conta_id: c.id, criado_em: new Date().toISOString() }, base))); else await rest("dono_avisos", "POST", l.map((c) => Object.assign({ conta_id: c.id }, base)), { Prefer: "return=minimal" }); recado("Aviso mandado."); await recarregar(); } };
    });
  }
  function telaAvisos() {
    const m = new Map(); for (const a of D.avisos) { const k = a.titulo + "|" + a.texto + "|" + String(a.criado_em).slice(0, 16), x = m.get(k) || Object.assign({ n: 0, v: 0, ids: [] }, a); x.n++; if (a.visto_em) x.v++; x.ids.push(a.conta_id); m.set(k, x); }
    const IC = { desconto: ["desconto", "laranja"], gratis: ["gratis", "rosa"], vitalicio: ["vitalicio", "roxo"], aviso: ["avisos", "teal"] };
    return [h("section.card.sem", m.size ? h("div.lista", [...m.values()].slice(0, 100).map((a) => h("div.lin.qb", ic(...IC[a.tipo]), h("span.tx", h("b", a.titulo), h("small", a.texto)), h("span.dir", h("b", a.n === 1 ? nomeDe(a.ids[0]) : a.n + " clínicas"), h("small", (a.n === 1 ? (a.v ? "Já viu" : "Ainda não viu") : a.v + " já viram") + " · " + dBR(diaDe(a.criado_em))))))) : vazio("Nenhum aviso mandado. O aviso aparece na tela da clínica quando ela abre o Prontudoc."))];
  }

  // ------------------------------------------------------------ divulgação: avisos na tela, e-mails prontos, cupons e indicação (R9.50)
  let divAba = "emails";
  const APP = "https://vitorgermanoo.github.io/prontudoc-paciente/app";
  const telaDivulgar = () => [h("div.ola", h("h1", "Divulgação"), divAba === "cupons" ? bt("Novo cupom", "mais", () => fCupom(), "pri") : divAba === "avisos" ? bt("Mandar aviso", "mais", () => fAviso(), "pri") : bt("Mudar os textos", "lapis", fTextos)), escolha([["emails", "E-mails"], ["cupons", "Cupons"], ["avisos", "Avisos"]], divAba, (v) => { divAba = v; desenhar(); }), ...(divAba === "cupons" ? telaCupons() : divAba === "avisos" ? telaAvisos() : telaEmails())];
  const textoDe = (id) => Object.assign({}, X.EMAILS.find((m) => m.id === id), (D.cfg.emails || {})[id]);
  const mandados = (c) => D.historico.filter((x) => x.conta_id === c.id && /^E-mail: /.test(x.texto) && diaDe(x.criado_em) >= X.mais(hoje, -20));
  function telaEmails() {
    const l = D.clientes.map((c) => ({ c, m: X.emailDe(c, hoje) })).filter((x) => x.m).map((x) => Object.assign(x, { foi: mandados(x.c).find((y) => y.texto === "E-mail: " + textoDe(x.m).nome) })).sort((a, b) => !!a.foi - !!b.foi || (a.c.sit.dias == null ? 99 : a.c.sit.dias) - (b.c.sit.dias == null ? 99 : b.c.sit.dias));
    return [h("section.card.sem", l.length ? h("div.lista", l.map(({ c, m, foi }) => h("button.lin" + (foi ? ".foi" : ""), { type: "button", onclick: () => fEmail(c, m) }, ic(foi ? "ok" : "email", foi ? "verde" : { bem: "teal", venceu: "verm", volta: "amar" }[m] || "azul"), h("span.tx", h("b", c.rotulo), h("small", textoDe(m).nome)), h("span.dir", h("small", foi ? "Mandado em " + dBR(diaDe(foi.criado_em)) : prazo(c.sit)))))) : vazio("Ninguém para lembrar agora. Quem estiver com o teste ou o plano acabando aparece aqui.")), h("p.nota", "Toque na clínica: o e-mail abre pronto no Gmail, no Outlook ou no seu aplicativo. É só enviar. Sozinho, sem toque, só quando ligarmos o serviço de envio (Resend).")];
  }
  function fEmail(c, id) {
    janela("E-mail para " + c.rotulo, (cp, fechar) => {
      const s = sel(X.EMAILS.map((m) => [m.id, textoDe(m.id).nome]), id || X.emailDe(c, hoje) || "novidade"), a = inp("", { maxlength: 150 }), t = h("textarea", { rows: 9, maxlength: 3000 }), tel = String(c.telefone || "").replace(/\D/g, "");
      const pinta = () => { const m = textoDe(s.value), v = { nome: String(c.nome || "").split(" ")[0], clinica: c.rotulo, data: dBR(c.sit.ate), valor: brl(X.cobranca(Object.assign({}, c.a, { situacao: "ativo", plano: (c.a && c.a.plano) || (c.uso && c.uso.plano) || "solo" }), PL.PLANOS, hoje)), link: APP }; a.value = X.preencher(m.assunto, v); t.value = X.preencher(m.texto, v); }; s.onchange = pinta; pinta();
      const via = (u) => { if (u) open(u, "_blank", "noopener"); fechar(); acao(c, null, null, null, "E-mail: " + textoDe(s.value).nome).catch((e) => recado(e.message, true)); }, e = encodeURIComponent;
      cp.append(campo("Qual e-mail", s), campo("Assunto", a), campo("Texto", t), h("h3", "Enviar por"), h("div.acoes", [["Gmail", "email", "verm", () => via(`https://mail.google.com/mail/?view=cm&fs=1&to=${e(c.email)}&su=${e(a.value)}&body=${e(t.value)}`)], ["Outlook", "email", "azul", () => via(`https://outlook.live.com/mail/0/deeplink/compose?to=${e(c.email)}&subject=${e(a.value)}&body=${e(t.value)}`)], ["Aplicativo", "email", "teal", () => via(`mailto:${e(c.email)}?subject=${e(a.value)}&body=${e(t.value.replace(/\n/g, "\r\n"))}`)], tel && ["WhatsApp", "zap", "verde", () => via(`https://wa.me/${tel.length <= 11 ? "55" : ""}${tel}?text=${e(t.value)}`)], ["Copiar", "copiar", "cinza", async () => { try { await navigator.clipboard.writeText(t.value); via(); } catch (x) { recado("Não deu para copiar.", true); } }]].filter(Boolean).map(([n, i, cor, fn]) => h("button.ac", { type: "button", onclick: fn }, ic(i, cor), n))), h("p.nota", "Sai do e-mail que estiver aberto no navegador. Ao tocar, fica marcado como mandado."));
    });
  }
  function fTextos() {
    janela("Mudar os textos", (cp) => {
      const tx = Object.assign({}, D.cfg.emails), s = sel(X.EMAILS.map((m) => [m.id, m.nome])), a = inp("", { maxlength: 150 }), t = h("textarea", { rows: 9, maxlength: 3000 }), de = (id) => Object.assign({}, X.EMAILS.find((m) => m.id === id), tx[id]), guarda = () => { const o = X.EMAILS.find((m) => m.id === s.value); if (a.value === o.assunto && t.value === o.texto) delete tx[o.id]; else tx[o.id] = { assunto: a.value, texto: t.value }; }, pinta = () => { a.value = de(s.value).assunto; t.value = de(s.value).texto; };
      s.onchange = pinta; a.oninput = t.oninput = guarda; pinta(); cp.append(campo("Qual e-mail", s), campo("Assunto", a), campo("Texto", t, "{nome}, {clinica}, {data}, {valor} e {link} são trocados sozinhos."), bt("Voltar ao texto original", "atual", () => { delete tx[s.value]; pinta(); }));
      return { rot: "Salvar", fn: () => salvarCfg(Object.assign({}, D.cfg, { emails: tx })) };
    });
  }
  const cupomTx = (k) => (k.tipo === "gratis" ? plural(k.valor, "dia grátis", "dias grátis") : k.valor + "% de desconto" + (k.meses ? " por " + plural(k.meses, "mês", "meses") : ", sem prazo")), copiar = async (t, ok) => { try { await navigator.clipboard.writeText(t); recado(ok); } catch (e) { recado("Não deu para copiar.", true); } };
  function telaCupons() {
    const muda = async (k, ativo) => { try { if (exemplo) k.ativo = ativo; else await rest("dono_cupons?codigo=eq." + encodeURIComponent(k.codigo), "PATCH", { ativo }, { Prefer: "return=minimal" }); await recarregar(); } catch (e) { recado(e.message, true); } }, ind = D.usos.filter((u) => u.quem);
    const estado = (k) => (!k.ativo ? ["Pausado", "cinza"] : k.validade && k.validade < hoje ? ["Venceu", "cinza"] : k.limite && k.usos >= k.limite ? ["Esgotado", "amar"] : ["Valendo", "verde"]);
    return [cartao("Cupons", null, D.cupons.length ? h("div.lista", D.cupons.map((k) => h("div.lin.qb", ic("desconto", "laranja"), h("span.tx", h("b", k.codigo), h("small", [cupomTx(k), k.usos + (k.limite ? " de " + k.limite : "") + (k.usos === 1 && !k.limite ? " uso" : " usos"), k.validade && "até " + dBR(k.validade)].filter(Boolean).join(" · "))), h("span.dir.cp-a", chip(estado(k)), icBt("Copiar o link do cupom " + k.codigo, "copiar", () => copiar(APP + "?codigo=" + k.codigo, "Link do cupom copiado.")), bt(k.ativo ? "Pausar" : "Ativar", null, () => muda(k, !k.ativo)))))) : vazio("Crie um cupom para dar dias grátis ou desconto a quem entrar com ele.")),
      cartao("Indicações", null, ind.length ? h("div.lista", ind.map((u) => h("div.lin", ic("gratis", "rosa"), h("span.tx", h("b", nomeDe(u.quem)), h("small", "Trouxe " + nomeDe(u.conta_id) + " em " + dBR(diaDe(u.criado_em)))), h("span.dir", chip(u.premiado_em ? ["Já ganhou", "verde"] : ["Esperando pagar", "amar"]))))) : vazio("Cada clínica tem um código em “Indicar e ganhar”, no menu do nome. Quem entrar por ele aparece aqui."), h("p.nota", "Cada conta usa um código só, uma vez. Os dias da indicação se mudam em Configurações."))];
  }
  function fCupom() {
    janela("Novo cupom", (cp) => {
      const cod = inp("", { maxlength: 24, placeholder: "SORRISO30", autocapitalize: "characters", autocomplete: "off" }), v = inp("30", { inputmode: "numeric" }), m = sel([["1", "1 mês"], ["2", "2 meses"], ["3", "3 meses"], ["6", "6 meses"], ["12", "1 ano"], ["0", "Sem prazo"]], "3"), lim = inp("", { inputmode: "numeric", placeholder: "Sem limite" }), val = inp("", { type: "date", min: hoje }), cv = campo("Quantos dias", v), cm = campo("Por quanto tempo", m), pinta = () => { const g = tp.valor() === "gratis"; cv.firstChild.textContent = g ? "Quantos dias" : "Desconto (%)"; cm.hidden = g; }, tp = escolha([["gratis", "Dias grátis"], ["pct", "Desconto"]], "gratis", pinta); pinta();
      cp.append(campo("Código", cod, "Só letras, números e traço."), tp, h("div.par", cv, cm), h("div.par", campo("Quantas clínicas podem usar", lim), campo("Vale até (opcional)", val)));
      return { rot: "Criar cupom", fn: async () => { const c = semAc(cod.value).toUpperCase().trim(), g = tp.valor() === "gratis"; if (!/^[A-Z0-9-]{3,24}$/.test(c)) { cod.focus(); throw new Error("O código precisa ter de 3 a 24 letras ou números, sem espaço."); } if (D.cupons.some((k) => k.codigo === c)) { cod.focus(); throw new Error("Já existe um cupom com esse código."); } const o = { codigo: c, tipo: tp.valor(), valor: Math.trunc(pedeNum(v, g ? "Dias" : "Desconto", 1, g ? 365 : 100)), meses: g || m.value === "0" ? null : Number(m.value), limite: lim.value.trim() ? Math.trunc(pedeNum(lim, "Limite", 1, 100000)) : null, validade: val.value ? pedeData(val) : null }; if (exemplo) D.cupons.unshift(Object.assign({ usos: 0, ativo: true }, o)); else await rest("dono_cupons", "POST", o, { Prefer: "return=minimal" }); recado("Cupom criado."); await recarregar(); } };
    });
  }
  /** Abre o sistema das clínicas com tudo liberado, sem conta de clínica. No painel solto (painel.html) vai para o link, que pede o login. */
  async function abrirPront() {
    if (!EXT) { location.href = "app"; return; }
    const g = await chrome.storage.local.get(["pd.conta.sessao", "pd.plano"]), t = Date.now(); if (!g["pd.conta.sessao"] && !(g["pd.plano"] || {}).assinado) await chrome.storage.local.set({ "pd.plano": { id: "clinica", inicio: t, dono: true, assinado: { id: "clinica", ciclo: "mes", desde: t, ate: new Date("2999-12-31T12:00:00").getTime(), vitalicio: true } } });
    location.href = "gtos.html?clinica=1";
  }

  // ------------------------------------------------------------ configurações
  function telaConfig() {
    const c = D.cfg, soc = (c.socios || []).map((s) => Object.assign({}, s)), cx = h("div.sls"), soma = h("p.nota"), num1 = (v) => inp(v ? String(v).replace(".", ",") : "", { inputmode: "decimal", placeholder: "0" }), imp = num1(c.imposto), res = num1(c.reserva), meta = num1(c.meta), I0 = Object.assign({ indicado: 15, quem: 30 }, c.indicacao), iN = inp(I0.indicado, { inputmode: "numeric" }), iQ = inp(I0.quem, { inputmode: "numeric" });
    const conta = () => { const t = Math.round(soc.reduce((x, s) => x + (Number(s.pct) || 0), 0) * 100) / 100; soma.textContent = t === 100 ? "Soma 100%." : "A soma está em " + t.toLocaleString("pt-BR") + "%. Precisa dar 100%."; soma.classList.toggle("ruim", t !== 100); return t === 100; };
    const pinta = () => { cx.replaceChildren(...soc.map((s, i) => h("div.sl", inp(s.nome, { "aria-label": "Nome do sócio", maxlength: 60, oninput: (e) => (s.nome = e.target.value) }), inp(String(s.pct).replace(".", ","), { "aria-label": "Porcentagem de " + (s.nome || "sócio"), inputmode: "decimal", oninput: (e) => { s.pct = num(e.target.value) || 0; conta(); } }), h("span", "%"), soc.length > 1 && icBt("Tirar " + (s.nome || "sócio"), "lixo", () => { if (D.retiradas.some((r) => r.socio === s.id)) return recado("Este sócio já tem retiradas. Deixe em 0% em vez de tirar.", true); soc.splice(i, 1); pinta(); })))); conta(); }; pinta();
    const pct = (e, r) => (e.value.trim() ? pedeNum(e, r, 0, 100) : 0);
    return [h("div.ola", h("h1", "Configurações")), h("div.duas.igual", cartao("Sócios", bt("Novo sócio", "mais", () => { soc.push({ id: "s" + Date.now().toString(36), nome: "", pct: 0 }); pinta(); }), cx, soma, h("p.nota", "Se mudar a divisão, os saldos antigos são refeitos com a porcentagem nova. Antes de mudar, zerem os saldos com retiradas."), bt("Salvar sócios", null, async () => { try { if (soc.some((s) => !s.nome.trim())) throw new Error("Escreva o nome de cada sócio."); if (soc.some((s) => !(s.pct >= 0))) throw new Error("Confira as porcentagens."); if (!conta()) throw new Error("A soma precisa dar 100%."); await salvarCfg(Object.assign({}, D.cfg, { socios: soc })); } catch (e) { recado(e.message, true); } }, "pri")),
      cartao("Contas da empresa", null, campo("Imposto sobre o que entra (%)", imp, "Confirme com o contador."), campo("Reserva da empresa (%)", res, "Parte do lucro que fica guardada antes de dividir."), campo("Meta de clínicas pagando", meta), bt("Salvar", null, async () => { try { await salvarCfg(Object.assign({}, D.cfg, { imposto: pct(imp, "Imposto"), reserva: pct(res, "Reserva"), meta: meta.value.trim() ? Math.trunc(pedeNum(meta, "Meta", 0, 100000)) : 0 })); } catch (e) { recado(e.message, true); } }, "pri"))),
      cartao("Indicação", null, h("div.par", campo("Dias grátis para a clínica nova", iN), campo("Dias grátis para quem indicou", iQ, "Entram quando a clínica nova fizer o primeiro pagamento.")), bt("Salvar", null, async () => { try { await salvarCfg(Object.assign({}, D.cfg, { indicacao: { indicado: Math.trunc(pedeNum(iN, "Dias", 0, 365)), quem: Math.trunc(pedeNum(iQ, "Dias", 0, 365)) } })); } catch (e) { recado(e.message, true); } }, "pri")),
      cartao("Planos e preços", null, h("div.planos", PL.PLANOS.map((p) => h("div", h("b", p.nome), h("span", brl(p.mes) + " por mês"), h("span", brl(p.ano) + " por ano"), h("small", p.espTx)))), h("p.nota", "São os preços que aparecem no Prontudoc. Para mudar, peça uma nova versão. Para uma clínica só, use “Mudar o plano” na ficha dela.")),
      cartao("Esta conta", null, h("div.eb", bt("Abrir o Prontudoc", "vai", abrirPront), !exemplo && bt("Trocar a senha", null, fSenha), bt(exemplo ? "Sair do exemplo" : "Sair", "sair", sair, "ruim")), h("p.nota", "Vocês dois usam o mesmo login. Se alguém descobrir a senha, troque aqui."))];
  }
  const senhaOk = (s) => s.length >= 8 && /[a-z]/i.test(s) && /\d/.test(s), SENHA_RUIM = "A senha precisa ter pelo menos 8 caracteres, com letras e números.";
  function fSenha() { janela("Trocar a senha", (cp) => { const s = inp("", { type: "password", autocomplete: "new-password", maxlength: 72 }); cp.append(campo("Nova senha", s, "Pelo menos 8 caracteres, com letras e números.")); return { rot: "Trocar", fn: async () => { if (!senhaOk(s.value)) { s.focus(); throw new Error(SENHA_RUIM); } await K.novaSenha(s.value); recado("Senha trocada."); } }; }); }
  async function sair() { if (exemplo) { exemplo = false; D = null; history.replaceState(null, "", location.pathname); } else await K.sair(); D = null; telaEntrar(); }

  // ------------------------------------------------------------ casca
  const ABAS = [["geral", "Visão geral", "geral", "azul", telaGeral], ["clientes", "Clientes", "clientes", "teal", telaClientes], ["dinheiro", "Financeiro", "dinheiro", "verde", telaDinheiro], ["erros", "Problemas", "erros", "verm", telaErros], ["avisos", "Divulgação", "avisos", "laranja", telaDivulgar], ["config", "Configurações", "config", "cinza", telaConfig]];
  const marca = (fora) => h("span.marca", h("img", { src: EXT || /dono\.html$/.test(location.pathname) ? "icons/icon-128.png" : "img/prontudoc-simbolo.svg", alt: "" }), h("span", h("b", "Prontudoc"), !fora && h("small", "Painel do dono")));
  function ir(a) { aba = a; try { history.replaceState(null, "", location.pathname + location.search + "#" + a); } catch (e) { /* ok */ } desenhar(); scrollTo(0, 0); }
  // R9.78: no celular e no tablet em pé, a barra solta (src/shared/barra-cel.js)
  let barraCel = null; const CORB = { azul: "#3F6FC9", teal: "#168A96", verde: "#1B8F66", verm: "#C2415A", laranja: "#DB6F55", cinza: "#6F7885" }, atualizar = async () => { await recarregar(); recado("Atualizado."); };
  function barra(at, nov) {
    barraCel = barraCel || PDBarra.monta({ rotulo: "Partes do painel", larg: 680 }); const av = { erros: nov, clientes: at && semFalar().length };
    barraCel.pinta(!at ? [] : [...ABAS.map(([id, t, i, cor], n) => ({ id, nome: id === "geral" ? "Geral" : t, svg: ic(i).innerHTML, cor: CORB[cor], ativo: id === at, aviso: av[id] ? String(av[id]) : "", fixo: n < 4, ir: () => ir(id) })), { id: "atualizar", nome: "Atualizar", svg: ic("atual").innerHTML, cor: "#7A5CCB", ir: atualizar }]);
  }
  function desenhar() {
    if (!D) return; const nov = X.juntarErros(D.erros).filter((e) => e.estado === "novo").length, at = ABAS.find((a) => a[0] === aba) || ABAS[0], foco = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.aba;
    app.className = "app"; app.replaceChildren(h("header.topo-b", marca(), h("nav", { "aria-label": "Partes do painel" }, ABAS.map(([id, t, i, cor]) => h("button", { type: "button", "data-aba": id, "aria-current": id === at[0] ? "page" : null, onclick: () => ir(id) }, ic(i, cor), h("span.co", t), h("span.cu", t === "Visão geral" ? "Geral" : t === "Configurações" ? "Ajustes" : t === "Divulgação" ? "Divulgar" : t), id === "erros" && nov > 0 && h("em", { "aria-label": nov + " novos" }, String(nov)), id === "clientes" && semFalar().length > 0 && h("em", { "aria-label": semFalar().length + " pedidos de contato" }, String(semFalar().length))))), icBt("Atualizar", "atual", atualizar)), !exemplo ? "" : h("p.faixa", "Exemplo com dados inventados. ", h("button", { type: "button", onclick: sair }, "Entrar de verdade")), h("main", at[4]()));
    barra(at[0], nov); if (foco) { const b = app.querySelector(`[data-aba="${foco}"]`); if (b) b.focus(); }
  }
  function telaEntrar(msg) {
    if (barraCel) barra(null);
    const l = inp("", { autocomplete: "username", autocapitalize: "none", spellcheck: "false" }), s = inp("", { type: "password", autocomplete: "current-password" }), er = h("p.erro", { role: "alert" }, msg || ""), b = h("button.bt.pri.larg", { type: "submit" }, "Entrar");
    const f = h("form.card.entrar", { onsubmit: async (e) => { e.preventDefault(); er.textContent = ""; b.disabled = true; try { await K.entrar(l.value, s.value); await abrir(); } catch (x) { er.textContent = x.message; b.disabled = false; } } }, marca(true), campo("Login", l), campo("Senha", s), er, b, h("button.lnk", { type: "button", onclick: async () => { const v = l.value.trim(); if (!v) { er.textContent = "Digite o login acima e toque de novo."; return l.focus(); } try { if (K.ehDono(v)) await K.esqueci(v); telaCodigo(v); } catch (x) { er.textContent = x.message; } } }, "Esqueci a senha")); app.className = "app fora"; app.replaceChildren(f); l.focus();
  }
  /** R9.74: o código que chega no e-mail abre a tela de criar a senha. */
  function telaCodigo(login) {
    const c = inp("", { inputmode: "numeric", autocomplete: "one-time-code", maxlength: 12 }), er = h("p.erro", { role: "alert" }), b = h("button.bt.pri.larg", { type: "submit" }, "Continuar");
    app.className = "app fora"; app.replaceChildren(h("form.card.entrar", { onsubmit: async (e) => { e.preventDefault(); er.textContent = ""; b.disabled = true; try { const s = await K.porCodigo("recovery", login, c.value); await K.guardar(s); telaSenha(); } catch (x) { er.textContent = x.message; b.disabled = false; c.focus(); } } }, marca(true), campo("Código do e-mail", c, "Se houver uma conta com esse login, o código de 8 números chega em até 2 minutos. Olhe também o spam."), er, b, h("button.lnk", { type: "button", onclick: () => telaEntrar() }, "Voltar"))); c.focus();
  }
  /** Primeiro acesso (convite) ou senha esquecida: cria a senha antes de abrir. */
  function telaSenha() {
    const s = inp("", { type: "password", autocomplete: "new-password", maxlength: 72 }), er = h("p.erro", { role: "alert" }), b = h("button.bt.pri.larg", { type: "submit" }, "Salvar e entrar");
    app.className = "app fora"; app.replaceChildren(h("form.card.entrar", { onsubmit: async (e) => { e.preventDefault(); er.textContent = ""; if (!senhaOk(s.value)) { er.textContent = SENHA_RUIM; return s.focus(); } b.disabled = true; try { await K.novaSenha(s.value); await abrir(); } catch (x) { er.textContent = x.message; b.disabled = false; } } }, marca(), campo("Crie a senha do painel", s, "Pelo menos 8 caracteres, com letras e números. Vocês dois usam a mesma."), er, b)); s.focus();
  }
  async function abrir() {
    if (!exemplo && !(await K.usuario())) return telaEntrar();
    try { await carregar(); } catch (e) { if (e.status === 401 || e.status === 403 || /negado|dono_/.test(JSON.stringify(e.dados || ""))) { await K.sair(); return telaEntrar("Login ou senha incorretos."); } app.className = "app fora"; return app.replaceChildren(h("div.card.entrar", marca(), h("p", e.message), bt("Tentar de novo", "atual", abrir, "pri"))); }
    const a = location.hash.slice(1); if (ABAS.some((x) => x[0] === a)) aba = a; desenhar();
  }
  addEventListener("hashchange", () => { const a = location.hash.slice(1); if (D && a !== aba && ABAS.some((x) => x[0] === a)) { aba = a; desenhar(); } });
  // vocês dois usam a mesma conta: ao voltar para a tela, busca o que o outro mudou (se nenhuma janela estiver aberta)
  let visto = Date.now(); document.addEventListener("visibilitychange", () => { if (document.hidden) { visto = Date.now(); return; } if (D && !exemplo && Date.now() - visto > 60000 && !document.querySelector(".veu") && aba !== "config") recarregar(); });
  (async () => {
    const r = await K.lerRetorno(location.href).catch(() => null); if (r) history.replaceState(null, "", location.pathname);
    if (r && r.erro) return telaEntrar("Este link venceu ou já foi usado. Peça outro.");
    if (r && r.ok && /recovery|invite/.test(r.tipo)) return telaSenha();
    abrir();
  })();
})();
