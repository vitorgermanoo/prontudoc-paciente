// Prontudoc R8.75 · perguntas do prontuário odontológico (adulto e infantil) e da ficha de endodontia, a partir dos modelos em papel do consultório.
// Tipos: t = texto, sn = sim/não (+ detalhe opcional), d = data, op = opções, ta = texto longo, n = número.
(function (root) {
  "use strict";
  // R9.82: de onde o paciente veio; o paciente responde na anamnese do celular e o Resumo do mês soma (mes.js)
  const ORIGENS = ["Instagram", "Google", "Indicação de paciente", "Familiar ou amigo", "Convênio", "Passou em frente"];
  const FICHA_ADULTO = [
    ["nome", "Nome completo", "t", { req: true, all: true }], ["nasc", "Nascimento", "d"], ["genero", "Gênero", "t", { sug: ["Feminino", "Masculino", "Outro"], ph: "Escolha ou digite" }],
    ["rg", "RG", "t"], ["cpf", "CPF", "t"], ["telefone", "Telefone (WhatsApp)", "t"], ["email", "E-mail", "t"],
    ["endereco", "Endereço", "t", { w2: true }], ["cidade", "Cidade", "t"], ["estado", "Estado", "t"], ["cep", "CEP", "t"], ["indicado", "Como conheceu a clínica", "t", { ph: "Escolha ou escreva quem indicou" }], ["convenio", "Convênio", "t"], ["msgDatas", "Recebe mensagens de datas e campanhas?", "op", { op: ["Sim", "Não"], pad: "Sim", w2: true }], // R9.62: já vem ativado; quem não quer, "Não"
  ];
  // R9.62: o que o outro paciente é deste → o que este é do outro
  const PARENTES = { "Pai ou mãe": "Filho ou filha", "Filho ou filha": "Pai ou mãe", "Marido ou esposa": "Marido ou esposa", "Irmão ou irmã": "Irmão ou irmã", "Avô ou avó": "Neto ou neta", "Neto ou neta": "Avô ou avó", "Outro parente": "Outro parente" };
  const FICHA_INFANTIL = [
    ["responsavel", "Nome do responsável", "t", { w2: true }], ["acompanha", "Quem acompanha nas consultas", "t"], ["telefone2", "Outro telefone", "t"],
  ];
  // R9.38: alergias comuns no consultório, a um toque. O texto escolhido vai para a mesma resposta de antes ({v, d}); r = o que a reação causou.
  const ALERGIAS = [
    ["Remédios", ["Penicilina / amoxicilina", "Cefalosporina (cefalexina)", "Azitromicina / eritromicina", "Clindamicina", "Sulfa (Bactrim)", "Metronidazol", "Dipirona", "Paracetamol", "AAS / anti-inflamatório", "Corticoide", "Codeína / tramadol", "Não sei o nome do remédio"]],
    ["No dentista", ["Anestésico local", "Látex (luva e balão)", "Metal / níquel", "Resina / acrílico", "Iodo", "Clorexidina", "Eugenol (cravo)", "Esparadrapo / adesivo"]],
    ["Alimentos e outros", ["Leite", "Ovo", "Camarão / frutos do mar", "Amendoim / castanhas", "Corante", "Conservante (sulfito)", "Própolis", "Banana / kiwi / abacate", "Picada de inseto", "Poeira / pólen"]],
  ];
  // falta de ar, inchaço, desmaio e hospital viram "reação grave" (seguranca-rx.js)
  const REACOES = ["Falta de ar", "Inchaço no rosto, na boca ou na garganta", "Desmaio ou queda de pressão", "Precisou de hospital", "Manchas, coceira ou vermelhidão", "Enjoo ou dor de barriga", "Não lembro"];
  // R9.46: respondeu Sim? As opções aparecem para tocar, sem digitar. so = no celular do paciente não há campo de texto; um = só uma opção.
  // Os nomes entre parênteses são reconhecidos pelos alertas da receita (seguranca-rx.js): há teste.
  const op = (l, x) => Object.assign({ lista: [["", l]] }, x);
  const DOENCAS = ["Pressão alta", "Diabetes", "Problema no coração", "Colesterol alto", "Tireoide", "Problema nos rins", "Problema no fígado ou hepatite", "Gastrite ou úlcera", "Epilepsia ou convulsão", "Anemia", "Osteoporose", "Ansiedade ou depressão", "Câncer", "HIV", "Lúpus ou artrite reumatoide"];
  const REMEDIOS = ["Pressão (losartana, enalapril)", "Diabetes (metformina, insulina)", "Anticoagulante (Xarelto, Marevan)", "AAS", "Colesterol (sinvastatina)", "Tireoide (levotiroxina)", "Antidepressivo (fluoxetina, sertralina)", "Calmante ou para dormir (Rivotril, zolpidem)", "Corticoide (prednisona)", "Osteoporose (alendronato)", "Estômago (omeprazol)", "Vitaminas"];
  const RUINS = ["Tontura", "Desmaio", "Coração acelerado", "Falta de ar", "Coceira ou manchas", "Inchaço", "Enjoo", "Não lembro"];
  const ANAMNESE_ADULTO = [
    ["Histórico de saúde", [
      ["sistemica", "Tem alguma doença sistêmica?", "sn", op(DOENCAS, { det: "Qual?" })], ["medic", "Toma algum medicamento?", "sn", op(REMEDIOS, { det: "Qual?" })], ["alergia", "Tem alguma alergia?", "sn", { det: "A quê?", lista: ALERGIAS, outra: "Outra alergia: escreva aqui", reac: REACOES }],
      ["anestR", "Já passou mal com anestesia de dentista?", "sn", op(RUINS, { det: "O que aconteceu?" })], ["asma", "Tem asma, bronquite ou rinite?", "sn", op(["Asma", "Bronquite", "Rinite"], { det: "Qual?", so: true })],
      ["pressaoN", "Pressão arterial", "op", { op: ["Normal", "Alta", "Baixa", "Não sabe / não aferida"] }], ["convOdonto", "Tem convênio odontológico?", "sn", { det: "Qual?" }],
      ["gravida", "Está grávida?", "sn", op(["1 mês", "2 meses", "3 meses", "4 meses", "5 meses", "6 meses", "7 meses", "8 meses", "9 meses", "Não sei"], { det: "Quantos meses?", fem: true, so: true, um: true })], ["anticonc", "Usa anticoncepcional?", "sn", { fem: true }],
    ]],
    ["O que o paciente sente", [
      ["dor", "Sente dor em algum dente?", "sn", op(["Em cima, lado direito", "Em cima, na frente", "Em cima, lado esquerdo", "Embaixo, lado direito", "Embaixo, na frente", "Embaixo, lado esquerdo", "Não sei dizer"], { det: "Onde?" })], ["sensib", "Sente sensibilidade (quente, frio ou doce)?", "sn", op(["Quente", "Frio", "Doce"], { det: "Com o quê?", so: true })], ["sangraEsc", "A gengiva sangra ao escovar?", "sn"],
    ]],
    ["Exame clínico inicial (feito pelo dentista)", [
      ["caries", "Cáries?", "sn", { det: "Onde?" }], ["tartaro", "Tártaro?", "sn"], ["sangra", "Sangramento gengival?", "sn"], ["ausentes", "Dentes ausentes?", "sn", { det: "Quais?" }], ["orto", "Necessidade ortodôntica?", "sn"],
    ]],
    ["Outras informações", [["info", "Informações adicionais", "ta"], ["gostos", "Gostos do paciente (para a conversa e o atendimento)", "ta"]]],
  ];
  const ANAMNESE_INFANTIL = [
    ["Histórico médico", [
      ["alergia", "Tem alguma alergia?", "sn", { det: "A quê?", lista: ALERGIAS, outra: "Outra alergia: escreva aqui", reac: REACOES }], ["tratMed", "Está em tratamento médico?", "sn", op(["Pediatra", "Alergia ou respiração", "Coração", "Diabetes", "Neurologista", "Psicólogo ou psiquiatra"], { det: "Qual?" })], ["medic", "Toma algum medicamento?", "sn", op(["Vitaminas ou ferro", "Antialérgico", "Bombinha para asma", "Corticoide (prednisolona)", "Remédio para convulsão", "Ritalina ou Venvanse", "Insulina"], { det: "Qual?" })], ["reacao", "Já teve reação a medicamento ou anestesia?", "sn", { det: "Qual?", lista: [ALERGIAS[0], ["No dentista", ["Anestésico local"]]], reac: REACOES }],
      ["cronica", "Tem doença crônica?", "sn", op(["Diabetes", "Problema no coração", "Problema nos rins", "Epilepsia ou convulsão", "Anemia", "Refluxo"], { det: "Qual?" })], ["cirurgia", "Já fez cirurgia ou ficou internado?", "sn", op(["Amígdala ou adenoide", "Hérnia", "Apendicite", "Pneumonia ou bronquite", "Coração", "Fratura", "Fimose"], { det: "Por quê?" })], ["asma", "Asma, bronquite ou alergias?", "sn", op(["Asma", "Bronquite", "Rinite", "Alergia"], { det: "Qual?", so: true })],
      ["convulsao", "Já teve convulsões?", "sn"], ["sangra", "Sangra muito quando se machuca?", "sn"], ["defic", "Tem alguma deficiência ou necessidade especial?", "sn", op(["Autismo (TEA)", "TDAH", "Síndrome de Down", "Física ou motora", "Auditiva", "Visual", "Intelectual"], { det: "Qual?" })],
    ]],
    ["Histórico odontológico e hábitos", [
      ["dentista", "Já foi ao dentista?", "sn"], ["medo", "Tem medo de dentista?", "sn"], ["chupeta", "Usa ou usou chupeta ou chupa o dedo?", "sn", op(["Ainda usa", "Parou antes dos 2 anos", "Parou com 2 ou 3 anos", "Parou depois dos 3 anos"], { det: "Até quando?", so: true, um: true })], ["mamadeira", "Usa mamadeira?", "sn"],
      ["bruxismo", "Range os dentes (bruxismo)?", "sn"], ["escova", "Escova os dentes todos os dias?", "sn", op(["1 vez", "2 vezes", "3 vezes ou mais"], { det: "Quantas vezes?", so: true, um: true })], ["supervis", "A escovação é supervisionada?", "sn", op(["Mãe", "Pai", "Avó ou avô", "Outra pessoa"], { det: "Por quem?", so: true })],
      ["fluor", "Usa creme dental com flúor?", "sn"], ["doces", "Come doces com frequência?", "sn"],
    ]],
    ["Outras informações", [["info", "Informações adicionais", "ta"], ["gostos", "Gostos da criança (desenho, time, música…)", "ta"]]],
  ];
  const DECLARACAO = "Declaro que as informações acima são verdadeiras e autorizo o tratamento odontológico proposto.";
  const ENDO = [
    ["Anamnese", [["dente", "Dente", "t"], ["queixa", "Queixa principal", "ta"], ["pregressa", "História pregressa", "ta"], ["atual", "História atual", "ta"]]],
    ["Exame radiográfico", [["coroa", "Coroa", "t"], ["camara", "Câmara pulpar", "t"], ["canais", "Canais", "t"], ["reabs", "Reabsorção", "t"], ["obtAnt", "Obturação", "t"], ["corpo", "Corpo estranho", "t"], ["raizes", "Raízes", "t"], ["periapice", "Periápice", "t"], ["osso", "Osso alveolar", "t"]]],
    ["Inspeção e exploração", [["estrutura", "Estrutura", "t"], ["cor", "Coloração", "t"], ["corGeng", "Coloração gengival", "t"], ["edemaI", "Edema", "sn"], ["fistula", "Fístula", "sn"], ["perdaDent", "Perda dentinária", "t"], ["bolsa", "Bolsa (mm)", "n"], ["trajeto", "Trajeto fistuloso", "t"]]],
    ["Palpação, percussão e testes", [["palpCor", "Palpação coronária", "op", { op: ["+", "−"] }], ["palpApi", "Palpação apical", "op", { op: ["+", "−"] }], ["edemaP", "Edema", "op", { op: ["+", "−"] }], ["mobil", "Mobilidade", "op", { op: ["0", "1", "2", "3"] }], ["percV", "Percussão vertical", "op", { op: ["+", "−"] }], ["percH", "Percussão horizontal", "op", { op: ["+", "−"] }], ["frioIni", "Frio · início", "op", { op: ["Imediato", "Tardio", "Sem resposta"] }], ["frioDec", "Frio · declínio", "op", { op: ["Rápido", "Lento"] }], ["frioRes", "Frio · a dor", "op", { op: ["Exacerba", "Alivia"] }], ["calIni", "Calor · início", "op", { op: ["Imediato", "Tardio", "Sem resposta"] }], ["calDec", "Calor · declínio", "op", { op: ["Rápido", "Lento"] }], ["calRes", "Calor · a dor", "op", { op: ["Exacerba", "Alivia"] }]]],
    ["Tratamento", [["trat", "Tratamento", "op", { op: ["Pulpectomia", "Penetração desinfetante", "Retratamento", "Pulpotomia"] }], ["diag", "Diagnóstico", "t", { w2: true }]]],
    ["Observações da odontometria", [["odm", "Anotações (as medidas por canal ficam nas tabelas abaixo)", "ta", { all: true, ph: "Ex.: localizador apical, radiografia de odontometria" }]]],
    ["Preparo e medicação", [["limas", "Marca das limas", "t", { fix: true }], ["sqa", "Substância química auxiliar", "t"], ["irrig", "Irrigação-aspiração", "t"], ["mic", "Medicação intracanal", "t"], ["msist", "Medicação sistêmica", "t"], ["posop", "Pós-operatório", "op", { op: ["Bom", "Satisfatório", "Ruim"] }]]],
    ["Obturação", [["cones", "Cones", "op", { op: ["Guta-percha", "Outros"] }], ["cimento", "Cimento (marca)", "t", { fix: true }], ["pasta", "Pasta", "t"], ["retentor", "Preparo para retentor", "sn"], ["medidas", "Medidas do retentor", "t"], ["selamento", "Selamento cavitário", "t"]]],
  ];
  // R8.83: siglas exatamente como na legenda da ficha de endodontia (p. 8): P.P = pulpotomia, M.P = medicação preparatória, PC = pulpectomia, P.D = penetração desinfetante
  const SESSOES = [["E.C", "Exame clínico"], ["C.A", "Cirurgia de acesso"], ["P.P", "Pulpotomia"], ["M.P", "Medicação preparatória"], ["ODM", "Odontometria"], ["PC", "Pulpectomia"], ["P.D", "Penetração desinfetante"], ["P.Q.C", "Preparo químico-cirúrgico"], ["M.I.C", "Medicação intracanal"], ["OBT", "Obturação do canal"], ["DESOBT", "Desobturação do canal"]];
  // R8.83: tabelas por canal da ficha (p. 7)
  const CANAIS = ["Único", "V", "P", "L", "D", "M", "MV", "MV2", "ML", "DV", "DL"];
  const ODONTOMETRIA = [["cad", "CAD"], ["crd", "CRD"], ["crt", "CRT"], ["ref", "Referência"]];
  const PQC = [["ii", "II"], ["if", "IF"], ["crt", "CRT"], ["tipo", "Tipo de preparo"]];
  // R8.84: Ortodontia — avaliação, plano/aparelho e uma linha por manutenção (arcos copiados da consulta anterior)
  const ORTO = [ // R9.15: ficha no jeito da usada pelas ortodontistas (quase tudo em botões, pouco para escrever)
    ["Ficha ortodôntica", [["dent", "Dentição", "op", { op: ["Decídua", "Mista", "Permanente"] }], ["angle", "Classe de Angle", "op", { op: ["Classe I", "Classe II div. 1", "Classe II div. 2", "Classe III"] }], ["canD", "Caninos · lado direito", "op", { op: ["Classe I", "Classe II", "Classe III", "Sem classificação"] }], ["canE", "Caninos · lado esquerdo", "op", { op: ["Classe I", "Classe II", "Classe III", "Sem classificação"] }], ["linhaMed", "Linha média", "op", { op: ["Coincidente", "Desviada p/ direita", "Desviada p/ esquerda"] }], ["cruzada", "Mordida cruzada", "sn"], ["sobreTipo", "Sobremordida", "op", { op: ["Normal", "Mordida aberta", "Mordida profunda"] }], ["overbite", "Sobremordida (mm)", "n"], ["overjet", "Sobressaliência (mm)", "n"], ["perfil", "Perfil facial", "op", { op: ["Reto", "Convexo", "Côncavo"] }], ["apinh", "Apinhamento", "op", { op: ["Ausente", "Leve", "Moderado", "Severo"] }], ["atm", "ATM", "op", { op: ["Sem alteração", "Estalido", "Dor", "Limitação"] }], ["habitos", "Hábitos (sucção, respiração bucal, deglutição atípica)", "t"]]],
    ["Análise radiográfica", [["ausRx", "Dentes ausentes", "t", { ph: "Ex.: 18, 28" }], ["retidos", "Dentes retidos", "t"], ["supraRx", "Supranumerários", "t", { ph: "HSE, HSD, HIE, HID" }], ["agenesia", "Agenesias", "t"], ["perdaOssea", "Perda óssea", "sn"], ["reabs", "Reabsorção radicular", "sn"]]],
    ["Documentação", [["docOrto", "Documentação ortodôntica", "t", { ph: "Panorâmica, telerradiografia, fotos, escaneamento" }], ["sna", "SNA (°)", "n"], ["snb", "SNB (°)", "n"], ["anb", "ANB (°)", "n"], ["fma", "FMA (°)", "n"], ["impa", "IMPA (°)", "n"], ["cefalo", "Análise cefalométrica", "ta"]]],
    ["Planejamento", [["queixa", "Queixa do paciente", "ta"], ["fase", "Fase do tratamento", "op", { op: ["Preventiva", "Interceptativa", "Corretiva", "Contenção"] }], ["exod", "Exodontias", "t", { ph: "Ex.: 14, 24, 34, 44" }], ["meses", "Previsão do tempo (meses)", "n"], ["objetivo", "Objetivo do tratamento", "ta"], ["planoOrto", "Plano detalhado", "ta", { all: true }], ["aparelho", "Tipo de aparelho", "op", { op: ["Fixo metálico", "Fixo estético", "Autoligado", "Alinhadores", "Móvel", "Expansor", "Contenção"] }], ["marcaOrto", "Marca do aparelho", "t", { fix: true }], ["prescricao", "Prescrição dos bráquetes", "t", { ph: "Ex.: Roth, MBT" }], ["seqFios", "Sequência de fios planejada", "t", { ph: "Ex.: 0.014 NiTi → 0.018 NiTi → 0.019x0.025 aço" } ], ["slot", "Slot", "op", { op: ["0.018\"", "0.022\""] }], ["bandas", "Bandas e tubos", "t", { ph: "Ex.: bandas 16 e 26; tubos 36 e 46" }], ["instalacao", "Data de instalação", "d"], ["contencao", "Contenção planejada", "t"]]],
  ];
  const ORTO_CONS = [["data", "Data", "d"], ["pres", "Presença", null, ["Compareceu", "Faltou", "Remarcou"]], ["arcoSup", "Arco superior", "dl"], ["arcoInf", "Arco inferior", "dl"], ["lig", "Ligaduras", null, null, ["Elástica", "Elástica transparente", "Metálica", "Conjugada (8)", "Autoligado: sem ligadura"]], ["elast", "Elásticos", null, null, ["Sem elásticos", "Classe II", "Classe III", "Intermaxilar vertical", "Box anterior", "Cruzado", "Corrente elástica"]], ["ajustes", "Ajustes / dobras", null, null, ["Troca de arco", "Recolagem de bráquete", "Dobras de primeira ordem", "Ativação de mola", "Corrente elástica", "Desgaste interproximal", "Reposicionamento de bráquete"]], ["higiene", "Higiene", null, ["Boa", "Regular", "Ruim"]], ["obs", "Intercorrências / obs."]];
  const ARCOS = ["0.012 NiTi", "0.014 NiTi", "0.016 NiTi", "0.018 NiTi", "0.016x0.022 NiTi", "0.017x0.025 NiTi", "0.019x0.025 NiTi", "0.016 aço", "0.018 aço", "0.020 aço", "0.017x0.025 aço", "0.019x0.025 aço", "0.017x0.025 TMA", "0.019x0.025 TMA"];
  // R8.84: HOF (módulo para habilitados) — o Prontudoc NÃO sugere doses: só registra o planejado, o aprovado e o usado
  const HOF = [
    ["Avaliação facial", [["queixaH", "Queixa e expectativa", "ta"], ["fototipo", "Fototipo (Fitzpatrick)", "op", { op: ["I", "II", "III", "IV", "V", "VI"], velho: true }], ["alergH", "Alergias (anestésicos, ácido hialurônico, toxina, látex)", "ta", { velho: true }], ["anticoag", "Usa anticoagulante ou AAS", "sn"], ["autoimune", "Doença autoimune", "sn"], ["herpes", "Herpes labial recorrente", "sn"], ["gestH", "Gestante ou amamentando", "sn", { fem: true }], ["procPrev", "Procedimentos faciais anteriores (produto e data)", "ta"]]],
    ["Termo", [["tcle", "Termo de consentimento assinado", "sn"], ["fotosAntes", "Fotos de antes", "sn", { velho: true }], ["habilit", "Profissional habilitado (registro)", "t", { velho: true }]]],
  ];
  const REGIOES = ["Frontal (testa)", "Glabela", "Periorbicular", "Têmporas", "Malar / zigomático", "Olheira", "Nariz", "Sulco nasogeniano", "Lábio superior", "Lábio inferior", "Comissura labial", "Mento (queixo)", "Mandíbula", "Masseter", "Pescoço"];
  const HOF_APL = [["data", "Data", "d"], ["regiao", "Região", null, REGIOES], ["produto", "Produto", null, null, ["Toxina botulínica", "Ácido hialurônico", "Bioestimulador de colágeno", "Fios de PDO", "Hialuronidase"]], ["fabr", "Fabricante"], ["usado", "Quantidade", "n"], ["un", "Unidade", null, ["U", "mL", "fios", "seringas", "frascos"]], ["obs", "Obs."]]; // R8.98: sem lote/planejado/aprovado
  // R8.85: listas prontas (setinha) em todos os prontuários; o texto livre continua valendo. Número do dente fica sem lista.
  const sug = (defs, m) => { for (const [, d] of defs) for (const f of d) if (m[f[0]]) f[3] = Object.assign(f[3] || {}, { sug: m[f[0]] }); };
  const UF = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
  const sugFicha = (defs) => { for (const f of defs) { const m = { estado: UF, convenio: ["Particular", "Odontoprev", "Amil Dental", "SulAmérica Odonto", "Bradesco Dental", "Porto Seguro Odonto", "Uniodonto", "MetLife", "Hapvida"], indicado: ORIGENS, acompanha: ["Mãe", "Pai", "Avó", "Avô", "Responsável legal"] }[f[0]]; if (m) f[3] = Object.assign(f[3] || {}, { sug: m }); } };
  sugFicha(FICHA_ADULTO); sugFicha(FICHA_INFANTIL);
  sug(ENDO, {
    queixa: ["Dor espontânea", "Dor ao frio", "Dor ao quente", "Dor ao mastigar", "Inchaço", "Fístula", "Dente escurecido", "Encaminhado para canal"],
    coroa: ["Íntegra", "Cariada", "Restaurada", "Fraturada", "Com coroa protética", "Destruída"], camara: ["Normal", "Atresiada", "Calcificada", "Ampla", "Com nódulo pulpar"],
    canais: ["Visíveis", "Atresiados", "Calcificados", "Curvos", "Com reabsorção interna"], reabs: ["Ausente", "Interna", "Externa", "Apical"],
    obtAnt: ["Ausente", "Satisfatória", "Curta", "Sobreobturação", "Com falhas"], corpo: ["Ausente", "Instrumento fraturado", "Pino", "Material extravasado"],
    raizes: ["Normais", "Curvas", "Dilaceradas", "Curtas", "Rizogênese incompleta", "Com reabsorção"], periapice: ["Normal", "Espessamento do ligamento", "Lesão radiolúcida", "Lesão radiopaca (condensante)"],
    osso: ["Normal", "Perda horizontal", "Perda vertical", "Rarefação difusa"], estrutura: ["Preservada", "Pouco remanescente", "Fratura", "Trinca"],
    cor: ["Normal", "Escurecida", "Acinzentada", "Amarelada", "Rósea"], corGeng: ["Normal", "Avermelhada", "Arroxeada", "Pálida"], perdaDent: ["Ausente", "Cárie", "Abrasão", "Erosão", "Fratura"],
    trajeto: ["Ausente", "Rastreado: aponta para este dente", "Rastreado: aponta para outro dente"],
    diag: ["Polpa normal", "Pulpite reversível", "Pulpite irreversível sintomática", "Pulpite irreversível assintomática", "Necrose pulpar", "Dente previamente tratado", "Periodontite apical sintomática", "Periodontite apical assintomática", "Abscesso apical agudo", "Abscesso apical crônico", "Osteíte condensante"],
    sqa: ["Hipoclorito de sódio 1%", "Hipoclorito de sódio 2,5%", "Hipoclorito de sódio 5,25%", "Clorexidina gel 2%", "EDTA 17%"], irrig: ["Hipoclorito + EDTA", "Soro fisiológico", "Clorexidina 2%", "Agitação ultrassônica"],
    mic: ["Hidróxido de cálcio", "Hidróxido de cálcio + PMCC", "Clorexidina gel 2%", "Otosporin", "Tricresol formalina"], msist: ["Não", "Analgésico", "Anti-inflamatório", "Antibiótico"],
    limas: ["Dentsply Sirona (ProTaper)", "Dentsply Sirona (WaveOne)", "VDW (Reciproc)", "Easy (ProDesign)", "MK Life", "Bassi"],
    cimento: ["AH Plus", "Sealer 26", "Endofill", "Bio-C Sealer", "Sealapex", "MTA Fillapex"], pasta: ["Hidróxido de cálcio", "Calen", "Ultracal", "Pasta iodoformada"],
    selamento: ["Coltosol", "Ionômero de vidro", "Resina composta", "Cimento provisório", "Restauração definitiva"],
  });
  sug(ORTO, {
    marcaOrto: ["Morelli", "Abzil / 3M", "Orthometric", "Aditek", "Eurodonto", "American Orthodontics", "Ormco", "Invisalign", "ClearCorrect"],
    queixa: ["Dentes tortos", "Dentes separados", "Mordida", "Estética do sorriso", "Indicação do dentista"], habitos: ["Sucção digital", "Chupeta", "Mamadeira", "Respiração bucal", "Deglutição atípica", "Roer unhas", "Bruxismo"],
    mordCruz: ["Ausente", "Anterior", "Posterior direita", "Posterior esquerda", "Posterior bilateral", "Dentária", "Esquelética"],
    linhaMed: ["Coincidente", "Superior desviada à direita", "Superior desviada à esquerda", "Inferior desviada à direita", "Inferior desviada à esquerda"],
    atm: ["Sem alterações", "Estalido", "Crepitação", "Dor à palpação", "Limitação de abertura", "Desvio na abertura"],
    docOrto: ["Completa (panorâmica, telerradiografia, fotos e modelos)", "Panorâmica + telerradiografia", "Escaneamento intraoral", "Pendente"],
    cefalo: ["Padrão I", "Padrão II", "Padrão III", "Face longa", "Face curta"],
    prescricao: ["Roth", "MBT", "Edgewise standard", "Andrews", "Capelozza", "Autoligado (prescrição do fabricante)"],
    bandas: ["Bandas nos primeiros molares", "Tubos colados nos primeiros molares", "Bandas superiores e tubos inferiores", "Tubos nos segundos molares"],
    previsao: ["6 meses", "12 meses", "18 meses", "24 meses", "30 meses", "36 meses"],
    contencao: ["Fixa 3x3 inferior", "Fixa 3x3 superior e inferior", "Placa de Hawley", "Placa de acetato", "Fixa + placa removível"],
  });
  sug(HOF, {
    queixaH: ["Linhas de expressão", "Volume labial", "Olheiras", "Contorno facial", "Sorriso gengival", "Bruxismo / masseter", "Flacidez"],
    alergH: ["Nega alergias", "Lidocaína", "Articaína", "Látex", "Ácido hialurônico", "Toxina botulínica"],
    procPrev: ["Nenhum", "Toxina botulínica", "Ácido hialurônico", "Bioestimulador", "Fios de PDO", "Peeling"],
  });
  // R9.42: a anamnese respondida como documento, igual na ficha (pacientes.js) e no celular do paciente (portal/anamnese.js)
  const respAnam = (t, a) => t === "ta" || t === "op" ? a || "" : a && a.v ? (a.v === "s" ? "Sim" : "Não") + (a.d ? " · " + a.d : "") + (a.r ? " · Reação: " + a.r : "") : "";
  const DECL_ANAM = { t: "Declaração", p: ["Declaro que as respostas são verdadeiras e autorizo o uso destes dados de saúde no meu atendimento ou no de quem represento."] };
  const folhaAnam = (A, inf) => (inf ? ANAMNESE_INFANTIL : ANAMNESE_ADULTO).map(([t, qs]) => ({ t, l: qs.map(([k, rot, tp]) => { const v = respAnam(tp, A[k]); return v && rot + (/\?$/.test(rot) ? " " : ": ") + v; }).filter(Boolean) })).filter((s) => s.l.length).concat(DECL_ANAM);
  /** R9.59: o prontuário infantil vale até 16 anos completos. Sem data de nascimento, os dois ficam disponíveis. */
  const soAdulto = (nasc, hoje) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(nasc || ""), h = hoje || new Date(); if (!m) return false; const a = h.getFullYear() - m[1] - ((h.getMonth() + 1) * 100 + h.getDate() < m[2] * 100 + +m[3] ? 1 : 0); return a > 16 && a < 130; };
  root.SMProntuario = { ORIGENS, soAdulto, respAnam, folhaAnam, DECL_ANAM, FICHA_ADULTO, FICHA_INFANTIL, PARENTES, ANAMNESE_ADULTO, ANAMNESE_INFANTIL, DECLARACAO, ENDO, SESSOES, CANAIS, ODONTOMETRIA, PQC, ORTO, ORTO_CONS, ARCOS, HOF, HOF_APL, REGIOES };
  if (typeof module === "object" && module && module.exports) module.exports = root.SMProntuario;
})(typeof globalThis !== "undefined" ? globalThis : this);
