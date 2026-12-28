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

// Prontudoc R9.18 · separa os dentes e calcula o alinhamento fora da tela (orto-auto.js), para o escaneamento girar sem travar.
"use strict";

onmessage = (e) => {
  try { const r = e.data.exemplo ? SMBoca.exemplo(e.data.exemplo, e.data.op) : SMOrtoAuto.preparar(e.data.m, e.data.op); postMessage({ r }, [r.pos.buffer, r.nor.buffer, r.col.buffer, r.mov.buffer, r.idx.buffer, r.idxAl.buffer]); }
  catch (x) { postMessage({ erro: String(x.message || x) }); }
};
