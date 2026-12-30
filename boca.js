self.PD_CONTA3D = "boca-conta.js";
// Odontograma (R8.56): desenho da boca em SVG (fundo preto, contorno branco) com tudo o que foi lançado para o paciente. Lógica pura, sem chrome.* e sem DOM:
// usado pela Central (gtos.js) e pelos testes em Node. Entrada = itens como a Central os guarda ({k: tipo, t: dente, a: arcada, f: faces, g: lista de dentes, boneGraft}).
//   - arcada superior em cima (18…11 | 21…28), inferior embaixo (48…41 | 31…38), como numa radiografia panorâmica (lado direito do paciente à esquerda de quem olha); raiz para fora, coroa para dentro
//   - restauração: as faces pintadas na coroa (O/I borda, M/D laterais, V riscado, L/P pontilhado); coroa: coroa em destaque; canais: 1 (anterior), 2 (pré-molar) ou 3 (molar) em branco forte
//   - implante: parafuso com roscas no lugar da raiz; exodontia: X sobre o dente (raiz residual: X só na raiz; com implante: X só na coroa); decíduo: dente menor na posição do permanente
//   - protocolo, PT e PPR: faixa sobre a arcada; raspagem, clareamento, consulta etc.: lista abaixo
(function (root, factory) {
  const api = factory();
  root.SMOdonto = api;
  root.SMOdontoDesenho = api; // R8.86: nome próprio (em pacientes.html o odontograma.js reaproveita "SMOdonto")
  if (typeof module === "object" && module && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const UPPER_ROW = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
  const LOWER_ROW = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
  const EXO_LABEL = { XS: "EXO", XR: "RAIZ", XO: "EXO ORT", XI: "EXO INC", XM: "EXO SEMI", XD: "EXO DEC" };
  const ARCH_LABEL = { PR: "PROTOCOLO", PT: "PT (prótese total)", PTI: "PT incolor", PP: "PPR", CPT: "Conserto de PT", CPP: "Conserto de PPR", PB: "Placa de bruxismo" };
  const OTHER_LABEL = { RS: "Raspagem supra", RB: "Raspagem sub", RP: "Profilaxia", CLC: "Clareamento caseiro", CLO: "Clareamento consultório", CLA: "Clareamento (ambos)", CO: "Consulta ortodôntica", GP: "Gengivoplastia", GV: "Gengivectomia", RTP: "Remoção de trabalho protético" };

  const KNAME = { R: "Restauração", GI: "Ionômero de vidro", C: "Coroa", E: "Endodontia", ED: "Endodontia decíduo", ER: "Endodontia + restauração", EC: "Endodontia + coroa", ERC: "Endodontia + restauração + coroa", TR: "Retratamento + restauração", TC: "Retratamento + coroa", TRC: "Retratamento + restauração + coroa", RET: "Retratamento endodôntico", P: "Pulpotomia", RPUL: "Pulpotomia + restauração", I: "Implante", RTP: "Remoção de trabalho protético", XS: "Exodontia simples", XR: "Exodontia de raiz residual", XO: "Exodontia ortodôntica", XI: "Exodontia de incluso", XM: "Exodontia de semi-incluso", XD: "Exodontia de decíduo" };
  const fdi = (t) => { const s = String(t == null ? "" : t).trim(); return /^([1-4][1-8]|[5-8][1-5])$/.test(s) ? s : ""; };
  /** Dente decíduo (51-85) -> posição do permanente na figura (5x->1x, 6x->2x, 7x->3x, 8x->4x). */
  const slotOf = (t) => { const s = fdi(t); if (!s) return ""; const q = Number(s[0]); return q >= 5 ? String(q - 4) + s[1] : s; };
  const isPrimary = (t) => { const s = fdi(t); return !!s && Number(s[0]) >= 5; };
  const quadrant = (slot) => Number(String(slot)[0]);
  const isUpper = (slot) => quadrant(slot) <= 2;
  const archesOf = (it) => {
    const raw = String((it && (it.a || it.arch)) || "").toLowerCase(), out = [];
    if (/(^|[^a-z])(as|sup|superior)([^a-z]|$)/.test(raw)) out.push("AS");
    if (/(^|[^a-z])(ai|inf|inferior)([^a-z]|$)/.test(raw)) out.push("AI");
    return out;
  };
  const facesOf = (f) => [...new Set(String(f || "").toUpperCase().replace(/[^MODIVLP]/g, "").split(""))];

  /** Organiza os itens: o que desenhar em cada dente, faixas de arcada e itens só de lista. */
  // === regras-clinicas:inicio === (mesmo texto em src/bg/tooth-conflict.js e src/shared/odonto.js; um teste confere)
  const T_EXO = ["XS", "XR", "XO", "XI", "XM", "XD"], T_REST = ["R", "GI", "ER", "ERC", "TR", "TRC", "RPUL"], T_CROWN = ["C", "EC", "ERC", "TC", "TRC"];
  const T_ENDO = ["E", "ED", "ER", "EC", "ERC", "TR", "TC", "TRC", "RET"], T_RETR = ["TR", "TC", "TRC", "RET"], T_FIRST = ["E", "ED", "ER", "EC", "ERC"], T_PULP = ["P", "RPUL"];
  /** Problemas clínicos entre os procedimentos de UM dente. its = [{k, t, f}] (tipo, número do dente, faces). Retorna lista de frases (vazia = tudo certo). */
  function toothProblems(its) {
    const ks = its.map((x) => String(x.k)), has = (set) => ks.some((k) => set.includes(k)), cnt = (set) => ks.filter((k) => set.includes(k)).length;
    const tooth = String((its[0] && its[0].t) || ""), primary = /^[5-8]\d$/.test(tooth), out = [], exo = has(T_EXO), impl = ks.includes("I");
    if (exo && !impl && (has(T_REST) || has(T_CROWN) || has(T_ENDO) || has(T_PULP))) out.push("o dente será extraído: restauração, coroa, canal ou retratamento não fazem sentido");
    if (impl && (has(T_REST) || has(T_ENDO) || has(T_PULP))) out.push("o dente receberá implante: restauração, canal ou retratamento não fazem sentido (coroa sobre o implante é normal)");
    if (impl && primary) out.push("implante em dente decíduo");
    if (!primary && (ks.includes("XD") || ks.includes("ED"))) out.push("procedimento de dente decíduo em dente permanente");
    if (has(T_RETR) && has(T_FIRST)) out.push("canal e retratamento no mesmo dente");
    if (has(T_PULP) && has(T_ENDO)) out.push("pulpotomia e canal no mesmo dente");
    if (cnt(T_EXO) > 1) out.push("duas exodontias no mesmo dente");
    if (cnt(["I"]) > 1) out.push("dois implantes no mesmo dente");
    if (cnt(T_CROWN) > 1) out.push("coroa repetida no mesmo dente");
    if (cnt(T_FIRST) > 1 || cnt(T_RETR) > 1) out.push("canal repetido no mesmo dente");
    if (cnt(T_PULP) > 1) out.push("pulpotomia repetida no mesmo dente");
    const seen = {}, dup = []; for (const x of its) if (T_REST.includes(String(x.k))) for (const f of String(x.f || "")) { if (seen[f] && !dup.includes(f)) dup.push(f); seen[f] = 1; }
    if (dup.length) out.push("a mesma face já tem restauração (" + dup.join("") + ")");
    return out.filter((v, i) => out.indexOf(v) === i);
  }
  // === regras-clinicas:fim ===
  function plan(items) {
    const teeth = {}, arches = { AS: [], AI: [] }, others = [], gum = {};
    const get = (slot, primary) => (teeth[slot] || (teeth[slot] = { slot, primary: !!primary, rest: null, endo: 0, retreat: false, pulp: false, crown: false, implant: false, graft: false, exo: null, rtp: false, labels: [], text: [], its: [] }));
    for (const it of Array.isArray(items) ? items : []) {
      if (!it || !it.k) continue;
      const k = String(it.k), t = fdi(it.t), slot = slotOf(t);
      const nm = String(it.l || OTHER_LABEL[k] || ARCH_LABEL[k] || k);
      if (ARCH_LABEL[k] && k !== "PB" || (k === "PB" && archesOf(it).length)) {
        const ar = archesOf(it); const list = ar.length ? ar : ["AS", "AI"];
        for (const a of list) if (!arches[a].some((x) => x.k === k)) arches[a].push({ k, label: ARCH_LABEL[k] });
        continue;
      }
      if (k === "GP" || k === "GV") {
        const g = String(it.g || "").match(/\d{2}/g) || [];
        for (const n of g) if (fdi(n)) gum[slotOf(n)] = k;
        others.push(nm + (g.length ? " · " + g.join(", ") : ""));
        continue;
      }
      if (!slot) { others.push(OTHER_LABEL[k] ? OTHER_LABEL[k] + (it.a ? " · " + it.a : "") : nm); continue; }
      const d = get(slot, isPrimary(t)); d.its.push({ k, t, name: String(it.l || KNAME[k] || EXO_LABEL[k] || k), f: facesOf(it.f).join(""), code: String(it.code || "") });
      const rest = (kind) => { const fs = facesOf(it.f); if (d.rest) { d.rest.faces = [...new Set([...d.rest.faces, ...fs])]; if (kind === "R") d.rest.kind = "R"; } else d.rest = { kind, faces: fs }; }; // R8.66: duas restaurações no mesmo dente somam as faces (antes a última apagava a primeira)
      switch (k) {
        case "R": rest("R"); break;
        case "GI": rest("GI"); break;
        case "C": d.crown = true; break;
        case "E": d.endo = 1; break;
        case "ED": d.endo = 1; break;
        case "ER": d.endo = 1; rest("R"); break;
        case "EC": d.endo = 1; d.crown = true; break;
        case "ERC": d.endo = 1; rest("R"); d.crown = true; break;
        case "TR": d.endo = 1; d.retreat = true; rest("R"); break;
        case "TC": d.endo = 1; d.retreat = true; d.crown = true; break;
        case "TRC": d.endo = 1; d.retreat = true; rest("R"); d.crown = true; break;
        case "RET": d.endo = 1; d.retreat = true; break;
        case "P": d.pulp = true; break;
        case "RPUL": d.pulp = true; rest("R"); break;
        case "I": d.implant = true; d.graft = it.boneGraft === true; break;
        case "RTP": d.rtp = true; break;
        default:
          if (EXO_LABEL[k]) d.exo = k; else others.push(nm + " · " + t);
      }
    }
    for (const d of Object.values(teeth)) {
      // R8.66: combinações sem sentido clínico no mesmo dente (o desenho não empilha tudo; o dente ganha um aviso "!")
      d.conflict = toothProblems(d.its.map((x) => ({ k: x.k, t: x.t, f: x.f }))).join("; ");
      // `text` = texto completo (lista ao lado e dica); `labels` = rótulos CURTOS sob o número (o implante já aparece no desenho: sem texto)
      const T = d.text, L = d.labels, faces = d.rest ? d.rest.faces.join("") : "";
      const restShort = d.rest ? (d.rest.kind === "GI" ? "ION" : "RES") + (faces ? " " + faces : "") : "";
      if (d.exo) { T.push(EXO_LABEL[d.exo]); L.push(d.exo === "XR" ? "EXO RAIZ" : EXO_LABEL[d.exo]); }
      if (d.implant) { T.push(d.graft ? "IMPL+ENX" : "IMPLANTE"); if (d.graft) L.push("ENX"); }
      const base = d.endo ? (d.retreat ? "RETRAT" : d.primary ? "ENDO DEC" : "ENDO") : d.pulp ? "PULPOT" : "";
      if (d.endo) T.push(base);
      else if (d.pulp) T.push(base);
      if (d.rest) T.push((d.rest.kind === "GI" ? "IONÔM " : "REST ") + faces);
      if (d.crown) T.push("COROA");
      if (d.rtp) T.push("REM PRÓT");
      // curto: com endo/pulpotomia a restauração vira só as faces ("ENDO + MOD"); sozinha, "RES MOD"; coroa: "+ COROA"
      if (base) {
        L.push(base);
        if (d.rest) L.push("+ " + (faces || (d.rest.kind === "GI" ? "ION" : "RES")));
        if (d.crown) L.push("+ COROA");
      } else {
        if (d.rest) L.push(restShort);
        if (d.crown) L.push("COROA");
      }
      if (d.rtp) L.push("REM PRÓT");
      if (d.conflict) L.push("VERIFICAR");
    }
    return { teeth, arches, others, gum };
  }

  // ───────────── desenho de um dente (dente superior, raiz para cima; o inferior é espelhado) ─────────────
  // Coordenadas locais: x = 0 no centro do dente; y = 0 na borda oclusal/incisal; y negativo = em direção à raiz. Linha do colo em y = -ch.
  // R8.56b: desenho refeito no estilo do ícone de implante do app (linha grossa branca, cantos e pontas ARREDONDADOS, cúspides suaves). Medidas em ~8 unidades por mm
  // (largura da coroa, altura da coroa, raízes: x, largura no colo, comprimento, inclinação da ponta). Fonte: anatomia dental de Wheeler/Nelson (médias).
  const GEOM = {
    1: { w: [84, 52], ch: 88, cusps: 0, roots: [{ x: 0, w: 54, len: 108, lean: 3 }], low: [{ x: 0, w: 36, len: 114, lean: 2 }] },
    2: { w: [60, 56], ch: 80, cusps: 0, roots: [{ x: 0, w: 38, len: 110, lean: 6 }], low: [{ x: 0, w: 38, len: 118, lean: 3 }] },
    3: { w: [68, 62], ch: 88, cusps: 1, roots: [{ x: 0, w: 46, len: 132, lean: 3 }], low: [{ x: 0, w: 44, len: 138, lean: 3 }] },
    4: { w: [62, 60], ch: 70, cusps: 2, roots: [{ x: -10, w: 22, len: 92, lean: -6 }, { x: 10, w: 22, len: 92, lean: 6 }], low: [{ x: 0, w: 40, len: 104, lean: 3 }] },
    5: { w: [62, 60], ch: 68, cusps: 2, roots: [{ x: 0, w: 40, len: 104, lean: 4 }], low: [{ x: 0, w: 40, len: 106, lean: 4 }] },
    6: { w: [90, 94], ch: 64, cusps: 3, roots: [{ x: -23, w: 32, len: 78, lean: -10 }, { x: 0, w: 28, len: 86, lean: 0 }, { x: 23, w: 32, len: 78, lean: 10 }], low: [{ x: -22, w: 38, len: 88, lean: -6 }, { x: 22, w: 38, len: 88, lean: 6 }] },
    7: { w: [84, 88], ch: 60, cusps: 2, roots: [{ x: -20, w: 30, len: 72, lean: -8 }, { x: 0, w: 26, len: 80, lean: 0 }, { x: 20, w: 30, len: 72, lean: 8 }], low: [{ x: -20, w: 36, len: 80, lean: -5 }, { x: 20, w: 36, len: 80, lean: 5 }] },
    8: { w: [74, 78], ch: 56, cusps: 2, roots: [{ x: -14, w: 26, len: 62, lean: -6 }, { x: 0, w: 24, len: 68, lean: 0 }, { x: 14, w: 26, len: 62, lean: 6 }], low: [{ x: -16, w: 32, len: 68, lean: -4 }, { x: 16, w: 32, len: 68, lean: 4 }] },
  };
  const f1 = (n) => Math.round(n * 10) / 10;
  // coroa: contorno único e suave. Colo (convexo para a raiz) → laterais abauladas → borda oclusal/incisal arredondada (com cúspides quando houver)
  function crownPath(n, w, ch, cusps) {
    const h = w / 2, c = f1, cw = h * (n <= 2 ? 0.64 : n === 3 ? 0.62 : n <= 5 ? 0.72 : 0.7), bulgeY = -ch * 0.42;
    const k = n === 3 ? 1 : n <= 2 ? 0 : (cusps || 2);
    let d = `M ${c(-cw)} ${-ch} C ${c(-h * 0.98)} ${c(-ch * 0.8)} ${c(-h)} ${c(bulgeY - 8)} ${c(-h + 1)} ${c(-ch * 0.2)}`;
    if (k === 0) { // incisivos: borda incisal levemente convexa, cantos bem arredondados
      d += ` C ${c(-h + 1)} ${c(-ch * 0.07)} ${c(-h + 9)} 0 ${c(-h + 26)} 0 L ${c(h - 10)} 0 C ${c(h - 4)} 0 ${c(h - 1)} -3 ${c(h - 1)} ${c(-ch * 0.2)}`;
    } else if (k === 1) { // canino: ponta única arredondada
      d += ` C ${c(-h + 1)} ${c(-ch * 0.05)} ${c(-h * 0.5)} 3 -8 6 Q 3 11 14 6 C ${c(h * 0.5)} 3 ${c(h - 1)} ${c(-ch * 0.05)} ${c(h - 1)} ${c(-ch * 0.2)}`;
    } else { // pré-molares e molares: k cúspides arredondadas separadas por um sulco suave
      const x0 = -h + 5, x1 = h - 5, step = (x1 - x0) / k, v = Math.min(12, ch * 0.2);
      d += ` C ${c(-h + 1)} ${c(-v * 0.5)} ${c(-h + 3)} 0 ${c(x0 + 4)} 0`;
      for (let i = 0; i < k; i++) {
        const a = x0 + step * i, b = a + step;
        if (i > 0) d += ` Q ${c(a)} ${c(-v)} ${c(a + 5)} ${c(-v * 0.35)}`;
        d += ` C ${c(a + step * 0.2)} ${c(i ? 4 : 2)} ${c(b - step * 0.2)} ${c(i < k - 1 ? 4 : 2)} ${c(b - (i < k - 1 ? 5 : 4))} ${c(i < k - 1 ? -v * 0.35 : 0)}`;
      }
      d += ` C ${c(h - 3)} 0 ${c(h - 1)} ${c(-v * 0.5)} ${c(h - 1)} ${c(-ch * 0.2)}`;
    }
    d += ` C ${c(h)} ${c(bulgeY - 8)} ${c(h * 0.98)} ${c(-ch * 0.8)} ${c(cw)} ${-ch} Q 0 ${c(-ch - 9)} ${c(-cw)} ${-ch} Z`;
    return d;
  }
  // raiz: cápsula cônica (larga no colo, ponta ARREDONDADA), com inclinação da ponta
  function rootPath(r, ch) {
    const c = f1, top = -ch + 14, x = r.x, hw = r.w / 2, l = r.lean, tipY = top - r.len, tr = Math.max(6, hw * 0.55);
    return `M ${c(x - hw)} ${top} C ${c(x - hw * 0.98)} ${c(top - r.len * 0.38)} ${c(x + l * 0.8 - tr * 1.9)} ${c(tipY + r.len * 0.26)} ${c(x + l - tr)} ${c(tipY + tr * 0.5)} A ${c(tr)} ${c(tr)} 0 0 1 ${c(x + l + tr)} ${c(tipY + tr * 0.5)} C ${c(x + l * 0.8 + tr * 1.9)} ${c(tipY + r.len * 0.26)} ${c(x + hw * 0.98)} ${c(top - r.len * 0.38)} ${c(x + hw)} ${top} Z`;
  }
  // dente com 2+ raízes: UM contorno só (tronco comum + raízes que se separam na furca), como num desenho de verdade — sem linhas de raiz sobrepostas
  function rootsOutline(roots, ch) {
    const c = f1, top = -ch + 14, rs = roots.slice().sort((p, q) => p.x - q.x);
    let d = `M ${c(rs[0].x - rs[0].w / 2)} ${top}`;
    rs.forEach((r, i) => {
      const x = r.x, hw = r.w / 2, l = r.lean, tipY = top - r.len, tr = Math.max(6, hw * 0.55), nx = rs[i + 1];
      const first = i === 0;
      if (first) d += ` C ${c(x - hw * 0.98)} ${c(top - r.len * 0.38)}`;
      else { const pf = rs[i - 1], xf = (pf.x + x) / 2, yf = top - 0.3 * Math.min(pf.len, r.len); d += ` C ${c(xf + (x - hw * 0.9 - xf) * 0.4)} ${c(yf - r.len * 0.2)}`; }
      d += ` ${c(x + l * 0.8 - tr * 1.9)} ${c(tipY + r.len * 0.26)} ${c(x + l - tr)} ${c(tipY + tr * 0.5)} A ${c(tr)} ${c(tr)} 0 0 1 ${c(x + l + tr)} ${c(tipY + tr * 0.5)}`;
      if (!nx) d += ` C ${c(x + l * 0.8 + tr * 1.9)} ${c(tipY + r.len * 0.26)} ${c(x + hw * 0.98)} ${c(top - r.len * 0.38)} ${c(x + hw)} ${top}`;
      else { const xf = (x + nx.x) / 2, yf = top - 0.3 * Math.min(nx.len, r.len); d += ` C ${c(x + l * 0.8 + tr * 1.9)} ${c(tipY + r.len * 0.26)} ${c(xf - (xf - x - hw * 0.9) * 0.4)} ${c(yf - r.len * 0.2)} ${c(xf)} ${c(yf)}`; }
    });
    return d + " Z";
  }
  // canal radicular: linha central da raiz, do colo até perto do ápice
  const canalPath = (x, lean, ch, len, off) => `M ${f1(x + (off || 0))} ${-ch + 4} C ${f1(x + (off || 0) + lean * 0.15)} ${f1(-ch - len * 0.4)} ${f1(x + lean * 0.65)} ${f1(-ch - len * 0.75)} ${f1(x + lean)} ${f1(-ch - len + 12)}`;
  // espelha um contorno (x -> -x; em arcos inverte o sentido) — os desenhos são feitos com a face MESIAL no lado +x
  function mirrorPath(d) {
    return String(d).replace(/([MLCQAZ])([^MLCQAZ]*)/g, (m, cmd, rest) => {
      const nums = rest.trim().length ? rest.trim().split(/[\s,]+/).map(Number) : [];
      if (cmd === "Z") return "Z";
      if (cmd === "A") { const o = []; for (let i = 0; i < nums.length; i += 7) o.push(nums[i], nums[i + 1], nums[i + 2], nums[i + 3], nums[i + 4] ? 0 : 1, f1(-nums[i + 5]), nums[i + 6]); return cmd + " " + o.join(" ") + " "; }
      return cmd + " " + nums.map((v, i) => (i % 2 === 0 ? f1(-v) : v)).join(" ") + " ";
    });
  }
  // linhas finas de anatomia na face vestibular (sulcos de desenvolvimento / crista): dão volume sem poluir
  function crownLines(n, w, ch) {
    const h = w / 2, c = f1, L = [];
    if (n <= 2) { for (const sx of [-0.3, 0.3]) L.push(`M ${c(h * sx)} ${c(-ch * 0.18)} C ${c(h * sx * 1.1)} ${c(-ch * 0.4)} ${c(h * sx * 1.05)} ${c(-ch * 0.6)} ${c(h * sx)} ${c(-ch * 0.78)}`); }
    else if (n === 3) L.push(`M 2 ${c(-ch * 0.16)} L 2 ${c(-ch * 0.8)}`);
    else if (n <= 5) L.push(`M 0 ${c(-ch * 0.16)} L 0 ${c(-ch * 0.78)}`);
    else L.push(`M 0 -12 C 1 ${c(-ch * 0.3)} -1 ${c(-ch * 0.5)} 0 ${c(-ch * 0.72)}`);
    return L;
  }
  function geomOf(slot, primary) {
    const n = Number(String(slot)[1]), upper = isUpper(slot), g = GEOM[n];
    const prim = !!primary, nn = prim ? (n <= 3 ? n : 6) : n; // decíduo: molares desenhados como molar
    const G = GEOM[nn] || g;
    const w = G.w[upper ? 0 : 1], ch = G.ch, roots = (!upper && G.low) ? G.low : G.roots;
    const canals = [], cls = n <= 3 ? 1 : n <= 5 ? 2 : 3;
    if (cls === 1) { const r = roots[0]; canals.push(canalPath(r.x, r.lean, ch, r.len, 0)); }
    else if (cls === 2) {
      if (roots.length === 2) roots.forEach((r) => canals.push(canalPath(r.x, r.lean, ch, r.len, 0)));
      else { const r = roots[0]; canals.push(canalPath(r.x, r.lean, ch, r.len, -5), canalPath(r.x, r.lean, ch, r.len, 5)); }
    } else if (roots.length === 3) roots.forEach((r) => canals.push(canalPath(r.x, r.lean, ch, r.len, 0)));
    else { const [m, d] = roots; canals.push(canalPath(m.x, m.lean, ch, m.len, -5), canalPath(m.x, m.lean, ch, m.len, 5), canalPath(d.x, d.lean, ch, d.len, 0)); }
    const mes = (quadrant(slot) === 1 || quadrant(slot) === 4) ? 1 : -1;
    // raiz única: ponta curvada para DISTAL (como na anatomia real); multirradiculares: raízes abrem para fora
    const rs = roots.map((r) => (roots.length === 1 ? { ...r, lean: -mes * Math.abs(r.lean) } : r));
    const fix = (d) => (mes < 0 ? mirrorPath(d) : d);
    const crown = crownPath(nn, w, ch, G.cusps), lines = crownLines(nn, w, ch);
    // canais acompanham as raízes já inclinadas; multirradiculares são simétricos (espelhar só inverte a ordem)
    const rootPaths = rs.length > 1 ? [rootsOutline(rs, ch)] : rs.map((r) => rootPath(r, ch));
    const cn = rs.length === 1 ? (cls === 1 ? [canalPath(rs[0].x, rs[0].lean, ch, rs[0].len, 0)] : [canalPath(rs[0].x, rs[0].lean, ch, rs[0].len, -5), canalPath(rs[0].x, rs[0].lean, ch, rs[0].len, 5)]) : canals;
    return { n: nn, w, ch, roots: rs, crown: fix(crown), rootPaths: rootPaths.map((d) => (roots.length === 1 ? d : fix(d))), canals: cn.map((d) => (roots.length === 1 ? d : fix(d))), lines: lines.map(fix), maxLen: Math.max(...roots.map((r) => r.len)), mes };
  }
  function implantSVG(ch) {
    const top = -ch + 2, len = 128, w = 24, parts = [];
    parts.push(`<path d="M ${-w / 2} ${top} L ${w / 2} ${top} L ${w / 2 - 3} ${top - len + 16} Q 0 ${top - len - 6} ${-w / 2 + 3} ${top - len + 16} Z" fill="#000" stroke="#fff" stroke-width="3"/>`);
    for (let y = top - 10, i = 0; y > top - len + 14; y -= 12, i++) parts.push(`<path d="M ${-w / 2 - 3} ${y} L ${w / 2 + 3} ${y - 5}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
    parts.push(`<path d="M ${-w / 2 + 3} ${top} L ${-w / 2 + 6} ${top + 18} L ${w / 2 - 6} ${top + 18} L ${w / 2 - 3} ${top} Z" fill="#000" stroke="#fff" stroke-width="3"/>`);
    parts.push(`<path d="M -4 ${top + 18} L -4 ${top + 30} L 4 ${top + 30} L 4 ${top + 18}" fill="none" stroke="#fff" stroke-width="3"/>`);
    return parts.join("");
  }
  function toothSVG(slot, d, ctx) {
    const geo = geomOf(slot, d && d.primary), q = quadrant(slot), mes = (q === 1 || q === 4) ? 1 : -1, up = isUpper(slot);
    const w = geo.w, ch = geo.ch, id = "c" + slot;
    const dim = d && (d.exo || d.implant) ? (d.implant && !d.exo ? 0.0 : 0.5) : 1;
    const out = [];
    const strokeW = d && (d.crown) ? 4.5 : 3;
    // raízes (o implante substitui a raiz; com exodontia a raiz fica fraca, tracejada, com X)
    const rootOp = d && d.implant ? (d.exo ? 0.4 : 0) : d && d.exo ? 0.5 : 1;
    if (rootOp > 0) out.push(`<g opacity="${rootOp}"${d && (d.implant || d.exo) ? ' stroke-dasharray="6 5"' : ""}>${geo.rootPaths.map((p) => `<path d="${p}" fill="url(#rootg)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`).join("")}</g>`);
    // R8.68: canal só aparece quando há endodontia/retratamento lançado (sem endo = só a raiz, sem traço de canal)
    if (d && d.endo && !d.implant && !d.exo) out.push(`<g>${geo.canals.map((p) => `<path d="${p}" fill="none" stroke="#fff" stroke-width="${d.retreat ? 5 : 5.5}" stroke-linecap="round"${d.retreat ? ' stroke-dasharray="12 5"' : ""}/>`).join("")}<ellipse cx="0" cy="${-ch + 18}" rx="${f1(w * 0.14)}" ry="9" fill="#fff"/></g>`);
    if (d && d.pulp && !d.implant && !d.exo) out.push(`<ellipse cx="0" cy="${-ch + 20}" rx="${f1(w * 0.16)}" ry="12" fill="#fff"/><path d="M 0 ${-ch + 10} L 0 ${-ch - 30}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`);
    if (d && d.implant) out.push(implantSVG(ch));
    // coroa
    const crownOp = d && d.exo && !d.implant ? 0.5 : 1;
    const ghost = d && (d.implant || d.exo) && !d.crown;
    out.push(`<clipPath id="${id}"><path d="${geo.crown}"/></clipPath>`);
    out.push(`<g opacity="${crownOp}"><path d="${geo.crown}" fill="${d && d.crown ? "url(#metal)" : "url(#enamel)"}" stroke="#fff" stroke-width="${strokeW}" stroke-linejoin="round"${ghost ? ' stroke-dasharray="7 6" opacity="0.55"' : ""}/>`);
    if (d && d.crown) out.push(`<path d="${geo.crown}" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="2" transform="translate(0 0) scale(0.84 0.84)"/><path d="M ${f1(-w * 0.3)} ${f1(-ch * 0.72)} Q ${f1(-w * 0.38)} ${f1(-ch * 0.5)} ${f1(-w * 0.32)} ${f1(-ch * 0.26)}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="3.5" stroke-linecap="round"/>`);
    else if (!(d && d.implant)) out.push(`<g opacity="0.28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round">${geo.lines.map((l) => `<path d="${l}"/>`).join("")}</g><path d="M ${f1(-w * 0.28)} ${f1(-ch * 0.74)} Q ${f1(-w * 0.37)} ${f1(-ch * 0.52)} ${f1(-w * 0.31)} ${f1(-ch * 0.28)}" fill="none" stroke="#fff" stroke-opacity="0.22" stroke-width="3.5" stroke-linecap="round"/>`);
    // restauração: faces pintadas dentro da coroa
    if (d && d.rest && !d.exo && !d.implant) {
      // R8.66: faces como num desenho clínico: oclusal/incisal = faixa arredondada na borda; mesial/distal = caixas arredondadas nas laterais, que se juntam à faixa
      // (MOD vira uma peça só); vestibular = mancha hachurada; lingual/palatina = mancha pontilhada. Tudo recortado pelo contorno do dente.
      const fc = d.rest.faces, gi = d.rest.kind === "GI", fill = gi ? "#cfcfcf" : "#fff", h = w / 2, sidew = w * 0.25, post = geo.n >= 4;
      const solid = [], pat = [];
      const box = (x, y, bw, bh, r) => solid.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(bh)}" rx="${f1(r)}"/>`);
      if (fc.includes("O") || fc.includes("I")) box(-h * 0.7, post ? -ch * 0.26 : -ch * 0.18, h * 1.4, (post ? ch * 0.26 : ch * 0.18) + 6, 9);
      if (fc.includes("M")) box(mes > 0 ? h - sidew : -h - 2, -ch * 0.8, sidew + 2, ch * 0.8 + 6, 10);
      if (fc.includes("D")) box(mes > 0 ? -h - 2 : h - sidew, -ch * 0.8, sidew + 2, ch * 0.8 + 6, 10);
      if (fc.includes("V")) pat.push(`<ellipse cx="0" cy="${f1(-ch * 0.52)}" rx="${f1(w * 0.2)}" ry="${f1(ch * 0.2)}" fill="url(#hatch)" stroke="#fff" stroke-width="2.5"/>`);
      if (fc.includes("L") || fc.includes("P")) pat.push(`<ellipse cx="0" cy="${f1(-ch * 0.6)}" rx="${f1(w * 0.2)}" ry="${f1(ch * 0.16)}" fill="url(#dots)" stroke="#fff" stroke-width="2.5"/>`);
      const grp = solid.length ? `<g fill="#000" stroke="#000" stroke-width="9" stroke-linejoin="round" opacity="0.55">${solid.join("")}</g><g fill="${fill}" stroke="${fill}" stroke-width="5" stroke-linejoin="round">${solid.join("")}</g>` : "";
      out.push(`<g clip-path="url(#${id})">${grp}${pat.join("")}</g>`);
    }
    out.push("</g>");
    // remoção de trabalho protético: traço sobre a coroa
    if (d && d.rtp) out.push(`<path d="M ${f1(-w / 2 - 4)} ${f1(-ch * 0.5)} L ${f1(w / 2 + 4)} ${f1(-ch * 0.5)}" stroke="#fff" stroke-width="5" stroke-dasharray="4 7" stroke-linecap="round"/>`);
    // exodontia: sem X (R8.57) — dente tracejado e apagado + rótulo EXO / EXO RAIZ / EXO ENX
    return { svg: out.join(""), maxLen: geo.maxLen, ch, rootLen: geo.maxLen, up };
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /** SVG completo (string). `opts.title` = nome do paciente; `opts.subtitle` = ex.: data. */
  function renderSVG(items, opts) {
    // R8.71 (opções novas, todas opcionais — sem elas o desenho é o mesmo de antes): compact = menos margem e menos espaço entre as arcadas (mais dente no
    // mesmo quadro: "Plano na boca"); hit = área de toque do tamanho da casa inteira de cada dente (class "hit", o destaque do dente escolhido usa ela);
    // idleOpacity = quanto aparece o dente sem procedimento; theme "light" = versão branca: fundo branco, dente com contorno preto (tons de cinza invertidos).
    const o = opts || {}, P = plan(items), S = 1.15, SLOT = 106, compact = !!o.compact, X0 = compact ? 24 : 56;
    const idleOp = o.idleOpacity != null ? Number(o.idleOpacity) : 0.42, maxLab = compact ? 3 : 5;
    const nU = P.arches.AS.length, nL = P.arches.AI.length, BAND = 34;
    const W = X0 * 2 + SLOT * 16, withHead = o.header !== false, headH = withHead ? 92 : 14;
    const yBandU = headH + 6, yNumU = yBandU + nU * BAND + 30, yOccU = yNumU + 24 + 214 * S; // oclusal superior
    const gap = compact ? 150 : 190, yOccL = yOccU + gap, yNumL = yOccL + 214 * S + 52, yBandL = yNumL + 14;
    const H = yBandL + nL * BAND + 38;
    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui,Segoe UI,Roboto,Arial,sans-serif" role="img" aria-label="Odontograma">`);
    parts.push(`<defs><radialGradient id="enamel" cx="0.36" cy="0.3" r="0.9"><stop offset="0" stop-color="#555"/><stop offset="0.5" stop-color="#262626"/><stop offset="1" stop-color="#0b0b0b"/></radialGradient><linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f2f2"/><stop offset="0.45" stop-color="#9a9a9a"/><stop offset="1" stop-color="#555"/></linearGradient><linearGradient id="rootg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#161616"/><stop offset="0.45" stop-color="#363636"/><stop offset="1" stop-color="#101010"/></linearGradient><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#000"/><path d="M0 0 L0 9" stroke="#fff" stroke-width="4"/></pattern><pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#000"/><circle cx="4.5" cy="4.5" r="2.2" fill="#fff"/></pattern></defs>`);
    parts.push(`<rect width="${W}" height="${H}" fill="#000"/>`);
    const nTeeth = Object.keys(P.teeth).length;
    if (withHead) { // cabeçalho da IMAGEM SALVA: nome + data lado a lado e, à direita, quantos dentes têm procedimento (o nome não se repete embaixo)
      const nm = esc(o.title || "Paciente");
      parts.push(`<text x="${X0}" y="58" fill="#fff" font-size="40" font-weight="700">${nm}${o.subtitle ? `<tspan fill="#aaa" font-size="26" font-weight="400" dx="22">${esc(o.subtitle)}</tspan>` : ""}</text>`);
      parts.push(`<text x="${W - X0}" y="58" fill="#ccc" font-size="26" text-anchor="end">${nTeeth} dente${nTeeth === 1 ? "" : "s"} com procedimento</text>`);
    }
    parts.push(`<text x="${X0 - 8}" y="${yOccU - 118}" fill="#777" font-size="18" text-anchor="end">D</text><text x="${W - X0 + 8}" y="${yOccU - 118}" fill="#777" font-size="18">E</text>`);
    const cxOf = (i) => X0 + SLOT * i + SLOT / 2;
    const drawRow = (row, upper) => {
      row.forEach((n, i) => {
        const slot = String(n), d = P.teeth[slot], cx = cxOf(i), y0 = upper ? yOccU : yOccL;
        const t = toothSVG(slot, d, {});
        const tip = d ? `${slot}: ${d.text.join(" · ")}` : String(slot) + " (sem procedimento lançado)";
        const numY = upper ? yNumU : yNumL, labY0 = upper ? y0 + 30 : y0 - 24;
        const tooth = `<g transform="translate(${cx} ${y0}) scale(${f1(S * (d && d.primary ? 0.8 : 1))} ${f1((upper ? 1 : -1) * S * (d && d.primary ? 0.8 : 1))})" ${d && (d.exo || d.implant || d.endo || d.rest || d.crown || d.pulp || d.rtp) ? "" : `opacity="${idleOp}"`}>${t.svg}</g>`;
        const num = `<text${o.hit ? ' class="num"' : ""} x="${cx}" y="${numY}" fill="${d ? "#fff" : compact ? "#b4b4b4" : "#8a8a8a"}" font-size="${compact ? 34 : 26}" font-weight="700" text-anchor="middle">${slot}</text>`;
        if (o.hit) { // R8.71: a casa inteira (dente + número) é o alvo do toque; o número e um traço embaixo dele marcam o dente escolhido (via CSS, classe "cur")
          const top = upper ? numY - 34 : y0 - 26, bot = upper ? y0 + 26 : numY + 22;
          const hit = `<rect class="hit" x="${f1(cx - SLOT / 2 + 3)}" y="${f1(top)}" width="${SLOT - 6}" height="${f1(bot - top)}" rx="22" fill="transparent"/>`;
          const bar = `<rect class="selbar" x="${f1(cx - 24)}" y="${f1(numY + 9)}" width="48" height="7" rx="3.5" fill="transparent"/>`;
          parts.push(`<g data-tooth="${slot}"><title>${esc(tip)}</title>${hit}${tooth}${num}${bar}</g>`);
        } else {
          parts.push(`<g data-tooth="${slot}"><title>${esc(tip)}</title>${tooth}</g>`);
          parts.push(num);
        }
        if (d) { const LB = d.labels.slice(0, maxLab); LB.forEach((lb, j) => parts.push(`<text x="${cx}" y="${upper ? labY0 + j * 19 : labY0 - (LB.length - 1 - j) * 19}" fill="#e8e8e8" font-size="15" font-weight="700" text-anchor="middle">${esc(lb)}</text>`)); }
        if (d && d.conflict) parts.push(`<g><title>${esc(d.conflict)}</title><circle cx="${cx + 47}" cy="${upper ? y0 + 20 : y0 - 20}" r="11" fill="#fff"/><text x="${cx + 47}" y="${(upper ? y0 + 20 : y0 - 20) + 6}" fill="#000" font-size="17" font-weight="800" text-anchor="middle">!</text></g>`);
        if (P.gum[slot]) parts.push(`<path d="M ${cx - 30} ${upper ? y0 - 100 * S : y0 + 100 * S} q 15 -14 30 0 q 15 14 30 0" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 5" stroke-linecap="round"/>`);
      });
    };
    drawRow(UPPER_ROW, true); drawRow(LOWER_ROW, false);
    // linha da linha média
    parts.push(`<path d="M ${W / 2} ${yNumU + 6} L ${W / 2} ${yOccU + 30 + 5 * 19}" stroke="#444" stroke-width="2" stroke-dasharray="3 8"/><path d="M ${W / 2} ${yOccL - 30 - 5 * 19} L ${W / 2} ${yNumL - 28}" stroke="#444" stroke-width="2" stroke-dasharray="3 8"/>`);
    // faixas de arcada
    const band = (a, i, yb) => {
      const k = a.k, y = yb + i * BAND, x = X0, w = W - X0 * 2;
      const dash = k === "PT" || k === "PTI" ? ' stroke-dasharray="14 8"' : k === "PP" ? ' stroke-dasharray="3 7"' : "";
      const sw = k === "PR" ? 5 : 3;
      parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${BAND - 8}" rx="${(BAND - 8) / 2}" fill="none" stroke="#fff" stroke-width="${sw}"${dash}/>`);
      if (k === "PR") parts.push(`<rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${BAND - 20}" rx="${(BAND - 20) / 2}" fill="none" stroke="#fff" stroke-width="1.5"/>`);
      parts.push(`<text x="${W / 2}" y="${y + (BAND - 8) / 2 + 6}" fill="#fff" font-size="18" font-weight="700" text-anchor="middle" style="paint-order:stroke;stroke:#000;stroke-width:6px">${esc(a.label)}</text>`);
    };
    P.arches.AS.forEach((a, i) => band(a, i, yBandU));
    P.arches.AI.forEach((a, i) => band(a, i, yBandL));
    parts.push(`<text x="${X0 - 8}" y="${yBandU + 14}" fill="#777" font-size="16" text-anchor="end">${nU ? "SUP" : ""}</text><text x="${X0 - 8}" y="${yBandL + 14}" fill="#777" font-size="16" text-anchor="end">${nL ? "INF" : ""}</text>`);
    parts.push("</svg>");
    let svg = parts.join("");
    if (o.theme === "light") svg = lightSVG(svg);
    return { svg, plan: P, width: W, height: H };
  }
  /** R8.71 · versão branca: só os tons de CINZA das cores de pintura são invertidos (preto ↔ branco); cores (destaques) ficam. Não toca em url(#…) nem em ids. */
  function lightSVG(svg) {
    const inv = (h) => {
      const x = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
      const r = parseInt(x.slice(0, 2), 16), g = parseInt(x.slice(2, 4), 16), b = parseInt(x.slice(4, 6), 16);
      if (Math.max(r, g, b) - Math.min(r, g, b) > 10) return "#" + h; // colorido: mantém
      const v = (255 - Math.round((r + g + b) / 3)).toString(16).padStart(2, "0");
      return "#" + v + v + v;
    };
    return svg
      .replace(/(id="|url\(#)(enamel|metal|rootg|hatch|dots)(?=[")])/g, "$1$2-l") // ids próprios: a versão branca não usa o degradê da escura se as duas estiverem na mesma página
      .replace(/((?:fill|stroke|stop-color|flood-color)=")#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(")/g, (m, a, h, z) => a + inv(h) + z)
      .replace(/(stroke:)#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, (m, a, h) => a + inv(h));
  }
  const FACE_NAME = { M: "mesial", O: "oclusal", D: "distal", I: "incisal", V: "vestibular", L: "lingual", P: "palatina" };
  /** Detalhe de UM dente (toque no desenho): nome do dente, o que foi lançado (com faces e código) e o desenho resumido. */
  function detail(items, slot) {
    const P = plan(items), d = P.teeth[String(slot)], sl = String(slot);
    const q = Number(sl[0]), side = q === 1 || q === 4 ? "direito" : "esquerdo", arc = q <= 2 ? "superior" : "inferior";
    const out = { slot: sl, title: "Dente " + sl, sub: arc + " " + side, rows: [], primary: !!(d && d.primary) };
    if (!d) return out;
    for (const x of d.its) out.rows.push({ name: x.name, faces: x.f.split("").map((f) => FACE_NAME[f] || f).join(" · "), code: x.code, tooth: x.t });
    if (d.primary) out.sub += " · decíduo (" + d.its[0].t + ")";
    if (d.conflict) out.warn = d.conflict;
    return out;
  }
  /** Liga o toque nos dentes de um desenho (container com o SVG do renderSVG): abre um cartão com o detalhe; tocar de novo, fora ou no ✕ fecha. Só toca no DOM quando chamado. */
  function attachDetail(host, getItems, opts) {
    const doc = host.ownerDocument || document, o = opts || {};
    let card = null, mark = null;
    const close = () => { if (card) { card.remove(); card = null; } if (mark) { mark.remove(); mark = null; } };
    const css = (e, s) => { e.style.cssText = s; return e; };
    const open = (g) => {
      const slot = g.getAttribute("data-tooth"), det = detail(getItems(), slot);
      const same = card && card.getAttribute("data-slot") === slot; close(); if (same) return;
      try { const svg = g.ownerSVGElement, b = g.getBBox(); mark = doc.createElementNS("http://www.w3.org/2000/svg", "rect"); mark.setAttribute("x", b.x - 4); mark.setAttribute("y", b.y - 4); mark.setAttribute("width", b.width + 8); mark.setAttribute("height", b.height + 8); mark.setAttribute("rx", 14); mark.setAttribute("fill", "none"); mark.setAttribute("stroke", "#5aa9ff"); mark.setAttribute("stroke-width", "4"); mark.setAttribute("stroke-dasharray", "10 7"); mark.setAttribute("pointer-events", "none"); svg.appendChild(mark); } catch (e) { /* sem destaque */ }
      const low = /^[34]/.test(slot); card = css(doc.createElement("div"), "position:absolute;left:50%;" + (low ? "top:10px" : "bottom:10px") + ";transform:translateX(-50%);width:min(520px,calc(100% - 20px));max-height:60%;overflow:auto;background:#141416;color:#fff;border:1px solid #5aa9ff;border-radius:14px;padding:12px 14px 14px;box-shadow:0 8px 30px rgba(0,0,0,.7);font:16px/1.35 system-ui,Segoe UI,Roboto,Arial,sans-serif;z-index:5");
      card.setAttribute("data-slot", slot); card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Detalhe do dente " + slot);
      const top = css(doc.createElement("div"), "display:flex;align-items:baseline;gap:10px");
      const h = css(doc.createElement("strong"), "font-size:20px"); h.textContent = det.title;
      const sub = css(doc.createElement("span"), "color:#aaa;font-size:14px;flex:1"); sub.textContent = det.sub;
      const x = css(doc.createElement("button"), "min-width:44px;height:44px;border-radius:10px;border:1px solid #3a3a40;background:#1f1f23;color:#fff;font-size:18px;cursor:pointer"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "Fechar detalhe"); x.onclick = (e) => { e.stopPropagation(); close(); };
      top.append(h, sub, x); card.appendChild(top);
      if (!det.rows.length) { const n = css(doc.createElement("div"), "margin-top:8px;color:#bbb"); n.textContent = "Sem procedimento lançado neste dente (apagado no desenho)."; card.appendChild(n); }
      if (det.warn) { const w = css(doc.createElement("div"), "margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff;color:#000;font-weight:700;font-size:14px"); w.textContent = "Verificar: " + det.warn.charAt(0).toUpperCase() + det.warn.slice(1) + "."; card.appendChild(w); }
      for (const r of det.rows) {
        const row = css(doc.createElement("div"), "margin-top:8px;padding-top:8px;border-top:1px solid #2a2a2e");
        const nm = css(doc.createElement("div"), "font-weight:700"); nm.textContent = r.name; row.appendChild(nm);
        const bits = []; if (r.faces) bits.push("Faces: " + r.faces); if (r.code) bits.push("Código: " + r.code);
        if (bits.length) { const m = css(doc.createElement("div"), "color:#ccc;font-size:15px"); m.textContent = bits.join("   ·   "); row.appendChild(m); }
        card.appendChild(row);
      }
      (o.mount || host).appendChild(card);
    };
    host.addEventListener("click", (e) => { const g = e.target && e.target.closest ? e.target.closest("[data-tooth]") : null; if (g && host.contains(g)) { e.stopPropagation(); open(g); } else if (card && !card.contains(e.target)) close(); });
    return { close, isOpen: () => !!card };
  }
  /** Linhas de texto para a lista ao lado do desenho. */
  function describe(items) {
    const P = plan(items), rows = [];
    for (const slot of Object.keys(P.teeth).sort((a, b) => Number(a) - Number(b))) rows.push({ kind: "dente", slot, text: P.teeth[slot].text.join(" · ") });
    for (const a of ["AS", "AI"]) for (const x of P.arches[a]) rows.push({ kind: "arcada", slot: a, text: x.label + " · " + (a === "AS" ? "superior" : "inferior") });
    for (const t of P.others) rows.push({ kind: "outro", slot: "", text: t });
    return rows;
  }
  // R9.55: um dente em cores, com o tratamento desenhado (saiu do odontograma.js; a página inicial usa o mesmo). As cores estão em .od-fig
  const COR_CLS = (c) => (c === "85400149" ? "au" : c === "85400106" ? "po" : c === "85400157" || c === "85500038" ? "mc" : "ou");
  const FIG = new Map(), ESC = 0.37, ALT = 232; let nClip = 0;
  // R9.06: enxerto = grânulos de osso em pó na ponta do implante
  const GRAN = [[0, 0, 5], [-8, 3, 4], [8, 3, 4], [-4, -6, 3.6], [5, -7, 3.4], [-11, -6, 3], [11, -5, 3], [0, 9, 3.6], [-6, 11, 2.6], [7, 10, 2.8]];
  const granulos = (y) => '<g class="enx-gr">' + GRAN.map(([x, dy, r]) => `<circle cx="${x}" cy="${f1(y + dy)}" r="${r}"/>`).join("") + "</g>";
  function parafuso(ch, enx) {
    const top = -ch + 2, len = 118, w = 22, r = enx ? [granulos(top - len + 4)] : [];
    r.push(`<path class="im-co" d="M ${-w / 2 + 3} ${top} L ${-w / 2 + 6} ${top + 16} L ${w / 2 - 6} ${top + 16} L ${w / 2 - 3} ${top} Z"/>`);
    r.push(`<path class="im-co" d="M ${-w / 2} ${top} L ${w / 2} ${top} L ${w / 2 - 3} ${top - len + 16} Q 0 ${top - len - 6} ${-w / 2 + 3} ${top - len + 16} Z"/>`);
    for (let y = top - 10; y > top - len + 14; y -= 12) r.push(`<path class="im-ro" d="M ${-w / 2 - 3} ${y} L ${w / 2 + 3} ${y - 5}"/>`);
    return '<g class="im">' + r.join("") + "</g>";
  }
  function desenho(d, st, falta, ex, vazio) { // falta: ainda a fazer (vermelho); feito fica azul. ex: {cor, fac, sel} (R8.97)
    ex = ex || {};
    const sig = (vazio ? "V" : "") + (falta ? "F" : "") + (st ? [st.rest ? st.rest.kind + st.rest.faces.join("") : "", st.endo, st.retreat, st.pulp, st.crown, st.implant, st.exo, st.prot].join("|") : "") + "|" + (ex.cor || "") + (ex.fac || "") + (ex.sel ? "s" : "") + (ex.enx ? "g" : "");
    const key = d + "#" + sig; if (FIG.has(key)) return FIG.get(key);
    let svg = "";
    try {
      const q = Number(String(d)[0]), prim = q >= 5, slot = prim ? String(q - 4) + String(d)[1] : String(d), g = geomOf(slot, prim);
      const sup = q === 1 || q === 2 || q === 5 || q === 6, qs = Number(slot[0]), mes = qs === 1 || qs === 4 ? 1 : -1;
      const x0 = -(g.w / 2 + 3), larg = g.w + 6, tam = prim ? 0.82 : 1, w = g.w, ch = g.ch, h = w / 2, cid = "odc" + (++nClip);
      const P = [];
      if (!(st && st.implant)) P.push('<g class="rz">' + g.rootPaths.map((x) => '<path d="' + x + '"/>').join("") + "</g>");
      if (st && st.endo && !st.implant && !st.exo) P.push('<g class="cn' + (st.retreat ? " rt" : "") + '">' + (g.canals || []).map((x) => '<path d="' + x + '"/>').join("") + "</g>");
      if (st && st.implant) P.push(parafuso(ch, ex.enx));
      P.push('<clipPath id="' + cid + '"><path d="' + g.crown + '"/></clipPath>');
      P.push('<path class="cr' + (st && st.crown ? " pr cor-" + COR_CLS(ex.cor) : "") + (st && st.implant && !st.crown ? " fant" : "") + '" d="' + g.crown + '"/>');
      if (!(st && st.crown)) P.push('<g class="ln">' + g.lines.map((x) => '<path d="' + x + '"/>').join("") + "</g>");
      if (st && st.pulp && !st.implant && !st.exo) P.push(`<ellipse class="pu" cx="0" cy="${f1(-ch + 22)}" rx="${f1(w * 0.15)}" ry="10"/>`);
      if (st && st.rest && !st.exo && !st.implant) {
        const fc = st.rest.faces, post = g.n >= 4, sw = w * 0.26, B = [];
        const box = (x, y, bw, bh, r) => B.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(bh)}" rx="${f1(r)}"/>`);
        if (fc.includes("O") || fc.includes("I")) box(-h * 0.72, post ? -ch * 0.28 : -ch * 0.2, h * 1.44, (post ? ch * 0.28 : ch * 0.2) + 8, 9);
        if (fc.includes("M")) box(mes > 0 ? h - sw : -h - 4, -ch * 0.82, sw + 4, ch * 0.82 + 8, 10);
        if (fc.includes("D")) box(mes > 0 ? -h - 4 : h - sw, -ch * 0.82, sw + 4, ch * 0.82 + 8, 10);
        if (fc.includes("V")) B.push(`<ellipse cx="0" cy="${f1(-ch * 0.5)}" rx="${f1(w * 0.22)}" ry="${f1(ch * 0.2)}"/>`);
        if (fc.includes("L") || fc.includes("P")) B.push(`<ellipse class="li" cx="0" cy="${f1(-ch * 0.62)}" rx="${f1(w * 0.2)}" ry="${f1(ch * 0.15)}"/>`);
        P.push('<g class="fc' + (st.rest.kind === "GI" ? " gi" : "") + '" clip-path="url(#' + cid + ')">' + B.join("") + "</g>");
      }
      if (ex.fac && !(st && (st.crown || st.exo))) P.push('<g clip-path="url(#' + cid + ')"><rect class="fct ' + ex.fac.toLowerCase() + '" x="' + f1(-h * 0.86) + '" y="' + f1(-ch * 0.94) + '" width="' + f1(h * 1.72) + '" height="' + f1(ch * 0.86) + '" rx="' + f1(h * 0.5) + '"/></g>');
      if (ex.sel && !(st && (st.crown || st.exo))) P.push('<path class="sel" d="M ' + f1(-h * 0.55) + " " + f1(-ch * 0.16) + " l " + f1(h * 0.27) + " -9 l " + f1(h * 0.28) + " 9 l " + f1(h * 0.28) + " -9 l " + f1(h * 0.27) + ' 9"/>');
      let corpo = P.join("");
      if (vazio) corpo = `<path class="vz" d="${g.crown}"/>`; else
      // R10.2: arcada com protocolo não tem dente: é a prótese inteira (gengiva e coroa juntas) presa nos implantes; do segundo molar para trás fica só o rebordo
      if (st && st.prot) corpo = (st.implant ? `<g transform="translate(0 -16)">${parafuso(ch, false)}</g>` : "") + `<rect class="pr-reb" x="${f1(-h - 3)}" y="${f1(-ch - 32)}" width="${f1(w + 6)}" height="16"/>` + (g.n > 6 ? "" : `<rect class="pr-gen" x="${f1(-h - 3)}" y="${f1(-ch - 14)}" width="${f1(w + 6)}" height="${f1(ch * 0.62)}"/><path class="cr pr cor-po" d="${g.crown}"/>`); else
      // R9.07: raiz residual = só a raiz (a coroa some), com a borda quebrada no colo e um X pequeno
      if (st && st.exo === "XR" && !st.implant) corpo = '<g class="rz">' + g.rootPaths.map((x) => '<path d="' + x + '"/>').join("") + "</g>" + `<path class="rr-br" d="M ${f1(-h * 0.8)} ${f1(-ch + 2)} l ${f1(h * 0.4)} -9 l ${f1(h * 0.4)} 7 l ${f1(h * 0.4)} -8 l ${f1(h * 0.4)} 8"/>` + `<g class="ex rr"><path d="M -9 ${f1(-ch - 34)} L 9 ${f1(-ch - 16)}"/><path d="M 9 ${f1(-ch - 34)} L -9 ${f1(-ch - 16)}"/></g>`;
      // R10.2: extração não apaga mais o dente. Com implante depois, o X fica só na coroa (é o dente que sai) e o parafuso aparece inteiro, com a raiz antiga em pontinhos em volta
      else if (st && st.exo && st.implant) corpo = '<g class="im-sai">' + g.rootPaths.map((x) => '<path d="' + x + '"/>').join("") + "</g>" + corpo + `<g class="ex"><path d="M ${f1(-h * 0.62)} ${f1(-ch * 0.86)} L ${f1(h * 0.62)} ${f1(-ch * 0.14)}"/><path d="M ${f1(h * 0.62)} ${f1(-ch * 0.86)} L ${f1(-h * 0.62)} ${f1(-ch * 0.14)}"/></g>`;
      else if (st && st.exo) corpo += `<g class="ex"><path d="M ${f1(-h - 6)} ${f1(-ch - 40)} L ${f1(h + 6)} ${f1(14)}"/><path d="M ${f1(h + 6)} ${f1(-ch - 40)} L ${f1(-h - 6)} ${f1(14)}"/></g>`;
      const vb = sup ? x0 + " " + (-ALT + 6) + " " + larg + " " + ALT : x0 + " -6 " + larg + " " + ALT;
      svg = '<svg class="' + (falta ? "falta" : "feito") + '" viewBox="' + vb + '" width="' + Math.round(larg * ESC * tam) + '" data-l="' + Math.round(larg * tam) + '" height="' + Math.round(ALT * ESC * tam) + '" aria-hidden="true" focusable="false">' + (sup ? corpo : '<g transform="scale(1,-1)">' + corpo + "</g>") + "</svg>";
    } catch (e) { console.warn("Prontudoc · desenho do dente " + d + ":", e && e.message); svg = ""; }
    FIG.set(key, svg); return svg;
  }
  return { desenho, COR_CLS, UPPER_ROW, LOWER_ROW, plan, renderSVG, describe, detail, attachDetail, geomOf, slotOf, fdi };
});

// Prontudoc R9.19 · boca bonita em 3D (só contas): cada dente é uma peça fechada e a gengiva é uma malha lisa à parte, em ferradura.
//   SMBoca.montar(coroas, dentes, { sg, C }) → { pos, nor, col, mov, idx, idxAl }   coroas = [{ id, P, I, s, ro }]
//   SMBoca.exemplo("sup" | "inf") → boca de exemplo levemente torta, no mesmo formato de SMOrtoAuto.preparar.
//   Eixos: Y para cima, +Z frente, +X esquerda do paciente. u = altura a partir das pontas, crescendo para a gengiva (sg·y).
(function (root) {
  "use strict";
  const lim = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const DENTE = [0.975, 0.955, 0.915], COLO = [0.955, 0.905, 0.815], GENG = [0.95, 0.585, 0.56], FUNDO = [0.9, 0.49, 0.48];
  // altura média da coroa (mm) por tipo de dente (1 a 8)
  const ALT = { sup: [0, 10.5, 9, 10, 8.4, 8, 7.4, 7, 6.5], inf: [0, 8.8, 9, 10.2, 8.6, 8, 7.4, 7, 6.8] };
  function normais(pos, idx) {
    const n = new Float32Array(pos.length);
    for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const j of [a, b, c]) { n[j] += x; n[j + 1] += y; n[j + 2] += z; } }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n;
  }
  const noS = (C, s) => { let a = 0, b = C.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (C[m][2] <= s) a = m; else b = m; } const t = (s - C[a][2]) / ((C[b][2] - C[a][2]) || 1), l = Math.hypot(C[b][0] - C[a][0], C[b][1] - C[a][1]) || 1, tx = (C[b][0] - C[a][0]) / l, tz = (C[b][1] - C[a][1]) / l; return { p: [C[a][0] + (C[b][0] - C[a][0]) * t, C[a][1] + (C[b][1] - C[a][1]) * t], t: [tx, tz], n: [-tz, tx] }; };
  function sRo(C, x, z) { let b = 0, d = Infinity; for (let i = 0; i < C.length; i += 6) { const e = (C[i][0] - x) ** 2 + (C[i][1] - z) ** 2; if (e < d) { d = e; b = i; } } const m = b; for (let i = Math.max(0, m - 6); i <= Math.min(C.length - 1, m + 6); i++) { const e = (C[i][0] - x) ** 2 + (C[i][1] - z) ** 2; if (e < d) { d = e; b = i; } } const q = noS(C, C[b][2]); return [C[b][2], (x - C[b][0]) * q.n[0] + (z - C[b][1]) * q.n[1]]; }
  const suave = (a, w, r) => { let x = a; const n = a.length; for (let k = 0; k < (r || 1); k++) { const o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { s += x[j]; c++; } o[i] = s / c; } x = o; } return x; };
  const enche = (a) => { const n = a.length; for (let i = 0; i < n; i++) if (isNaN(a[i])) { let p = i, q = i; while (p >= 0 && isNaN(a[p])) p--; while (q < n && isNaN(a[q])) q++; a[i] = p < 0 ? (q < n ? a[q] : 0) : q >= n ? a[p] : mix(a[p], a[q], (i - p) / (q - p)); } return a; };

  function montar(coroas, dentes, cx) {
    const { sg, C } = cx, arc = sg > 0 ? "sup" : "inf", pos = [], col = [], mov = [], idx = [], al = [], ds = dentes.slice().sort((a, b) => a.s - b.s);
    if (ds.length < 3) throw new Error("não achei os dentes neste escaneamento");
    for (const d of ds) { const H = d.alt || ALT[arc][d.n % 10] || 8; d.mg = lim(d.colo, d.ponta + H * 0.72, d.ponta + H * 1.12); } // altura da margem da gengiva
    const pap = ds.map((d) => (d.mg - d.ponta) * 0.42), ent = ds.map((d, i) => { const e = ds[i + 1]; return e ? { v: e.s - e.larg / 2 - (d.s + d.larg / 2), h: (d.mg - pap[i] + e.mg - pap[i + 1]) / 2, m: (d.mg + e.mg) / 2, sem: d.sem || e.sem } : null; });
    // R9.30: d.sem = dente que o paciente não tem: fica o rebordo de gengiva liso no lugar. vao(s) = 0 no dente, 1 no meio do espaço vazio
    const vao = (s) => { let e = Infinity; for (const d of ds) if (!d.sem) e = Math.min(e, Math.abs(s - d.s) - d.larg / 2); return sm(0.2, 1.8, e); };
    // altura da margem em cada ponto da arcada: arco em cada dente, papila entre dois, rebordo onde falta dente
    const marg = (s) => { let k = 0; while (k + 1 < ds.length && s > (ds[k].s + ds[k].larg / 2 + ds[k + 1].s - ds[k + 1].larg / 2) / 2) k++; const d = ds[k], x = (s - d.s) / (d.larg / 2), viz = x > 0 ? ent[k] : ent[k - 1], a = Math.min(1, Math.abs(x)); const topo = d.mg - (d.sem ? 0.4 : 0); if (!viz) return topo - (a > 0.8 ? 0.2 : 0) * (a - 0.8); if (viz.v > 2.5 || viz.sem) return mix(topo, viz.m - 0.4, sm(0.5, 1, Math.abs(x))); return mix(d.mg, viz.h, a ** 2.6); };
    // ---------- dentes: a coroa mais uma raiz curta que entra na gengiva (sem buraco quando o dente anda)
    for (const c of coroas) {
      const d = ds.find((q) => q.id === c.id); if (!d || d.sem) continue; const b0 = pos.length / 3, n = c.P.length / 3, P = c.P, ed = new Set(), dentro = c.fechada ? null : Array.from({ length: n }, (_, v) => sg * P[v * 3 + 1] < marg(c.s[v]) + 0.15), K = (a, b) => a * n + b;
      for (let v = 0; v < n; v++) pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
      for (let i = 0; i < c.I.length; i += 3) { const t = [c.I[i], c.I[i + 1], c.I[i + 2]]; if (dentro && !t.some((v) => dentro[v])) continue; idx.push(b0 + t[0], b0 + t[1], b0 + t[2]); if (t.every((v) => sg * P[v * 3 + 1] < d.mg + 0.4)) al.push(b0 + t[0], b0 + t[1], b0 + t[2]); for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (ed.has(K(b, a))) ed.delete(K(b, a)); else ed.add(K(a, b)); } }
      if (ed.size && ed.size < n) { let ant = new Map(); for (const e of ed) { const a = Math.floor(e / n), b = e % n; ant.set(a, b0 + a); ant.set(b, b0 + b); } const P0 = [...ant.keys()], fim = d.mg + 3.5; for (const t of [0.12, 0.3, 0.6, 1]) { const at = new Map(); for (const v of P0) { const x = P[v * 3], u = sg * P[v * 3 + 1], z = P[v * 3 + 2]; at.set(v, pos.length / 3); pos.push(mix(x, d.c[0], 0.1 + 0.4 * t), sg * mix(u, Math.max(fim, u + 0.5), t), mix(z, d.c[2], 0.1 + 0.4 * t)); } for (const e of ed) { const a = Math.floor(e / n), b = e % n; idx.push(ant.get(b), ant.get(a), at.get(a), ant.get(b), at.get(a), at.get(b)); } ant = at; } }
      for (let v = b0; v < pos.length / 3; v++) { const u = sg * pos[v * 3 + 1], k = sm(d.mg - (d.mg - d.ponta) * 0.5, d.mg + 0.5, u); for (let q = 0; q < 3; q++) col.push(mix(DENTE[q], COLO[q], k * 0.75)); mov.push(c.id, 1, 0, 0); }
    }
    // ---------- gengiva: um perfil liso (margem, papila, volume da raiz, base reta) que corre ao longo da arcada
    const dS = 0.3, s0 = ds[0].s - ds[0].larg / 2 - 2.6, s1 = ds[ds.length - 1].s + ds[ds.length - 1].larg / 2 + 2.6, n = Math.ceil((s1 - s0) / dS) + 1, fo = new Float32Array(n).fill(NaN), de = new Float32Array(n).fill(NaN);
    { const mx = Array.from({ length: n }, () => []); for (const c of coroas) { const d = ds.find((q) => q.id === c.id); if (!d) continue; for (let v = 0; v < c.P.length / 3; v++) { const u = sg * c.P[v * 3 + 1]; if (u < d.mg - 2.2 || u > d.mg + 0.6) continue; const j = Math.round((c.s[v] - s0) / dS); if (j >= 0 && j < n) mx[j].push(c.ro[v]); } } mx.forEach((l, j) => { if (l.length > 1) { l.sort((a, b) => a - b); fo[j] = l[Math.floor(l.length * 0.97)]; de[j] = l[Math.floor(l.length * 0.03)]; } }); }
    enche(fo); enche(de); const pico = (a, f) => a.map((_, i) => f(...a.slice(Math.max(0, i - 3), i + 4))), fV = suave(pico(fo, Math.max), 2, 2), fD = suave(pico(de, Math.min), 2, 2), bV = suave(fo, 16, 4), bD = suave(de, 16, 4);
    const pesos = (s) => { let k = 0; while (k + 1 < ds.length && ds[k + 1].s < s) k++; const a = ds[k], b = ds[k + 1]; if (!b || s <= ds[0].s) { const d = b ? ds[0] : a; return [d.id, 1, 0, 0]; } const t = sm(0.12, 0.88, (s - a.s) / (b.s - a.s)); return [a.id, 1 - t, b.id, t]; };
    const mgMax = Math.max(...ds.map((d) => d.mg)), base = mgMax + (cx.alt || 6.8), M = 25, lin = [];
    for (let j = 0; j < n; j++) {
      const s = s0 + j * dS, q = noS(C, s), m = marg(s), dn = ds.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a)), em = Math.cos(lim((s - dn.s) / (dn.larg / 2), -1, 1) * Math.PI) * 0.3; // volume da raiz: mais no meio do dente, menos entre dentes
      const g = vao(s), fin = mix(1, 0.82, g), v = mix(fV[j], (fV[j] + fD[j]) / 2, 1 - fin), w = mix(fD[j], (fV[j] + fD[j]) / 2, 1 - fin), V = bV[j] + 1.1, W = bD[j] - 1.1, H = base - m, meio = (v + w) / 2;
      // [ro, u] da vestibular para a lingual, por fora
      let p = [[mix(v, meio, 0.55), m + mix(0.5, -0.75, g)], [v - 0.55, m + mix(0.12, -0.4, g)], [v + 0.02, m - 0.02], [v + 0.34, m + 0.28], [v + 0.6, m + 1], [v + 0.78 + em * 0.35, m + 2.1], [mix(v + 0.9, V, 0.45) + em * 0.5, m + H * 0.42], [mix(v + 0.9, V, 0.8) + em * 0.3, m + H * 0.6], [V + 0.1, m + H * 0.78], [V + 0.02, base - 0.75], [V - 0.25, base - 0.22], [V - 0.85, base]];
      const L = [[mix(w, meio, 0.55), m + mix(0.6, -0.72, g)], [w + 0.55, m + mix(0.22, -0.35, g)], [w - 0.02, m + 0.1], [w - 0.34, m + 0.4], [w - 0.6, m + 1.1], [w - 0.78 - em * 0.25, m + 2.2], [mix(w - 0.9, W, 0.45) - em * 0.3, m + H * 0.42], [mix(w - 0.9, W, 0.8), m + H * 0.6], [W - 0.1, m + H * 0.78], [W - 0.02, base - 0.75], [W + 0.25, base - 0.22], [W + 0.85, base]]; p = p.reverse().concat([[meio, m + mix(0.55, -0.85, g)]], L);
      const f = Math.min(1, Math.min(j, n - 1 - j) * dS / 3.4), e = Math.sqrt(1 - (1 - f) ** 2), l = []; // ponta arredondada
      for (const [r0, u0] of p) { const r = meio + (r0 - meio) * Math.max(0.02, e), u = base - (base - u0) * mix(0.55, 1, e), pw = pesos(s), k = Math.pow(1 - sm(m + 0.8, base - 1.5, u), 1.4); l.push([q.p[0] + q.n[0] * r, u, q.p[1] + q.n[1] * r, sm(m + 1, base - 1, u), pw[0], pw[1] * k, pw[2], pw[3] * k]); }
      lin.push(l);
    }
    // alisa o conjunto (tira o serrilhado do escaneamento) sem mexer na margem nem na base
    for (let r = 0; r < 6; r++) { const L0 = lin.map((l) => l.map((p) => [p[0], p[1], p[2]])); for (let j = 1; j < n - 1; j++) for (let k = 0; k < M; k++) { const f = k > 7 && k < 17 ? 0.18 : 0.45; for (let q = 0; q < 3; q++) { const t = (L0[j - 1][k][q] + L0[j + 1][k][q]) / 2; lin[j][k][q] += (t - L0[j][k][q]) * f; } } }
    const g0 = pos.length / 3; for (const l of lin) for (const p of l) { pos.push(p[0], sg * p[1], p[2]); for (let q = 0; q < 3; q++) col.push(mix(GENG[q], FUNDO[q], p[3] * 0.55)); mov.push(p[4], p[5], p[6], p[7]); }
    for (let j = 0; j + 1 < n; j++) for (let k = 0; k < M; k++) { const a = g0 + j * M + k, b = g0 + j * M + (k + 1) % M; if (sg > 0) idx.push(a, b, a + M, b, b + M, a + M); else idx.push(a, a + M, b, b, a + M, b + M); }
    for (const [j, inv] of [[0, sg > 0], [n - 1, sg < 0]]) for (let k = 1; k + 1 < M; k++) { const a = g0 + j * M; if (inv) idx.push(a, a + k + 1, a + k); else idx.push(a, a + k, a + k + 1); }
    const pa = new Float32Array(pos), ia = new Uint32Array(idx), nor = normais(pa, ia), ca = new Float32Array(col); sombra(pa, nor, ca, g0);
    return { pos: pa, nor, col: ca, mov: new Float32Array(mov), idx: ia, idxAl: new Uint32Array(al), base: 1, topo: base, nGeng: g0 };
  }
  // sombra suave nas frestas: quanto da vizinhança de cada ponto está ocupada (sem manchas: usa volume borrado, não a curvatura)
  function sombra(P, N, C, g0) {
    const B = 0.7, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i++) { const q = i % 3; if (P[i] < mn[q]) mn[q] = P[i]; if (P[i] > mx[q]) mx[q] = P[i]; }
    const D = [0, 1, 2].map((q) => Math.ceil((mx[q] - mn[q]) / B) + 9), o = mn.map((v) => v - 4 * B), ix = (x, y, z) => (z * D[1] + y) * D[0] + x; let G = new Float32Array(D[0] * D[1] * D[2]);
    for (let i = 0; i < P.length; i += 3) G[ix(Math.round((P[i] - o[0]) / B), Math.round((P[i + 1] - o[1]) / B), Math.round((P[i + 2] - o[2]) / B))] = 1;
    for (let r = 0; r < 2; r++) for (const st of [1, D[0], D[0] * D[1]]) { const H = new Float32Array(G.length); for (let i = st; i < G.length - st; i++) H[i] = (G[i - st] + G[i] + G[i + st]) / 3; G = H; }
    const em = (x, y, z) => { x = (x - o[0]) / B; y = (y - o[1]) / B; z = (z - o[2]) / B; const a = lim(Math.floor(x), 0, D[0] - 2), b = lim(Math.floor(y), 0, D[1] - 2), c = lim(Math.floor(z), 0, D[2] - 2), fx = lim(x - a, 0, 1), fy = lim(y - b, 0, 1), fz = lim(z - c, 0, 1); let t = 0; for (let k = 0; k < 8; k++) { const i = k & 1, j = (k >> 1) & 1, l = k >> 2; t += G[ix(a + i, b + j, c + l)] * (i ? fx : 1 - fx) * (j ? fy : 1 - fy) * (l ? fz : 1 - fz); } return t; };
    for (let i = 0; i < P.length; i += 3) { const a = em(P[i] + N[i] * 1.5, P[i + 1] + N[i + 1] * 1.5, P[i + 2] + N[i + 2] * 1.5), b = em(P[i] + N[i] * 3, P[i + 1] + N[i + 1] * 3, P[i + 2] + N[i + 2] * 3), k = lim((a - 0.2) * 1.5, 0, 1) * 0.6 + lim(b * 2, 0, 1) * 0.4, d = i / 3 < g0, f = d ? [0.2, 0.3, 0.34] : [0.2, 0.32, 0.32]; for (let q = 0; q < 3; q++) C[i + q] *= 1 - k * f[q]; }
  }

  // R9.19: o escaneador não vê entre os dentes, então o recorte fica aberto dos lados. Aqui cada coroa vira uma superfície fechada:
  // raio medido a partir do centro do dente em todas as direções; onde não há medida, o valor vem dos vizinhos (sem degrau).
  function fechar(coroas, ds, sg, C) {
    const T = 120, F = 60; for (const c of coroas) {
      const d = ds.find((q) => q.id === c.id); if (!d) continue; const alt = d.colo - d.ponta, uc = d.ponta + alt * 0.55, a = d.larg / 2, b = alt / 2, e = Math.max(2, (d.fora - d.dentro) / 2), zc = (d.fora + d.dentro) / 2, mx = new Float32Array(T * F).fill(NaN), so = new Float32Array(T * F), nu = new Uint16Array(T * F), am = [];
      const loc = (v) => { const x = c.P[v * 3] - d.c[0], z = c.P[v * 3 + 2] - d.c[2]; return [(x * d.md[0] + z * d.md[1]) / a, (sg * c.P[v * 3 + 1] - uc) / b, (x * d.fo[0] + z * d.fo[1] - zc) / e]; };
      const poe = (p) => { const r = Math.hypot(p[0], p[1], p[2]); if (r < 0.2) return; const k = Math.min(F - 1, Math.floor(Math.acos(lim(-p[1] / r, -1, 1)) / Math.PI * F)) * T + Math.floor(((Math.atan2(p[2], p[0]) / (2 * Math.PI) + 1) % 1) * T) % T; am.push(k, r); if (!(r <= mx[k])) mx[k] = r; };
      for (let i = 0; i < c.I.length; i += 3) { const A = loc(c.I[i]), B = loc(c.I[i + 1]), D = loc(c.I[i + 2]); if (i % 9 === 0) { poe(A); poe(B); poe(D); } const n = Math.min(12, 1 + Math.ceil(Math.max(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), Math.hypot(A[0] - D[0], A[1] - D[1], A[2] - D[2])) / 0.05)); for (let x = 0; x < n; x++) for (let y = 0; x + y < n; y++) { const f = (x + 0.33) / n, g = (y + 0.33) / n; poe([0, 1, 2].map((q) => A[q] + (B[q] - A[q]) * f + (D[q] - A[q]) * g)); } }
      for (let i = 0; i < am.length; i += 2) if (am[i + 1] > mx[am[i]] - 0.08) { so[am[i]] += am[i + 1]; nu[am[i]]++; }
      const R = new Float32Array(T * F), fx = new Uint8Array(T * F); for (let k = 0; k < T * F; k++) if (nu[k]) { R[k] = so[k] / nu[k]; fx[k] = 1; }
      // a borda do recorte é irregular: solta as duas primeiras casas ao lado de um vazio grande
      const raiz = (0.45 * alt + 2.6) / b; for (let k = 0; k < T; k++) { R[(F - 1) * T + k] = raiz; fx[(F - 1) * T + k] = 1; }
      const viz = (g, k) => [g > 0 ? (g - 1) * T + k : g * T + (k + T / 2) % T, g < F - 1 ? (g + 1) * T + k : g * T + (k + T / 2) % T, g * T + (k + 1) % T, g * T + (k + T - 1) % T];
      for (let r = 0; r < 2; r++) { const t = []; for (let g = 1; g < F - 1; g++) for (let k = 0; k < T; k++) if (fx[g * T + k] && viz(g, k).filter((q) => !fx[q]).length > 1) t.push(g * T + k); for (const q of t) fx[q] = 0; }
      // começa pelo vizinho mais perto e espalha até ficar liso
      let fila = []; const tem = fx.slice(); for (let k = 0; k < T * F; k++) if (fx[k]) fila.push(k); for (let i = 0; i < fila.length; i++) { const k = fila[i]; for (const q of viz(Math.floor(k / T), k % T)) if (!tem[q]) { tem[q] = 1; R[q] = R[k]; fila.push(q); } }
      for (let r = 0; r < 260; r++) for (let g = 0; g < F; g++) for (let k = 0; k < T; k++) { const i = g * T + k; if (fx[i]) continue; const v = viz(g, k); R[i] += ((R[v[0]] + R[v[1]] + R[v[2]] + R[v[3]]) / 4 - R[i]) * 1.6; }
      for (let r = 0; r < 3; r++) { const Q = R.slice(); for (let g = 0; g < F; g++) for (let k = 0; k < T; k++) { const v = viz(g, k); R[g * T + k] = Q[g * T + k] * 0.5 + (Q[v[0]] + Q[v[1]] + Q[v[2]] + Q[v[3]]) * 0.125; } }
      const P = [], S = [], O = [], I = []; for (let g = 0; g < F; g++) for (let k = 0; k < T; k++) { const p = (g + 0.5) / F * Math.PI, h = (k + 0.5) / T * 2 * Math.PI, r = R[g * T + k], m = r * Math.sin(p) * Math.cos(h) * a, u = uc - r * Math.cos(p) * b, f = r * Math.sin(p) * Math.sin(h) * e + zc, x = d.c[0] + d.md[0] * m + d.fo[0] * f, z = d.c[2] + d.md[1] * m + d.fo[1] * f, q = sRo(C, x, z); P.push(x, sg * u, z); S.push(q[0]); O.push(q[1]); }
      const nv = T * F; for (const g of [0, F - 1]) { let x = 0, y = 0, z = 0; for (let k = 0; k < T; k++) { const i = (g * T + k) * 3; x += P[i] / T; y += P[i + 1] / T; z += P[i + 2] / T; } P.push(x, y, z); const q = sRo(C, x, z); S.push(q[0]); O.push(q[1]); }
      for (let g = 0; g + 1 < F; g++) for (let k = 0; k < T; k++) { const i = g * T + k, j = g * T + (k + 1) % T; I.push(i, i + T, j, j, i + T, j + T); } for (let k = 0; k < T; k++) { const j = (k + 1) % T; I.push(nv, k, j, nv + 1, (F - 1) * T + j, (F - 1) * T + k); }
      let vol = 0; const o = [d.c[0], sg * uc, d.c[2]]; for (let j = 0; j < I.length; j += 3) { const [A, B, D] = [0, 1, 2].map((w) => [0, 1, 2].map((q) => P[I[j + w] * 3 + q] - o[q])); vol += A[0] * (B[1] * D[2] - B[2] * D[1]) - A[1] * (B[0] * D[2] - B[2] * D[0]) + A[2] * (B[0] * D[1] - B[1] * D[0]); } if (vol < 0) for (let j = 0; j < I.length; j += 3) { const x = I[j + 1]; I[j + 1] = I[j + 2]; I[j + 2] = x; }
      Object.assign(c, { P, I, s: S, ro: O, fechada: true });
    } return coroas;
  }

  // ------------------------------------------------------------ boca de exemplo (nenhum paciente): dentes desenhados por medidas médias
  const LARG = { sup: [0, 8.6, 6.8, 7.7, 7, 6.8, 10.2, 9.6, 8.8], inf: [0, 5.4, 6, 6.9, 7, 7.1, 11, 10.4, 9.8] }, ESP = { sup: [0, 7.1, 6.3, 8, 9.1, 9, 11, 10.8, 10.2], inf: [0, 6, 6.3, 7.8, 7.7, 8.2, 10.3, 10, 9.4] };
  const INCL = { sup: [0, 0.2, 0.17, 0.05, -0.05, -0.08, -0.1, -0.1, -0.1], inf: [0, 0.08, 0.06, -0.03, -0.12, -0.18, -0.24, -0.26, -0.26] };
  // dentes de leite: usam a forma do permanente parecido, na largura deles (mm)
  const LEITE = { sup: [0, 6.5, 5.1, 7, 7.3, 8.8], inf: [0, 4.2, 4.1, 5, 7.7, 9.9] };
  function coroa(arc, tipo) { // forma local: x mésio-distal, h altura (0 na ponta), z para a bochecha
    const W = LARG[arc][tipo] / 2, E = ESP[arc][tipo] / 2, H = ALT[arc][tipo], P = [], I = [], T = 72, fren = tipo <= 3, sup = arc === "sup", ex = fren ? 2.35 : 2.7, linhas = [];
    const cusp = tipo === 3 ? null : fren ? null : tipo < 6 ? [[0, 0.52, 2.5], [0, -0.5, sup ? 2.1 : 1.3]] : sup ? [[-0.46, 0.5, 2.2], [0.46, 0.5, 2.1], [-0.42, -0.48, 2.3], [0.5, -0.5, 1.7]] : [[-0.55, 0.5, 2.1], [0.02, 0.54, 2], [0.6, 0.46, 1.7], [-0.46, -0.5, 2.3], [0.46, -0.5, 2.2]];
    const alt = (x, z) => { if (!cusp) return 0; let t = 0; for (const [a, b, h] of cusp) { const d = ((x / W - a) / (tipo < 6 ? 0.62 : 0.36)) ** 2 + ((z / E - b) / 0.4) ** 2; t = Math.max(t, 0) + h * Math.exp(-d) * (1 - t / 6); } const crista = 1.15 * sm(0.55, 0.88, Math.abs(x) / W) * (1 - sm(0.5, 0.95, Math.abs(z) / E)); return 2.35 - Math.max(t, crista); };
    const larg = (h) => W * (fren ? (tipo === 3 ? mix(0.8, 1, sm(0, H * 0.42, h)) : mix(0.93, 1, sm(0, H * 0.28, h))) * mix(1, tipo === 1 && sup ? 0.76 : 0.7, sm(H * 0.35, H * 1.1, h)) : mix(0.9, 1, sm(0, H * 0.42, h)) * mix(1, 0.85, sm(H * 0.45, H * 1.1, h)));
    const vest = (h) => (fren ? E * mix(tipo === 3 ? 0.42 : 0.3, 1, Math.sin(lim(h / (H * 0.82), 0, 1) * Math.PI / 2)) * mix(1, 0.93, sm(H * 0.8, H * 1.15, h)) : E * mix(0.72, 1, sm(0, H * 0.62, h)) * mix(1, 0.95, sm(H * 0.7, H * 1.1, h)));
    const ling = (h) => (fren ? -E * mix(tipo === 3 ? 0.02 : -0.02, 0.95, sm(tipo === 3 ? 0.2 : 0.8, H * 0.92, h)) + (tipo === 3 ? -0.45 : 0.32) * (1 - sm(0, 2, h)) * -1 - 0.55 : -E * mix(0.74, 0.98, sm(0, H * 0.5, h)) * mix(1, 0.93, sm(H * 0.6, H * 1.1, h)));
    const anel = (h, enc, topo) => { const a = larg(h), v = vest(h), l = ling(h), zc = (v + l) / 2, b = Math.max(0.3, (v - l) / 2), L = []; for (let k = 0; k < T; k++) { const g = k / T * 2 * Math.PI, c = Math.cos(g), s = Math.sin(g), r = (Math.abs(c) ** ex + Math.abs(s) ** ex) ** (-1 / ex); let x = a * c * r * enc, z = zc + b * s * r * enc, y = h; const xr = Math.abs(x) / W;
      if (fren) y += (tipo === 3 ? 2.1 * xr ** 1.25 : 0.55 * xr ** 5 + (sup && tipo === 2 && x > 0 ? 0.5 * xr ** 3 : 0)) * Math.exp(-h / 2.6); else { const y0 = alt(x, z); y = topo ? y0 : y0 + (h - 0.5) * (1 - y0 / (H + 4)) + 0.5; }
      if (fren && z > zc) z += 0.07 * Math.cos(x / W * Math.PI * 2.6) * sm(0.3, 2, h) * (1 - sm(H * 0.5, H * 0.75, h)); L.push([x, y, z]); } linhas.push(L); };
    if (fren) for (const [e, h] of [[0.03, 0], [0.4, 0], [0.72, 0.03], [0.88, 0.12], [0.96, 0.27]]) anel(h, e, true); else for (let k = 0; k <= 12; k++) { const e = 0.02 + 0.92 * k / 12; anel(0.0, e, true); }
    if (!fren) { anel(0.62, 0.985, false); } for (let k = 0; k <= 26; k++) { const h = (fren ? 0.5 : 0.95) + (H + 2.4) * (k / 26) ** 1.15; anel(h, mix(1, 0.62, sm(H * 1.02, H + 3.2, h)), false); }
    linhas.forEach((L) => L.forEach((p) => P.push(p))); for (let r = 0; r + 1 < linhas.length; r++) for (let k = 0; k < T; k++) { const a = r * T + k, b = r * T + (k + 1) % T; I.push(a, a + T, b, b, a + T, b + T); } for (let k = 1; k + 1 < T; k++) I.push(0, k, k + 1);
    return { P, I, H, W: W * 2, E: E * 2 };
  }
  // quanto cada dente sai do lugar: [para fora mm, giro em graus, altura mm] (número do dente)
  const TORTO = { 13: [1.1, -9, -0.5], 12: [-1.4, 17, 0.7], 11: [0.7, -8, -0.1], 21: [-0.2, 13, 0.2], 22: [0.9, -20, 0.5], 23: [1.5, 11, -0.6], 24: [-0.4, 6, 0.1], 14: [-0.3, -5, 0], 43: [0.7, 13, -0.4], 42: [-1.2, -19, 0.5], 41: [0.9, 15, -0.3], 31: [-0.7, -15, 0.3], 32: [1.2, 20, -0.5], 33: [0.4, -14, 0.2], 34: [-0.4, 7, 0], 44: [-0.3, -6, 0] };
  const MENOR = 0.84; // R9.31: dente de leite menor, com o espacinho natural entre eles
  /** op (R9.30, odontograma em 3D): reto = alinhada; siso = com os terceiros molares; dec = dentes de leite; sem = Set com os números que faltam; alt = altura da gengiva (mm). */
  function exemplo(arc, op) {
    op = op || {}; const dec = !!op.dec, meia = dec ? [5, 4, 3, 2, 1] : op.siso ? [8, 7, 6, 5, 4, 3, 2, 1] : [7, 6, 5, 4, 3, 2, 1], nm = meia.length, X = op.siso ? 42 : 37;
    const sg = arc === "sup" ? 1 : -1, W = meia.concat(meia.slice().reverse()), k = (arc === "sup" ? 1 : 0.925) * (dec ? 0.68 : 1), C = [], forma = (t) => (dec && t > 3 ? 6 : t), esc = (t) => (dec ? LEITE[arc][t] / LARG[arc][forma(t)] : 1);
    const f = (x) => 27 * k + (arc === "sup" ? 0 : -1.1) - 0.0225 / k * x * x - 0.0000088 / k ** 3 * x ** 4; let l = 0; for (let x = -X * k, i = 0; i <= 1200; i++, x += 2 * X * k / 1200) { const p = [-x * -1, f(x)]; if (i) l += Math.hypot(p[0] - C[i - 1][0], p[1] - C[i - 1][1]); C.push([p[0], p[1], l]); }
    // a curva corre da direita do paciente (−X) para a esquerda (+X); a normal aponta para a bochecha
    const meio = C[600][2], tot = W.reduce((a, t) => a + LARG[arc][forma(t)] * esc(t), 0); let s = meio - tot / 2; const coroas = [], ds = [], cort = [s];
    // R9.55: op.imp = implantes (não andam: ficam alinhados desde o começo); op.fecha = espaços de extração que o aparelho fecha
    const nDe = (t, i) => (dec ? 40 : 0) + (arc === "sup" ? (i < nm ? 10 + t : 20 + t) : i < nm ? 40 + t : 30 + t), andou = W.map(() => ({ tras: 0, corre: 0 })), fecha = op.fecha || new Set();
    { const gaps = [[], []]; W.forEach((t, i) => { if (fecha.has(nDe(t, i))) gaps[i < nm ? 0 : 1].push(i); }); const dois = gaps[0].length > 0 && gaps[1].length > 0;
      for (const lado of [0, 1]) for (const g of gaps[lado]) { const w = LARG[arc][forma(W[g])] * esc(W[g]) - 0.2, fr = W[g] >= 4 && dois ? 0.62 : 0; // dos dois lados: a frente recua e os de trás completam (na curva, recuar 4 mm fecha só uns 2); de um lado só: vêm os de trás
        W.forEach((t, i) => { if ((i < nm ? 0 : 1) !== lado || i === g) return; const atras = t > W[g]; if (atras) andou[i].corre += (lado ? -1 : 1) * w * (fr ? (arc === "sup" ? 0.71 : 0.75) : 1); else if (fr) { if (t <= 3) andou[i].tras = Math.max(andou[i].tras, w * fr); else andou[i].corre -= (lado ? -1 : 1) * w * fr; } }); } }
    W.forEach((t, i) => {
      const e = esc(t), w = LARG[arc][forma(t)] * e, sc = s + w / 2; s += w; cort.push(s); const num = nDe(t, i), q = noS(C, sc), c = coroa(arc, forma(t)), impl = !!(op.imp && op.imp.has(num)), tor = (!op.reto && !impl && TORTO[num]) || [0, 0, 0], lado = i < nm ? -1 : 1; if (e !== 1) { const m = e * MENOR; c.P.forEach((p) => { p[0] *= m; p[1] *= m; p[2] *= m; }); c.H *= m; c.E *= m; } // x local positivo = distal
      const p0 = arc === "sup" ? (t === 1 ? -1.9 : t === 2 ? -1.45 : t === 3 ? -1.75 : -0.35 + (t >= 7 ? 0.35 * (t - 6) : 0)) : t === 3 ? -0.55 : t < 3 ? -0.2 : 0.15, incl = INCL[arc][t], recuo = (t <= 3 ? 0.36 : 0.02) * c.E; // u da ponta; inclinação da coroa; frente alinhada pela face
      const poe = (dx, giro, du, q) => { const g = giro * Math.PI / 180, ct = Math.cos(g), st = Math.sin(g), tx = q.t[0] * ct + q.n[0] * st, tz = q.t[1] * ct + q.n[1] * st, nx = -tz, nz = tx; return { md: [tx, tz], fo: [nx, nz], o: [q.p[0] + q.n[0] * (dx - recuo), q.p[1] + q.n[1] * (dx - recuo)], u: p0 + du }; }, A = poe(tor[0], tor[1], tor[2], q), an = impl ? { tras: 0, corre: 0 } : andou[i], Z = poe(0, 0, 0, an.corre ? noS(C, sc + an.corre) : q), al = [Z.o[0], Z.o[1]]; if (an.tras) Z.o[1] -= an.tras; const reto = an.corre ? poe(0, 0, 0, q).o : al, P = new Float32Array(c.P.length * 3), S = new Float32Array(c.P.length), R = new Float32Array(c.P.length);
      const ca = Math.cos(incl), sa = Math.sin(incl), hc = c.H * 0.62; c.P.forEach(([x, h, z], v) => { const X = x * lado, z1 = z * ca - (h - hc) * sa, h1 = (h - hc) * ca + z * sa + hc; P[v * 3] = A.o[0] + A.md[0] * X + A.fo[0] * z1; P[v * 3 + 1] = sg * (A.u + h1); P[v * 3 + 2] = A.o[1] + A.md[1] * X + A.fo[1] * z1; [S[v], R[v]] = sRo(C, P[v * 3], P[v * 3 + 2]); });
      // sentido das faces: normal para fora
      const I = c.I.slice(); let vol = 0; for (let j = 0; j < I.length; j += 3) { const [a, b, e] = [I[j] * 3, I[j + 1] * 3, I[j + 2] * 3], ox = A.o[0], oy = sg * (A.u + hc), oz = A.o[1], x1 = P[a] - ox, y1 = P[a + 1] - oy, z1 = P[a + 2] - oz, x2 = P[b] - ox, y2 = P[b + 1] - oy, z2 = P[b + 2] - oz, x3 = P[e] - ox, y3 = P[e + 1] - oy, z3 = P[e + 2] - oz; vol += x1 * (y2 * z3 - z2 * y3) - y1 * (x2 * z3 - z2 * x3) + z1 * (x2 * y3 - y2 * x3); } if (vol < 0) for (let j = 0; j < I.length; j += 3) { const x = I[j + 1]; I[j + 1] = I[j + 2]; I[j + 2] = x; }
      const id = i + 1, uc = A.u + c.H * 0.5, g = Math.atan2(Z.md[1], Z.md[0]) - Math.atan2(A.md[1], A.md[0]), d = { n: num, i: i + 1, id, c: [A.o[0], sg * uc, A.o[1]], md: A.md, fo: A.fo, larg: dec ? w * MENOR : w, fora: c.E / 2, dentro: -c.E / 2, ponta: A.u, colo: A.u + c.H * 0.97, inc: 0, s: sc, incl, sem: !!(op.sem && op.sem.has(num)), alt: dec ? c.H : 0, q: [0, Math.sin(-g / 2), 0, Math.cos(g / 2)], d: [Z.o[0] - A.o[0], sg * (Z.u - A.u), Z.o[1] - A.o[1]] };
      if (an.corre || an.tras) d.fecho = [Z.o[0] - reto[0], 0, Z.o[1] - reto[1]]; // a parte do caminho que é fechar espaço (vem depois de alinhar)
      d.mm = Math.hypot(...d.d); d.graus = Math.abs(tor[1]); coroas.push({ id, P, I, s: S, ro: R, fechada: true }); ds.push(d);
    });
    const r = montar(coroas, ds, { sg, C, alt: op.alt }); relevo(coroas, ds, sg);
    return Object.assign(r, op.pecas ? { coroas } : null, { dentes: ds, etapas: Math.max(8, Math.ceil(Math.max(...ds.map((d) => Math.max(d.mm / 0.25, d.graus / 2))))), falta: 0, desgaste: 0, frente: 0, erro: "", cortes: cort, curva: C.filter((_, i) => i % 6 === 0) });
  }
  // face da frente de cada dente numa grade 9×9: onde o bráquete encosta (m = −0,5…0,5 da largura; h = 0…1 da ponta ao colo)
  function relevo(coroas, ds, sg) {
    for (const d of ds) {
      const c = coroas.find((q) => q.id === d.id), G = new Float32Array(81).fill(NaN), H = d.mg - d.ponta; if (!c) continue;
      for (let v = 0; v < c.P.length / 3; v++) { const x = c.P[v * 3] - d.c[0], z = c.P[v * 3 + 2] - d.c[2], m = (x * d.md[0] + z * d.md[1]) / d.larg + 0.5, h = (sg * c.P[v * 3 + 1] - d.ponta) / H, r = x * d.fo[0] + z * d.fo[1], a = Math.round(m * 8), b = Math.round(h * 8); if (a < 0 || a > 8 || b < 0 || b > 8) continue; const k = b * 9 + a; if (isNaN(G[k]) || r > G[k]) G[k] = r; }
      for (let b = 0; b < 9; b++) { const l = enche(G.slice(b * 9, b * 9 + 9)); for (let a = 0; a < 9; a++) G[b * 9 + a] = l[a] || d.fora * 0.8; } d.rel = Array.from(G, (v) => Math.round(v * 100) / 100);
      const mol = d.n % 10 > 5, hb = lim((mol ? 3.4 : 4.4) / H, 0.35, 0.6); d.hb = hb; d.fa = naFace(d, 0, hb, sg).p; const hl = d.ponta + H * 0.6; d.li = [d.c[0] + d.fo[0] * d.dentro, sg * hl, d.c[2] + d.fo[1] * d.dentro];
    }
  }
  function naFace(d, m, h, sg) { // ponto e inclinação da face vestibular em (m, h)
    const g = (a, b) => { a = lim((a + 0.5) * 8, 0, 8); b = lim(b * 8, 0, 8); const i = Math.min(7, Math.floor(a)), j = Math.min(7, Math.floor(b)), x = a - i, y = b - j, G = d.rel; return (G[j * 9 + i] * (1 - x) + G[j * 9 + i + 1] * x) * (1 - y) + (G[j * 9 + i + 9] * (1 - x) + G[j * 9 + i + 10] * x) * y; };
    const H = d.mg - d.ponta, r = g(m, h), dm = (g(m + 0.14, h) - g(m - 0.14, h)) / (0.28 * d.larg), dh = (g(m, h + 0.16) - g(m, h - 0.16)) / (0.32 * H), p = [d.c[0] + d.md[0] * m * d.larg + d.fo[0] * r, sg * (d.ponta + h * H), d.c[2] + d.md[1] * m * d.larg + d.fo[1] * r];
    const uni = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, ex = uni([d.md[0] + d.fo[0] * lim(dm, -0.6, 0.6), 0, d.md[1] + d.fo[1] * lim(dm, -0.6, 0.6)]), ey0 = uni([d.fo[0] * lim(dh, -0.5, 0.5) * sg, 1, d.fo[1] * lim(dh, -0.5, 0.5) * sg]);
    let ez = [ex[1] * ey0[2] - ex[2] * ey0[1], ex[2] * ey0[0] - ex[0] * ey0[2], ex[0] * ey0[1] - ex[1] * ey0[0]]; if (ez[0] * d.fo[0] + ez[2] * d.fo[1] < 0) ez = ez.map((v) => -v); ez = uni(ez); const ey = uni([ez[1] * ex[2] - ez[2] * ex[1], ez[2] * ex[0] - ez[0] * ex[2], ez[0] * ex[1] - ez[1] * ex[0]]); return { p, ex, ey: ey[1] < 0 ? ey.map((v) => -v) : ey, ez };
  }
  root.SMBoca = { montar, fechar, exemplo, relevo, naFace, sRo, noS, coroa, normais, LARG, ESP, INCL };
  if (typeof module !== "undefined") module.exports = root.SMBoca;
})(typeof window !== "undefined" ? window : globalThis);

// Prontudoc R9.55 · raiz de dente em 3D (só contas): a forma nasce de uma conta de volume (raízes que se fundem no tronco e se separam na furca) e vira uma malha lisa.
//   SMRaiz.modelo({ arc: "sup" | "inf", t: 1 a 8, dec, wa, wb, H, quebrada }) → { raiz: { P, N, I, cor }, canal: { P, N, I } }
//   Medidas em mm. Eixos do dente: a = lado (mesial +), h = para dentro do osso (0 = margem da gengiva), b = frente (vestibular +). wa e wb = metade da largura e da espessura no colo.
(function (root) {
  "use strict";
  const lim = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const une = (a, b, k) => { const h = lim(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }, corta = (a, b, k) => -une(-a, -b, k); // junta ou corta com a quina arredondada

  /** Raízes de cada dente: centro no colo e na ponta (em partes de wa e wb), metade da largura e da espessura, comprimento, curva da ponta para distal (mm). */
  function plano(arc, t, dec) {
    const s = arc === "sup", R = (a0, b0, a1, b1, ra, rb, c, cv) => ({ a0, b0, a1, b1, ra, rb, c, cv });
    if (dec ? t > 3 : t > 5) {
      const ab = dec ? 1.45 : t === 6 ? 1.12 : t === 7 ? 0.95 : 0.78; // o quanto se abrem: leite muito, 1º molar bastante, siso quase juntas
      return s ? { tronco: [0.93, 0.9, 0.3], R: [R(0, -0.42, 0, -0.86 * ab, 0.6, 0.52, 1, -0.2), R(0.44, 0.36, 0.6 * ab, 0.46, 0.5, 0.56, 0.95, 1.5), R(-0.46, 0.34, -0.56 * ab, 0.38, 0.45, 0.5, 0.9, 0.3)] }
        : { tronco: [0.95, 0.88, 0.26], R: [R(0.48, 0, 0.6 * ab, 0, 0.45, 0.88, 1, 1.5), R(-0.48, 0, -0.56 * ab, 0, 0.43, 0.8, 0.95, 0.5)] };
    }
    if (t === 4 && s && !dec) return { tronco: [0.9, 0.9, 0.34], R: [R(0, 0.42, 0.02, 0.56, 0.8, 0.52, 1, 0.8), R(0, -0.42, 0, -0.6, 0.76, 0.5, 0.95, 0.7)] };
    if (t > 3) return { tronco: null, R: [R(0, 0.3, 0, 0.16, 0.94, 0.68, 1, 0.9), R(0, -0.3, 0, -0.16, 0.92, 0.68, 1, 0.9)] }; // pré-molar: uma raiz achatada, com o sulco no meio
    if (!s && t < 3) return { tronco: null, R: [R(0, 0.32, 0, 0.12, 0.94, 0.68, 0.95, 0.4), R(0, -0.32, 0, -0.12, 0.9, 0.66, 0.95, 0.4)] };
    return { tronco: null, R: [R(0, 0, 0, 0, 0.97, 0.97, t === 3 ? 1 : 0.92, t === 2 ? 1.1 : 0.5)] };
  }
  const afina = (k) => Math.max(0, 1 - 0.14 * k - 0.46 * k ** 2.1) * Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 0.8) / 0.2) ** 2)); // cheia no colo, afina devagar, ponta redonda
  const centro = (r, o, k) => { const u = sm(0, 1, k) * 0.55 + k * 0.45; return [o.wa * mix(r.a0, r.a1, u) - r.cv * k ** 3.2, o.wb * mix(r.b0, r.b1, u)]; };

  /** Transforma a conta de volume (negativo = dentro) numa malha lisa, com um vértice por cubinho cortado. */
  const CAN = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ARE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  function malha(f, mn, mx, s) {
    const n = [0, 1, 2].map((q) => Math.ceil((mx[q] - mn[q]) / s) + 1), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), V = new Int32Array(X * Y * Z).fill(-1), P = [], I = [], at = (x, y, z) => x + X * (y + Y * z);
    const G = 4, longe = s * G * 1.5; // blocos longe da superfície levam um valor só (a conta fica umas 3 vezes mais rápida)
    for (let z0 = 0; z0 < Z; z0 += G) for (let y0 = 0; y0 < Y; y0 += G) for (let x0 = 0; x0 < X; x0 += G) {
      const m = (G - 1) / 2, v = f(mn[0] + (x0 + m) * s, mn[1] + (y0 + m) * s, mn[2] + (z0 + m) * s), pula = Math.abs(v) > longe;
      for (let z = z0; z < Math.min(Z, z0 + G); z++) for (let y = y0; y < Math.min(Y, y0 + G); y++) for (let x = x0; x < Math.min(X, x0 + G); x++) F[at(x, y, z)] = pula ? v : f(mn[0] + x * s, mn[1] + y * s, mn[2] + z * s);
    }
    const c = new Float32Array(8);
    for (let z = 0; z + 1 < Z; z++) for (let y = 0; y + 1 < Y; y++) for (let x = 0; x + 1 < X; x++) {
      let m = 0; for (let k = 0; k < 8; k++) { c[k] = F[at(x + CAN[k][0], y + CAN[k][1], z + CAN[k][2])]; if (c[k] < 0) m |= 1 << k; } if (!m || m === 255) continue;
      let q = 0, a = 0, b = 0, d = 0; for (const [u, v] of ARE) { if ((c[u] < 0) === (c[v] < 0)) continue; const t = c[u] / (c[u] - c[v]); a += mix(CAN[u][0], CAN[v][0], t); b += mix(CAN[u][1], CAN[v][1], t); d += mix(CAN[u][2], CAN[v][2], t); q++; }
      V[at(x, y, z)] = P.length / 3; P.push(mn[0] + (x + a / q) * s, mn[1] + (y + b / q) * s, mn[2] + (z + d / q) * s);
    }
    const quad = (a, b, c2, d, vira) => { if (Math.min(a, b, c2, d) < 0) return; vira ? I.push(a, c2, b, a, d, c2) : I.push(a, b, c2, a, c2, d); };
    for (let z = 1; z + 1 < Z; z++) for (let y = 1; y + 1 < Y; y++) for (let x = 1; x + 1 < X; x++) {
      const d0 = F[at(x, y, z)] < 0;
      if (d0 !== F[at(x + 1, y, z)] < 0) quad(V[at(x, y - 1, z - 1)], V[at(x, y, z - 1)], V[at(x, y, z)], V[at(x, y - 1, z)], !d0);
      if (d0 !== F[at(x, y + 1, z)] < 0) quad(V[at(x - 1, y, z - 1)], V[at(x - 1, y, z)], V[at(x, y, z)], V[at(x, y, z - 1)], !d0);
      if (d0 !== F[at(x, y, z + 1)] < 0) quad(V[at(x - 1, y - 1, z)], V[at(x, y - 1, z)], V[at(x, y, z)], V[at(x - 1, y, z)], !d0);
    }
    const N = new Float32Array(P.length), e = 0.12; for (let i = 0; i < P.length; i += 3) { const [a, h, b] = [P[i], P[i + 1], P[i + 2]], g = [f(a + e, h, b) - f(a - e, h, b), f(a, h + e, b) - f(a, h - e, b), f(a, h, b + e) - f(a, h, b - e)], l = Math.hypot(...g) || 1; for (let q = 0; q < 3; q++) N[i + q] = g[q] / l; }
    return { P, N, I };
  }

  const DENT = [0.985, 0.925, 0.8], PONTA = [0.93, 0.83, 0.65], FERIDA = [0.55, 0.44, 0.29], BORDA = [0.84, 0.72, 0.53], feitos = new Map();
  function modelo(o) {
    const ch = [o.arc, o.t, !!o.dec, !!o.quebrada, ...[o.wa, o.wb, o.H].map((v) => v.toFixed(1))].join("|"); if (feitos.has(ch)) return feitos.get(ch);
    const { tronco, R } = plano(o.arc, o.t, o.dec), { wa, wb, H } = o, ini = -2.4;
    // cada raiz: elipse que anda pela curva; perto da ponta fecha redonda
    const uma = (r) => { const L = H * r.c; return (a, h, b) => { const k = lim(h / L, 0, 0.995), [ca, cb] = centro(r, o, k), g = afina(k), ra = Math.max(0.08, wa * r.ra * g), rb = Math.max(0.08, wb * r.rb * g), q = Math.hypot((a - ca) / ra, (b - cb) / rb), d = (q - 1) * Math.min(ra, rb); return h > L ? Math.hypot(Math.max(0, d), h - L) + 0.02 : d; }; };
    const fs = R.map(uma), za = 5 / wa, topo = (a, b) => -1.55 + 0.62 * Math.sin(za * a + 0.9) + 0.35 * Math.sin(1.3 * b + 1.1) + 0.24 * Math.sin(2.3 * za * a - 1.7 * b + 0.4) + 1.3 * Math.max(0, 1 - (a / wa) ** 2 - (b / wb) ** 2); // onde a raiz quebrou: borda irregular e meio fundo
    const f = (a, h, b) => {
      let d = fs[0](a, h, b); for (let i = 1; i < fs.length; i++) d = une(d, fs[i](a, h, b), 0.9);
      if (tronco) { const [ta, tb, th] = tronco, r = Math.sqrt((a / (wa * ta)) ** 2 + (b / (wb * tb)) ** 2 + (Math.max(0, h) / (H * th)) ** 2); d = une(d, (r - 1) * Math.min(wa * ta, wb * tb, H * th), 1.1); }
      return corta(d, o.quebrada ? topo(a, b) - h : ini - h, 0.18);
    };
    const la = wa * 1.6 + 1.8, lb = wb * 1.5 + 0.8, m = malha(f, [-la, ini - 0.9, -lb], [la, H + 0.9, lb], o.passo || 0.36), cor = [];
    for (let i = 0; i < m.P.length; i += 3) {
      const [a, h, b] = [m.P[i], m.P[i + 1], m.P[i + 2]], [na, nh, nb] = [m.N[i], m.N[i + 1], m.N[i + 2]], ab = lim(f(a + na * 1.3, h + nh * 1.3, b + nb * 1.3) / 1.3, 0, 1), luz = mix(0.62, 1, ab), k = sm(0.1, 1, h / H), veio = 1 + 0.018 * Math.sin(h * 2.1 + a * 3) * Math.sin(b * 2.7 + a);
      let c = DENT.map((v, q) => mix(v, PONTA[q], k)); if (o.quebrada) { const d = h - topo(a, b), g = 1 - sm(0.05, 1.1, d), dentro = 1 - sm(0.35, 1, Math.hypot(a / wa, b / wb)); c = c.map((v, q) => mix(v, mix(BORDA[q], FERIDA[q], dentro), nh < -0.35 && d < 0.6 ? 1 : g * 0.6)); }
      for (const v of c) cor.push(lim(v * luz * veio, 0, 1));
    }
    m.cor = cor;
    // canais: saem macios da câmara, seguem o meio de cada raiz e afinam até perto da ponta; raiz larga do molar de baixo tem dois
    const mol = !!tronco, fino = o.dec ? 0.8 : 1, so = (b0, b1) => Object.assign({}, R[0], { b0, b1 }), lista = R.length === 2 && !mol ? [so(0, 0)] : o.arc === "inf" && mol ? [so(0.3, 0.26), so(-0.3, -0.26), R[1]] : R;
    const cs = lista.map((r) => { const L = H * r.c * 0.94, r0 = (mol ? 0.56 : lim(wa * 0.3, 0.5, 0.95)) * fino; return (a, h, b) => { const k = lim(h / (H * r.c), 0, 0.94), [ca, cb] = centro(r, o, k), e = mol ? mix(0.46, 1, sm(-0.1, 0.6, k)) : 1, q = r0 * mix(1, 0.36, (k / 0.94) ** 0.8), d = Math.hypot(a - ca * e, b - cb * e); return h > L ? Math.hypot(d, h - L) - q : d - q; }; });
    const g = (a, h, b) => { let d = cs[0](a, h, b); for (let i = 1; i < cs.length; i++) d = une(d, cs[i](a, h, b), 0.35); if (mol) { const ra = wa * 0.4, rb = wb * 0.36, q = Math.sqrt((a / ra) ** 2 + (b / rb) ** 2 + ((h + 0.1) / 1.5) ** 2); d = une(d, (q - 1) * Math.min(ra, rb, 1.5), 1.3); } return corta(d, -1 - h, 0.2); };
    const x = { raiz: m, canal: o.quebrada ? null : malha(g, [-la, -1.7, -lb], [la, H + 0.4, lb], o.passo ? o.passo * 0.65 : 0.23) }; feitos.set(ch, x); return x;
  }
  root.SMRaiz = { modelo, malha };
  if (typeof module !== "undefined") module.exports = root.SMRaiz;
})(typeof window !== "undefined" ? window : globalThis);

// Prontudoc R9.18 · escaneamento bonito e alinhamento automático (só contas, sem tela; roda no orto-worker.js).
//   SMOrtoAuto.preparar({ pos, idx, nor, arc, col? }, { cortes? }) →
//     { pos, nor, col, idx, mov, idxAl, dentes, etapas, falta, cortes, curva } da arcada separada dente a dente, sem a borda quebrada e com base lisa.
//   Eixos do escaneador: Y para cima, +Z frente, +X esquerda do paciente. u = altura a partir das pontas dos dentes, crescendo para a gengiva.
//   mov = [dente1, peso1, dente2, peso2] por vértice: o dente anda rígido e a gengiva acompanha os dois vizinhos.
// shortcut: simulação ilustrativa pela forma da coroa (não vê raiz nem osso); para plano de tratamento, usar o programa do alinhador.
(function (root) {
  "use strict";
  const lim = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const pct = (a, q) => { const s = Float32Array.from(a).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; };
  // larguras médias (mm) do 8 ao 1
  const LARG = { sup: [9, 10, 10.4, 6.8, 7.1, 7.6, 6.7, 8.6], inf: [10, 10.5, 11.2, 7.2, 7.1, 6.9, 5.9, 5.3] };

  function vizinhos(I, nv) {
    const off = new Uint32Array(nv + 1); for (let i = 0; i < I.length; i++) off[I[i] + 1] += 2; for (let i = 0; i < nv; i++) off[i + 1] += off[i];
    const f = off.slice(0, nv), adj = new Uint32Array(off[nv]); for (let i = 0; i < I.length; i += 3) for (let a = 0; a < 3; a++) { const v = I[i + a]; adj[f[v]++] = I[i + (a + 1) % 3]; adj[f[v]++] = I[i + (a + 2) % 3]; }
    return { off, adj };
  }
  function media(src, V, voltas, fixo) { let a = src; const n = a.length; for (let r = 0; r < voltas; r++) { const b = new Float32Array(n); for (let v = 0; v < n; v++) { if (fixo && fixo[v]) { b[v] = a[v]; continue; } let t = a[v], c = 1; for (let j = V.off[v]; j < V.off[v + 1]; j++) { t += a[V.adj[j]]; c++; } b[v] = t / c; } a = b; } return a; }
  function normais(pos, idx) {
    const n = new Float32Array(pos.length);
    for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const j of [a, b, c]) { n[j] += x; n[j + 1] += y; n[j + 2] += z; } }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n;
  }
  function Fila(cap) { // fila de prioridade (heap binário)
    let hv = new Uint32Array(cap), hd = new Float64Array(cap), n = 0;
    return {
      get n() { return n; },
      poe(v, d) { if (n >= hv.length) { const a = new Uint32Array(n * 2), b = new Float64Array(n * 2); a.set(hv); b.set(hd); hv = a; hd = b; } let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (hd[p] <= d) break; hd[i] = hd[p]; hv[i] = hv[p]; i = p; } hd[i] = d; hv[i] = v; },
      tira() { const v = hv[0], d = hd[0], lv = hv[--n], ld = hd[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hd[c + 1] < hd[c]) c++; if (hd[c] >= ld) break; hd[i] = hd[c]; hv[i] = hv[c]; i = c; } hd[i] = ld; hv[i] = lv; return [v, d]; },
    };
  }
  const comp = (P, a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  function mmq(X, y, w) { // mínimos quadrados com pesos (sistema normal + Gauss)
    const n = X[0].length, A = Array.from({ length: n }, () => new Array(n + 1).fill(0)); X.forEach((r, i) => { for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) A[a][b] += w[i] * r[a] * r[b]; A[a][n] += w[i] * r[a] * y[i]; } });
    for (let a = 0; a < n; a++) { A[a][a] += 1e-9; let p = a; for (let b = a + 1; b < n; b++) if (Math.abs(A[b][a]) > Math.abs(A[p][a])) p = b; [A[a], A[p]] = [A[p], A[a]]; if (Math.abs(A[a][a]) < 1e-14) continue; for (let b = 0; b < n; b++) if (b !== a) { const f = A[b][a] / A[a][a]; for (let c = a; c <= n; c++) A[b][c] -= f * A[a][c]; } }
    return A.map((r, i) => (Math.abs(r[i]) < 1e-14 ? 0 : r[n] / r[i]));
  }

  // ------------------------------------------------------------ 1) forma da arcada: altura das pontas, curva e posição s ao longo dela
  function analisar(m) {
    const P = m.pos, NO = m.nor, nv = P.length / 3, sg = m.arc === "sup" ? 1 : -1, V = vizinhos(m.idx, nv), NB = 72;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < nv; i++) { const x = P[i * 3], z = P[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const cx = (x0 + x1) / 2, cz = z0 + (z1 - z0) * 0.42, ang = new Float32Array(nv), bins = Array.from({ length: NB }, () => []), bin = (a) => Math.min(NB - 1, Math.floor((a + Math.PI) / (2 * Math.PI) * NB));
    for (let i = 0; i < nv; i++) { ang[i] = Math.atan2(P[i * 3] - cx, P[i * 3 + 2] - cz); bins[bin(ang[i])].push(i); }
    // pontas por direção, comparadas com um plano oclusal único: onde não há dente (retromolar, palato) a gengiva não vira "ponta"
    const px = [], occ = bins.map((b, k) => { if (b.length < 40) return NaN; const u = pct(b.map((v) => sg * P[v * 3 + 1]), 0.02); let sx = 0, sz = 0, n = 0; for (const v of b) if (sg * P[v * 3 + 1] <= u + 0.4) { sx += P[v * 3] - cx; sz += P[v * 3 + 2] - cz; n++; } px.push([k, u, sx / n, sz / n]); return u; });
    let W = px.map(() => 1), pl = [0, 0, 0, 0]; const linha = (x, z) => [1, x / 30, z / 30, (z / 30) ** 2];
    for (let r = 0; r < 12; r++) { pl = mmq(px.map((q) => linha(q[2], q[3])), px.map((q) => q[1]), W); W = px.map((q) => { const e = q[1] - linha(q[2], q[3]).reduce((s, v, i) => s + v * pl[i], 0); return e > 0 ? 1 / (1 + (e / 0.5) ** 4) : 1; }); }
    const plano = (x, z) => linha(x - cx, z - cz).reduce((s, v, i) => s + v * pl[i], 0);
    const cheia = (a) => { for (let k = 0; k < NB; k++) if (isNaN(a[k])) for (let d = 1; d < NB; d++) { const p = a[(k + d) % NB], q = a[(k - d + NB) % NB]; if (!isNaN(p) || !isNaN(q)) { a[k] = isNaN(p) ? q : isNaN(q) ? p : (p + q) / 2; break; } } return a; };
    cheia(occ); const interp = (a, g) => { const f = (g + Math.PI) / (2 * Math.PI) * NB - 0.5, k = Math.floor(f), t = f - k; return a[(k + NB) % NB] * (1 - t) + a[(k + 1) % NB] * t; };
    const h = new Float32Array(nv), alt = new Float32Array(nv); // h = altura acima das pontas; alt = altura máxima de coroa ali
    for (let i = 0; i < nv; i++) { const c = Math.cos(ang[i]), p = plano(P[i * 3], P[i * 3 + 2]); h[i] = sg * P[i * 3 + 1] - Math.min(interp(occ, ang[i]), p + 1); alt[i] = 7 + 3.5 * (c > 0 ? c * c : 0); }
    let k = new Float32Array(nv);
    for (let v = 0; v < nv; v++) { let t = 0, c = 0; const o = v * 3; for (let j = V.off[v]; j < V.off[v + 1]; j++) { const u = V.adj[j] * 3, dx = P[u] - P[o], dy = P[u + 1] - P[o + 1], dz = P[u + 2] - P[o + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > 0) { t += (NO[o] * dx + NO[o + 1] * dy + NO[o + 2] * dz) / d2; c++; } } k[v] = c ? 2 * t / c : 0; }
    k = media(k, V, 3);
    // curva da arcada: raio médio das pontas em cada direção
    const rs = Array.from({ length: NB }, () => []); for (let v = 0; v < nv; v++) if (h[v] < 1.6 && k[v] < 0) rs[bin(ang[v])].push(Math.hypot(P[v * 3] - cx, P[v * 3 + 2] - cz));
    const tem = rs.map((b) => b.length >= 12), r0 = cheia(rs.map((b, i) => (tem[i] ? pct(b, 0.5) : NaN))), r = r0.map((_, i) => { let s = 0, w = 0; for (let d = -3; d <= 3; d++) { const q = Math.exp(-d * d / 4); s += r0[(i + d + NB) % NB] * q; w += q; } return s / w; });
    let kA = NB >> 1, kB = NB >> 1; for (let i = 5; i < NB - 5; i++) if (tem[i]) { kA = Math.min(kA, i); kB = Math.max(kB, i); } // espaço de dente perdido no meio não encerra a arcada
    const g0 = kA / NB * 2 * Math.PI - Math.PI - 0.12, g1 = (kB + 1) / NB * 2 * Math.PI - Math.PI + 0.12, C = [], N = 600; let L = 0;
    for (let i = 0; i <= N; i++) { const g = g0 + (g1 - g0) * i / N, q = interp(r, g), p = [cx + Math.sin(g) * q, cz + Math.cos(g) * q]; if (i) L += Math.hypot(p[0] - C[i - 1][0], p[1] - C[i - 1][1]); C.push([p[0], p[1], L]); }
    const s = new Float32Array(nv), ro = new Float32Array(nv);
    for (let v = 0; v < nv; v++) {
      const i0 = lim(Math.round((ang[v] - g0) / (g1 - g0) * N), 0, N), x = P[v * 3], z = P[v * 3 + 2]; let b = i0, d = Infinity;
      for (let i = Math.max(0, i0 - 60); i <= Math.min(N, i0 + 60); i += 3) { const e = (C[i][0] - x) ** 2 + (C[i][1] - z) ** 2; if (e < d) { d = e; b = i; } }
      for (let i = Math.max(0, b - 2); i <= Math.min(N, b + 2); i++) { const e = (C[i][0] - x) ** 2 + (C[i][1] - z) ** 2; if (e < d) { d = e; b = i; } }
      s[v] = C[b][2]; ro[v] = Math.sqrt(d) * (Math.hypot(x - cx, z - cz) > Math.hypot(C[b][0] - cx, C[b][1] - cz) ? 1 : -1);
    }
    return { V, sg, h, alt, k, s, ro, C, L, cx, cz, plano };
  }
  const noS = (C, s) => { let a = 0, b = C.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (C[m][2] <= s) a = m; else b = m; } const t = lim((s - C[a][2]) / ((C[b][2] - C[a][2]) || 1), 0, 1), q = [C[a][0] + (C[b][0] - C[a][0]) * t, C[a][1] + (C[b][1] - C[a][1]) * t], l = Math.hypot(C[b][0] - C[a][0], C[b][1] - C[a][1]) || 1, tx = (C[b][0] - C[a][0]) / l, tz = (C[b][1] - C[a][1]) / l; return { p: q, t: [tx, tz], n: [-tz, tx] }; }; // n = para fora (vestibular)

  // ------------------------------------------------------------ 2) onde um dente acaba e o outro começa
  function dividir(m, A) {
    const B = 0.25, nb = Math.ceil(A.L / B) + 1, nv = A.h.length, con = new Float32Array(nb), pes = new Float32Array(nb), pts = Array.from({ length: nb }, () => []), esp = Array.from({ length: nb }, () => []);
    for (let v = 0; v < nv; v++) { if (Math.abs(A.ro[v]) > 7 || A.h[v] > A.alt[v] * 0.7) continue; const b = Math.round(A.s[v] / B); con[b] += Math.max(0, A.k[v]); pes[b]++; pts[b].push(A.h[v]); if (A.h[v] < 5) esp[b].push(A.ro[v]); }
    const E = new Float32Array(nb), T = new Float32Array(nb), Kc = new Float32Array(nb), coroa = new Uint8Array(nb); let ult = 6;
    for (let b = 0; b < nb; b++) { const q = pts[b].length > 4 ? pct(pts[b], 0.03) : NaN; E[b] = isNaN(q) ? 6 : Math.min(6, q); T[b] = esp[b].length > 6 ? (ult = pct(esp[b], 0.95) - pct(esp[b], 0.05)) : ult * 0.8; Kc[b] = pes[b] > 4 ? con[b] / pes[b] : 0; coroa[b] = E[b] < 3 ? 1 : 0; }
    const suave = (a, w) => { const o = new Float32Array(nb); for (let i = 0; i < nb; i++) { let s = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(nb - 1, i + w); j++) { s += a[j]; n++; } o[i] = s / n; } return o; };
    const norma = (a) => { const f = suave(a, 1), g = suave(a, 14), o = f.map((v, i) => v - g[i]); let s = 0, n = 0; for (let i = 0; i < nb; i++) if (coroa[i]) { s += o[i] * o[i]; n++; } s = Math.sqrt(s / (n || 1)) || 1; return o.map((v) => lim(v / s, -2.5, 2.5)); };
    const e = norma(E), t = norma(T), c = norma(Kc), G = e.map((v, i) => v * 0.9 + c[i] * 0.8 - t[i] * 0.6);
    let ini = 0, fim = nb - 1; while (ini < nb && !coroa[ini]) ini++; while (fim > ini && !coroa[fim]) fim--; if ((fim - ini) * B < 25) throw new Error("não achei os dentes neste escaneamento");
    const ac = new Float32Array(nb + 1); for (let i = 0; i < nb; i++) ac[i + 1] = ac[i] + coroa[i]; const frac = (a, b) => (ac[b] - ac[a]) / Math.max(1, b - a);
    let xm = 0, dm = Infinity; for (let i = 0; i < nb; i++) { const p = noS(A.C, i * B).p; if (p[1] > A.cz && Math.abs(p[0] - A.cx) < dm) { dm = Math.abs(p[0] - A.cx); xm = i; } }
    const W = LARG[m.arc].concat(LARG[m.arc].slice().reverse()); let best = null;
    for (const f of [0.85, 0.92, 1, 1.08, 1.16]) {
      // D[j][p] = menor custo com os j primeiros dentes terminando em p; cada posição pode ter dente, espaço vazio ou nada
      const P0 = ini - 6, n = fim - ini + 13, D = Array.from({ length: 17 }, () => new Float64Array(n).fill(Infinity)), de = Array.from({ length: 17 }, () => new Int32Array(n)), ti = Array.from({ length: 17 }, () => new Uint8Array(n));
      for (let p = 0; p < n; p++) D[0][p] = (ac[lim(P0 + p, 0, nb)] - ac[lim(ini, 0, nb)]) * 1.2; // coroa que sobra na ponta custa caro
      for (let j = 0; j < 16; j++) {
        const w0 = W[j] * f / B, sd = w0 * 0.16, siso = j === 0 || j === 15;
        for (let p = 0; p < n; p++) {
          const d0 = D[j][p]; if (d0 === Infinity) continue; const a = lim(P0 + p, 0, nb - 1);
          const poe = (q, c, k) => { if (j === 7) c += ((P0 + q - xm) * B / 2.5) ** 2 * 0.5; if (c < D[j + 1][q]) { D[j + 1][q] = c; de[j + 1][q] = p; ti[j + 1][q] = k; } };
          poe(p, d0 + (siso ? 0 : j === 1 || j === 14 ? 4 : 9), 0);
          for (let q = p + Math.round(w0 * 0.55); q < Math.min(n, p + w0 * 1.5); q++) { const b = lim(P0 + q, 0, nb - 1), fr = frac(a, b), w = (q - p - w0) / sd; poe(q, d0 + w * w - (G[a] + G[b]) * 1.1 + (1 - fr) * 25 + (siso ? 3 : 0), 1); if (fr < 0.5) poe(q, d0 + 5 + fr * 20, 2); }
        }
      }
      for (let p = 0; p < n; p++) { const c = D[16][p] + (ac[lim(fim + 1, 0, nb)] - ac[lim(P0 + p, 0, nb)]) * 1.2 + ((f - 1) / 0.08) ** 2; if (!best || c < best.c) { const d = []; let q = p; for (let j = 16; j > 0; j--) { if (ti[j][q]) d.unshift({ i: j - 1, a: (P0 + de[j][q]) * B, b: (P0 + q) * B, vazio: ti[j][q] === 2 }); q = de[j][q]; } best = { c, d }; } }
    }
    return best.d.filter((d, i, l) => !(d.vazio && (i === 0 || i === l.length - 1)));
  }
  const numero = (arc, i) => (arc === "sup" ? (i < 8 ? 18 - i : 13 + i) : i < 8 ? 48 - i : 23 + i);
  // divisões corrigidas na tela: [{ a, b }] em s → o meio continua onde estava
  function deCortes(cs, A) {
    const v = cs.slice().sort((a, b) => a - b), d = []; let m = 0, dm = Infinity; v.forEach((s, i) => { const q = noS(A.C, s).p, e = q[1] > A.cz ? Math.abs(q[0] - A.cx) : Infinity; if (e < dm) { dm = e; m = i; } });
    for (let i = 0; i + 1 < v.length; i++) { const j = 8 + i - m; if (j >= 0 && j < 16 && v[i + 1] - v[i] > 2) d.push({ i: j, a: v[i], b: v[i + 1], vazio: false }); } return d;
  }

  // ------------------------------------------------------------ 3) cada vértice ganha o seu dente (0 = gengiva): disputa que para nas dobras
  function rotular(m, A, div) {
    const P = m.pos, { V, h, alt, k, s, ro } = A, nv = h.length, rot = new Uint8Array(nv), D = new Float64Array(nv).fill(Infinity), F = Fila(nv * 3), rIn = new Map();
    const dentes = div.filter((d) => !d.vazio), nb = Math.ceil(A.L) + 2, id = new Uint8Array(nb * 4), dentro = new Float32Array(nb * 4);
    dentes.forEach((d, i) => { for (let q = Math.max(0, Math.ceil(d.a * 4)); q < d.b * 4 && q < id.length; q++) { id[q] = i + 1; dentro[q] = Math.min(q / 4 - d.a, d.b - q / 4) / (d.b - d.a); } });
    dentes.forEach((d, i) => { const l = []; for (let v = 0; v < nv; v++) if (h[v] < 1.4 && k[v] < 0 && s[v] > d.a && s[v] < d.b) l.push(ro[v]); rIn.set(i + 1, l.length > 8 ? pct(l, 0.04) : -3); });
    const q4 = (v) => Math.min(id.length - 1, Math.round(s[v] * 4));
    for (let v = 0; v < nv; v++) {
      const q = q4(v), i = id[q], ri = i ? rIn.get(i) : -2;
      if (i && dentro[q] > 0.22 && k[v] < 0.05 && ro[v] > ri - 1 && ro[v] < 6.5 && (h[v] < 1.6 || (h[v] < alt[v] * 0.45 && ro[v] > 0))) { rot[v] = i; D[v] = 0; F.poe(v, 0); }
      else if (h[v] > alt[v] + 2.5 || (ro[v] < ri - 4 && h[v] > alt[v] * 0.45) || ro[v] < -11 || (!i && h[v] > 3)) { D[v] = 0; F.poe(v, 0); }
    }
    while (F.n) {
      const [v, d] = F.tira(); if (d > D[v]) continue; const r = rot[v];
      for (let j = V.off[v]; j < V.off[v + 1]; j++) {
        const u = V.adj[j], cu = Math.max(0, k[u] - 0.12); let lado;
        if (r) { const ri = rIn.get(r), dd = dentes[r - 1], f = Math.max(0, dd.a - s[u], s[u] - dd.b); lado = (h[u] > alt[u] ? 7 : ro[u] < ri - 1.5 ? 4 : 1) * (1 + f * 1.5); } else lado = h[u] < alt[u] * 0.5 && id[q4(u)] ? 6 : 1;
        const nd = d + comp(P, v, u) * (1 + 2500 * cu * cu) * lado; if (nd < D[u]) { D[u] = nd; rot[u] = r; F.poe(u, nd); }
      }
    }
    // contorno da gengiva sem serrilhado: cada ponto segue a maioria dos vizinhos
    for (let r = 0; r < 8; r++) { const o = rot.slice(), c = new Uint8Array(dentes.length + 1); for (let v = 0; v < nv; v++) { c.fill(0); c[o[v]] = 1; for (let j = V.off[v]; j < V.off[v + 1]; j++) c[o[V.adj[j]]]++; let b = o[v]; for (let q = 0; q < c.length; q++) if (c[q] > c[b]) b = q; rot[v] = b; } }
    return { rot, dentes };
  }
  // distância pela superfície a partir de quem 'fonte(v)' aceitar; devolve também de qual dente veio
  function distancia(P, V, nv, fonte, rot) {
    const D = new Float32Array(nv).fill(1e6), de = new Uint8Array(nv), F = Fila(nv); for (let v = 0; v < nv; v++) if (fonte(v)) { D[v] = 0; de[v] = rot ? rot[v] : 1; F.poe(v, 0); }
    while (F.n) { const [v, d] = F.tira(); if (d > D[v] + 1e-6) continue; for (let j = V.off[v]; j < V.off[v + 1]; j++) { const u = V.adj[j], nd = d + comp(P, v, u); if (nd < D[u] - 1e-6) { D[u] = nd; de[u] = de[v]; F.poe(u, nd); } } }
    return { D, de };
  }

  // ------------------------------------------------------------ 4) posição de cada dente e para onde ele vai
  const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qEixo = (e, g) => { const s = Math.sin(g / 2); return [e[0] * s, e[1] * s, e[2] * s, Math.cos(g / 2)]; };
  const qGira = (q, v) => { const x = q[1] * v[2] - q[2] * v[1] + q[3] * v[0], y = q[2] * v[0] - q[0] * v[2] + q[3] * v[1], z = q[0] * v[1] - q[1] * v[0] + q[3] * v[2]; return [v[0] + 2 * (q[1] * z - q[2] * y), v[1] + 2 * (q[2] * x - q[0] * z), v[2] + 2 * (q[0] * y - q[1] * x)]; };
  // movimento do dente d na fração t (0 a 1): { q, c, d } → p' = q·(p − c) + c + d
  function noTempo(d, t) { if (d.fecho) { const a = lim(t / 0.55, 0, 1), b = lim((t - 0.45) / 0.55, 0, 1), k = [a, b].map((v) => v * v * (3 - 2 * v)), g = { q: d.q, c: d.c, d: d.d.map((v, i) => v - d.fecho[i]) }, e = noTempo(g, k[0]); return { q: e.q, c: e.c, d: e.d.map((v, i) => v + d.fecho[i] * k[1]) }; } // R9.55: primeiro alinha e nivela, depois fecha o espaço, como no tratamento
    const w = lim(d.q[3], -1, 1), g = 2 * Math.acos(w), s = Math.sin(g / 2); return { q: s < 1e-6 ? [0, 0, 0, 1] : qEixo([d.q[0] / s, d.q[1] / s, d.q[2] / s], g * t), c: d.c, d: d.d.map((v) => v * t) }; }
  const aplica = (e, p) => { const r = qGira(e.q, [p[0] - e.c[0], p[1] - e.c[1], p[2] - e.c[2]]); return [r[0] + e.c[0] + e.d[0], r[1] + e.c[1] + e.d[1], r[2] + e.c[2] + e.d[2]]; };

  function medirDentes(m, A, R) {
    const P = m.pos, por = R.dentes.map(() => []); for (let v = 0; v < R.rot.length; v++) if (R.rot[v]) por[R.rot[v] - 1].push(v);
    return R.dentes.map((dv, i) => {
      const vs = por[i]; if (vs.length < 30) return null; const coroa = vs.filter((v) => A.h[v] < A.alt[v]), uMin = pct(coroa.map((v) => A.sg * P[v * 3 + 1]), 0.02); let x = 0, y = 0, z = 0; for (const v of coroa) { x += P[v * 3]; y += P[v * 3 + 1]; z += P[v * 3 + 2]; } const n = coroa.length || 1, c = [x / n, y / n, z / n], base = noS(A.C, (dv.a + dv.b) / 2);
      // direção mésio-distal: eixo da própria coroa quando ela é alongada; senão, a da arcada
      const tipo = numero(m.arc, dv.i) % 10; let a = 0, b = 0, d = 0; for (const v of coroa) { if (tipo <= 3 && A.sg * P[v * 3 + 1] > uMin + 3.5) continue; // na frente, só a borda incisal mostra o giro
        const u = P[v * 3] - c[0], w = P[v * 3 + 2] - c[2]; a += u * u; b += u * w; d += w * w; }
      const g = 0.5 * Math.atan2(2 * b, a - d), dif = Math.hypot(a - d, 2 * b), an = dif / (a + d + 1e-9), g0 = Math.atan2(base.t[1], base.t[0]); let e = g - g0; if (tipo === 4 || tipo === 5 || (tipo > 5 && m.arc === "sup")) e += Math.PI / 2; e = ((e + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2; if (Math.abs(e) > 1.05) e = 0;
      const conf = tipo <= 2 ? sm(0.1, 0.35, an) : tipo === 3 ? sm(0.12, 0.4, an) : tipo > 5 ? 0 : sm(0.1, 0.3, an) * 0.8, ang = g0 + e * conf, md = [Math.cos(ang), Math.sin(ang)], fo = [-md[1], md[0]], pm = coroa.map((v) => (P[v * 3] - c[0]) * md[0] + (P[v * 3 + 2] - c[2]) * md[1]), pf = coroa.map((v) => (P[v * 3] - c[0]) * fo[0] + (P[v * 3 + 2] - c[2]) * fo[1]);
      const l0 = pct(pm, 0.01), l1 = pct(pm, 0.99), larg = l1 - l0, mid = (l0 + l1) / 2; c[0] += md[0] * mid; c[2] += md[1] * mid; const fora = pct(pf, 0.97), dentro = pct(pf, 0.03), us = coroa.map((v) => A.sg * P[v * 3 + 1]), ponta = pct(us, 0.02), colo = pct(us, 0.96);
      let inc = 0; if (tipo <= 2) { const X = [], Y = []; coroa.forEach((v, q) => { if (us[q] < ponta + 1.2 && Math.abs(pm[q] - mid) < larg * 0.36) { X.push([1, pm[q] - mid]); Y.push(us[q]); } }); if (X.length > 12) inc = Math.atan(mmq(X, Y, X.map(() => 1))[1]); }
      return { n: numero(m.arc, dv.i), i: dv.i, id: i + 1, c, md, fo, larg, fora, dentro, ponta, colo, inc, s: (dv.a + dv.b) / 2 };
    });
  }
  function planejar(m, A, R, div, ref) {
    const ds = medirDentes(m, A, R), ok = ds.filter(Boolean), vaz = div.filter((d) => d.vazio).map((d) => ({ i: d.i, vazio: true, larg: d.b - d.a })), sg = A.sg;
    if (ok.length < 6) throw new Error("poucos dentes para simular o alinhamento");
    const KV = 0.2, L = ok.map((d) => [d.c[0] + d.fo[0] * d.fora * KV, d.c[2] + d.fo[1] * d.fora * KV]), t0 = (d) => d.n % 10, pares = []; for (const a of ok) { const b = ok.find((q) => q.i === 15 - a.i); if (b && a.i < 8) pares.push((L[ok.indexOf(a)][0] + L[ok.indexOf(b)][0]) / 2); }
    const xm = pares.length ? pares.reduce((s, v) => s + v, 0) / pares.length : A.cx, linha = (x) => [1, (x - xm) / 25, ((x - xm) / 25) ** 2, ((x - xm) / 25) ** 4]; let w0 = ok.map((d) => (t0(d) > 5 ? 3 : t0(d) === 3 ? 2 : 1)), w = w0, q = null;
    for (let r = 0; r < 8; r++) { q = mmq(L.map((p) => linha(p[0])), L.map((p) => p[1]), w); w = L.map((p, i) => { const e = linha(p[0]).reduce((s, v, k) => s + v * q[k], 0) - p[1]; return w0[i] / (1 + (e / 1.5) ** 2); }); }
    q[2] = Math.min(q[2], -2); q[3] = Math.min(q[3], 0); q[1] = lim(q[1], -1.5, 1.5); // sempre em U aberto para trás
    const xs = L.map((p) => p[0]), xa = Math.min(...xs), xb = Math.max(...xs), zm = Math.min(...L.map((p) => p[1]));
    const curva = (f) => { const C = [], fx = 1 + (f - 1) * 0.5; let l = 0; for (let i = 0; i <= 400; i++) { const x = xa - 8 + (xb - xa + 16) * i / 400, z = linha(x).reduce((s, v, k) => s + v * q[k], 0), p = [xm + (x - xm) * fx, zm + (z - zm) * f]; if (i) l += Math.hypot(p[0] - C[i - 1][0], p[1] - C[i - 1][1]); C.push([p[0], p[1], l]); } return C; };
    const sEm = (C, p) => { let b = 0, d = Infinity; for (const c of C) { const e = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2; if (e < d) { d = e; b = c[2]; } } return b; };
    const fila = ok.concat(vaz).sort((a, b) => a.i - b.i), total = fila.reduce((s, d) => s + d.larg, 0) - fila[0].larg / 2 - fila[fila.length - 1].larg / 2, pa = L[ok.indexOf(ok.reduce((a, b) => (a.i < b.i ? a : b)))], pb = L[ok.indexOf(ok.reduce((a, b) => (a.i > b.i ? a : b)))], vao = (f) => { const C = curva(f), k = (p) => { const fx = 1 + (f - 1) * 0.5; return sEm(C, [xm + (p[0] - xm) * fx, zm + (p[1] - zm) * f]); }; return k(pb) - k(pa); };
    const falta = total - vao(1); let a = 0.92, b = 1.09; if (ref) { const C1 = curva(1), topo = Math.max(...C1.map((c) => c[1])); b = lim((ref - 2 - zm) / Math.max(5, topo - zm), 0.93, b); } // o arco de baixo fica por dentro do de cima
    for (let r = 0; r < 24; r++) { const f = (a + b) / 2; if (vao(f) < total) a = f; else b = f; } const C = curva((a + b) / 2), sobra = total - vao((a + b) / 2), ap = lim(1 - Math.max(0, sobra) / total, 0.95, 1); // o que ainda não coube: leve desgaste entre os dentes
    const meio = C.reduce((s, c) => (Math.abs(c[0] - xm) < Math.abs(s[0] - xm) ? c : s))[2];
    let esq = meio, dir = meio; const alvo = new Map(); for (const d of fila.filter((d) => d.i < 8).reverse()) { alvo.set(d.i, esq - d.larg * ap / 2); esq -= d.larg * ap; } for (const d of fila.filter((d) => d.i >= 8)) { alvo.set(d.i, dir + d.larg * ap / 2); dir += d.larg * ap; }
    // nivelar as pontas num plano só; lateral superior meio milímetro mais curto
    const cf = mmq(ok.map((d) => [1, (d.c[0] - xm) / 25, (d.c[2] - A.cz) / 25]), ok.map((d) => d.ponta), ok.map((d) => (t0(d) > 3 ? 2 : 1))), REC = { 1: 0, 2: 0.35, 3: -0.2, 4: 0.1, 5: 0.1, 6: 0, 7: 0, 8: 0 };
    let N = 1, maior = 0;
    for (const d of ok) {
      const e = noS(C, alvo.get(d.i)), t = t0(d), ga = Math.atan2(d.md[1], d.md[0]), gb = Math.atan2(e.t[1], e.t[0]); let g = gb - ga; while (g > Math.PI / 2) g -= Math.PI; while (g < -Math.PI / 2) g += Math.PI; g = t > 5 ? lim(g, -0.08, 0.08) : lim(g, -0.9, 0.9);
      const f = e.n, rec = m.arc === "sup" ? REC[t] : 0, cn = [e.p[0] - f[0] * (d.fora * KV + rec), e.p[1] - f[1] * (d.fora * KV + rec)], up = cf[0] + cf[1] * (cn[0] - xm) / 25 + cf[2] * (cn[1] - A.cz) / 25 + (m.arc === "sup" && t === 2 ? 0.5 : 0), du = lim((up - d.ponta) * 0.85, -2, 2), inc = lim(d.inc, -0.3, 0.3);
      // giro em volta do eixo vertical (no plano x-z o ângulo positivo vai de x para z = giro negativo em Y) e nivelamento da borda incisal
      const q1 = qEixo([0, 1, 0], -g), q2 = qEixo([d.fo[0], 0, d.fo[1]], inc * sg); d.q = qMul(q1, q2); if (d.q[3] < 0) d.q = d.q.map((v) => -v);
      d.d = [cn[0] - d.c[0], sg * du, cn[1] - d.c[2]]; d.mm = Math.hypot(...d.d); d.graus = 2 * Math.acos(lim(d.q[3], -1, 1)) * 180 / Math.PI; N = Math.max(N, d.mm / 0.25, d.graus / 2); maior = Math.max(maior, d.mm);
      
    }
    return { dentes: ok, etapas: lim(Math.ceil(N), 1, 60), falta: Math.round(falta * 10) / 10, desgaste: Math.round(Math.max(0, sobra) * 10) / 10, frente: Math.max(...C.map((c) => c[1])) };
  }

  // ------------------------------------------------------------ 5) recorta a coroa de cada dente; a gengiva lisa e a base são de boca3d.js
  const Boca = root.SMBoca || (typeof require !== "undefined" ? require("./boca3d.js") : null);
  function recortar(m, A, R, dentes) {
    const nv = A.h.length, I0 = m.idx, { V, sg } = A, rot = R.rot, P = new Float32Array(m.pos), por = new Map(dentes.map((d) => [d.id, []]));
    // alisa sem encolher (Taubin): tira o ruído do escaneador e mantém as cúspides
    for (let r = 0; r < 7; r++) for (const f of [0.5, -0.52]) { const Q = P.slice(); for (let v = 0; v < nv; v++) { if (!rot[v]) continue; let x = 0, y = 0, z = 0, c = 0; for (let j = V.off[v]; j < V.off[v + 1]; j++) { const u = V.adj[j]; if (rot[u] !== rot[v]) continue; x += Q[u * 3]; y += Q[u * 3 + 1]; z += Q[u * 3 + 2]; c++; } if (c < 3) continue; const o = v * 3; P[o] += f * (x / c - Q[o]); P[o + 1] += f * (y / c - Q[o + 1]); P[o + 2] += f * (z / c - Q[o + 2]); } }
    const G = new Map(dentes.map((d) => [d.id, d])); for (const d of dentes) d.mg = d.ponta + (d.colo - d.ponta);
    for (let i = 0; i < I0.length; i += 3) { const a = I0[i], b = I0[i + 1], c = I0[i + 2], r = rot[a]; if (!r || rot[b] !== r || rot[c] !== r || !por.has(r)) continue; const d = G.get(r); if (Math.min(sg * P[a * 3 + 1], sg * P[b * 3 + 1], sg * P[c * 3 + 1]) > d.colo + 0.4) continue; por.get(r).push(a, b, c); }
    const saida = []; for (const d of dentes) {
      const t = por.get(d.id), pai = new Map(), raiz = (v) => { while (pai.get(v) !== v) { pai.set(v, pai.get(pai.get(v))); v = pai.get(v); } return v; }; for (const v of t) if (!pai.has(v)) pai.set(v, v); for (let i = 0; i < t.length; i += 3) { const a = raiz(t[i]); pai.set(raiz(t[i + 1]), a); pai.set(raiz(t[i + 2]), a); }
      const n = new Map(); for (let i = 0; i < t.length; i += 3) { const a = raiz(t[i]); n.set(a, (n.get(a) || 0) + 1); } let m0 = -1, mm = 0; for (const [k, c] of n) if (c > mm) { mm = c; m0 = k; } // só o pedaço maior
      const novo = new Map(), Pd = [], S = [], Ro = [], I = []; for (let i = 0; i < t.length; i += 3) { if (raiz(t[i]) !== m0) continue; for (let k = 0; k < 3; k++) { const v = t[i + k]; if (!novo.has(v)) { novo.set(v, S.length); Pd.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); S.push(A.s[v]); Ro.push(A.ro[v]); } I.push(novo.get(v)); } } if (I.length) saida.push({ id: d.id, P: Pd, I, s: S, ro: Ro });
    } return saida;
  }
  // R9.19: aparelho fixo de verdade: o fio reto alinha os BRÁQUETES. Colado fora do centro, o dente termina deslocado; sem bráquete, não anda.
  //   br = { número do dente: { m, h } | 0 } · m = fração da largura, h = fração da coroa; sem nada para o dente = posição ideal
  function puxar(dentes, br, sg) {
    return dentes.map((d) => { const b = br ? br[d.n] : null; if (b === 0) return Object.assign({}, d, { q: [0, 0, 0, 1], d: [0, 0, 0] }); if (!b) return d; const dh = (b.h - d.hb) * (d.mg - d.ponta), dm = b.m * d.larg, g = lim(Math.atan2(dm, Math.max(3, d.fora * 2)), -0.6, 0.6) * 0.8; return Object.assign({}, d, { q: qMul(qEixo([0, 1, 0], g), d.q), d: [d.d[0], d.d[1] - sg * lim(dh, -3, 3), d.d[2]] }); });
  }

  function preparar(m, op) {
    op = op || {}; if (m.arc !== "sup" && m.arc !== "inf") throw new Error("não sei se é a arcada superior ou a inferior");
    const A = analisar(m), div = op.cortes && op.cortes.length > 4 ? deCortes(op.cortes, A) : dividir(m, A), R = rotular(m, A, div); let plano = null, erro = "";
    try { plano = planejar(m, A, R, div, op.ref); } catch (e) { erro = e.message; }
    const ds = plano ? plano.dentes : medirDentes(m, A, R).filter(Boolean).map((d) => Object.assign(d, { q: [0, 0, 0, 1], d: [0, 0, 0], mm: 0, graus: 0 })), co = Boca.fechar(recortar(m, A, R, ds), ds, A.sg, A.C), M = Boca.montar(co, ds, { sg: A.sg, C: A.C }), cortes = [...new Set(div.flatMap((d) => [d.a, d.b]).map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b);
    Boca.relevo(co, ds, A.sg);
    return Object.assign(M, { dentes: ds, etapas: plano ? plano.etapas : 0, falta: plano ? plano.falta : 0, desgaste: plano ? plano.desgaste : 0, frente: plano ? plano.frente : 0, erro, cortes, curva: A.C.filter((_, i) => i % 3 === 0), rot: op.rot ? R.rot : undefined });
  }
  root.SMOrtoAuto = { preparar, noTempo, aplica, puxar, qGira, noS, analisar, dividir, rotular, numero };
  if (typeof module !== "undefined") module.exports = root.SMOrtoAuto;
})(typeof window !== "undefined" ? window : globalThis);

// Prontudoc R9.30 · odontograma em 3D (só contas; quem mostra é o SMScan3D.abrir com opt.odonto).
//   est = { "13": { alvo (dente escolhido na tela), sem, impl, enx, cor: "au"|"po"|"mc"|"ou"|"", rest: { kind, faces }, fac, sel, endo, ret (retratamento), raiz (só a raiz, quebrada) } }  (número do dente → o que ele tem)
//   SMOdonto3D.arcada(arc, est, dec) → boca alinhada, sem os dentes que faltam (mesmo formato de SMBoca.exemplo)
//   SMOdonto3D.camada(r, arc, est, op) → cores, o que é metal, coroas a mais, implantes, enxertos, raízes e canais daquela arcada
(function (root) {
  "use strict";
  const B = root.SMBoca || require("./boca3d.js"), RZ = root.SMRaiz || require("./raiz3d.js");
  const lim = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const COR = { au: [0.9, 0.69, 0.33], po: [0.985, 0.985, 0.975], mc: [0.965, 0.935, 0.87], ou: [0.94, 0.885, 0.78] }, TIT = [0.74, 0.76, 0.8], OSSO = [0.93, 0.87, 0.72];
  const RES = [0.56, 0.72, 0.9], ION = [0.6, 0.8, 0.68], FAC = [0.87, 0.94, 1], SEL = [0.52, 0.78, 0.72], ALVO = [0.36, 0.62, 0.93], CAN = [0.93, 0.73, 0.6], VERM = [0.93, 0.1, 0.14], LARA = [1, 0.5, 0.05]; // VERM = canal tratado; LARA = retratado
  const ordem = (arc, dec) => { const n = dec ? 5 : 8, a = (dec ? 40 : 0) + (arc === "sup" ? 10 : 40), b = (dec ? 40 : 0) + (arc === "sup" ? 20 : 30), l = []; for (let i = n; i > 0; i--) l.push(a + i); for (let i = 1; i <= n; i++) l.push(b + i); return l; };
  const faltam = (est, arc, dec) => ordem(arc, dec).filter((n) => est[n] && est[n].sem);
  const op = (arc, est, dec) => ({ reto: true, siso: !dec, dec: !!dec, sem: new Set(faltam(est, arc, dec)), alt: dec ? 8.5 : 12 }), arcada = (arc, est, dec) => B.exemplo(arc, op(arc, est, dec));

  /** Todos os lugares da arcada, também onde falta dente (no escaneamento, o espaço é dividido entre os dentes que faltam). */
  function lugares(r, arc, dec) {
    const ORD = ordem(arc, dec), L = ORD.map((n) => { const d = r.dentes.find((x) => x.n === n); return d ? { n, id: d.id, s: d.s, c: [d.c[0], d.c[2]], md: d.md, fo: d.fo, larg: d.larg, dentro: d.dentro, fora: d.fora, ponta: d.ponta, mg: d.mg, semMalha: !!d.sem } : null; });
    const lg = (n) => B.LARG[arc][n % 10] || 9, C = r.curva, cen = (a) => B.sRo(C, a.c[0], a.c[1])[1];
    for (let i = 0; i < L.length; i++) {
      if (L[i]) continue; let a = i - 1, b = i; while (a >= 0 && !L[a]) a--; while (b < L.length && !L[b]) b++; const A = L[a], Z = L[b], de = a + 1, ate = Math.min(b, L.length), fim = i; if (!A && !Z) break;
      const soma = ORD.slice(de, ate).reduce((t, n) => t + lg(n), 0), s0 = A ? A.s + A.larg / 2 : Z.s - Z.larg / 2 - soma, vao = A && Z ? Z.s - Z.larg / 2 - s0 : soma, k = vao / soma;
      if (k > 0.45) { let s = s0; for (let j = de; j < ate; j++) { const w = lg(ORD[j]) * Math.min(k, 1.15), ss = s + lg(ORD[j]) * k / 2; s += lg(ORD[j]) * k; if (ss < C[0][2] || ss > C[C.length - 1][2]) continue; const q = B.noS(C, ss), t = A && Z ? (ss - A.s) / (Z.s - A.s) : A ? 0 : 1, m = (f) => mix(A ? f(A) : f(Z), Z ? f(Z) : f(A), t), ro = m(cen); L[j] = { n: ORD[j], id: 0, s: ss, c: [q.p[0] + q.n[0] * ro, q.p[1] + q.n[1] * ro], md: q.t, fo: q.n, larg: w, dentro: -4, fora: 4, ponta: m((x) => x.ponta), mg: m((x) => x.mg), semMalha: true, vazio: true }; } }
      i = Math.max(fim, ate - 1);
    }
    return L.filter(Boolean);
  }

  const Malha = () => ({ p: [], n: [], c: [], m: [], i: [] });
  /** Corpo de revolução: linhas [altura, raio] ao longo do eixo; rosca = altura do dente da rosca em cada linha. Faces viradas para fora. */
  function torno(g, o, eixo, ex, ez, lin, cor, passo) {
    const T = 26, b = g.p.length / 3, P = [], I = []; for (const [h, r0, ro] of lin) for (let k = 0; k < T; k++) { const a = k / T * 2 * Math.PI, f = ro ? ((h / passo + k / T) % 1 + 1) % 1 : 0, r = r0 + (ro || 0) * (f < 0.55 ? sm(0, 0.55, f) : 1 - sm(0.55, 1, f)); for (let q = 0; q < 3; q++) P.push(o[q] + eixo[q] * h + (ex[q] * Math.cos(a) + ez[q] * Math.sin(a)) * r); }
    for (let j = 0; j + 1 < lin.length; j++) for (let k = 0; k < T; k++) { const l = (k + 1) % T, a = j * T + k, c = j * T + l; I.push(a, a + T, c, c, a + T, c + T); }
    poe(g, P, I, cor, o, b);
  }
  // junta uma peça fechada na malha, com as faces para fora (cor = lista ou função do vértice)
  function poe(g, P, I, cor, o, b) {
    let vol = 0; for (let j = 0; j < I.length; j += 3) { const [A, Q, D] = [0, 1, 2].map((w) => [0, 1, 2].map((q) => P[I[j + w] * 3 + q] - o[q])); vol += A[0] * (Q[1] * D[2] - Q[2] * D[1]) - A[1] * (Q[0] * D[2] - Q[2] * D[0]) + A[2] * (Q[0] * D[1] - Q[1] * D[0]); }
    if (vol < 0) for (let j = 0; j < I.length; j += 3) { const x = I[j + 1]; I[j + 1] = I[j + 2]; I[j + 2] = x; }
    const N = B.normais(P, I); for (let v = 0; v < P.length; v++) { g.p.push(P[v]); g.n.push(N[v]); } for (let v = 0; v < P.length / 3; v++) { const c = typeof cor === "function" ? cor(v) : cor; g.c.push(c[0], c[1], c[2]); g.m.push(0, 0, 0, 0); } for (const i of I) g.i.push(b + i);
  }
  const tilt = (L, arc) => (L.n > 50 ? 0 : B.INCL[arc][L.n % 10] || 0);
  // eixo do implante: segue a inclinação do dente, da coroa para dentro do osso
  function eixoDe(L, arc, sg) { const a = tilt(L, arc) * 0.8, s = Math.sin(a), c = Math.cos(a); return { e: [-L.fo[0] * s, sg * c, -L.fo[1] * s], x: [L.md[0], 0, L.md[1]], z: [L.fo[0] * c, sg * s, L.fo[1] * c], o: [L.c[0] - L.fo[0] * s * (L.mg - (L.ponta + L.mg) / 2), sg * L.mg, L.c[1] - L.fo[1] * s * (L.mg - (L.ponta + L.mg) / 2)] }; }
  function implante(g, L, arc, sg, topo) {
    const { e, x, z, o } = eixoDe(L, arc, sg), t = L.n % 10, r = lim((t < 3 ? 1.75 : t < 6 ? 2.05 : 2.4) * Math.min(1, L.larg / (B.LARG[arc][t] || L.larg)), 1.3, 2.4), H = lim(topo - L.mg - 0.9, 5.5, 11), lin = [[-1.7, 0], [-1.7, r * 0.62], [-0.2, r * 0.7], [0.45, r * 0.98], [0.9, r * 1.02], [1.5, r]];
    const n = Math.round((H - 2.4) / 0.17); for (let i = 0; i <= n; i++) { const k = i / n; lin.push([1.6 + (H - 2.4) * k, r * mix(0.93, 0.62, k ** 1.6), 0.36]); } lin.push([H - 0.45, r * 0.5], [H - 0.12, r * 0.3], [H, 0]);
    torno(g, o, e, x, z, lin, TIT, 1.05); return { fim: o.map((v, q) => v + e[q] * H), o, e };
  }
  function enxerto(g, L, arc, sg, topo) { // grânulos de osso em volta da ponta do implante (ou no rebordo)
    const { e, x, z, o } = eixoDe(L, arc, sg), h0 = lim(topo - L.mg - 2.6, 3, 8.5); for (let k = 0; k < 20; k++) { const a = k * 2.4, d = 1.1 + 2.2 * ((k * 0.37) % 1), h = h0 + 2.2 * Math.sin(k * 1.7), r = 0.55 + 0.35 * ((k * 0.61) % 1), c = [0, 1, 2].map((q) => o[q] + e[q] * h + x[q] * Math.cos(a) * d * 0.9 + z[q] * (1.4 + Math.sin(a) * d * 0.8)), lin = []; for (let i = 0; i <= 6; i++) { const f = i / 6 * Math.PI; lin.push([-Math.cos(f) * r, Math.sin(f) * r]); } torno(g, c, e, x, z, lin, OSSO, 1); }
  }
  /** Coroa nova onde não há dente (sobre implante ou elemento de ponte). */
  function coroaEm(g, L, arc, sg, cor) {
    const t = L.n > 50 ? (L.n % 10 > 3 ? 6 : L.n % 10) : L.n % 10, q = B.coroa(arc, t), k = L.larg / q.W * 0.98, lado = /^[1458]/.test(String(L.n)) ? -1 : 1, a = tilt(L, arc), ca = Math.cos(a), sa = Math.sin(a), hc = q.H * 0.62, fh = (L.mg - L.ponta + 0.6) / q.H, P = [];
    for (const [x, h, z] of q.P) { const X = x * lado * k, z1 = (z * ca - (h - hc) * sa) * Math.min(1, k * 1.05), u = L.ponta + ((h - hc) * ca + z * sa + hc) * fh; P.push(L.c[0] + L.md[0] * X + L.fo[0] * z1, sg * u, L.c[1] + L.md[1] * X + L.fo[1] * z1); }
    poe(g, P, q.I.slice(), cor, [L.c[0], sg * (L.ponta + hc * fh), L.c[1]], g.p.length / 3);
  }

  /** Quanto cada ponto da coroa está dentro das faces lançadas. m: mesial positivo (−0,5…0,5); h: 0 na ponta, 1 na gengiva; f: vestibular positivo (−1…1) */
  function face(faces, post, m, h, f) {
    let k = 0; const p = (v) => { if (v > k) k = v; };
    if (/[OI]/.test(faces)) p(post ? (1 - sm(0.3, 0.38, Math.abs(m))) * (1 - sm(0.42, 0.56, Math.abs(f))) * (1 - sm(0.36, 0.44, h)) : 1 - sm(0.16, 0.23, h));
    if (/M/.test(faces)) p(sm(0.24, 0.3, m) * (1 - sm(0.7, 0.78, h)) * (post ? 1 - sm(0.5, 0.62, Math.abs(f)) : 1));
    if (/D/.test(faces)) p(sm(0.24, 0.3, -m) * (1 - sm(0.7, 0.78, h)) * (post ? 1 - sm(0.5, 0.62, Math.abs(f)) : 1));
    const el = 1 - sm(0.8, 1.05, (m / 0.27) ** 2 + ((h - 0.55) / 0.25) ** 2); if (/V/.test(faces)) p(el * sm(0, 0.2, f)); if (/[LP]/.test(faces)) p(el * sm(0, 0.2, -f)); return k;
  }
  /** Medida do dente logo acima da gengiva: a raiz nasce no mesmo lugar, um pouco mais fina que a coroa. */
  function colo(r, L, sg) {
    let a0 = 9, a1 = -9, b0 = 9, b1 = -9, n = 0; if (L.id) for (let v = 0; v < r.nGeng; v++) if (Math.round(r.mov[v * 4]) === L.id) { const o = v * 3, u = sg * r.pos[o + 1] - L.mg; if (u < -1.5 || u > -0.3) continue; const x = r.pos[o] - L.c[0], z = r.pos[o + 2] - L.c[1], a = x * L.md[0] + z * L.md[1], b = x * L.fo[0] + z * L.fo[1]; n++; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; }
    const t = L.n % 10, arc = sg > 0 ? "sup" : "inf"; if (n > 30) return { wa: (a1 - a0) / 2 * 0.86, wb: (b1 - b0) / 2 * 0.92, ca: (a0 + a1) / 2, cb: (b0 + b1) / 2 };
    return { wa: L.larg * (t < 6 ? 0.36 : 0.41), wb: B.ESP[arc][t] * 0.4 * Math.min(1.1, L.larg / B.LARG[arc][t]), ca: 0, cb: (L.fora + L.dentro) / 2 };
  }
  /** R9.55: a raiz do dente (SMRaiz) no lugar dela, com os canais por dentro. op: { quebrada, canal: cor } */
  function raizes(gR, gC, r, L, arc, sg, topo, op) {
    const { e, x: x0, z } = eixoDe(L, arc, sg), lado = /^[1458]/.test(String(L.n)) ? 1 : -1, x = x0.map((v) => v * lado), k = colo(r, L, sg), dec = L.n > 50, H = lim(topo - L.mg - 0.7, 5.5, dec ? 8.5 : 12.5);
    const o = [L.c[0] + L.md[0] * k.ca + L.fo[0] * k.cb, sg * (L.mg - 0.8), L.c[1] + L.md[1] * k.ca + L.fo[1] * k.cb].map((v, q) => v + e[q] * 0.8), pt = ([a, h, b]) => [0, 1, 2].map((q) => o[q] + x[q] * a + e[q] * h + z[q] * b);
    const M = RZ.modelo({ arc, t: L.n % 10, dec, wa: k.wa, wb: k.wb, H, quebrada: !!op.quebrada }), vira = x[0] * (e[1] * z[2] - e[2] * z[1]) - x[1] * (e[0] * z[2] - e[2] * z[0]) + x[2] * (e[0] * z[1] - e[1] * z[0]) < 0;
    const solta = (g, m, cor) => { const b0 = g.p.length / 3; // no 3º número de m vai a altura (0 = margem, 1 = ponta), para a raiz sumir macia perto da gengiva
      for (let i = 0; i < m.P.length; i += 3) { g.p.push(...pt([m.P[i], m.P[i + 1], m.P[i + 2]])); for (let q = 0; q < 3; q++) { g.n.push(x[q] * m.N[i] + e[q] * m.N[i + 1] + z[q] * m.N[i + 2]); g.c.push(cor ? cor[q] : m.cor[i + q]); } g.m.push(0, 0, op.quebrada ? 1 : lim(m.P[i + 1] / H, 0, 1), 0); }
      for (let i = 0; i < m.I.length; i += 3) g.i.push(b0 + m.I[i], b0 + m.I[i + (vira ? 2 : 1)], b0 + m.I[i + (vira ? 1 : 2)]); };
    solta(gR, M.raiz); if (op.canal) solta(gC, M.canal, op.canal);
  }
  function camada(r, arc, est, op) {
    op = op || {}; const sg = arc === "sup" ? 1 : -1, dec = !!op.dec, L = lugares(r, arc, dec), porId = [], col = new Float32Array(r.col), idx = [], idG = [], idxM = [], topo = r.topo || Math.max(...L.map((l) => l.mg)) + 6.8;
    for (const l of L) { l.e = est[l.n] || null; if (l.id) porId[l.id] = l; }
    const some = (l) => l.e && l.e.sem && !l.e.impl, corDe = (l) => (l.e.cor ? l.e.cor : l.e.impl ? "po" : ""), P = r.pos;
    for (let v = 0; v < r.nGeng; v++) {
      const l = porId[Math.round(r.mov[v * 4])]; if (!l || !l.e || some(l)) continue; const e = l.e, o = v * 3, x = P[o] - l.c[0], z = P[o + 2] - l.c[1], c = corDe(l), ao = Math.min(1, col[o] / 0.965), h = (sg * P[o + 1] - l.ponta) / (l.mg - l.ponta);
      const pinta = (q, k) => { if (k > 0) for (let i = 0; i < 3; i++) col[o + i] = mix(col[o + i], q[i] * ao, k); };
      if (c) { pinta(COR[c], 1); if (c === "mc") pinta([0.66, 0.66, 0.69], sm(0.9, 0.95, h) * 0.8); if (e.alvo) pinta(ALVO, 0.62); continue; }
      const lado = /^[1458]/.test(String(l.n)) ? 1 : -1, m = (x * l.md[0] + z * l.md[1]) / l.larg * lado, f = (x * l.fo[0] + z * l.fo[1] - (l.fora + l.dentro) / 2) / Math.max(1, (l.fora - l.dentro) / 2), post = l.n % 10 > 3;
      if (e.fac) pinta(FAC, sm(-0.05, 0.25, f) * (1 - sm(0.88, 0.96, h)));
      if (e.sel) pinta(SEL, (1 - sm(0.26, 0.34, Math.abs(m))) * (1 - sm(0.1, 0.2, Math.abs(f + 0.12 * Math.cos(m * 22)))) * (1 - sm(0.34, 0.42, h)));
      if (e.rest) pinta(e.rest.kind === "GI" ? ION : RES, face(e.rest.faces, post, m, h, f));
      if (e.endo) pinta(CAN, post ? (1 - sm(0.7, 1, (m / 0.17) ** 2 + (f / 0.3) ** 2)) * (1 - sm(0.36, 0.44, h)) : (1 - sm(0.7, 1, (m / 0.16) ** 2 + ((h - 0.5) / 0.15) ** 2)) * sm(0, 0.2, -f));
      if (e.alvo) pinta(ALVO, 0.62);
    }
    for (const l of L) if (l.e && l.e.alvo && some(l)) for (let v = r.nGeng; v < P.length / 3; v++) { // espaço sem dente: a gengiva dali fica marcada
      const o = v * 3, x = P[o] - l.c[0], z = P[o + 2] - l.c[1], h = Math.abs(sg * P[o + 1] - l.mg), k = (1 - sm(0.18, 0.56, Math.abs(x * l.md[0] + z * l.md[1]) / l.larg)) * (1 - sm(1.2, 5, h)) * 0.62; if (k > 0) for (let i = 0; i < 3; i++) col[o + i] = mix(col[o + i], ALVO[i], k); }
    const daFrente = (v) => { const x = P[v * 3], z = P[v * 3 + 2]; let l = L[0], d = Infinity; for (const q of L) { const e = (x - q.c[0]) ** 2 + (z - q.c[1]) ** 2; if (e < d) { d = e; l = q; } } return !l || (x - l.c[0]) * l.fo[0] + (z - l.c[1]) * l.fo[1] > (l.fora + l.dentro) / 2; }; // só a gengiva de fora deixa ver a raiz
    for (let i = 0; i < r.idx.length; i += 3) { const a = r.idx[i]; let alvo = a < r.nGeng || !daFrente(a) ? idx : idG; if (a < r.nGeng) { const l = porId[Math.round(r.mov[a * 4])]; if (l && l.e) { if (some(l)) continue; if (corDe(l) === "au" && !l.e.alvo) alvo = idxM; } } alvo.push(a, r.idx[i + 1], r.idx[i + 2]); }
    const porc = Malha(), metal = Malha(), imp = Malha(), osso = Malha(), raiz = Malha(), canal = Malha(), pinos = [], graos = [], raizs = [], canais = [], nums = [];
    for (const l of L) {
      const e = l.e; if (!e) continue; const c = corDe(l), i0 = imp.i.length, g0 = osso.i.length, r0 = raiz.i.length, c0 = canal.i.length;
      if (l.semMalha && c) coroaEm(c === "au" && !e.alvo ? metal : porc, l, arc, sg, e.alvo ? COR[c].map((q, i) => mix(q, ALVO[i], 0.62)) : COR[c]);
      if (e.impl) { implante(imp, l, arc, sg, topo); pinos.push({ de: i0, n: imp.i.length - i0, l }); } if (e.enx) { enxerto(osso, l, arc, sg, topo); graos.push({ de: g0, n: osso.i.length - g0, l }); }
      if (!e.impl && (e.raiz || (e.endo && !some(l)))) { raizes(raiz, canal, r, l, arc, sg, topo, { quebrada: !!e.raiz, canal: e.raiz ? null : e.ret ? LARA : VERM }); raizs.push({ de: r0, n: raiz.i.length - r0, l, quebrada: !!e.raiz }); if (canal.i.length > c0) canais.push({ de: c0, n: canal.i.length - c0, l }); }
      if (e.alvo || e.raiz || (!some(l) && !(e.mudo && !e.impl) && (c || e.rest || e.fac || e.sel || e.endo || e.impl || e.enx))) nums.push({ n: l.n, alvo: !!e.alvo, p: [l.c[0] + l.fo[0] * (Math.max(l.fora, 3) + 2), sg * (topo - 0.6), l.c[1] + l.fo[1] * (Math.max(l.fora, 3) + 2)], v: [l.fo[0], 0, l.fo[1]] });
    }
    const nDente = idx.length; for (const i of idG) idx.push(i); // por último a gengiva de fora: a raiz só aparece por dentro dela
    return { col, nDente, idx: new Uint32Array(idx), idxM: new Uint32Array(idxM), porc, metal, imp, osso, raiz, canal, pinos, graos, raizes: raizs, canais, nums, lugares: L };
  }
  /** Dente (com ou sem coroa) mais perto do ponto tocado. */
  const maisPerto = (L, p) => { let n = 0, d = 9; for (const l of L) { const e = Math.hypot(l.c[0] - p[0], l.c[1] - p[2]); if (e < d) { d = e; n = l.n; } } return n; };
  root.SMOdonto3D = { arcada, op, camada, lugares, faltam, maisPerto, face, ordem };
  if (typeof module !== "undefined") module.exports = root.SMOdonto3D;
})(typeof window !== "undefined" ? window : globalThis);

// Prontudoc R8.85 · desenhos clínicos interativos (SVG próprio, sem cor de pele). Usado por pacientes.js nas abas Ortodontia e HOF.
//   bocaOrto: arcadas em vista oclusal; toque no dente para pôr bráquete/banda, ligar dois dentes com elástico, mola (empurrar) ou corrente (puxar), seta de movimento.
//   rostoHof: rosto em traço fino (R8.89); toque numa região para registrar a aplicação ali; o desenho muda com o que foi aplicado (efeitosHof).
// Estado salvo: orto.boca = { ap: { "16": "banda" | "braq" }, lig: [{ t: "elast"|"mola"|"corr", de, para, tam }], seta: { "13": "mes"|"dist"|"vest"|"ling" } }
//               hof.aplicacoes = [{ data, regiao, produto, fabr, usado, un, x, y }]: cada toque no rosto é uma aplicação (R9.26)
(function (root) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const S = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at || {}) e.setAttribute(k, at[k]); return e; };
  const SUP = ["18", "17", "16", "15", "14", "13", "12", "11", "21", "22", "23", "24", "25", "26", "27", "28"];
  const INF = ["48", "47", "46", "45", "44", "43", "42", "41", "31", "32", "33", "34", "35", "36", "37", "38"];
  const ROT = { braq: "Bráquete", banda: "Banda + tubo", elast: "Elástico", corr: "Corrente (puxar)", mola: "Mola aberta (empurrar)", seta: "Seta de movimento", ext: "Extração", prov: "Dente provisório", fut: "Ver o futuro", placa: "Placa (acrílico)", arco: "Arco de Hawley", adams: "Grampo", molad: "Mola digital", exp: "Parafuso expansor", apagar: "Apagar" };
  const DICA = { braq: "Toque no dente: cola, troca a cor ou tira.", banda: "Toque no molar: põe ou tira.", elast: "Toque em dois dentes, ou use um pronto.", mola: "Toque em dois dentes (abre espaço).", corr: "Toque em dois dentes (fecha espaço).", seta: "Toque para girar a direção.", apagar: "Toque no dente para limpar.", ext: "Toque no dente extraído.", prov: "Toque no espaço do dente.", ligd: "Toque no dente com bráquete.", placa: "Toque no dente: põe ou tira a placa ali.", arco: "Toque no primeiro e no último dente do arco.", adams: "Toque no dente que recebe o grampo.", molad: "Toque no dente que a mola vai empurrar.", exp: "Escolha a arcada do parafuso.", fut: "Toque no dente e depois no lugar para onde ele vai." };
  const SETAS = ["mes", "dist", "vest", "ling"], NSETA = { mes: "para mesial", dist: "para distal", vest: "para vestibular", ling: "para lingual" };
  const TAM = ["1/8\" leve", "3/16\" médio", "1/4\" médio", "5/16\" pesado"];

  // R9.53: as duas vistas usam fotos da boca 3D do próprio Prontudoc, dente por dente (tools/orto-arte): assets/orto/*.webp.
  // a = lugar na folha de dentes, r = lugar no desenho, o = contorno; de frente: p = onde cola o bráquete, kx = quanto o dente está de lado; de cima: c = centro, f = [mésio-distal, vestíbulo-lingual], t = direção da arcada
  const ARTE = {"frente":{"w":640.1,"h":190.2,"W":1400,"H":522,"d":{"11":{"a":[0,0,136,156],"r":[270.3,43.8,52.2,59.9],"o":"M321.4 73.2Q321.6 75.8 321.4 78.5Q321.3 81.2 321.1 84.1Q321.0 86.9 320.4 90.0Q319.7 93.0 318.7 96.4Q317.7 99.8 314.5 101.0Q311.3 102.1 308.0 102.3Q304.8 102.5 301.8 102.6Q298.9 102.8 296.1 102.8Q293.3 102.8 290.4 102.6Q287.4 102.5 284.3 102.1Q281.1 101.8 278.0 100.6Q274.9 99.4 273.8 96.1Q272.6 92.9 272.1 89.8Q271.5 86.8 271.5 83.9Q271.5 81.1 271.5 78.5Q271.5 75.8 271.9 73.3Q272.2 70.8 272.9 68.3Q273.5 65.8 274.5 63.3Q275.4 60.8 276.8 58.4Q278.1 55.9 279.8 53.1Q281.4 50.4 284.0 48.3Q286.5 46.3 289.7 45.5Q292.8 44.7 296.1 44.9Q299.3 45.1 302.3 46.2Q305.4 47.4 307.7 49.5Q310.1 51.6 311.9 53.9Q313.7 56.3 315.1 58.7Q316.4 61.1 317.9 63.3Q319.4 65.5 320.3 68.0Q321.3 70.5 321.4 73.2Z","p":[294.8,77.7],"kx":0.99},"21":{"a":[138,0,136,156],"r":[317.6,43.8,52.2,59.9],"o":"M368.2 73.2Q368.6 75.8 368.6 78.5Q368.6 81.1 368.6 84.0Q368.5 86.9 368.2 90.2Q367.8 93.4 366.5 96.5Q365.1 99.6 361.9 100.9Q358.8 102.1 355.5 102.3Q352.3 102.5 349.4 102.6Q346.4 102.7 343.6 102.7Q340.8 102.7 337.8 102.7Q334.9 102.7 331.7 102.4Q328.4 102.1 325.4 100.8Q322.3 99.5 321.2 96.2Q320.2 92.9 319.7 89.8Q319.2 86.7 319.0 83.9Q318.8 81.1 318.6 78.5Q318.5 75.8 318.6 73.2Q318.8 70.6 319.7 68.1Q320.6 65.6 322.0 63.4Q323.4 61.1 324.8 58.9Q326.3 56.6 328.0 54.2Q329.8 51.9 332.1 49.8Q334.5 47.7 337.4 46.4Q340.4 45.1 343.6 44.9Q346.9 44.7 350.1 45.5Q353.2 46.2 355.9 48.1Q358.5 50.0 360.2 52.7Q362.0 55.4 363.2 58.1Q364.4 60.7 365.5 63.1Q366.6 65.6 367.2 68.1Q367.8 70.7 368.2 73.2Z","p":[345.3,77.7],"kx":0.99},"33":{"a":[276,0,110,153],"r":[374.4,87.9,42.2,58.7],"o":"M415.8 114.2Q415.8 116.2 415.6 118.1Q415.4 120.0 415.2 122.0Q414.9 124.0 414.6 126.3Q414.3 128.6 413.9 131.4Q413.5 134.3 412.8 138.0Q412.0 141.8 409.4 143.6Q406.7 145.4 403.5 145.0Q400.2 144.6 397.5 142.3Q394.7 140.0 392.8 137.8Q390.9 135.5 389.8 133.2Q388.7 131.0 387.9 129.2Q387.1 127.4 383.6 128.0Q380.1 128.6 377.7 127.2Q375.3 125.9 375.3 123.4Q375.2 120.8 375.7 118.5Q376.1 116.2 376.4 114.0Q376.7 111.8 377.5 109.8Q378.3 107.7 379.0 105.6Q379.8 103.5 380.8 101.3Q381.8 99.0 383.4 97.0Q384.9 94.9 387.1 93.4Q389.3 91.9 391.9 90.6Q394.4 89.2 397.2 89.6Q400.0 90.0 402.4 91.5Q404.8 93.0 406.8 94.4Q408.9 95.9 410.4 97.9Q411.9 99.9 412.7 102.1Q413.5 104.3 414.1 106.4Q414.6 108.4 415.2 110.3Q415.8 112.2 415.8 114.2Z","p":[403.7,114.2],"kx":0.887},"43":{"a":[388,0,110,153],"r":[223.5,87.9,42.2,58.7],"o":"M263.7 114.0Q264.1 116.2 264.5 118.6Q264.8 121.0 264.9 123.6Q264.9 126.2 260.0 125.8Q255.2 125.5 254.1 126.7Q253.0 127.9 252.0 129.5Q251.1 131.2 249.9 133.5Q248.8 135.7 246.9 138.1Q245.0 140.5 242.2 142.6Q239.5 144.7 236.2 145.0Q233.0 145.4 230.4 143.5Q227.8 141.6 227.2 137.7Q226.7 133.8 226.2 131.0Q225.8 128.3 225.5 126.1Q225.1 123.9 224.9 122.0Q224.8 120.0 224.6 118.1Q224.4 116.2 224.4 114.3Q224.4 112.4 224.9 110.5Q225.4 108.6 226.0 106.7Q226.6 104.7 227.4 102.5Q228.2 100.4 229.5 98.2Q230.8 96.1 232.9 94.6Q234.9 93.0 237.3 91.4Q239.7 89.9 242.5 89.5Q245.3 89.1 247.9 90.3Q250.5 91.6 252.7 93.1Q254.9 94.6 256.7 96.6Q258.4 98.5 259.3 100.9Q260.2 103.3 261.0 105.5Q261.7 107.6 262.5 109.7Q263.3 111.8 263.7 114.0Z","p":[236.4,114.2],"kx":0.887},"13":{"a":[500,0,122,149],"r":[199.7,45.7,46.8,57.2],"o":"M244.4 72.1Q243.8 74.7 243.1 77.1Q242.5 79.4 241.4 81.6Q240.3 83.7 239.3 85.8Q238.3 87.9 237.3 90.2Q236.2 92.5 234.4 94.4Q232.6 96.3 230.4 97.8Q228.2 99.3 225.6 100.5Q223.0 101.6 220.2 101.2Q217.4 100.8 215.0 99.5Q212.5 98.2 210.4 96.7Q208.4 95.1 206.6 93.4Q204.9 91.7 204.1 89.3Q203.2 87.0 202.5 84.9Q201.7 82.9 201.4 80.8Q201.0 78.8 200.8 76.7Q200.6 74.7 200.8 72.7Q201.0 70.6 201.4 68.6Q201.7 66.5 202.1 64.2Q202.5 61.8 203.0 59.1Q203.6 56.3 204.5 52.8Q205.5 49.3 208.3 47.9Q211.0 46.6 214.2 47.0Q217.3 47.4 220.0 49.1Q222.7 50.8 224.6 53.0Q226.5 55.2 227.9 57.1Q229.2 59.1 230.1 60.8Q231.1 62.6 231.8 64.1Q232.6 65.7 238.9 64.6Q245.2 63.5 245.1 66.5Q245.0 69.4 244.4 72.1Z","p":[213.2,76.8],"kx":0.85},"23":{"a":[624,0,122,149],"r":[393.6,45.7,46.8,57.2],"o":"M439.3 72.6Q439.6 74.7 439.3 76.8Q439.1 78.9 438.7 81.0Q438.4 83.1 437.6 85.2Q436.8 87.3 435.9 89.5Q435.0 91.8 433.3 93.7Q431.6 95.5 429.5 97.1Q427.4 98.6 424.9 100.0Q422.4 101.3 419.6 101.5Q416.8 101.6 414.2 100.4Q411.6 99.2 409.4 97.8Q407.1 96.3 405.4 94.4Q403.7 92.4 402.5 90.2Q401.4 87.9 400.4 85.8Q399.4 83.7 398.4 81.6Q397.4 79.4 396.9 77.1Q396.4 74.7 396.0 72.2Q395.6 69.6 395.2 66.7Q394.9 63.7 401.0 64.7Q407.2 65.7 408.1 64.4Q409.1 63.0 410.0 61.3Q410.9 59.6 412.1 57.5Q413.3 55.4 415.2 53.3Q417.1 51.2 419.8 49.2Q422.5 47.2 425.6 46.9Q428.7 46.6 431.6 47.7Q434.6 48.8 435.6 52.3Q436.5 55.9 437.1 58.8Q437.6 61.6 438.0 64.0Q438.4 66.4 438.7 68.5Q439.1 70.6 439.3 72.6Z","p":[427,76.8],"kx":0.85},"34":{"a":[748,0,123,137],"r":[412.0,84.9,47.2,52.6],"o":"M457.2 109.9Q457.6 112.0 457.8 114.2Q457.9 116.4 458.1 118.8Q458.3 121.3 458.0 124.0Q457.6 126.8 456.5 129.4Q455.4 132.1 453.0 133.6Q450.6 135.1 447.9 135.7Q445.2 136.3 442.4 135.3Q439.6 134.3 437.5 132.4Q435.3 130.5 433.9 128.7Q432.4 126.9 431.1 126.0Q429.7 125.1 427.3 125.5Q424.8 125.8 420.2 126.8Q415.5 127.8 414.2 125.3Q412.9 122.8 413.1 119.9Q413.3 117.1 413.5 114.5Q413.7 112.0 414.1 109.6Q414.6 107.1 415.2 104.8Q415.9 102.4 418.0 101.0Q420.2 99.6 422.1 98.4Q424.1 97.3 425.9 96.3Q427.7 95.3 429.7 95.2Q431.8 95.0 433.4 92.7Q435.0 90.4 437.5 88.3Q440.0 86.2 442.7 86.6Q445.4 87.0 447.6 88.7Q449.8 90.4 451.4 92.5Q453.0 94.6 453.7 97.0Q454.5 99.4 455.2 101.6Q455.9 103.7 456.4 105.8Q456.8 107.8 457.2 109.9Z","p":[447.7,113.2],"kx":0.805},"44":{"a":[873,0,123,137],"r":[180.9,84.9,47.2,52.6],"o":"M225.9 109.6Q226.4 112.0 226.6 114.6Q226.8 117.2 227.0 120.1Q227.2 123.0 225.8 125.5Q224.5 128.0 219.4 126.6Q214.3 125.1 212.1 125.1Q210.0 125.1 208.7 126.2Q207.4 127.3 205.9 129.1Q204.4 130.9 202.2 132.8Q200.0 134.7 197.3 135.5Q194.5 136.3 191.8 135.7Q189.1 135.1 186.9 133.4Q184.7 131.7 183.5 129.1Q182.4 126.6 182.1 123.9Q181.7 121.2 181.9 118.8Q182.1 116.3 182.3 114.2Q182.5 112.0 182.9 110.0Q183.3 107.9 183.6 105.9Q184.0 103.8 184.8 101.7Q185.5 99.7 186.3 97.3Q187.0 94.9 188.5 92.6Q190.0 90.4 192.1 88.7Q194.3 87.0 197.0 86.3Q199.7 85.6 202.2 87.8Q204.7 90.0 206.4 92.3Q208.1 94.6 210.0 95.0Q212.0 95.4 213.9 96.3Q215.8 97.2 217.7 98.3Q219.7 99.5 221.9 100.9Q224.2 102.3 224.8 104.7Q225.3 107.1 225.9 109.6Z","p":[192.2,113.2],"kx":0.805},"12":{"a":[998,0,107,135],"r":[235.4,49.5,41.1,51.8],"o":"M275.4 74.9Q275.2 77.0 274.8 79.1Q274.4 81.1 274.1 83.2Q273.7 85.3 273.3 87.7Q272.9 90.0 272.6 93.0Q272.2 96.0 270.1 97.7Q267.9 99.3 265.3 99.8Q262.6 100.2 260.1 100.4Q257.6 100.5 255.1 100.3Q252.7 100.1 250.2 99.9Q247.7 99.7 245.2 99.1Q242.7 98.5 240.8 96.7Q238.9 95.0 238.1 92.4Q237.4 89.9 236.8 87.6Q236.3 85.4 236.3 83.2Q236.3 81.0 236.5 79.0Q236.7 77.0 236.9 75.1Q237.1 73.2 237.6 71.3Q238.1 69.5 238.5 67.4Q238.9 65.3 239.7 63.0Q240.4 60.8 241.4 57.8Q242.3 54.9 244.5 53.0Q246.7 51.1 249.5 50.8Q252.3 50.5 255.0 51.2Q257.7 52.0 260.0 53.6Q262.2 55.1 263.7 57.3Q265.3 59.4 266.5 61.2Q267.7 63.0 268.9 64.6Q270.2 66.1 272.9 67.0Q275.6 67.9 275.6 70.3Q275.6 72.7 275.4 74.9Z","p":[251.2,75.1],"kx":0.93},"22":{"a":[1107,0,107,135],"r":[363.6,49.5,41.1,51.8],"o":"M403.2 75.1Q403.4 77.0 403.6 79.1Q403.8 81.1 403.9 83.4Q403.9 85.6 403.3 87.9Q402.6 90.1 401.8 92.6Q400.9 95.1 399.0 96.9Q397.1 98.6 394.5 99.2Q392.0 99.7 389.5 99.9Q387.1 100.1 384.6 100.3Q382.2 100.5 379.6 100.4Q377.1 100.2 374.4 99.8Q371.8 99.3 369.7 97.6Q367.7 95.9 367.4 92.8Q367.1 89.8 366.7 87.5Q366.4 85.1 366.0 83.1Q365.7 81.1 365.3 79.0Q364.9 77.0 364.7 74.9Q364.5 72.8 364.5 70.4Q364.5 68.0 367.2 67.2Q369.9 66.3 371.0 64.7Q372.2 63.2 373.4 61.4Q374.6 59.6 376.2 57.7Q377.7 55.8 379.9 53.9Q382.0 52.0 384.7 51.2Q387.4 50.5 390.3 50.6Q393.2 50.7 395.3 52.8Q397.4 54.9 398.5 57.6Q399.7 60.3 400.5 62.6Q401.3 65.0 401.6 67.1Q402.0 69.3 402.5 71.2Q403.0 73.1 403.2 75.1Z","p":[388.9,75.1],"kx":0.93},"32":{"a":[1216,0,95,135],"r":[346.7,89.9,36.5,51.8],"o":"M382.4 111.6Q382.4 113.4 382.2 115.2Q382.0 117.0 381.6 118.8Q381.2 120.5 380.9 122.5Q380.5 124.5 379.9 126.7Q379.3 129.0 378.5 132.0Q377.7 135.0 375.8 137.6Q373.9 140.1 371.0 140.4Q368.1 140.7 365.4 139.8Q362.6 138.8 360.5 136.7Q358.4 134.6 357.0 132.4Q355.6 130.2 354.6 128.2Q353.7 126.3 350.6 126.3Q347.6 126.3 347.6 123.8Q347.6 121.3 347.6 119.3Q347.6 117.2 347.6 115.3Q347.6 113.4 347.8 111.6Q348.0 109.8 348.2 107.8Q348.4 105.9 348.6 103.7Q348.8 101.5 348.9 98.5Q349.1 95.5 350.9 93.6Q352.8 91.8 355.4 91.5Q358.0 91.2 360.5 90.9Q362.9 90.7 365.3 90.7Q367.7 90.7 370.0 91.0Q372.4 91.3 375.0 91.8Q377.5 92.3 379.1 94.2Q380.8 96.2 381.4 98.7Q382.0 101.2 382.2 103.5Q382.3 105.9 382.3 107.8Q382.4 109.8 382.4 111.6Z","p":[368.7,116.3],"kx":0.957},"42":{"a":[0,158,95,135],"r":[256.9,89.9,36.5,51.8],"o":"M292.3 111.6Q292.5 113.4 292.5 115.4Q292.5 117.3 292.5 119.4Q292.5 121.5 292.5 124.0Q292.5 126.5 289.4 126.6Q286.4 126.7 285.3 128.6Q284.3 130.4 282.8 132.6Q281.4 134.8 279.3 137.0Q277.2 139.2 274.4 140.0Q271.6 140.8 268.8 140.2Q265.9 139.7 264.0 137.2Q262.2 134.7 261.3 131.9Q260.5 129.0 260.1 126.6Q259.7 124.2 259.3 122.3Q258.9 120.4 258.5 118.7Q258.1 116.9 257.9 115.2Q257.8 113.4 257.8 111.7Q257.7 109.9 257.8 108.0Q257.8 106.0 258.0 103.8Q258.2 101.6 258.7 99.1Q259.3 96.6 260.8 94.5Q262.3 92.3 264.7 91.8Q267.2 91.2 269.6 90.9Q272.1 90.7 274.5 90.7Q276.9 90.7 279.3 90.9Q281.7 91.2 284.3 91.5Q286.9 91.8 289.0 93.4Q291.0 95.0 291.2 98.1Q291.4 101.1 291.6 103.4Q291.8 105.7 292.0 107.7Q292.1 109.7 292.3 111.6Z","p":[271.4,116.3],"kx":0.957},"31":{"a":[97,158,87,132],"r":[317.9,89.9,33.4,50.7],"o":"M350.5 111.4Q350.5 113.1 350.3 114.8Q350.1 116.4 350.0 118.1Q349.8 119.8 349.4 121.7Q349.0 123.5 348.5 125.7Q347.9 127.8 346.9 130.2Q345.9 132.6 344.3 135.0Q342.6 137.4 340.1 138.5Q337.5 139.7 334.8 139.3Q332.0 138.9 329.8 137.0Q327.6 135.0 326.1 132.9Q324.5 130.7 323.6 128.6Q322.6 126.5 321.3 125.2Q320.0 123.8 319.8 121.8Q319.6 119.8 319.4 118.1Q319.1 116.4 319.0 114.8Q318.8 113.1 318.8 111.4Q318.7 109.7 318.9 107.9Q319.1 106.2 319.1 104.0Q319.2 101.8 319.6 99.3Q319.9 96.7 321.3 94.4Q322.6 92.2 325.1 91.6Q327.5 91.0 329.9 90.9Q332.4 90.8 334.7 90.8Q337.1 90.8 339.5 90.9Q341.9 91.0 344.3 91.7Q346.7 92.3 348.0 94.6Q349.4 96.9 349.7 99.4Q350.1 101.9 350.3 104.0Q350.5 106.1 350.5 107.9Q350.5 109.8 350.5 111.4Z","p":[335.9,116.3],"kx":0.996},"41":{"a":[186,158,87,132],"r":[288.8,89.9,33.4,50.7],"o":"M321.3 111.4Q321.3 113.1 321.2 114.8Q321.0 116.5 320.8 118.3Q320.6 120.1 320.3 122.0Q319.9 123.9 318.7 125.4Q317.5 126.9 316.4 128.9Q315.3 130.9 313.8 133.3Q312.4 135.8 310.1 137.5Q307.8 139.3 305.0 139.5Q302.2 139.6 299.7 138.3Q297.2 137.0 295.6 134.7Q293.9 132.4 292.9 130.0Q291.9 127.7 291.5 125.4Q291.2 123.2 291.0 121.3Q290.8 119.4 290.4 117.9Q290.0 116.3 289.8 114.7Q289.7 113.1 289.6 111.5Q289.6 109.8 289.6 108.0Q289.6 106.2 289.8 104.2Q289.9 102.2 290.3 99.7Q290.8 97.3 292.0 95.0Q293.2 92.7 295.5 91.8Q297.8 91.0 300.3 91.1Q302.7 91.2 305.0 91.0Q307.4 90.8 309.8 90.9Q312.2 91.0 314.6 91.6Q317.1 92.2 318.6 94.2Q320.2 96.3 320.4 99.0Q320.5 101.8 320.8 103.9Q321.0 106.0 321.2 107.8Q321.3 109.6 321.3 111.4Z","p":[304.2,116.3],"kx":0.996},"14":{"a":[275,158,133,130],"r":[155.9,46.5,51.1,49.9],"o":"M205.5 69.4Q204.9 72.3 204.2 75.0Q203.4 77.6 202.7 80.2Q201.9 82.7 200.4 84.9Q198.8 87.0 196.7 88.6Q194.7 90.2 192.2 90.9Q189.8 91.6 186.9 90.3Q184.0 88.9 182.3 89.9Q180.6 90.9 178.4 92.8Q176.3 94.7 173.8 94.8Q171.3 95.0 169.4 93.3Q167.5 91.6 165.9 89.9Q164.4 88.2 163.6 86.0Q162.9 83.7 162.2 81.9Q161.4 80.0 160.8 78.1Q160.2 76.2 159.6 74.3Q159.0 72.3 158.5 70.1Q158.0 67.9 157.6 65.4Q157.2 62.8 157.0 59.6Q156.7 56.4 157.6 53.2Q158.5 49.9 161.3 48.7Q164.2 47.4 167.7 48.4Q171.1 49.3 173.9 52.0Q176.8 54.6 178.4 56.7Q180.0 58.8 181.0 60.4Q182.0 61.9 182.9 62.7Q183.7 63.5 184.6 64.1Q185.6 64.6 187.7 64.4Q189.8 64.2 195.5 63.2Q201.2 62.3 203.6 64.4Q206.0 66.5 205.5 69.4Z","p":[166.1,68.7],"kx":0.78},"24":{"a":[410,158,133,130],"r":[433.1,46.5,51.1,49.9],"o":"M481.6 70.1Q481.1 72.3 480.5 74.3Q479.9 76.3 479.4 78.2Q478.8 80.2 478.0 82.1Q477.3 84.0 476.5 86.3Q475.8 88.6 474.1 90.3Q472.5 92.1 470.5 93.6Q468.5 95.1 466.0 95.0Q463.5 94.8 461.3 92.6Q459.2 90.4 457.4 89.9Q455.6 89.3 452.7 90.5Q449.9 91.8 447.5 91.0Q445.1 90.1 443.1 88.4Q441.2 86.8 439.7 84.6Q438.1 82.5 437.4 80.0Q436.7 77.5 435.9 74.9Q435.2 72.3 434.6 69.4Q434.1 66.6 436.3 64.4Q438.5 62.2 444.0 63.0Q449.5 63.8 451.9 64.3Q454.3 64.7 455.3 64.3Q456.2 63.8 457.0 62.9Q457.7 61.9 458.7 60.6Q459.7 59.3 461.3 57.3Q462.9 55.3 465.7 52.3Q468.6 49.3 472.0 48.3Q475.5 47.4 478.5 48.6Q481.4 49.8 482.4 53.0Q483.3 56.2 483.2 59.4Q483.0 62.5 482.6 65.2Q482.1 67.8 481.6 70.1Z","p":[474,68.7],"kx":0.78},"35":{"a":[545,158,130,127],"r":[442.3,78.7,49.9,48.8],"o":"M487.8 101.4Q488.7 103.3 489.3 105.6Q489.9 107.8 490.5 110.5Q491.0 113.2 491.0 116.4Q491.1 119.6 489.9 122.5Q488.6 125.4 485.3 125.9Q482.0 126.3 478.5 124.6Q475.1 122.9 472.6 120.2Q470.2 117.5 468.9 115.7Q467.6 114.0 466.7 113.2Q465.8 112.5 464.4 112.8Q463.1 113.1 460.6 114.2Q458.1 115.2 455.0 115.3Q451.9 115.5 447.8 115.0Q443.6 114.5 443.4 111.6Q443.2 108.8 443.6 106.0Q444.0 103.3 444.5 100.8Q445.1 98.3 445.7 95.8Q446.3 93.3 448.5 91.8Q450.7 90.2 453.4 89.7Q456.0 89.2 458.4 89.5Q460.9 89.7 462.1 88.3Q463.4 86.9 465.0 84.8Q466.6 82.7 468.9 81.2Q471.2 79.7 473.6 80.4Q476.0 81.1 477.8 82.8Q479.6 84.5 480.9 86.4Q482.2 88.4 483.0 90.4Q483.8 92.4 484.5 94.2Q485.2 96.0 486.1 97.7Q486.9 99.5 487.8 101.4Z","p":[482.4,107.3],"kx":0.742},"45":{"a":[677,158,130,127],"r":[147.8,78.7,49.9,48.8],"o":"M195.6 100.9Q196.1 103.4 196.5 106.2Q196.9 108.9 196.7 111.8Q196.6 114.7 192.7 115.5Q188.8 116.3 185.4 115.9Q182.0 115.5 179.6 114.7Q177.2 113.9 175.7 113.3Q174.2 112.7 173.2 113.7Q172.3 114.7 171.0 116.2Q169.6 117.7 167.2 120.4Q164.7 123.1 161.3 124.7Q158.0 126.2 154.6 125.9Q151.2 125.5 150.1 122.5Q149.1 119.4 149.0 116.4Q149.0 113.3 149.7 110.6Q150.3 107.8 150.8 105.6Q151.4 103.4 152.1 101.5Q152.9 99.5 153.7 97.8Q154.5 96.0 155.3 94.3Q156.2 92.6 157.1 90.7Q157.9 88.7 159.1 86.7Q160.3 84.6 162.1 83.1Q164.0 81.5 166.3 80.5Q168.6 79.6 171.0 80.9Q173.4 82.2 175.0 84.4Q176.6 86.6 177.8 88.1Q179.1 89.6 181.5 89.4Q184.0 89.2 186.6 89.7Q189.3 90.2 191.5 91.8Q193.8 93.3 194.5 95.8Q195.2 98.3 195.6 100.9Z","p":[157.8,107.3],"kx":0.742},"15":{"a":[809,158,133,125],"r":[125.9,48.8,51.1,48.0],"o":"M175.2 70.2Q174.6 72.9 173.8 75.5Q173.1 78.0 172.4 80.4Q171.7 82.9 170.3 85.0Q168.8 87.1 167.0 88.7Q165.1 90.4 162.5 90.6Q159.8 90.9 157.0 89.1Q154.1 87.4 152.7 88.9Q151.3 90.5 149.2 92.4Q147.2 94.3 144.6 95.0Q142.1 95.6 140.0 94.2Q137.9 92.9 136.5 90.8Q135.2 88.8 134.4 86.6Q133.6 84.5 132.9 82.5Q132.2 80.6 131.6 78.7Q131.0 76.9 130.2 74.9Q129.5 72.9 128.9 70.7Q128.4 68.5 127.6 65.7Q126.8 62.9 126.8 59.7Q126.8 56.5 127.9 53.4Q129.1 50.4 132.7 50.2Q136.2 50.0 140.0 52.9Q143.9 55.8 146.1 59.0Q148.3 62.3 149.3 63.2Q150.4 64.2 151.4 63.8Q152.5 63.5 154.0 63.0Q155.4 62.6 157.7 61.9Q160.1 61.1 162.9 61.1Q165.7 61.1 170.5 61.3Q175.2 61.5 175.5 64.4Q175.7 67.4 175.2 70.2Z","p":[134.6,68.7],"kx":0.724},"25":{"a":[944,158,133,125],"r":[463.1,48.8,51.1,48.0],"o":"M511.3 70.6Q510.6 73.0 509.8 75.0Q509.1 77.0 508.5 78.9Q508.0 80.8 507.2 82.8Q506.4 84.7 505.7 87.0Q504.9 89.2 503.4 91.1Q501.8 92.9 499.7 94.3Q497.6 95.6 495.1 95.0Q492.5 94.3 490.5 92.2Q488.5 90.1 486.9 89.2Q485.3 88.3 482.5 89.8Q479.7 91.2 477.2 90.7Q474.7 90.2 472.8 88.6Q470.9 87.1 469.5 84.9Q468.2 82.8 467.5 80.4Q466.8 77.9 466.2 75.5Q465.5 73.0 464.9 70.2Q464.4 67.4 464.4 64.5Q464.5 61.5 469.2 61.3Q474.0 61.1 476.8 61.1Q479.6 61.1 481.9 61.7Q484.1 62.3 485.7 62.9Q487.2 63.5 488.3 63.8Q489.4 64.2 490.3 63.6Q491.3 63.0 493.5 59.6Q495.7 56.2 499.6 53.1Q503.5 50.0 507.1 50.2Q510.6 50.4 511.8 53.4Q513.0 56.5 513.1 59.6Q513.3 62.7 512.7 65.5Q512.1 68.3 511.3 70.6Z","p":[505.5,68.7],"kx":0.724},"36":{"a":[1079,158,177,118],"r":[470.0,78.7,68.0,45.3],"o":"M532.9 97.9Q534.4 100.6 535.6 103.8Q536.8 107.0 536.9 110.6Q537.0 114.2 536.1 117.9Q535.2 121.6 530.9 122.3Q526.6 123.1 522.6 122.4Q518.5 121.7 515.4 120.4Q512.3 119.0 510.1 117.4Q507.9 115.9 506.4 114.8Q505.0 113.8 503.8 112.8Q502.7 111.9 501.7 111.1Q500.8 110.2 499.6 109.8Q498.5 109.3 494.8 110.5Q491.1 111.6 485.0 112.2Q478.8 112.8 475.0 110.4Q471.2 108.0 471.8 104.3Q472.4 100.6 472.9 97.1Q473.5 93.6 475.1 90.5Q476.7 87.4 483.0 87.8Q489.3 88.2 490.7 86.5Q492.2 84.9 493.8 83.3Q495.4 81.6 497.5 80.8Q499.6 79.9 501.9 80.3Q504.3 80.7 506.4 80.5Q508.5 80.3 510.8 80.1Q513.0 79.9 515.2 80.7Q517.4 81.5 520.1 81.8Q522.9 82.2 524.6 84.1Q526.4 86.0 527.7 88.3Q529.0 90.5 530.2 92.9Q531.5 95.2 532.9 97.9Z","p":[524.1,101.6],"kx":0.68},"46":{"a":[0,295,177,118],"r":[102.1,78.7,68.0,45.3],"o":"M167.0 97.1Q167.6 100.6 168.3 104.4Q168.9 108.2 165.0 110.5Q161.0 112.9 155.0 112.5Q149.1 112.0 145.2 110.7Q141.3 109.3 140.2 109.9Q139.1 110.4 138.2 111.5Q137.3 112.5 136.1 113.2Q134.8 114.0 133.3 115.1Q131.8 116.3 129.6 117.6Q127.5 118.9 124.3 120.5Q121.1 122.1 117.1 122.6Q113.1 123.2 109.0 122.3Q104.9 121.4 103.9 117.8Q102.9 114.2 103.2 110.6Q103.4 107.0 104.5 103.8Q105.6 100.6 107.0 98.0Q108.5 95.3 109.7 93.0Q111.0 90.6 112.2 88.3Q113.4 86.1 115.1 84.1Q116.9 82.2 119.6 81.9Q122.4 81.5 124.6 80.7Q126.7 80.0 129.0 80.2Q131.3 80.4 133.4 80.6Q135.5 80.8 137.8 80.4Q140.1 80.0 142.3 80.7Q144.5 81.5 146.1 83.1Q147.8 84.6 149.3 86.3Q150.8 88.0 157.1 87.6Q163.4 87.3 165.0 90.4Q166.5 93.6 167.0 97.1Z","p":[116,101.6],"kx":0.68},"16":{"a":[179,295,177,114],"r":[83.3,51.8,68.0,43.8],"o":"M149.1 70.8Q148.1 74.6 147.4 78.0Q146.7 81.4 145.7 84.7Q144.7 88.0 141.7 90.0Q138.6 92.1 132.4 89.8Q126.2 87.6 124.9 88.9Q123.6 90.2 122.1 91.6Q120.5 93.0 118.6 93.7Q116.6 94.4 114.6 93.9Q112.6 93.3 110.9 92.1Q109.3 90.8 107.4 90.5Q105.5 90.2 101.3 92.1Q97.1 94.0 95.2 92.0Q93.4 89.9 92.4 87.4Q91.4 84.9 90.3 82.4Q89.2 80.0 88.0 77.3Q86.9 74.6 85.9 71.4Q84.9 68.3 84.7 64.8Q84.6 61.2 85.5 57.7Q86.4 54.2 90.8 53.6Q95.1 53.0 99.2 54.0Q103.2 55.0 106.3 56.9Q109.4 58.9 111.3 60.2Q113.2 61.6 114.4 62.7Q115.7 63.9 116.6 64.8Q117.4 65.6 118.3 66.0Q119.2 66.4 120.7 66.3Q122.1 66.2 125.5 65.2Q128.8 64.2 133.8 64.0Q138.7 63.8 144.4 65.4Q150.0 67.0 149.1 70.8Z","p":[97.3,74.5],"kx":0.675},"26":{"a":[358,295,177,114],"r":[488.8,51.8,68.0,43.8],"o":"M554.2 71.4Q553.2 74.6 552.1 77.3Q550.9 80.1 549.8 82.5Q548.7 85.0 547.6 87.6Q546.6 90.2 544.6 92.1Q542.6 94.0 538.1 91.5Q533.5 89.0 532.1 90.2Q530.6 91.4 528.9 92.5Q527.2 93.7 525.1 94.3Q523.0 94.8 521.1 93.8Q519.2 92.8 517.7 91.5Q516.2 90.2 514.9 88.8Q513.6 87.4 507.4 89.7Q501.1 92.1 498.2 90.0Q495.4 87.9 494.4 84.6Q493.4 81.3 492.7 78.0Q492.0 74.6 491.0 70.9Q490.1 67.1 495.5 65.5Q501.0 63.8 505.9 64.0Q510.9 64.2 514.2 65.2Q517.6 66.2 519.2 66.6Q520.8 66.9 521.5 66.4Q522.3 65.8 523.2 65.0Q524.1 64.3 525.3 63.1Q526.5 62.0 528.3 60.6Q530.2 59.2 533.3 57.1Q536.5 55.0 540.5 54.0Q544.6 53.0 548.9 53.6Q553.3 54.2 554.4 57.6Q555.5 61.1 555.4 64.6Q555.2 68.2 554.2 71.4Z","p":[542.9,74.5],"kx":0.675},"37":{"a":[537,295,169,112],"r":[512.2,78.7,64.9,43.0],"o":"M571.8 96.9Q573.1 99.4 574.5 102.5Q575.9 105.6 576.1 109.0Q576.3 112.5 575.6 116.1Q574.9 119.8 570.6 120.4Q566.2 120.9 561.9 119.5Q557.6 118.2 554.7 116.2Q551.7 114.3 549.9 112.8Q548.0 111.2 546.9 110.3Q545.8 109.3 544.9 108.4Q544.1 107.6 543.1 107.5Q542.1 107.5 540.3 108.1Q538.5 108.6 535.2 109.4Q531.9 110.2 526.8 110.4Q521.7 110.5 517.6 108.5Q513.6 106.4 514.1 102.9Q514.5 99.4 514.8 96.0Q515.1 92.6 517.0 89.8Q518.9 87.0 525.2 87.6Q531.6 88.3 532.7 86.6Q533.8 85.0 535.3 83.4Q536.7 81.9 538.6 81.0Q540.5 80.0 542.7 80.1Q544.8 80.3 546.8 80.3Q548.8 80.3 551.0 80.0Q553.2 79.6 555.3 80.4Q557.4 81.1 559.8 81.7Q562.2 82.2 563.7 84.1Q565.1 86.1 566.5 88.0Q567.8 90.0 569.2 92.2Q570.5 94.3 571.8 96.9Z","p":[565.9,101.6],"kx":0.633},"47":{"a":[708,295,169,112],"r":[63.0,78.7,64.9,43.0],"o":"M125.0 95.9Q125.4 99.3 126.0 102.9Q126.6 106.5 121.8 108.3Q117.1 110.1 112.2 110.0Q107.2 109.8 103.8 108.8Q100.5 107.8 98.8 107.3Q97.1 106.8 96.3 107.4Q95.6 108.0 94.7 108.9Q93.9 109.8 92.7 110.7Q91.5 111.7 89.6 113.2Q87.7 114.8 84.7 116.7Q81.6 118.6 77.5 119.7Q73.4 120.8 69.2 120.2Q65.0 119.5 64.4 115.8Q63.8 112.2 64.0 108.8Q64.2 105.4 65.5 102.3Q66.8 99.3 68.2 96.8Q69.7 94.4 70.9 92.3Q72.2 90.1 73.4 88.1Q74.6 86.1 76.0 84.2Q77.5 82.3 80.0 81.9Q82.5 81.5 84.5 80.7Q86.5 79.9 88.6 80.0Q90.7 80.0 92.7 80.2Q94.7 80.4 97.0 80.0Q99.2 79.6 101.1 80.5Q103.0 81.5 104.4 83.1Q105.9 84.7 107.1 86.4Q108.3 88.0 114.6 87.4Q120.8 86.8 122.8 89.6Q124.7 92.5 125.0 95.9Z","p":[74.3,101.6],"kx":0.633},"38":{"a":[879,295,161,108],"r":[549.9,79.1,61.8,41.5],"o":"M605.7 96.4Q607.0 98.7 608.3 101.6Q609.6 104.5 610.1 107.8Q610.5 111.1 610.4 115.0Q610.4 118.9 605.9 119.3Q601.5 119.7 597.1 117.9Q592.7 116.2 589.7 113.9Q586.8 111.7 585.2 110.0Q583.6 108.3 582.7 107.2Q581.8 106.2 581.0 106.2Q580.2 106.2 579.0 106.6Q577.8 107.0 576.1 107.5Q574.4 107.9 571.4 108.4Q568.5 109.0 563.5 109.2Q558.6 109.4 555.0 107.4Q551.4 105.4 551.8 102.0Q552.3 98.7 552.7 95.6Q553.1 92.5 554.4 89.6Q555.8 86.8 562.0 87.6Q568.3 88.3 569.5 86.9Q570.6 85.5 572.0 84.0Q573.3 82.6 574.9 81.4Q576.6 80.3 578.6 80.3Q580.7 80.4 582.6 80.4Q584.5 80.4 586.6 80.2Q588.7 79.9 590.6 80.7Q592.6 81.4 594.8 82.0Q597.1 82.6 598.4 84.5Q599.7 86.3 600.9 88.2Q602.1 90.1 603.2 92.1Q604.4 94.1 605.7 96.4Z","p":[601.4,101.6],"kx":0.602},"48":{"a":[1042,295,161,108],"r":[28.4,79.1,61.8,41.5],"o":"M87.5 95.6Q87.8 98.8 88.2 102.1Q88.6 105.5 85.3 107.6Q82.0 109.8 76.9 109.6Q71.9 109.4 69.0 109.0Q66.1 108.6 64.2 108.0Q62.3 107.4 61.0 107.0Q59.8 106.7 58.9 106.4Q58.0 106.2 57.2 107.2Q56.3 108.2 54.6 110.1Q53.0 111.9 50.1 114.1Q47.2 116.3 42.8 118.0Q38.4 119.8 34.0 119.3Q29.6 118.9 29.7 115.0Q29.7 111.1 30.1 107.8Q30.4 104.5 31.5 101.7Q32.7 98.8 34.3 96.5Q35.8 94.2 37.0 92.3Q38.1 90.3 39.2 88.4Q40.3 86.5 41.5 84.6Q42.7 82.7 45.0 82.1Q47.3 81.5 49.2 80.8Q51.1 80.0 53.2 80.1Q55.3 80.3 57.3 80.3Q59.2 80.3 61.3 80.2Q63.3 80.2 65.0 81.3Q66.8 82.3 68.1 83.8Q69.5 85.2 70.5 86.8Q71.5 88.4 77.8 87.6Q84.1 86.9 85.6 89.7Q87.1 92.5 87.5 95.6Z","p":[38.7,101.6],"kx":0.602},"17":{"a":[1205,295,171,107],"r":[47.2,52.2,65.7,41.1],"o":"M110.7 70.4Q109.8 74.1 108.7 77.4Q107.7 80.7 106.9 83.9Q106.0 87.1 102.2 88.5Q98.3 89.8 92.9 87.9Q87.4 85.9 86.2 87.1Q84.9 88.2 83.5 89.5Q82.1 90.7 80.4 91.6Q78.7 92.4 76.8 92.1Q74.9 91.8 73.3 90.6Q71.8 89.4 70.2 88.8Q68.6 88.2 64.8 89.9Q60.9 91.6 59.1 89.9Q57.3 88.2 56.3 85.9Q55.2 83.7 54.3 81.4Q53.5 79.0 52.3 76.6Q51.2 74.1 50.1 71.1Q49.0 68.2 48.6 64.8Q48.2 61.4 49.0 58.0Q49.9 54.6 53.9 53.8Q57.9 53.1 62.5 55.2Q67.0 57.3 69.9 59.6Q72.8 61.9 74.3 63.6Q75.8 65.3 76.6 66.3Q77.5 67.2 78.1 67.6Q78.7 68.1 79.7 67.7Q80.7 67.3 82.1 66.9Q83.6 66.5 86.2 65.9Q88.9 65.3 93.1 65.1Q97.3 65.0 104.5 65.8Q111.7 66.7 110.7 70.4Z","p":[58.7,72.5],"kx":0.633},"27":{"a":[0,415,171,107],"r":[527.2,52.2,65.7,41.1],"o":"M590.1 71.1Q588.9 74.1 587.8 76.6Q586.6 79.1 585.7 81.4Q584.7 83.8 583.8 86.2Q582.9 88.5 580.8 90.1Q578.8 91.6 574.7 89.5Q570.7 87.4 569.4 88.6Q568.1 89.8 566.5 90.9Q564.9 92.0 563.0 92.2Q561.0 92.4 559.3 91.5Q557.6 90.5 556.3 89.3Q554.9 88.1 553.6 87.0Q552.3 85.9 546.8 87.9Q541.4 89.8 537.6 88.4Q533.9 87.1 533.1 83.8Q532.4 80.6 531.3 77.3Q530.3 74.1 529.4 70.4Q528.4 66.7 535.4 65.9Q542.5 65.0 546.7 65.1Q550.9 65.3 553.5 65.9Q556.2 66.5 557.6 66.9Q559.0 67.3 560.0 67.7Q561.0 68.1 561.7 67.8Q562.3 67.6 563.1 66.6Q563.9 65.7 565.3 64.0Q566.8 62.2 569.7 59.8Q572.7 57.3 577.1 55.4Q581.6 53.4 585.9 53.9Q590.2 54.3 591.1 57.7Q592.1 61.1 591.7 64.6Q591.3 68.1 590.1 71.1Z","p":[581.5,72.5],"kx":0.633},"18":{"a":[173,415,160,100],"r":[16.1,53.0,61.4,38.4],"o":"M75.3 69.9Q74.4 73.3 73.6 76.4Q72.9 79.4 72.2 82.4Q71.4 85.4 67.8 86.7Q64.2 87.9 59.2 86.2Q54.2 84.5 52.8 85.1Q51.4 85.8 50.2 87.1Q49.1 88.3 47.5 89.2Q46.0 90.1 44.2 90.1Q42.4 90.1 40.9 89.2Q39.3 88.3 38.1 87.1Q36.9 86.0 33.2 87.9Q29.4 89.7 27.8 88.1Q26.2 86.4 25.2 84.3Q24.2 82.2 23.3 80.1Q22.4 78.0 21.4 75.7Q20.4 73.3 19.3 70.6Q18.1 67.8 17.6 64.5Q17.0 61.2 17.4 57.7Q17.8 54.2 22.6 54.4Q27.4 54.7 32.0 57.5Q36.7 60.4 39.4 63.7Q42.1 67.0 42.8 67.1Q43.6 67.2 44.2 67.0Q44.9 66.8 45.6 66.7Q46.4 66.6 47.4 66.4Q48.3 66.2 50.1 65.6Q51.8 64.9 54.1 64.7Q56.3 64.5 60.6 64.3Q64.9 64.1 70.6 65.3Q76.3 66.5 75.3 69.9Z","p":[26.1,70.5],"kx":0.609},"28":{"a":[335,415,160,100],"r":[562.5,53.0,61.4,38.4],"o":"M620.9 70.5Q619.7 73.3 618.7 75.7Q617.7 78.0 616.8 80.2Q615.9 82.4 614.9 84.5Q613.9 86.6 612.1 88.2Q610.3 89.7 606.6 87.9Q602.8 86.0 601.7 87.3Q600.5 88.7 598.9 89.4Q597.3 90.1 595.5 90.1Q593.8 90.1 592.3 88.9Q590.8 87.8 589.7 86.6Q588.5 85.5 587.1 84.9Q585.6 84.3 580.6 86.1Q575.5 87.9 572.1 86.6Q568.7 85.3 567.9 82.3Q567.2 79.4 566.5 76.3Q565.8 73.3 564.8 70.0Q563.8 66.6 569.4 65.4Q575.0 64.2 579.2 64.4Q583.4 64.5 585.7 64.7Q588.0 64.9 589.5 65.3Q591.1 65.7 592.2 66.1Q593.3 66.6 594.1 66.7Q594.8 66.8 595.5 67.0Q596.2 67.2 596.8 67.3Q597.5 67.3 600.0 64.2Q602.5 61.2 607.5 57.9Q612.4 54.6 617.1 54.4Q621.9 54.1 622.5 57.6Q623.1 61.1 622.5 64.4Q622.0 67.7 620.9 70.5Z","p":[614,70.5],"kx":0.609}}},"cima":{"w":472,"h":608.4,"W":1400,"H":404,"d":{"36":{"a":[0,0,150,154],"r":[350.4,432.6,62.3,63.9],"o":"M411.5 461.9Q411.8 465.0 411.1 468.1Q410.5 471.2 409.2 474.0Q408.0 476.8 406.7 479.6Q405.3 482.4 403.5 484.9Q401.7 487.5 399.2 489.5Q396.7 491.4 393.8 492.8Q390.9 494.2 387.8 494.9Q384.7 495.6 381.5 495.4Q378.3 495.2 375.3 494.3Q372.2 493.5 369.4 492.1Q366.6 490.7 363.7 489.4Q360.8 488.0 358.3 485.8Q355.9 483.6 354.2 480.8Q352.4 477.9 351.8 474.7Q351.2 471.5 351.7 468.2Q352.2 465.0 353.4 462.2Q354.7 459.3 355.9 456.8Q357.2 454.2 358.2 451.5Q359.1 448.8 360.6 446.1Q362.0 443.4 364.1 441.0Q366.2 438.6 369.0 436.9Q371.8 435.2 375.0 434.3Q378.1 433.4 381.4 434.1Q384.6 434.7 387.6 435.7Q390.6 436.8 393.5 438.1Q396.3 439.3 398.8 441.1Q401.3 443.0 403.6 445.1Q406.0 447.2 407.7 449.9Q409.5 452.5 410.4 455.6Q411.3 458.7 411.5 461.9Z","c":[382.6,465.9],"f":[59.4,56.1],"t":[0.416,-0.909]},"46":{"a":[152,0,150,154],"r":[58.9,432.6,62.3,63.9],"o":"M118.5 462.1Q119.5 465.0 119.9 468.2Q120.3 471.5 119.6 474.7Q119.0 478.0 117.3 480.9Q115.7 483.8 113.2 486.0Q110.6 488.1 107.8 489.6Q104.9 491.1 102.0 492.3Q99.0 493.4 96.0 494.3Q93.0 495.2 89.8 495.4Q86.6 495.6 83.5 494.7Q80.4 493.8 77.6 492.5Q74.8 491.1 72.3 489.2Q69.8 487.2 68.0 484.7Q66.1 482.2 64.9 479.4Q63.6 476.7 62.4 473.9Q61.2 471.1 60.6 468.1Q59.9 465.0 60.1 461.9Q60.4 458.8 61.3 455.8Q62.3 452.8 64.0 450.1Q65.6 447.4 67.8 445.2Q69.9 443.0 72.6 441.3Q75.2 439.7 77.9 438.2Q80.6 436.8 83.6 435.7Q86.6 434.7 89.9 434.0Q93.1 433.4 96.3 434.3Q99.5 435.2 102.3 436.8Q105.2 438.4 107.2 440.9Q109.3 443.4 110.9 446.0Q112.5 448.5 113.7 451.2Q114.8 453.9 116.1 456.5Q117.4 459.1 118.5 462.1Z","c":[89.4,465.9],"f":[59.4,56.1],"t":[0.416,0.909]},"16":{"a":[304,0,154,147],"r":[44.8,127.4,63.9,61.0],"o":"M107.2 154.2Q107.5 157.4 106.6 160.6Q105.8 163.7 104.5 166.5Q103.3 169.4 102.1 172.2Q100.9 175.1 99.0 177.8Q97.2 180.4 94.7 182.5Q92.2 184.6 89.2 185.8Q86.1 187.1 82.9 187.3Q79.7 187.6 76.6 186.8Q73.5 185.9 70.7 184.9Q67.9 183.9 65.3 182.6Q62.7 181.4 60.2 179.9Q57.6 178.4 55.2 176.5Q52.8 174.7 50.7 172.3Q48.7 169.9 47.7 166.8Q46.7 163.8 46.2 160.6Q45.8 157.4 46.4 154.3Q47.1 151.2 48.2 148.3Q49.4 145.4 50.9 142.6Q52.3 139.9 54.2 137.3Q56.1 134.8 58.6 132.8Q61.2 130.8 64.2 129.8Q67.2 128.8 70.3 128.6Q73.5 128.3 76.5 129.0Q79.5 129.6 82.3 130.4Q85.1 131.2 87.6 132.5Q90.2 133.7 92.9 135.0Q95.6 136.3 98.0 138.2Q100.5 140.0 102.8 142.4Q105.0 144.8 106.0 147.9Q107.0 151.0 107.2 154.2Z","c":[76.5,157.6],"f":[55.1,59.3],"t":[0.407,-0.913]},"26":{"a":[460,0,154,147],"r":[362.8,127.4,63.9,61.0],"o":"M425.0 154.3Q425.4 157.4 425.2 160.7Q425.0 163.9 424.0 166.9Q423.0 170.0 420.8 172.4Q418.6 174.8 416.2 176.7Q413.8 178.6 411.2 180.1Q408.7 181.7 406.0 182.8Q403.3 183.9 400.5 184.9Q397.7 185.9 394.6 186.8Q391.6 187.6 388.3 187.3Q385.1 187.1 382.1 185.8Q379.1 184.6 376.7 182.3Q374.3 180.1 372.5 177.5Q370.7 174.9 369.4 172.1Q368.0 169.3 366.9 166.5Q365.9 163.6 365.1 160.5Q364.2 157.4 364.4 154.2Q364.7 151.1 365.7 148.0Q366.7 144.9 368.7 142.5Q370.7 140.0 373.2 138.2Q375.7 136.3 378.4 135.0Q381.0 133.7 383.7 132.7Q386.4 131.8 389.1 130.7Q391.8 129.6 394.8 129.0Q397.8 128.3 400.9 128.6Q404.0 128.8 407.1 129.8Q410.1 130.8 412.7 132.7Q415.3 134.6 417.3 137.1Q419.2 139.6 420.6 142.5Q422.0 145.3 423.3 148.2Q424.6 151.1 425.0 154.3Z","c":[395.5,157.6],"f":[55.1,59.3],"t":[0.407,0.913]},"37":{"a":[616,0,144,145],"r":[373.6,381.1,59.8,60.2],"o":"M432.0 408.5Q432.4 411.5 431.6 414.5Q430.7 417.4 429.8 420.2Q428.9 423.0 427.6 425.7Q426.3 428.4 424.5 430.8Q422.7 433.3 420.2 435.0Q417.7 436.7 414.9 438.0Q412.2 439.4 409.2 439.9Q406.2 440.4 403.2 440.0Q400.2 439.6 397.3 439.0Q394.4 438.4 391.7 437.3Q388.9 436.1 386.1 434.9Q383.3 433.6 380.9 431.5Q378.6 429.3 377.2 426.5Q375.8 423.7 375.2 420.6Q374.5 417.6 375.1 414.6Q375.7 411.5 376.6 408.8Q377.5 406.1 378.3 403.4Q379.0 400.8 380.1 398.2Q381.1 395.5 382.6 393.0Q384.1 390.4 386.2 388.1Q388.3 385.8 391.1 384.4Q393.8 382.9 396.9 382.5Q400.0 382.0 403.1 382.6Q406.1 383.2 408.9 384.1Q411.8 384.9 414.5 386.1Q417.1 387.3 419.7 388.7Q422.3 390.2 424.5 392.3Q426.6 394.4 428.3 397.0Q430.0 399.5 430.8 402.5Q431.5 405.5 432.0 408.5Z","c":[404.2,412.2],"f":[56.2,54.3],"t":[0.334,-0.942]},"47":{"a":[762,0,144,145],"r":[38.2,381.1,59.8,60.2],"o":"M95.1 408.7Q96.2 411.5 96.6 414.6Q97.0 417.6 96.4 420.7Q95.8 423.8 94.4 426.7Q93.0 429.6 90.6 431.6Q88.1 433.7 85.2 434.9Q82.3 436.1 79.6 437.2Q76.9 438.4 74.0 439.0Q71.1 439.6 68.1 440.0Q65.1 440.4 62.1 439.8Q59.1 439.1 56.4 437.9Q53.6 436.7 51.1 434.9Q48.7 433.1 46.8 430.7Q45.0 428.3 43.9 425.5Q42.9 422.7 41.8 420.0Q40.7 417.3 40.1 414.4Q39.5 411.5 39.7 408.5Q39.9 405.5 40.8 402.6Q41.8 399.8 43.4 397.2Q45.0 394.7 47.2 392.7Q49.4 390.7 51.8 389.1Q54.2 387.4 56.9 386.3Q59.6 385.3 62.4 384.2Q65.2 383.2 68.2 382.6Q71.2 382.0 74.4 382.2Q77.6 382.5 80.3 384.1Q83.0 385.8 85.3 387.9Q87.6 389.9 89.0 392.6Q90.5 395.3 91.4 398.0Q92.4 400.7 93.3 403.3Q94.1 406.0 95.1 408.7Z","c":[67.8,412.2],"f":[56.2,54.3],"t":[0.334,0.942]},"17":{"a":[908,0,149,138],"r":[26.2,178.9,61.9,57.3],"o":"M86.6 203.8Q86.6 207.0 85.8 210.0Q84.9 213.0 84.0 215.9Q83.1 218.7 82.0 221.6Q80.9 224.6 79.0 227.1Q77.1 229.7 74.5 231.5Q71.9 233.2 68.9 234.2Q65.9 235.2 62.8 235.0Q59.7 234.9 56.8 234.0Q54.0 233.2 51.4 232.3Q48.8 231.5 46.2 230.6Q43.6 229.6 41.2 228.3Q38.7 227.0 36.2 225.4Q33.7 223.7 31.9 221.3Q30.0 218.9 28.7 216.0Q27.5 213.2 27.3 210.1Q27.0 207.0 27.7 204.0Q28.3 200.9 29.2 198.1Q30.2 195.2 31.5 192.4Q32.9 189.7 34.9 187.4Q37.0 185.1 39.5 183.3Q42.0 181.5 45.0 180.9Q48.1 180.3 51.0 180.1Q53.9 179.9 56.7 180.6Q59.4 181.2 62.1 181.8Q64.7 182.3 67.3 183.3Q69.8 184.3 72.3 185.6Q74.8 186.9 77.4 188.5Q80.1 190.0 82.1 192.4Q84.2 194.7 85.4 197.7Q86.6 200.6 86.6 203.8Z","c":[56.7,207.2],"f":[51.8,58.2],"t":[0.338,-0.941]},"27":{"a":[1059,0,149,138],"r":[384.0,178.9,61.9,57.3],"o":"M444.0 203.9Q444.9 207.0 444.4 210.1Q444.0 213.2 442.9 216.2Q441.9 219.1 439.7 221.4Q437.6 223.7 435.2 225.5Q432.9 227.3 430.3 228.6Q427.7 229.8 425.2 230.7Q422.6 231.7 420.0 232.6Q417.4 233.6 414.5 234.2Q411.6 234.9 408.6 234.8Q405.5 234.8 402.5 234.0Q399.4 233.2 396.9 231.3Q394.4 229.4 392.7 226.7Q391.1 224.1 389.6 221.4Q388.2 218.7 387.4 215.8Q386.5 212.9 385.7 210.0Q384.9 207.0 385.1 203.9Q385.3 200.8 386.4 197.8Q387.5 194.9 389.4 192.5Q391.4 190.2 394.0 188.5Q396.5 186.9 399.0 185.6Q401.5 184.3 404.1 183.5Q406.7 182.7 409.3 181.9Q411.9 181.2 414.6 180.6Q417.4 179.9 420.4 179.9Q423.4 179.9 426.3 180.7Q429.3 181.5 431.9 183.1Q434.6 184.8 436.7 187.1Q438.7 189.4 440.2 192.2Q441.7 194.9 442.4 197.9Q443.2 200.9 444.0 203.9Z","c":[415.3,207.2],"f":[51.8,58.2],"t":[0.338,0.941]},"38":{"a":[1210,0,135,137],"r":[392.3,330.9,56.0,56.9],"o":"M446.9 356.7Q446.9 359.6 446.5 362.4Q446.1 365.2 445.4 367.9Q444.6 370.6 443.3 373.2Q442.1 375.7 440.3 377.9Q438.4 380.1 436.1 381.8Q433.7 383.5 431.1 384.6Q428.4 385.7 425.6 386.1Q422.8 386.4 420.0 386.2Q417.2 386.0 414.5 385.4Q411.8 384.7 409.1 383.9Q406.3 383.2 403.7 381.9Q401.0 380.6 398.9 378.5Q396.8 376.4 395.4 373.8Q394.0 371.2 393.5 368.2Q393.1 365.3 393.8 362.5Q394.4 359.6 395.3 357.1Q396.2 354.6 396.8 352.1Q397.4 349.6 398.2 347.0Q398.9 344.4 400.3 341.8Q401.6 339.2 403.7 337.2Q405.8 335.2 408.5 333.9Q411.1 332.6 414.1 332.4Q417.1 332.2 419.9 332.6Q422.7 333.0 425.4 333.9Q428.0 334.7 430.6 335.8Q433.1 336.8 435.5 338.2Q437.9 339.7 440.0 341.6Q442.1 343.5 443.5 346.0Q445.0 348.5 446.0 351.2Q446.9 353.9 446.9 356.7Z","c":[421,360.2],"f":[52.9,51.2],"t":[0.282,-0.96]},"48":{"a":[0,156,135,137],"r":[23.2,330.9,56.0,56.9],"o":"M76.5 357.0Q77.1 359.6 77.7 362.5Q78.3 365.4 77.9 368.3Q77.5 371.3 76.1 373.9Q74.7 376.6 72.6 378.7Q70.5 380.9 67.8 382.2Q65.1 383.5 62.3 384.1Q59.5 384.7 56.8 385.6Q54.2 386.4 51.3 386.4Q48.5 386.4 45.7 386.0Q42.9 385.5 40.2 384.5Q37.5 383.5 35.3 381.7Q33.1 379.8 31.2 377.7Q29.3 375.6 28.2 373.0Q27.1 370.4 26.4 367.7Q25.8 365.0 25.2 362.3Q24.6 359.6 24.6 356.8Q24.5 353.9 25.6 351.3Q26.7 348.6 28.1 346.2Q29.5 343.8 31.6 341.9Q33.7 340.0 36.0 338.5Q38.3 337.0 40.8 335.9Q43.3 334.7 45.9 334.1Q48.6 333.4 51.4 332.8Q54.2 332.2 57.2 332.3Q60.2 332.4 62.9 333.7Q65.6 335.0 67.6 337.1Q69.7 339.3 71.1 341.7Q72.5 344.2 73.4 346.8Q74.3 349.4 75.1 351.9Q75.9 354.4 76.5 357.0Z","c":[51,360.2],"f":[52.9,51.2],"t":[0.282,0.96]},"18":{"a":[137,156,140,126],"r":[12.0,228.3,58.1,52.3],"o":"M68.9 251.2Q69.1 254.1 68.5 256.9Q67.9 259.8 67.0 262.5Q66.2 265.2 65.0 267.9Q63.8 270.6 62.0 272.9Q60.1 275.2 57.7 276.9Q55.2 278.5 52.3 279.1Q49.5 279.8 46.6 279.5Q43.8 279.3 41.2 278.7Q38.6 278.0 36.2 277.4Q33.7 276.8 31.4 276.0Q29.0 275.1 26.7 273.9Q24.5 272.6 22.0 271.2Q19.6 269.7 17.8 267.5Q15.9 265.3 14.8 262.6Q13.7 259.9 13.5 257.0Q13.3 254.1 13.7 251.2Q14.1 248.3 15.0 245.6Q15.9 242.9 17.3 240.4Q18.8 237.9 20.6 235.6Q22.5 233.4 25.0 232.0Q27.5 230.5 30.3 229.9Q33.0 229.2 35.8 229.5Q38.6 229.7 41.1 230.1Q43.6 230.6 46.0 231.2Q48.4 231.8 50.7 232.6Q53.1 233.4 55.6 234.3Q58.1 235.3 60.4 236.8Q62.8 238.3 64.8 240.5Q66.7 242.7 67.7 245.5Q68.7 248.2 68.9 251.2Z","c":[41,254.4],"f":[47.5,54.9],"t":[0.292,-0.956]},"28":{"a":[279,156,140,126],"r":[401.4,228.3,58.1,52.3],"o":"M458.0 251.2Q458.6 254.1 458.2 257.0Q457.8 260.0 456.8 262.7Q455.8 265.5 453.8 267.6Q451.8 269.8 449.5 271.4Q447.2 273.1 444.8 274.1Q442.3 275.1 439.9 275.9Q437.5 276.8 435.1 277.6Q432.7 278.4 430.1 278.9Q427.5 279.3 424.7 279.5Q421.8 279.7 418.9 279.1Q416.0 278.5 413.6 276.9Q411.1 275.2 409.5 272.8Q407.8 270.3 406.8 267.6Q405.7 265.0 404.6 262.4Q403.6 259.7 403.0 256.9Q402.3 254.1 402.5 251.2Q402.7 248.3 403.8 245.6Q404.9 242.9 406.7 240.6Q408.5 238.3 410.9 236.9Q413.4 235.4 415.8 234.4Q418.2 233.4 420.6 232.6Q422.9 231.8 425.3 231.2Q427.7 230.5 430.2 230.1Q432.7 229.7 435.4 229.7Q438.1 229.6 440.9 230.1Q443.8 230.5 446.3 232.0Q448.8 233.4 450.9 235.5Q453.0 237.5 454.4 240.1Q455.8 242.7 456.6 245.5Q457.4 248.3 458.0 251.2Z","c":[431,254.4],"f":[47.5,54.9],"t":[0.292,0.956]},"14":{"a":[421,156,122,114],"r":[92.2,61.9,50.6,47.3],"o":"M140.2 82.9Q141.1 85.2 141.2 87.8Q141.4 90.4 140.6 92.8Q139.8 95.3 138.3 97.4Q136.9 99.5 135.4 101.6Q133.9 103.8 131.8 105.4Q129.8 107.0 127.2 107.7Q124.7 108.3 122.2 108.0Q119.6 107.7 117.3 106.9Q115.0 106.1 113.1 105.1Q111.1 104.0 109.4 102.8Q107.8 101.6 106.2 100.4Q104.7 99.1 103.1 97.9Q101.4 96.7 99.9 95.2Q98.4 93.6 97.0 91.7Q95.5 89.9 94.5 87.6Q93.6 85.2 93.4 82.7Q93.3 80.2 94.0 77.7Q94.7 75.2 96.1 73.1Q97.6 71.0 99.3 69.1Q101.0 67.2 103.0 65.6Q105.0 64.0 107.4 63.4Q109.9 62.7 112.4 63.0Q114.9 63.2 117.1 64.0Q119.4 64.8 121.3 65.9Q123.2 66.9 124.9 68.0Q126.6 69.1 128.2 70.1Q129.9 71.2 131.5 72.4Q133.2 73.7 134.7 75.2Q136.2 76.8 137.8 78.7Q139.3 80.5 140.2 82.9Z","c":[117.4,85.4],"f":[37.8,49],"t":[0.591,-0.807]},"24":{"a":[545,156,121,114],"r":[329.2,61.9,50.2,47.3],"o":"M378.3 82.7Q378.1 85.3 377.1 87.6Q376.0 89.9 374.6 91.9Q373.2 93.8 371.7 95.4Q370.2 97.0 368.6 98.3Q367.0 99.6 365.3 100.7Q363.6 101.8 361.9 102.9Q360.1 104.0 358.2 105.3Q356.3 106.5 354.0 107.1Q351.7 107.8 349.2 108.0Q346.6 108.2 344.2 107.4Q341.7 106.6 339.6 105.1Q337.5 103.6 336.0 101.6Q334.4 99.5 333.1 97.3Q331.9 95.1 331.0 92.7Q330.1 90.4 330.3 87.8Q330.6 85.3 331.4 82.9Q332.1 80.6 333.6 78.7Q335.1 76.8 336.8 75.4Q338.4 73.9 340.1 72.7Q341.7 71.5 343.2 70.3Q344.7 69.1 346.4 68.0Q348.1 66.9 350.0 65.9Q351.9 64.8 354.1 64.2Q356.3 63.6 358.8 63.2Q361.4 62.8 363.8 63.4Q366.3 64.0 368.4 65.5Q370.6 66.9 372.2 68.9Q373.9 70.9 375.2 73.0Q376.6 75.2 377.5 77.6Q378.4 80.1 378.3 82.7Z","c":[354.6,85.4],"f":[37.8,49],"t":[0.591,0.807]},"11":{"a":[668,156,116,109],"r":[190.1,11.6,48.2,45.2],"o":"M236.7 30.1Q236.6 32.4 236.1 34.5Q235.7 36.7 235.0 38.7Q234.4 40.7 233.6 42.8Q232.7 44.8 231.6 46.9Q230.5 48.9 228.9 50.8Q227.3 52.7 225.1 53.7Q222.9 54.7 220.5 55.3Q218.1 55.9 215.6 55.7Q213.2 55.5 211.0 54.5Q208.7 53.5 206.9 52.0Q205.1 50.5 203.7 48.9Q202.3 47.2 200.8 45.7Q199.3 44.2 198.1 42.5Q196.8 40.7 195.9 38.8Q194.9 36.8 193.8 34.6Q192.8 32.4 192.1 29.8Q191.4 27.3 192.2 24.8Q193.0 22.3 195.2 20.7Q197.3 19.1 199.6 18.1Q201.9 17.1 203.7 16.0Q205.5 15.0 207.6 14.4Q209.6 13.8 211.6 13.4Q213.6 13.0 215.6 12.8Q217.7 12.6 219.9 12.6Q222.0 12.6 224.4 12.8Q226.8 13.0 229.4 13.6Q232.0 14.2 234.0 15.8Q236.1 17.5 236.8 20.1Q237.4 22.7 237.2 25.3Q236.9 27.9 236.7 30.1Z","c":[216.3,34.2],"f":[46.4,43.3],"t":[0.981,-0.193]},"13":{"a":[786,156,109,109],"r":[130.8,43.6,45.2,45.2],"o":"M173.1 64.7Q173.8 66.6 174.3 68.9Q174.8 71.1 174.7 73.5Q174.7 75.9 173.8 78.2Q173.0 80.5 171.5 82.5Q170.0 84.5 167.8 85.8Q165.7 87.1 163.2 87.5Q160.8 88.0 158.4 87.5Q156.0 87.1 153.9 86.7Q151.8 86.3 149.9 85.4Q148.0 84.6 146.1 84.0Q144.2 83.4 142.4 82.3Q140.7 81.3 138.9 80.1Q137.1 78.8 135.6 77.1Q134.1 75.4 133.3 73.3Q132.5 71.2 132.3 68.9Q132.1 66.6 132.5 64.4Q132.9 62.2 133.5 60.0Q134.1 57.9 135.4 56.0Q136.7 54.2 138.1 52.5Q139.5 50.8 141.4 49.5Q143.3 48.3 145.3 47.4Q147.3 46.5 149.5 45.9Q151.6 45.4 153.9 45.2Q156.1 45.0 158.4 45.3Q160.6 45.7 162.5 47.0Q164.4 48.3 166.0 49.8Q167.6 51.4 168.6 53.3Q169.6 55.2 170.5 57.0Q171.3 58.9 171.9 60.8Q172.5 62.7 173.1 64.7Z","c":[154.8,67.6],"f":[41.3,45.4],"t":[0.722,-0.692]},"15":{"a":[897,156,122,109],"r":[71.8,94.2,50.6,45.2],"o":"M120.2 114.1Q121.1 116.4 121.2 119.0Q121.2 121.6 120.1 123.9Q119.0 126.2 117.9 128.5Q116.7 130.7 115.1 132.8Q113.6 134.8 111.3 136.0Q109.1 137.3 106.7 137.9Q104.2 138.5 101.8 138.1Q99.3 137.7 97.1 136.9Q95.0 136.0 93.1 135.2Q91.2 134.4 89.6 133.3Q87.9 132.3 86.2 131.3Q84.5 130.3 83.0 129.1Q81.4 127.8 79.8 126.3Q78.1 124.9 76.7 123.0Q75.3 121.1 74.2 118.7Q73.2 116.4 73.1 113.9Q73.1 111.3 74.0 109.0Q74.9 106.6 76.1 104.4Q77.4 102.2 79.1 100.3Q80.8 98.4 83.0 97.2Q85.2 95.9 87.7 95.5Q90.1 95.1 92.5 95.6Q94.9 96.0 97.0 96.6Q99.1 97.2 100.9 98.1Q102.8 98.9 104.5 99.7Q106.2 100.6 107.9 101.6Q109.5 102.6 111.2 103.8Q112.8 105.0 114.7 106.4Q116.6 107.7 118.0 109.7Q119.4 111.7 120.2 114.1Z","c":[97.1,116.6],"f":[36.7,48.6],"t":[0.495,-0.869]},"21":{"a":[1021,156,116,109],"r":[233.3,11.6,48.2,45.2],"o":"M279.9 29.7Q279.3 32.3 278.0 34.6Q276.7 36.8 275.7 38.8Q274.8 40.9 273.5 42.6Q272.2 44.4 270.8 46.0Q269.4 47.6 267.9 49.3Q266.4 51.0 264.5 52.4Q262.6 53.9 260.3 54.9Q258.1 55.9 255.6 55.9Q253.1 55.9 250.7 55.3Q248.4 54.6 246.2 53.5Q244.1 52.3 242.5 50.5Q240.9 48.7 239.8 46.6Q238.8 44.5 238.0 42.5Q237.2 40.5 236.6 38.5Q235.9 36.5 235.5 34.4Q235.1 32.3 234.9 30.1Q234.7 27.9 234.4 25.3Q234.2 22.8 234.8 20.2Q235.5 17.7 237.3 15.9Q239.2 14.1 241.7 13.4Q244.2 12.6 246.7 12.6Q249.2 12.6 251.4 12.6Q253.5 12.5 255.6 12.5Q257.7 12.5 259.7 13.0Q261.8 13.4 263.7 14.2Q265.6 15.1 267.6 15.9Q269.6 16.8 271.9 17.8Q274.2 18.8 276.4 20.5Q278.5 22.1 279.6 24.6Q280.6 27.0 279.9 29.7Z","c":[255.7,34.2],"f":[46.4,43.3],"t":[0.981,0.193]},"23":{"a":[1139,156,108,109],"r":[296.0,43.6,44.8,45.2],"o":"M339.2 64.4Q339.9 66.6 339.6 69.0Q339.4 71.3 338.4 73.4Q337.4 75.5 335.9 77.2Q334.4 79.0 332.6 80.2Q330.8 81.4 329.0 82.4Q327.1 83.4 325.3 84.2Q323.4 85.0 321.5 85.6Q319.5 86.2 317.4 86.9Q315.3 87.5 312.9 87.7Q310.5 88.0 308.1 87.5Q305.6 87.1 303.6 85.8Q301.5 84.4 300.0 82.4Q298.5 80.4 297.7 78.1Q297.0 75.8 297.1 73.4Q297.2 71.0 297.7 68.8Q298.2 66.6 298.6 64.7Q299.0 62.7 299.6 60.8Q300.2 59.0 301.0 57.1Q301.8 55.3 302.9 53.5Q304.0 51.7 305.4 50.0Q306.9 48.3 308.8 47.0Q310.7 45.7 312.9 45.3Q315.2 45.0 317.4 45.2Q319.7 45.4 321.9 45.7Q324.1 46.1 326.3 46.9Q328.4 47.8 330.1 49.3Q331.8 50.7 333.4 52.3Q334.9 53.9 336.2 55.9Q337.4 57.8 338.0 60.0Q338.6 62.1 339.2 64.4Z","c":[317.2,67.6],"f":[41.3,45.4],"t":[0.722,0.692]},"25":{"a":[1249,156,122,109],"r":[349.1,94.2,50.6,45.2],"o":"M398.4 113.9Q398.4 116.5 397.4 118.8Q396.4 121.2 394.9 123.1Q393.4 125.0 391.9 126.6Q390.4 128.2 388.6 129.3Q386.8 130.4 385.1 131.4Q383.5 132.5 381.8 133.5Q380.1 134.4 378.2 135.3Q376.3 136.1 374.2 136.9Q372.0 137.7 369.6 138.2Q367.1 138.6 364.7 138.0Q362.2 137.3 360.1 136.0Q357.9 134.7 356.4 132.6Q355.0 130.5 353.7 128.4Q352.5 126.2 351.5 123.9Q350.5 121.5 350.5 119.0Q350.4 116.5 351.3 114.1Q352.1 111.8 353.6 109.9Q355.1 108.0 356.9 106.5Q358.7 105.1 360.4 104.0Q362.1 102.9 363.7 102.0Q365.3 101.0 367.0 100.2Q368.7 99.3 370.5 98.5Q372.3 97.7 374.4 96.9Q376.4 96.0 378.8 95.6Q381.2 95.2 383.7 95.6Q386.1 96.0 388.3 97.2Q390.5 98.4 392.2 100.3Q393.9 102.2 395.4 104.3Q396.8 106.4 397.6 108.9Q398.4 111.3 398.4 113.9Z","c":[374.9,116.6],"f":[36.7,48.6],"t":[0.495,0.869]},"35":{"a":[0,295,115,109],"r":[335.0,485.3,47.7,45.2],"o":"M381.0 506.0Q381.8 508.2 381.8 510.7Q381.7 513.2 380.8 515.4Q379.8 517.7 378.8 519.9Q377.7 522.1 376.1 524.0Q374.4 525.8 372.3 527.1Q370.2 528.4 367.9 529.0Q365.5 529.6 363.2 529.3Q360.8 529.1 358.6 528.7Q356.5 528.3 354.5 527.5Q352.6 526.8 350.9 525.7Q349.2 524.6 347.4 523.6Q345.7 522.6 343.9 521.4Q342.1 520.2 340.5 518.6Q338.9 517.0 337.6 515.0Q336.3 513.0 336.1 510.6Q336.0 508.2 336.3 505.9Q336.7 503.6 337.8 501.5Q338.9 499.5 339.9 497.4Q341.0 495.4 342.3 493.6Q343.7 491.7 345.5 490.2Q347.3 488.6 349.4 487.7Q351.6 486.7 353.9 486.4Q356.3 486.2 358.5 487.0Q360.7 487.8 362.7 488.8Q364.6 489.9 366.4 490.8Q368.1 491.7 369.8 492.9Q371.4 494.0 373.0 495.3Q374.7 496.5 376.0 498.2Q377.4 499.9 378.7 501.8Q380.1 503.7 381.0 506.0Z","c":[359.4,509],"f":[38.3,45.2],"t":[0.523,-0.853]},"45":{"a":[117,295,116,109],"r":[88.8,485.3,48.2,45.2],"o":"M135.4 505.9Q136.1 508.2 135.6 510.6Q135.2 513.0 134.0 515.1Q132.7 517.2 131.1 518.8Q129.4 520.4 127.7 521.8Q126.0 523.1 124.1 524.0Q122.3 525.0 120.5 525.9Q118.7 526.8 116.7 527.5Q114.7 528.3 112.6 528.9Q110.4 529.5 108.1 529.5Q105.7 529.6 103.4 529.0Q101.0 528.4 99.1 527.0Q97.1 525.5 95.5 523.7Q94.0 521.8 92.8 519.7Q91.6 517.6 90.8 515.3Q90.1 513.0 90.2 510.6Q90.2 508.2 90.9 506.0Q91.5 503.8 92.7 501.8Q93.9 499.9 95.4 498.3Q96.9 496.8 98.5 495.6Q100.1 494.4 101.7 493.2Q103.3 492.1 105.0 491.0Q106.7 489.9 108.6 488.9Q110.5 487.8 112.7 487.2Q114.9 486.6 117.3 486.6Q119.7 486.5 121.9 487.5Q124.1 488.5 125.9 490.0Q127.8 491.4 129.2 493.3Q130.6 495.2 131.9 497.2Q133.1 499.1 133.9 501.3Q134.8 503.5 135.4 505.9Z","c":[112.6,509],"f":[38.3,45.2],"t":[0.523,0.853]},"34":{"a":[235,295,110,108],"r":[313.4,516.4,45.7,44.8],"o":"M357.1 536.9Q357.6 539.0 357.7 541.3Q357.8 543.6 357.1 545.8Q356.4 548.0 355.1 549.8Q353.7 551.7 352.2 553.4Q350.7 555.1 349.0 556.6Q347.4 558.2 345.2 559.1Q343.1 559.9 340.8 560.1Q338.5 560.3 336.3 559.7Q334.2 559.0 332.2 558.2Q330.3 557.4 328.6 556.4Q326.8 555.4 325.3 554.1Q323.8 552.9 322.2 551.6Q320.7 550.4 319.2 548.8Q317.7 547.3 316.6 545.3Q315.6 543.4 314.9 541.2Q314.3 539.0 314.7 536.8Q315.2 534.5 316.2 532.5Q317.3 530.6 318.6 528.8Q319.8 527.1 321.2 525.5Q322.7 523.9 324.2 522.3Q325.7 520.7 327.7 519.7Q329.7 518.7 331.9 518.2Q334.0 517.7 336.2 518.0Q338.5 518.2 340.4 519.2Q342.4 520.3 344.0 521.5Q345.7 522.7 347.2 524.0Q348.6 525.3 350.3 526.5Q351.9 527.7 353.2 529.3Q354.5 530.9 355.5 532.8Q356.6 534.7 357.1 536.9Z","c":[336.9,539.7],"f":[37.8,42.2],"t":[0.641,-0.768]},"44":{"a":[347,295,110,108],"r":[112.5,516.4,45.7,44.8],"o":"M156.8 536.7Q157.2 539.0 156.8 541.3Q156.4 543.5 155.2 545.5Q154.0 547.5 152.3 548.9Q150.7 550.4 149.2 551.7Q147.7 553.1 146.2 554.4Q144.7 555.7 142.9 556.8Q141.1 557.8 139.2 558.6Q137.2 559.5 135.0 559.9Q132.8 560.3 130.5 560.1Q128.2 559.9 126.2 558.9Q124.1 557.9 122.4 556.4Q120.7 554.9 119.1 553.3Q117.6 551.7 116.5 549.7Q115.5 547.7 114.7 545.6Q113.9 543.5 113.9 541.3Q113.9 539.0 114.5 536.9Q115.1 534.8 116.2 532.9Q117.2 531.1 118.6 529.6Q120.1 528.2 121.4 526.7Q122.7 525.3 124.1 524.0Q125.6 522.7 127.3 521.5Q128.9 520.3 130.9 519.2Q132.8 518.2 135.1 517.8Q137.3 517.3 139.5 518.0Q141.6 518.7 143.6 519.7Q145.6 520.7 147.3 522.1Q148.9 523.6 150.4 525.2Q151.8 526.8 153.1 528.6Q154.4 530.4 155.4 532.4Q156.4 534.5 156.8 536.7Z","c":[135.1,539.7],"f":[37.8,42.2],"t":[0.641,0.768]},"33":{"a":[459,295,98,102],"r":[280.6,532.2,40.7,42.3],"o":"M320.0 551.3Q320.3 553.4 320.2 555.5Q320.0 557.6 319.6 559.6Q319.1 561.7 318.3 563.8Q317.5 565.8 316.1 567.5Q314.7 569.3 312.8 570.6Q311.0 571.9 308.9 572.5Q306.8 573.1 304.6 573.4Q302.5 573.6 300.4 573.4Q298.3 573.2 296.3 572.6Q294.3 571.9 292.5 571.1Q290.6 570.3 289.1 568.8Q287.7 567.4 286.7 565.7Q285.7 564.0 285.1 562.2Q284.4 560.5 283.9 558.7Q283.3 557.0 282.8 555.2Q282.3 553.4 282.2 551.4Q282.1 549.5 282.0 547.3Q282.0 545.2 282.3 542.9Q282.7 540.6 284.1 538.7Q285.5 536.9 287.4 535.6Q289.3 534.3 291.5 533.7Q293.7 533.0 296.0 533.3Q298.3 533.6 300.3 534.4Q302.3 535.2 304.0 536.0Q305.7 536.8 307.4 537.4Q309.2 538.1 310.7 539.1Q312.3 540.1 313.7 541.4Q315.1 542.6 316.6 544.1Q318.0 545.5 318.8 547.4Q319.6 549.3 320.0 551.3Z","c":[300.3,553.4],"f":[37,43.8],"t":[0.788,-0.615]},"43":{"a":[559,295,98,102],"r":[150.3,532.2,40.7,42.3],"o":"M189.4 551.4Q189.2 553.4 188.8 555.2Q188.4 557.1 187.8 558.8Q187.1 560.5 186.5 562.4Q185.9 564.2 184.8 565.8Q183.6 567.4 182.2 568.8Q180.7 570.3 178.9 571.3Q177.1 572.3 175.1 573.0Q173.1 573.6 171.0 573.6Q168.8 573.6 166.7 573.4Q164.6 573.1 162.4 572.5Q160.3 571.9 158.5 570.5Q156.8 569.1 155.4 567.4Q154.0 565.7 153.2 563.7Q152.4 561.6 152.0 559.6Q151.7 557.5 151.5 555.4Q151.3 553.4 151.7 551.4Q152.1 549.4 153.1 547.6Q154.1 545.9 155.1 544.2Q156.2 542.6 157.8 541.6Q159.4 540.6 160.9 539.5Q162.4 538.4 164.0 537.6Q165.6 536.8 167.3 536.0Q169.1 535.2 171.0 534.6Q173.0 534.0 175.3 533.5Q177.6 533.0 179.9 533.5Q182.2 534.0 184.1 535.3Q186.0 536.7 187.4 538.6Q188.8 540.4 189.5 542.6Q190.1 544.8 189.9 547.1Q189.7 549.4 189.4 551.4Z","c":[171.7,553.4],"f":[37,43.8],"t":[0.788,0.615]},"12":{"a":[659,295,93,98],"r":[159.8,23.7,38.6,40.7],"o":"M196.6 41.8Q196.6 43.5 196.8 45.3Q197.1 47.0 197.1 48.9Q197.1 50.9 196.7 52.9Q196.3 54.9 195.4 56.9Q194.5 58.9 192.9 60.4Q191.2 61.8 189.1 62.4Q187.0 63.0 184.8 63.0Q182.7 62.9 180.7 62.1Q178.8 61.3 177.1 60.3Q175.5 59.3 174.1 58.2Q172.7 57.2 171.3 56.4Q169.8 55.5 168.6 54.3Q167.4 53.1 166.0 51.9Q164.7 50.6 163.3 49.0Q162.0 47.5 161.3 45.5Q160.7 43.5 161.1 41.5Q161.5 39.4 162.6 37.7Q163.6 35.9 165.0 34.6Q166.5 33.3 167.7 31.9Q169.0 30.5 170.4 29.5Q171.9 28.4 173.6 27.8Q175.3 27.1 177.1 26.6Q178.8 26.2 180.7 25.5Q182.6 24.9 184.6 24.9Q186.7 24.9 188.7 25.4Q190.8 25.9 192.2 27.5Q193.6 29.2 194.3 31.1Q195.1 33.0 195.4 34.9Q195.8 36.8 196.2 38.4Q196.7 40.1 196.6 41.8Z","c":[181.6,44.9],"f":[36.7,38.1],"t":[0.87,-0.494]},"22":{"a":[754,295,93,98],"r":[273.6,23.7,38.6,40.7],"o":"M310.5 41.5Q310.9 43.5 310.3 45.6Q309.7 47.6 308.4 49.2Q307.1 50.9 305.6 52.1Q304.2 53.4 302.8 54.5Q301.4 55.6 300.0 56.6Q298.7 57.5 297.3 58.6Q295.8 59.7 294.2 60.7Q292.5 61.7 290.5 62.3Q288.5 62.9 286.4 63.0Q284.2 63.1 282.3 62.2Q280.3 61.3 278.6 60.0Q277.0 58.6 276.1 56.6Q275.3 54.6 274.9 52.7Q274.5 50.7 274.5 48.8Q274.5 46.9 274.8 45.2Q275.0 43.5 275.2 41.9Q275.4 40.3 275.6 38.6Q275.8 36.9 276.2 35.2Q276.6 33.4 277.3 31.4Q277.9 29.5 279.3 27.9Q280.6 26.3 282.6 25.6Q284.5 25.0 286.6 25.0Q288.6 24.9 290.5 25.4Q292.4 25.8 294.2 26.4Q296.0 26.9 297.7 27.6Q299.4 28.2 300.9 29.3Q302.4 30.4 303.7 31.7Q305.0 33.0 306.5 34.4Q308.0 35.8 309.0 37.6Q310.1 39.4 310.5 41.5Z","c":[290.4,44.9],"f":[36.7,38.1],"t":[0.87,0.494]},"32":{"a":[849,295,81,92],"r":[259.5,551.3,33.6,38.2],"o":"M291.5 569.2Q292.1 571.0 291.9 572.8Q291.7 574.6 291.3 576.4Q291.0 578.2 289.8 579.7Q288.6 581.1 287.5 582.5Q286.3 583.9 284.8 585.0Q283.4 586.1 281.7 586.9Q280.1 587.8 278.3 588.1Q276.5 588.5 274.7 588.3Q272.8 588.1 271.0 587.9Q269.2 587.8 267.6 586.9Q265.9 586.1 264.6 584.8Q263.3 583.6 262.4 582.1Q261.6 580.5 261.2 578.8Q260.8 577.1 260.6 575.6Q260.4 574.0 260.4 572.5Q260.3 571.0 260.4 569.5Q260.4 568.0 260.6 566.4Q260.8 564.8 261.0 563.0Q261.2 561.2 261.8 559.3Q262.4 557.4 263.8 556.0Q265.2 554.6 267.0 553.8Q268.8 553.0 270.8 552.8Q272.7 552.6 274.6 553.1Q276.5 553.6 278.0 554.8Q279.5 556.0 280.8 557.0Q282.1 558.0 283.3 559.0Q284.5 560.0 285.5 561.2Q286.4 562.4 287.6 563.5Q288.9 564.6 289.9 566.1Q290.9 567.5 291.5 569.2Z","c":[274.7,570.6],"f":[32.4,36.5],"t":[0.921,-0.39]},"42":{"a":[932,295,82,92],"r":[178.5,551.3,34.0,38.2],"o":"M211.6 569.4Q211.6 571.0 211.4 572.5Q211.3 574.1 211.2 575.7Q211.1 577.4 210.6 579.0Q210.1 580.7 209.3 582.4Q208.5 584.1 207.0 585.2Q205.6 586.4 203.9 587.1Q202.1 587.7 200.3 587.9Q198.5 588.1 196.6 588.3Q194.8 588.5 193.1 587.9Q191.3 587.3 189.6 586.7Q187.9 586.1 186.6 584.8Q185.3 583.6 184.0 582.3Q182.7 581.1 181.7 579.6Q180.7 578.0 180.3 576.3Q179.8 574.5 179.6 572.7Q179.4 571.0 180.0 569.3Q180.6 567.5 181.9 566.3Q183.2 565.0 184.1 563.7Q185.1 562.5 186.1 561.5Q187.2 560.5 188.3 559.4Q189.4 558.4 190.6 557.3Q191.9 556.1 193.4 555.0Q194.9 553.8 196.7 553.2Q198.6 552.6 200.6 552.7Q202.6 552.8 204.4 553.5Q206.3 554.2 207.7 555.7Q209.0 557.2 209.7 559.1Q210.4 561.0 210.8 562.7Q211.3 564.5 211.5 566.1Q211.7 567.8 211.6 569.4Z","c":[197.3,570.6],"f":[32.4,36.5],"t":[0.921,0.39]},"31":{"a":[1016,295,75,89],"r":[233.7,559.2,31.1,36.9],"o":"M262.4 577.2Q263.0 578.6 263.3 580.2Q263.5 581.8 263.5 583.5Q263.5 585.3 262.7 586.8Q261.9 588.4 260.8 589.7Q259.7 591.1 258.2 591.9Q256.6 592.6 255.1 593.5Q253.6 594.4 251.9 594.8Q250.2 595.1 248.5 594.9Q246.8 594.7 245.1 594.4Q243.5 594.0 241.9 593.3Q240.4 592.6 239.0 591.6Q237.6 590.6 236.8 589.2Q235.9 587.8 235.5 586.2Q235.0 584.6 235.0 583.0Q235.1 581.5 235.2 580.0Q235.4 578.6 235.6 577.3Q235.9 575.9 236.2 574.6Q236.5 573.3 236.9 571.9Q237.2 570.4 237.8 568.9Q238.3 567.4 239.2 565.6Q240.0 563.9 241.4 562.7Q242.9 561.4 244.7 560.7Q246.5 560.0 248.5 560.2Q250.4 560.4 252.0 561.6Q253.6 562.8 254.8 564.2Q256.1 565.5 256.9 566.9Q257.8 568.3 258.6 569.5Q259.4 570.7 260.0 571.9Q260.6 573.2 261.2 574.5Q261.9 575.8 262.4 577.2Z","c":[248.8,578.1],"f":[29.2,35.1],"t":[0.991,-0.13]},"41":{"a":[1093,295,75,89],"r":[206.7,559.2,31.1,36.9],"o":"M236.1 577.2Q236.5 578.5 236.8 580.0Q237.0 581.5 236.9 583.2Q236.9 584.8 236.3 586.3Q235.8 587.9 234.9 589.5Q234.1 591.0 232.6 592.0Q231.1 592.9 229.5 593.5Q227.9 594.1 226.2 594.7Q224.6 595.2 222.8 595.2Q221.1 595.2 219.4 594.8Q217.7 594.3 216.2 593.5Q214.6 592.7 213.2 591.7Q211.9 590.7 210.7 589.4Q209.6 588.2 208.8 586.6Q208.0 585.1 208.0 583.4Q208.0 581.7 208.5 580.1Q208.9 578.5 209.5 577.2Q210.0 575.8 210.6 574.6Q211.1 573.3 211.7 572.1Q212.2 570.8 213.0 569.6Q213.7 568.3 214.6 567.1Q215.5 565.8 216.6 564.3Q217.8 562.9 219.3 561.8Q220.9 560.6 222.8 560.4Q224.8 560.2 226.6 560.6Q228.5 561.0 229.9 562.4Q231.3 563.8 232.3 565.4Q233.2 567.0 233.8 568.5Q234.4 570.1 234.9 571.5Q235.3 573.0 235.5 574.4Q235.6 575.8 236.1 577.2Z","c":[223.2,578.1],"f":[29.2,35.1],"t":[0.991,0.13]}}}};
  const ARQ = (v, q) => "assets/orto/" + v + "-" + q + ".webp";
  if (typeof Image !== "undefined") for (const v of ["frente", "cima"]) for (const q of ["gengiva", "dentes"]) { const i = new Image(); i.src = ARQ(v, q); ARQ[v + q] = i; } // guardadas para não piscar ao redesenhar
  const gengiva = (v) => S("image", { href: ARQ(v, "gengiva"), x: 0, y: 0, width: ARTE[v].w, height: ARTE[v].h, class: "dc-foto" });
  function foto(g, v, d) { // o dente e o contorno por cima (toque, escolha, extração)
    const A = ARTE[v], t = A.d[d], [x, y, width, height] = t.r, s = S("svg", { x, y, width, height, viewBox: t.a.join(" "), preserveAspectRatio: "none", class: "dc-foto" });
    s.appendChild(S("image", { href: ARQ(v, "dentes"), x: 0, y: 0, width: A.W, height: A.H })); g.append(s, S("path", { d: t.o, class: "dc-cont" }));
  }
  const P = {}; // vista de cima: centro, direção da arcada (t) e para fora (n)
  for (const l of [SUP, INF]) l.forEach((d, i) => { const { c: [x, y], t: [tx, ty] } = ARTE.cima.d[d], k = l === SUP ? 1 : -1; P[d] = { d, x, y, i, tx, ty, nx: k * ty, ny: -k * tx, ang: Math.atan2(ty, tx) * 180 / Math.PI }; });
  const med = (d) => ARTE.cima.d[d].f, VB_C = [-20, -20, ARTE.cima.w + 40, ARTE.cima.h + 40], MX = ARTE.cima.w / 2;
  const numCima = (g, d, cl) => { const p = P[d], o = med(d)[1] / 2 + 12; g.appendChild(S("text", { x: (p.x - p.nx * o).toFixed(1), y: (p.y - p.ny * o).toFixed(1), "text-anchor": "middle", "dominant-baseline": "central", class: "dc-num" + (cl || "") })).textContent = d; };
  const rotulos = (svg) => { for (const [d, t] of [["16", "Superior"], ["46", "Inferior"]]) svg.appendChild(S("text", { x: MX, y: P[d].y, "text-anchor": "middle", class: "dc-lbl" })).textContent = t; };
  const METAL = '<linearGradient id="dcMet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F6F8"/><stop offset=".45" stop-color="#B9C1C9"/><stop offset=".55" stop-color="#98A2AC"/><stop offset="1" stop-color="#D5DBE0"/></linearGradient>';
  const DEFS_F = '<marker id="dcSeta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#2F6BD8"/></marker>' + METAL; 
  const DEFS = METAL + '<filter id="dcSomb" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.6" flood-color="#2B4A52" flood-opacity=".16"/></filter>';

  // ------------------------------------------------------------ boca de frente dos desenhos de tratamento (dente-svg.js, R8.87).
  // Dentes com contorno próprio de frente (incisivo de borda reta e cantos redondos, canino pontudo, pré-molar com uma cúspide,
  // molar com duas), perspectiva (diminuem para trás), curva do sorriso, trespasse (os de cima cobrem um pouco os de baixo),
  const FW = 680, FH = 340, CX = FW / 2, MID = 168, CURVA = 0.00034;
  const VW_S = [56, 43, 37, 31, 27, 28, 20, 13], VW_I = [36, 37, 35, 31, 28, 30, 22, 15]; // largura aparente de frente (1 = central … 8 = siso)
  const HC_S = [80, 67, 74, 58, 53, 48, 40, 32], HC_I = [50, 51, 60, 54, 50, 46, 40, 32]; // altura da coroa
  const TRESP = [6, 6, 5, 3, 2, 2, 1, 1]; // quanto a borda passa do meio (os de cima descem, os de baixo sobem)
  let LAY = null;
  function layFrente() { // posição de cada dente na vista de frente (calculada uma vez)
    if (LAY) return LAY; LAY = {};
    for (const sup of [true, false]) {
      const VW = sup ? VW_S : VW_I, HC = sup ? HC_S : HC_I; let acc = 0;
      for (let n = 1; n <= 8; n++) {
        const X = acc + VW[n - 1] / 2; acc += VW[n - 1] + 1;
        for (const lado of [-1, 1]) {
          const q = sup ? (lado < 0 ? 1 : 2) : (lado < 0 ? 4 : 3), d = String(q) + n;
          const occ = (sup ? MID + TRESP[n - 1] : MID - TRESP[n - 1]) - CURVA * X * X, ch = HC[n - 1];
          LAY[d] = { d, n, sup, lado, x: CX + lado * X, occ, vw: VW[n - 1], ch, sy: ch / 70, cerv: sup ? occ - ch : occ + ch, i: (sup ? SUP : INF).indexOf(d) };
        }
      }
    }
    return LAY;
  }
  function coroaF(n, w, h, mes) { // contorno da coroa de frente; y = 0 na borda (incisal/oclusal), y = -h no colo; mes = lado da mesial
    const W = w / 2, c = W * (n <= 2 ? 0.7 : n === 3 ? 0.66 : n <= 5 ? 0.72 : 0.8), f = (v) => v.toFixed(1);
    let borda;
    if (n <= 2) { // incisivo: borda reta, canto mesial mais vivo, distal mais redondo
      const rm = W * (n === 1 ? 0.16 : 0.24), rd = W * (n === 1 ? 0.34 : 0.48), rl = mes < 0 ? rm : rd, rr = mes < 0 ? rd : rm;
      borda = `L ${f(-W)} ${f(-rl)} Q ${f(-W)} 0 ${f(-W + rl)} 0 L ${f(W - rr)} 0 Q ${f(W)} 0 ${f(W)} ${f(-rr)}`;
    } else if (n === 3) { // canino: ponta
      const tx = mes * W * 0.08;
      borda = `L ${f(-W)} ${f(-h * 0.3)} Q ${f(-W * 0.9)} ${f(-h * 0.17)} ${f(-W * 0.5)} ${f(-h * 0.1)} Q ${f(tx - W * 0.12)} ${f(-h * 0.01)} ${f(tx)} 0 Q ${f(tx + W * 0.12)} ${f(-h * 0.01)} ${f(W * 0.5)} ${f(-h * 0.1)} Q ${f(W * 0.9)} ${f(-h * 0.17)} ${f(W)} ${f(-h * 0.3)}`;
    } else if (n <= 5) { // pré-molar: uma cúspide mais baixa
      borda = `L ${f(-W)} ${f(-h * 0.26)} Q ${f(-W * 0.86)} ${f(-h * 0.1)} ${f(-W * 0.4)} ${f(-h * 0.05)} Q 0 ${f(h * 0.01)} ${f(W * 0.4)} ${f(-h * 0.05)} Q ${f(W * 0.86)} ${f(-h * 0.1)} ${f(W)} ${f(-h * 0.26)}`;
    } else { // molar: duas cúspides vestibulares
      borda = `L ${f(-W)} ${f(-h * 0.24)} Q ${f(-W)} ${f(-h * 0.03)} ${f(-W * 0.5)} ${f(-h * 0.01)} Q ${f(-W * 0.12)} 0 0 ${f(-h * 0.07)} Q ${f(W * 0.12)} 0 ${f(W * 0.5)} ${f(-h * 0.01)} Q ${f(W)} ${f(-h * 0.03)} ${f(W)} ${f(-h * 0.24)}`;
    }
    // colo: um pouco mais estreito, com a junção curva para cima (fica sob a gengiva)
    return `M ${f(-c)} ${f(-h)} C ${f(-c - (W - c) * 0.5)} ${f(-h * 0.92)} ${f(-W)} ${f(-h * 0.66)} ${f(-W)} ${f(-h * 0.36)} ${borda} L ${f(W)} ${f(-h * 0.36)} C ${f(W)} ${f(-h * 0.66)} ${f(c + (W - c) * 0.5)} ${f(-h * 0.92)} ${f(c)} ${f(-h)} Q 0 ${f(-h - 7)} ${f(-c)} ${f(-h)} Z`;
  }
  function pontoFrente(d) { // centro da face vestibular (onde vai o bráquete), já no desenho de frente
    const t = ARTE.frente.d[d], sup = SUP.includes(d); return { x: t.p[0], y: t.p[1], sup, ch: t.r[3], vw: t.r[2], kx: Math.max(0.6, t.kx) };
  }
  // R8.98: cores das ligaduras elásticas (trocadas a cada manutenção) e dos elásticos intermaxilares
  const CORES = [["#C9CFD2", "Transparente"], ["#8C979C", "Cinza"], ["#2E7BD6", "Azul"], ["#7BC4F0", "Azul-claro"], ["#E46FA8", "Rosa"], ["#8E5CC8", "Roxo"], ["#2EAD6B", "Verde"], ["#D8453B", "Vermelho"], ["#F2C230", "Amarelo"], ["#F08A2C", "Laranja"], ["#2B2F33", "Preto"], ["#FFFFFF", "Branco"]];
  const TIPOS = [["fixo", "Fixo"], ["movel", "Removível"], ["alinh", "Alinhador"]];
  const SO_FIXO = new Set(["braq", "banda", "corr", "mola", "ligd"]), SO_MOVEL = new Set(["placa", "arco", "adams", "molad", "exp"]);
  /** R9.55: partes do aparelho removível, cada uma onde o doutor escolher. Começa com placa até o 1º molar, arco de canino a canino e grampos nos 1ºs molares. */
  function partesMovel(st) {
    if (st.mov) return st.mov; const m = { placa: {}, arco: { sup: ["13", "23"], inf: ["43", "33"] }, adams: { 16: true, 26: true, 36: true, 46: true }, molad: {}, exp: {} };
    for (const d of [...SUP, ...INF]) if (Number(d[1]) <= 6) m.placa[d] = true; return m;
  }
  const faixaArco = (lista, par) => { if (!par) return []; const i = lista.indexOf(par[0]), j = lista.indexOf(par[1]); return lista.slice(Math.min(i, j), Math.max(i, j) + 1); };
  function bocaOrto(box, orto, onCh, opts) {
    const st = orto.boca = orto.boca || { ap: {}, lig: [], seta: {} };
    st.ap = st.ap || {}; st.lig = st.lig || []; st.seta = st.seta || {}; st.ext = st.ext || {}; st.prov = st.prov || {}; st.ligd = st.ligd || {}; st.tipo = st.tipo || "fixo";
    const extraidos = new Set((opts && opts.extraidos) || []), IMP = new Set((opts && opts.implantes) || []), SAI = new Set((opts && opts.vaiSair) || []); // R9.55: já saíram da boca · implante feito · extração ainda no plano
    const ausente = (d) => (d in st.ext ? !!st.ext[d] : extraidos.has(d)) && !st.prov[d];
    const temAc = (d) => !ausente(d) && (st.ap[d] || (st.prov[d] && "braq"));
    // desfazer: guarda como estava antes de cada mudança
    const retrato = () => JSON.stringify({ st, ex: [...extraidos].sort() }), hist = []; let antes = retrato();
    const salva = onCh; onCh = () => { hist.push(antes); if (hist.length > 60) hist.shift(); antes = retrato(); salva(); };
    let ferr = null, aberto = false, pend = null, tam = TAM[1], corEl = "#C9738F", corLig = "", arcBr = "as2", vista = "frente";
    st.fut = st.fut || {}; let verFut = false; // R9.06: "ver o futuro": o dente vai para o lugar escolhido (ex.: 16 no espaço do 15)
    // R9.87: abre sempre de frente, sem lembrar a última vista (pedido do dono)
    if (!root.SMOdontoDesenho) vista = "cima";
    const wrap = document.createElement("div"); wrap.className = "dc-wrap";
    const bar = document.createElement("div"); bar.className = "dc-bar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Ferramentas da ortodontia");
    const svg = S("svg", { class: "dc-svg", role: "group" });
    const topo = document.createElement("div"); topo.className = "dc-topo2";
    const seg = document.createElement("div"); seg.className = "cl-seg dc-vista"; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Como ver a boca");
    for (const [k, t] of [["frente", "De frente"], ["cima", "De cima"]]) {
      const b = document.createElement("button"); b.type = "button"; b.dataset.v = k; b.textContent = t;
      b.onclick = () => { vista = k; desenhar(); };
      if (k === "frente" && !root.SMOdontoDesenho) b.disabled = true;
      seg.appendChild(b);
    }
    const tipo = document.createElement("div"); tipo.className = "cl-seg dc-vista dc-tipo"; tipo.setAttribute("role", "group"); tipo.setAttribute("aria-label", "Tipo de aparelho");
    for (const [k, t] of TIPOS) { const b = document.createElement("button"); b.type = "button"; b.dataset.t = k; b.textContent = t; b.onclick = () => { if (st.tipo === k) return; st.tipo = k; if (k !== "fixo" && SO_FIXO.has(ferr)) ferr = null; if (k === "movel" && !ferr) ferr = "placa"; aberto = false; pend = null; onCh(); desenhar(); }; tipo.appendChild(b); }
    const desf = document.createElement("button"); desf.type = "button"; desf.className = "dc-desf"; desf.dataset.tip = "Desfazer"; desf.setAttribute("aria-label", "Desfazer a última mudança"); desf.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5M4 9h10.500a5.500 5.500 0 0 1 0 11H11"/></svg>';
    desf.onclick = () => { const s = hist.pop(); if (!s) return; const v = JSON.parse(s), ex = new Set(v.ex); for (const k of Object.keys(st)) delete st[k]; Object.assign(st, v.st); for (const d of [...SUP, ...INF]) if (ex.has(d) !== extraidos.has(d)) { ex.has(d) ? extraidos.add(d) : extraidos.delete(d); if (opts && opts.aoAusente) opts.aoAusente(d, ex.has(d)); } antes = s; pend = null; salva(); desenhar(); };
    const bFut = document.createElement("button"); bFut.type = "button"; bFut.className = "dc-tool dc-fut-b"; bFut.onclick = () => { verFut = !verFut; desenhar(); };
    // R9.15: "+" antes de De frente/De cima; as ferramentas só aparecem ao tocar nele (ganha tela)
    const add = document.createElement("div"); add.className = "im-add dc-add";
    const fab = document.createElement("button"); fab.type = "button"; fab.className = "im-fab"; fab.title = "Adicionar"; fab.setAttribute("aria-label", "Adicionar");
    fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    fab.onclick = () => { aberto = !aberto; pend = null; desenhar(); };
    const modo = document.createElement("div"); modo.className = "im-modo"; modo.hidden = true;
    const modoNm = document.createElement("b"), ok = document.createElement("button"); ok.type = "button"; ok.className = "im-ok"; ok.textContent = "Pronto";
    ok.onclick = () => { ferr = null; pend = null; desenhar(); };
    const bFora = document.createElement("button"); bFora.type = "button"; bFora.className = "im-fora"; bFora.dataset.tip = "Dentes que o paciente não tem"; bFora.setAttribute("aria-label", bFora.dataset.tip); // R9.32: ao lado do "+", em todas as telas
    bFora.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (root.SMClin ? root.SMClin.DENTE_FORA : "") + "</svg>";
    bFora.onclick = () => { ferr = ferr === "fora" ? null : "fora"; pend = null; aberto = false; desenhar(); };
    modo.append(modoNm, ok); add.append(fab, bFora, modo);
    const linT = document.createElement("div"); linT.className = "dc-tl"; linT.append(tipo, desf); // R9.59: desfazer ao lado do Alinhador, sem ocupar uma linha
    topo.append(add, seg, linT, bFut);
    const dica = document.createElement("div"); dica.className = "dc-dica"; dica.setAttribute("aria-live", "polite");
    const resumo = document.createElement("div"); resumo.className = "dc-resumo";
    for (const k of Object.keys(ROT)) {
      const b = document.createElement("button"); b.type = "button"; b.className = "dc-tool" + (k === ferr ? " on" : ""); b.dataset.k = k; b.textContent = ROT[k];
      b.onclick = () => { ferr = k; pend = null; aberto = false; desenhar(); };
      bar.appendChild(b);
    }
    const rapido = (t, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "dc-tool ghost"; b.dataset.fixo = "1"; b.textContent = t; b.onclick = () => { fn(); aberto = false; onCh(); desenhar(); }; bar.appendChild(b); };
    rapido("Bráquetes de 5 a 5", () => { for (const d of [...SUP, ...INF]) if (Number(d[1]) <= 5 && !ausente(d)) st.ap[d] = "braq"; });
    rapido("Bandas nos 1ºs molares", () => { for (const d of ["16", "26", "36", "46"]) if (!ausente(d)) st.ap[d] = "banda"; });
    const sub = document.createElement("div"); sub.className = "dc-sub"; sub.setAttribute("role", "group"); sub.setAttribute("aria-label", "Opções da ferramenta");
    const PRONTOS = [
      ["Classe I", "do canino ao 1º molar da mesma arcada, dos dois lados", [["13", "16"], ["23", "26"], ["33", "36"], ["43", "46"]]],
      ["Classe II", "do canino de cima ao 1º molar de baixo, dos dois lados", [["13", "46"], ["23", "36"]]],
      ["Classe III", "do canino de baixo ao 1º molar de cima, dos dois lados", [["43", "16"], ["33", "26"]]],
      ["Vertical", "canino de cima com o de baixo", [["13", "43"], ["23", "33"]]],
      ["Triangular", "canino de cima, canino e 1º pré de baixo", [["13", "43"], ["43", "44"], ["44", "13"], ["23", "33"], ["33", "34"], ["34", "23"]]],
      ["Intercuspidação", "zigue-zague entre caninos e pré-molares de cima e de baixo, para assentar a mordida", [["13", "43"], ["43", "14"], ["14", "44"], ["44", "15"], ["15", "45"], ["23", "33"], ["33", "24"], ["24", "34"], ["34", "25"], ["25", "35"]]],
    ];
    const tem = (t, a, b) => st.lig.some((l) => l.t === t && ((l.de === a && l.para === b) || (l.de === b && l.para === a)));
    const nomeLig = (l) => (l.t === "elast" ? "Elástico" : l.t === "mola" ? "Mola" : "Corrente") + " " + l.de + "→" + l.para;
    function opcoes() {
      sub.textContent = ""; sub.hidden = aberto || !(["braq", "elast", "mola", "corr", "apagar"].includes(ferr) || SO_MOVEL.has(ferr));
      if (sub.hidden) return;
      let gr = sub; const add = (txt, cls, tit, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "dc-op" + (cls ? " " + cls : ""); b.textContent = txt; if (tit) b.title = tit; b.onclick = fn; gr.appendChild(b); return b; };
      const rot = (t) => { gr = document.createElement("div"); gr.className = "dc-gl"; const e = document.createElement("span"); e.className = "dc-op-r"; e.textContent = t; gr.appendChild(e); sub.appendChild(gr); };
      const onde = () => { rot("Onde"); gr.classList.add("seg"); for (const [k, t] of [["as2", "As duas"], ["sup", "Em cima"], ["inf", "Embaixo"]]) add(t, k === arcBr ? "on" : "", "", () => { arcBr = k; opcoes(); }).setAttribute("aria-pressed", String(k === arcBr)); };
      // R9.00: um círculo colorido só; as cores mais usadas (e "Outra cor") aparecem ao tocar nele
      const cores = (atual, fn, rotulo, semCor) => {
        rot(rotulo);
        const nome = (CORES.find(([c]) => c === atual) || [0, atual ? "Outra cor" : semCor])[1];
        const ch = add("", "chroma", rotulo + ": " + nome, () => { const p = sub.querySelector(".dc-pal"); if (p) { p.remove(); ch.setAttribute("aria-expanded", "false"); return; } abrir(); });
        ch.style.setProperty("--c", atual || "transparent"); ch.setAttribute("aria-haspopup", "true"); ch.setAttribute("aria-expanded", "false"); ch.setAttribute("aria-label", rotulo + ": " + nome);
        const nm = document.createElement("span"); nm.className = "dc-op-r dc-cor-nm"; nm.textContent = nome; gr.appendChild(nm);
        const abrir = () => {
          const pal = document.createElement("div"); pal.className = "dc-pal"; pal.setAttribute("role", "group"); pal.setAttribute("aria-label", rotulo);
          const lista = semCor ? [["", semCor], ...CORES] : CORES;
          for (const [c, n] of lista) { const b = document.createElement("button"); b.type = "button"; b.className = "dc-op cor" + (c === atual ? " on" : "") + (c ? "" : " sem"); b.title = n; b.setAttribute("aria-label", n); b.setAttribute("aria-pressed", String(c === atual)); b.style.setProperty("--c", c || "transparent"); b.onclick = () => fn(c); pal.appendChild(b); }
          const lb = document.createElement("label"); lb.className = "dc-op cor livre"; lb.title = "Outra cor"; const inp = document.createElement("input"); inp.type = "color"; inp.value = atual || "#2E7BD6"; inp.setAttribute("aria-label", "Outra cor"); inp.onchange = () => fn(inp.value); lb.appendChild(inp); pal.appendChild(lb);
          nm.after(pal); ch.setAttribute("aria-expanded", "true");
        };
      };
      if (ferr === "elast") {
        rot("Força");
        for (const t of TAM) { const b = add(t, t === tam ? "on" : "", "Elástico " + t, () => { tam = t; opcoes(); }); b.setAttribute("aria-pressed", String(t === tam)); }
        cores(corEl, (c) => { corEl = c; opcoes(); }, "Cor");
        rot("Prontos");
        for (const [nm, tit, pares] of PRONTOS) add(nm, "pronto", nm + ": " + tit, () => { for (const [a, b] of pares) if (!tem("elast", a, b) && !ausente(a) && !ausente(b)) st.lig.push({ t: "elast", de: a, para: b, tam, cor: corEl }); pend = null; onCh(); desenhar(); });
      }
      if (ferr === "corr") { // corrente elástica presa nos bráquetes, dente a dente
        rot("Prontas");
        const seq = (ds) => { const v = ds.filter((d) => !ausente(d)); return v.slice(1).map((d, k) => [v[k], d]); };
        for (const [nm, tit, ds] of [["De 3 a 3 em cima", "canino a canino superior", ["13", "12", "11", "21", "22", "23"]], ["De 3 a 3 embaixo", "canino a canino inferior", ["43", "42", "41", "31", "32", "33"]], ["De 6 a 6 em cima", "1º molar a 1º molar superior", ["16", "15", "14", "13", "12", "11", "21", "22", "23", "24", "25", "26"]], ["De 6 a 6 embaixo", "1º molar a 1º molar inferior", ["46", "45", "44", "43", "42", "41", "31", "32", "33", "34", "35", "36"]]])
          add(nm, "pronto", "Corrente " + tit, () => { for (const d of ds) if (!st.ap[d] && !ausente(d)) st.ap[d] = "braq"; for (const [a, b] of seq(ds)) if (!tem("corr", a, b)) st.lig.push({ t: "corr", de: a, para: b }); pend = null; onCh(); desenhar(); });
      }
      if (ferr === "braq") { // R9.00: a cor da ligadura fica no próprio bráquete
        // R9.32: um toque cola a arcada inteira
        onde(); rot("De onde até onde");
        // R9.55: escolher outra extensão troca: os bráquetes que passam dela saem (as bandas ficam)
        const la = [...(arcBr === "inf" ? [] : SUP), ...(arcBr === "sup" ? [] : INF)], temB = (d) => st.ap[d] === "braq";
        for (const [t, n] of [["Canino a canino", 3], ["Pré a pré", 5], ["Molar a molar", 7]]) {
          const agora = la.every((d) => ausente(d) || st.ap[d] === "banda" || temB(d) === (Number(d[1]) <= n));
          add(t, agora ? "on" : "pronto", "De " + t.toLowerCase() + (arcBr === "as2" ? ", em cima e embaixo" : arcBr === "sup" ? ", em cima" : ", embaixo"), () => {
            for (const d of la) if (Number(d[1]) > n) { if (temB(d)) { delete st.ap[d]; delete st.ligd[d]; st.lig = st.lig.filter((l) => l.t === "elast" || (l.de !== d && l.para !== d)); } } else if (!ausente(d) && st.ap[d] !== "banda") { st.ap[d] = "braq"; if (corLig) st.ligd[d] = corLig; }
            onCh(); desenhar();
          }).setAttribute("aria-pressed", String(agora));
        }
        cores(corLig, (c) => { corLig = c; opcoes(); }, "Cor da ligadura", "Sem ligadura colorida");
        const nb = Object.keys(st.ap).filter((d) => st.ap[d] === "braq" && !ausente(d)).length;
        if (nb && corLig) gr = sub, add("Pôr essa cor em todos (" + nb + ")", "pronto", "", () => { for (const d of [...SUP, ...INF]) if (temAc(d) === "braq") st.ligd[d] = corLig; onCh(); desenhar(); });
        const n = Object.keys(st.ligd).length; if (n) add("Tirar as cores (" + n + ")", "tirar", "", () => { st.ligd = {}; onCh(); desenhar(); });
        return;
      }
      if (SO_MOVEL.has(ferr)) { // R9.55: removível: cada parte onde o doutor quiser
        const m = partesMovel(st), muda = (fn) => () => { st.mov = m; fn(); pend = null; onCh(); desenhar(); }, la = [...(arcBr === "inf" ? [] : SUP), ...(arcBr === "sup" ? [] : INF)], ate = (n) => la.every((d) => !!m.placa[d] === (Number(d[1]) <= n));
        onde();
        if (ferr === "placa") { rot("Até onde vai"); for (const [t, n] of [["Canino", 3], ["2º pré", 5], ["1º molar", 6], ["2º molar", 7]]) add(t, ate(n) ? "on" : "pronto", "Placa até o " + t.toLowerCase(), muda(() => { for (const d of la) if (Number(d[1]) <= n) m.placa[d] = true; else delete m.placa[d]; })); if (la.some((d) => m.placa[d])) add("Sem placa", "tirar", "", muda(() => { for (const d of la) delete m.placa[d]; })); }
        if (ferr === "arco") { rot("De onde até onde"); for (const [t, n] of [["Incisivos", 2], ["Canino a canino", 3], ["1º pré a 1º pré", 4]]) add(t, arcadas().every((a) => m.arco[a] && m.arco[a][0][1] === String(n) && m.arco[a][1][1] === String(n)) ? "on" : "pronto", "", muda(() => { for (const a of arcadas()) m.arco[a] = a === "sup" ? ["1" + n, "2" + n] : ["4" + n, "3" + n]; })); if (arcadas().some((a) => m.arco[a])) add("Sem arco", "tirar", "", muda(() => { for (const a of arcadas()) delete m.arco[a]; })); }
        if (ferr === "adams") { rot("Prontos"); for (const [t, n] of [["1ºs prés", "4"], ["1ºs molares", "6"], ["2ºs molares", "7"]]) { const ds = la.filter((d) => d[1] === n && !ausente(d)), on = ds.length > 0 && ds.every((d) => m.adams[d]); add(t, on ? "on" : "pronto", "", muda(() => { for (const d of ds) if (on) delete m.adams[d]; else m.adams[d] = true; })); } if (la.some((d) => m.adams[d])) add("Sem grampos", "tirar", "", muda(() => { for (const d of la) delete m.adams[d]; })); }
        if (ferr === "molad" && la.some((d) => m.molad[d])) { rot("Molas"); add("Tirar as molas", "tirar", "", muda(() => { for (const d of la) delete m.molad[d]; })); }
        if (ferr === "exp") { rot("Parafuso"); const on = arcadas().every((a) => m.exp[a]); add(on ? "Tirar" : "Pôr no meio da placa", on ? "tirar" : "pronto", "", muda(() => { for (const a of arcadas()) if (on) delete m.exp[a]; else m.exp[a] = true; })); }
        return;
      }
      if (ferr === "apagar") { // apagar um por um, ou tudo
        const itens = [];
        for (const [v, nm] of [["braq", "Todos os bráquetes"], ["banda", "Todas as bandas"]]) { const ds = Object.keys(st.ap).filter((d) => st.ap[d] === v); if (ds.length) itens.push([nm + " (" + ds.length + ")", () => { for (const d of ds) { delete st.ap[d]; delete st.ligd[d]; } }]); }
        for (const l of st.lig) itens.push([nomeLig(l), () => { st.lig.splice(st.lig.indexOf(l), 1); }]);
        for (const d of Object.keys(st.ligd).sort()) itens.push(["Ligadura " + d, () => { delete st.ligd[d]; }]);
        for (const d of Object.keys(st.seta).sort()) itens.push(["Seta " + d, () => { delete st.seta[d]; }]);
        for (const d of Object.keys(st.prov).sort()) itens.push(["Provisório " + d, () => { delete st.prov[d]; }]);
        for (const d of Object.keys(st.ext).sort()) if (st.ext[d]) itens.push(["Extração " + d, () => { delete st.ext[d]; extraidos.delete(d); if (opts && opts.aoAusente) opts.aoAusente(d, false); }]);
        if (!itens.length) { rot("Nada para apagar"); return; }
        rot("Toque num dente para apagar só ele, ou escolha");
        for (const [t, fn] of itens) add(t + "  ×", "apaga", "Apagar " + t, () => { fn(); onCh(); desenhar(); });
        add("Apagar tudo", "tirar", "Tira todos os acessórios, elásticos, setas e provisórios (dá para desfazer)", () => { st.ap = {}; st.lig = []; st.seta = {}; st.ligd = {}; st.prov = {}; delete st.mov; onCh(); desenhar(); });
        return;
      }
      const n = st.lig.filter((l) => l.t === ferr).length;
      if (n) rot("Já postos"), add("Tirar " + (ferr === "elast" ? "os elásticos" : ferr === "mola" ? "as molas" : "as correntes") + " (" + n + ")", "tirar", "", () => { st.lig = st.lig.filter((l) => l.t !== ferr); pend = null; onCh(); desenhar(); });
    }
    wrap.append(topo, bar, sub, svg, dica); box.appendChild(wrap); // R9.06: sem a lista de números embaixo (ganha tela)

    const solta = (d) => { delete st.ap[d]; delete st.ligd[d]; delete st.seta[d]; delete st.prov[d]; st.lig = st.lig.filter((l) => l.de !== d && l.para !== d); };
    const arcadas = () => (arcBr === "as2" ? ["sup", "inf"] : [arcBr]);
    const parte = (d) => { // partes do removível: o toque põe ou tira
      const m = st.mov = partesMovel(st), a = SUP.includes(d) ? "sup" : "inf"; if (ausente(d) && ferr !== "placa") { dica.textContent = "O " + d + " não está na boca."; return false; }
      if (ferr === "arco") { if (!pend || SUP.includes(pend) !== SUP.includes(d)) { pend = d; desenhar(); return false; } m.arco[a] = [pend, d]; pend = null; return true; }
      if (ferr === "exp") { if (m.exp[a]) delete m.exp[a]; else m.exp[a] = true; return true; }
      if (m[ferr][d]) delete m[ferr][d]; else m[ferr][d] = true; return true;
    };
    const toque = (d) => {
      if (!ferr) { aberto = true; desenhar(); return; } // nada escolhido: abre o "+"
      if (ferr === "fut") { if (!pend) { if (st.fut[d]) { delete st.fut[d]; onCh(); desenhar(); return; } pend = d; desenhar(); return; } if (pend === d) { pend = null; desenhar(); return; } st.fut[pend] = d; pend = null; verFut = true; if (vista !== "frente") vista = "frente"; onCh(); desenhar(); return; }
      if (ferr === "fora" || ferr === "ext") { // R9.55: não tem o dente ou foi extraído: o mesmo toque tira e traz de volta, no paciente todo
        const nv = !ausente(d); nv ? extraidos.add(d) : extraidos.delete(d); delete st.ext[d]; if (nv && ferr === "ext") st.ext[d] = true;
        if (nv) solta(d); if (opts && opts.aoAusente) opts.aoAusente(d, nv); else st.ext[d] = nv; // no estudo de caso fica guardado no próprio estudo
      }
      else if (SO_MOVEL.has(ferr)) { if (!parte(d)) return; }
      else if (ferr === "prov") { if (st.prov[d]) delete st.prov[d]; else st.prov[d] = true; }
      else if (ausente(d)) { dica.textContent = "O " + d + " não está na boca. Para trazer de volta, toque no dentinho riscado e depois nele."; return; }
      else if (ferr === "braq") { // sem bráquete: cola com a cor escolhida; com outra cor: troca a cor; igual: tira
        if (st.ap[d] !== "braq") { st.ap[d] = "braq"; if (corLig) st.ligd[d] = corLig; else delete st.ligd[d]; }
        else if ((st.ligd[d] || "") !== corLig) { if (corLig) st.ligd[d] = corLig; else delete st.ligd[d]; }
        else { delete st.ap[d]; delete st.ligd[d]; } }
      else if (ferr === "banda") { if (st.ap[d] === ferr) { delete st.ap[d]; delete st.ligd[d]; } else st.ap[d] = ferr; }
      else if (ferr === "ligd") { if (temAc(d) !== "braq") { dica.textContent = "Ligadura vai em dente com bráquete. Cole o bráquete no " + d + " primeiro."; return; } if (st.ligd[d] === corLig) delete st.ligd[d]; else st.ligd[d] = corLig; }
      else if (ferr === "seta") { const nv = SETAS[SETAS.indexOf(st.seta[d]) + 1]; if (nv) st.seta[d] = nv; else delete st.seta[d]; }
      else if (ferr === "apagar") { delete st.fut[d]; delete st.ap[d]; delete st.seta[d]; delete st.ligd[d]; delete st.prov[d]; st.lig = st.lig.filter((l) => l.de !== d && l.para !== d); }
      else { if (!pend) { pend = d; desenhar(); return; } if (pend === d) { pend = null; desenhar(); return; } if (!tem(ferr, pend, d)) st.lig.push(ferr === "elast" ? { t: ferr, de: pend, para: d, tam, cor: corEl } : { t: ferr, de: pend, para: d }); pend = null; }
      onCh(); desenhar();
    };

    const dente = (d, g, rotulo) => { // casa de toque comum às duas vistas
      g.setAttribute("tabindex", 0); g.setAttribute("role", "button"); g.setAttribute("aria-label", rotulo);
      g.addEventListener("click", () => toque(d));
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toque(d); } });
    };
    const rotulo = (d) => "Dente " + d + (ausente(d) ? " · não está na boca" : IMP.has(d) ? " · implante" : SAI.has(d) ? " · extração no plano" : "") + (st.prov[d] ? " · provisório" : "") + (st.ap[d] ? " · " + ROT[st.ap[d]] : "");
    function ligacoes(pt, ptBraq) { // elástico, mola aberta (zigue-zague) e corrente (elos presos nos bráquetes)
      const fixo = st.tipo === "fixo";
      for (const [n, l] of st.lig.entries()) {
        if (ausente(l.de) || ausente(l.para) || (!fixo && l.t !== "elast")) continue;
        const A = l.t === "corr" ? ptBraq(l.de) : pt(l.de), B = l.t === "corr" ? ptBraq(l.para) : pt(l.para); if (!A || !B) continue;
        const [ax, ay] = A, [bx, by] = B, len = Math.hypot(bx - ax, by - ay) || 1, ux = -(by - ay) / len, uy = (bx - ax) / len;
        if (len > 44) { // toque no meio do elástico/mola/corrente tira ele (as pontas ficam para o dente)
          const k = 20 / len, hit = S("path", { d: `M ${(ax + (bx - ax) * k).toFixed(1)} ${(ay + (by - ay) * k).toFixed(1)} L ${(bx - (bx - ax) * k).toFixed(1)} ${(by - (by - ay) * k).toFixed(1)}`, class: "dc-lig-hit", tabindex: 0, role: "button", "aria-label": "Tirar " + nomeLig(l).toLowerCase() });
          const tira = (e) => { e.stopPropagation(); st.lig.splice(n, 1); pend = null; onCh(); desenhar(); };
          hit.addEventListener("click", tira); hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tira(e); } });
          queueMicrotask(() => svg.appendChild(hit));
        }
        if (l.t === "elast") { // espessura pela força (leve fino → pesado grosso), cor escolhida e laçada no gancho nas duas pontas
          const fz = Math.max(0, TAM.indexOf(l.tam)), cls = "dc-elast f" + fz + (vista === "cima" && SUP.includes(l.de) !== SUP.includes(l.para) ? " inter" : ""), cor = l.cor ? { style: "stroke:" + l.cor } : {};
          svg.appendChild(S("path", Object.assign({ d: `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${bx.toFixed(1)} ${by.toFixed(1)}`, class: cls }, cor)));
          for (const [x, y] of [[ax, ay], [bx, by]]) svg.appendChild(S("circle", Object.assign({ cx: x.toFixed(1), cy: y.toFixed(1), r: 6.5 + fz * 0.8, class: cls + " laco" }, cor)));
        }
        else if (l.t === "mola") { const k = Math.max(6, Math.round(len / 7)), pts = []; for (let i = 0; i <= k; i++) { const o = i && i < k ? (i % 2 ? 6 : -6) : 0; pts.push((ax + (bx - ax) * i / k + ux * o).toFixed(1) + "," + (ay + (by - ay) * i / k + uy * o).toFixed(1)); } svg.appendChild(S("polyline", { points: pts.join(" "), class: "dc-mola" })); }
        else { // corrente: um anel abraça cada bráquete e os elos menores puxam um dente para o outro
          const g = S("g", { class: "dc-corr" }); g.appendChild(S("path", { d: `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${bx.toFixed(1)} ${by.toFixed(1)}`, class: "dc-corr-l" }));
          const k = Math.max(2, Math.round(len / 10)); for (let i = 1; i < k; i++) g.appendChild(S("circle", { cx: (ax + (bx - ax) * i / k).toFixed(1), cy: (ay + (by - ay) * i / k).toFixed(1), r: 3.2, class: "dc-elo" }));
          for (const [x, y] of [[ax, ay], [bx, by]]) g.appendChild(S("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 7, class: "dc-elo anel" }));
          svg.appendChild(g);
        }
      }
    }
    function seta(x, y, vx, vy, comp) { const x2 = x + vx * comp, y2 = y + vy * comp, ah = Math.atan2(vy, vx), pt = (k) => `${(x2 - 11 * Math.cos(ah + k)).toFixed(1)} ${(y2 - 11 * Math.sin(ah + k)).toFixed(1)}`; return S("path", { d: `M ${x.toFixed(1)} ${y.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} M ${pt(-0.5)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${pt(0.5)}`, class: "dc-seta" }); }

    function frente() { // R9.53: dentes e gengiva da boca 3D, sem lábios
      const A = ARTE.frente, VB = [-20, -26, A.w + 40, A.h + 52], L = A.d, fixo = st.tipo === "fixo", f = (v) => v.toFixed(1);
      svg.setAttribute("viewBox", VB.join(" ")); svg.setAttribute("aria-label", "Dentes vistos de frente"); svg.classList.add("frente");
      svg.innerHTML = "<defs>" + DEFS_F + "</defs>";
      svg.appendChild(S("rect", { x: VB[0], y: VB[1], width: VB[2], height: VB[3], rx: 26, class: "dc-fundo" }));
      const camadaDentes = S("g"), camadaAc = S("g", { class: "dc-acs" }), camadaNum = S("g"); svg.append(gengiva("frente"), camadaDentes, camadaAc, camadaNum);
      for (const d of [...INF, ...SUP].sort((x, y) => SUP.includes(x) - SUP.includes(y) || y[1] - x[1])) { // os de trás primeiro; os de cima cobrem um pouco os de baixo
        const a = st.ap[d], fora = ausente(d), q = pontoFrente(d), g = S("g", { class: "dc-dente" + (pend === d ? " pend" : "") + (a ? " com" : "") + (fora ? " fora" : "") + (st.prov[d] ? " prov" : "") }), alvo = st.fut[d] && L[st.fut[d]];
        if (alvo && !fora) { // o lugar de hoje fica tracejado; o dente desliza até o alvo
          const z = pontoFrente(st.fut[d]); camadaNum.appendChild(S("path", { d: L[d].o, class: "dc-vazio" }));
          if (verFut) { g.classList.add("dc-fut"); g.style.setProperty("--dx", f(z.x - q.x) + "px"); g.style.setProperty("--dy", f(z.y - q.y) + "px"); }
          else camadaNum.appendChild(S("path", { d: `M ${f(q.x)} ${f(q.y)} L ${f(z.x)} ${f(z.y)}`, class: "dc-fut-seta", "marker-end": "url(#dcSeta)" }));
        }
        if (fora) { // extraído: a gengiva fecha o colo e fica só o lugar tracejado (toque para trazer de volta)
          const [x, y, w, h] = L[d].r, c = S("clipPath", { id: "dcv" + d }), k = q.sup ? 1 : -1, y0 = q.sup ? y - 4 : y + h + 4, y1 = q.sup ? y + h * 0.3 : y + h * 0.7;
          c.appendChild(S("path", { d: L[d].o })); g.append(c, S("path", { d: `M ${f(x - 3)} ${f(y0)} H ${f(x + w + 3)} V ${f(y1 - k * h * 0.08)} Q ${f(x + w / 2)} ${f(y1 + k * h * 0.1)} ${f(x - 3)} ${f(y1 - k * h * 0.08)} Z`, class: "dc-reb", "clip-path": `url(#dcv${d})` }), S("path", { d: L[d].o, class: "dc-vazio" }));
        }
        else {
          foto(g, "frente", d);
          if (a === "banda" && fixo) g.appendChild(S("rect", { x: f(q.x - 26 * q.kx), y: f(q.y - 11), width: f(52 * q.kx), height: 22, rx: 5, class: "dc-banda-f" }));
          if (st.tipo === "alinh") g.appendChild(S("path", { d: L[d].o, class: "dc-alinh-f" }));
        }
        dente(d, g, rotulo(d)); camadaDentes.appendChild(g);
        camadaNum.appendChild(S("text", { x: f(q.x), y: q.sup ? -6 : A.h + 16, "text-anchor": "middle", class: "dc-num-f" + (d[1] >= 4 ? " pq" : "") + (fora ? " fora" : "") })).textContent = d;
      }
      if (fixo) {
        const bases = S("g"), ligas = S("g"), fios = S("g"); camadaAc.append(bases, fios, ligas); // o fio passa por dentro do slot; a ligadura vem por cima
        for (const lista of [SUP, INF]) { // fio passando pelos acessórios (e pelo provisório, que fica preso nele)
          const pts = lista.filter(temAc).map((d) => { const q = pontoFrente(d); return f(q.x) + "," + f(q.y); }).join(" ");
          if (pts.includes(" ")) fios.append(S("polyline", { points: pts, class: "dc-fio-f" }), S("polyline", { points: pts, class: "dc-fio-f luz" }));
        }
        for (const d of [...SUP, ...INF]) {
          const a = temAc(d); if (!a) continue; const q = pontoFrente(d), at = { transform: `translate(${f(q.x)} ${f(q.y)}) scale(${(q.kx * 0.86).toFixed(3)} .86)`, class: "dc-ac" }, b = S("g", at); bases.appendChild(b);
          if (a !== "braq") { b.append(S("rect", { x: -14, y: -7, width: 28, height: 14, rx: 4, class: "dc-metal" }), S("rect", { x: -14, y: -1.8, width: 28, height: 3.6, class: "dc-slot" })); continue; }
          b.append(S("rect", { x: -11, y: -9.5, width: 24, height: 23, rx: 6, class: "dc-ac-somb" }), S("rect", { x: -12, y: -11, width: 24, height: 22, rx: 5.5, class: "dc-metal base" }));
          for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.appendChild(S("rect", { x: sx * 6.4 - 3.7, y: sy * 7.2 - 4.6, width: 7.4, height: 9.2, rx: 2.6, class: "dc-metal" }));
          b.appendChild(S("rect", { x: -12, y: -2, width: 24, height: 4, class: "dc-slot" }));
          if (st.ligd[d]) { const c = S("g", at); c.appendChild(S("rect", { x: -11.4, y: -10.4, width: 22.8, height: 20.8, rx: 8, class: "dc-ligd", style: "stroke:" + st.ligd[d] })); ligas.appendChild(c); }
        }
      }
      if (st.tipo === "movel") { // removível: arco e grampos onde o doutor escolheu (a placa fica por trás: aparece de cima)
        const m = partesMovel(st);
        for (const [lista, k, a] of [[SUP, -1, "sup"], [INF, 1, "inf"]]) {
          const v = faixaArco(lista, m.arco[a]).filter((d) => !ausente(d)).map((d) => { const q = pontoFrente(d); return [q.x, q.y]; }); if (v.length < 2) continue;
          const [x0, y0] = v[0], [x1, y1] = v[v.length - 1];
          camadaAc.appendChild(S("path", { d: `M ${f(x0 - 10)} ${f(y0 + k * 26)} C ${f(x0 - 16)} ${f(y0 + k * 4)} ${f(x0 - 6)} ${f(y0)} ${f(x0)} ${f(y0)} ` + v.slice(1).map(([x, y]) => `L ${f(x)} ${f(y)}`).join(" ") + ` C ${f(x1 + 6)} ${f(y1)} ${f(x1 + 16)} ${f(y1 + k * 4)} ${f(x1 + 10)} ${f(y1 + k * 26)}`, class: "dc-hawley" }));
        }
        for (const d of Object.keys(m.adams)) { if (ausente(d)) continue; const q = pontoFrente(d), y = q.y + (q.sup ? 6 : -6); camadaAc.appendChild(S("path", { d: `M ${f(q.x - q.vw / 2)} ${f(y)} Q ${f(q.x)} ${f(y + (q.sup ? 6 : -6))} ${f(q.x + q.vw / 2)} ${f(y)}`, class: "dc-hawley" })); }
      }
      for (const d of IMP) if (L[d] && !ausente(d)) { // implante feito: o parafuso aparece por cima da gengiva
        const q = pontoFrente(d), k = q.sup ? -1 : 1, y = q.y + k * q.ch * 0.5, w = Math.min(15, Math.max(9, q.vw * 0.3)), g = S("g", { class: "dc-imp-f", transform: `translate(${f(q.x)} ${f(y)}) scale(1 ${(-k * Math.min(1, ((q.sup ? y : A.h - y) - 3) / 62)).toFixed(2)})` }); // a ponta para antes do número
        // R10.2: a gengiva abre uma janela com o osso, o parafuso inteiro e o pilar que entra na coroa: dá para ver que o dente é um implante
        g.append(S("path", { d: `M ${f(-w - 6)} 2 L ${f(-w - 6)} -44 Q ${f(-w - 6)} -62 0 -62 Q ${f(w + 6)} -62 ${f(w + 6)} -44 L ${f(w + 6)} 2 Z`, class: "j" }), S("path", { d: `M ${f(-w * 0.55)} 9 L ${f(w * 0.55)} 9 L ${f(w * 0.8)} -3 L ${f(-w * 0.8)} -3 Z`, class: "p" }), S("path", { d: `M ${f(-w * 0.8)} -3 L ${f(w * 0.8)} -3 L ${f(w * 0.56)} -48 Q 0 -60 ${f(-w * 0.56)} -48 Z` }));
        let r = ""; for (let z = 0; z < 6; z++) { const h = -9 - z * 7.4, l = w * (0.96 - z * 0.05); r += `M ${f(-l)} ${f(h)} L ${f(l)} ${f(h - 3.4)} `; } g.append(S("path", { d: r, class: "r" })); camadaAc.appendChild(g);
      }
      for (const d of SAI) if (L[d] && !ausente(d)) { const q = pontoFrente(d), a = 11 * q.kx; camadaAc.appendChild(S("path", { d: `M ${f(q.x - a)} ${f(q.y - 13)} L ${f(q.x + a)} ${f(q.y + 13)} M ${f(q.x + a)} ${f(q.y - 13)} L ${f(q.x - a)} ${f(q.y + 13)}`, class: "dc-sai" })); } // extração no plano
      for (const d of [...SUP, ...INF]) { // setas: mesial/distal na horizontal; vestibular ⊙ e lingual ⊗
        const sd = st.seta[d]; if (!sd || ausente(d)) continue; const q = pontoFrente(d), mesX = q.x < A.w / 2 ? 1 : -1, y = q.sup ? q.y - q.ch * 0.22 : q.y + q.ch * 0.22;
        if (sd === "mes" || sd === "dist") camadaAc.appendChild(seta(q.x, y, sd === "mes" ? mesX : -mesX, 0, 36));
        else { const c = S("g", { class: "dc-prof" }); c.appendChild(S("circle", { cx: q.x, cy: y, r: 10 })); c.appendChild(sd === "vest" ? S("circle", { cx: q.x, cy: y, r: 3, class: "dc-prof-p" }) : S("path", { d: `M ${q.x - 5.5} ${y - 5.5} L ${q.x + 5.5} ${y + 5.5} M ${q.x + 5.5} ${y - 5.5} L ${q.x - 5.5} ${y + 5.5}` })); camadaAc.appendChild(c); }
      }
      ligacoes((d) => { const q = pontoFrente(d); return [q.x, q.y + (q.sup ? 10 : -10)]; }, (d) => { const q = pontoFrente(d); return [q.x, q.y]; });
      for (const [x, tx] of [[-10, "D"], [A.w + 10, "E"]]) svg.appendChild(S("text", { x, y: A.h / 2 + 5, "text-anchor": "middle", class: "dc-lbl" })).textContent = tx;
    }

    function cima() { // vista oclusal, recortada perto das arcadas (antes sobrava muito fundo em volta)
      svg.setAttribute("viewBox", VB_C.join(" ")); svg.setAttribute("aria-label", "Arcadas vistas de cima"); svg.classList.remove("frente");
      svg.innerHTML = "<defs>" + DEFS + "</defs>";
      svg.appendChild(S("rect", { x: VB_C[0], y: VB_C[1], width: VB_C[2], height: VB_C[3], rx: 22, class: "dc-fundo" }));
      const fixo = st.tipo === "fixo", vest = (d, o) => { const p = P[d], f = med(d); return [p.x + p.nx * (f[1] / 2 + o), p.y + p.ny * (f[1] / 2 + o)]; };
      svg.appendChild(gengiva("cima"));
      if (st.tipo === "movel") { const m = partesMovel(st); for (const [lista, sup, arcada] of [[SUP, true, "sup"], [INF, false, "inf"]]) { // placa de acrílico pelo lado de dentro (palato / lingual), arco, grampos, molas e parafuso
        const dentro = lista.filter((d) => m.placa[d]).map((d) => { const p = P[d], f = med(d); return [p.x - p.nx * (f[1] / 2 + 2), p.y - p.ny * (f[1] / 2 + 2)]; });
        if (dentro.length > 1) { const a = dentro[0], b = dentro[dentro.length - 1], my = (a[1] + b[1]) / 2; svg.appendChild(S("path", { d: "M " + dentro.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join(" L ") + ` Q ${((a[0] + b[0]) / 2).toFixed(1)} ${(my + (sup ? 40 : -40)).toFixed(1)} ${a[0].toFixed(1)} ${a[1].toFixed(1)} Z`, class: "dc-placa" })); }
        if (m.exp[arcada] && dentro.length > 1) { const y = (P[lista[7]].y + (dentro[0][1] + dentro[dentro.length - 1][1]) / 2) / 2 + (sup ? 22 : -22), g = S("g", { transform: `translate(${MX} ${y.toFixed(1)})`, class: "dc-exp" }); g.append(S("path", { d: "M 0 -34 V 34", class: "corte" }), S("rect", { x: -17, y: -8, width: 34, height: 16, rx: 3 }), S("path", { d: "M -24 -4 H -17 M -24 4 H -17 M 17 -4 H 24 M 17 4 H 24 M -5 -8 V 8 M 5 -8 V 8", class: "r" })); svg.appendChild(g); }
        const arc = faixaArco(lista, m.arco[arcada]).filter((d) => !ausente(d)).map((d) => vest(d, 6));
        if (arc.length > 1) svg.appendChild(S("polyline", { points: arc.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join(" "), class: "dc-hawley" }));
        const naFrente = [];
        for (const d of lista) { if (ausente(d) || !(m.adams[d] || m.molad[d])) continue; const p = P[d], f = med(d), pt = (a, b) => (p.x + p.tx * f[0] * a + p.nx * b).toFixed(1) + " " + (p.y + p.ty * f[0] * a + p.ny * b).toFixed(1), v = f[1] / 2;
          if (m.adams[d]) naFrente.push(S("path", { d: `M ${pt(-0.55, -v - 6)} L ${pt(-0.52, v + 1)} Q ${pt(-0.4, v + 11)} ${pt(-0.24, v + 5)} L ${pt(0.24, v + 5)} Q ${pt(0.4, v + 11)} ${pt(0.52, v + 1)} L ${pt(0.55, -v - 6)}`, class: "dc-hawley" }));
          if (m.molad[d]) naFrente.push(S("path", { d: `M ${pt(-0.4, -v - 24)} L ${pt(-0.42, -v - 5)} L ${pt(0.42, -v - 5)} L ${pt(0.42, -v - 12)} L ${pt(-0.18, -v - 12)}`, class: "dc-hawley" })); }
        queueMicrotask(() => { for (const x of naFrente) svg.appendChild(x); });
      } }
      rotulos(svg);
      if (fixo) for (const lista of [SUP, INF]) {
        const pts = lista.filter(temAc).map((d) => vest(d, 4).map((v) => v.toFixed(1)).join(","));
        if (pts.length > 1) svg.appendChild(S("polyline", { points: pts.join(" "), class: "dc-arco" }));
      }
      const dentes = S("g"), setas = [], acs = []; svg.appendChild(dentes);
      for (const d of [...SUP, ...INF]) {
        const p = P[d], a = st.ap[d], fora = ausente(d), o = ARTE.cima.d[d].o, g = S("g", { class: "dc-dente" + (pend === d ? " pend" : "") + (a ? " com" : "") + (fora ? " fora" : "") + (st.prov[d] ? " prov" : "") });
        if (fora) g.appendChild(S("path", { d: o, class: "dc-vazio" })); else foto(g, "cima", d);
        if (!fora && a === "banda" && fixo) g.appendChild(S("path", { d: o, class: "dc-banda" }));
        if (!fora && st.tipo === "alinh") g.appendChild(S("path", { d: o, class: "dc-alinh" }));
        if (!fora && IMP.has(d)) { const b = S("g", { transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.ang.toFixed(1)})` }), r = Math.min(...med(d)) * 0.3, h = r * 0.62; b.append(S("circle", { cx: 0, cy: 0, r: (r * 1.28).toFixed(1), class: "im-anel" }), S("circle", { cx: 0, cy: 0, r, class: "im-pino" }), S("path", { d: "M " + [0, 1, 2, 3, 4, 5].map((n) => (h * Math.cos(n * Math.PI / 3)).toFixed(1) + " " + (h * Math.sin(n * Math.PI / 3)).toFixed(1)).join(" L ") + " Z", class: "im-hex" })); g.appendChild(b); }
        if (!fora && SAI.has(d)) g.appendChild(S("path", { d: `M ${(p.x - 13).toFixed(1)} ${(p.y - 13).toFixed(1)} l 26 26 M ${(p.x + 13).toFixed(1)} ${(p.y - 13).toFixed(1)} l -26 26`, class: "dc-sai" }));
        numCima(g, d, fora ? " fora" : ""); dente(d, g, rotulo(d)); dentes.appendChild(g);
        const ac = fixo && temAc(d);
        if (ac) { // acessório na face vestibular
          const [vx, vy] = vest(d, 2), b = S("g", { transform: `translate(${vx.toFixed(1)} ${vy.toFixed(1)}) rotate(${p.ang.toFixed(1)})`, class: "dc-ac" });
          if (ac === "braq") { b.appendChild(S("rect", { x: -8, y: -5, width: 16, height: 10, rx: 3, class: "dc-metal" })); b.appendChild(S("rect", { x: -1.4, y: -5, width: 2.8, height: 10, class: "dc-slot" })); if (st.ligd[d]) b.appendChild(S("rect", { x: -9.5, y: -6.5, width: 19, height: 13, rx: 5, class: "dc-ligd", style: "stroke:" + st.ligd[d] })); }
          else b.appendChild(S("rect", { x: -10, y: -4.5, width: 20, height: 9, rx: 3.5, class: "dc-metal" }));
          acs.push(b);
        }
        const sd = st.seta[d];
        if (sd && !fora) {
          const ida = p.i < 8, v = sd === "vest" ? [p.nx, p.ny] : sd === "ling" ? [-p.nx, -p.ny] : (sd === "mes") === ida ? [p.tx, p.ty] : [-p.tx, -p.ty];
          setas.push(seta(p.x, p.y, v[0], v[1], 44));
        }
      }
      acs.forEach((x) => svg.appendChild(x)); setas.forEach((x) => svg.appendChild(x));
      ligacoes((d) => { const p = P[d], o = med(d)[1] / 2 + 9; return p ? [p.x + p.nx * o, p.y + p.ny * o] : null; }, (d) => P[d] ? vest(d, 2) : null);
    }

    function desenhar() {
      const fixo = st.tipo === "fixo";
      if ((!fixo && SO_FIXO.has(ferr)) || (st.tipo !== "movel" && SO_MOVEL.has(ferr))) ferr = null;
      add.classList.toggle("aberto", aberto); fab.setAttribute("aria-expanded", String(aberto)); bar.hidden = !aberto;
      modo.hidden = aberto || !ferr; if (ferr) modoNm.textContent = ROT[ferr] || "Toque nos dentes que o paciente não tem"; bFora.setAttribute("aria-pressed", String(ferr === "fora"));
      seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === vista)));
      tipo.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === st.tipo)));
      bar.querySelectorAll(".dc-tool").forEach((b) => { b.hidden = (!fixo && (SO_FIXO.has(b.dataset.k) || !!b.dataset.fixo)) || (st.tipo !== "movel" && SO_MOVEL.has(b.dataset.k)); b.classList.toggle("on", b.dataset.k === ferr); });
      desf.disabled = !hist.length;
      const nf = Object.keys(st.fut).length; bFut.hidden = !nf; bFut.textContent = verFut ? "◼ Voltar ao hoje" : "▶ Ver o futuro"; bFut.setAttribute("aria-pressed", String(verFut)); svg.classList.toggle("futuro", verFut && nf > 0);
      dica.textContent = pend && ferr === "arco" ? `Arco a partir do ${pend}: agora toque no último dente.` : pend ? `Agora toque no segundo dente (${ROT[ferr].split(" (")[0].toLowerCase()} a partir do ${pend}). Toque no ${pend} de novo para cancelar.` : ferr ? DICA[ferr] : aberto ? "Escolha o que pôr na boca." : "Toque em + para pôr bráquete, elástico, mola…";
      opcoes();
      resumo.textContent = textoOrto(st, extraidos);
      if (vista === "frente") frente(); else cima();
    }
    desenhar();
  }

  /** R8.98 · Implantodontia: as duas arcadas vistas de cima; implante = parafuso no lugar do dente, enxerto = área marcada,
   *  protocolo = barra de titânio ligando os pinos e a prótese por cima. st = { implantes: {d: {...}}, enxerto: {d: true}, protocolo: { sup, inf } } */
  function bocaImplante(box, st, aoTocar, op) {
    const aus = new Set(((op && op.ausentes) || []).map(String)), sai = new Set(((op && op.sai) || []).map(String));
    const VB = VB_C, svg = S("svg", { class: "dc-svg im-svg", viewBox: VB.join(" "), role: "group", "aria-label": "Arcadas vistas de cima: toque no dente" });
    svg.innerHTML = "<defs>" + DEFS + "</defs>";
    svg.appendChild(S("rect", { x: VB[0], y: VB[1], width: VB[2], height: VB[3], rx: 22, class: "dc-fundo" }));
    const imp = st.implantes || {}, enx = st.enxerto || {}, prot = st.protocolo || {};
    svg.appendChild(gengiva("cima"));
    for (const [lista, k] of [[SUP, "sup"], [INF, "inf"]]) { // protocolo: a prótese inteira (base cor de gengiva com os dentes de 6 a 6) presa nos pinos
      if (!prot[k]) continue; const pins = lista.filter((d) => imp[d]);
      svg.appendChild(S("polyline", { points: lista.filter((d) => Number(d[1]) <= 6).map((d) => P[d].x.toFixed(1) + "," + P[d].y.toFixed(1)).join(" "), class: "im-base" }));
      if (pins.length > 1) svg.appendChild(S("polyline", { points: pins.map((d) => P[d].x.toFixed(1) + "," + P[d].y.toFixed(1)).join(" "), class: "im-barra" }));
    }
    rotulos(svg);
    for (const d of [...SUP, ...INF]) {
      const p = P[d], n = Number(d[1]), f = med(d), protArc = prot[SUP.includes(d) ? "sup" : "inf"], noProt = protArc && n <= 6;
      const g = S("g", { class: "dc-dente im-d" + (imp[d] ? " imp" + (imp[d].feito ? " ok" : "") : "") + (enx[d] ? " enx" : "") + (protArc && !noProt ? " fora" : "") + (aus.has(d) && !imp[d] && !(st.ponte || {})[d] ? " aus" : "") + ((st.ponte || {})[d] ? " ponte" : ""), tabindex: 0, role: "button", "aria-label": "Dente " + d + (imp[d] ? " · implante" : "") + (enx[d] ? " · enxerto" : "") }), at = { transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.ang.toFixed(1)})` }, o = ARTE.cima.d[d].o, b = S("g", at);
      if (enx[d]) { const x = S("g", at); x.appendChild(S("ellipse", { cx: 0, cy: 0, rx: f[0] / 2 + 7, ry: f[1] / 2 + 8, class: "im-enx" })); g.appendChild(x); }
      if (imp[d] && !noProt) { g.appendChild(S("path", { d: o, class: "dc-toque" })); b.appendChild(S("circle", { cx: 0, cy: 0, r: Math.min(f[0], f[1]) * 0.34, class: "im-pino" })); b.appendChild(S("path", { d: "M -4 0 L 4 0 M 0 -4 L 0 4", class: "im-hex" })); }
      else if (protArc && !noProt) g.appendChild(S("path", { d: o, class: "dc-toque" }));
      else { foto(g, "cima", d); if (noProt) g.classList.add("prot"); }
      if (imp[d] && noProt) b.appendChild(S("circle", { cx: 0, cy: 0, r: 5, class: "im-pino pq" }));
      if (sai.has(d) && !protArc) b.appendChild(S("path", { d: "M -13 -13 l 26 26 M 13 -13 l -26 26", class: "dc-sai" }));
      g.appendChild(b); numCima(g, d);
      g.addEventListener("click", () => aoTocar(d)); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aoTocar(d); } });
      svg.appendChild(g);
    }
    box.appendChild(svg); return svg;
  }

  // R9.06: implantodontia de frente (vestibular) ou por trás (lingual/palatina): raiz, implante, enxerto na ponta e dentes que faltam
  function bocaImplanteFrente(box, st, aoTocar, op) {
    const G = root.SMOdontoDesenho || root.SMOdonto; op = op || {};
    if (!G || !G.geomOf) return bocaImplante(box, st, aoTocar, op);
    const tras = !!op.tras, sai = new Set((op.sai || []).map(String)), aus = new Set((op.ausentes || []).map(String)), imp = st.implantes || {}, enx = st.enxerto || {}, prot = st.protocolo || {}; const pte = st.ponte || {};
    const K = 0.6, GAP = 3, ALT = 226 * K, f1 = (n) => Math.round(n * 10) / 10, geo = (d) => G.geomOf(d, false);
    const larg = (l) => l.reduce((a, d) => a + geo(d).w * K + GAP, 0), W = Math.ceil(Math.max(larg(SUP), larg(INF)) + 28), H = Math.ceil(ALT * 2 + 64), MID = H / 2;
    const svg = S("svg", { class: "dc-svg im-svg im-frente", viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": (tras ? "Arcadas vistas por trás" : "Arcadas vistas de frente") + ": toque no dente" });
    svg.appendChild(S("rect", { x: 0, y: 0, width: W, height: H, rx: 22, class: "dc-fundo" }));
    svg.appendChild(S("rect", { x: 10, y: 26, width: W - 20, height: MID - 26 - 40 * K, rx: 14, class: "im-osso" }));
    svg.appendChild(S("rect", { x: 10, y: MID + 40 * K, width: W - 20, height: MID - 26 - 40 * K, rx: 14, class: "im-osso" }));
    // R10.2 · protocolo: nenhum dente natural. Implantes no osso (os das pontas inclinados), mini pilares, barra e a prótese numa peça só, com a gengiva dela
    function protocoloFrente(svg, lista, sup, y0, x0) {
      const pos = []; let x = x0; for (const d of lista) { const w = geo(d).w * K; pos.push({ d, cx: x + w / 2, w }); x += w + GAP; }
      const arc6 = pos.filter((p) => Number(p.d[1]) <= 6), ch = Math.max(...arc6.map((p) => geo(p.d).ch)), u = (n) => f1(n / K), g = S("g", { transform: `translate(0 ${f1(y0)}) scale(${K} ${sup ? K : -K})`, class: "im-pt" }), P = [], pin = pos.filter((p) => imp[p.d]);
      const x1 = u(arc6[0].cx - arc6[0].w / 2 - 3), x2 = u(arc6[arc6.length - 1].cx + arc6[arc6.length - 1].w / 2 + 3), topo = -ch - 34, len = 96, wi = 20;
      pin.forEach((p, i) => { const ang = pin.length > 3 && (i === 0 || i === pin.length - 1) ? (i === 0 ? -1 : 1) * 17 : 0, Q = [];
        if (enx[p.d]) Q.push('<g class="im-enx-gr">' + GR.map(([gx, gy, r]) => `<circle cx="${gx}" cy="${f1(-len + 4 + gy)}" r="${r}"/>`).join("") + "</g>");
        Q.push(`<path class="im-co" d="M ${-wi / 2} 0 L ${wi / 2} 0 L ${wi / 2 - 3} ${-len + 16} Q 0 ${-len - 6} ${-wi / 2 + 3} ${-len + 16} Z"/>`); for (let y = -10; y > -len + 14; y -= 12) Q.push(`<path class="im-ro" d="M ${-wi / 2 - 3} ${y} L ${wi / 2 + 3} ${y - 5}"/>`);
        P.push(`<g class="${imp[p.d].feito ? "im-ok" : ""}" transform="translate(${u(p.cx)} ${topo}) rotate(${ang})">${Q.join("")}</g>`); });
      P.push(`<rect class="im-reb" x="${u(pos[0].cx - pos[0].w / 2)}" y="${topo - 6}" width="${u(pos[15].cx + pos[15].w / 2 - pos[0].cx + pos[0].w / 2)}" height="18" rx="9"/>`);
      for (const p of pin) P.push(`<rect class="im-co" x="${f1(p.cx / K - 7)}" y="${topo + 4}" width="14" height="18" rx="3"/>`);
      if (pin.length > 1) P.push(`<rect class="im-br" x="${f1(pin[0].cx / K - 12)}" y="${topo + 14}" width="${f1((pin[pin.length - 1].cx - pin[0].cx) / K + 24)}" height="8" rx="4"/>`);
      P.push(`<rect class="im-gen" x="${x1}" y="${f1(-ch - 10)}" width="${f1(x2 - x1)}" height="${f1(ch * 0.62)}" rx="16"/>`);
      for (const p of arc6) P.push(`<path class="cr" transform="translate(${u(p.cx)} 0)" d="${geo(p.d).crown}"/>`);
      g.innerHTML = P.join(""); svg.appendChild(g);
      for (const p of pos) { const b = S("g", { class: "dc-dente im-d im-df pt" + (imp[p.d] ? " imp" + (imp[p.d].feito ? " ok" : "") : " aus"), tabindex: 0, role: "button", "aria-label": "Posição " + p.d + (imp[p.d] ? ", implante do protocolo" : ", sem dente") });
        b.appendChild(S("rect", { x: f1(p.cx - p.w / 2 - 1), y: f1(sup ? 4 : y0), width: f1(p.w + 2), height: f1(sup ? y0 - 4 : H - y0 - 4), rx: 6, class: "dc-toque" })); b.appendChild(S("text", { x: f1(p.cx), y: sup ? 18 : H - 8, "text-anchor": "middle", class: "dc-num" })).textContent = p.d;
        b.addEventListener("click", () => aoTocar(p.d)); b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aoTocar(p.d); } }); svg.appendChild(b); }
    }
    const GR = [[0, 0, 7], [-11, 4, 5.5], [11, 4, 5.5], [-6, -9, 5], [7, -9, 5], [-15, -8, 4], [15, -7, 4], [0, 12, 5], [-9, 15, 3.6], [9, 14, 3.8]];
    for (const [l0, sup] of [[SUP, true], [INF, false]]) {
      const lista = tras ? [...l0].reverse() : l0, arc = sup ? "sup" : "inf";
      let x = (W - larg(lista)) / 2 + GAP / 2; const y0 = sup ? MID - 5 : MID + 5;
      if (prot[arc]) { protocoloFrente(svg, lista, sup, y0, x); continue; }
      for (const d of lista) {
        const g = geo(d), w = g.w * K, cx = x + w / 2, ch = g.ch; x += w + GAP;
        const pontico = pte[d] && aus.has(d) && !imp[d], fora = !pontico && aus.has(d) && !imp[d];
        const P = [`<rect class="dc-toque" x="${f1(-g.w / 2 - 2)}" y="${f1(-ALT / K + 4)}" width="${f1(g.w + 4)}" height="${f1(ALT / K)}" rx="10"/>`];
        if (imp[d]) {
          const top = -ch + 2, len = 118, wi = 22;
          if (enx[d]) P.push('<g class="im-enx-gr">' + GR.map(([gx, gy, r]) => `<circle cx="${gx}" cy="${f1(top - len + 4 + gy)}" r="${r}"/>`).join("") + "</g>");
          P.push(`<path class="im-co" d="M ${-wi / 2} ${top} L ${wi / 2} ${top} L ${wi / 2 - 3} ${top - len + 16} Q 0 ${top - len - 6} ${-wi / 2 + 3} ${top - len + 16} Z"/>`);
          for (let y = top - 10; y > top - len + 14; y -= 12) P.push(`<path class="im-ro" d="M ${-wi / 2 - 3} ${y} L ${wi / 2 + 3} ${y - 5}"/>`);
        } else if (!fora && !pontico) P.push('<g class="rz">' + g.rootPaths.map((r) => `<path d="${r}"/>`).join("") + "</g>");
        else if (enx[d]) P.push('<g class="im-enx-gr">' + GR.map(([gx, gy, r]) => `<circle cx="${gx}" cy="${f1(-ch - 60 + gy)}" r="${r}"/>`).join("") + "</g>");
        if (!fora) P.push(`<path class="cr${imp[d] ? " pr" : ""}" d="${g.crown}"/>`);
        else P.push(`<rect class="im-reb" x="${f1(-g.w / 2 + 1)}" y="${f1(-ch - 16)}" width="${f1(g.w - 2)}" height="34" rx="16"/>`); // R9.09: dente que falta = rebordo de gengiva, sem coroa fantasma
        if (sai.has(d)) { const [h, a, z] = imp[d] ? [g.w * 0.31, ch * 0.86, -ch * 0.14] : [g.w / 2 + 6, ch + 40, 14]; P.push(`<g class="ex"><path d="M ${f1(-h)} ${f1(-a)} L ${f1(h)} ${f1(z)}"/><path d="M ${f1(h)} ${f1(-a)} L ${f1(-h)} ${f1(z)}"/></g>`); } // R10.2: vai sair
        const b = S("g", { class: "dc-dente im-d im-df" + (imp[d] ? " imp" + (imp[d].feito ? " ok" : "") : "") + (enx[d] ? " enx" : "") + (fora ? " aus" : "") + (pte[d] ? " ponte" : ""), tabindex: 0, role: "button", "aria-label": "Dente " + d + (imp[d] ? ", implante" : "") + (enx[d] ? ", enxerto" : "") + (fora ? ", ausente" : "") });
        const t = S("g", { transform: `translate(${f1(cx)} ${f1(y0)}) scale(${tras ? -K : K} ${sup ? K : -K})` }); t.innerHTML = P.join(""); b.appendChild(t);
        b.appendChild(S("text", { x: f1(cx), y: sup ? 18 : H - 8, "text-anchor": "middle", class: "dc-num" })).textContent = d;
        b.addEventListener("click", () => aoTocar(d)); b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aoTocar(d); } });
        svg.appendChild(b);
      }
      const pts = []; { let xx = (W - larg(lista)) / 2 + GAP / 2; for (const d of lista) { const w = geo(d).w * K; if (pte[d]) pts.push(xx + w / 2); xx += w + GAP; } }
      if (pts.length > 1) svg.appendChild(S("path", { d: `M ${f1(Math.min(...pts))} ${f1(sup ? y0 - 30 * K : y0 + 30 * K)} L ${f1(Math.max(...pts))} ${f1(sup ? y0 - 30 * K : y0 + 30 * K)}`, class: "im-ponte" }));
    }
    box.appendChild(svg); return svg;
  }

  /** Resumo em texto da boca (vai para a ficha e para a impressão). */
  function textoOrto(st, extraidos) {
    if (!st) return "";
    const ap = st.ap || {}, grupo = (v) => Object.keys(ap).filter((d) => ap[d] === v).sort().join(", "), out = [];
    if (st.tipo === "movel") { const m = partesMovel(st), nm = { sup: "em cima", inf: "embaixo" }, l = (o) => Object.keys(o).filter((d) => o[d]).sort(); out.push("Aparelho removível"); for (const [a, ds] of [["sup", SUP], ["inf", INF]]) { const p = ds.filter((d) => m.placa[d]); if (p.length) out.push("Placa " + nm[a] + ": " + p[0] + " a " + p[p.length - 1] + (m.exp[a] ? ", com parafuso expansor" : "")); if (m.arco[a]) out.push("Arco " + nm[a] + ": " + m.arco[a].join(" a ")); } if (l(m.adams).length) out.push("Grampos: " + l(m.adams).join(", ")); if (l(m.molad).length) out.push("Molas digitais: " + l(m.molad).join(", ")); } else if (st.tipo === "alinh") out.push("Alinhadores");
    const ext = new Set(extraidos || []); for (const d of Object.keys(st.ext || {})) { if (st.ext[d]) ext.add(d); else ext.delete(d); }
    if (ext.size) out.push("Extraídos: " + [...ext].sort().join(", "));
    if (Object.keys(st.prov || {}).length) out.push("Provisório no fio: " + Object.keys(st.prov).sort().join(", "));
    if (Object.keys(st.ligd || {}).length) out.push("Ligaduras coloridas: " + Object.keys(st.ligd).sort().join(", "));
    if (grupo("braq")) out.push("Bráquetes: " + grupo("braq"));
    if (grupo("banda")) out.push("Bandas com tubo: " + grupo("banda"));
    for (const l of st.lig || []) out.push((l.t === "elast" ? ("Elástico " + (l.tam || "")).trim() : l.t === "mola" ? "Mola aberta" : "Corrente") + ": " + l.de + " → " + l.para);
    for (const d of Object.keys(st.seta || {}).sort()) out.push("Movimento do " + d + " " + NSETA[st.seta[d]]);
    for (const d of Object.keys(st.fut || {}).sort()) out.push("Simulação: " + d + " vai para o lugar do " + st.fut[d]);
    return out.join(" · ") || "Nada marcado ainda.";
  }

  // ------------------------------------------------------------ HOF (R8.89): rosto em traço fino (desenho próprio), que muda com o que foi aplicado
  const REG = [ // [nome (igual a SMProntuario.REGIOES), cx, cy, rx, ry]; lados espelhados entram duas vezes (esquerda do desenho primeiro)
    ["Frontal (testa)", 150, 80, 44, 16], ["Glabela", 150, 118, 8, 8], ["Têmporas", 81, 118, 7, 16], ["Têmporas", 219, 118, 7, 16],
    ["Periorbicular", 94, 137, 5, 10], ["Periorbicular", 206, 137, 5, 10], ["Olheira", 116, 151, 12, 5], ["Olheira", 184, 151, 12, 5],
    ["Malar / zigomático", 107, 168, 14, 10], ["Malar / zigomático", 193, 168, 14, 10], ["Nariz", 150, 156, 8, 22],
    ["Sulco nasogeniano", 131, 196, 5, 13], ["Sulco nasogeniano", 169, 196, 5, 13], ["Lábio superior", 150, 204, 19, 5], ["Lábio inferior", 150, 215, 17, 5],
    ["Comissura labial", 124, 211, 5, 6], ["Comissura labial", 176, 211, 5, 6], ["Masseter", 92, 198, 8, 16], ["Masseter", 208, 198, 8, 16],
    ["Mandíbula", 106, 234, 11, 10], ["Mandíbula", 194, 234, 11, 10], ["Mento (queixo)", 150, 249, 15, 8], ["Pescoço", 150, 286, 24, 12],
  ];
  const CHAVE = { "Frontal (testa)": "frontal", Glabela: "glabela", Periorbicular: "periorb", Olheira: "olheira", "Malar / zigomático": "malar", Nariz: "nariz", "Sulco nasogeniano": "sulco",
    "Lábio superior": "labSup", "Lábio inferior": "labInf", "Comissura labial": "comissura", Masseter: "masseter", "Mandíbula": "mandibula", "Mento (queixo)": "mento", "Pescoço": "pescoco", "Têmporas": "temporas" };
  const TOX = new Set(["Frontal (testa)", "Glabela", "Periorbicular", "Masseter", "Pescoço"]); // regiões em que o desenho responde à toxina; nas outras, a preenchedor/bioestimulador
  // quantidade que leva o desenho ao efeito máximo (só para desenhar; o Prontudoc não sugere doses)
  const CHEIO = { frontal: 20, glabela: 20, periorb: 24, masseter: 50, pescoco: 30, olheira: 1, malar: 2, nariz: 0.5, sulco: 1.5, labSup: 1, labInf: 1, comissura: 1, mandibula: 4, mento: 2, temporas: 2 };
  const num = (v) => { const n = Number(String(v == null ? "" : v).replace(",", ".")); return isFinite(n) && n > 0 ? n : 0; };
  const qtd = (a) => num(a.usado) || num(a.aprov) || num(a.plan);
  /** Intensidade (0 a 1) de cada região a partir das aplicações registradas, na ordem: toxina suaviza rugas, preenchedor dá volume,
   *  hialuronidase desfaz o preenchimento daquela região. Sem quantidade anotada, conta meio efeito (o toque no rosto já mostra a mudança). */
  function efeitosHof(aplicacoes) {
    const e = { linha: 0 }; for (const k of Object.values(CHAVE)) e[k] = 0;
    for (const a of aplicacoes || []) {
      const k = a && CHAVE[a.regiao]; if (!k) continue;
      const prod = String(a.produto || "");
      if (/hialuronidase/i.test(prod)) { e[k] = 0; continue; }
      const bio = /bioestimul|fios|pdo/i.test(prod);
      if (/toxina|botul/i.test(prod) && /^(Mandíbula|Mento)/.test(a.regiao)) { e.linha = Math.min(1, e.linha + (qtd(a) ? qtd(a) / 30 : 0.5)); continue; } // R9.32: toxina na mandíbula: contorno mais definido
      if (prod && !(TOX.has(a.regiao) ? /toxina|botul/i.test(prod) : /hialur/i.test(prod) || bio)) continue;
      const q = qtd(a); let v = q ? q / CHEIO[k] : 0.5;
      if (bio) v = Math.min(v, 0.6);
      e[k] = Math.min(1, e[k] + v);
    }
    return e;
  }
  const fmtQ = (n) => String(Math.round(n * 100) / 100).replace(".", ",");
  const somaUn = (lista) => { const t = {}; for (const a of lista) { const q = qtd(a); if (q) { const u = a.un || "U"; t[u] = (t[u] || 0) + q; } } return Object.keys(t).map((u) => fmtQ(t[u]) + " " + u).join(" · "); };
  /** Totais para o rosto: por região (todas as sessões) e da última sessão (data mais recente), com os produtos e lotes dela. */
  function totaisHof(aplicacoes) {
    const ap = (aplicacoes || []).filter((a) => a && a.regiao), porRegiao = {};
    for (const nome of new Set(ap.map((a) => a.regiao))) { const t = somaUn(ap.filter((a) => a.regiao === nome)); if (t) porRegiao[nome] = t; }
    const dia = ap.map((a) => a.data || "").sort().pop() || "", ses = ap.filter((a) => (a.data || "") === dia);
    const produtos = [...new Set(ses.map((a) => [a.produto, a.lote && "lote " + a.lote].filter(Boolean).join(" · ")).filter(Boolean))];
    return { porRegiao, dia, sessao: somaUn(ses), produtos };
  }
  function contorno(e, ti) { // lado direito do desenho com as mudanças; o esquerdo é o espelho · ti: { m: homem, v: 60+ }
    const m0 = ti && ti.m ? 1 : 0, v0 = ti && ti.v ? 1 : 0; // R8.90: homem com mandíbula mais larga e queixo mais quadrado; 60+ com o contorno um pouco mais solto
    const t = e.temporas, L = e.linha || 0, m = e.malar, j = e.mandibula, s = e.masseter, q = e.mento, JX = 213 + 6 * m0 - 2 * v0 + 7 * j - 11 * s - 4 * L, cy = 259 + 3 * m0 + v0 + q * 10 - 2 * L, qx = 159 + 6 * m0;
    const P0 = [150, 18], seg = [[[199, 18], [222, 48], [224, 96]], [[225, 110], [220 + m0 + 4 * t - 2 * v0, 122], [222 + m0 + t, 136]], [[224, 148], [226 + 8 * m - 2 * v0, 160], [222 + m0 + 6 * m - v0, 176]],
      [[219 + 2 * m0 + m, 192], [JX + 1 + m0, 204 + 2 * v0], [JX - 5 + 2 * m0, 218 + 2 * v0]], [[JX - 15 + 3 * m0, 241 + 2 * v0], [178 + 8 * m0, cy], [qx, cy]]];
    const f = (p) => p.map((v) => Math.round(v * 10) / 10).join(" "), M = (p) => [300 - p[0], p[1]], pts = [P0, ...seg.map((x) => x[2])];
    let d = "M" + f(P0); for (const [a, b, c] of seg) d += " C" + f(a) + " " + f(b) + " " + f(c);
    d += " L" + f([300 - qx, cy]); for (let i = seg.length - 1; i >= 0; i--) d += " C" + f(M(seg[i][1])) + " " + f(M(seg[i][0])) + " " + f(M(pts[i]));
    return d + " Z";
  }
  /** Tipo de rosto do paciente: m = homem (gênero da ficha; sem gênero definido, livre = true e vale a escolha feita na HOF). R9.80: sempre o rosto jovem, em qualquer idade (pedido do dono). */
  function tipoRosto(p, escolha) {
    const gen = String((p && p.genero) || "").trim(), g = /^(masc|homem|m$)/i.test(gen) ? "M" : /^(fem|mulher|f$)/i.test(gen) ? "F" : ""; // a ficha manda; a escolha só vale sem gênero definido
    return { m: (g || escolha) === "M", livre: !g, v: false };
  }
  /** Região do rosto mais perto do ponto tocado (o toque vale em qualquer lugar do rosto, não só dentro da marca). */
  function regiaoEm(x, y) {
    let melhor = "", dm = 26; // longe de tudo (mais de 26 unidades da borda da região): nenhuma
    for (const [nome, cx, cy, rx, ry] of REG) {
      const dx = x - cx, dy = y - cy, n = Math.hypot(dx / rx, dy / ry), d = n <= 1 ? n - 1 : Math.hypot(dx, dy) * (1 - 1 / n);
      if (d < dm) { dm = d; melhor = nome; }
    }
    return melhor;
  }
  /** Fichas antigas guardavam o ponto separado da aplicação: junta cada ponto à primeira aplicação da mesma região que ainda não tem lugar no rosto. */
  function ligaPontosHof(hof) {
    for (const p of hof.pontos || []) {
      const a = (hof.aplicacoes || []).find((x) => x && x.regiao === p.r && x.x == null); if (!a) continue;
      const c = REG.filter((g) => g[0] === p.r), g = c.length > 1 ? c[p.x >= 150 ? 1 : 0] : c[0]; // sem v = desenho antigo: vai para o centro da região, do mesmo lado
      if (p.v || g) { a.x = p.v ? p.x : g[1]; a.y = p.v ? p.y : g[2]; }
    }
    delete hof.pontos; return hof;
  }
  /** Sessões da HOF, da mais nova para a mais antiga; cada linha soma os pontos da mesma região, produto e marca. */
  function resumoHof(aplicacoes) {
    const dias = new Map();
    for (const a of aplicacoes || []) {
      if (!a || !(a.regiao || a.produto)) continue;
      const d = a.data || "", ls = dias.get(d) || dias.set(d, new Map()).get(d), k = [a.produto, a.fabr, a.regiao].join("|"), l = ls.get(k) || { produto: a.produto || "", fabr: a.fabr || "", regiao: a.regiao || "", itens: [] };
      l.itens.push(a); ls.set(k, l);
    }
    return [...dias].sort((a, b) => b[0].localeCompare(a[0])).map(([dia, ls]) => ({ dia, linhas: [...ls.values()].map((l) => ({ ...l, pontos: l.itens.length, total: somaUn(l.itens) })) }));
  }
  // ------------------------------------------------------------ R9.99: músculos do rosto (desenho próprio), por cima do mesmo rosto: os pontos marcados ficam no lugar
  // Cada um: nome, o que faz, região para lançar, de onde sai (A), onde se prende (B), curva da fibra no começo e no fim, quantas fibras. Só o lado direito do desenho: o outro é espelho.
  // Anel (orbiculares): centro e raio de dentro, centro e raio de fora.
  const MUSC = [
    ["Platisma", "Desce os cantos da boca e estica a pele do pescoço.", "Pescoço", [[159, 263], [174, 259], [188, 250], [200, 238]], [[158, 326], [184, 324], [212, 320], [240, 316]], [0, 4], [-15, 8], 15, "p"],
    ["Temporal", "Fecha a boca e puxa a mandíbula para trás.", "Têmporas", [[206, 92], [209, 75], [217, 68], [223, 84], [225, 108]], [[211, 150], [213, 151], [216, 151]], [-2, 4], [5, 0], 15],
    ["Masseter", "Fecha a boca com força na mastigação.", "Masseter", [[200, 175], [212, 173], [226, 169]], [[191, 234], [202, 230], [216, 217]], [-1, 0], [3, 0], 13],
    ["Mentual", "Levanta e franze o queixo.", "Mento (queixo)", [[152.500, 230], [156.500, 230]], [[151.500, 256], [159, 257], [166, 252]], [-1.500, 0], [4, -3], 8],
    ["Depressor do lábio inferior", "Puxa o lábio inferior para baixo.", "Lábio inferior", [[163, 251], [171, 248], [179, 243]], [[154, 224], [161, 224], [169, 221]], [2, 1], [1, 0], 9],
    ["Levantador do lábio superior", "Sobe o lábio superior e mostra os dentes.", "Lábio superior", [[172, 160], [180, 161.500], [189, 160]], [[162, 198], [167, 199], [171, 201]], [-1, 0], [1, 0], 9],
    ["Levantador do lábio superior e da asa do nariz", "Sobe o lábio e abre a narina. Participa do sorriso gengival.", "Nariz", [[160, 137], [163.500, 139]], [[162.500, 176], [165, 188], [168, 199]], [0, 0], [3, 0], 7],
    ["Zigomático menor", "Leva o lábio superior para cima e para fora.", "Malar / zigomático", [[191, 163], [196.500, 165]], [[170, 200.500], [174, 203]], [1, 1], [2, 2], 6],
    ["Zigomático maior", "Puxa o canto da boca para cima no sorriso.", "Malar / zigomático", [[200, 166], [207.500, 171.500]], [[175, 204.500], [179.500, 209]], [1, 2], [2, 3], 8],
    ["Orbicular da boca", "Fecha e projeta os lábios.", "Lábio superior", [150, 209.500, 27, 10.500], [150, 209, 36.500, 22], 0, 0, 7, "o"],
    ["Risório", "Puxa o canto da boca para o lado.", "Comissura labial", [[207, 200], [208.500, 207], [205, 214]], [[179, 207.500], [179.500, 211.500]], [0, 3], [0, 3], 7],
    ["Depressor do ângulo da boca", "Puxa o canto da boca para baixo.", "Comissura labial", [[171, 250], [182, 245.500], [193, 236]], [[175.500, 212], [180.500, 212.500]], [1, 0], [3, 1], 10],
    ["Frontal", "Levanta as sobrancelhas e enruga a testa.", "Frontal (testa)", [[157, 47], [175, 42], [195, 48], [210, 66]], [[154, 113], [168, 113], [188, 107], [209, 112]], [-3, 0], [2, 0], 19],
    ["Orbicular do olho", "Fecha as pálpebras e forma os pés de galinha.", "Periorbicular", [186, 137.800, 16.500, 7], [187, 139, 27, 23], 0, 0, 9, "o"],
    ["Corrugador do supercílio", "Junta as sobrancelhas e marca a ruga vertical.", "Glabela", [[155, 121.500], [156.500, 114.500]], [[185, 112.500], [186, 104.500]], [0, -1], [-1, -4], 7],
    ["Prócero", "Desce o meio das sobrancelhas e marca a ruga da raiz do nariz.", "Glabela", [[147.500, 143], [150, 144], [152.500, 143]], [[142.500, 105], [150, 102], [157.500, 105]], [1.500, 0], [-1.500, 0], 8, "c"],
    ["Nasal", "Estreita a narina e enruga o dorso do nariz.", "Nariz", [[161, 177.500], [164, 173], [163.500, 168]], [[150, 165], [150, 157], [150, 150]], [2, -4], [3, -3], 8],
  ];
  const MCOR = { pele: "#F4ECE8", meio: "#CB8682", ponta: "#ECD5CF", fio: "#97494C", luz: "#F6DFDA", borda: "#A66062" };
  function camadaMusculos(id, recorte, nx) { // nx: pescoço mais largo
    const n1 = (v) => Math.round(v * 100) / 100, pt = (p) => n1(p[0]) + " " + n1(p[1]), NS = "http://www.w3.org/2000/svg", G = S("g", { class: "hm", "aria-hidden": "true" });
    // ponto t (0 a 1) numa linha suave que passa pelos pontos dados
    const em = (L, t) => { const n = L.length - 1, k = Math.min(n - 1, Math.floor(t * n)), u = t * n - k, a = L[Math.max(0, k - 1)], b = L[k], c = L[k + 1], d = L[Math.min(n, k + 2)]; return [0, 1].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * u + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * u * u + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * u * u * u)); };
    const defs = S("defs"), clipe = S("clipPath", { id: id + "mk" }); clipe.appendChild(S("path", { d: recorte })); defs.appendChild(clipe);
    const cp = S("clipPath", { id: id + "mp" }); cp.appendChild(S("path", { d: `M150 244 L${188 + nx} 236 C${188 + nx} 256 ${189 + nx} 272 ${196 + nx} 287 C${205 + nx} 299 228 307 264 314 L264 330 L150 330 Z` })); defs.appendChild(cp); G.appendChild(defs);
    G.appendChild(S("path", { d: recorte, fill: MCOR.pele, opacity: 0.86 }));
    const grad = (k, a, b, l) => { const g = document.createElementNS(NS, "linearGradient"); for (const [q, v] of Object.entries({ id: k, gradientUnits: "userSpaceOnUse", x1: n1(a[0]), y1: n1(a[1]), x2: n1(b[0]), y2: n1(b[1]) })) g.setAttribute(q, v); for (const [o, c, op] of l) g.appendChild(S("stop", { offset: o, "stop-color": c, "stop-opacity": op })); defs.appendChild(g); return "url(#" + k + ")"; };
    MUSC.forEach((m, i) => {
      const [nome, , , A, B, k0, k1, n, tp] = m, g = S("g", { class: "hm-m", "data-m": i }); g.appendChild(S("title")).textContent = nome; let corpo, fios = "", luz = "";
      if (tp === "o") {
        const elipse = ([x, y, a, b]) => `M${n1(x - a)} ${n1(y)}A${n1(a)} ${n1(b)} 0 1 1 ${n1(x + a)} ${n1(y)}A${n1(a)} ${n1(b)} 0 1 1 ${n1(x - a)} ${n1(y)}Z`, mm = (t) => A.map((v, j) => v + (B[j] - v) * t); corpo = elipse(A) + elipse(B);
        for (let j = 1; j < n; j++) { fios += elipse(mm(j / n)); luz += elipse(mm((j - 0.5) / n)); }
        const cg = document.createElementNS(NS, "radialGradient"); for (const [q, v] of Object.entries({ id: id + "mg" + i, gradientUnits: "userSpaceOnUse", cx: 0, cy: 0, r: 1, gradientTransform: `translate(${B[0]} ${B[1]}) scale(${B[2]} ${B[3]})` })) cg.setAttribute(q, v); for (const [o, c] of [[0.35, MCOR.ponta], [0.62, "#D79C97"], [0.85, MCOR.meio], [1, "#D9A19C"]]) cg.appendChild(S("stop", { offset: o, "stop-color": c })); defs.appendChild(cg);
        g.append(S("path", { d: corpo, fill: `url(#${id}mg${i})`, "fill-rule": "evenodd", stroke: MCOR.borda, "stroke-opacity": 0.35, "stroke-width": 0.5 }), S("path", { d: fios, fill: "none", stroke: MCOR.fio, "stroke-opacity": 0.42, "stroke-width": 0.5, "stroke-dasharray": "19 .8 31 1.1 12 .7" }), S("path", { d: luz, fill: "none", stroke: MCOR.luz, "stroke-opacity": 0.5, "stroke-width": 0.55, "stroke-dasharray": "23 2.500 14 1.500" }));
      } else {
        const fibra = (t) => { const a = em(A, t), b = em(B, t), kx = k0[0] + (k1[0] - k0[0]) * t, ky = k0[1] + (k1[1] - k0[1]) * t; return [a, [(a[0] + b[0]) / 2 + kx * 2, (a[1] + b[1]) / 2 + ky * 2], b]; };
        const L = (P, de, ate) => { let d = ""; for (let j = 0; j <= 8; j++) d += "L" + pt(em(P, de + (ate - de) * j / 8)); return d; }, f0 = fibra(0), f1 = fibra(1);
        corpo = "M" + pt(f0[0]) + L(A, 0, 1) + "Q" + pt(f1[1]) + " " + pt(f1[2]) + L(B, 1, 0) + "Q" + pt(f0[1]) + " " + pt(f0[0]) + "Z";
        for (let j = 1; j < n; j++) { const q = fibra(j / n); fios += "M" + pt(q[0]) + "Q" + pt(q[1]) + " " + pt(q[2]); } for (let j = 0; j < n; j++) { const q = fibra((j + 0.5) / n); luz += "M" + pt(q[0]) + "Q" + pt(q[1]) + " " + pt(q[2]); }
        const a = em(A, 0.5), b = em(B, 0.5), P = MCOR.ponta, M = MCOR.meio, pl = tp === "p" ? 0.72 : 1;
        g.append(S("path", { d: corpo, fill: grad(id + "mg" + i, a, b, [[0, P, pl], [0.2, M, pl], [0.76, M, pl], [1, P, tp === "p" ? 0 : pl]]), stroke: MCOR.borda, "stroke-opacity": tp === "p" ? 0.12 : 0.38, "stroke-width": 0.5, "stroke-linejoin": "round" }),
          S("path", { d: fios, fill: "none", stroke: grad(id + "mf" + i, a, b, [[0, MCOR.fio, 0.12], [0.25, MCOR.fio, 0.55], [0.75, MCOR.fio, 0.5], [1, MCOR.fio, tp === "p" ? 0 : 0.12]]), "stroke-width": tp === "p" ? 0.6 : 0.5 }), S("path", { d: luz, fill: "none", stroke: grad(id + "ml" + i, a, b, [[0, MCOR.luz, 0.1], [0.4, MCOR.luz, 0.75], [0.7, MCOR.luz, 0.35], [1, MCOR.luz, 0]]), "stroke-width": 0.6 }));
      }
      const w = S("g", { "clip-path": `url(#${id}${tp === "p" ? "mp" : "mk"})` }); w.appendChild(g); G.appendChild(w);
      if (!(tp === "o" && A[0] === 150) && tp !== "c") { const e = S("g", { transform: "translate(300 0) scale(-1 1)" }); e.appendChild(w.cloneNode(true)); G.appendChild(e); }
    });
    return G;
  }
  /** rostoHof(box, hof, aoEscolher, { antes, tipo, marcas, sel, aoMarca, musculos, aoMusculo }): desenha o rosto; antes = true mostra sem os tratamentos.
   *  tipo = { m, v } (tipoRosto): mulher ou homem, jovem ou 60+. aoEscolher(regiao, x, y): toque no rosto.
   *  marcas = [{ x, y, t, p, id }] pontos da sessão (t: quantidade escrita dentro; p: 0 a 4, cor do produto); aoMarca(id): toque num ponto.
   *  R9.99: svg.musculos(liga) mostra ou esconde as inserções musculares no mesmo lugar; com elas, o toque chama aoMusculo({ nome, faz, regiao, x, y }) em vez de aoEscolher. */
  let nHof = 0;
  function rostoHof(box, hof, aoEscolher, opts) {
    opts = opts || {};
    const ti = opts.tipo || { m: false, v: false }, M0 = ti.m ? 1 : 0, V0 = ti.v ? 1 : 0, AG = ti.v ? 0.75 : 0.06; // AG: quanto das rugas aparece
    const e = efeitosHof(opts.antes ? [] : hof.aplicacoes), id = "hf" + ++nHof, sc = (v) => Math.round(v * 10) / 10;
    const svg = S("svg", { viewBox: "-25 0 350 350", class: "dc-rosto" + (ti.m ? " homem" : " mulher") + (ti.v ? " idoso" : " jovem"), role: "group", "aria-label": "Rosto: toque onde foi a aplicação" });
    svg.dataset.tipo = (ti.m ? "homem" : "mulher") + (ti.v ? "-60" : "");
    // rosto neutro e pálido, cabeça lisa: sem cabelo, sem cor de pele, sem íris nem pupila (pedido do dono)
    const SOB = ti.v ? "#B4BABE" : "#969DA2";
    const pele = ["#FCFCFC", "#EFF0F1", "#C3C8CC"], labio = ti.m ? ["#CFD3D6", "#E0E3E5"] : ["#BFC4C8", "#DADDE0"], TR = "#767D82";
    const defs = S("defs");
    defs.innerHTML = `<radialGradient id="${id}p" gradientUnits="userSpaceOnUse" cx="150" cy="128" r="132"><stop offset="0" stop-color="${pele[0]}"/><stop offset=".58" stop-color="${pele[0]}"/><stop offset="1" stop-color="${pele[1]}"/></radialGradient>
      <linearGradient id="${id}n" x1="0" y1="232" x2="0" y2="346" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${pele[2]}"/><stop offset=".34" stop-color="${pele[1]}"/><stop offset=".72" stop-color="${pele[0]}"/><stop offset="1" stop-color="${pele[0]}" stop-opacity="0"/></linearGradient>
      <linearGradient id="${id}ls" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${labio[1]}"/><stop offset="1" stop-color="${labio[0]}"/></linearGradient>
      <linearGradient id="${id}li" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${labio[0]}"/><stop offset=".45" stop-color="${labio[1]}"/><stop offset="1" stop-color="${labio[0]}"/></linearGradient>
      <linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pele[2]}"/><stop offset=".45" stop-color="${pele[1]}"/><stop offset="1" stop-color="${pele[0]}"/></linearGradient>
      <radialGradient id="${id}s"><stop offset="0" stop-color="${pele[2]}" stop-opacity=".55"/><stop offset="1" stop-color="${pele[2]}" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}b"><stop offset="0" stop-color="#C3C8CC" stop-opacity=".4"/><stop offset="1" stop-color="#C3C8CC" stop-opacity="0"/></radialGradient>
      <clipPath id="${id}k"><path d="${contorno(e, ti)}"/></clipPath><radialGradient id="${id}l"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".7"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>`;
    svg.appendChild(defs);
    const g = (n) => `url(#${id}${n})`;
    const forma = (d, fill, at) => { const x = S("path", Object.assign({ d, fill }, at)); svg.appendChild(x); return x; };
    const traco = (d, w, op, cor) => { if (op > 0.02) svg.appendChild(S("path", { d, fill: "none", stroke: cor || TR, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: sc(op * 10) / 10 })); };
    const dentro = S("g", { "clip-path": g("k") }), luz = (n, cx, cy, rx, ry, op) => { if (op > 0.02) dentro.appendChild(S("ellipse", { cx, cy, rx, ry, fill: g(n), opacity: Math.round(op * 100) / 100 })); };
    const LADOS = [1, -1], X = (s, x) => sc(s > 0 ? x : 300 - x);
    const ruga = (s, d, op) => traco(d, 1, op * AG);
    // pescoço, ombros e orelhas
    const nx = 7 * M0;
    forma(`M${112 - nx} 214 C${112 - nx} 250 ${112 - nx} 272 ${104 - nx} 288 C${88 - nx} 306 36 312 4 346 L296 346 C264 312 ${212 + nx} 306 ${196 + nx} 288 C${188 + nx} 272 ${188 + nx} 250 ${188 + nx} 214 Z`, g("n"));
    for (const s of LADOS) {
      traco(`M${X(s, 184)} 268 C${X(s, 178)} 290 ${X(s, 170)} 306 ${X(s, 159)} 318`, 1.1, 0.28); traco(`M${X(s, 160)} 320 C${X(s, 186)} 314 ${X(s, 214)} 318 ${X(s, 238)} 312`, 1.1, 0.25);
      ruga(s, `M${X(s, 162)} 266 C${X(s, 164)} 278 ${X(s, 165)} 290 ${X(s, 167)} 302`, 0.7 * (1 - e.pescoco));
      forma(`M${X(s, 221)} 128 C${X(s, 231)} 117 ${X(s, 239)} 127 ${X(s, 237)} 143 C${X(s, 235)} 158 ${X(s, 230)} 170 ${X(s, 219)} 172 Z`, pele[1]);
      traco(`M${X(s, 226)} 132 C${X(s, 233)} 128 ${X(s, 234)} 140 ${X(s, 230)} 152`, 1.1, 0.4);
    }
    ruga(1, "M126 268 C140 274 160 274 174 268", 0.55 * (1 - e.pescoco)); ruga(1, "M122 283 C138 289 162 289 178 283", 0.5 * (1 - e.pescoco));
    // rosto
    const face = forma(contorno(e, ti), g("p"), { class: "dc-face2", stroke: TR, "stroke-opacity": ".32", "stroke-width": 1 }); svg.appendChild(dentro);
    for (const s of LADOS) {
      luz("s", X(s, 219), 112, 15, 34, 0.55 * (1 - 0.7 * e.temporas)); // têmpora
      luz("s", X(s, 205), 200, 17, 32, 0.6 - 0.25 * e.masseter); // embaixo da maçã
      luz("l", X(s, 191), 163, 19, 11, 0.55 + 0.45 * e.malar); // luz na maçã do rosto
      luz("b", X(s, 189), 174, 22, 13, ti.m ? 0.2 : ti.v ? 0.3 : 0.5);
      luz("s", X(s, 171), 128, 12, 13, 0.6); // canto interno do olho e lado do nariz
      luz("s", X(s, 184), 151, 17, 6, (ti.v ? 0.9 : 0.4) * (1 - e.olheira));
    }
    luz("l", 150, 84, 40, 20, 0.55); luz("s", 150, 230, 17, 5, 0.75); luz("l", 150, 246, 13, 8, 0.35 + 0.5 * e.mento);
    // testa e glabela
    for (const [d, op] of [["M116 78 C134 73 166 73 184 78", 0.6], ["M119 90 C137 85 163 85 181 90", 0.6], ["M124 101 C139 97 161 97 176 101", 0.45]]) ruga(1, d, op * (1 - e.frontal));
    for (const s of LADOS) ruga(s, `M${X(s, 155)} 110 C${X(s, 156.5)} 115 ${X(s, 156)} 119 ${X(s, 155)} 123`, 0.8 * (1 - e.glabela));
    luz("l", 150, 44, 46, 22, 0.8); // luz no alto da cabeça
    const lugarM = svg.appendChild(S("g")), sobr = []; let camM = null;
    // sobrancelhas: uma forma só, arco suave (o começo não desce, para não dar cara de bravo); a cauda sobe com toxina nos olhos
    const sb = 2.5 * e.periorb, by = 1.8 * V0 + 1.5 * M0, gr = ti.m ? 1.6 : 0;
    for (const s of LADOS) sobr.push(forma(ti.m
      ? `M${X(s, 166)} ${sc(114 + by)} C${X(s, 176)} ${sc(110.5 + by)} ${X(s, 190)} ${sc(108.5 + by)} ${X(s, 198)} ${sc(110 + by - sb)} C${X(s, 204)} ${sc(111.5 + by - sb)} ${X(s, 208)} ${sc(115 + by - sb)} ${X(s, 211)} ${sc(119.5 + by - sb)} C${X(s, 204)} ${sc(116.5 + by - sb)} ${X(s, 192)} ${sc(115 + by)} ${X(s, 184)} ${sc(116.5 + by)} C${X(s, 177)} ${sc(118 + by)} ${X(s, 171)} ${sc(119.5 + by)} ${X(s, 166)} ${sc(120 + by)} C${X(s, 164.5)} ${sc(118 + by)} ${X(s, 164.5)} ${sc(116 + by)} ${X(s, 166)} ${sc(114 + by)} Z`
      : `M${X(s, 167)} ${sc(114.5 + by)} C${X(s, 176)} ${sc(110 + by)} ${X(s, 187)} ${sc(106 + by)} ${X(s, 196)} ${sc(107.5 + by - sb)} C${X(s, 203)} ${sc(109 + by - sb)} ${X(s, 208)} ${sc(113.5 + by - sb)} ${X(s, 212)} ${sc(119 + by - sb)} C${X(s, 206)} ${sc(114.8 + by - sb)} ${X(s, 200)} ${sc(112 + by - sb)} ${X(s, 194)} ${sc(111.8 + by - sb / 2)} C${X(s, 186)} ${sc(111.8 + by)} ${X(s, 177)} ${sc(115.8 + by)} ${X(s, 168)} ${sc(118.8 + by)} C${X(s, 166.4)} ${sc(118 + by)} ${X(s, 166)} ${sc(116 + by)} ${X(s, 167)} ${sc(114.5 + by)} Z`, SOB, { opacity: 0.8, transform: `rotate(${5 * s} ${X(s, 190)} 111)` })); // girada: o começo sobe, tira a cara de bravo
    // olhos: pequenos e apagados, só o contorno (sem íris, pupila nem cílios): ali não se aplica nada, não devem chamar atenção
    for (const s of LADOS) {
      const cai = 1.2 * V0, y = (v) => sc(v + cai), L = "#8C9499";
      forma(`M${X(s, 171.5)} ${y(139.6)} C${X(s, 176)} ${y(134.2)} ${X(s, 181)} ${y(132.4)} ${X(s, 186)} ${y(132.4)} C${X(s, 192)} ${y(132.4)} ${X(s, 196.5)} ${y(134.4)} ${X(s, 200)} ${y(137.6)} C${X(s, 195.5)} ${y(141.4)} ${X(s, 191)} ${y(143)} ${X(s, 185.5)} ${y(143)} C${X(s, 180)} ${y(143)} ${X(s, 175)} ${y(141.8)} ${X(s, 171.5)} ${y(139.6)} Z`, pele[0]);
      traco(`M${X(s, 171.5)} ${y(139.6)} C${X(s, 176)} ${y(134.2)} ${X(s, 181)} ${y(132.4)} ${X(s, 186)} ${y(132.4)} C${X(s, 192)} ${y(132.4)} ${X(s, 196.5)} ${y(134.4)} ${X(s, 200.5)} ${y(137.8)}`, 1.5, 0.85, L);
      traco(`M${X(s, 173)} ${y(140.5)} C${X(s, 177)} ${y(142.4)} ${X(s, 181)} ${y(143)} ${X(s, 185.5)} ${y(143)} C${X(s, 191)} ${y(143)} ${X(s, 195)} ${y(141.4)} ${X(s, 198.5)} ${y(139)}`, 0.8, 0.45, L);
      traco(`M${X(s, 175)} ${y(132.2)} C${X(s, 181)} ${y(128)} ${X(s, 192)} ${y(128)} ${X(s, 199.5)} ${y(132.6)}`, 0.9, 0.4, L); // prega da pálpebra
      for (const [y0, y1] of [[131, 128], [136, 135.5], [141, 143]]) ruga(s, `M${X(s, 211)} ${y0} L${X(s, 218)} ${y1}`, 0.7 * (1 - e.periorb));
      ruga(s, `M${X(s, 171)} 151 C${X(s, 179)} 156 ${X(s, 190)} 156 ${X(s, 198)} 150`, 0.6 * (1 - e.olheira));
      if (ti.v) traco(`M${X(s, 196)} 178 C${X(s, 192)} 188 ${X(s, 187)} 194 ${X(s, 182)} 198`, 1, 0.35 * (1 - e.malar));
    }
    // nariz: luz no dorso (reto com preenchimento), sombra dos lados, asas e narinas
    const an = 1.8 * M0, gb = 1 - e.nariz;
    for (const s of LADOS) {
      luz("s", X(s, 160 + an), 158, 6, 24, 0.55);
      traco(`M${X(s, 157)} 131 C${X(s, 155.5)} 142 ${X(s, sc(156 + 2 * gb))} 150 ${X(s, 156)} 160`, 1, 0.1 + 0.12 * gb);
      traco(`M${X(s, 160 + an)} 170 C${X(s, 166 + an)} 173 ${X(s, 166 + an)} 182 ${X(s, 159 + an)} 182.500`, 1.4, 0.6);
      forma(`M${X(s, 152.5)} 183.500 C${X(s, 155)} 180 ${X(s, 160 + an)} 179.500 ${X(s, 160.5 + an)} 182 C${X(s, 158)} 184.500 ${X(s, 155)} 184.800 ${X(s, 152.5)} 183.500 Z`, "#6B7176", { opacity: 0.7 });
    }
    luz("l", 150, 150, 3.6, 24, 0.9); luz("l", 150, 173, 7, 6, 0.7); traco("M146 185 C148.500 187 151.500 187 154 185", 1.2, 0.5);
    // sulco nasogeniano, marionete, mandíbula
    for (const s of LADOS) {
      traco(`M${X(s, 165)} 183 C${X(s, 172)} 190 ${X(s, 176)} 199 ${X(s, 177)} 208`, 1.1, (ti.v ? 0.65 : 0.14) * (1 - e.sulco));
      ruga(s, `M${X(s, 178)} 216 C${X(s, 181)} 223 ${X(s, 181)} 230 ${X(s, 178)} 237`, 0.6 * (1 - e.comissura));
      if (ti.v) traco(`M${X(s, 199)} 224 C${X(s, 194)} 236 ${X(s, 187)} 242 ${X(s, 179)} 246`, 1, 0.4 * (1 - e.mandibula));
      traco(`M${X(s, 153)} 190 L${X(s, 154.5)} ${sc(198 - 3 * e.labSup)}`, 1, 0.28);
      if (ti.v) for (const x of [158, 163, 168]) traco(`M${X(s, x)} 195 L${X(s, x + 0.8)} 199`, 0.9, 0.35 * (1 - e.labSup));
    }
    // lábios: mais cheios com preenchimento; mais finos no homem e no 60+
    const base = (ti.m ? 0 : 1.8) - 1.8 * V0, a = 6 * e.labSup + base, b = 7 * e.labInf + base * 1.2, arco = ti.m ? 0.9 : 2;
    forma(`M123.500 208 C132 ${sc(205 - a / 3)} 139 ${sc(201 - a)} 144.500 ${sc(200.8 - a)} C147 ${sc(200.6 - a)} 148.500 ${sc(201 - a + arco)} 150 ${sc(201.2 - a + arco)} C151.500 ${sc(201 - a + arco)} 153 ${sc(200.6 - a)} 155.500 ${sc(200.8 - a)} C161 ${sc(201 - a)} 168 ${sc(205 - a / 3)} 176.500 208 C168 210.500 159 209.200 150 210.600 C141 209.200 132 210.500 123.500 208 Z`, g("ls"));
    forma(`M123.500 208 C132 210.500 141 209.200 150 210.600 C159 209.200 168 210.500 176.500 208 C169 ${sc(217.5 + b)} 159 ${sc(220.5 + b)} 150 ${sc(220.5 + b)} C141 ${sc(220.5 + b)} 131 ${sc(217.5 + b)} 123.500 208 Z`, g("li"));
    traco("M122.500 207.200 C131 211 141 209.400 150 210.800 C159 209.400 169 211 177.500 207.200", 1.5, 0.75, "#5E6468"); luz("l", 150, sc(215 + b * 0.55), 12, 2.6, 0.55);
    // toque: as regiões (também pelo teclado) e qualquer lugar do rosto
    const tem = new Set((hof.aplicacoes || []).map((x) => x && x.regiao));
    for (const [nome, cx, cy, rx, ry] of REG) {
      const r = S("ellipse", { cx, cy, rx, ry, class: "dc-reg" + (tem.has(nome) ? " tem" : ""), tabindex: 0, role: "button", "aria-label": nome });
      r.appendChild(S("title")).textContent = nome;
      r.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); aoEscolher(nome, cx, cy); } });
      svg.appendChild(r);
    }
    svg.addEventListener("click", (ev) => {
      const m = svg.getScreenCTM(); if (!m || (ev.target.closest && ev.target.closest(".hof-pt"))) return;
      const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const q = pt.matrixTransform(m.inverse()), nome = regiaoEm(q.x, q.y);
      if (svg.dataset.musc) { const g = document.elementsFromPoint(ev.clientX, ev.clientY).map((x) => x.closest && x.closest(".hm-m")).find(Boolean), i = g ? g.dataset.m : ""; for (const x of camM.querySelectorAll(".hm-m")) x.style.opacity = !i || x.dataset.m === i ? "" : ".42"; if (opts.aoMusculo) opts.aoMusculo(i ? { nome: MUSC[i][0], faz: MUSC[i][1], regiao: MUSC[i][2], x: sc(q.x), y: sc(q.y) } : null); return; }
      if (nome && (face.isPointInFill(q) || nome === "Pescoço" || ev.target.classList.contains("dc-reg"))) aoEscolher(nome, sc(q.x), sc(q.y));
    });
    for (const p of opts.marcas || []) {
      const t = S("g", { class: "hof-pt p" + p.p + (p.id === opts.sel ? " sel" : "") + (p.ok ? " ok" : "") + (p.novo ? " novo" : ""), transform: `translate(${p.x} ${p.y})`, tabindex: 0, role: "button", "aria-label": p.nome || p.t });
      t.append(S("circle", { r: 11, class: "hof-alvo" }), S("circle", { r: p.t ? 6.4 : 3.8 }));
      if (p.t) t.appendChild(S("text", { y: 2.3, "text-anchor": "middle" })).textContent = p.t;
      const vai = () => opts.aoMarca && opts.aoMarca(p.id);
      t.addEventListener("click", vai); t.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); vai(); } });
      svg.appendChild(t);
    }
    svg.musculos = (liga, jaPronto) => {
      if (liga && !camM) { camM = camadaMusculos(id, contorno(e, ti), 7 * M0); camM.style.opacity = "0"; camM.style.transition = "opacity .45s ease"; lugarM.appendChild(camM); for (const x of camM.querySelectorAll(".hm-m")) x.style.transition = "opacity .25s"; if (!jaPronto) camM.getBoundingClientRect(); }
      if (camM) { camM.style.opacity = liga ? "1" : "0"; camM.style.pointerEvents = liga ? "" : "none"; for (const x of camM.querySelectorAll(".hm-m")) x.style.opacity = ""; }
      for (const x of sobr) { x.style.transition = "opacity .45s"; x.style.opacity = liga ? ".3" : ""; } if (liga) svg.dataset.musc = "1"; else delete svg.dataset.musc;
    };
    box.appendChild(svg); if (opts.musculos) svg.musculos(true, true);
    return svg;
  }

  /** R9.15 · histórico da ortodontia: o que foi escrito vira desenho na boca, sem tocar nos dentes.
   *  Ex.: "elástico no 41 puxando pro 11", "colagem de bráquetes de 5 a 5 em cima", "banda no 16 e 26", "corrente do 13 ao 23",
   *  "extração do 14", "retirada do aparelho". Muda st (orto.boca) e devolve o que foi desenhado, em frases curtas. */
  function lerHistorico(txt, st) {
    st.ap = st.ap || {}; st.lig = st.lig || []; st.ext = st.ext || {};
    const t = String(txt || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\d{1,2}\/\d{1,2}(\/\d{2,4})?/g, " ").replace(/\d+\s*(mes|semana|dia|mm|ml|hora|h\b|x\b)/g, " "); // datas, 3/16, "12 meses" não são dentes
    const feito = [], ok = (d) => SUP.includes(d) || INF.includes(d);
    const arco = (d) => (SUP.includes(d) ? SUP : INF);
    const tem = (tp, a, b) => st.lig.some((l) => l.t === tp && ((l.de === a && l.para === b) || (l.de === b && l.para === a)));
    const liga = (tp, a, b) => { if (a === b || tem(tp, a, b)) return; st.lig.push(tp === "elast" ? { t: tp, de: a, para: b, tam: TAM[1] } : { t: tp, de: a, para: b }); };
    for (const fr of t.split(/[.;\n]+|\be depois\b/)) {
      const ds = (fr.match(/\b[1-4][1-8]\b/g) || []).filter(ok);
      const faixa = fr.match(/\b([1-8])\s*(?:a|ate|-)\s*([1-8])\b/), sup = /cima|superior/.test(fr), inf = /baixo|inferior/.test(fr);
      const daFaixa = (n) => [...(inf && !sup ? [] : SUP), ...(sup && !inf ? [] : INF)].filter((d) => Number(d[1]) <= n && !st.ext[d]);
      if (/retirada|remocao|removid|descolagem|tirou o aparelho|fim do tratamento/.test(fr) && /aparelho|braquete|bracket|tratamento/.test(fr) && !ds.length) { st.ap = {}; st.lig = []; feito.push("Aparelho retirado"); continue; }
      const tp = /elastic/.test(fr) ? "elast" : /corrente|cadeia/.test(fr) ? "corr" : /\bmola/.test(fr) ? "mola" : "";
      if (tp && ds.length >= 2) {
        for (let k = 0; k + 1 < ds.length; k += 2) {
          const [a, b] = [ds[k], ds[k + 1]];
          if (tp === "corr" && arco(a) === arco(b)) { // corrente passa dente a dente, presa nos bráquetes
            const ar = arco(a), i = ar.indexOf(a), j = ar.indexOf(b), seq = ar.slice(Math.min(i, j), Math.max(i, j) + 1).filter((d) => !st.ext[d]);
            for (const d of seq) if (!st.ap[d]) st.ap[d] = "braq";
            for (let n = 1; n < seq.length; n++) liga("corr", seq[n - 1], seq[n]);
          } else liga(tp, a, b);
          feito.push((tp === "elast" ? "Elástico " : tp === "corr" ? "Corrente " : "Mola ") + a + "→" + b);
        }
        continue;
      }
      if (/extra[cs]ao|extraid|exodont/.test(fr) && ds.length) {
        for (const d of ds) { st.ext[d] = true; delete st.ap[d]; st.lig = st.lig.filter((l) => l.de !== d && l.para !== d); }
        feito.push("Extração " + ds.join(", ")); continue;
      }
      if (/banda|tubo/.test(fr)) {
        const alvo = ds.length ? ds : ["16", "26", "36", "46"].filter((d) => !st.ext[d]);
        for (const d of alvo) st.ap[d] = "banda"; feito.push("Banda " + alvo.join(", "));
        if (!/braquete|bracket|colagem/.test(fr)) continue;
      }
      if (/braquete|bracket|colagem|colad|recolag/.test(fr)) {
        const alvo = faixa ? daFaixa(Math.max(Number(faixa[1]), Number(faixa[2]))) : ds.length ? ds : /todos|todas/.test(fr) ? daFaixa(7) : [];
        let n = 0; for (const d of alvo) if (st.ap[d] !== "banda") { st.ap[d] = "braq"; n++; }
        if (n) feito.push(n === 1 ? "Bráquete " + alvo.find((d) => st.ap[d] === "braq") : "Bráquetes em " + n + " dentes");
      }
    }
    return feito;
  }

  root.SMDesenhos = { frenteBase: { lay: layFrente, coroa: coroaF }, lerHistorico, partesMovel, faixaArco, bocaOrto, bocaImplante, bocaImplanteFrente, rostoHof, tipoRosto, textoOrto, efeitosHof, totaisHof, resumoHof, regiaoEm, ligaPontosHof, SUP, INF, REG };
})(typeof globalThis !== "undefined" ? globalThis : this);

// Prontudoc R9.15/R9.16 · escaneamento intraoral em 3D (STL, OBJ ou PLY, ou o ZIP do escaneador), sem biblioteca: WebGL próprio.
//   parse(buffer, nome) → { pos, nor, idx, col? } (pura; STL tem os vértices soldados para a luz ficar lisa)
//   arquivos(file) → [{ nome, buf }] do que o dentista escolheu, pelo conteúdo; lerZip(buffer) → [{ nome, buf }] só dos arquivos 3D de dentro do ZIP; arcoDe(nome) → "sup" | "inf" | ""
//   abrir(box, [{ buf, nome, arc }], st, onCh) → arcadas juntas (já vêm em oclusão do escaneador), mostrar/esconder cada uma,
//   vistas de frente, lados e oclusais; "Bráquete", "Movimento" (etapas 0 a 10 e ▶), "Medir" (dois toques = distância em mm), "Tirar".
//   st.marcas = [{ p, n, fim?, arc }], st.medidas = [{ a, b, arc }] (pontos [x,y,z] em mm do arquivo)
(function (root) {
  "use strict";

  // ------------------------------------------------------------ leitura dos arquivos
  function parse(buf, nome) {
    const ext = String(nome || "").toLowerCase().split(".").pop(), u8 = new Uint8Array(buf);
    const cab = new TextDecoder().decode(u8.subarray(0, Math.min(u8.length, 4096)));
    if (ext === "ply" || /^ply\s/.test(cab)) return ply(buf, u8);
    if (ext === "obj") return obj(new TextDecoder().decode(u8));
    return stl(buf, u8);
  }
  function stl(buf, u8) {
    const dv = new DataView(buf), n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0;
    if (n && 84 + n * 50 === buf.byteLength) { // binário
      const pos = new Float32Array(n * 9);
      for (let t = 0; t < n; t++) { const o = 84 + t * 50 + 12; for (let k = 0; k < 9; k++) pos[t * 9 + k] = dv.getFloat32(o + k * 4, true); }
      return solda(pos);
    }
    const txt = new TextDecoder().decode(u8), v = [], re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let m;
    while ((m = re.exec(txt))) v.push(+m[1], +m[2], +m[3]);
    if (!v.length || v.length % 9) throw new Error("Arquivo STL sem triângulos");
    return solda(new Float32Array(v));
  }
  function obj(txt) {
    const v = [], c = [], idx = [];
    for (const ln of txt.split(/\r?\n/)) {
      if (ln.startsWith("v ")) { const p = ln.trim().split(/\s+/); v.push(+p[1], +p[2], +p[3]); if (p.length >= 7) c.push(+p[4], +p[5], +p[6]); }
      else if (ln.startsWith("f ")) {
        const nv = v.length / 3, f = ln.trim().split(/\s+/).slice(1).map((s) => { const i = parseInt(s, 10); return i < 0 ? nv + i : i - 1; });
        for (let k = 1; k + 1 < f.length; k++) idx.push(f[0], f[k], f[k + 1]);
      }
    }
    if (!idx.length) throw new Error("Arquivo OBJ sem faces");
    const pos = new Float32Array(v);
    return { pos, idx: new Uint32Array(idx), nor: normaisSuaves(pos, idx), col: c.length === v.length ? new Float32Array(c.map((x) => (x > 1 ? x / 255 : x))) : null };
  }
  const TAM = { char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 };
  function ler(dv, o, t) {
    switch (t) {
      case "char": case "int8": return dv.getInt8(o);
      case "uchar": case "uint8": return dv.getUint8(o);
      case "short": case "int16": return dv.getInt16(o, true);
      case "ushort": case "uint16": return dv.getUint16(o, true);
      case "int": case "int32": return dv.getInt32(o, true);
      case "uint": case "uint32": return dv.getUint32(o, true);
      case "double": case "float64": return dv.getFloat64(o, true);
      default: return dv.getFloat32(o, true);
    }
  }
  function ply(buf, u8) {
    let fim = 0; const lim = Math.min(u8.length, 65536) - 10;
    for (let i = 0; i < lim; i++) if (u8[i] === 101 && new TextDecoder().decode(u8.subarray(i, i + 10)) === "end_header") { fim = i + 10; while (fim < u8.length && u8[fim] !== 10) fim++; fim++; break; }
    if (!fim) throw new Error("PLY sem cabeçalho");
    const cab = new TextDecoder().decode(u8.subarray(0, fim)).split(/\r?\n/), els = []; let fmt = "ascii";
    for (const l of cab) {
      const p = l.trim().split(/\s+/);
      if (p[0] === "format") fmt = p[1];
      else if (p[0] === "element") els.push({ nome: p[1], n: +p[2], props: [] });
      else if (p[0] === "property" && els.length) els[els.length - 1].props.push(p[1] === "list" ? { lista: true, tn: p[2], ti: p[3], nome: p[4] } : { t: p[1], nome: p[2] });
    }
    if (fmt === "binary_big_endian") throw new Error("PLY big-endian não suportado");
    const ev = els.find((e) => e.nome === "vertex"), ef = els.find((e) => e.nome === "face"); if (!ev || !ef) throw new Error("PLY sem vértices/faces");
    const pos = new Float32Array(ev.n * 3), temCor = ev.props.some((p) => p.nome === "red"), col = temCor ? new Float32Array(ev.n * 3) : null, idx = [];
    const iv = (nm) => ev.props.findIndex((p) => p.nome === nm), ix = iv("x"), iy = iv("y"), iz = iv("z"), ir = iv("red"), ig = iv("green"), ib = iv("blue");
    let nv = 0;
    const guarda = (e, vals) => {
      if (e === ev) { const i = nv++; pos[i * 3] = vals[ix]; pos[i * 3 + 1] = vals[iy]; pos[i * 3 + 2] = vals[iz]; if (col) { col[i * 3] = vals[ir] / 255; col[i * 3 + 1] = vals[ig] / 255; col[i * 3 + 2] = vals[ib] / 255; } }
      else if (e === ef) { const f = vals.find(Array.isArray) || []; for (let k = 1; k + 1 < f.length; k++) idx.push(f[0], f[k], f[k + 1]); }
    };
    if (fmt === "ascii") {
      const ls = new TextDecoder().decode(u8.subarray(fim)).split(/\r?\n/); let li = 0;
      for (const e of els) for (let r = 0; r < e.n; r++) { const t = (ls[li++] || "").trim().split(/\s+/).map(Number); let k = 0; const vals = e.props.map((p) => (p.lista ? t.slice(k + 1, (k += t[k] + 1)) : t[k++])); guarda(e, vals); }
    } else {
      const dv = new DataView(buf); let o = fim;
      for (const e of els) for (let r = 0; r < e.n; r++) {
        const vals = e.props.map((p) => {
          if (!p.lista) { const v = ler(dv, o, p.t); o += TAM[p.t]; return v; }
          const c = ler(dv, o, p.tn); o += TAM[p.tn]; const a = []; for (let k = 0; k < c; k++) { a.push(ler(dv, o, p.ti)); o += TAM[p.ti]; } return a;
        });
        guarda(e, vals);
      }
    }
    return { pos, idx: new Uint32Array(idx), nor: normaisSuaves(pos, idx), col };
  }
  function cruz(p, a, b, c, bruto) {
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (bruto) return [x, y, z];
    const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l];
  }
  // STL repete cada vértice em cada triângulo: junta os iguais (grade de ~0,001 mm) para ter normais suaves e menos memória
  function solda(sopa) {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < sopa.length; i += 3) for (let k = 0; k < 3; k++) { const v = sopa[i + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
    const N = 200001, q = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2], 1e-9) / (N - 1); // chave numérica exata (< 2^53)
    const mapa = new Map(), nv = sopa.length / 3, idx = new Uint32Array(nv), pos = new Float32Array(sopa.length); let u = 0;
    for (let i = 0; i < nv; i++) {
      const o = i * 3, ch = Math.round((sopa[o] - mn[0]) / q) + Math.round((sopa[o + 1] - mn[1]) / q) * N + Math.round((sopa[o + 2] - mn[2]) / q) * N * N;
      let j = mapa.get(ch); if (j === undefined) { j = u++; mapa.set(ch, j); pos[j * 3] = sopa[o]; pos[j * 3 + 1] = sopa[o + 1]; pos[j * 3 + 2] = sopa[o + 2]; }
      idx[i] = j;
    }
    const p = pos.slice(0, u * 3); return { pos: p, idx, nor: normaisSuaves(p, idx) };
  }
  // ZIP do escaneador (ex.: "SCANNER SUPERIOR.stl" + "SCANNER INFERIOR.stl"): diretório central + deflate do próprio navegador
  // zipLista/zipPega leem só o pedaço pedido do arquivo (tomografia de centenas de MB não vai toda para a memória)
  async function zipLista(blob) {
    const cau = Math.max(0, blob.size - 65557), dv = new DataView(await blob.slice(cau).arrayBuffer()); let e = -1;
    for (let i = dv.byteLength - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error("ZIP inválido ou incompleto");
    let tam = dv.getUint32(e + 12, true), ini = dv.getUint32(e + 16, true);
    const grande = (d, o) => d.getUint32(o, true) + d.getUint32(o + 4, true) * 2 ** 32;
    if (e >= 20 && dv.getUint32(e - 20, true) === 0x07064b50) { const z = new DataView(await blob.slice(grande(dv, e - 12), grande(dv, e - 12) + 56).arrayBuffer()); if (z.getUint32(0, true) === 0x06064b50) { tam = grande(z, 40); ini = grande(z, 48); } } // ZIP64
    const d = new DataView(await blob.slice(ini, ini + tam).arrayBuffer()), u8 = new Uint8Array(d.buffer), out = []; let o = 0;
    while (o + 46 <= d.byteLength && d.getUint32(o, true) === 0x02014b50) {
      const it = { flag: d.getUint16(o + 8, true), met: d.getUint16(o + 10, true), tam: d.getUint32(o + 20, true), loc: d.getUint32(o + 42, true) }, cheio = d.getUint32(o + 24, true), ln = d.getUint16(o + 28, true), lx = d.getUint16(o + 30, true), lc = d.getUint16(o + 32, true);
      it.nome = new TextDecoder().decode(u8.subarray(o + 46, o + 46 + ln));
      for (let q = o + 46 + ln; q + 4 <= o + 46 + ln + lx;) { const id = d.getUint16(q, true), l = d.getUint16(q + 2, true); let r = q + 4; if (id === 1) { if (cheio === 0xffffffff) r += 8; if (it.tam === 0xffffffff) { it.tam = grande(d, r); r += 8; } if (it.loc === 0xffffffff) it.loc = grande(d, r); } q += 4 + l; }
      o += 46 + ln + lx + lc;
      if (!/\/$/.test(it.nome) && !/(^|\/)(__MACOSX(\/|$)|\._|\.DS_Store$)/.test(it.nome)) out.push(it); // R9.31: pasta com ponto no nome também vale
    }
    return out;
  }
  async function zipPega(blob, it) {
    if (it.flag & 1) throw new Error("ZIP com senha: tire a senha e tente de novo");
    const h = new DataView(await blob.slice(it.loc, it.loc + 30).arrayBuffer()), ini = it.loc + 30 + h.getUint16(26, true) + h.getUint16(28, true), d = blob.slice(ini, ini + it.tam);
    if (it.met === 0) return d.arrayBuffer();
    if (it.met !== 8) throw new Error("ZIP com compactação não suportada");
    return new Response(d.stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
  }
  // R9.31: o tablet às vezes entrega o arquivo sem extensão ou com outro nome: quem decide é o conteúdo
  function tipoPor(buf) { // "zip" | "stl" | "ply" | "obj" | ""
    const n = buf.byteLength, u = new Uint8Array(buf, 0, Math.min(n, 4096)), s = String.fromCharCode(...u);
    if (/^PK\x03\x04/.test(s)) return "zip"; if (/^ply\s/.test(s)) return "ply";
    if (n >= 134 && new DataView(buf).getUint32(80, true) * 50 + 84 === n) return "stl"; if (/^\s*solid\b[\s\S]*facet\s+normal/i.test(s)) return "stl";
    return /(^|\n)v\s+-?[\d.]+\s+-?[\d.]+\s+-?[\d.]/.test(s) ? "obj" : "";
  }
  const EXT3D = /\.(stl|obj|ply)$/i, NAO3D = /\.(jpe?g|png|gif|bmp|webp|pdf|xml|html?|txt|json|csv|docx?|xlsx?|mp4|exe|dll|ini|url|mtl)$/i;
  async function lerZip(buf, aceita, prof) { // aceita(nome) opcional: padrão só STL/OBJ/PLY. ZIP dentro do ZIP também abre (até 3 níveis)
    const ok = aceita || ((nm) => EXT3D.test(nm)), blob = new Blob([buf]), out = [], resto = []; prof = prof || 0;
    for (const it of await zipLista(blob)) {
      if (/\.zip$/i.test(it.nome) && prof < 3) out.push(...await lerZip(await zipPega(blob, it), aceita, prof + 1));
      else if (ok(it.nome)) out.push({ nome: it.nome.split("/").pop(), buf: await zipPega(blob, it) });
      else if (!aceita && !NAO3D.test(it.nome) && it.tam > 200) resto.push(it);
    }
    if (!out.length && !aceita) for (const it of resto) { // nenhum com nome conhecido: olha dentro de cada um
      const b = await zipPega(blob, it), k = tipoPor(b), nm = it.nome.split("/").pop(); if (k === "zip" && prof < 3) out.push(...await lerZip(b, aceita, prof + 1)); else if (k) out.push({ nome: nm + "." + k, buf: b });
    }
    return out;
  }
  /** Arquivos 3D de um arquivo escolhido (ZIP, STL, OBJ ou PLY, mesmo sem extensão). Sem nenhum, o erro diz o que tinha dentro. */
  async function arquivos(f) {
    const buf = await f.arrayBuffer(), k = tipoPor(buf); if (k !== "zip" && EXT3D.test(f.name)) return [{ nome: f.name, buf }]; if (k && k !== "zip") return [{ nome: f.name + "." + k, buf }];
    if (k !== "zip") throw new Error("“" + f.name + "” não é ZIP, STL, OBJ nem PLY");
    const l = await lerZip(buf); if (l.length) return l;
    const ex = [...new Set((await zipLista(new Blob([buf]))).map((i) => (/\.[a-z0-9]{1,5}$/i.exec(i.nome) || ["sem extensão"])[0].toLowerCase()))].slice(0, 5);
    throw new Error("Este ZIP não tem STL, OBJ nem PLY" + (ex.length ? " (dentro dele: " + ex.join(", ") + ")" : "") + (ex.includes(".dcm") ? ". Se for tomografia, use o botão Tomografia; se for do escaneador, exporte em STL" : ". No escaneador, exporte em STL"));
  }
  const arcoDe = (nome) => { const s = String(nome || "").toLowerCase(); return /sup|maxil|upper|\bmx\b/.test(s) ? "sup" : /inf|mand|lower|\bmd\b/.test(s) ? "inf" : ""; };
  function normaisSuaves(pos, idx) {
    const n = new Float32Array(pos.length);
    for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, v = cruz(pos, a, b, c, true); for (const j of [a, b, c]) { n[j] += v[0]; n[j + 1] += v[1]; n[j + 2] += v[2]; } }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
    return n;
  }

  // ------------------------------------------------------------ matemática mínima (matrizes 4x4 em coluna, como o WebGL)
  const M = {
    persp(f, a, n, l) { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0]; },
    mul(a, b) { const r = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; },
    rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
    ap(m, v) { const w = v.length > 3 ? v[3] : 1, r = [0, 0, 0, 0]; for (let j = 0; j < 4; j++) r[j] = m[j] * v[0] + m[4 + j] * v[1] + m[8 + j] * v[2] + m[12 + j] * w; return r; },
  };
  function inverte(a) { // inversa 4x4 por cofatores
    const r = new Array(16);
    r[0] = a[5] * a[10] * a[15] - a[5] * a[11] * a[14] - a[9] * a[6] * a[15] + a[9] * a[7] * a[14] + a[13] * a[6] * a[11] - a[13] * a[7] * a[10];
    r[4] = -a[4] * a[10] * a[15] + a[4] * a[11] * a[14] + a[8] * a[6] * a[15] - a[8] * a[7] * a[14] - a[12] * a[6] * a[11] + a[12] * a[7] * a[10];
    r[8] = a[4] * a[9] * a[15] - a[4] * a[11] * a[13] - a[8] * a[5] * a[15] + a[8] * a[7] * a[13] + a[12] * a[5] * a[11] - a[12] * a[7] * a[9];
    r[12] = -a[4] * a[9] * a[14] + a[4] * a[10] * a[13] + a[8] * a[5] * a[14] - a[8] * a[6] * a[13] - a[12] * a[5] * a[10] + a[12] * a[6] * a[9];
    r[1] = -a[1] * a[10] * a[15] + a[1] * a[11] * a[14] + a[9] * a[2] * a[15] - a[9] * a[3] * a[14] - a[13] * a[2] * a[11] + a[13] * a[3] * a[10];
    r[5] = a[0] * a[10] * a[15] - a[0] * a[11] * a[14] - a[8] * a[2] * a[15] + a[8] * a[3] * a[14] + a[12] * a[2] * a[11] - a[12] * a[3] * a[10];
    r[9] = -a[0] * a[9] * a[15] + a[0] * a[11] * a[13] + a[8] * a[1] * a[15] - a[8] * a[3] * a[13] - a[12] * a[1] * a[11] + a[12] * a[3] * a[9];
    r[13] = a[0] * a[9] * a[14] - a[0] * a[10] * a[13] - a[8] * a[1] * a[14] + a[8] * a[2] * a[13] + a[12] * a[1] * a[10] - a[12] * a[2] * a[9];
    r[2] = a[1] * a[6] * a[15] - a[1] * a[7] * a[14] - a[5] * a[2] * a[15] + a[5] * a[3] * a[14] + a[13] * a[2] * a[7] - a[13] * a[3] * a[6];
    r[6] = -a[0] * a[6] * a[15] + a[0] * a[7] * a[14] + a[4] * a[2] * a[15] - a[4] * a[3] * a[14] - a[12] * a[2] * a[7] + a[12] * a[3] * a[6];
    r[10] = a[0] * a[5] * a[15] - a[0] * a[7] * a[13] - a[4] * a[1] * a[15] + a[4] * a[3] * a[13] + a[12] * a[1] * a[7] - a[12] * a[3] * a[5];
    r[14] = -a[0] * a[5] * a[14] + a[0] * a[6] * a[13] + a[4] * a[1] * a[14] - a[4] * a[2] * a[13] - a[12] * a[1] * a[6] + a[12] * a[2] * a[5];
    r[3] = -a[1] * a[6] * a[11] + a[1] * a[7] * a[10] + a[5] * a[2] * a[11] - a[5] * a[3] * a[10] - a[9] * a[2] * a[7] + a[9] * a[3] * a[6];
    r[7] = a[0] * a[6] * a[11] - a[0] * a[7] * a[10] - a[4] * a[2] * a[11] + a[4] * a[3] * a[10] + a[8] * a[2] * a[7] - a[8] * a[3] * a[6];
    r[11] = -a[0] * a[5] * a[11] + a[0] * a[7] * a[9] + a[4] * a[1] * a[11] - a[4] * a[3] * a[9] - a[8] * a[1] * a[7] + a[8] * a[3] * a[5];
    r[15] = a[0] * a[5] * a[10] - a[0] * a[6] * a[9] - a[4] * a[1] * a[10] + a[4] * a[2] * a[9] + a[8] * a[1] * a[6] - a[8] * a[2] * a[5];
    const det = a[0] * r[0] + a[1] * r[4] + a[2] * r[8] + a[3] * r[12]; if (!det) return null;
    return r.map((v) => v / det);
  }

  // ------------------------------------------------------------ cores (o STL não traz cor): dente branco e gengiva coral
  // R9.86: o dente é separado da gengiva pela dobra (sulco côncavo) onde um encontra o outro.
  //  1) o plano de mordida sai da ponta dos dentes em cada direção; onde falta dente, a crista fica acima dele e não vira dente;
  //  2) curvatura de cada ponto (côncavo > 0); a altura mediana das dobras diz se é dente de leite;
  //  3) certezas: ponta = dente; fim do escaneamento, fundo e céu da boca = gengiva;
  //  4) o resto fica com quem o alcança sem atravessar a dobra (passeio aleatório na malha, resolvido por gradiente conjugado).
  // shortcut: não separa um dente do outro; para mover dente sozinho, segmentar por dente.
  function separa(m) {
    const pos = m.pos, I = m.idx, NO = m.nor, nv = pos.length / 3, s = m.arc === "sup" ? 1 : -1, NB = 48;
    let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
    for (let i = 0; i < nv; i++) { const x = pos[i * 3], z = pos[i * 3 + 2]; if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (z < mnz) mnz = z; if (z > mxz) mxz = z; }
    const arco = mxx - mnx > 42 && mxz - mnz > 28, cx = (mnx + mxx) / 2, cz = mnz + (mxz - mnz) * 0.42; // menos que isso = só um lado ou só a frente: o meio não serve de centro
    const bins = Array.from({ length: NB }, () => []), ang = new Float32Array(nv), rad = new Float32Array(nv), bin = (a) => Math.min(NB - 1, Math.floor((a + Math.PI) / (2 * Math.PI) * NB));
    for (let i = 0; i < nv; i++) { const x = pos[i * 3] - cx, z = pos[i * 3 + 2] - cz; ang[i] = Math.atan2(x, z); rad[i] = Math.hypot(x, z); if (i % 3 === 0) bins[bin(ang[i])].push(i); }
    // ponta de cada direção e o plano de mordida: curva suave por baixo, que não liga para onde falta dente
    const lo = []; bins.forEach((b, q) => { if (b.length < 30) return; b.sort((x, y) => s * (pos[x * 3 + 1] - pos[y * 3 + 1])); const v = b[Math.floor(b.length * 0.02)], x = (pos[v * 3] - cx) / 30, z = (pos[v * 3 + 2] - cz) / 30; lo.push({ q, f: [1, x, z, x * x, z * z], y: s * pos[v * 3 + 1], w: 1 }); });
    if (!lo.length) return null;
    let co = [0, 0, 0, 0, 0]; const sobra = (p) => p.y - p.f.reduce((a, f, i) => a + f * co[i], 0);
    for (let r = 0; r < 25; r++) {
      const A = Array.from({ length: 5 }, (_, i) => Array.from({ length: 6 }, (_, j) => (i === j ? (i > 2 ? 0.3 : 1e-6) : 0))); for (const p of lo) for (let i = 0; i < 5; i++) { for (let j = 0; j < 5; j++) A[i][j] += p.w * p.f[i] * p.f[j]; A[i][5] += p.w * p.f[i] * p.y; }
      for (let i = 0; i < 5; i++) { let k = i; for (let j = i + 1; j < 5; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j; [A[i], A[k]] = [A[k], A[i]]; for (let j = 0; j < 5; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let q = i; q < 6; q++) A[j][q] -= f * A[i][q]; } }
      co = A.map((l, i) => l[5] / l[i]); for (const p of lo) { const e = sobra(p); p.w = e > 0 ? 1 / (1 + (e / 0.8) ** 2) : 1.5; }
    }
    const occ = new Float32Array(NB).fill(NaN), tem = new Uint8Array(NB); for (const p of lo) { const e = sobra(p); tem[p.q] = e < 4.2 ? 1 : 0; occ[p.q] = e < 4.2 ? p.y : p.y - e; }
    const cheio = occ.map((v) => !isNaN(v)); for (let k = 0; k < NB; k++) if (!cheio[k]) for (let d = 1; d < NB; d++) { const a = (k + d) % NB, b = (k - d + NB) % NB; if (cheio[a]) { occ[k] = occ[a]; break; } if (cheio[b]) { occ[k] = occ[b]; break; } }
    const occA = (a) => { const f = (a + Math.PI) / (2 * Math.PI) * NB - 0.5, k = Math.floor(f), t = f - k; return occ[(k + NB) % NB] * (1 - t) + occ[(k + 1) % NB] * t; };
    const h = new Float32Array(nv), lim = new Float32Array(nv);
    for (let i = 0; i < nv; i++) { const c = Math.cos(ang[i]); h[i] = s * pos[i * 3 + 1] - occA(ang[i]); lim[i] = arco ? 7 + 3.5 * (c > 0 ? c * c : 0) : 8.5; } // coroa: ~10,5 mm na frente, ~7 mm atrás
    // vizinhos (CSR)
    const off = new Uint32Array(nv + 1); for (let i = 0; i < I.length; i++) off[I[i] + 1] += 2;
    for (let i = 0; i < nv; i++) off[i + 1] += off[i];
    const fill = off.slice(0, nv), adj = new Uint32Array(off[nv]);
    for (let i = 0; i < I.length; i += 3) for (let a = 0; a < 3; a++) { const v = I[i + a]; adj[fill[v]++] = I[i + (a + 1) % 3]; adj[fill[v]++] = I[i + (a + 2) % 3]; }
    const media = (src, voltas) => { let a = src; for (let r = 0; r < voltas; r++) { const b = new Float32Array(nv); for (let v = 0; v < nv; v++) { let t = a[v], c = 1; for (let j = off[v]; j < off[v + 1]; j++) { t += a[adj[j]]; c++; } b[v] = t / c; } a = b; } return a; };
    let k = new Float32Array(nv);
    for (let v = 0; v < nv; v++) { let t = 0, c = 0; const o = v * 3; for (let j = off[v]; j < off[v + 1]; j++) { const u = adj[j] * 3, dx = pos[u] - pos[o], dy = pos[u + 1] - pos[o + 1], dz = pos[u + 2] - pos[o + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > 0) { t += (NO[o] * dx + NO[o + 1] * dy + NO[o + 2] * dz) / d2; c++; } } k[v] = c ? 2 * t / c : 0; }
    k = media(k, 2);
    let e = 1; { const q = []; for (let v = 0; v < nv; v++) if (k[v] > 0.45 && h[v] > 2.2 && h[v] < lim[v] * 1.5) q.push(h[v] / lim[v]); if (q.length > 300) { q.sort((x, y) => x - y); const md = q[q.length >> 1]; if (md < 0.58) e = Math.max(0.62, md / 0.66); } if (e < 1) for (let v = 0; v < nv; v++) lim[v] *= e; } // dente de leite: coroa mais curta
    // certezas: 1 = dente, 0 = gengiva, −1 = a conta decide
    const rb = Array.from({ length: NB }, () => []), rIn = new Float32Array(NB).fill(NaN), ponta = (v) => h[v] < 0.8 && k[v] < -0.12, fixo = new Int8Array(nv).fill(-1);
    if (arco) { for (let v = 0; v < nv; v++) if (ponta(v) && tem[bin(ang[v])]) rb[bin(ang[v])].push(rad[v]); rb.forEach((b, q) => { if (b.length >= 10) { b.sort((x, y) => x - y); rIn[q] = b[Math.floor(b.length * 0.03)]; } }); }
    const beira = (v) => { for (let j = off[v]; j < off[v + 1]; j++) { let n = 0; for (let q = off[v]; q < off[v + 1]; q++) if (adj[q] === adj[j]) n++; if (n === 1) return true; } return false; };
    for (let v = 0; v < nv; v++) {
      const q = bin(ang[v]), d = rIn[q] - rad[v]; // d = quanto está para dentro das pontas (NaN = não sei)
      if (tem[q] && (ponta(v) || h[v] < lim[v] * 0.3)) fixo[v] = 1;
      else if (h[v] > lim[v] + 2.5 || (s > 0 ? d > lim[v] - 2 * e && h[v] > 2 : d > 7 && h[v] > lim[v] * 0.6) || (h[v] > lim[v] * 0.62 && beira(v))) fixo[v] = 0;
    }
    const w = new Float32Array(adj.length), dg = new Float64Array(nv), b = new Float64Array(nv), x = new Float64Array(nv), r = new Float64Array(nv), p = new Float64Array(nv), Ap = new Float64Array(nv);
    for (let v = 0; v < nv; v++) {
      for (let j = off[v]; j < off[v + 1]; j++) dg[v] += w[j] = 1e-4 + Math.exp(-12 * Math.max(0, Math.max(k[adj[j]], k[v]) - 0.12));
      const d = rIn[bin(ang[v])] - rad[v], pd = 0.01 * Math.max(0, 1 - h[v] / (lim[v] * 0.6)), pg = 0.01 * (Math.max(0, h[v] / lim[v] - 1) + (s > 0 && h[v] > 2 && d > 0 ? Math.max(0, (d - 2 * e - (lim[v] - 7 * e) * 0.6) / 3) : 0));
      dg[v] += pd + pg + 1e-9; b[v] = pd; x[v] = fixo[v] >= 0 ? fixo[v] : h[v] < lim[v] * 0.8 ? 1 : 0;
    }
    const mul = (a) => { for (let v = 0; v < nv; v++) { if (fixo[v] >= 0) continue; let t = dg[v] * a[v]; for (let j = off[v]; j < off[v + 1]; j++) t -= w[j] * a[adj[j]]; Ap[v] = t; } };
    mul(x); let rz = 0; for (let v = 0; v < nv; v++) if (fixo[v] < 0) { r[v] = b[v] - Ap[v]; p[v] = r[v] / dg[v]; rz += r[v] * p[v]; }
    const fim = rz * 1e-7;
    for (let volta = 0; volta < 600 && rz > fim; volta++) {
      mul(p); let pa = 0; for (let v = 0; v < nv; v++) pa += p[v] * Ap[v]; if (!pa) break; const al = rz / pa; let r2 = 0;
      for (let v = 0; v < nv; v++) if (fixo[v] < 0) { x[v] += al * p[v]; r[v] -= al * Ap[v]; r2 += r[v] * r[v] / dg[v]; }
      const be = r2 / rz; rz = r2; for (let v = 0; v < nv; v++) if (fixo[v] < 0) p[v] = r[v] / dg[v] + be * p[v];
    }
    const dente = new Float32Array(nv); for (let v = 0; v < nv; v++) dente[v] = x[v] >= 0.5 ? 1 : 0;
    return { w: media(dente, 2), h, lim, k };
  }
  /** Malha mais leve, com pontos a cada mm milímetros: a conta fica igual em qualquer escâner e não trava o tablet. de[v] = ponto novo de cada antigo. */
  function reduz(m, mm) {
    const { pos, nor, idx } = m, nv = pos.length / 3, T = new Map(), de = new Uint32Array(nv), P = [], N = [], C = [];
    for (let v = 0; v < nv; v++) { const c = (Math.floor(pos[v * 3] / mm) + 2048) * 16777216 + (Math.floor(pos[v * 3 + 1] / mm) + 2048) * 4096 + Math.floor(pos[v * 3 + 2] / mm) + 2048; let q = T.get(c); if (q === undefined) { T.set(c, q = C.length); C.push(0); P.push(0, 0, 0); N.push(0, 0, 0); } de[v] = q; C[q]++; for (let i = 0; i < 3; i++) { P[q * 3 + i] += pos[v * 3 + i]; N[q * 3 + i] += nor[v * 3 + i]; } }
    for (let q = 0; q < C.length; q++) { const l = Math.hypot(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]) || 1; for (let i = 0; i < 3; i++) { P[q * 3 + i] /= C[q]; N[q * 3 + i] /= l; } }
    const J = []; for (let i = 0; i < idx.length; i += 3) { const a = de[idx[i]], b = de[idx[i + 1]], c = de[idx[i + 2]]; if (a !== b && b !== c && c !== a) J.push(a, b, c); }
    return { m: { pos: Float32Array.from(P), nor: Float32Array.from(N), idx: Uint32Array.from(J), arc: m.arc }, de };
  }
  // Devolve { col, dente } (dente = 0..1 por vértice).
  function pintar(m) {
    const pos = m.pos, I = m.idx, arc = m.arc, nv = pos.length / 3;
    if ((arc !== "sup" && arc !== "inf") || !I || !I.length) return null;
    let q = 0; const pulo = 3 * Math.max(1, Math.floor(I.length / 3 / 4000)), am = Math.ceil(I.length / pulo); for (let i = 0; i < I.length; i += pulo) q += mm([0, 1, 2].map((c) => pos[I[i] * 3 + c]), [0, 1, 2].map((c) => pos[I[i + 1] * 3 + c])) / am; // distância média entre os pontos
    let S = null; if (q < 0.24 || nv > 150000) { const L = reduz(m, Math.max(0.3, q * Math.sqrt(nv / 150000))), r = separa(L.m); if (r) { S = {}; for (const c of ["w", "h", "lim", "k"]) { const a = S[c] = new Float32Array(nv); for (let v = 0; v < nv; v++) a[v] = r[c][L.de[v]]; }
      for (let volta = 0; volta < 3; volta++) { const a = Float32Array.from(S.w), n = new Uint8Array(nv).fill(1); for (let i = 0; i < I.length; i++) { const u = I[i], v = I[i % 3 === 2 ? i - 2 : i + 1]; if (n[u] < 250) { a[u] += S.w[v]; n[u]++; } } for (let v = 0; v < nv; v++) S.w[v] = a[v] / n[v]; } } } else S = separa(m);
    if (!S) return null; const { w, h, lim, k } = S;
    // cor: dente branco com leve marfim no colo, gengiva coral mais escura para o fundo; dobras côncavas escurecem (sombra)
    const DE = [0.975, 0.965, 0.94], CE = [0.94, 0.9, 0.82], GE = [0.96, 0.52, 0.49], GF = [0.84, 0.37, 0.37], col = new Float32Array(nv * 3);
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let v = 0; v < nv; v++) {
      const cervical = sm(lim[v] * 0.45, lim[v], h[v]) * 0.7, fundo = sm(lim[v] + 1, lim[v] + 8, h[v]), ao = 1 - Math.min(0.32, Math.max(0, k[v]) * 0.22);
      for (let q = 0; q < 3; q++) { const d = DE[q] + (CE[q] - DE[q]) * cervical, g = GE[q] + (GF[q] - GE[q]) * fundo; col[v * 3 + q] = (g + (d - g) * w[v]) * ao; }
    }
    return { col, dente: w };
  }

  // ------------------------------------------------------------ visualizador
  // R9.18: cada vértice pode andar com até dois dentes (mv = dente, peso, dente, peso); infla = película do alinhador
  const VS = "attribute vec3 p, n, c; attribute vec4 mv4; uniform mat4 mvp, mv; uniform vec4 Q[17]; uniform vec3 C[17], D[17]; uniform float infla; varying vec3 vn, vc, vp; varying float vk;" +
    "vec3 rq(vec4 q, vec3 v){ return v + 2.0*cross(q.xyz, cross(q.xyz,v) + q.w*v); }" +
    "void main(){ int a = int(mv4.x+.5), b = int(mv4.z+.5); vec3 P = p + n*infla; vec3 A = rq(Q[a],P-C[a])+C[a]+D[a]-P, B = rq(Q[b],P-C[b])+C[b]+D[b]-P;" +
    "vec4 X = vec4(P + A*mv4.y + B*mv4.w, 1.0); vec3 N = n + (rq(Q[a],n)-n)*mv4.y + (rq(Q[b],n)-n)*mv4.w; gl_Position = mvp*X; vn = mat3(mv)*N; vc = c; vp = (mv*X).xyz; vk = mv4.z; }";
  // R9.19: estúdio com duas janelas de luz refletidas (porcelana), gengiva úmida, sombra das frestas na cor e fundo da boca mais escuro.
  // vidro > 0 = plástico transparente (alinhador, placa) · vidro < 0 = metal
  const FS = "precision mediump float; varying vec3 vn, vc, vp; varying float vk; uniform float vidro, forca; uniform vec2 prof;" +
    "float jan(vec3 r, vec3 d, vec3 x, vec3 y, float a, float b, float s){ float k = dot(r,d); if(k<=0.0) return 0.0; vec2 q = abs(vec2(dot(r,x),dot(r,y))/k); return (1.0-smoothstep(a-s,a+s,q.x))*(1.0-smoothstep(b-s,b+s,q.y)); }" +
    "void main(){ vec3 N = normalize(vn); if(!gl_FrontFacing) N = -N; vec3 V = normalize(-vp), R = reflect(-V,N); float nv = max(dot(N,V),0.0), f = pow(1.0-nv,4.0);" +
    "vec3 L1 = normalize(vec3(.42,.62,.75)), L2 = normalize(vec3(-.85,.1,.5)); float a = dot(N,L1), luz = clamp((a+.3)/1.3,0.0,1.0); luz = luz*luz*(3.0-2.0*luz);" +
    "float ceu = N.y*.5+.5, w = luz*.66 + clamp((dot(N,L2)+.4)/1.4,0.0,1.0)*.2 + nv*.14;" +
    "vec3 X1 = normalize(cross(vec3(0,1,0),L1)), X2 = normalize(cross(vec3(0,1,0),L2));" +
    "float s = vidro<0.0 ? .22 : .10, j1 = jan(R,L1,X1,cross(L1,X1),.34,.5,s), j2 = jan(R,L2,X2,cross(L2,X2),.22,.8,s), largo = jan(R,L1,X1,cross(L1,X1),.5,.6,.45);" +
    "if(vidro>0.0 && vidro<2.0){ float k = j1*.5 + j2*.3, al = clamp(vidro + f*.55 + k,0.0,1.0); gl_FragColor = vec4(vc*(.55+.5*w)*(vidro+f*.55) + vec3(k), al); return; }" +
    // R9.55: raiz vista por dentro da gengiva (3), a mesma raiz fora da gengiva (4), o canal (5) e a sombra macia em volta dela (6)
    "if(vidro>5.5){ gl_FragColor = vec4(vc*vec3(.62,.30,.30), forca*.5*smoothstep(.0,.55,nv)*smoothstep(.02,.22,vk)); return; }" +
    "if(vidro>4.5){ gl_FragColor = vec4(vc*(.62+.5*w) + vec3(j1*.34+j2*.16+largo*.06), forca*smoothstep(.05,.4,nv)*smoothstep(.0,.07,vk)); return; }" +
    "if(vidro>2.5){ vec3 r = vc*mix(vec3(.60,.47,.42), vec3(1.05,1.03,1.0), smoothstep(.08,.82,w)) + vec3(largo*.05 + j1*.05)*vec3(1.0,.97,.9); if(vidro>3.5){ gl_FragColor = vec4(r,1.0); return; }" +
    " r = mix(r, vec3(.93,.58,.54), .62*pow(1.0-nv,2.2)); gl_FragColor = vec4(r, forca*smoothstep(.0,.38,nv)*mix(.45,1.0,smoothstep(.0,.13,vk))); return; }" +
    "float fun = 1.0 - .34*smoothstep(-.15,.85,(-vp.z-prof.x)/prof.y);" +
    "if(vidro<0.0){ vec3 m = vc*(.34 + .5*w + .22*ceu) + vec3(j1*.55 + j2*.3) + vec3(.25)*f; gl_FragColor = vec4(m*mix(1.0,fun,.6),1.0); return; }" +
    "float d = smoothstep(.72,.84,vc.g/max(vc.r,.01));" +
    "vec3 som = mix(vec3(.56,.40,.44), vec3(.66,.63,.66), d), cl = mix(vec3(1.06,1.03,1.02), vec3(1.0,.995,.98), d), c = vc*mix(som, cl, smoothstep(.12,.92,w))*(.93+.07*ceu)*fun;" +
    "c += mix(vec3(largo*.09 + (j1*.13+j2*.05)), vec3((j1*.22+j2*.11)*(.55+f) + largo*.02), d)*mix(1.0,fun,.5) + mix(vec3(.10,.05,.05), vec3(.07,.075,.085), d)*f;" +
    "gl_FragColor = vec4(c,1.0); }";
  // [nome, yaw, pitch, mostra] — o escaneador entrega Y para cima e a frente da boca para +Z
  const VISTAS = [["Frente", 0, 0.1, ""], ["Direita", Math.PI / 2, 0, ""], ["Esquerda", -Math.PI / 2, 0, ""], ["Oclusal sup.", 0, -Math.PI / 2, "sup"], ["Oclusal inf.", Math.PI, Math.PI / 2, "inf"]];
  const COR = { sup: [0.94, 0.91, 0.85], inf: [0.9, 0.88, 0.84], "": [0.93, 0.9, 0.84] };
  const SVGNS = "http://www.w3.org/2000/svg", E = (tg, at) => { const e = document.createElementNS(SVGNS, tg); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const mm = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const ICS = { trava: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', solta: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/>', girar: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/>', tela: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', medir: '<path d="M3 16.5 16.5 3 21 7.5 7.5 21zM7 12.5l2 2M10 9.5l2.6 2.6M13 6.500l2 2"/>', lupa: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21M10.500 7.800v5.400M7.800 10.500h5.400"/>', perto: '<path d="M12 5v14M5 12h14"/>', longe: '<path d="M5 12h14"/>', mais: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', foto: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>' };
  // desenho dos três aparelhos nos botões
  const APS = { braq: ["Fixo", '<rect x="8" y="8" width="8" height="8" rx="2"/><path d="M2 12h6M16 12h6M12 8v8"/>'], alin: ["Invisível", '<path d="M4 7c0 9 3 12 8 12s8-3 8-12c0-1.600-2.500-1.600-2.700 0-.3 5-1.700 7.500-5.300 7.500S7 12 6.700 7C6.500 5.400 4 5.400 4 7z"/>'], rem: ["Móvel", '<path d="M5 17c0-7 3-11 7-11s7 4 7 11c-4-2-10-2-14 0zM5 17l-2-3M19 17l2-3"/>'] };
  const lerBonito = () => { try { return localStorage.getItem("pd.scan.bonito") !== "nao"; } catch (e) { return true; } };
  const lerCor = () => { try { return localStorage.getItem("pd.scan.cor") !== "gesso"; } catch (e) { return true; } };

  // ------------------------------------------------------------ R9.18: aparelhos desenhados (alinhador = película; aqui, bráquetes, fio e placa)
  const V3 = { som: (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], vet: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
  function Malha() { // junta caixas, tubos e folhas numa malha só
    const g = { p: [], n: [], c: [], m: [], i: [] };
    const ve = (p, n, c, w) => { g.p.push(p[0], p[1], p[2]); g.n.push(n[0], n[1], n[2]); g.c.push(c[0], c[1], c[2]); g.m.push(w ? w : 0, w ? 1 : 0, 0, 0); return g.p.length / 3 - 1; };
    g.caixa = (o, ex, ey, ez, a, b, d, cor, w) => { const E = [ex, ey, ez], H = [a / 2, b / 2, d / 2]; for (let q = 0; q < 3; q++) for (const s of [1, -1]) { const n = E[q].map((v) => v * s), u = (q + 1) % 3, v = (q + 2) % 3, k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ve([0, 1, 2].map((r) => o[r] + E[q][r] * H[q] * s + E[u][r] * H[u] * x + E[v][r] * H[v] * y), V3.uni([0, 1, 2].map((r) => n[r] + (E[u][r] * x + E[v][r] * y) * 0.35)), cor, w)); g.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); } };
    g.tubo = (pts, r, cor, w) => { // curva suave pelos pontos
      const P = [], at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < 8; j++) { const t = j / 8, u = t * t, w = u * t, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); P.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * w))); } P.push(pts[pts.length - 1]);
      let ant = -1, up = [0, 1, 0]; P.forEach((p, i) => { const q = V3.uni(V3.som(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)], -1)); let x = V3.vet(up, q); if (Math.hypot(...x) < 0.05) x = V3.vet([1, 0, 0], q); x = V3.uni(x); const y = V3.vet(q, x); let b = 0; for (let k = 0; k < 7; k++) { const a = k / 7 * 2 * Math.PI, n = [0, 1, 2].map((r) => x[r] * Math.cos(a) + y[r] * Math.sin(a)), v = ve(V3.som(p, n, r), n, cor, w); if (!k) b = v; } if (ant >= 0) for (let k = 0; k < 7; k++) { const l = (k + 1) % 7; g.i.push(ant + k, ant + l, b + k, b + k, ant + l, b + l); } ant = b; });
    };
    g.folha = (lin, cor) => { const b = g.p.length / 3, n = lin[0].length; for (const l of lin) for (const p of l) ve(p, [0, 0, 0], cor); for (let r = 0; r + 1 < lin.length; r++) for (let i = 0; i + 1 < n; i++) { const a = b + r * n + i; g.i.push(a, a + 1, a + n, a + n, a + 1, a + n + 1); } const N = normaisSuaves(g.p, g.i); for (let i = b * 3; i < g.p.length; i++) g.n[i] = N[i]; };
    return g;
  }
  const METAL = [0.8, 0.82, 0.86], tp = (d) => d.n % 10;
  const naFace = (d, br, sg) => { const b = (br && br[d.n]) || { m: 0, h: d.hb }; return root.SMBoca.naFace(d, b.m, b.h, sg); }, temBr = (d, br) => !br || br[d.n] !== 0;
  function bracoDe(ds, sg, br) { // bráquetes colados (andam com o dente), com elástico colorido
    const g = Malha(), EL = [0.13, 0.66, 0.74]; for (const d of ds) {
      if (d.sem || !temBr(d, br)) continue; const { p, ex: a, ey: u, ez: f } = naFace(d, br, sg), mol = tp(d) > 5, L = mol ? 4.4 : tp(d) === 1 && sg > 0 ? 3.5 : 2.9, em = (x, y, z) => V3.som(V3.som(V3.som(p, a, x), u, y), f, z);
      g.caixa(em(0, 0, 0.18), a, u, f, L + 0.15, mol ? 2.6 : 3, 0.5, METAL, d.id);
      if (mol) { g.caixa(em(0, 0, 0.95), a, u, f, L, 1.9, 1.2, METAL, d.id); for (const x of [-1, 1]) g.caixa(em(x * L * 0.5, 0, 0.95), a, u, f, 0.35, 2.2, 1.45, METAL, d.id); continue; }
      for (const y of [-1, 1]) { g.caixa(em(0, y * 0.78, 0.8), a, u, f, L * 0.92, 0.85, 0.8, METAL, d.id); for (const x of [-1, 1]) g.caixa(em(x * L * 0.29, y * 1.12, 1.12), a, u, f, L * 0.34, 0.72, 0.62, METAL, d.id); }
      const el = []; for (let k = 0; k <= 12; k++) { const h = k / 12 * 2 * Math.PI, c = Math.cos(h), s = Math.sin(h), q = (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (-1 / 3.4); el.push(em(c * q * L * 0.54, s * q * 1.36, 1.0)); } g.tubo(el, 0.24, EL, d.id);
    } return g;
  }
  function pinosDe(ds, sg) { // relevos de resina do alinhador
    const g = Malha(); for (const d of ds) { const k = tp(d); if (d.sem) continue; if (k !== 3 && k !== 4 && !(k < 3 && d.graus > 15)) continue; const { p, ex, ey, ez } = naFace(d, { [d.n]: { m: 0, h: 0.52 } }, sg); g.caixa(V3.som(p, ez, 0.15), ex, ey, ez, 1.3, 2.5, 0.7, [0.93, 0.9, 0.84], d.id); } return g;
  }
  function fioDe(r, E, tipo, sg, br, mov) { // fio do aparelho fixo, ou arco e grampos do removível, na posição da etapa
    const O = root.SMOrtoAuto, g = Malha(), ord = r.dentes.filter((d) => !d.sem).sort((a, b) => a.s - b.s), arc = sg > 0 ? "sup" : "inf", tem = (k, d, n) => (mov ? !!mov[k][d.n] : tp(d) === n), em = (d, p) => O.aplica(E[d.id], p), f = (d) => [d.fo[0], 0, d.fo[1]], a = (d) => [d.md[0], 0, d.md[1]];
    if (tipo === "braq") { const c = ord.filter((d) => temBr(d, br)); if (c.length > 1) g.tubo(c.map((d) => { const q = naFace(d, br, sg); return em(d, V3.som(q.p, q.ez, 1.12)); }), 0.24, METAL); return { fio: g }; }
    const dois = mov ? (mov.arco[arc] || []).map((n) => r.dentes.find((d) => String(d.n) === String(n))) : [ord.find((d) => tp(d) === 3 && d.i < 8), ord.slice().reverse().find((d) => tp(d) === 3 && d.i > 7)];
    const faixa = dois[0] && dois[1] ? ord.filter((d) => d.s >= Math.min(dois[0].s, dois[1].s) && d.s <= Math.max(dois[0].s, dois[1].s)) : [], c = faixa.length > 1 ? [faixa[0], faixa[faixa.length - 1]] : [];
    if (c[0] && c[1]) { const alt = (d, md, u, e) => em(d, V3.som(V3.som(V3.som(d.fa, a(d), md), [0, sg, 0], u), f(d), e)), l = (d, s) => [em(d, V3.som(d.li, a(d), s * d.larg * 0.55)), alt(d, s * d.larg * 0.55, 2.2, 0.8), alt(d, s * d.larg * 0.42, 6.2, 1.6), alt(d, s * d.larg * 0.05, 6.4, 1.6), alt(d, -s * d.larg * 0.1, 1.6, 0.7)]; const sA = Math.sign((c[0].c[0] - c[1].c[0]) * c[0].md[0] || 1); g.tubo([...l(c[0], sA), ...faixa.slice(1, -1).map((d) => em(d, V3.som(d.fa, f(d), 0.35))), ...l(c[1], -sA).reverse()], 0.36, METAL); }
    for (const d of ord.filter((d) => mov && mov.molad[d.n])) g.tubo([[-0.38, -3.4, -2], [-0.4, -0.5, -0.7], [0.4, -0.5, -0.7], [0.4, 0.6, -1.7], [-0.2, 0.6, -1.7]].map(([x, u, z]) => em(d, V3.som(V3.som(V3.som(d.li, a(d), d.larg * x), [0, -sg, 0], u), f(d), z))), 0.3, METAL); // mola digital: empurra por dentro
    for (const d of ord.filter((d) => tem("adams", d, 6))) g.tubo([em(d, V3.som(d.li, a(d), -d.larg * 0.5)), ...[-0.46, -0.2, 0.2, 0.46].map((k) => em(d, V3.som(V3.som(V3.som(d.fa, a(d), d.larg * k), [0, sg, 0], Math.abs(k) > 0.3 ? 0.6 : 2), f(d), Math.abs(k) > 0.3 ? -0.6 : 0.4))), em(d, V3.som(d.li, a(d), d.larg * 0.5))], 0.36, METAL);
    // placa de acrílico por dentro da arcada
    const den = ord.filter((d) => (mov ? mov.placa[d.n] : tp(d) < 7)), P = Malha(), ps = []; if (den.length < 5) return { fio: g }; den.forEach((d) => { for (const k of [-0.32, 0.32]) ps.push([em(d, V3.som(V3.som(d.li, a(d), d.larg * k), f(d), -0.35)), f(d)]); }); ps.sort((x, y) => (Math.atan2(x[0][0] - r.meio[0], x[0][2] - r.meio[1]) - Math.atan2(y[0][0] - r.meio[0], y[0][2] - r.meio[1])));
    const n = ps.length, lin = []; if (sg > 0) for (let k = 0; k <= 9; k++) { const t = k / 9; lin.push(ps.map(([p], i) => { const q = ps[n - 1 - i][0], mx = (p[0] + q[0]) / 2, mz = Math.min(p[2], (p[2] + q[2]) / 2) - 1.5; return [p[0] + (mx - p[0]) * t, p[1] + 11 * Math.sin(t * Math.PI / 2) * Math.min(1, Math.abs(p[0] - q[0]) / 30 + 0.25), p[2] + (mz - p[2]) * t * 0.6]; })); }
    else for (let k = 0; k <= 5; k++) { const t = k / 5; lin.push(ps.map(([p, m]) => [p[0] - m[0] * (0.4 + 2.2 * t), p[1] - 9.5 * t, p[2] - m[2] * (0.4 + 2.2 * t)])); }
    P.folha(lin, [0.16, 0.66, 0.78]); if (mov && mov.exp[arc]) { const l = lin[sg > 0 ? 5 : 2], i = Math.round((n - 1) * 0.28), a1 = l[i], b1 = l[n - 1 - i], o = [(a1[0] + b1[0]) / 2, sg > 0 ? Math.max(a1[1], b1[1]) + 1 : a1[1], (a1[2] + b1[2]) / 2]; g.caixa(o, [1, 0, 0], [0, 1, 0], [0, 0, 1], 9, 2.6, 4.4, METAL); for (const x of [-1, 1]) g.caixa([o[0] + x * 7, o[1], o[2]], [1, 0, 0], [0, 1, 0], [0, 0, 1], 5, 1, 3, METAL); } return { fio: g, placa: P };
  }

  // a boca de exemplo que cada tela pede: a do odontograma ou a da ortodontia
  function modeloDe(opt, st) {
    const num = (l) => new Set((l || []).map(Number)), BO = opt.boca || {}, OD = opt.odonto, vagas = num(BO.fora), pres = [...vagas].filter((n) => n % 10 === 4 || n % 10 === 5), fechando = () => (st.sim && st.sim.fecha !== undefined ? st.sim.fecha : pres.length > 1);
    return { vagas, fechando, op: (arc) => (OD ? root.SMOdonto3D.op(arc, OD.est || {}, OD.dec) : { reto: !opt.mover, sem: vagas, imp: num(BO.impl), fecha: fechando() ? vagas : null }) };
  }
  /** R9.67: monta a boca de exemplo fora da tela (a página não para no celular). Passe o resultado em opt.pronta. null = sem apoio do navegador: abrir() faz a conta na hora. */
  function adiantar(opt, st) {
    return new Promise((ok) => {
      let w; try { w = new Worker(root.PD_CONTA3D || "src/shared/orto-worker.js"); } catch (e) { return ok(null); }
      const m = modeloDe(opt, st || {}), r = {}, arcs = ["sup", "inf"], fim = (v) => { w.terminate(); ok(v); }; w.onerror = (e) => { e.preventDefault(); fim(null); };
      w.onmessage = (e) => { if (!e.data.r) return fim(null); r[arcs[Object.keys(r).length]] = e.data.r; if (r.inf) fim(r); }; for (const arc of arcs) w.postMessage({ exemplo: arc, op: m.op(arc) });
    });
  }
  /** opt.odonto = { est, dec, tocar(n), dica } (R9.30): odontograma em 3D; exemplo = boca modelo, senão a boca do escaneamento. odonto(est) troca o que está lançado. */
  /** opt.foto(blob) opcional: guarda a imagem da tela (ex.: nos anexos do paciente). */
  function abrir(box, arqs, st, onCh, opt) {
    st.marcas = st.marcas || []; st.medidas = st.medidas || []; opt = opt || {}; const O = root.SMOrtoAuto, orto = !opt.ferramentas || opt.alinhar, OD = opt.odonto ? Object.assign({ est: {} }, opt.odonto) : null, D3 = root.SMOdonto3D, BO = opt.boca || {}; // R9.55: BO = o que está na boca do paciente e o aparelho do desenho
    const APT = { fixo: "braq", movel: "rem", alinh: "alin" }; if (BO.tipo && (!st.sim || st.sim.tipo !== BO.tipo)) st.sim = Object.assign({}, st.sim, { ap: APT[BO.tipo], tipo: BO.tipo });
    const { vagas, fechando, op: opBoca } = modeloDe(opt, st), modelo = (arc) => root.SMBoca.exemplo(arc, opBoca(arc));
    const ms = opt.exemplo ? ["sup", "inf"].map((arc) => { const r = (opt.pronta && opt.pronta[arc]) || modelo(arc); return { pos: r.pos, nor: r.nor, idx: r.idx, col: r.col, arc, nome: "", ver: true, r }; }) : arqs.map((a) => Object.assign(parse(a.buf, a.nome), { arc: a.arc || arcoDe(a.nome), nome: a.nome, ver: true }));
    // sem "superior"/"inferior" no nome: a de cima (Y maior) é a superior
    const cy = (m) => { let s = 0; for (let i = 1; i < m.pos.length; i += 3) s += m.pos[i]; return s / (m.pos.length / 3); };
    if (ms.length === 2 && (!ms[0].arc || !ms[1].arc || ms[0].arc === ms[1].arc)) { const s = cy(ms[0]) >= cy(ms[1]) ? 0 : 1; ms[s].arc = "sup"; ms[1 - s].arc = "inf"; }
    const wrap = document.createElement("div"); wrap.className = "sc-wrap";
    const cv = document.createElement("canvas"); cv.className = "sc-cv"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Escaneamento em 3D: arraste para girar");
    const ov = E("svg", { class: "sc-ov", "aria-hidden": "true" });
    const bar = document.createElement("div"); bar.className = "sc-bar";
    const etapa = document.createElement("input"); etapa.type = "range"; etapa.min = "0"; etapa.max = "10"; etapa.step = "any"; etapa.value = "0"; etapa.className = "sc-et"; etapa.setAttribute("aria-label", "Etapa do movimento");
    const etN = document.createElement("b"); etN.className = "sc-etn"; etN.textContent = "Etapa 0";
    const play = document.createElement("button"); play.type = "button"; play.className = "sc-play"; play.textContent = "▶"; play.setAttribute("aria-label", "Ver o movimento");
    const dica = document.createElement("div"); dica.className = "sc-dica"; dica.setAttribute("aria-live", "polite");
    const pe = document.createElement("div"); pe.className = "sc-pe";
    const passo1 = (tx, rot, dd) => { const b = document.createElement("button"); b.type = "button"; b.className = "sc-pp"; b.textContent = tx; b.setAttribute("aria-label", rot); b.onclick = () => { etapa.value = String(Math.max(0, Math.min(+etapa.max, +etapa.value + dd))); etapa.oninput(); }; return b; };
    const ant = passo1("‹", "Etapa anterior", -1), prox = passo1("›", "Próxima etapa", 1);
    pe.append(ant, play, prox, etapa, etN);
    const arcs = document.createElement("div"); arcs.className = "sc-arcs";
    const acts = document.createElement("div"); acts.className = "sc-acts";
    const palco = document.createElement("div"); palco.className = "sc-palco"; palco.append(cv, ov, arcs, acts);
    { const il = document.createElement("span"); il.className = "sc-ilus"; il.textContent = opt.exemplo ? "Boca ilustrativa" : "Boca do paciente"; il.title = opt.exemplo ? "Modelo criado pelo Prontudoc. Não é a boca real do paciente." : "Escaneamento feito neste paciente."; palco.appendChild(il); }
    wrap.append(palco, pe, dica); if (opt.vitrine) wrap.classList.add("sc-vit"); box.appendChild(wrap);
    const gl = cv.getContext("webgl", { antialias: true, stencil: !!opt.odonto }); if (!gl) throw new Error("Este aparelho não abre 3D (WebGL)");
    const ext32 = gl.getExtension("OES_element_index_uint");
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const m of ms) for (let i = 0; i < m.pos.length; i += 3) for (let k = 0; k < 3; k++) { const v = m.pos[i + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
    const ctr = [0, 1, 2].map((k) => (mn[k] + mx[k]) / 2), raio = Math.max(1e-6, Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2);
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const lP = gl.getAttribLocation(pr, "p"), lN = gl.getAttribLocation(pr, "n"), lC = gl.getAttribLocation(pr, "c"), lM = gl.getAttribLocation(pr, "mv4"), U = {}; for (const k of ["Q", "C", "D", "infla", "vidro", "forca", "prof"]) U[k] = gl.getUniformLocation(pr, k);
    const gb = (arr, alvo) => { const b = gl.createBuffer(); gl.bindBuffer(alvo || gl.ARRAY_BUFFER, b); gl.bufferData(alvo || gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; };
    let quadro = 0; const pede = () => { if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; if (vivo) desenha(); }); }; // R9.31: vários toques no mesmo quadro = um desenho só (não trava)
    let espera = false, cores = lerCor(), bonito = (!!OD || lerBonito()) && !!O, sim = false, ap = (st.sim && st.sim.ap) || "nada", maxEt = 10;
    for (const m of ms) {
      m.bP = gb(m.pos); m.bN = gb(m.nor); if (m.col) m.bC = gb(m.col); else { const pc = pintar(m); if (pc) m.bG = gb(pc.col); } // cor do arquivo vence a pintura
      const grande = m.pos.length / 3 > 65535;
      if (grande && !ext32) throw new Error("Este aparelho não abre um escaneamento deste tamanho");
      m.bI = gb(grande ? m.idx : new Uint16Array(m.idx), gl.ELEMENT_ARRAY_BUFFER); m.tipoI = grande ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    }
    // abrir a boca: a arcada inferior gira em volta de um eixo atrás e acima (perto do côndilo)
    const sup = ms.find((m) => m.arc === "sup"), inf = ms.find((m) => m.arc === "inf");
    let abre = 0; const piv = [0, mx[1] + 12, mn[2] - 8];
    const modDe = (arc) => (arc === "inf" && abre ? M.mul(M.tr(piv[0], piv[1], piv[2]), M.mul(M.rotX(abre), M.tr(-piv[0], -piv[1], -piv[2]))) : I4);
    const uMvp = gl.getUniformLocation(pr, "mvp"), uMv = gl.getUniformLocation(pr, "mv");
    gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    let yaw = 0, pitch = 0.1, dist = raio * (opt.vitrine ? (innerWidth < 600 ? 1.85 : 1.8) : 1.5), mvp = null, mv = null, modo = "", pend = -1, med = null, t = 0, anim = 0, giro = 0;
    const visivel = (arc) => !arc || ms.some((m) => m.ver && m.arc === arc) || !ms.some((m) => m.arc === arc);
    const dica0 = (OD && OD.dica) || "Arraste para girar. Para chegar perto, use + e −, ou ligue a lupa.";
    // ---------- R9.18: arcada bonita e alinhamento
    const EU = [new Float32Array(68), new Float32Array(51), new Float32Array(51)];
    function move(B, f) { const [q, c, d] = EU, E = {}; q.fill(0); c.fill(0); d.fill(0); for (let i = 0; i < 17; i++) q[i * 4 + 3] = 1; if (B) for (const x of andam(B)) { const e = E[x.id] = O.noTempo(x, f); q.set(e.q, x.id * 4); c.set(e.c, x.id * 3); d.set(e.d, x.id * 3); } gl.uniform4fv(U.Q, q); gl.uniform3fv(U.C, c); gl.uniform3fv(U.D, d); return E; }
    function usa(p, n, c, m, arc, cor) { const at = (l, b, k) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 0, 0); }; at(lP, p, 3); at(lN, n, 3); if (c) at(lC, c, 3); else { gl.disableVertexAttribArray(lC); gl.vertexAttrib3f(lC, ...(cor || COR[arc] || COR[""])); } if (m) at(lM, m, 4); else { gl.disableVertexAttribArray(lM); gl.vertexAttrib4f(lM, 0, 0, 0, 0); } }
    function sobe(g, G) { G = G || { p: gl.createBuffer(), n: gl.createBuffer(), c: gl.createBuffer(), m: gl.createBuffer(), i: gl.createBuffer() }; for (const k of "pncm") { gl.bindBuffer(gl.ARRAY_BUFFER, G[k]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g[k]), gl.DYNAMIC_DRAW); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.i), gl.DYNAMIC_DRAW); G.len = g.i.length; return G; }
    function solta1(G) { usa(G.p, G.n, G.c, G.m, ""); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.i); gl.drawElements(gl.TRIANGLES, G.len, gl.UNSIGNED_SHORT, 0); }
    let work = null, vivo = true;
    // quem anda: com aparelho fixo, o fio puxa conforme a posição de cada bráquete
    const bracos = () => { const b = (st.sim && st.sim.braq) || null, so = BO.comBraq && BO.comBraq(); if (!so) return b; const r = Object.assign({}, b); for (const m of ms) if (m.B) for (const d of m.B.r.dentes) if (!so.has(String(d.n))) r[d.n] = 0; else if (r[d.n] === 0) delete r[d.n]; return r; }, andam = (B) => (ap === "braq" ? B.puxa || (B.puxa = O.puxar(B.r.dentes, bracos(), B.sg)) : B.r.dentes);
    const guardaB = (m, r) => { r.meio = [ctr[0], r.dentes.reduce((s, d) => s + d.c[2], 0) / (r.dentes.length || 1)]; const v = m.B; if (v) { for (const b of [v.bP, v.bN, v.bC, v.bM, v.bI, v.bA]) gl.deleteBuffer(b); } m.B = { r, sg: m.arc === "sup" ? 1 : -1, bP: gb(r.pos), bN: gb(r.nor), bC: gb(r.col), bM: gb(r.mov), bI: gb(r.idx, gl.ELEMENT_ARRAY_BUFFER), bA: gb(r.idxAl, gl.ELEMENT_ARRAY_BUFFER) }; };
    if (opt.exemplo) for (const m of ms) { guardaB(m, m.r); m.exemplo = true; }
    const calcula = (m, ref) => new Promise((ok) => {
      try { work = work || new Worker(root.PD_CONTA3D || "src/shared/orto-worker.js"); } catch (e) { return ok("sem apoio do navegador"); }
      work.onmessage = (e) => { if (!vivo) return; const r = e.data.r; if (!r) return ok(e.data.erro); guardaB(m, r); ok(""); };
      work.onerror = (e) => { e.preventDefault(); work = null; ok("não consegui calcular"); };
      const c = st.sim && st.sim.cortes && st.sim.cortes[m.arc]; work.postMessage({ m: { pos: m.pos, nor: m.nor, idx: m.idx, arc: m.arc }, op: { cortes: c, ref } });
    });
    let pronto = null;
    const preparar = () => (pronto = pronto || (async () => { const er = []; for (const m of [sup, inf]) if (m && ext32 && !m.exemplo) { const e = await calcula(m, m === inf && sup && sup.B ? sup.B.r.frente : 0); if (e) er.push(e); if (vivo) desenha(); } return er; })());
    // ---------- R9.30: odontograma: cores do que foi lançado, dentes que faltam, coroas e implantes por cima da boca
    function camada(m) {
      const B = m.B, c = D3.camada(B.r, m.arc, OD.est, { dec: OD.dec }), v = m.od || {}; for (const k of ["bC", "bI", "bM"]) if (v[k]) gl.deleteBuffer(v[k]);
      m.od = Object.assign(c, { bC: gb(c.col), bI: gb(c.idx, gl.ELEMENT_ARRAY_BUFFER), bM: c.idxM.length ? gb(c.idxM, gl.ELEMENT_ARRAY_BUFFER) : null, gP: sobe(c.porc, v.gP), gM: sobe(c.metal, v.gM), gI: sobe(c.imp, v.gI), gO: sobe(c.osso, v.gO), gR: sobe(c.raiz, v.gR), gK: sobe(c.canal, v.gK) });
    }
    async function odonto(est) {
      OD.est = est || {}; const er = m0Exemplo ? [] : await preparar(); if (!vivo) return er;
      for (const m of ms) { if (m.exemplo) { const f = D3.faltam(OD.est, m.arc, OD.dec).join(); if (m.falta !== f) { if (m.falta !== undefined || f !== falta0[m.arc]) guardaB(m, D3.arcada(m.arc, OD.est, OD.dec)); m.falta = f; } } if (m.B && m.arc) camada(m); }
      desenha(); return er;
    }
    const m0Exemplo = !!opt.exemplo, falta0 = {}; if (OD) for (const m of ms) falta0[m.arc] = D3.faltam(OD.est, m.arc, OD.dec).join();
    // o implante, o enxerto, a raiz e o canal aparecem por dentro da gengiva (só onde o que está na frente é gengiva; virou uns 40 graus, some)
    function raioX(m, md) {
      const o = m.od; if (![o.pinos, o.graos, o.raizes].some((l) => l.length)) return; gl.uniformMatrix4fv(uMvp, false, M.mul(mvp, md)); gl.uniformMatrix4fv(uMv, false, M.mul(mv, md)); move(null, 0);
      const passo = (G, l, vd, forca, infla) => {
        if (!l.length) return; gl.uniform1f(U.vidro, vd); gl.uniform1f(U.infla, infla || 0); usa(G.p, G.n, G.c, G.m, ""); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.i);
        for (const x of l) { const f = deFrente({ p: [x.l.c[0], x.l.mg * (m.arc === "sup" ? 1 : -1), x.l.c[1]], n: [x.l.fo[0], 0, x.l.fo[1]], arc: m.arc }), k = Math.min(1, Math.max(0, (f - 0.4) / 0.18)); if (!k) continue; gl.uniform1f(U.forca, forca * k); gl.blendColor(0, 0, 0, forca * k); gl.drawElements(gl.TRIANGLES, x.n, gl.UNSIGNED_SHORT, x.de * 2); }
      };
      gl.enable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 2, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); passo(o.gR, o.raizes, 6, 1, 0.55); gl.depthMask(true); passo(o.gR, o.raizes, 3, 1); gl.depthFunc(gl.ALWAYS); gl.depthMask(false); passo(o.gK, o.canais, 5, 1);
      gl.depthFunc(gl.LESS); gl.depthMask(true); gl.blendFuncSeparate(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA, gl.ZERO, gl.ONE); passo(o.gO, o.graos, 0, 0.85); passo(o.gI, o.pinos, -1, 0.88);
      gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.BLEND); gl.uniform1f(U.vidro, 0);
    }
    function desenha() {
      const r = palco.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      mv = M.mul(M.tr(0, 0, -dist), M.mul(M.rotX(pitch), M.mul(M.rotY(yaw), M.tr(-ctr[0], -ctr[1], -ctr[2]))));
      mvp = M.mul(M.persp(2 * Math.atan(0.394 * Math.max(1, 1.2 * H / W)), W / H, raio * 0.05, raio * 10), mv);
      gl.uniform2f(U.prof, dist, raio); const frac = sim ? t / maxEt : 0, vidros = [];
      for (const m of ms) {
        if (!m.ver || (espera && !m.B)) continue; // preparando: não mostra o arquivo cru
        const md = modDe(m.arc), B = bonito || sim ? m.B : null; gl.uniformMatrix4fv(uMvp, false, M.mul(mvp, md)); gl.uniformMatrix4fv(uMv, false, M.mul(mv, md)); gl.uniform1f(U.infla, 0); gl.uniform1f(U.vidro, 0);
        const E = move(B, frac);
        if (OD && B && m.od) {
          const o = m.od, faz = (b, n, de) => { if (!n) return; usa(B.bP, B.bN, o.bC, B.bM, m.arc); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, (de || 0) * 4); };
          gl.enable(gl.STENCIL_TEST); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilFunc(gl.ALWAYS, 2, 255); faz(o.bI, o.idx.length - o.nDente, o.nDente); gl.stencilFunc(gl.ALWAYS, 1, 255); // 2 = gengiva, 1 = dente e o que vai nele
          faz(o.bI, o.nDente); if (o.gP.len) solta1(o.gP); if (o.gO.len) solta1(o.gO); for (const x of o.raizes) if (x.quebrada) { gl.uniform1f(U.vidro, 4); usa(o.gR.p, o.gR.n, o.gR.c, o.gR.m, ""); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.gR.i); gl.drawElements(gl.TRIANGLES, x.n, gl.UNSIGNED_SHORT, x.de * 2); } gl.uniform1f(U.vidro, -1); if (o.bM) faz(o.bM, o.idxM.length); if (o.gM.len) solta1(o.gM); if (o.gI.len) solta1(o.gI); gl.uniform1f(U.vidro, 0); gl.disable(gl.STENCIL_TEST); continue;
        }
        if (B) usa(B.bP, B.bN, cores && B.bC, B.bM, m.arc); else usa(m.bP, m.bN, m.bC || (cores && m.bG), null, m.arc);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B ? B.bI : m.bI); gl.drawElements(gl.TRIANGLES, B ? B.r.idx.length : m.idx.length, B ? gl.UNSIGNED_INT : m.tipoI, 0);
        if (!sim || !B || ap === "nada") continue; const sg = m.arc === "sup" ? 1 : -1;
        if (ap === "alin") { solta1(B.gPi = B.gPi || sobe(pinosDe(B.r.dentes, sg))); vidros.push([m, md, B, null]); continue; }
        gl.uniform1f(U.vidro, -1);
        if (ap === "braq") { if (!B.gBr || B.novoBr) { B.gBr = sobe(bracoDe(B.r.dentes, sg, bracos()), B.gBr); B.novoBr = false; } solta1(B.gBr); }
        const w = fioDe(B.r, E, ap, sg, bracos(), BO.mov && BO.mov()); solta1(B.gF = sobe(w.fio, B.gF)); gl.uniform1f(U.vidro, 0); if (w.placa) vidros.push([m, md, B, B.gP = sobe(w.placa, B.gP)]);
      }
      // transparentes por último
      if (vidros.length) { gl.enable(gl.BLEND); for (const [m, md, B, G] of vidros) { gl.uniformMatrix4fv(uMvp, false, M.mul(mvp, md)); gl.uniformMatrix4fv(uMv, false, M.mul(mv, md)); move(B, frac); gl.uniform1f(U.vidro, G ? 0.62 : 0.16); if (G) solta1(G); else { gl.enable(gl.CULL_FACE); gl.uniform1f(U.infla, 0.42); usa(B.bP, B.bN, null, B.bM, m.arc, [0.72, 0.9, 1]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.bA); gl.drawElements(gl.TRIANGLES, B.r.idxAl.length, gl.UNSIGNED_INT, 0); gl.disable(gl.CULL_FACE); gl.uniform1f(U.infla, 0); } } gl.disable(gl.BLEND); gl.uniform1f(U.vidro, 0); }
      if (OD) { gl.clear(gl.DEPTH_BUFFER_BIT); for (const m of ms) if (m.ver && m.od) raioX(m, modDe(m.arc)); }
      marcas(r.width, r.height);
    }
    const proj = (p, w, h, arc) => { const c = M.ap(M.mul(mvp, modDe(arc)), p); return [(c[0] / c[3] * 0.5 + 0.5) * w, (0.5 - c[1] / c[3] * 0.5) * h]; };
    const deFrente = (mk) => { const md = M.mul(mv, modDe(mk.arc)), n = M.ap(md, [mk.n[0], mk.n[1], mk.n[2], 0]), q = M.ap(md, mk.p); return -(n[0] * q[0] + n[1] * q[1] + n[2] * q[2]) / (Math.hypot(n[0], n[1], n[2]) * Math.hypot(q[0], q[1], q[2]) || 1); }, virado = (mk) => deFrente(mk) > 0; // lado do dente virado para quem olha
    const ve = (mk) => visivel(mk.arc) && virado(mk);
    const presa = new WeakMap(); // marca → dente mais perto (para andar junto na simulação)
    const naEtapa = (p, mk) => { const m = ms.find((x) => x.arc === mk.arc), B = sim && t && m && m.B; if (!B) return p; let id = presa.get(mk); if (id === undefined) { let d = 9; id = 0; for (const x of B.r.dentes) { const e = Math.hypot(x.fa[0] - mk.p[0], x.fa[1] - mk.p[1], x.fa[2] - mk.p[2]); if (e < d) { d = e; id = x.id; } } presa.set(mk, id); } const x = andam(B).find((q) => q.id === id); return x ? O.aplica(O.noTempo(x, t / maxEt), p) : p; };
    function marcas(w, h) {
      ov.setAttribute("viewBox", `0 0 ${w} ${h}`); ov.textContent = "";
      const mk0 = ov.appendChild(E("defs", {})).appendChild(E("marker", { id: "scSeta", viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "5", markerHeight: "5", orient: "auto" }));
      mk0.appendChild(E("path", { d: "M0 0L10 5L0 10z", class: "sc-sp" }));
      st.marcas.forEach((mk, i) => {
        if (!ve(mk)) return;
        const pa = proj(naEtapa(mk.p, mk), w, h, mk.arc);
        if (mk.fim) { const pb = proj(mk.fim, w, h, mk.arc); ov.appendChild(E("line", { x1: pa[0], y1: pa[1], x2: pb[0], y2: pb[1], class: "sc-seta", "marker-end": "url(#scSeta)" })); }
        const k = mk.fim ? t / maxEt : 0, pp = mk.fim ? proj(mk.p.map((v, j) => v + (mk.fim[j] - v) * k), w, h, mk.arc) : pa;
        ov.appendChild(E("rect", { x: pp[0] - 7, y: pp[1] - 6, width: 14, height: 12, rx: 3, class: "sc-braq" + (i === pend ? " on" : "") }));
      });
      const regua = (a, b, arc) => {
        const pa = proj(a, w, h, arc), pb = proj(b, w, h, arc), g = ov.appendChild(E("g", { class: "sc-med" }));
        g.appendChild(E("line", { x1: pa[0], y1: pa[1], x2: pb[0], y2: pb[1] }));
        for (const q of [pa, pb]) g.appendChild(E("circle", { cx: q[0], cy: q[1], r: 3.5 }));
        const tx = mm(a, b).toFixed(1).replace(".", ",") + " mm", cx = (pa[0] + pb[0]) / 2, cy = (pa[1] + pb[1]) / 2 - 12, lw = tx.length * 7 + 12;
        g.appendChild(E("rect", { x: cx - lw / 2, y: cy - 10, width: lw, height: 20, rx: 10 }));
        const te = g.appendChild(E("text", { x: cx, y: cy + 4, "text-anchor": "middle" })); te.textContent = tx;
      };
      if (OD && OD.numeros !== false) for (const m of ms) if (m.ver && m.od) for (const x of m.od.nums) { if (!virado({ p: x.p, n: x.v, arc: m.arc }) && Math.abs(pitch) < 0.9) continue; const q = proj(x.p, w, h, m.arc); ov.appendChild(E("rect", { x: q[0] - 13, y: q[1] - 9, width: 26, height: 18, rx: 9, class: "sc-num" + (x.alvo ? " alvo" : "") })); const te = ov.appendChild(E("text", { x: q[0], y: q[1] + 4, "text-anchor": "middle", class: "sc-numt" })); te.textContent = String(x.n); }
      for (const d of st.medidas) if (visivel(d.arc)) regua(d.a, d.b, d.arc);
      if (modo === "div") for (const m of ms) if (m.ver && m.B) {
        const r = m.B.r; for (const d of r.dentes) { const n = [d.fo[0], 0, d.fo[1]], q = proj(d.fa.map((v, i) => v + n[i] * 1.5), w, h, m.arc); if (!virado({ p: d.fa, n, arc: m.arc }) && Math.abs(pitch) < 0.9) continue; ov.appendChild(E("circle", { cx: q[0], cy: q[1], r: 12, class: "sc-num" })); const te = ov.appendChild(E("text", { x: q[0], y: q[1] + 4, "text-anchor": "middle", class: "sc-numt" })); te.textContent = String(d.n); }
        const y = r.dentes.reduce((s, d) => s + d.fa[1], 0) / r.dentes.length; for (const s of r.cortes) { const c = O.noS(r.curva, s), p = [c.p[0] + c.n[0] * 4.5, y, c.p[1] + c.n[1] * 4.5]; if (!virado({ p, n: [c.n[0], 0, c.n[1]], arc: m.arc }) && Math.abs(pitch) < 0.9) continue; const q = proj(p, w, h, m.arc); ov.appendChild(E("line", { x1: q[0], y1: q[1] - 16, x2: q[0], y2: q[1] + 16, class: "sc-div" })); }
      }
      if (med) { const q = proj(med.p, w, h, med.arc); ov.appendChild(E("circle", { cx: q[0], cy: q[1], r: 4.5, class: "sc-med-p" })); }
    }
    // toque: raio contra os triângulos (Möller–Trumbore) das arcadas visíveis, no espaço de cada arcada (a de baixo pode estar aberta)
    function acerta(cx, cy) {
      const r = palco.getBoundingClientRect(), x = (cx - r.left) / r.width * 2 - 1, y = 1 - (cy - r.top) / r.height * 2;
      let melhor = Infinity, nn = null, arc = "", O = null, Dd = null;
      for (const m of ms) {
        if (!m.ver) continue; const inv = inverte(M.mul(mvp, modDe(m.arc))); if (!inv) continue;
        const a = M.ap(inv, [x, y, -1, 1]), b = M.ap(inv, [x, y, 1, 1]), o = [a[0] / a[3], a[1] / a[3], a[2] / a[3]], dir = [b[0] / b[3] - o[0], b[1] / b[3] - o[1], b[2] / b[3] - o[2]];
        const bo = (bonito || sim) && m.B, P = bo ? m.B.r.pos : m.pos, I = bo ? m.B.r.idx : m.idx;
        for (let i = 0; i < I.length; i += 3) {
          const A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3;
          const e1x = P[B] - P[A], e1y = P[B + 1] - P[A + 1], e1z = P[B + 2] - P[A + 2], e2x = P[C] - P[A], e2y = P[C + 1] - P[A + 1], e2z = P[C + 2] - P[A + 2];
          const px = dir[1] * e2z - dir[2] * e2y, py = dir[2] * e2x - dir[0] * e2z, pz = dir[0] * e2y - dir[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
          if (Math.abs(det) < 1e-12) continue;
          const id = 1 / det, tx = o[0] - P[A], ty = o[1] - P[A + 1], tz = o[2] - P[A + 2], u = (tx * px + ty * py + tz * pz) * id; if (u < 0 || u > 1) continue;
          const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dir[0] * qx + dir[1] * qy + dir[2] * qz) * id; if (v < 0 || u + v > 1) continue;
          const tt = (e2x * qx + e2y * qy + e2z * qz) * id; if (tt > 0 && tt < melhor) { melhor = tt; arc = m.arc; O = o; Dd = dir; nn = [e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x]; }
        }
      }
      if (!nn) return null;
      const l = Math.hypot(nn[0], nn[1], nn[2]) || 1; let n = nn.map((v) => v / l); if (n[0] * Dd[0] + n[1] * Dd[1] + n[2] * Dd[2] > 0) n = n.map((v) => -v);
      return { p: [O[0] + Dd[0] * melhor, O[1] + Dd[1] * melhor, O[2] + Dd[2] * melhor], n, arc };
    }
    function maisPerto(cx, cy) { const r = palco.getBoundingClientRect(); let k = -1, dm = 22; st.marcas.forEach((mk, i) => { if (!ve(mk)) return; const q = proj(mk.p, r.width, r.height, mk.arc), d = Math.hypot(q[0] - (cx - r.left), q[1] - (cy - r.top)); if (d < dm) { dm = d; k = i; } }); return k; }
    function medidaPerto(cx, cy) { const r = palco.getBoundingClientRect(); let k = -1, dm = 24; st.medidas.forEach((d, i) => { if (!visivel(d.arc)) return; const q = proj(d.a.map((v, j) => (v + d.b[j]) / 2), r.width, r.height, d.arc), e = Math.hypot(q[0] - (cx - r.left), q[1] - 12 - (cy - r.top)); if (e < dm) { dm = e; k = i; } }); return k; }
    const fixa = (v) => v.map((x) => Math.round(x * 1000) / 1000);
    // R9.19: aparelho fixo: arrastar cola o bráquete em outro lugar; um toque tira; tocar no dente sem bráquete põe
    const travado = () => !!(st.sim && st.sim.trava), colando = () => sim && ap === "braq" && !modo && !opt.vitrine && !travado(); // R10.2: travado = só gira e aproxima
    function braqPerto(cx, cy) { const r = palco.getBoundingClientRect(); let q = null, dm = 24; for (const m of ms) if (m.ver && m.B) for (const d of m.B.r.dentes) { if (d.sem || !temBr(d, bracos())) continue; const f = naFace(d, bracos(), m.B.sg); if (!virado({ p: f.p, n: f.ez, arc: m.arc })) continue; const e = O.noTempo(andam(m.B).find((x) => x.id === d.id), t / maxEt), z = proj(O.aplica(e, f.p), r.width, r.height, m.arc), k = Math.hypot(z[0] - (cx - r.left), z[1] - (cy - r.top)); if (k < dm) { dm = k; q = { m, d }; } } return q; }
    function poeBr(m, d, v) { const b = Object.assign({}, st.sim && st.sim.braq); b[d.n] = v; if (BO.aoBraq) BO.aoBraq(String(d.n), !!v); st.sim = Object.assign({}, st.sim, { braq: b }); m.B.puxa = null; m.B.novoBr = true; }
    function colaEm(cx, cy, so) { // põe o bráquete onde o dedo está
      const h = acerta(cx, cy), m = h && ms.find((x) => x.arc === h.arc); if (!m || !m.B || (so && so.m !== m)) return null; let d = so && so.d; if (!d) { let e0 = 8; for (const x of m.B.r.dentes) { if (x.sem) continue; const e = Math.hypot(x.c[0] - h.p[0], x.c[2] - h.p[2]); if (e < e0) { e0 = e; d = x; } } } if (!d) return null;
      const k = (h.p[0] - d.c[0]) * d.md[0] + (h.p[2] - d.c[2]) * d.md[1], v = { m: Math.max(-0.4, Math.min(0.4, k / d.larg)), h: Math.max(0.14, Math.min(0.88, (m.B.sg * h.p[1] - d.ponta) / (d.mg - d.ponta))) }; poeBr(m, d, { m: Math.round(v.m * 1000) / 1000, h: Math.round(v.h * 1000) / 1000 }); return d;
    }
    function toque(cx, cy) {
      if (colando()) { const q = braqPerto(cx, cy); if (t) mudaT(0); if (q) { poeBr(q.m, q.d, 0); dica.textContent = "Bráquete tirado. Toque no dente para colar de novo."; } else if (!colaEm(cx, cy)) return; onCh(); pintaSim(); desenha(); return; }
      if (OD && !modo) { const h = acerta(cx, cy), m = h && ms.find((x) => x.arc === h.arc), n = m && m.od && D3.maisPerto(m.od.lugares, h.p); if (n && OD.tocar) OD.tocar(String(n)); return; }
      if (!modo) return;
      if (t && sim && modo !== "tirar") { dica.textContent = "Volte à etapa 0 para marcar ou medir."; return; }
      if (modo === "div") return acertaDivisao(cx, cy);
      if (modo === "tirar") { const k = maisPerto(cx, cy); if (k >= 0) st.marcas.splice(k, 1); else { const j = medidaPerto(cx, cy); if (j < 0) return; st.medidas.splice(j, 1); } onCh(); desenha(); return; }
      if (modo === "mov" && pend < 0) { pend = maisPerto(cx, cy); dica.textContent = pend >= 0 ? "Agora toque para onde o dente vai." : "Toque num bráquete primeiro."; desenha(); return; }
      const h = acerta(cx, cy); if (!h) return;
      if (modo === "med") {
        if (!med) { med = h; dica.textContent = "Agora toque no segundo ponto."; desenha(); return; }
        if (med.arc !== h.arc && abre) { med = null; dica.textContent = "Com a boca aberta, meça dentro da mesma arcada."; desenha(); return; }
        st.medidas.push({ a: fixa(med.p), b: fixa(h.p), arc: med.arc === h.arc ? h.arc : "" });
        dica.textContent = "Distância: " + mm(med.p, h.p).toFixed(1).replace(".", ",") + " mm. Toque em outro ponto para medir de novo."; med = null;
      } else if (modo === "braq") st.marcas.push({ p: fixa(h.p), n: fixa(h.n), arc: h.arc });
      else if (modo === "mov") { st.marcas[pend].fim = fixa(h.p); pend = -1; t = maxEt; etapa.value = String(maxEt); etN.textContent = "Etapa " + maxEt; dica.textContent = "Movimento marcado. Toque em ▶ para ver."; }
      onCh(); desenha();
    }
    // gestos: arrastar gira, pinça/roda aproxima; toque curto sem arrastar = ação da ferramenta
    const pts = new Map(); let ini = [0, 0], mexeu = false, pin = 0, pega = null;
    let lupa = false; // R9.30: a roda só aproxima com a lupa ligada; desligada, rolar por cima da boca rola a página
    const toqueCv = () => { cv.style.touchAction = opt.vitrine ? "" : lupa || modo || colando() ? "none" : "pan-y"; };
    const zoom = (f) => { dist = Math.min(raio * 8, Math.max(raio * 0.35, dist * f)); };
    const paraGiro = () => { if (giro) { cancelAnimationFrame(giro); giro = 0; bGiro.setAttribute("aria-pressed", "false"); } };
    cv.addEventListener("pointerdown", (e) => { paraGiro(); cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); ini = [e.clientX, e.clientY]; mexeu = false; pega = pts.size === 1 && colando() ? braqPerto(e.clientX, e.clientY) : null; if (pega) { cancelAnimationFrame(anim); } if (pts.size === 2) { const [a, b] = [...pts.values()]; pin = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return; const ant = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!opt.vitrine && pin && d) zoom(pin / d); pin = d; mexeu = true; pede(); return; }
      if (Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 5) mexeu = true; if (!mexeu) return;
      if (pega) { if (t) mudaT(0); if (colaEm(e.clientX, e.clientY, pega)) desenha(); return; }
      yaw += (e.clientX - ant[0]) * 0.01; pitch = Math.max(-1.6, Math.min(1.6, pitch + (e.clientY - ant[1]) * 0.01)); pede();
    });
    cv.addEventListener("pointerup", (e) => { if (pts.size === 1 && !mexeu) toque(e.clientX, e.clientY); else if (pega) { onCh(); pintaSim(); dica.textContent = parada ? "Colado." : "Colado. Toque em ▶ para ver o dente andar."; } pega = null; pts.delete(e.pointerId); pin = 0; });
    cv.addEventListener("pointercancel", (e) => { pts.delete(e.pointerId); pin = 0; });
    if (!opt.vitrine) for (const t of ["touchstart", "touchmove"]) cv.addEventListener(t, (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); // R9.55: dois dedos sempre aproximam; um dedo segue a regra da lupa
    if (!opt.vitrine) cv.addEventListener("wheel", (e) => { if (!lupa) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9); desenha(); }, { passive: false });
    // canto esquerdo: arcadas e cores
    const chip = (tx, fn, pai) => { const b = document.createElement("button"); b.type = "button"; b.className = "sc-arc"; b.textContent = tx; b.onclick = fn; (pai || arcs).appendChild(b); return b; };
    const bArc = {};
    const pintaArc = () => { for (const k in bArc) bArc[k].setAttribute("aria-pressed", String(ms.some((m) => m.arc === k && m.ver))); };
    const mostra = (so) => { for (const m of ms) m.ver = !so || m.arc === so || !m.arc; pintaArc(); };
    if (ms.length > 1) for (const [k, tx] of [["sup", "Superior"], ["inf", "Inferior"]]) {
      if (!ms.some((m) => m.arc === k)) continue;
      bArc[k] = chip(tx, () => { const liga = !ms.some((m) => m.arc === k && m.ver); for (const m of ms) if (m.arc === k) m.ver = liga; if (!ms.some((m) => m.ver)) for (const m of ms) m.ver = true; pintaArc(); desenha(); });
    }
    pintaArc();
    if (!OD && ms.some((m) => m.bG)) {
      const bCor = chip(cores ? "Cores" : "Gesso", () => { cores = !cores; try { localStorage.setItem("pd.scan.cor", cores ? "cor" : "gesso"); } catch (e) { /* ok */ } bCor.textContent = cores ? "Cores" : "Gesso"; bCor.setAttribute("aria-pressed", String(cores)); desenha(); });
      bCor.classList.add("sc-cor"); bCor.setAttribute("aria-pressed", String(cores)); bCor.title = "Cores de dente e gengiva ou cor de gesso";
    }
    if (O && !OD && (sup || inf)) {
      const bBo = chip("Embelezar", async () => { bonito = !bonito; try { localStorage.setItem("pd.scan.bonito", bonito ? "sim" : "nao"); } catch (e) { /* ok */ } bBo.setAttribute("aria-pressed", String(bonito)); desenha(); if (bonito) { const er = await preparar(); if (er.length) dica.textContent = "Não consegui embelezar este escaneamento: " + er[0]; } });
      bBo.classList.add("sc-cor"); bBo.setAttribute("aria-pressed", String(bonito)); bBo.title = "Deixa liso e brilhante, tira a borda quebrada e põe uma base reta. Desligado, mostra o arquivo original";
    }
    // canto direito: girar sozinho (para mostrar ao paciente), tela cheia, foto
    const acao = (ic, rot, fn, onde) => { const b = document.createElement("button"); b.type = "button"; b.className = "sc-ac"; b.title = rot; b.setAttribute("aria-label", rot); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICS[ic] + "</svg>"; b.onclick = fn; (onde || acts).appendChild(b); return b; };
    const zs = document.createElement("div"); zs.className = "sc-zoom"; zs.setAttribute("role", "group"); zs.setAttribute("aria-label", "Zoom"); if (!opt.vitrine) palco.appendChild(zs);
    acao("perto", "Aproximar", () => { zoom(0.82); desenha(); }, zs); acao("longe", "Afastar", () => { zoom(1.22); desenha(); }, zs);
    const bLupa = acao("lupa", "Aproximar com a roda ou com dois dedos", () => { lupa = !lupa; bLupa.setAttribute("aria-pressed", String(lupa)); toqueCv(); }, zs); bLupa.setAttribute("aria-pressed", "false");
    const bGiro = acao("girar", "Girar sozinho", () => {
      if (giro) return paraGiro();
      bGiro.setAttribute("aria-pressed", "true"); let t0 = performance.now();
      const passo = (now) => { yaw += (now - t0) * 0.0006; t0 = now; desenha(); giro = requestAnimationFrame(passo); }; giro = requestAnimationFrame(passo);
    });
    if (O && !OD && !opt.vitrine) { // R10.2: trava o movimento: o dedo não tira nem arrasta bráquete, ponto ou medida
      const bT = acao("solta", "Travar o movimento", () => { salvaSim({ trava: !travado() }); modo = ""; pend = -1; med = null; pintaT(); pintaSim(); pinta(); desenha(); }), pintaT = () => { const v = travado(); bT.setAttribute("aria-pressed", String(v)); bT.title = v ? "Destravar o movimento" : "Travar o movimento"; bT.setAttribute("aria-label", bT.title); bT.querySelector("svg").innerHTML = ICS[v ? "trava" : "solta"]; }; pintaT();
    }
    if (wrap.requestFullscreen) acao("tela", "Tela cheia", () => (document.fullscreenElement ? document.exitFullscreen() : wrap.requestFullscreen()).catch(() => null));
    if (opt.foto) acao("foto", "Guardar esta imagem nos anexos", () => {
      desenha(); // o WebGL só garante a imagem logo depois de desenhar
      const c2 = document.createElement("canvas"); c2.width = cv.width; c2.height = cv.height; const x = c2.getContext("2d");
      const g = x.createRadialGradient(c2.width / 2, c2.height * 0.3, 0, c2.width / 2, c2.height * 0.3, c2.width * 0.7); g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#DDE4E9");
      x.fillStyle = g; x.fillRect(0, 0, c2.width, c2.height); x.drawImage(cv, 0, 0); c2.toBlob((b) => b && opt.foto(b), "image/png");
    });
    // abrir a boca (só com as duas arcadas)
    if (sup && inf) {
      const ab = document.createElement("input"); ab.type = "range"; ab.min = "0"; ab.max = "30"; ab.value = "0"; ab.className = "sc-ab"; ab.setAttribute("aria-label", "Abrir a boca");
      const lb = document.createElement("label"); lb.className = "sc-abl"; lb.append(document.createTextNode("Abrir a boca"), ab); pe.appendChild(lb);
      ab.oninput = () => { abre = +ab.value * Math.PI / 180; med = null; pede(); };
    }
    // R9.19: na tela só o aparelho, ▶ e a barra; o resto fica em "Mais"
    const painel = document.createElement("div"); painel.className = "sc-mais"; painel.hidden = true; const grupo = (tx, ...el) => { const g = document.createElement("div"), b = document.createElement("b"); b.textContent = tx; g.append(b, ...el); painel.appendChild(g); };
    const verg = document.createElement("span"), dentG = document.createElement("span"); for (const x of [bar, verg, dentG, arcs]) x.className = "sc-gr";
    const bt = (tx, fn, pai) => { const b = document.createElement("button"); b.type = "button"; b.className = "sc-b"; b.textContent = tx; b.onclick = fn; pai.appendChild(b); return b; };
    for (const [k, y, p, so] of VISTAS) { if (so && ms.length > 1 && !ms.some((m) => m.arc === so)) continue; if (so && ms.length < 2) continue; bt(k, () => { paraGiro(); yaw = y; pitch = p; mostra(so); desenha(); }, verg); }
    if (ms.length < 2) { bt("Cima", () => { yaw = 0; pitch = -Math.PI / 2; desenha(); }, verg); bt("Baixo", () => { yaw = Math.PI; pitch = Math.PI / 2; desenha(); }, verg); }
    const fer = {}, FER = opt.ferramentas || [["braq", "Bráquete"], ["mov", "Movimento"], ["med", "Medir"], ["tirar", "Tirar"]];
    const pinta = () => { toqueCv(); for (const k in fer) fer[k].setAttribute("aria-pressed", String(modo === k)); dica.textContent = travado() ? "Movimento travado. Toque no cadeado para destravar." : modo === "braq" ? "Toque no dente para pôr o bráquete." : modo === "mov" ? "Toque num bráquete e depois para onde o dente vai." : modo === "med" ? "Toque em dois pontos para medir a distância (mm)." : modo === "tirar" ? "Toque no bráquete ou na medida para tirar." : modo === "div" ? "Toque onde um dente termina e o outro começa." : colando() ? "Arraste o bráquete para colar onde quiser. Um toque tira." : dica0; };
    const muda = (k) => { if (travado()) { dica.textContent = "Movimento travado. Toque no cadeado para destravar."; return; } modo = modo === k ? "" : k; pend = -1; med = null; if (modo && t && sim) { cancelAnimationFrame(anim); mudaT(0); } pintaSim(); pinta(); desenha(); };
    for (const [k, tx] of FER) fer[k] = k === "med" ? acao("medir", "Medir", () => muda("med")) : bt(k === "tirar" ? "Tirar medida ou marca" : k === "braq" ? "Marcar ponto" : k === "mov" ? "Desenhar movimento" : tx, () => { painel.hidden = true; bMais.setAttribute("aria-pressed", "false"); muda(k); }, bar);
    if (fer.med) acts.prepend(fer.med);
    const bMais = acao("mais", "Mais opções", () => { painel.hidden = !painel.hidden; bMais.setAttribute("aria-pressed", String(!painel.hidden)); });
    cv.addEventListener("pointerdown", () => { painel.hidden = true; bMais.setAttribute("aria-pressed", "false"); });
    grupo("Ver", verg); grupo("Mostrar", arcs); grupo("Ferramentas", bar); palco.appendChild(painel);
    // ---------- aparelho e simulação
    const fz = document.createElement("span"); fz.className = "sc-fase"; fz.setAttribute("aria-live", "polite"); palco.appendChild(fz);
    const fase = () => { const k = t / maxEt, fecha = ms.some((m) => m.B && m.B.r.dentes.some((d) => d.fecho)); fz.hidden = !sim || parada; const x = k <= 0.01 ? "Antes" : k >= 0.99 ? "Depois" : k < (fecha ? 0.48 : 0.8) ? "Alinhar e nivelar" : k < 0.92 && fecha ? "Fechar os espaços" : "Acabamento"; if (fz.textContent !== x) fz.textContent = x; };
    const parada = opt.exemplo && !OD && !opt.mover; // R9.59: sem escaneamento a boca já vem alinhada: não há antes, depois nem etapas para mostrar (opt.mover = demonstração da página inicial)
    const mudaT = (v, puxa) => { if (parada) v = fechando() ? maxEt : 0; t = v; if (!puxa) etapa.value = String(v); // enquanto o dedo puxa, a barra é dele
      etapa.style.setProperty("--f", (v / maxEt * 100).toFixed(1) + "%"); etN.textContent = "Etapa " + Math.round(v); fase(); if (puxa) pede(); else desenha(); };
    const simP = document.createElement("div"), seg = document.createElement("div"), info = document.createElement("span"), nota = document.createElement("small"), divs = document.createElement("span"), bAp = {}; simP.className = "sc-sim"; seg.className = "sc-seg"; info.className = "sc-sinfo"; divs.className = "sc-gr"; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Aparelho"); nota.textContent = parada ? "Boca ilustrativa, para mostrar o aparelho ao paciente." : "Simulação ilustrativa para mostrar ao paciente. O resultado real pode variar. Não é plano de tratamento.";
    let sub = "mover"; const salvaSim = (o) => { st.sim = Object.assign({}, st.sim, o); onCh(); };
    const bAnt = document.createElement("button"), bDep = document.createElement("button"); for (const [b, tx, f] of [[bAnt, "Antes", 0], [bDep, "Depois", 1]]) { b.type = "button"; b.className = "sc-lk"; b.textContent = tx; b.onclick = () => { cancelAnimationFrame(anim); mudaT(f * maxEt); }; }
    const temMov = FER.some((f) => f[0] === "mov") && !O; for (const x of [ant, prox]) x.remove(); play.after(bAnt); etapa.after(bDep);
    const verEtapas = () => { const v = !parada && (sim || temMov || st.marcas.some((m) => m.fim)); for (const x of [bAnt, bDep, play, etapa, etN]) x.style.display = v ? "" : "none"; };
    const bIdeal = document.createElement("button"); bIdeal.type = "button"; bIdeal.className = "sc-lk"; bIdeal.textContent = "Colar todos no lugar ideal"; bIdeal.onclick = () => { salvaSim({ braq: null }); for (const m of ms) if (m.B) { m.B.puxa = null; m.B.novoBr = true; } mudaT(0); pintaSim(); };
    function pintaSim() { fase();
      verEtapas(); for (const k in bAp) bAp[k].setAttribute("aria-pressed", String(sim && k === ap)); divs.hidden = modo !== "div"; for (const b of divs.children) if (b.dataset.k) b.setAttribute("aria-pressed", String(b.dataset.k === sub));
      nota.hidden = !sim; info.textContent = ""; if (!sim) return; const add = (a, b) => { const s = document.createElement("span"), n = document.createElement("b"); s.textContent = a; n.textContent = b; info.append(s, n); };
      if (ap === "alin" && !parada) add("Placas (estimativa)", String(maxEt)); if (!opt.exemplo) for (const m of ms) if (m.B && Math.abs(m.B.r.falta) >= 0.5) add((m.B.r.falta > 0 ? "Falta de espaço" : "Sobra de espaço") + (m.arc === "sup" ? " em cima" : " embaixo"), Math.abs(m.B.r.falta).toFixed(1).replace(".", ",") + " mm");
      if (ap === "braq" && st.sim && st.sim.braq) info.appendChild(bIdeal);
      if (opt.exemplo && vagas.size) { bFecha.setAttribute("aria-pressed", String(fechando())); bFecha.textContent = fechando() ? "Deixar os espaços" : "Fechar os espaços"; info.appendChild(bFecha); }
    }
    const bFecha = document.createElement("button"); bFecha.type = "button"; bFecha.className = "sc-lk"; bFecha.title = "O que fazer com o lugar dos dentes que saíram"; bFecha.onclick = () => { cancelAnimationFrame(anim); salvaSim({ fecha: !fechando() }); for (const m of ms) if (m.B && m.arc) { m.B.puxa = null; m.B.novoBr = true; const v = m.B; guardaB(m, m.r = modelo(m.arc)); m.B.gBr = v.gBr; m.B.novoBr = true; } etapasNovas(); play.onclick(); };
    function etapasNovas() { maxEt = Math.max(1, ...ms.filter((m) => m.B).map((m) => m.B.r.etapas)); etapa.max = String(maxEt); mudaT(0); pintaSim(); }
    async function simular(k) { // um toque liga o aparelho e já mostra o movimento; outro toque tira
      cancelAnimationFrame(anim); if (sim && ap === k) { sim = false; modo = ""; mudaT(0); salvaSim({ ap: "nada" }); pintaSim(); pinta(); desenha(); return; }
      dica.textContent = "Separando os dentes…"; const er = await preparar(); if (!vivo) return;
      if (!ms.some((m) => m.B && m.B.r.etapas)) { dica.textContent = "Não consegui separar os dentes sozinho: " + (er[0] || (ms.find((m) => m.B) || { B: { r: { erro: "" } } }).B.r.erro || "use a arcada superior e a inferior"); return; }
      ap = k; sim = true; modo = ""; const tp0 = Object.keys(APT).find((x) => APT[x] === k); salvaSim({ ap, tipo: tp0 }); if (BO.aoTipo) BO.aoTipo(tp0); etapasNovas(); pinta(); play.onclick(); // os dentes já se corrigem; para colar o bráquete em outro lugar, é só arrastar
    }
    async function acertaDivisao(cx, cy) {
      const h = acerta(cx, cy), m = h && ms.find((x) => x.arc === h.arc); if (!m || !m.B) return; const C = m.B.r.curva; let s = 0, d = Infinity; for (const c of C) { const e = (c[0] - h.p[0]) ** 2 + (c[1] - h.p[2]) ** 2; if (e < d) { d = e; s = c[2]; } }
      const l = m.B.r.cortes.slice(), k = l.reduce((b, v, i) => (Math.abs(v - s) < Math.abs(l[b] - s) ? i : b), 0); if (sub === "mover") l[k] = s; else if (sub === "mais") l.push(s); else if (Math.abs(l[k] - s) < 3 && l.length > 6) l.splice(k, 1); else return;
      refaz(m, l.sort((a, b) => a - b));
    }
    let ocupado = false;
    async function refaz(m, l) { if (ocupado) return; ocupado = true; const c = Object.assign({}, st.sim && st.sim.cortes); if (l) c[m.arc] = l; else delete c[m.arc]; salvaSim({ cortes: c }); dica.textContent = "Refazendo…"; const e = await calcula(m, m === inf && sup && sup.B ? sup.B.r.frente : 0); ocupado = false; if (!vivo) return; etapasNovas(); pinta(); if (e) dica.textContent = "Não consegui separar os dentes sozinho: " + e; }
    if (orto && O && (sup || inf)) {
      for (const k in APS) { const b = document.createElement("button"); b.type = "button"; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + APS[k][1] + "</svg>"; const x = document.createElement("span"); x.textContent = APS[k][0]; b.appendChild(x); b.onclick = () => simular(k); bAp[k] = b; seg.appendChild(b); }
      if (!opt.exemplo) { bt("Acertar dentes", async () => { painel.hidden = true; bMais.setAttribute("aria-pressed", "false"); await preparar(); muda("div"); }, dentG).title = "Se um dente saiu dividido no lugar errado, corrija aqui"; grupo("Dentes", dentG); }
      for (const [k, tx] of [["mover", "Mover divisão"], ["mais", "Pôr divisão"], ["menos", "Tirar divisão"]]) bt(tx, () => { sub = k; pintaSim(); }, divs).dataset.k = k; bt("Voltar ao automático", async () => { for (const m of ms) if (m.B && st.sim && st.sim.cortes && st.sim.cortes[m.arc]) await refaz(m, null); }, divs); bt("Pronto", () => muda("div"), divs);
      pe.prepend(seg); simP.append(divs, info, nota); pe.after(simP);
    }
    pinta(); pintaSim();
    etapa.oninput = () => { cancelAnimationFrame(anim); mudaT(+etapa.value, true); };
    play.onclick = () => { cancelAnimationFrame(anim); if (parada) return mudaT(0); const t0 = performance.now(), dur = sim ? 4500 : 3000; const passo = (now) => { const k = Math.min(1, Math.max(0, (now - t0) / dur)); mudaT((k * k * (3 - 2 * k)) * maxEt); if (k < 1 && vivo) anim = requestAnimationFrame(passo); }; anim = requestAnimationFrame(passo); };
    if (st.sim && bAp[st.sim.ap]) preparar().then(() => { if (vivo && ms.some((m) => m.B && m.B.r.etapas)) { sim = true; ap = st.sim.ap; etapasNovas(); pinta(); setTimeout(() => { if (vivo && sim && !t) play.onclick(); }, 700); } });
    const obs = root.ResizeObserver ? new ResizeObserver(() => { if (wrap.isConnected) return pede(); vivo = false; obs.disconnect(); cancelAnimationFrame(anim); cancelAnimationFrame(giro); if (work) work.terminate(); const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }) : null; if (obs) obs.observe(palco); // saiu da tela: devolve a memória
    if (bonito && !opt.exemplo && (sup || inf) && ext32) { // enquanto separa os dentes, um aviso no lugar do arquivo cru
      const av = document.createElement("div"); av.className = "sc-espera"; av.setAttribute("role", "status"); av.textContent = "Preparando a boca…"; palco.appendChild(av); espera = true;
      const fim = () => { espera = false; av.remove(); if (vivo) desenha(); }; preparar().then(fim, fim); setTimeout(fim, 30000); // aparelho muito lento: mostra o original
    }
    if (bonito) preparar().then((er) => { if (vivo && er.length && !modo) dica.textContent = "Não consegui embelezar este escaneamento: " + er[0]; });
    if (OD && m0Exemplo) odonto(OD.est); else if (OD) odonto(OD.est).then((er) => { if (vivo && er.length) dica.textContent = "Não consegui separar os dentes deste escaneamento: " + er[0]; });
    desenha();
    // R9.55: a boca vira sozinha para o dente em que se vai lançar (vista de cima ou de baixo fica como está)
    const lado = (n) => { const l = ms.flatMap((m) => (m.ver && m.od ? m.od.lugares : [])).find((x) => x.n === Number(n)); return l ? Math.atan2(-l.fo[0], l.fo[1]) * 0.86 : null; }; // para onde virar para ver o dente de frente
    function mirar(n) {
      const alvo = lado(n); if (Math.abs(pitch) > 0.7 || alvo == null) return; paraGiro(); cancelAnimationFrame(anim);
      const y0 = yaw, dy = Math.atan2(Math.sin(alvo - y0), Math.cos(alvo - y0)), t0 = performance.now(), dur = document.documentElement.dataset.anim === "off" ? 1 : 420; if (Math.abs(dy) < 0.25) return;
      const passo = (now) => { const k = Math.min(1, Math.max(0, (now - t0) / dur)); yaw = y0 + dy * k * k * (3 - 2 * k); desenha(); if (k < 1 && vivo) anim = requestAnimationFrame(passo); }; anim = requestAnimationFrame(passo);
    }
    return { desenha, odonto, mirar, lado, preparar, simular, etapa: (v) => mudaT(v), arcos: ms, tocar: () => play.onclick(), vista: (y, p, z) => { yaw = y; pitch = p; if (z) dist = raio * z; desenha(); }, onde: (n) => { for (const m of ms) if (m.B) for (const d of m.B.r.dentes) if (d.n === n) { const r = palco.getBoundingClientRect(), f = naFace(d, bracos(), m.B.sg), q = proj(f.p, r.width, r.height, m.arc); return [q[0] + r.left, q[1] + r.top]; } return null; }, triangulos: ms.reduce((s, m) => s + m.idx.length / 3, 0), arcadas: ms.map((m) => m.arc) };
  }

  root.SMScan3D = { parse, lerZip, arquivos, tipoPor, zipLista, zipPega, arcoDe, pintar, adiantar, abrir };
})(typeof globalThis !== "undefined" ? globalThis : this);
