// Prontudoc R9.55 · laboratório: procedimentos, cores e etapas (a clínica em lab.js e a página do laboratório usam a mesma lista).
(function (root) {
  "use strict";
  const ETAPAS = ["Enviado", "Em produção", "Prova", "Pronto", "Entregue"];
  const TRABALHOS = {
    "Prótese fixa": ["Coroa de zircônia", "Coroa de zircônia estratificada", "Coroa de dissilicato (e.max)", "Coroa metalocerâmica", "Coroa metálica", "Coroa em cerômero", "Coroa provisória", "Coroa provisória fresada ou impressa", "Endocrown", "Faceta em cerâmica", "Lente de contato", "Inlay", "Onlay / overlay", "Núcleo metálico fundido", "Coping para prova", "Ponte fixa em zircônia", "Ponte fixa metalocerâmica", "Ponte fixa provisória", "Ponte adesiva"],
    "Sobre implante": ["Coroa sobre implante em zircônia", "Coroa sobre implante em dissilicato", "Coroa sobre implante metalocerâmica", "Provisório sobre implante", "Pilar personalizado", "Barra para protocolo", "Protocolo em resina", "Protocolo em zircônia", "Protocolo provisório (carga imediata)", "Overdenture", "Guia cirúrgico", "Guia multifuncional"],
    "Prótese removível": ["Prótese total", "Prótese total caracterizada", "Prótese parcial removível (PPR)", "Prótese parcial flexível", "Prótese parcial provisória", "Montagem de dentes para prova", "Plano de cera", "Moldeira individual", "Reembasamento", "Conserto de prótese", "Acréscimo de dente ou grampo"],
    "Placas e ortodontia": ["Placa de bruxismo", "Placa macia", "Placa de clareamento", "Protetor bucal esportivo", "Aparelho para ronco e apneia", "Contenção removível (Hawley)", "Contenção em acetato", "Contenção fixa", "Disjuntor de Hyrax", "Disjuntor de Haas", "Placa com expansor", "Mantenedor de espaço", "Arco lingual", "Botão de Nance", "Barra transpalatina", "Alinhadores (jogo)"],
    "Planejamento e modelos": ["Enceramento diagnóstico", "Enceramento digital", "Mock-up", "Modelo de estudo", "Modelo impresso em 3D", "Escaneamento de modelo", "Desenho digital do sorriso"],
  };
  const CORES = ["A1", "A2", "A3", "A3,5", "A4", "B1", "B2", "B3", "B4", "C1", "C2", "C3", "C4", "D2", "D3", "D4", "BL1", "BL2", "BL3", "BL4", "Não se aplica"];
  // cor aproximada na tela, só para achar rápido; quem define é a escala na mão
  const TOM = { A1: "#F2E7D0", A2: "#EBDABA", A3: "#E3CCA2", "A3,5": "#DBBF8E", A4: "#CDAE7E", B1: "#F3EBD6", B2: "#ECDFBC", B3: "#E2CC98", B4: "#DCC28A", C1: "#E6DDC8", C2: "#D9CCAE", C3: "#CFBF9C", C4: "#BFAC87", D2: "#E6DAC2", D3: "#DCCAA9", D4: "#D6C6A0", BL1: "#FAF8F1", BL2: "#F8F4E9", BL3: "#F6F0E1", BL4: "#F4ECD9" };
  const todos = () => Object.values(TRABALHOS).flat();
  const semAc = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const os4 = (n) => (n ? "OS " + String(n).padStart(4, "0") : "OS nova");
  /** O preço e o prazo do laboratório para um trabalho: { n, v, d } ou null. */
  const daTabela = (tabela, trab) => (tabela || []).find((x) => semAc(x.n) === semAc(trab)) || null;
  const API = { ETAPAS, TRABALHOS, CORES, TOM, todos, semAc, os4, daTabela };
  root.SMLabLista = API; if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof self !== "undefined" ? self : globalThis);
