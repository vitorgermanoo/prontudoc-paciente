// Prontudoc R9.99 · nome fácil de cada procedimento, só para o que o PACIENTE lê (portal, orçamento, proposta e avisos). Na ficha do dentista e no financeiro o nome original não muda.
// SMNomeSimples.de({ nome, dente }) → { t: "Canal do dente 11", s: "Limpa e fecha o dente por dentro." }. SMNomeSimples.lista(itens) junta a limpeza e o implante com enxerto numa linha só.
(function (root) {
  "use strict";
  const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  // [o que procurar no nome, nome fácil (com o dente vira "… do dente 11"), frase curta, nome quando não há dente]. Vale o primeiro que casar: o mais específico vem antes.
  const R = [
    // avaliação, consulta e exames
    [/^aval|avaliacao/, "Avaliação", "O dentista examina e explica o que você precisa."],
    [/primeira consulta do bebe/, "Primeira consulta do bebê", "Exame com calma e orientação para os pais."],
    [/urgencia endod|alivio de dor/, "Alívio da dor", "Tira a dor hoje. O tratamento continua depois."],
    [/consulta.*urgencia/, "Consulta de urgência", "Para resolver a dor ou o problema do momento."],
    [/manutencao ortodontica|manutencao de aparelho/, "Manutenção do aparelho", "Ajuste para os dentes continuarem andando."],
    [/clareamento.*(desvitalizado|escurecido)/, "Clareamento por dentro", "Clareia um dente que escureceu depois do canal.", "Clareamento de um dente escuro"],
    [/manutencao de clareamento/, "Retoque do clareamento", "Mantém a cor que você conquistou."],
    [/placa de acetato para clareamento/, "Moldeira do clareamento", "Plaquinha que leva o gel nos dentes, em casa."],
    [/clareamento.*caseiro/, "Clareamento em casa", "Você usa o gel em casa, com acompanhamento."],
    [/clareamento/, "Clareamento no consultório", "Deixa os dentes mais claros, na cadeira do dentista."],
    [/visita domiciliar/, "Atendimento em casa", "O dentista vai até você."],
    [/distancia/, "Consulta por vídeo", "Conversa e orientação a distância."],
    [/segunda opiniao/, "Segunda opinião", "Outro olhar sobre o seu caso."],
    [/consulta|planejamento para tratamento/, "Consulta", "Exame e conversa sobre o seu tratamento."],
    [/\btomografia/, "Tomografia", "Imagem em 3D dos ossos e dos dentes."],
    [/panoramica/, "Radiografia panorâmica", "Mostra todos os dentes numa imagem só."],
    [/telerradiografia/, "Radiografia do perfil do rosto", "Usada para planejar o aparelho."],
    [/mao e punho/, "Radiografia da mão", "Mostra a fase de crescimento."],
    [/radiografia da articulacao/, "Radiografia da articulação do queixo", "Mostra a junta que abre e fecha a boca."],
    [/radiogra/, "Radiografia", "Imagem para ver o que não aparece por fora."],
    [/documentacao/, "Fotos e exames para o aparelho", "Tudo o que é preciso para planejar."],
    [/anatomopatologico|puncao aspirativa|raspado em lesoes/, "Exame de laboratório", "Uma pequena amostra vai para análise."],
    [/biopsia/, "Biópsia", "Uma pequena amostra vai para análise no laboratório."],
    [/fluxo salivar|ph salivar|vitalidade|laboratoriais/, "Teste", "Exame rápido e sem dor.", "Teste rápido"],
    [/laudo/, "Laudo", "Documento do dentista sobre o seu caso."],
    [/fotografias/, "Fotos do sorriso", "Para acompanhar o antes e o depois."],
    [/modelos de estudo/, "Modelo dos dentes", "Uma cópia da sua boca para planejar."],
    // limpeza, gengiva e prevenção
    [/raspagem a campo aberto/, "Limpeza profunda com cirurgia", "Limpa embaixo da gengiva onde a limpeza comum não chega."],
    [/raspagem.*subgeng|subgeng/, "Limpeza profunda (subgengival)", "Tira o tártaro de baixo da gengiva.", 0, "raspagem subgengival"],
    [/raspagem.*supra|supragengival/, "Limpeza (supragengival)", "Tira o tártaro de cima da gengiva.", 0, "raspagem supragengival"],
    [/raspagem|fatores de retencao/, "Limpeza (raspagem)", "Tira o tártaro dos dentes.", 0, "raspagem"],
    [/profilaxia|^limpeza|polimento coronario/, "Limpeza (profilaxia)", "Tira a placa e dá polimento nos dentes.", 0, "profilaxia"],
    [/manutencao periodontal/, "Limpeza de manutenção", "Mantém a gengiva saudável."],
    [/biofilme|higiene bucal|atividade educativa/, "Aula de escovação", "Como escovar e usar o fio dental do jeito certo."],
    [/controle de dieta/, "Orientação de alimentação", "O que comer para ter menos cárie."],
    [/diamino|cariostatico|carie incipiente|mancha branca/, "Tratamento da cárie no começo", "Para a cárie sem precisar de broca."],
    [/verniz|fluor|remineralizacao/, "Flúor", "Deixa o dente mais forte contra a cárie."],
    [/selante/, "Selante", "Película que protege o dente da cárie."],
    [/dessensibilizacao|lesao cervical/, "Tratamento da sensibilidade", "Para o dente parar de doer com frio e doce."],
    [/gengivite necros|abscesso periodontal|pericoronarite/, "Tratamento da gengiva inflamada", "Tira a dor e a infecção da gengiva."],
    [/fotodinamica period/, "Laser na gengiva", "Ajuda a acabar com as bactérias da gengiva."],
    [/peri-implantite/, "Tratamento da gengiva do implante", "Cuida da inflamação em volta do implante."],
    [/pigmentacao gengival/, "Clareamento da gengiva", "Tira as manchas escuras da gengiva."],
    [/recobrimento radicular|enxerto (conjuntivo|gengival|pediculado)|geng.*peri-implantar/, "Enxerto de gengiva", "Cobre a raiz e deixa a gengiva mais forte."],
    [/toxina.*sorriso gengival/, "Botox para o sorriso (toxina botulínica)", "Mostra menos gengiva quando você sorri."],
    [/gengivectomia|gengivoplastia|aumento de coroa clinica|cunha proximal|tunelizacao/, "Cirurgia da gengiva", "Acerta o contorno e o tamanho da gengiva."],
    [/periodontal a retalho|odontologica a retalho/, "Cirurgia da gengiva", "Limpa em profundidade e protege o osso."],
    [/tecidual guiada/, "Recuperação do osso e da gengiva", "Ajuda o corpo a refazer o que foi perdido."],
    [/estabilizacao (por|de paciente)/, "Apoio para o atendimento", "Ajuda a ficar seguro e quieto na cadeira."],
    [/imobilizacao|contencao periodontal|contencao de dente/, "Fixação dos dentes", "Segura os dentes no lugar enquanto firmam."],
    [/reducao.*(luxacao|fratura)|conservador de luxacao/, "Volta do dente para o lugar", "Reposiciona o que saiu do lugar na batida."],
    // canal
    [/retratamento|material obturador/, "Novo canal", "Refaz o canal antigo: limpa e fecha de novo por dentro.", "Refazer o canal"],
    [/pulpotomia|pulpectomia/, "Tratamento do nervo", "Tira a parte inflamada de dentro do dente, e a dor junto.", "Tratamento do nervo do dente"],
    [/capeamento/, "Proteção do nervo", "Protege o nervo para não precisar de canal.", "Proteção do nervo do dente"],
    [/fotodinamica no canal/, "Laser no canal", "Ajuda a acabar com as bactérias lá dentro."],
    [/perfuracao endo|corpo estranho intracanal|instrumento fraturado/, "Reparo do canal", "Resolve um problema dentro do dente."],
    [/apicificacao|rizogenese|revascularizacao/, "Canal", "Ajuda a raiz do dente jovem a terminar de se formar.", "Canal de dente jovem"],
    [/curativo de demora|curativo/, "Curativo", "Remédio dentro do dente até a próxima consulta.", "Curativo no dente"],
    [/pino de fibra apos/, "Pino do canal", "Dá apoio para reconstruir o dente."],
    [/remocao de nucleo/, "Retirada do pino", "Tira o pino antigo para refazer o tratamento."],
    [/reembasamento de coroa/, "Ajuste do dente provisório", "Para encaixar melhor."],
    [/coroa provisoria(?! sobre)/, "Coroa provisória", "Protege o dente até a definitiva ficar pronta."],
    [/nucleo|pino\b/, "Pino", "Dá apoio para reconstruir o dente.", "Pino no dente"],
    [/apicetomia|amputacao radicular/, "Cirurgia na ponta da raiz", "Tira a infecção que o canal não alcança."],
    [/endodont|endodond|\bcanal\b/, "Canal", "Limpa e fecha o dente por dentro, para salvar o dente.", "Tratamento de canal"],
    // implante e enxerto (antes da coroa e da extração)
    [/reimplante/, "Volta do dente para o lugar", "Coloca de novo o dente que caiu na batida."],
    [/remocao de implante/, "Retirada do implante", "Tira o implante que não firmou."],
    [/implante imediato a exodontia/, "Extração e implante no mesmo dia", "Tira o dente e já coloca o implante."],
    [/reabertura de implante/, "Abertura do implante", "Prepara a gengiva para receber o dente."],
    [/guia cirurgico/, "Guia do implante", "Peça que deixa o implante no lugar exato."],
    [/moldagem ou escaneamento sobre implante/, "Molde do implante", "Medida para fazer o dente do implante."],
    [/coroa provisoria sobre implante/, "Dente provisório do implante", "Fica no lugar até o definitivo ficar pronto."],
    [/coroa.*implante|pilar protetico/, "Coroa do implante", "O dente novo, preso no implante."],
    [/parafuso|manutencao de (protocolo|protese sobre)/, "Revisão da prótese do implante", "Limpa, confere e aperta."],
    [/overdenture/, "Dentadura presa em implantes", "Encaixa e não sai do lugar."],
    [/protocolo.*cirurgica/, "Implantes para a dentadura fixa", "Os implantes que seguram a dentadura."],
    [/protocolo/, "Dentadura fixa em implantes", "Todos os dentes de volta, presos nos implantes."],
    [/implanto suportada/, "Ponte sobre implantes", "Dentes fixos, presos nos implantes."],
    [/mini-implante \(ancoragem|instalacao de mini-implante|ancoragem/, "Apoio para o aparelho", "Pininho que ajuda a mover os dentes."],
    [/hyrax com mini|marpe/, "Aparelho que abre o céu da boca", "Alarga a parte de cima aos poucos."],
    [/implante/, "Implante", "Raiz nova, de titânio, no lugar do dente que falta.", "Implante de dente"],
    [/seio maxilar|enxerto.*oss|osso liofil|osso autog|ossea guiada/, "Enxerto de osso", "Aumenta o osso para receber o implante."],
    [/preservacao de alveolo/, "Enxerto depois da extração", "Guarda o espaço e o osso para o futuro."],
    [/plaquetas/, "Enxerto do próprio sangue", "Ajuda a cicatrizar mais rápido."],
    // extração e cirurgia
    [/raiz residual/, "Extração da raiz", "Tira a raiz que ficou do dente.", "Extração de raiz"],
    [/(inclus|impactad)/, "Extração", "Tira o dente que não nasceu ou nasceu pela metade.", "Extração de dente preso"],
    [/supranumerario/, "Extração", "Tira o dente que nasceu sobrando.", "Extração do dente a mais"],
    [/exodontias multiplas/, "Extração de vários dentes", "Tira os dentes e deixa a gengiva lisa."],
    [/exodontia|extracao|odonto-?seccao/, "Extração", "Tira o dente que não dá mais para salvar.", "Extração de dente"],
    [/tracionamento/, "Cirurgia para puxar o dente", "Ajuda o dente preso a descer para o lugar."],
    [/\bulectomia|\bulotomia/, "Abertura da gengiva", "Abre caminho para o dente nascer."],
    [/freno|frenul|frenectomia|brid/, "Cirurgia do freio", "Solta a pele que prende o lábio ou a língua."],
    [/alveoloplastia|torus|exostose|vestibulo|sulco gengivo/, "Cirurgia para acertar o osso e a gengiva", "Prepara a boca para o próximo passo."],
    [/remocao de sutura/, "Retirada dos pontos", "Rápido e quase sem sentir."],
    [/sutura/, "Pontos", "Fecha o corte para cicatrizar bem."],
    [/alveolite/, "Curativo da extração", "Tira a dor de quem extraiu um dente."],
    [/hemorragia/, "Controle do sangramento", "Faz o sangue parar com segurança."],
    [/drenagem|dreno/, "Drenagem do inchaço", "Tira o pus e alivia a dor."],
    [/cisto|tumor|odontoma|mucocele|ranula|lipoma|hiperplasia|calculo salivar/, "Retirada de lesão", "Tira a bolinha ou o caroço, e manda analisar se precisar.", "Retirada de lesão da boca"],
    [/fistula/, "Fechamento de abertura no céu da boca", "Fecha a passagem que ficou entre a boca e o nariz."],
    [/ortognatica/, "Cirurgia da mandíbula", "Acerta a posição dos ossos do rosto."],
    [/ermac/, "Cirurgia para abrir o céu da boca", "Alarga a parte de cima."],
    [/bichectomia/, "Afinar as bochechas", "Tira um pouco da gordura da bochecha."],
    [/estomatite|halitose|xerostomia|mucosite/, "Cuidado da boca", "Trata feridas, boca seca ou mau hálito."],
    // restauração e estética
    [/recimentacao|cimentacao/, "Colagem da peça", "Prende a peça no lugar, bem firme.", "Colar a peça de volta"],
    [/dente quebrado|colagem de fragmentos/, "Conserto", "Devolve o formato do dente.", "Conserto de dente quebrado"],
    [/troca de restauracao/, "Troca da restauração", "Tira a antiga, escura, e faz uma da cor do dente.", "Troca de restauração"],
    [/polimento de rest/, "Polimento das restaurações", "Deixa liso e com brilho."],
    [/restauracao temporaria|provisorio para restauracao/, "Restauração provisória", "Protege o dente até a definitiva."],
    [/onlay|inlay|metalica fundida|endocrown/, "Restauração feita sob medida", "Peça que encaixa e protege o dente."],
    [/restaurac|ionomero|amalgama/, "Restauração", "Tira a cárie e fecha o dente, com o formato de antes.", "Restauração de dente"],
    [/diastema/, "Fechar o espaço entre os dentes", "Com resina da cor do dente."],
    [/recontorno|microabrasao/, "Acabamento do sorriso", "Pequenos ajustes no formato e nas manchas."],
    [/joia/, "Joia no dente", "Um brilho colado, sem furar."],
    [/faceta|lente/, "Faceta", "Capa fina que muda a cor e o formato do dente.", "Faceta no dente"],
    [/mock-?up|enceramento/, "Teste do sorriso", "Você vê como vai ficar antes de fazer."],
    // próteses
    [/moldagem|escaneamento|modelos/, "Molde dos dentes", "Medida da boca para fazer a peça sob medida."],
    [/prova de peca/, "Prova da peça", "Confere o encaixe e a cor antes de prender."],
    [/remocao de trabalho|remocao de protese/, "Retirada da prótese antiga", "Tira a peça para fazer uma nova."],
    [/reembasamento|ajuste de protese/, "Ajuste da dentadura", "Para firmar e não machucar.", "Ajuste da dentadura ou da ponte móvel"],
    [/conserto/, "Conserto da dentadura", "Arruma o que quebrou ou soltou.", "Conserto da dentadura ou da ponte móvel"],
    [/tecnica de hall|coroa de (acetato|aco|policarbonato)/, "Coroa de criança", "Capinha que protege o dente até a troca."],
    [/parcial removivel|\bppr\b|removivel (flexivel|com)/, "Ponte móvel", "Repõe os dentes que faltam. Você tira para limpar."],
    [/protese total|dentadura/, "Dentadura", "Repõe todos os dentes de cima ou de baixo."],
    [/protese (parcial )?fixa|ponte/, "Ponte fixa", "Repõe o dente que falta, presa nos vizinhos."],
    [/coroa/, "Coroa", "Capa que cobre e protege o dente inteiro.", "Coroa no dente"],
    // placas, dor e mordida
    [/ronco/, "Placa para o ronco", "Usada para dormir, ajuda a respirar melhor."],
    [/protetor/, "Protetor para esporte", "Protege os dentes de pancadas."],
    [/toxina.*bruxismo/, "Botox para o apertamento (toxina botulínica)", "Relaxa os músculos de quem range os dentes."],
    [/ajuste de placa/, "Ajuste da placa", "Deixa a placa confortável."],
    [/bruxismo|oclusal (estab|resil)|miorrelaxante/, "Placa para dormir", "Protege os dentes de quem aperta ou range."],
    [/ajuste oclusal/, "Ajuste da mordida", "Acerta o encontro dos dentes de cima e de baixo."],
    [/\bagulhamento|infiltracao em ponto|bloqueio anestesico|\bdor\b|tens\b|artrocentese|viscossuplementacao|orofacial/, "Tratamento da dor no rosto", "Alivia a dor dos músculos e da articulação."],
    [/oxido nitroso/, "Sedação leve", "Gás que acalma. Você fica acordado."],
    [/sedacao/, "Sedação", "Você descansa durante o tratamento, com médico ao lado."],
    [/necessidades especiais|condicionamento|adaptacao comport/, "Consulta para se acostumar", "Com calma, para perder o medo."],
    // aparelho
    [/alinhador|setup/, "Alinhador transparente", "Placas que movem os dentes e quase não aparecem."],
    [/attachment/, "Apoio do alinhador", "Pontinho de resina que ajuda a mover o dente."],
    [/desgaste interproximal/, "Espaço entre os dentes", "Desgaste bem fino para os dentes se alinharem.", "Espaço entre os dentes para o aparelho"],
    [/braquete/, "Colar a peça do aparelho", "Prende a pecinha no dente."],
    [/remocao do aparelho/, "Retirada do aparelho", "Tira o aparelho e limpa os dentes."],
    [/troca de arco|elasticos/, "Ajuste do aparelho", "Troca do fio ou dos elásticos."],
    [/instalacao de aparelho|aparelho fixo/, "Colocação do aparelho", "O aparelho fixo começa aqui."],
    [/mantenedor/, "Guardião do espaço", "Segura o lugar até o dente novo nascer."],
    [/placa de contencao|contencao/, "Contenção do aparelho", "Segura os dentes no lugar depois do aparelho."],
    [/aparelho|arco lingual|barra trans|bionator|blocos|botao de nance|disjuntor|distalizador|gianelly|grade palatina|herbst|mascara facial|mentoneira|modelador|monobloco|pistas|placa|plano (anterior|inclinado)|quadrihelice|regulador|simoes|splinter|ortodont/, "Aparelho", "Ajuda os dentes e os ossos a irem para o lugar.", "Aparelho para os dentes"],
    // rosto
    [/retoque de toxina/, "Retoque do botox (toxina botulínica)", "Pequeno ajuste depois da aplicação."],
    [/toxina|botox/, "Botox (toxina botulínica)", "Suaviza as marcas de expressão."],
    [/hialuronidase/, "Retirada do preenchimento", "Desfaz o preenchimento com segurança."],
    [/preenchimento labial/, "Preenchimento dos lábios", "Mais volume e contorno na boca."],
    [/sulco naso/, "Preenchimento do bigode chinês", "Suaviza a linha entre o nariz e a boca."],
    [/malar/, "Preenchimento da maçã do rosto", "Devolve o volume da bochecha."],
    [/de mento\b/, "Preenchimento do queixo", "Melhora o contorno do queixo."],
    [/preenchimento de mandibula/, "Contorno do rosto", "Desenha a linha da mandíbula."],
    [/olheiras/, "Preenchimento das olheiras", "Deixa o olhar mais descansado."],
    [/preench|hialuron/, "Preenchimento", "Devolve volume e contorno."],
    [/rinomodelacao/, "Contorno do nariz sem cirurgia", "Pequenos ajustes com preenchimento."],
    [/colageno/, "Estímulo de colágeno", "Deixa a pele mais firme aos poucos."],
    [/fios/, "Fios para firmar a pele", "Sustentam e estimulam a pele do rosto."],
    [/skinbooster|intradermo|microagulhamento|peeling|luz pulsada/, "Cuidado com a pele do rosto", "Melhora a pele, o brilho e as marcas."],
    [/lip ?lift|lifting labial/, "Levantar o lábio", "Pequena cirurgia que mostra mais o lábio."],
  ];
  const doDente = (d) => (d ? (/^\d{2}$/.test(d) ? " do dente " : " dos dentes ") + d : "");
  /** Um procedimento: { t: nome fácil com o dente, s: frase curta, l: parte da limpeza }. Sem regra (nome escrito à mão pela clínica): fica o nome como está. */
  function de(i) {
    const n = norm(i.nome), d = String(i.dente || "").trim(), r = R.find((x) => x[0].test(n)); if (!r) return { t: String(i.nome || "") + (d ? ", dente " + d : ""), s: "", l: "" };
    const nome = !d && r[3] ? r[3] : r[1]; return { t: r[4] || !d ? nome : nome.replace(/( \([^)]*\))?$/, (p) => (/\bdentes?\b/.test(nome) || nome.split(" ").length > 3 ? doDente(d).replace(/^ dos? /, ", ") : doDente(d)) + p), s: r[2], l: r[4] || "" };
  }
  const ehImpl = (n) => /implante/.test(n) && !/coroa|pilar|remocao|reabertura|guia|moldagem|protocolo|protese|enxerto|mini-implante|manutencao|parafuso|peri-/.test(n), ehEnx = (n) => /enxerto.*(oss|liofil)|osseo|ossea guiada|seio maxilar/.test(n) && !/implante/.test(n);
  /** Linhas para a tela: a limpeza vira uma só e o implante com enxerto do mesmo dente também. Cada linha guarda os itens originais ("de"), com os valores de sempre. feito(i) separa o que já foi do que falta. */
  function lista(itens, feito) {
    const out = [], ok = feito || ((i) => i.status === "feito"), limpa = new Map(), n = itens.map((i) => norm(i.nome)), usado = new Set();
    itens.forEach((i, k) => {
      if (usado.has(k)) return; const x = de(i);
      if (x.l) { const g = limpa.get(!!ok(i)); if (g) { g.de.push(i); if (!g.l.includes(x.l)) g.l.push(x.l); return; } const u = { t: x.t, s: x.s, l: [x.l], de: [i] }; limpa.set(!!ok(i), u); out.push(u); return; }
      const par = i.dente && (ehImpl(n[k]) || ehEnx(n[k])) ? itens.findIndex((y, j) => j !== k && !usado.has(j) && y.dente === i.dente && !!ok(y) === !!ok(i) && (ehImpl(n[k]) ? ehEnx(n[j]) : ehImpl(n[j]))) : -1;
      if (par >= 0) { usado.add(par); out.push({ t: "Implante e enxerto" + doDente(String(i.dente)), s: "Aumenta o osso e coloca a raiz nova, de titânio.", de: [i, itens[par]] }); return; }
      out.push({ t: x.t, s: x.s, de: [i] });
    });
    for (const g of limpa.values()) if (g.l.length > 1) { const l = ["raspagem supragengival", "raspagem subgengival", "raspagem", "profilaxia"].filter((y) => g.l.includes(y)); g.t = "Limpeza (" + l.slice(0, -1).join(", ") + " e " + l[l.length - 1] + ")"; g.s = "Tira o tártaro e a placa, e cuida da gengiva."; }
    return out.map(({ t, s, de }) => ({ t, s, de }));
  }
  const API = { de, lista, norm };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.SMNomeSimples = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
