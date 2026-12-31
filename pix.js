// Prontudoc R9.51 · receber: Pix com QR Code, boleto e link de cartão, sem sair do Prontudoc.
// - Pix direto: o código é montado aqui, com a chave da clínica. O dinheiro vai do banco do paciente para o banco da clínica: sem empresa no meio.
//   Ninguém avisa que caiu: quem recebe confere no banco e confirma.
// - Boleto, cartão e Pix com baixa sozinha: pela conta Asaas da própria clínica (rota /prontudoc/cobrar). A chave do Asaas fica só no servidor, embaralhada.
// "pd.cobrar" = { chave, nome, cidade, asaas }. As cobranças ficam em "fin.boletos", com { cob: { tipo, id, link } }.
(function (root) {
  "use strict";
  const CFG = "pd.cobrar", BOL = "fin.boletos", so = (t) => String(t == null ? "" : t).replace(/\D/g, ""), n = (v) => Number(v) || 0;
  const brl = (v) => n(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), cts = (v) => Math.round(n(v) * 100);

  // ------------------------------------------------------------ Pix (BR Code do Banco Central)
  const cpfOk = (d) => { if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false; for (let t = 9; t < 11; t++) { let s = 0; for (let i = 0; i < t; i++) s += d[i] * (t + 1 - i); if (((s * 10) % 11) % 10 !== +d[t]) return false; } return true; };
  const cnpjOk = (d) => { if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false; for (let t = 12; t < 14; t++) { let s = 0, p = t - 7; for (let i = 0; i < t; i++) { s += d[i] * p--; if (p < 2) p = 9; } if ((s % 11 < 2 ? 0 : 11 - (s % 11)) !== +d[t]) return false; } return true; };
  /** Descobre o tipo da chave e devolve como o banco espera. null = não é uma chave.
   *  CPF e celular têm 11 números: vale o CPF se a conta dele fecha, a não ser que venha escrito como telefone. */
  function chavePix(t) {
    const s = String(t || "").trim(), d = so(s);
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return s.length <= 77 ? { tipo: "E-mail", chave: s.toLowerCase() } : null;
    if (/^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(s)) return { tipo: "Chave aleatória", chave: s.toLowerCase().replace(/-/g, "").replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-") };
    if (!/^[\d\s().+/-]+$/.test(s)) return null;
    if (d.length === 14 && cnpjOk(d)) return { tipo: "CNPJ", chave: d };
    if (d.length === 11 && cpfOk(d) && !/[()+]/.test(s)) return { tipo: "CPF", chave: d };
    const f = (s.startsWith("+") || d.length > 11) && d.startsWith("55") ? d.slice(2) : d;
    return /^[1-9]\d(9\d{8}|[2-5]\d{7})$/.test(f) ? { tipo: "Telefone", chave: "+55" + f } : null;
  }
  const crc16 = (t) => { let c = 0xffff; for (let i = 0; i < t.length; i++) { c ^= t.charCodeAt(i) << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return c.toString(16).toUpperCase().padStart(4, "0"); };
  const ascii = (t, max) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 .-]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
  /** Código Pix "copia e cola". valor 0 = o paciente digita. */
  function pix(o) {
    const c = (id, v) => id + String(v.length).padStart(2, "0") + v, v = cts(o.valor);
    const t = c("00", "01") + c("26", c("00", "br.gov.bcb.pix") + c("01", o.chave)) + c("52", "0000") + c("53", "986") + (v > 0 ? c("54", (v / 100).toFixed(2)) : "") + c("58", "BR") + c("59", ascii(o.nome, 25) || "CLINICA") + c("60", ascii(o.cidade, 15) || "BRASIL") + c("62", c("05", String(o.txid || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***")) + "6304";
    return t + crc16(t);
  }

  // ------------------------------------------------------------ QR Code (ISO 18004, modo byte, correção M, até a versão 13 = 331 letras; um Pix usa até 10)
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22], BLO = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9];
  const vezes = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) { r = (r << 1) ^ ((r >>> 7) * 0x11d); r ^= ((b >>> i) & 1) * a; } return r; };
  const brutos = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r >> 3; };
  const alinha = (v) => { if (v < 2) return []; const q = Math.floor(v / 7) + 2, p = Math.floor((v * 8 + q * 3 + 5) / (q * 4 - 4)) * 2, r = [6]; for (let x = v * 4 + 10; r.length < q; x -= p) r.splice(1, 0, x); return r; };
  const MASC = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];
  function qr(texto) {
    const dados = new TextEncoder().encode(texto), cabe = (k) => brutos(k) - ECC[k] * BLO[k]; let v = 1;
    while (v <= 13 && dados.length + (v < 10 ? 2 : 3) > cabe(v)) v++;
    if (v > 13) throw new Error("Texto grande demais para o QR Code.");
    const bits = [], poe = (val, q) => { for (let i = q - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    poe(4, 4); poe(dados.length, v < 10 ? 8 : 16); for (const b of dados) poe(b, 8);
    const cap = cabe(v) * 8; poe(0, Math.min(4, cap - bits.length)); poe(0, (8 - (bits.length % 8)) % 8);
    for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) poe(p, 8);
    const cod = []; for (let i = 0; i < bits.length; i += 8) cod.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
    // correção de erro por bloco e mistura dos blocos
    const g = ECC[v], div = new Array(g).fill(0); div[g - 1] = 1; let raiz = 1;
    for (let i = 0; i < g; i++) { for (let j = 0; j < g; j++) { div[j] = vezes(div[j], raiz); if (j + 1 < g) div[j] ^= div[j + 1]; } raiz = vezes(raiz, 2); }
    const nb = BLO[v], tot = brutos(v), curtos = nb - (tot % nb), lc = Math.floor(tot / nb), bl = []; let k = 0;
    for (let i = 0; i < nb; i++) {
      const d = cod.slice(k, k + lc - g + (i < curtos ? 0 : 1)); k += d.length;
      const r = new Array(g).fill(0); for (const b of d) { const f = b ^ r.shift(); r.push(0); div.forEach((c, j) => { r[j] ^= vezes(c, f); }); }
      if (i < curtos) d.push(-1); bl.push(d.concat(r));
    }
    const fim = []; for (let i = 0; i < bl[0].length; i++) for (const b of bl) if (b[i] >= 0) fim.push(b[i]);
    // desenho
    const T = v * 4 + 17, m = Array.from({ length: T }, () => new Array(T).fill(0)), fx = Array.from({ length: T }, () => new Array(T).fill(false));
    const F = (x, y, e) => { if (x >= 0 && y >= 0 && x < T && y < T) { m[y][x] = e ? 1 : 0; fx[y][x] = true; } };
    for (let i = 0; i < T; i++) { F(6, i, i % 2 === 0); F(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [T - 4, 3], [3, T - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const q = Math.max(Math.abs(dx), Math.abs(dy)); F(cx + dx, cy + dy, q !== 2 && q !== 4); }
    const al = alinha(v), ult = al.length - 1;
    al.forEach((cx, i) => al.forEach((cy, j) => { if ((i === 0 && j === 0) || (i === 0 && j === ult) || (i === ult && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) F(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const formato = (mk) => {
      let r = mk; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((mk << 10) | r) ^ 0x5412, B = (i) => (b >>> i) & 1;
      for (let i = 0; i <= 5; i++) F(8, i, B(i));
      F(8, 7, B(6)); F(8, 8, B(7)); F(7, 8, B(8)); for (let i = 9; i < 15; i++) F(14 - i, 8, B(i));
      for (let i = 0; i < 8; i++) F(T - 1 - i, 8, B(i));
      for (let i = 8; i < 15; i++) F(8, T - 15 + i, B(i));
      F(8, T - 8, 1);
    };
    formato(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const a = T - 11 + (i % 3), c = Math.floor(i / 3), e = (b >>> i) & 1; F(a, c, e); F(c, a, e); } }
    let i = 0;
    for (let d = T - 1; d >= 1; d -= 2) { if (d === 6) d = 5; for (let w = 0; w < T; w++) for (let j = 0; j < 2; j++) { const x = d - j, y = ((d + 1) & 2) === 0 ? T - 1 - w : w; if (!fx[y][x] && i < fim.length * 8) { m[y][x] = (fim[i >> 3] >>> (7 - (i & 7))) & 1; i++; } } }
    const vira = (mk) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (!fx[y][x] && MASC[mk](x, y) === 0) m[y][x] ^= 1; };
    const nota = () => {
      let p = 0, esc = 0;
      for (const vert of [false, true]) for (let a = 0; a < T; a++) {
        let cor = -1, run = 0, h = "";
        for (let b = 0; b < T; b++) { const c = vert ? m[b][a] : m[a][b]; h += c; if (c === cor) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else { cor = c; run = 1; } }
        for (const pad of ["10111010000", "00001011101"]) for (let z = h.indexOf(pad); z >= 0; z = h.indexOf(pad, z + 1)) p += 40;
      }
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { esc += m[y][x]; if (x < T - 1 && y < T - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3; }
      return p + Math.floor(Math.abs(esc * 20 - T * T * 10) / (T * T)) * 10;
    };
    let bom = 0, menor = Infinity;
    for (let mk = 0; mk < 8; mk++) { vira(mk); formato(mk); const p = nota(); if (p < menor) { menor = p; bom = mk; } vira(mk); }
    vira(bom); formato(bom); return m;
  }
  /** Desenho do QR Code: sempre preto no branco, com a borda que o aplicativo do banco precisa. */
  function qrSvg(texto) {
    const m = qr(texto), T = m.length + 8; let d = "";
    m.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x]) { let q = 1; while (l[x + q]) q++; d += `M${x + 4} ${y + 4}h${q}v1h-${q}z`; x += q; } });
    return `<svg viewBox="0 0 ${T} ${T}" role="img" aria-label="QR Code Pix" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${T}v${T}H0z"/><path fill="#000" d="${d}"/></svg>`;
  }

  // ------------------------------------------------------------ taxas do Asaas (página oficial de preços; preço normal, sem a promoção dos 3 primeiros meses)
  const TAXAS = { em: "24/12/2026", pix: 1.99, boleto: 1.99, cartaoFixo: 0.49, cartao: [[1, 2.99], [6, 3.49], [12, 3.99]] };
  /** Quanto a empresa de pagamento desconta. parc = parcelas (cada boleto pago tem a sua taxa; no cartão é uma porcentagem do total). */
  function taxa(tipo, valor, parc) {
    const q = Math.max(1, Math.trunc(n(parc))), v = cts(valor);
    const t = tipo === "cartao" ? cts(TAXAS.cartaoFixo) + Math.round((v * TAXAS.cartao.find((x) => q <= x[0])[1]) / 100) : cts(TAXAS[tipo]) * (tipo === "boleto" ? q : 1);
    return { taxa: t / 100, cai: Math.max(0, v - t) / 100 };
  }

  // ------------------------------------------------------------ configuração, servidor e "fin.boletos"
  async function cfg() { try { return (await chrome.storage.local.get(CFG))[CFG] || {}; } catch (e) { return {}; } }
  const guardar = async (o) => { const c = { ...(await cfg()), ...o }; await chrome.storage.local.set({ [CFG]: c }); return c; };
  const servidor = async (corpo) => { if (root.SMVivo && ["ligar", "desligar"].includes(corpo.acao)) SMVivo.soClinica(); try { return await root.SMConta.funcao("prontudoc/cobrar", corpo); } catch (e) { throw new Error((e.dados && e.dados.erro) || e.message); } };
  const lerBol = async () => (await chrome.storage.local.get(BOL))[BOL] || [];
  const trava = (fn) => (root.navigator && root.navigator.locks ? root.navigator.locks.request("pd-boletos", fn) : fn());
  /** Muda "fin.boletos" sem uma aba apagar o que a outra gravou. fn recebe a lista e pode devolver outra. */
  const mudarBol = (fn) => trava(async () => { const l = await lerBol(), r = await fn(l); await chrome.storage.local.set({ [BOL]: Array.isArray(r) ? r : l }); });
  const mudarUm = (id, fn) => mudarBol((l) => { const b = l.find((x) => x.id === id); if (b) fn(b); });

  /** Cobranças pagas no Asaas entram sozinhas no paciente e no Financeiro. Uma vez só: o pagamento guarda o código da cobrança. Devolve quantas mudaram. */
  const conferir = (so) => (root.navigator && root.navigator.locks ? root.navigator.locks.request("pd-cobrar", () => conferirJa(so)) : conferirJa(so)); // so = [ids de "fin.boletos"]: confere só esses
  /** R9.99 · o que o paciente mandou pagar na página dele: a cobrança do Asaas entra em "A receber" com os procedimentos escolhidos (a baixa é a mesma de sempre); o Pix direto vira só um aviso no sino, porque ninguém confirma que caiu. */
  async function trazerDoSite() {
    const c = await cfg(); if (!c.asaas && !c.chave) return 0; let lista; try { lista = (await servidor({ acao: "doSite" })).lista || []; } catch (e) { return 0; } if (!lista.length) return 0; // servidor antigo ou sem internet: tenta na próxima
    const F = root.SMFin, novas = [], ok = [], AV = "pd.wa.novas";
    for (const x of lista) {
      const p = await root.SMRxDB.pacientes.obter(x.paciente); if (!p) continue; ok.push(x.id); // ficha que não está neste aparelho: quem tem é que recebe
      if (x.tipo === "direto") { novas.push({ id: x.id, t: p.nome + " avisou que pagou " + brl(x.valor) + " por Pix", s: "Confira no banco e dê a baixa na ficha.", dia: "" }); continue; }
      const id = "st" + x.id; await mudarBol((l) => { if (!l.some((b) => b.cob && b.cob.id === x.id)) l.push({ id, grupo: id, pacienteId: p.id, nome: p.nome || "", valor: x.valor, venc: x.em || F.hoje(), n: 1, de: 1, pago: false, ...(x.desconto ? { desconto: x.desconto } : {}), itens: x.itens, igual: 1, site: 1, cob: { tipo: x.tipo, id: x.id, link: x.link } }); });
    }
    if (novas.length) { const l = (await chrome.storage.local.get(AV))[AV] || []; await chrome.storage.local.set({ [AV]: novas.filter((n) => !l.some((y) => y.id === n.id)).concat(l).slice(0, 30) }); }
    if (ok.length) await servidor({ acao: "doSite", ok }).catch(() => {}); return ok.length;
  }
  const avisaFicha = () => { try { const c = new BroadcastChannel("pd-vivo"); c.postMessage("fichas"); c.close(); } catch (e) { /* sem canal */ } }; // a ficha aberta junta o pagamento antes de salvar, para não apagar a baixa
  const FORMA = { cartao: "Cartão de crédito", pix: "Pix", boleto: "Boleto" };
  /** R9.99 · a baixa de uma parcela, uma vez só (o pagamento guarda a chave dela). Primeiro os procedimentos da cobrança; o que sobrar vira crédito. Multa, juros e mensalidade entram no Financeiro sem abater o tratamento (fora).
   *  o = { forma, data, valor, extra, taxa, festa }. */
  async function baixar(b, o) {
    const DB = root.SMRxDB, F = root.SMFin, p = await DB.pacientes.obter(b.pacienteId), chave = (b.cob && b.cob.id) || "bol:" + b.id, data = o.data || F.hoje(), valor = o.valor == null ? b.valor : o.valor;
    if (p && !(p.pagamentos || []).some((g) => g.cob === chave)) {
      const pri = (i) => ((b.itens || []).includes(i.id) ? 0 : i.status === "feito" ? 1 : 2), mais = [];
      const deve = b.mens ? [] : (await DB.itens.listar(p.id)).filter((i) => !i.pago && F.falta(p, i) > 0 && (!b.igual || (b.itens || []).includes(i.id))).sort((a, z) => pri(a) - pri(z));
      if (b.mens) mais.push({ valor, desc: b.desc || "Mensalidade", mens: b.mens, fora: 1 }); if (o.extra) mais.push({ valor: o.extra, desc: "Multa e juros do atraso", fora: 1 });
      await F.receberVarios(p, deve, { valor: b.mens ? 0 : valor, desconto: b.desconto || 0, forma: o.forma, data, cob: chave, igual: !!b.igual, mais, festa: o.festa }); avisaFicha();
    }
    await mudarUm(b.id, (y) => { y.pago = true; y.pagoEm = data; if (o.taxa) y.taxa = o.taxa; if (o.solta) delete y.cob; });
  }
  async function conferirJa(so) {
    const eu = root.SMClin && (await root.SMClin.usuarioAtual()); if (eu && eu.pode.direto) return 0; const doSite = so ? 0 : await trazerDoSite(); if (!(await cfg()).asaas) return doSite; // a baixa sozinha é do aparelho da clínica: dois ao mesmo tempo dariam baixa em dobro
    const abertas = (await lerBol()).filter((b) => b.cob && !b.pago && (!so || so.includes(b.id))); let novas = doSite;
    for (let k = 0; k < abertas.length; k += 40) {
      const lote = abertas.slice(k, k + 40), { lista } = await servidor({ acao: "ver", ids: lote.map((b) => b.cob.id) });
      for (const x of lista) {
        const b = lote.find((y) => y.cob.id === x.id); if (!b) continue;
        if (x.s === "cancelada") { await mudarUm(b.id, (y) => { delete y.cob; }); novas++; } // cancelada no Asaas: volta a ser parcela anotada à mão
        if (x.s !== "pago") continue;
        await baixar(b, { forma: FORMA[b.cob.tipo], data: x.data, valor: x.valor, extra: x.extra, taxa: x.taxa }); novas++;
      }
    }
    return novas;
  }
  /** Cria no Asaas e guarda em "fin.boletos". o = { tipo, pac, valor, venc, parcelas, desconto, itens } */
  async function criar(o) {
    const p = o.pac, r = await servidor({ acao: "criar", tipo: o.tipo, nome: p.nome || "", cpf: so(p.cpf), valor: o.valor, venc: o.venc, parcelas: o.parcelas || 1, ...(o.atraso ? { multa: 2, juros: 1 } : {}) });
    const grupo = "bl" + Date.now().toString(36), l = r.cobrancas;
    const novas = l.map((c, k) => ({ ...o.leva, em: root.SMFin.hoje(), id: grupo + k, grupo, pacienteId: p.id, nome: p.nome || "", valor: c.valor, venc: c.venc, n: k + 1, de: l.length, pago: false, ...(k === 0 && o.desconto ? { desconto: o.desconto } : {}), itens: (o.itens || []).map((i) => i.id), ...(o.igual ? { igual: 1 } : {}), cob: { tipo: o.tipo, id: c.id, link: c.link, ...(c.pix ? { pix: c.pix } : {}), ...(o.tipo === "cartao" ? { vezes: o.parcelas || 1 } : {}) } }));
    await mudarBol((x) => { x.push(...novas); }); return novas;
  }
  /** Tira a cobrança do Asaas: o paciente não consegue mais pagar por ela. */
  const cancelar = (b) => servidor({ acao: "cancelar", id: b.cob.id });
  /** R9.99 · combinou outra data: muda no Asaas (o link continua o mesmo) e aqui. */
  async function adiar(b, venc) { if (b.cob) await servidor({ acao: "adiar", id: b.cob.id, venc }); await mudarUm(b.id, (y) => { y.venc = venc; delete y.cobrado; delete y.av; }); }
  /** R9.99 · mensalidade: cria a cobrança de uma parcela que já existe em "fin.boletos". O servidor não cria duas para a mesma parcela. */
  async function cobrarParcela(b, pac, tipo) {
    const c = (await servidor({ acao: "criar", tipo, nome: pac.nome || "", cpf: so(pac.cpf), valor: b.valor, venc: b.venc, parcelas: 1, ref: b.id })).cobrancas[0];
    await mudarUm(b.id, (y) => { y.cob = { tipo, id: c.id, link: c.link, ...(c.pix ? { pix: c.pix } : {}) }; });
  }

  // ------------------------------------------------------------ R9.99 · Asaas Tap: o Asaas não diz de quem é a venda. Guarda quem estava pagando, acha a venda parecida e PERGUNTA. Nunca dá baixa sozinho.
  const TAP = "fin.tap", lerTap = async () => (await chrome.storage.local.get(TAP))[TAP] || [], mudarTap = (fn) => trava(async () => { await chrome.storage.local.set({ [TAP]: fn(await lerTap()) }); });
  const quando = (h) => Date.parse(h.replace(" ", "T") + ":00-03:00"), diaDe = (ms) => new Date(ms - 108e5).toISOString().slice(0, 10); // hora de Brasília
  /** Casa cada espera com a venda de mesmo valor mais perto dela: de 10 minutos antes a 90 depois, ou no mesmo dia se o Asaas não disse a hora. usados = códigos que já têm dono. Devolve [{ e, v }]. */
  function casaTap(esperas, vendas, usados) {
    const livres = vendas.filter((v) => !usados.has(v.id)), out = [];
    for (const e of esperas.slice().sort((a, b) => a.em - b.em)) {
      const dist = (v) => (v.hora ? (quando(v.hora) - e.em) / 6e4 : v.dia === diaDe(e.em) ? 60 : 1e9), l = livres.filter((v) => cts(v.valor) === cts(e.valor) && !(e.nao || []).includes(v.id) && dist(v) >= -10 && dist(v) <= 90).sort((a, b) => Math.abs(dist(a)) - Math.abs(dist(b)));
      if (l[0]) { out.push({ e, v: l[0] }); livres.splice(livres.indexOf(l[0]), 1); }
    }
    return out;
  }
  /** Vendas do Asaas que podem ser de quem estava pagando. Só fala com o servidor se houver alguém em espera. */
  async function acharTap() {
    const l = (await lerTap()).filter((e) => Date.now() - e.em < 2 * 864e5); if (!l.length || !(await cfg()).asaas) return [];
    const { lista } = await servidor({ acao: "tap", de: diaDe(Math.min(...l.map((e) => e.em))) }), usados = new Set((await lerBol()).map((b) => b.cob && b.cob.id));
    for (const p of await root.SMRxDB.pacientes.todos()) for (const g of p.pagamentos || []) if (g.cob) usados.add(g.cob);
    return casaTap(l, lista || [], usados);
  }
  const tiraTap = (id) => mudarTap((l) => l.filter((e) => e.id !== id && Date.now() - e.em < 2 * 864e5));
  /** A pessoa confirmou: grava no paciente com o código da venda, para não valer duas vezes. */
  async function confirmaTap({ e, v }) {
    const DB = root.SMRxDB, F = root.SMFin, p = await DB.pacientes.obter(e.pacienteId); if (!p) return;
    if (!(p.pagamentos || []).some((g) => g.cob === v.id)) { const its = (await DB.itens.listar(p.id)).filter((i) => (e.itens || []).includes(i.id) && !i.pago && F.falta(p, i) > 0); await F.receberVarios(p, its, { valor: e.valor, desconto: e.desconto || 0, igual: !!e.igual, forma: e.debito ? "Cartão de débito" : "Cartão de crédito", data: v.dia, cob: v.id, festa: true }); avisaFicha(); }
    await tiraTap(e.id); F.avisar(); root.dispatchEvent(new Event("pd-cobrar"));
  }
  /** "Achei um pagamento de R$ X às 14:32. É deste paciente?" */
  function perguntaTap(x, depois) {
    const C = root.SMClin, r = C.el("div", "rc-tap"), ac = C.el("div", "cob-ac"), t = C.el("span"); t.append(C.el("b", "", "Achei um pagamento de " + brl(x.v.valor) + (x.v.hora ? " às " + x.v.hora.slice(11) : " em " + C.dataBR(x.v.dia))), C.el("small", "", "É de " + (x.e.nome || "deste paciente") + "?"));
    const some = (fn) => async () => { for (const b of ac.children) b.disabled = true; try { await fn(); r.remove(); depois(); } catch (e) { C.toast(e.message); for (const b of ac.children) b.disabled = false; } };
    ac.append(C.btn("Não é", "sm", null, some(() => mudarTap((l) => { const e = l.find((y) => y.id === x.e.id); if (e) e.nao = [...(e.nao || []), x.v.id]; return l; }))), C.btn("Sim, dar baixa", "pri sm", "check", some(() => confirmaTap(x)))); r.append(t, ac); return r;
  }

  /** Mensagem pronta para o WhatsApp. l = cobranças do mesmo pedido. */
  function mensagem(l, nome, clinica) {
    const C = root.SMClin, b = l[0], oi = "Olá, " + C.primeiroNome(nome) + "!", fim = clinica ? "\n\n" + clinica : "";
    if (b.cob.tipo === "cartao") return `${oi} Segue o link para pagar ${brl(b.valor)} no cartão${b.cob.vezes > 1 ? " em " + b.cob.vezes + " vezes" : ""}:\n${b.cob.link}${fim}`;
    if (b.cob.tipo === "pix") return `${oi} Segue o Pix de ${brl(b.valor)}. No link tem o QR Code e o código para copiar:\n${b.cob.link}${fim}`;
    if (l.length === 1) return `${oi} Segue o boleto${b.de > 1 ? " " + b.n + "/" + b.de : ""} de ${brl(b.valor)}, com vencimento em ${C.dataBR(b.venc)}:\n${b.cob.link}${fim}`;
    return `${oi} Seguem os ${l.length} boletos do seu tratamento, no total de ${brl(l.reduce((s, x) => s + cts(x.valor), 0) / 100)}:\n${l.map((x) => `\n${C.dataBR(x.venc)}: ${brl(x.valor)}\n${x.cob.link}`).join("")}${fim}`;
  }

  // ------------------------------------------------------------ telas
  const TIPO = { "Boleto": "boleto", "Cartão de crédito": "cartao" }, AVISO = "Essa taxa é do Asaas, a empresa que recebe para você. O Prontudoc não fica com nada.";
  const clinicaDe = async () => { const pf = await root.SMClin.perfil(); return pf.clinica || pf.dentista || ""; };
  async function copiar(t, ok) { try { await navigator.clipboard.writeText(t); root.SMClin.toast(ok); } catch (e) { root.SMClin.toast("Não consegui copiar. Segure o texto e copie à mão."); } }
  /** QR Code grande, valor e código para copiar. */
  function cartaoPix(codigo, valor, zap) {
    const { el, btn } = root.SMClin, cx = el("div", "cob-pix"), q = el("div", "cob-qr"), lado = el("div", "cob-lado"), ac = el("div", "cob-ac"); q.innerHTML = qrSvg(codigo);
    ac.append(btn("Copiar código", "sm", "file", () => copiar(codigo, "Código Pix copiado.")), btn("Mandar no WhatsApp", "sm", "wa", zap));
    lado.append(el("small", "", "Pix de"), el("b", "", brl(valor)), el("code", "", codigo), ac); cx.append(q, lado); return cx;
  }
  const CELULAR = () => { try { return matchMedia("(pointer:coarse)").matches && /Android|iPhone|iPad/i.test(navigator.userAgent); } catch (e) { return false; } };
  const ANDROID = () => /Android/i.test(navigator.userAgent), APP_ASAAS = "https://play.google.com/store/apps/details?id=asaas.asaas";
  /** R9.92 · Asaas Tap: o aplicativo do Asaas recebe o cartão por aproximação. O Asaas não deixa outro sistema mandar o valor nem avisar que passou: a pessoa digita lá e confirma aqui. */
  async function tap(o, vezes, debito) {
    const C = root.SMClin, v = o.valor(); if (!(v >= 1)) return C.toast("Digite o valor primeiro.");
    const pac = await o.pac(), id = "tp" + Date.now().toString(36); if (pac) await mudarTap((l) => [...l, { id, pacienteId: pac.id, nome: pac.nome || "", itens: o.itens().map((i) => i.id), valor: v, desconto: o.desconto(), igual: !!(o.igual && o.igual()), debito: !!debito, em: Date.now() }]);
    const M = C.modal("Aproximar o cartão"), ol = C.el("ol", "cob-passos"), b = C.el("b", "cob-tapv", brl(v)); for (const t of ["Abra o aplicativo Asaas e toque em Vender com Asaas Tap.", debito ? "Digite o valor acima e escolha débito." : vezes > 1 ? "Digite o valor acima e escolha crédito em " + vezes + " vezes." : "Digite o valor acima e escolha crédito à vista.", "Encoste o cartão ou o celular do paciente.", "Volte aqui e diga se o pagamento passou."]) ol.appendChild(C.el("li", "", t));
    M.body.append(b, ol, C.el("p", "cob-tx", "Se fechar esta janela, o Prontudoc procura a venda no Asaas e pergunta se é deste paciente."));
    const olha = setInterval(async () => { if (!M.m.isConnected) return clearInterval(olha); if (document.hidden) return; const x = (await acharTap().catch(() => [])).find((y) => y.e.id === id); if (!x || !M.m.isConnected) return; clearInterval(olha); M.body.prepend(perguntaTap(x, () => { M.fechar(); o.fechar(); })); }, 10000);
    M.foot.append(C.btn("Não passou", "ghost", null, () => { tiraTap(id); M.fechar(); }), C.btn("Abrir o Asaas", "", null, () => window.open(APP_ASAAS, "_blank", "noopener")), C.btn("Passou", "pri", "check", async () => { await tiraTap(id); M.fechar(); o.confirma(); }));
  }
  /** Cobrança criada: mostra e manda para o paciente. */
  async function mostrar(l, pac) {
    const C = root.SMClin, { el, btn } = C, b = l[0], M = C.modal({ boleto: l.length > 1 ? "Boletos prontos" : "Boleto pronto", cartao: "Link do cartão pronto", pix: "Pix pronto" }[b.cob.tipo]), clin = await clinicaDe();
    const zap = () => C.enviarWhats(pac.telefone || "", mensagem(l, pac.nome, clin));
    if (b.cob.pix) M.body.appendChild(cartaoPix(b.cob.pix, b.valor, zap));
    else for (const x of l) { const r = el("div", "cob-item"), a = el("span", "cob-ac"); r.append(el("span", "", (x.de > 1 ? x.n + "/" + x.de + " · " : "") + (b.cob.tipo === "cartao" ? (b.cob.vezes > 1 ? b.cob.vezes + " vezes no cartão" : "à vista no cartão") : "vence em " + C.dataBR(x.venc))), el("b", "", brl(x.valor)), a); a.append(btn("Copiar link", "sm", "file", () => copiar(x.cob.link, "Link copiado.")), btn("Abrir", "sm ghost", null, () => window.open(x.cob.link, "_blank", "noopener"))); M.body.appendChild(r); }
    if (b.cob.tipo === "cartao" && b.cob.link) { const q = el("div", "cob-qr cob-qrl"); q.innerHTML = qrSvg(b.cob.link).replace("QR Code Pix", "QR Code do link"); M.body.append(q, el("p", "cob-tx cob-qrt", "O paciente aponta a câmera e paga no celular dele.")); }
    const nota = el("div", "cl-note", "Quando o paciente pagar, o Prontudoc marca como pago sozinho. Está em Financeiro › A receber.", { role: "status" }); M.body.appendChild(nota);
    if (l.length > 1 && b.cob.tipo === "boleto") { const cn = btn("Carnê em PDF", "sm", "file", async () => { cn.disabled = true; try { const { pdf } = await servidor({ acao: "carne", id: b.cob.id }), a = document.createElement("a"); a.href = "data:application/pdf;base64," + pdf; a.download = "Carnê.pdf"; a.click(); } catch (e) { C.toast(e.message); } cn.disabled = false; }), a = el("div", "cob-ac"); a.append(cn, el("small", "", "Todos os boletos num arquivo só")); M.body.insertBefore(a, nota); }
    // R9.99: com a janela aberta, olha a cada 10 segundos (por 15 minutos) se o paciente já pagou
    const ids = l.map((x) => x.id), ate = Date.now() + 9e5, olha = setInterval(async () => { if (!M.m.isConnected || Date.now() > ate) return clearInterval(olha); if (document.hidden) return; await conferir(ids).catch(() => 0); if (!(await lerBol()).some((x) => ids.includes(x.id) && x.pago)) return; clearInterval(olha); nota.textContent = "Pagamento recebido. A baixa já está na ficha e no Financeiro."; nota.classList.add("rc-ok"); root.SMFin.avisar(); root.dispatchEvent(new Event("pd-cobrar")); }, 10000);
    M.foot.append(btn("Fechar", "ghost", null, M.fechar), btn("Mandar no WhatsApp", "pri", "wa", zap));
  }
  /** Parte das janelas de receber que muda com a forma de pagamento.
   *  o = { pac() → paciente, valor(), desconto(), itens(), fechar(), soReceber }. soReceber: sem criar cobrança nova. Devolve { el, forma(nome), valor() } */
  function painel(o) {
    const C = root.SMClin, { el, btn } = C, box = el("div", "cob", null, { "aria-live": "polite" }), txid = "PD" + Date.now().toString(36).toUpperCase(); let atual = "", vez = 0, conta = null, tocou = false, atraso = false;
    const campo = (t, i) => { const l = el("label", "cl-field"); l.append(el("span", "", t), i); return l; };
    async function gerar(tipo, bt, venc, parcelas, cpf) {
      const pac = await o.pac(), valor = o.valor(); if (!pac) return;
      if (valor < 5) return C.toast("O Asaas aceita cobranças a partir de R$ 5,00.");
      if (cpf) { const d = so(cpf.value); if (!cpfOk(d) && !cnpjOk(d)) { cpf.focus(); return C.toast("Confira o CPF: o número não está certo."); } pac.cpf = cpf.value.trim(); await root.SMRxDB.pacientes.salvar(pac); }
      bt.disabled = true; bt.classList.add("carrega");
      try { if (o.antes) await o.antes(); const l = await criar({ tipo, pac, valor, venc, parcelas, desconto: o.desconto(), itens: o.itens(), igual: !!(o.igual && o.igual()), leva: o.leva, atraso: tipo === "boleto" && atraso }); if (o.criou) await o.criou(l); root.SMFin.avisar(); root.dispatchEvent(new Event("pd-cobrar")); o.fechar(); mostrar(l, pac); } catch (e) { C.toast(e.message); bt.disabled = false; bt.classList.remove("carrega"); }
    }
    /** R9.99 · tratamento pago por uma financeira: só anota o que vai cair, para o Financeiro bater. Nada é enviado a ela. */
    function financeira(pac) {
      const num = (i) => Number(String(i.value).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")) || 0, d = new Date(); d.setDate(d.getDate() + 2);
      const em = el("input", "cl-in", null, { maxlength: "40", placeholder: "Nome da empresa" }), lq = el("input", "cl-in", null, { inputmode: "decimal", placeholder: "0,00" }), dt = el("input", "cl-in", null, { type: "date", value: [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-") }), tx = el("p", "cob-tx"), lin = el("div", "fin-lin");
      conta = () => { const v = o.valor(), q = num(lq); tx.classList.toggle("ruim", q > v); tx.textContent = !q ? "" : q > v ? "O valor que cai não pode ser maior que o do tratamento." : "A empresa fica com " + brl(v - q) + "."; }; lq.oninput = conta;
      const b = btn("Anotar", "pri", "check", async () => {
        const v = o.valor(), q = num(lq); if (!pac || !(v > 0)) return C.toast("Digite o valor primeiro."); if (!em.value.trim()) return em.focus(); if (!(q > 0) || q > v) return lq.focus(); b.disabled = true;
        const id = "fi" + Date.now().toString(36), ds = o.desconto(); await mudarBol((l) => { l.push({ id, grupo: id, em: root.SMFin.hoje(), pacienteId: pac.id, nome: pac.nome || "", valor: v, venc: dt.value || root.SMFin.hoje(), n: 1, de: 1, pago: false, ...(ds ? { desconto: ds } : {}), itens: o.itens().map((i) => i.id), ...(o.igual && o.igual() ? { igual: 1 } : {}), fin: { empresa: em.value.trim(), liquido: q } }); });
        root.SMFin.avisar(); root.dispatchEvent(new Event("pd-cobrar")); o.fechar(); C.toast("Anotado em A receber. Quando o dinheiro cair, toque em Caiu na conta.");
      });
      lin.append(campo("Quanto vai cair (R$)", lq), campo("Quando deve cair", dt)); box.append(el("p", "cob-tx", "Para quem parcelou com uma empresa de crédito (a Dr.Cash é um exemplo). Ela avalia o paciente, paga a clínica e fica com o risco de ele não pagar. O pedido é feito no site dela: o Prontudoc ainda não é ligado a nenhuma. Aqui você só anota, para a conta bater."), campo("Empresa", em), lin, tx, b);
    }
    async function pintar() {
      const eu = ++vez, c = await cfg(), pac = await o.pac(); if (eu !== vez) return;
      const tipo = TIPO[atual]; box.textContent = ""; conta = null;
      if (atual === "Financeira") return financeira(pac);
      if (/^Cartão/.test(atual) && o.soReceber && o.confirma && CELULAR() && ANDROID() && !(o.junto && o.junto())) { // R9.87: cartão por aproximação no próprio celular
        const debito = /débito/.test(atual), vz = el("select", "cl-in", null, { "aria-label": "Parcelas" }); for (let q = 1; q <= 12; q++) vz.appendChild(new Option(q === 1 ? "À vista" : q + " vezes", String(q)));
        const b = btn("Aproximar o cartão no celular", "", "cel", () => tap(o, debito ? 1 : o.parcelas ? o.parcelas() : Number(vz.value), debito)); if (!debito && !o.parcelas) box.appendChild(campo("Parcelas", vz)); box.append(b, el("p", "cob-tx", "Pelo aplicativo do Asaas, com a sua conta. Precisa de Android 10 ou mais novo, com aproximação (NFC). A taxa é a do Asaas.")); return;
      }
      if ((!tipo || o.soReceber) && atual !== "Pix") return;
      const semCpf = !cpfOk(so(pac && pac.cpf)) && !cnpjOk(so(pac && pac.cpf)), cpf = semCpf ? el("input", "cl-in", null, { inputmode: "numeric", placeholder: "000.000.000-00", "aria-label": "CPF do paciente", maxlength: "14" }) : null; if (cpf) cpf.oninput = () => { cpf.value = C.cpfBR(cpf.value); };
      const linhaTaxa = el("p", "cob-tx");
      if (atual === "Pix") {
        const k = chavePix(c.chave), qd = el("div");
        if (!k) { const cv = el("div", "cob-conv"); cv.append(el("span", "", "Cadastre a chave Pix da clínica uma vez e o QR Code aparece aqui em todo pagamento. O dinheiro cai direto na sua conta."), btn("Cadastrar chave Pix", "pri sm", "plus", async () => { if (await configurar()) { await pintar(); box.scrollIntoView({ block: "nearest", behavior: "smooth" }); } })); box.appendChild(cv); return; }
        conta = () => {
          const v = o.valor(); qd.textContent = ""; if (!(v > 0)) return;
          const cod = pix({ chave: k.chave, nome: c.nome, cidade: c.cidade, valor: v, txid });
          qd.appendChild(cartaoPix(cod, v, async () => C.enviarWhats((pac && pac.telefone) || "", `Olá, ${C.primeiroNome(pac && pac.nome)}! Segue o código Pix de ${brl(v)}. É só copiar e colar no aplicativo do banco:\n\n${cod}\n\n${await clinicaDe()}`)));
        };
        box.append(qd, el("p", "cob-tx", "Cai direto na conta da clínica. Confira no banco se chegou e toque em Confirmar recebimento."));
        if (c.asaas && !o.soReceber) { if (cpf) box.appendChild(campo("CPF do paciente (só para o Pix do Asaas)", cpf)); const b = btn("Gerar Pix que dá baixa sozinho", "sm", null, () => gerar("pix", b, root.SMFin.hoje(), 1, cpf)); const f = el("div", "cob-ac"); f.append(b, el("small", "", "Taxa do Asaas: " + brl(TAXAS.pix))); box.appendChild(f); }
        return conta();
      }
      if (!c.asaas) { const cv = el("div", "cob-conv"); cv.append(el("span", "", (o.confirma ? "" : tipo === "boleto" ? "Já recebeu? É só confirmar. " : "Passou na maquininha? É só confirmar. ") + (tipo === "boleto" ? "Para gerar o boleto aqui e mandar no WhatsApp, ligue a sua conta Asaas." : "Para mandar um link de cartão no WhatsApp, ligue a sua conta Asaas.")), btn("Ligar o Asaas", "sm", null, async () => { await configurar(); pintar(); })); box.appendChild(cv); return; }
      const venc = el("input", "cl-in", null, { type: "date", min: root.SMFin.hoje(), value: root.SMFin.hoje(), "aria-label": "Vencimento" }), np = el("select", "cl-in", null, { "aria-label": "Parcelas" });
      for (let q = 1; q <= (tipo === "boleto" ? 24 : 12); q++) np.appendChild(new Option(q === 1 ? (tipo === "boleto" ? "1 boleto" : "À vista") : tipo === "boleto" ? q + " boletos" : q + " vezes", String(q)));
      if (tipo === "boleto") { const d = new Date(); d.setDate(d.getDate() + 3); venc.value = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); }
      conta = () => { const q = Number(np.value), v = o.valor(), t = taxa(tipo, v, q); linhaTaxa.textContent = v > 0 ? `Taxa do Asaas: ${brl(t.taxa)}. Você recebe ${brl(t.cai)}${q > 1 ? " no total" : ""}${tipo === "cartao" ? (q > 1 ? ", cada parcela cerca de 32 dias depois da outra" : ", cerca de 32 dias depois") : ""}. ${AVISO}` : ""; };
      np.onchange = conta;
      const lin = el("div", "fin-lin"), b = btn(tipo === "boleto" ? "Gerar boleto" : "Gerar link do cartão", "pri", null, () => gerar(tipo, b, venc.value || root.SMFin.hoje(), Number(np.value), cpf));
      lin.append(campo(tipo === "boleto" ? "1º vencimento" : "Pagar até", venc), campo("Parcelas", np)); if (cpf) lin.appendChild(campo("CPF do paciente", cpf));
      box.append(lin);
      if (tipo === "boleto") { // R9.99: dizer o risco com todas as letras; multa e juros dentro do limite da lei
        const l = el("label", "cl-chk"), i = el("input", "", null, { type: "checkbox" }); atraso = i.checked = !!c.atraso; i.onchange = () => { atraso = i.checked; guardar({ atraso }); }; l.append(i, el("span", "", "Se atrasar, cobrar multa de 2% e juros de 1% ao mês (o máximo da lei)"));
        box.append(l, el("p", "cob-tx", "Boleto parcelado: " + brl(TAXAS.boleto) + " por boleto pago. Se o paciente não pagar, o prejuízo é da clínica."));
      }
      box.append(linhaTaxa, b, el("p", "cob-tx", "Ainda não recebeu nada: a cobrança fica em A receber. Se o paciente já pagou, use Confirmar recebimento.")); conta();
    }
    return { el: box, forma: (f) => { if (f !== atual) { atual = f; const ini = !tocou; tocou = true; pintar().then(() => { if (!ini) box.scrollIntoView({ block: "nearest", behavior: "smooth" }); }); } }, valor: () => { if (conta) conta(); }, limpa: () => { atual = ""; } };
  }

  /** "Formas de receber": chave Pix, conta Asaas e as taxas. Resolve true se guardou alguma coisa. */
  function configurar() {
    const C = root.SMClin, { el, btn } = C;
    return new Promise((fim) => {
      const M = C.modal("Formas de receber"); let mudou = false;
      new MutationObserver((_, ob) => { if (!M.m.isConnected) { ob.disconnect(); fim(mudou); } }).observe(document.body, { childList: true });
      const desenhar = async () => {
        const c = await cfg(), pf = await C.perfil(), campo = (t, i) => { const l = el("label", "cl-field"); l.append(el("span", "", t), i); return l; }; M.body.textContent = "";
        // Pix
        const ch = el("input", "cl-in", null, { value: c.chave || "", placeholder: "CPF, CNPJ, celular, e-mail ou chave aleatória", autocomplete: "off" }), nm = el("input", "cl-in", null, { value: c.nome || pf.clinica || pf.dentista || "", maxlength: "60" }), cd = el("input", "cl-in", null, { value: c.cidade || pf.cidade || "", maxlength: "40" }), tp = el("p", "cob-tx");
        const ver = () => { const k = chavePix(ch.value); tp.textContent = !ch.value.trim() ? "O dinheiro vai direto do paciente para a sua conta. Não passa por nenhuma empresa." : k ? "Reconheci: " + k.tipo + "." : "Essa chave não parece certa. Confira os números."; tp.classList.toggle("ruim", !!ch.value.trim() && !k); return k; }; ch.oninput = ver; ver();
        const lin = el("div", "fin-lin"); lin.append(campo("Nome que aparece para o paciente", nm), campo("Cidade", cd));
        const g = el("div", "cob-ac"); g.appendChild(btn("Guardar chave Pix", "pri sm", "check", async () => { const k = ver(); if (!k) return ch.focus(); await guardar({ chave: k.chave, nome: nm.value.trim(), cidade: cd.value.trim() }); mudou = true; C.toast("Chave Pix guardada. O QR Code já aparece ao receber."); if (c.chave) desenhar(); else M.fechar(); }));
        M.body.append(el("div", "cl-sec", "Pix com QR Code"), campo("Chave Pix da clínica", ch), lin, tp, g);
        // Asaas
        M.body.appendChild(el("div", "cl-sec", "Boleto e link de cartão"));
        if (c.asaas) { const l = el("div", "cob-item"); l.append(el("span", "", "Conta Asaas ligada"), btn("Desligar", "sm ghost", null, async () => { if (!(await C.confirmar("Desligar a conta Asaas? As cobranças já enviadas continuam valendo no Asaas, mas param de dar baixa sozinhas.", "Desligar", true))) return; try { await servidor({ acao: "desligar" }); await guardar({ asaas: false }); mudou = true; desenhar(); } catch (e) { C.toast(e.message); } })); M.body.appendChild(l); }
        else {
          const k = el("input", "cl-in", null, { type: "password", placeholder: "$aact_…", autocomplete: "off" }), ligar = async (v) => { const r = await servidor({ acao: "ligar", chave: v }); await guardar({ asaas: true, aviso: !!r.aviso }); mudou = true; };
          const guia = root.SMGuiaAsaas.chamada(async () => { if (await root.SMGuiaAsaas.abrir(ligar)) desenhar(); });
          const b = btn("Ligar", "pri sm", null, async () => { if (!k.value.trim()) return k.focus(); b.disabled = true; b.classList.add("carrega"); try { await ligar(k.value.trim()); k.value = ""; C.toast("Conta Asaas ligada."); desenhar(); } catch (e) { C.toast(e.message); b.disabled = false; b.classList.remove("carrega"); } });
          const a = el("div", "cob-ac"); a.append(b, btn("Abrir o site do Asaas", "sm ghost", null, () => window.open("https://www.asaas.com", "_blank", "noopener"))); M.body.append(el("p", "cob-tx", "O Asaas é uma instituição de pagamento autorizada pelo Banco Central. É ele que recebe, guarda e repassa o dinheiro para a clínica: conta, taxas, saques e contestações são com o suporte do Asaas. O Prontudoc só envia a cobrança e dá a baixa."), guia, campo("Já tem a chave? Cole aqui", k), a, el("p", "cob-tx", "Nunca mande a chave por mensagem. O Asaas desliga a chave que fica 3 meses sem uso: se isso acontecer, crie outra e cole aqui."));
        }
        // R9.99: o paciente paga pela página dele
        if (c.asaas || c.chave) { const l = el("label", "cl-chk"), i = el("input", "", null, { type: "checkbox" }); i.checked = c.site !== false; i.onchange = async () => { await guardar({ site: i.checked }); mudou = true; C.toast(i.checked ? "O paciente já pode pagar pela página dele." : "O paciente vê os valores, mas não paga pela página."); }; l.append(i, el("span", "", "O paciente pode pagar em “Seu tratamento”")); M.body.append(el("div", "cl-sec", "Página do paciente"), l, el("p", "cob-tx", c.asaas ? "Ele escolhe o que quer pagar, por Pix ou cartão. Cai na sua conta Asaas e a baixa entra sozinha na ficha e no Financeiro." : "Ele escolhe o que quer pagar e vê o Pix da clínica. Você recebe um aviso e confere no banco.")); }
        // taxas
        const t = el("div", "cob-taxas"), x = (a, b) => { const r = el("div"); r.append(el("span", "", a), el("b", "", b)); t.appendChild(r); }, pct = (v) => brl(TAXAS.cartaoFixo) + " + " + String(v).replace(".", ",") + "%";
        x("Pix com a sua chave", "sem taxa"); x("Dinheiro", "sem taxa"); x("Boleto pago", brl(TAXAS.boleto)); x("Pix que dá baixa sozinho", brl(TAXAS.pix)); x("Cartão à vista", pct(TAXAS.cartao[0][1])); x("Cartão em 2 a 6 vezes", pct(TAXAS.cartao[1][1])); x("Cartão em 7 a 12 vezes", pct(TAXAS.cartao[2][1]));
        M.body.append(el("div", "cl-sec", "Quanto custa"), t, el("p", "cob-tx", "Preços do Asaas em " + TAXAS.em + ", cobrados só quando o paciente paga. " + AVISO + " O seu banco pode cobrar pelo Pix em conta de empresa."));
      };
      M.foot.appendChild(btn("Fechar", "ghost", null, M.fechar)); desenhar();
    });
  }

  /** R9.99 · pede ao Asaas para avisar na hora. Uma vez por conta; sem a permissão na chave, a conferência de sempre continua. */
  async function ligarAviso() { const c = await cfg(); if (!c.asaas || c.aviso != null) return; const eu = await root.SMClin.usuarioAtual(); if (eu && eu.pode.direto) return; try { const r = await servidor({ acao: "avisar" }); await guardar({ aviso: !!r.aviso }); } catch (e) { /* servidor antigo: tenta na próxima */ } }

  root.SMCobrar = { chavePix, pix, crc16, qr, qrSvg, TAXAS, taxa, cfg, guardar, lerBol, mudarBol, conferir, criar, cancelar, adiar, cobrarParcela, baixar, servidor, casaTap, acharTap, perguntaTap, ligarAviso, trazerDoSite, mensagem, mostrar, painel, configurar };
  if (typeof module !== "undefined" && module.exports) module.exports = root.SMCobrar;
})(typeof globalThis !== "undefined" ? globalThis : this);
