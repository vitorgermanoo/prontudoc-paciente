// Prontudoc R9.42 · a marca da clínica nas páginas do paciente: capa com logo, nome e contato. O que vem do link entra sempre como texto, nunca como HTML.
window.PDMarca = (D, m) => {
  "use strict"; m = m || {};
  const el = (t, c, tx) => { const e = document.createElement(t); if (c) e.className = c; if (tx) e.textContent = tx; return e; }, nome = String(D.c || "").slice(0, 80), txt = (v, n) => String(v || "").slice(0, n);
  const capa = el("header", "capa"), lg = el("div", "logo"), ini = nome.replace(/^(dra?\.?|cl[ií]nica|consult[oó]rio)\s+/i, "").trim().charAt(0).toUpperCase();
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(m.logo || "")) { const i = el("img"); i.src = m.logo; i.alt = nome; lg.append(i); } else lg.append(el("b", "", ini || "♡"));
  capa.append(lg); if (nome) capa.append(el("strong", "", nome)); if (m.dentista && m.dentista !== nome) capa.append(el("span", "", txt(m.dentista, 100)));
  const pe = document.querySelector(".pe");
  if (pe) { const tel = txt(m.telefone, 30), l = [nome, txt(m.endereco, 160), txt(m.cnpj, 30)].filter(Boolean), d = el("div", "pe-c"); for (const x of l) d.append(el("span", "", x)); if (tel) { const a = el("a", "", tel); a.href = "tel:" + tel.replace(/[^\d+]/g, ""); d.append(a); } const pv = el("a", "pe-b", "Privacidade"); pv.href = "legal.html#paciente"; pv.target = "_blank"; pv.rel = "noopener"; pe.replaceChildren(d, pv, el("small", "", "Prontudoc")); }
  if (D.demo && !document.querySelector(".demo")) document.body.prepend(el("div", "demo", "Demonstração: nada é enviado."));
  return capa;
};
PDMarca.exemplo = { demo: true, t: "", k: "", n: "Ana", q: "Ana Exemplo", d: "Orçamento odontológico", c: "Clínica Sorriso", cor: "#1E8E63", m: { dentista: "Dra. Marina Exemplo", endereco: "Rua das Flores, 120 · São Paulo/SP", telefone: "(11) 90000-0000" },
  x: { titulo: "Orçamento odontológico", codigo: "EXEMPLO", linhas: ["Paciente: Ana Exemplo · nascimento 10/05/1990.", "Profissional: Dra. Marina Exemplo.", "Emitido em 05/01, válido por 15 dias."], itens: [
    { t: "Opção A · Implante com coroa · R$ 4.200,00 (recomendada)", p: ["Vantagens: não mexe nos dentes vizinhos e é a opção mais parecida com o dente natural.", "Limitações, riscos e manutenção: precisa de cirurgia e de alguns meses de cicatrização. Pede limpeza e revisão."], l: ["Dente 36 · Implante · R$ 2.600,00", "Dente 36 · Coroa sobre implante · R$ 1.600,00"] },
    { t: "Opção B · Ponte fixa · R$ 2.900,00", p: ["Vantagens: fica pronta mais rápido e não precisa de cirurgia.", "Limitações, riscos e manutenção: desgasta os dentes vizinhos."], l: ["Dentes 35 a 37 · Ponte fixa de 3 elementos · R$ 2.900,00"] },
    { t: "Escolha do paciente: opção A · Implante com coroa", p: ["Total dos itens aceitos agora: R$ 4.200,00."] },
    { t: "Declaração", p: ["Li as opções, entendi as diferenças, os riscos e a manutenção, e escolho a opção acima."] }] } }; // assinar.html#demo e anamnese.html#demo
