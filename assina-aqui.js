// Prontudoc R9.99 · "Assinar aqui": assinatura eletrônica do próprio Prontudoc (Lei 14.063/2020, simples; MP 2.200-2/2001, art. 10, § 2º). Só as contas e os textos.
// O paciente lê, confirma CPF e nascimento, aceita e digita um código de 6 números. Nunca se desenha com o dedo. Hora, IP e aparelho são os que o servidor viu (SQL 39).
// Copiado para portal/assina-aqui.js por scripts/gerar_portal.py: a página do paciente faz a mesma conta e lê o mesmo texto.
(function (root) {
  "use strict";
  const TIPOS = ["geral", "proc", "contrato", "orc", "imagem", "evol"];
  /** Receita, atestado e pedido pedem certificado digital do dentista; a anamnese não se assina. */
  const pode = (tipo) => TIPOS.includes(tipo);
  const AVISO = "Assinatura eletrônica do Prontudoc. Para assinatura com gov.br (nível avançado), use a opção gov.br.";
  const ACEITE = "Li o documento, concordo com ele e aceito assinar por este meio eletrônico.";
  const PROVA = { tela: "código mostrado na tela da clínica, com a pessoa presente", whats: "código enviado pela clínica ao WhatsApp da pessoa", link: "código enviado pela clínica junto com o link", conta: "conta aberta no Prontudoc" };
  /** O documento em texto corrido. É dele que sai o resumo: a ordem dos campos no arquivo não muda o resultado. */
  function texto(x) {
    const l = [x.titulo].concat(x.linhas || []); for (const s of x.itens || []) { l.push(s.t); l.push(...(s.p || []), ...(s.l || []).map((i) => "- " + i)); for (const g of s.g || []) l.push(g.t, ...(g.l || []).map((i) => "- " + i)); }
    return l.concat("Código do documento: " + (x.codigo || "")).map((s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim()).join("\n");
  }
  const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((n) => n.toString(16).padStart(2, "0")).join("");
  const resumo = (x) => sha(texto(x));
  /** O servidor guarda só a prova: sem a chave k, que ele não recebe, não dá para descobrir o CPF nem o código. */
  const digitos = (s) => String(s || "").replace(/\D/g, ""), prova = (k, ...p) => sha([k].concat(p).join("|")), provaQuem = (k, cpf, nasc) => prova(k, "quem", digitos(cpf), nasc), provaCod = (k, cod) => prova(k, "cod", digitos(cod));
  function codigo() { const u = new Uint32Array(1); do crypto.getRandomValues(u); while (u[0] >= 4294e6); return String(u[0] % 1e6).padStart(6, "0"); } // descarta a sobra: todos os códigos têm a mesma chance
  const falado = (c) => String(c || "").replace(/^(\d{3})(\d{3})$/, "$1 $2");
  const iniciais = (n) => String(n || "").trim().split(/\s+/).filter((p) => p && !/^(d[aeo]s?|e|dra?\.?)$/i.test(p)).slice(0, 5).map((p) => p[0].toUpperCase() + ".").join(" ");
  const cpfOculto = (c) => { const d = digitos(c); return d.length === 11 ? "***." + d.slice(3, 6) + "." + d.slice(6, 9) + "-**" : ""; };
  const aparelho = (ua) => { const s = String(ua || ""), n = /OPR\//.test(s) ? "Opera" : /Edg/.test(s) ? "Edge" : /SamsungBrowser/.test(s) ? "Samsung Internet" : /Firefox|FxiOS/.test(s) ? "Firefox" : /Chrome|CriOS/.test(s) ? "Chrome" : /Safari/.test(s) ? "Safari" : "navegador", o = /iPhone|iPod/.test(s) ? "iPhone" : /iPad/.test(s) ? "iPad" : /Android/.test(s) ? "Android" : /Windows/.test(s) ? "Windows" : /Mac/.test(s) ? "Mac" : /Linux/.test(s) ? "Linux" : ""; return n + (o ? " no " + o : ""); };
  const quando = (iso) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }).replace(",", " às") + " (horário de Brasília)";
  /** Linhas da folha de assinatura. s = { papel, nome, resp, cpf (já oculto), reg, em, ip, ap, cod, prova, por } */
  const linhas = (s) => [s.nome + (s.resp ? " (responsável legal)" : "") + (s.cpf ? " · CPF " + s.cpf : "") + (s.reg ? " · " + s.reg : ""), "Assinado em " + quando(s.em), "Confirmado por " + (s.papel === "paciente" ? "CPF, nascimento, aceite e " : "") + (PROVA[s.prova] || PROVA.tela), "Aparelho: " + aparelho(s.ap) + (s.ip ? " · IP " + s.ip : ""), s.por && "Pedido por " + s.por, "Código de verificação: " + s.cod].filter(Boolean);
  /** A última folha do PDF. sigs = [s]; rs = resumo do texto; pag = endereço da página de conferência. */
  const folha = (sigs, rs, pag) => ({ blocos: sigs.map((s) => ({ t: s.papel === "dentista" ? "Profissional" : "Paciente", l: linhas(s) })), fim: ["Resumo do documento (SHA-256): " + rs, "Para conferir, abra " + String(pag).replace(/^https:\/\//, "") + "#conferir e digite o código de verificação.", AVISO.split(". ")[0] + ". Lei 14.063/2020 e Medida Provisória 2.200-2/2001, art. 10, § 2º."] });
  const API = { folha, TIPOS, pode, AVISO, ACEITE, texto, resumo, provaQuem, provaCod, codigo, falado, digitos, iniciais, cpfOculto, aparelho, quando, linhas };
  root.SMAssinaAqui = API; if (typeof module === "object" && module && module.exports) module.exports = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
