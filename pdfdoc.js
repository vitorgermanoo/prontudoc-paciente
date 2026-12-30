// Prontudoc · documentos em PDF (R8.73): receita e encaminhamento SEMPRE numa folha A4, com a marca do dentista (logo e cores do perfil) ou a da
// Boutique Dental. Um só desenho (lista de formas em mm, origem no canto de cima) vira o PDF (Helvetica padrão do PDF, sem embutir fonte, WinAnsi)
// e também a prévia em <canvas> na tela, com as mesmas medidas. Sem rede e sem biblioteca externa. Serve na página da extensão, no service worker
// e nos testes (Node).
(function (root, factory) {
  const api = factory();
  root.SMPdf = api;
  if (typeof module === "object" && module && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const K = 72 / 25.4; // mm -> pt
  const PAGE = { w: 210, h: 297 }; // A4 retrato (mm)
  // Larguras da Helvetica / Helvetica-Bold (1/1000 em), códigos 32..255 em WinAnsi.
  const W = {"F1":[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],"F2":[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]};
  const CP1252 = { 8364: 128, 8218: 130, 402: 131, 8222: 132, 8230: 133, 8224: 134, 8225: 135, 710: 136, 8240: 137, 352: 138, 8249: 139, 338: 140, 381: 142, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 732: 152, 8482: 153, 353: 154, 8250: 155, 339: 156, 382: 158, 376: 159 };
  const code = (ch) => { const c = ch.charCodeAt(0); return c < 256 && !(c >= 128 && c < 160) ? c : CP1252[c] || 63; };
  const enc = (s) => Array.from(String(s), (ch) => String.fromCharCode(code(ch))).join("");
  const esc = (s) => enc(s).replace(/([\\()])/g, "\\$1").replace(/\r/g, "\\r");
  const num = (n) => { const v = Math.round(n * 1000) / 1000; return Object.is(v, -0) ? "0" : String(v); };
  const clean = (s) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B-\u001F]/g, " ");

  /** Largura do texto em mm (com espaço extra entre letras `cs`, em mm). */
  function tw(s, font, size, cs) {
    const w = W[font] || W.F1; let t = 0, n = 0;
    for (const ch of String(s)) { const c = code(ch); t += c >= 32 ? w[c - 32] : 0; n++; }
    return (t * size) / 1000 / K + (cs || 0) * n;
  }
  /** Maior tamanho (pt) em que o texto cabe em maxW (mm), sem passar de `min`. */
  function fit(s, font, size, maxW, min) { let z = size; while (z > (min || 6) && tw(s, font, z) > maxW) z -= 0.25; return z; }
  /** Corta com reticências se não couber em maxW (mm). */
  function cut(s, font, size, maxW) { s = String(s); if (tw(s, font, size) <= maxW) return s; while (s.length > 1 && tw(s + "…", font, size) > maxW) s = s.slice(0, -1); return s.trimEnd() + "…"; }
  /** Quebra por palavras. Devolve [{s, last}] (last = última linha do parágrafo, que não é justificada). */
  function wrap(s, font, size, maxW) {
    const out = [];
    for (const para of clean(s).split("\n")) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) { out.push({ s: "", last: true }); continue; }
      let cur = "";
      for (const wd of words) {
        const t = cur ? cur + " " + wd : wd;
        if (cur && tw(t, font, size) > maxW) { out.push({ s: cur, last: false }); cur = wd; } else cur = t;
        while (tw(cur, font, size) > maxW && cur.length > 1) { // palavra maior que a linha: corta por letras
          let i = cur.length - 1; while (i > 1 && tw(cur.slice(0, i), font, size) > maxW) i--;
          out.push({ s: cur.slice(0, i), last: false }); cur = cur.slice(i);
        }
      }
      out.push({ s: cur, last: true });
    }
    return out;
  }

  /* ---------------- cores ---------------- */
  function rgb(hex) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return [0, 0, 0];
    let h = m[1]; if (h.length === 3) h = h.replace(/./g, "$&$&");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  }
  const toHex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
  const okHex = (h) => /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(h || "").trim());
  const normHex = (h) => (okHex(h) ? toHex(rgb(h)) : null);
  /** Mistura a→b (t = 0 é a, 1 é b). */
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
  function lum(h) { const c = rgb(h).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  /** Cor de texto legível sobre `bg` (a própria `want` se tiver contraste; senão escurece/clareia até 4,5:1). */
  function legivel(want, bg, min) {
    min = min || 4.5; if (contrast(want, bg) >= min) return normHex(want);
    const alvo = lum(bg) > 0.4 ? "#000000" : "#FFFFFF";
    for (let t = 0.1; t <= 1; t += 0.1) { const c = mix(want, alvo, t); if (contrast(c, bg) >= min) return c; }
    return alvo;
  }

  /* ---------------- a folha (lista de desenho) ---------------- */
  class Folha {
    constructor(meta) { this.ops = []; this.imgs = []; this.meta = meta || {}; }
    rect(x, y, w, h, o) { o = o || {}; this.ops.push({ t: "rect", x, y, w, h, r: o.r || 0, fill: o.fill || null, stroke: o.stroke || null, lw: o.lw || 0.3, dash: o.dash || null }); }
    line(x1, y1, x2, y2, o) { o = o || {}; this.ops.push({ t: "line", x1, y1, x2, y2, color: o.color || "#000000", lw: o.lw || 0.3, dash: o.dash || null, cap: o.cap || 0 }); }
    /** y = linha de base (mm a partir do topo). Devolve a largura (mm). */
    text(x, y, s, o) {
      o = o || {}; s = clean(s);
      const font = o.bold ? "F2" : "F1", size = o.size || 10, cs = o.cs || 0, w = tw(s, font, size, cs);
      const xx = o.align === "C" ? x - w / 2 : o.align === "R" ? x - w : x;
      if (s) this.ops.push({ t: "text", x: xx, y, s, font, size, color: o.color || "#000000", ws: o.ws || 0, cs, w });
      return w;
    }
    image(x, y, w, h, img) { let i = this.imgs.indexOf(img); if (i < 0) { this.imgs.push(img); i = this.imgs.length - 1; } this.ops.push({ t: "img", x, y, w, h, i }); }
  }

  /* ---------------- PDF ---------------- */
  const b64bin = (b64) => (typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary"));
  const P = (x) => num(x * K), PY = (y) => num((PAGE.h - y) * K);
  const col = (h, op) => rgb(h).map((v) => num(v)).join(" ") + " " + op;
  function rrPath(x, y, w, h, r) {
    const X0 = x * K, X1 = (x + w) * K, Y1 = (PAGE.h - y) * K, Y0 = (PAGE.h - y - h) * K;
    r = Math.max(0, Math.min(r * K, (X1 - X0) / 2, (Y1 - Y0) / 2));
    if (!r) return `${num(X0)} ${num(Y0)} ${num(X1 - X0)} ${num(Y1 - Y0)} re`;
    const k = 0.5523 * r, n = num;
    return [`${n(X0 + r)} ${n(Y0)} m`, `${n(X1 - r)} ${n(Y0)} l`, `${n(X1 - r + k)} ${n(Y0)} ${n(X1)} ${n(Y0 + r - k)} ${n(X1)} ${n(Y0 + r)} c`,
      `${n(X1)} ${n(Y1 - r)} l`, `${n(X1)} ${n(Y1 - r + k)} ${n(X1 - r + k)} ${n(Y1)} ${n(X1 - r)} ${n(Y1)} c`, `${n(X0 + r)} ${n(Y1)} l`,
      `${n(X0 + r - k)} ${n(Y1)} ${n(X0)} ${n(Y1 - r + k)} ${n(X0)} ${n(Y1 - r)} c`, `${n(X0)} ${n(Y0 + r)} l`, `${n(X0)} ${n(Y0 + r - k)} ${n(X0 + r - k)} ${n(Y0)} ${n(X0 + r)} ${n(Y0)} c`, "h"].join(" ");
  }
  const dashOp = (d) => (d ? `[${d.map((v) => num(v * K)).join(" ")}] 0 d` : "");
  function conteudo(f) {
    const out = [];
    for (const op of f.ops) {
      if (op.t === "rect") {
        const paint = op.fill && op.stroke ? "B" : op.fill ? "f" : op.stroke ? "S" : "n";
        out.push(["q", op.fill ? col(op.fill, "rg") : "", op.stroke ? col(op.stroke, "RG") + ` ${num(op.lw * K)} w` : "", dashOp(op.dash), rrPath(op.x, op.y, op.w, op.h, op.r), paint, "Q"].filter(Boolean).join(" "));
      } else if (op.t === "line") {
        out.push(["q", col(op.color, "RG"), `${num(op.lw * K)} w`, op.cap ? `${op.cap} J` : "", dashOp(op.dash), `${P(op.x1)} ${PY(op.y1)} m ${P(op.x2)} ${PY(op.y2)} l S`, "Q"].filter(Boolean).join(" "));
      } else if (op.t === "text") {
        out.push(`BT /${op.font} ${num(op.size)} Tf ${col(op.color, "rg")} ${num(op.ws * K)} Tw ${num(op.cs * K)} Tc ${P(op.x)} ${PY(op.y)} Td (${esc(op.s)}) Tj ET`);
      } else if (op.t === "img") {
        out.push(`q ${num(op.w * K)} 0 0 ${num(op.h * K)} ${P(op.x)} ${PY(op.y + op.h)} cm /Im${op.i} Do Q`);
      }
    }
    return out.join("\n");
  }
  function pdfDate(d) { const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; }
  /** Folha -> PDF (Uint8Array). Uma folha, ou uma lista delas (R9.39: o termo tem várias páginas). */
  function pdf(folhas) {
    const fs = [].concat(folhas), f = fs[0], imgs = [...new Set(fs.flatMap((x) => x.imgs))];
    const parts = [], offs = []; let len = 0;
    const put = (s) => { parts.push(s); len += s.length; };
    const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n${body}\nendobj\n`); };
    const stream = (n, dict, data) => { offs[n] = len; put(`${n} 0 obj\n<< ${dict}${dict ? " " : ""}/Length ${data.length} >>\nstream\n`); put(data); put("\nendstream\nendobj\n"); };
    let n = 6; const refs = imgs.map((img) => { const id = n++; const sm = img.a && !img.jpeg ? n++ : 0; return { id, sm, img }; });
    const pgs = fs.map((x) => ({ x, id: n++, ct: n++ }));
    put("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, `<< /Type /Pages /Kids [${pgs.map((p) => p.id + " 0 R").join(" ")}] /Count ${pgs.length} >>`);
    obj(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    obj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    obj(5, `<< /Title (${esc(f.meta.title || "Documento")}) /Author (${esc(f.meta.author || "")}) /Creator (Prontudoc) /Producer (Prontudoc) /CreationDate (D:${pdfDate(f.meta.date || new Date())}) >>`);
    for (const r of refs) {
      const im = r.img, base = `/Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /BitsPerComponent 8`;
      if (im.jpeg) stream(r.id, `${base} /ColorSpace /DeviceRGB /Filter /DCTDecode`, b64bin(im.jpeg));
      else {
        stream(r.id, `${base} /ColorSpace /DeviceRGB /Filter /FlateDecode${r.sm ? ` /SMask ${r.sm} 0 R` : ""}`, b64bin(im.rgb));
        if (r.sm) stream(r.sm, `${base} /ColorSpace /DeviceGray /Filter /FlateDecode`, b64bin(im.a));
      }
    }
    for (const p of pgs) {
    obj(p.id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(PAGE.w * K)} ${num(PAGE.h * K)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${p.x.imgs.length ? ` /XObject << ${p.x.imgs.map((im, i) => `/Im${i} ${refs.find((r) => r.img === im).id} 0 R`).join(" ")} >>` : ""} >> /Contents ${p.ct} 0 R >>`);
    stream(p.ct, "", conteudo(p.x));
    }
    const xref = len;
    let x = `xref\n0 ${n}\n0000000000 65535 f \n`; for (let i = 1; i < n; i++) x += String(offs[i]).padStart(10, "0") + " 00000 n \n";
    put(x + `trailer\n<< /Size ${n} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const bin = parts.join(""), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i) & 255;
    return out;
  }

  /* ---------------- prévia em canvas (mesmas medidas) ---------------- */
  const IMG_CACHE = new Map();
  /** Carrega os logos da folha para o canvas (uma vez por endereço). */
  function carregarImagens(f) {
    return Promise.all(f.imgs.map((im) => {
      const src = im.src || (im.jpeg ? "data:image/jpeg;base64," + im.jpeg : "");
      if (!src || typeof Image === "undefined" || IMG_CACHE.has(src)) return null;
      return new Promise((res) => { const el = new Image(); el.onload = () => { IMG_CACHE.set(src, el); res(); }; el.onerror = () => res(); el.src = src; });
    }));
  }
  function rrCanvas(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }
  const FAMILY = 'Helvetica, Arial, "Liberation Sans", "Nimbus Sans", sans-serif';
  /** Desenha a folha no canvas. e = pixels por mm. */
  function desenhar(ctx, f, e) {
    ctx.save();
    ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, PAGE.w * e, PAGE.h * e);
    for (const op of f.ops) {
      if (op.t === "rect") {
        rrCanvas(ctx, op.x * e, op.y * e, op.w * e, op.h * e, op.r * e);
        if (op.fill) { ctx.fillStyle = op.fill; ctx.fill(); }
        if (op.stroke) { ctx.lineWidth = op.lw * e; ctx.strokeStyle = op.stroke; ctx.setLineDash(op.dash ? op.dash.map((v) => v * e) : []); ctx.stroke(); ctx.setLineDash([]); }
      } else if (op.t === "line") {
        ctx.beginPath(); ctx.moveTo(op.x1 * e, op.y1 * e); ctx.lineTo(op.x2 * e, op.y2 * e);
        ctx.lineWidth = op.lw * e; ctx.strokeStyle = op.color; ctx.lineCap = op.cap === 1 ? "round" : "butt"; ctx.setLineDash(op.dash ? op.dash.map((v) => v * e) : []); ctx.stroke(); ctx.setLineDash([]);
      } else if (op.t === "text") {
        ctx.font = `${op.font === "F2" ? 700 : 400} ${(op.size / K) * e}px ${FAMILY}`; ctx.fillStyle = op.color; ctx.textBaseline = "alphabetic";
        const pieces = op.ws ? op.s.split(" ") : [op.s];
        let x = op.x;
        for (const p of pieces) { // cada pedaço é ajustado à largura da Helvetica: a prévia fica igual ao PDF mesmo sem a fonte no aparelho
          const want = tw(p, op.font, op.size, op.cs) * e;
          if (p) {
            ctx.save(); ctx.translate(x * e, op.y * e);
            if (op.cs && "letterSpacing" in ctx) ctx.letterSpacing = op.cs * e + "px";
            const got = ctx.measureText(p).width || want; ctx.scale(want / got, 1); ctx.fillText(p, 0, 0); ctx.restore();
          }
          x += tw(p + " ", op.font, op.size, op.cs) + op.ws;
        }
      } else if (op.t === "img") {
        const im = f.imgs[op.i], el = IMG_CACHE.get(im.src || (im.jpeg ? "data:image/jpeg;base64," + im.jpeg : ""));
        if (el) ctx.drawImage(el, op.x * e, op.y * e, op.w * e, op.h * e);
      }
    }
    ctx.restore();
  }

  /* ---------------- textos do documento (português, inglês, espanhol) ---------------- */
  const L = {
    "pt-BR": { receita: "Receituário", controle: "Receituário de controle especial", via1: "1ª via · Farmácia", via2: "2ª via · Paciente", paciente: "Paciente", endereco: "Endereço", nvia: "#ª via", com: { paciente: "Paciente", farmacia: "Farmácia", prontuario: "Prontuário" }, vale: (n) => `Vale ${n} dias a partir da data`, idade: "Idade", sexo: "Sexo", cpf: "CPF ou passaporte", orient: "Orientações",
      emitente: "Identificação do emitente", nome: "Nome", cro: "CRO", registro: "Registro", cidade: "Cidade", uf: "UF", telefone: "Telefone", carimbo: "Carimbo", assinatura: "Assinatura",
      comprador: "Identificação do comprador", fornecedor: "Identificação do fornecedor", ident: "Identidade", orgao: "Órgão emissor", farmaceutico: "Assinatura do farmacêutico", data: "Data", prioridade: "Prioridade",
      vias: { oral: "Uso oral", sublingual: "Uso sublingual", topico: "Uso tópico", bochecho: "Uso tópico · bochecho", im: "Uso intramuscular", nasal: "Uso nasal" },
      prof: { "Dr.": "Cirurgião-dentista", "Dra.": "Cirurgiã-dentista", "": "Cirurgião-dentista" },
      meses: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"] },
    "en-US": { receita: "Prescription", controle: "Controlled substance prescription", via1: "Copy 1 · Pharmacy", via2: "Copy 2 · Patient", paciente: "Patient", endereco: "Address", nvia: "Copy #", com: { paciente: "Patient", farmacia: "Pharmacy", prontuario: "Chart" }, vale: (n) => `Valid for ${n} days from the date`, idade: "Age", sexo: "Sex", cpf: "CPF or passport", orient: "Instructions",
      emitente: "Prescriber", nome: "Name", cro: "License", registro: "License", cidade: "City", uf: "State", telefone: "Phone", carimbo: "Stamp", assinatura: "Signature",
      comprador: "Buyer", fornecedor: "Dispenser", ident: "ID number", orgao: "Issued by", farmaceutico: "Pharmacist signature", data: "Date", prioridade: "Priority",
      vias: { oral: "Oral use", sublingual: "Sublingual use", topico: "Topical use", bochecho: "Topical use · mouth rinse", im: "Intramuscular use", nasal: "Nasal use" },
      prof: { "Dr.": "Dentist", "Dra.": "Dentist", "": "Dentist" },
      meses: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] },
    "es-ES": { receita: "Receta", controle: "Receta de control especial", via1: "1.ª copia · Farmacia", via2: "2.ª copia · Paciente", paciente: "Paciente", endereco: "Dirección", nvia: "#.ª copia", com: { paciente: "Paciente", farmacia: "Farmacia", prontuario: "Historia clínica" }, vale: (n) => `Vale ${n} días desde la fecha`, idade: "Edad", sexo: "Sexo", cpf: "CPF o pasaporte", orient: "Indicaciones",
      emitente: "Identificación del prescriptor", nome: "Nombre", cro: "Colegiado", registro: "N.º de colegiado", cidade: "Ciudad", uf: "Provincia", telefone: "Teléfono", carimbo: "Sello", assinatura: "Firma",
      comprador: "Identificación del comprador", fornecedor: "Identificación del dispensador", ident: "Documento", orgao: "Expedido por", farmaceutico: "Firma del farmacéutico", data: "Fecha", prioridade: "Prioridad",
      vias: { oral: "Uso oral", sublingual: "Uso sublingual", topico: "Uso tópico", bochecho: "Uso tópico · enjuague", im: "Uso intramuscular", nasal: "Uso nasal" },
      prof: { "Dr.": "Odontólogo", "Dra.": "Odontóloga", "": "Odontólogo/a" },
      meses: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"] },
  };
  const lang = (l) => (L[l] ? l : "pt-BR");
  const p2 = (n) => String(n).padStart(2, "0");
  function dataCurta(d, l) { return lang(l) === "en-US" ? `${p2(d.getMonth() + 1)}/${p2(d.getDate())}/${d.getFullYear()}` : `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`; }
  function dataLonga(d, l) { const t = L[lang(l)]; return lang(l) === "en-US" ? `${t.meses[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}` : `${d.getDate()} de ${t.meses[d.getMonth()]} de ${d.getFullYear()}`; }
  const MINUSC = new Set(["de", "da", "do", "das", "dos", "e", "del", "la", "las", "los", "y", "van", "von"]);
  /** "MARIA DA SILVA" -> "Maria da Silva" (de/da/do/das/dos/e ficam minúsculos). */
  function nomeBonito(s) {
    return clean(s).trim().replace(/\s+/g, " ").toLowerCase().split(" ").map((w, i) => (i > 0 && MINUSC.has(w) ? w : w.replace(/(^|[-'’])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()))).join(" ");
  }

  /* ---------------- partes comuns do desenho ---------------- */
  const ML = 18, MR = 18, CW = PAGE.w - ML - MR, XR = PAGE.w - MR;
  /** Paleta do documento a partir da marca: fundo, texto, destaque, apoio e tons derivados. */
  function tons(m) {
    const c = (m && m.cores) || {}, fundo = normHex(c.fundo) || "#FFFFFF";
    const texto = legivel(normHex(c.texto) || "#1F2933", fundo, 7), dest = normHex(c.destaque) || "#1D1D1F";
    const apoio = normHex(c.apoio) || mix(dest, fundo, 0.45);
    return { fundo, texto, dest, destTxt: legivel(dest, fundo, 3), apoio, suave: mix(texto, fundo, 0.42), linha: mix(texto, fundo, 0.8), tinta: mix(dest, fundo, 0.93), tag: mix(dest, fundo, 0.86) };
  }
  function iniciais(nome) { const p = clean(nome).replace(/^(dr|dra)\.?\s+/i, "").trim().split(/\s+/).filter((w) => w && !MINUSC.has(w.toLowerCase())); return ((p[0] || "")[0] || "").toUpperCase() + ((p.length > 1 ? p[p.length - 1][0] : "") || "").toUpperCase(); }
  /** Cabeçalho: logo à esquerda (ou monograma), nome e registro à direita, régua de destaque. Devolve o y onde o conteúdo começa. */
  /** Cabeçalho: logo (ou monograma) à esquerda e nome/registro à direita. `comParceria` (encaminhamento): a marca parceira da clínica
   *  ("PARCERIA" + logo), depois de uma divisória fina, como no timbrado antigo dos pedidos. */
  function cabecalho(f, d, T, top, comParceria) {
    const m = d.marca || {}, logo = m.logo && m.logo.w && m.logo.h ? m.logo : null;
    const pc = comParceria && logo && m.parceria && m.parceria.logo && m.parceria.logo.w ? m.parceria : null;
    const boxH = 20, maxW = pc ? 56 : 66;
    let nameX = XR, align = "R", nameMax = CW - 8;
    if (logo) {
      const s = Math.min(maxW / logo.w, boxH / logo.h), lw = logo.w * s, lh = logo.h * s;
      f.image(ML, top + (boxH - lh) / 2, lw, lh, logo);
      let usado = lw;
      if (pc) {
        const dx = ML + lw + 5, pl = pc.logo, ph = 13.2, pw = (pl.w * ph) / pl.h, px = dx + 5;
        f.line(dx, top + 0.5, dx, top + boxH - 0.5, { color: T.linha, lw: 0.35 });
        f.text(px + pw / 2, top + 3.6, clean(pc.rotulo || "").toUpperCase(), { size: 5.8, cs: 1.05, color: pc.cor || T.destTxt, align: "C" });
        f.image(px, top + 5.8, pw, ph, pl);
        usado = px + pw - ML;
      }
      nameMax = CW - usado - 10;
    } else { // sem logo: monograma na cor de destaque
      f.rect(ML, top + 1, 18, 18, { r: 4.5, fill: T.dest });
      f.text(ML + 9, top + 12.6, iniciais(d.nome) || "Dr", { bold: true, size: 15, color: legivel("#FFFFFF", T.dest, 3), align: "C" });
      nameX = ML + 23; align = "L"; nameMax = CW - 26;
    }
    const nm = clean(d.nome), z = fit(nm, "F2", 14, nameMax, 9);
    f.text(nameX, top + 9, nm, { bold: true, size: z, color: T.texto, align });
    const sub = [d.profissao, d.registro].filter(Boolean).join("  ·  ");
    f.text(nameX, top + 14.6, sub, { size: fit(sub, "F1", 9.5, nameMax, 7), color: T.suave, align });
    if (d.especialidade) f.text(nameX, top + 19.4, d.especialidade, { size: fit(d.especialidade, "F1", 8.5, nameMax, 6.5), color: T.suave, align });
    const y = top + boxH + 5;
    f.line(ML, y, XR, y, { color: T.linha, lw: 0.3 });
    f.rect(ML, y - 0.7, 22, 1.4, { r: 0.7, fill: T.dest });
    f.rect(ML + 23.5, y - 0.7, 6, 1.4, { r: 0.7, fill: T.apoio });
    return y;
  }
  /** Rodapé: endereço, telefone e e-mail centralizados (até 2 linhas). */
  function rodape(f, d, T) {
    const m = d.marca || {};
    const partes = [m.clinica, m.endereco, [m.cidade, m.uf].filter(Boolean).join("/"), m.telefone, m.email, /^CNPJ /.test(m.doc || "") ? m.doc : ""].map((s) => clean(s).trim()).filter(Boolean);
    if (!partes.length) return PAGE.h - 12;
    const y0 = PAGE.h - 15.5;
    f.line(ML, y0, XR, y0, { color: T.linha, lw: 0.25 });
    let linhas = [partes.join("   ·   ")];
    if (tw(linhas[0], "F1", 8, 0) > CW) { const h = Math.ceil(partes.length / 2); linhas = [partes.slice(0, h).join("   ·   "), partes.slice(h).join("   ·   ")]; }
    linhas.forEach((s, i) => f.text(PAGE.w / 2, y0 + 5 + i * 3.8, s, { size: fit(s, "F1", 8, CW, 6), color: T.suave, align: "C" }));
    return y0;
  }
  const TAG = (f, x, y, s, T) => { const z = 7.2, cs = 0.35, w = tw(s.toUpperCase(), "F2", z, cs) + 5; f.rect(x, y, w, 5.2, { r: 2.6, fill: T.tag }); f.text(x + 2.5, y + 3.65, s.toUpperCase(), { bold: true, size: z, cs, color: T.destTxt }); return w; };
  const LABEL = (f, x, y, s, T, o) => f.text(x, y, String(s).toUpperCase(), Object.assign({ bold: true, size: 6.8, cs: 0.32, color: T.suave }, o || {}));
  /** Assinatura + carimbo. `yb` = base (linha da assinatura). Compacto (texto longo): data e carimbo descem, sobra mais lugar para o corpo. */
  const ALTO_SIG = { normal: 27, compacto: 18 }; // quanto a faixa da assinatura ocupa ACIMA da linha (o corpo para antes disso)
  function assinatura(f, d, T, yb, l, compacto) {
    const t = L[lang(l)];
    const cx = XR - 38, lw = 76;
    const quando = [clean(d.cidade).trim(), dataLonga(d.data || new Date(), l)].filter(Boolean).join(", ") + ".";
    f.text(XR, yb - (compacto ? 11 : 19), quando, { size: compacto ? 9.5 : 10, color: T.texto, align: "R" });
    f.line(cx - lw / 2, yb, cx + lw / 2, yb, { color: T.texto, lw: 0.35 });
    f.text(cx, yb + 4.6, clean(d.nome), { bold: true, size: fit(clean(d.nome), "F2", 10, lw + 6, 7), color: T.texto, align: "C" });
    if (d.registro) f.text(cx, yb + 8.6, d.registro, { size: 8.5, color: T.suave, align: "C" });
    // espaço do carimbo
    const sw = compacto ? 50 : 58, sh = compacto ? 23 : 30, sx = ML, sy = yb - (compacto ? 15 : 24);
    f.rect(sx, sy, sw, sh, { r: 3, stroke: T.linha, lw: 0.35, dash: [1.4, 1.1] });
    // R8.83: sem o texto "Carimbo" impresso; fica só o espaço tracejado para o carimbo físico
  }

  /* ---------------- receita ---------------- */
  const ORDEM_VIAS = ["oral", "sublingual", "bochecho", "topico", "nasal", "im"];
  /** Itens agrupados por via (na ordem acima; via desconhecida vira "oral"). */
  function agrupar(itens) {
    const g = new Map();
    for (const it of itens || []) { const v = ORDEM_VIAS.includes(it.via) ? it.via : "oral"; if (!g.has(v)) g.set(v, []); g.get(v).push(it); }
    return ORDEM_VIAS.filter((v) => g.has(v)).map((v) => ({ via: v, itens: g.get(v) }));
  }
  /** Mede/desenha o corpo da receita a partir de y0 com escala s. Devolve o y final. */
  function corpoReceita(f, grupos, T, y0, s, l, desenhar) {
    const t = L[lang(l)], medZ = 11.5 * s, posZ = 10.5 * s, lh = 5.1 * s, ind = 7.5;
    let y = y0, n = 0;
    grupos.forEach((g, gi) => {
      if (gi) y += 1.5 * s;
      if (g.orient) { // R9.99: orientações da condição do próprio dentista, depois dos remédios
        if (desenhar) TAG(f, ML, y, t.orient, T);
        y += 5.2 + 5.6 * s; for (const ln of wrap(g.orient, "F1", posZ, CW)) { if (desenhar && ln.s) f.text(ML, y, ln.s, { size: posZ, color: T.texto }); y += lh; }
        return;
      }
      if (desenhar) TAG(f, ML, y, t.vias[g.via] || g.via, T);
      y += 5.2 + 5.6 * s;
      for (const it of g.itens) {
        n++;
        const med = clean(it.med).trim(), qtd = clean(it.qtd).trim();
        const qw = qtd ? tw(qtd, "F1", 11 * s) : 0;
        const medLines = wrap(med, "F2", medZ, CW - ind - (qtd ? qw + 14 : 0));
        medLines.forEach((ln, i) => {
          if (desenhar) {
            if (i === 0) f.text(ML, y, n + ".", { bold: true, size: medZ, color: T.destTxt });
            const w = f.text(ML + ind, y, ln.s, { bold: true, size: medZ, color: T.texto });
            if (qtd && i === medLines.length - 1) {
              f.line(ML + ind + w + 2.2, y - 0.7, XR - qw - 2.2, y - 0.7, { color: T.linha, lw: 0.45, dash: [0.01, 1.25], cap: 1 });
              f.text(XR, y, qtd, { size: 11 * s, color: T.texto, align: "R" });
            }
          }
          y += lh + 0.6 * s;
        });
        for (const ln of wrap(it.pos, "F1", posZ, CW - ind)) { if (desenhar && ln.s) f.text(ML + ind, y, ln.s, { size: posZ, color: mix(T.texto, T.fundo, 0.12) }); y += lh; }
        y += 3.6 * s;
      }
    });
    return y;
  }
  /**
   * Receita em 1 folha A4. d = { marca, nome, profissao, registro, cro:{sigla,numero,uf}, cidade, paciente, endereco, controle, itens:[{via,med,qtd,pos}], data, lang }
   * R9.99: antibiotico (receituário comum com idade e sexo), via: { n, com } (uma folha por via), dias (validade), idade, sexo, cpf, orient.
   * Se o texto não couber, diminui letra e espaços (até 60%). Devolve { folha, escala }.
   */
  function receita(d) {
    const l = lang(d.lang), t = L[l], T = tons(d.marca), f = new Folha({ title: `${d.controle ? t.controle : t.receita} - ${clean(d.paciente)}`, author: clean(d.nome), date: d.data });
    if (T.fundo !== "#FFFFFF") f.rect(0, 0, PAGE.w, PAGE.h, { fill: T.fundo });
    let y = cabecalho(f, d, T, 15);
    // título (+ vias do controle especial)
    y += 9;
    f.text(ML, y, (d.controle ? t.controle : t.receita).toUpperCase(), { bold: true, size: 10.5, cs: 0.55, color: T.destTxt });
    if (d.via) {
      const v = `${t.nvia.replace("#", d.via.n)} · ${t.com[d.via.com] || ""}`, w = tw(v, "F2", 8.5, 0) + 9; f.rect(XR - w, y - 4.6, w, 6.6, { r: 3.3, stroke: T.destTxt, lw: 0.4 }); f.text(XR - w + 4.5, y - 0.2, v, { bold: true, size: 8.5, color: T.texto });
      if (d.dias) f.text(XR - w - 3, y - 0.2, t.vale(d.dias), { size: 8, color: T.suave, align: "R" });
    } else if (d.controle) {
      let x = XR;
      for (const v of [t.via2, t.via1]) { const w = tw(v, "F1", 8, 0) + 10; x -= w; f.rect(x, y - 4.4, w, 6.2, { r: 3.1, stroke: T.linha, lw: 0.3 }); f.rect(x + 2.3, y - 2.6, 2.6, 2.6, { r: 0.5, stroke: T.suave, lw: 0.3 }); f.text(x + 6.6, y - 0.4, v, { size: 8, color: T.texto }); x -= 2.5; }
    }
    y += 5;
    // emitente (controle especial): nome e CRO, endereço e cidade, telefone
    if (d.controle) {
      const h = 27; f.rect(ML, y, CW, h, { r: 3, stroke: T.linha, lw: 0.3 });
      LABEL(f, ML + 5, y + 5, t.emitente, T);
      const c1 = ML + 5, c2 = ML + CW * 0.6, r1 = y + 10.8, r2 = y + 16.4, r3 = y + 22, cro = d.cro || {}, m = d.marca || {};
      const kv = (x, yy, k, v, max) => { const kw = f.text(x, yy, k + ":", { size: 8.5, color: T.suave }); const vv = clean(v).trim(); const z = fit(vv, "F1", 9, max - kw - 2, 6.5); f.text(x + kw + 1.6, yy, cut(vv, "F1", z, max - kw - 2) || " ", { size: z, color: T.texto }); };
      kv(c1, r1, t.nome, d.nome, c2 - c1 - 4);
      if (cro.numero) kv(c2, r1, cro.sigla || t.cro, cro.numero + (cro.uf ? `     ${t.uf}: ${cro.uf}` : ""), XR - c2 - 4); else kv(c2, r1, t.registro, d.registro, XR - c2 - 4);
      kv(c1, r2, t.endereco, m.endereco, c2 - c1 - 4);
      kv(c2, r2, t.cidade, [m.cidade, m.uf].filter(Boolean).join("/"), XR - c2 - 4);
      kv(c1, r3, t.telefone, m.telefone, c2 - c1 - 4);
      y += h + 3.5;
    }
    // paciente
    const ph = d.controle ? (d.via ? 28 : 22) : d.antibiotico ? 22 : 15.5;
    f.rect(ML, y, CW, ph, { r: 3, fill: T.tinta });
    LABEL(f, ML + 5, y + 5.2, t.paciente, T, { color: T.destTxt });
    const pac = nomeBonito(d.paciente);
    f.text(ML + 5, y + 11.6, pac || " ", { bold: true, size: fit(pac, "F2", 13, CW - 10, 8), color: T.texto });
    if (d.controle) {
      const ew = f.text(ML + 5, y + 18, t.endereco + ":", { size: 8.5, color: T.suave });
      const end = clean(d.endereco).trim();
      if (end) f.text(ML + 5 + ew + 1.6, y + 18, end, { size: fit(end, "F1", 9, CW - ew - 12, 6.5), color: T.texto });
      else f.line(ML + 5 + ew + 1.6, y + 18.4, XR - 5, y + 18.4, { color: T.linha, lw: 0.3 });
    }
    // dado que falta vira linha para escrever à mão
    const campo = (x, x1, yy, k, v) => { const w = f.text(x, yy, k + ":", { size: 8.5, color: T.suave }) + 1.6, s = clean(v).trim(); if (s) f.text(x + w, yy, s, { size: fit(s, "F1", 9, x1 - x - w, 6.5), color: T.texto }); else f.line(x + w, yy + 0.4, x1, yy + 0.4, { color: T.linha, lw: 0.3 }); };
    if (d.controle && d.via) campo(ML + 5, ML + CW * 0.6, y + 24, t.cpf, d.cpf);
    if (d.antibiotico && !d.controle) { campo(ML + 5, ML + CW * 0.35, y + 18, t.idade, d.idade); campo(ML + CW * 0.4, ML + CW * 0.75, y + 18, t.sexo, d.sexo); }
    y += ph + 8;
    // pé: rodapé, comprador/fornecedor (controle) e assinatura + carimbo
    const yRod = rodape(f, d, T);
    let ySig;
    if (d.controle) {
      const ch = 37, cy = yRod - 4 - ch, gw = (CW - 5) / 2;
      for (const [i, ttl] of [[0, t.comprador], [1, t.fornecedor]]) {
        const x = ML + i * (gw + 5);
        f.rect(x, cy, gw, ch, { r: 3, stroke: T.linha, lw: 0.3 });
        LABEL(f, x + 4.5, cy + 5.4, ttl, T);
        if (i === 0) {
          const rows = [[t.nome], [t.ident, t.orgao], [t.endereco], [t.cidade, t.uf], [t.telefone]];
          rows.forEach((r, k) => {
            const yy = cy + 11.6 + k * 5.6, half = (gw - 9) / 2;
            r.forEach((lab, j) => { const x0 = x + 4.5 + (r.length > 1 ? j * (half + 2) : 0), x1 = r.length > 1 ? x0 + half - 2 : x + gw - 4.5; const kw = f.text(x0, yy, lab + ":", { size: 7.5, color: T.suave }); f.line(x0 + kw + 1.2, yy + 0.5, x1, yy + 0.5, { color: T.linha, lw: 0.25 }); });
          });
        } else {
          const yy = cy + ch - 15;
          f.line(x + 6, yy, x + gw - 6, yy, { color: T.texto, lw: 0.3 });
          f.text(x + gw / 2, yy + 4, t.farmaceutico, { size: 7.5, color: T.suave, align: "C" });
          f.text(x + gw / 2, cy + ch - 4.2, `${t.data}:  ____ / ____ / ________`, { size: 8, color: T.suave, align: "C" });
        }
      }
      ySig = cy - 14;
    } else ySig = yRod - 16;
    // corpo: cabe entre o paciente e a faixa da assinatura. 1º diminui letra e espaços até 72%; se ainda não couber, a faixa da
    // assinatura fica compacta e a letra pode descer mais (receita enorme). Nunca passa para uma segunda folha.
    const grupos = agrupar(d.itens).concat(clean(d.orient).trim() ? [{ orient: clean(d.orient).trim() }] : []), cabe = (s, c) => corpoReceita(f, grupos, T, y, s, l, false) <= ySig - (c ? ALTO_SIG.compacto : ALTO_SIG.normal);
    let s = 1, compacto = false;
    while (s > 0.72 && !cabe(s, false)) s -= 0.04;
    if (!cabe(s, false)) { compacto = true; s = 1; while (s > 0.4 && !cabe(s, true)) s -= 0.03; }
    assinatura(f, d, T, ySig, l, compacto);
    corpoReceita(f, grupos, T, y, s, l, true);
    return { folha: f, escala: Math.round(s * 100) / 100, compacto };
  }

  /* ---------------- encaminhamento / pedido ---------------- */
  /** d = { marca, nome, profissao, registro, cidade, paciente, prioridade, titulo, corpo, data, lang }. Justificado; letra 11 pt que desce até caber. */
  function encaminhamento(d) {
    const l = lang(d.lang), t = L[l], T = tons(d.marca), f = new Folha({ title: `${clean(d.titulo)} - ${clean(d.paciente)}`, author: clean(d.nome), date: d.data });
    if (T.fundo !== "#FFFFFF") f.rect(0, 0, PAGE.w, PAGE.h, { fill: T.fundo });
    let y = cabecalho(f, d, T, 15, true) + 13;
    const ttl = clean(d.titulo).trim();
    const tl = wrap(ttl, "F2", 14, CW - 10);
    for (const ln of tl) { f.text(PAGE.w / 2, y, ln.s, { bold: true, size: 14, color: T.texto, align: "C" }); y += 6.4; }
    f.rect(PAGE.w / 2 - 9, y - 2.6, 18, 1.2, { r: 0.6, fill: T.dest });
    y += 4;
    const ph = 15.5; f.rect(ML, y, CW, ph, { r: 3, fill: T.tinta });
    LABEL(f, ML + 5, y + 5.2, t.paciente, T, { color: T.destTxt });
    const pac = nomeBonito(d.paciente), prio = clean(d.prioridade).trim();
    const pw = prio ? tw(prio, "F2", 9.5) + 10 : 0;
    f.text(ML + 5, y + 11.6, pac || " ", { bold: true, size: fit(pac, "F2", 13, CW - 14 - pw, 8), color: T.texto });
    if (prio) { LABEL(f, XR - 5, y + 5.2, t.prioridade, T, { align: "R" }); f.text(XR - 5, y + 11.6, prio, { bold: true, size: 9.5, color: /urg|emerg/i.test(prio) ? legivel("#C2410C", T.tinta) : T.destTxt, align: "R" }); }
    y += ph + 9;
    const yRod = rodape(f, d, T), ySig = yRod - 16;
    const medir0 = (z, lh) => { let yy = y; for (const ln of wrap(d.corpo, "F1", z, CW)) yy += ln.s ? lh : lh * 0.55; return yy; };
    const compacto = medir0(8, 4) > ySig - ALTO_SIG.normal; // texto enorme: faixa da assinatura compacta
    assinatura(f, d, T, ySig, l, compacto);
    const lim = ySig - (compacto ? ALTO_SIG.compacto : ALTO_SIG.normal) + 2;
    const medir = (z, lh) => { let yy = y; for (const ln of wrap(d.corpo, "F1", z, CW)) yy += ln.s ? lh : lh * 0.55; return yy; };
    let z = 11, lh = 5.6;
    while (z > 6.5 && medir(z, lh) > lim) { z -= 0.25; lh = z * 0.5; }
    while (z > 5 && medir(z, lh) > lim) { z -= 0.25; lh = z * 0.46; } // texto enorme: até 5 pt, linhas mais juntas
    // nunca uma 2ª folha: se nem a 5 pt couber, o que passaria da assinatura não é desenhado e a última linha termina em "[…]" (quem gera avisa)
    let cortado = false;
    for (const ln of wrap(d.corpo, "F1", z, CW)) {
      if (!ln.s) { y += lh * 0.55; continue; }
      if (y > lim) { cortado = true; break; }
      let txt = ln.s, last = ln.last;
      if (y + lh > lim && medir(z, lh) > lim) { // última linha que cabe e ainda sobra texto
        while (txt && tw(txt + " […]", "F1", z) > CW) txt = txt.replace(/\s*\S+$/, "");
        txt += " […]"; last = true; cortado = true;
      }
      const sp = (txt.match(/ /g) || []).length;
      const ws = !last && sp > 0 ? (CW - tw(txt, "F1", z)) / sp : 0;
      f.text(ML, y, txt, { size: z, color: T.texto, ws: ws > 6 ? 0 : ws });
      y += lh;
      if (cortado) break;
    }
    return { folha: f, fonte: z, compacto, cortado };
  }

  /* ---------------- termo de consentimento (R9.39) ---------------- */
  /** Termo em quantas folhas precisar, com espaço para o selo do gov.br no fim. d = dadosDoc + { titulo, linhas: [quem], itens (SMTermos), assina: [quem assina, um selo para cada], codigo, data }.
   *  O código vai em todas as folhas: é por ele que o Prontudoc reconhece o arquivo quando volta assinado. */
  function termo(d) {
    const T = tons(d.marca), fs = []; let f, y, lim;
    const nova = () => { f = new Folha({ title: clean(d.titulo), author: clean(d.nome), date: d.data }); fs.push(f); if (T.fundo !== "#FFFFFF") f.rect(0, 0, PAGE.w, PAGE.h, { fill: T.fundo }); y = fs.length === 1 ? cabecalho(f, d, T, 15) + 11 : 22; lim = rodape(f, d, T) - 10; };
    const par = (s, z, lh, o) => { o = o || {}; const x = ML + (o.rec || 0); wrap(s, o.bold ? "F2" : "F1", z, CW - (o.rec || 0)).forEach((ln, i) => { if (y > lim) nova(); if (o.ponto && !i) f.text(x - 3.6, y, "\u2022", { size: z, color: T.texto }); f.text(x, y, ln.s, { size: z, bold: o.bold, color: T.texto }); y += lh; }); };
    const tit = (s, z) => { if (y + 13 > lim) nova(); y += 2.6; par(s, z, z * 0.5, { bold: true }); };
    nova(); par(d.titulo, 14, 6.4, { bold: true }); y += 1; for (const s of d.linhas || []) par(s, 9.5, 4.7);
    for (const s of d.itens) { tit(s.t, 10.5); for (const p of s.p || []) { par(p, 9.5, 4.6); y += 0.8; } for (const x of s.l || []) par(x, 9.5, 4.6, { rec: 5, ponto: true }); for (const g of s.g || []) { tit(g.t, 9.5); for (const x of g.l) par(x, 9.5, 4.6, { rec: 5, ponto: true }); } }
    // R9.99: assinado dentro do Prontudoc: no lugar dos selos, a folha de assinatura. d.folha = { blocos: [{ t, l }], fim: [linhas] }
    if (d.folha) { nova(); par("Folha de assinatura", 14, 6.4, { bold: true }); y += 1; for (const b of d.folha.blocos) { tit(b.t, 10.5); for (const x of b.l) par(x, 9.5, 4.9); y += 2; } y += 3; for (const x of d.folha.fim) { par(x, 8.5, 4.2); y += 1.2; } }
    else { if (y + 46 > lim) nova(); y += 8; f.text(ML, y, [clean(d.cidade).trim(), dataLonga(d.data, "pt-BR")].filter(Boolean).join(", ") + ".", { size: 9.5, color: T.texto }); y += 5; }
    if (!d.folha) [].concat(d.assina).forEach((q, i) => { const x = ML + i * 90; f.rect(x, y, 84, 26, { r: 3, stroke: T.linha, lw: 0.35, dash: [1.4, 1.1] }); f.text(x + 42, y + 14, "Coloque aqui o selo do gov.br", { size: 8, color: T.suave, align: "C" }); f.text(x, y + 31, clean(q), { bold: true, size: fit(clean(q), "F2", 9.5, 84, 6), color: T.texto }); });
    fs.forEach((x, i) => x.text(PAGE.w / 2, PAGE.h - 19, "Código do documento: " + d.codigo + " · folha " + (i + 1) + " de " + fs.length, { size: 7.5, color: T.suave, align: "C" }));
    return fs;
  }

  return { termo, K, PAGE, W, tw, wrap, fit, cut, rgb, toHex, mix, lum, contrast, legivel, normHex, okHex, Folha, pdf, desenhar, carregarImagens, receita, encaminhamento, agrupar, nomeBonito, dataCurta, dataLonga, L, tons };
});
