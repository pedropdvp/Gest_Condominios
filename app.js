// SGC (Sistema de Gestão de Condomínios) Market Dashboard - Interactive Controller

// Global Chart References
let globalMarketChart = null;
let ptMarketChart = null;
let competitorMatrixChart = null;
let revenueBreakdownChart = null;

document.addEventListener('DOMContentLoaded', () => {
  initTabNavigation();
  initCalculator();
  initAccordions();
  initDatabaseInspector();
  initCharts();
});

// 1. Navigation Tab Handling
function initTabNavigation() {
  const tabs = document.querySelectorAll('.nav-tab');
  const pages = document.querySelectorAll('.dashboard-page');
  const navContainer = document.querySelector('.nav-container');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active from all tabs
      tabs.forEach(t => t.classList.remove('active'));
      // Add active to clicked
      tab.classList.add('active');

      // Hide all pages
      pages.forEach(page => page.classList.remove('active'));
      // Show targeted page
      const targetPage = document.getElementById(tab.dataset.tab);
      if (targetPage) {
        targetPage.classList.add('active');
      }

      // Scroll selected tab into view center if it's overflowed
      if (navContainer) {
        const tabLeft = tab.offsetLeft;
        const tabWidth = tab.offsetWidth;
        const containerWidth = navContainer.offsetWidth;
        navContainer.scrollTo({
          left: tabLeft - (containerWidth / 2) + (tabWidth / 2),
          behavior: 'smooth'
        });
      }

      // Re-trigger layout adjustments for Chart.js if visible
      setTimeout(() => {
        if (tab.dataset.tab === 'tab-internacional') {
          if (globalMarketChart) globalMarketChart.resize();
          if (competitorMatrixChart) competitorMatrixChart.resize();
        }
        if (tab.dataset.tab === 'tab-nacional') {
          if (ptMarketChart) ptMarketChart.resize();
          if (revenueBreakdownChart) revenueBreakdownChart.resize();
        }
      }, 50);
    });
  });
}

// 2. SaaS & Revenue Calculator for SGC Market
function initCalculator() {
  const slideFractions = document.getElementById('slide-fractions');
  const slideFractionPrice = document.getElementById('slide-fraction-price');
  const slideExpansion = document.getElementById('slide-expansion');
  const slideTxFee = document.getElementById('slide-tx-fee');

  if (!slideFractions) return;

  const updateCalculations = () => {
    const fractions = parseInt(slideFractions.value);
    const fractionPrice = parseFloat(slideFractionPrice.value);
    const expansionRate = parseInt(slideExpansion.value) / 100;
    const txFeeRate = parseFloat(slideTxFee.value) / 100;

    // Update Slider Value labels
    document.getElementById('val-fractions').innerText = `${fractions.toLocaleString()} Frações`;
    document.getElementById('val-fraction-price').innerText = `€${fractionPrice.toFixed(2)}/fração/mês`;
    document.getElementById('val-expansion').innerText = `+${slideExpansion.value}% ao ano`;
    document.getElementById('val-tx-fee').innerText = `${slideTxFee.value}% de taxa`;

    // SGC Calculations
    // 1. Software Subscription MRR & ARR
    const softwareMrr = fractions * fractionPrice;
    const softwareArr = softwareMrr * 12;

    // 2. Setup/Onboarding CapEx (Estimated €25 per Condominium building. Average 20 fractions per building)
    const buildingsCount = Math.ceil(fractions / 20);
    const setupCapex = buildingsCount * 25; 

    // 3. Digital Transaction Commission (Average quota €35/month, 70% adopt digital payments via SGC MBWay/PayPal/CC)
    const averageQuota = 35;
    const digitalAdoption = 0.70;
    const annualBillingVolume = fractions * averageQuota * 12 * digitalAdoption;
    const txArr = annualBillingVolume * txFeeRate;

    // 4. Combined Portfolio totals
    const totalArr = softwareArr + txArr;

    // Update result fields
    document.getElementById('res-mrr').innerText = `€${Math.round(softwareMrr).toLocaleString()}`;
    document.getElementById('res-arr').innerText = `€${Math.round(softwareArr).toLocaleString()}`;
    document.getElementById('res-capex').innerText = `€${Math.round(setupCapex).toLocaleString()}`;
    document.getElementById('res-tx').innerText = `€${Math.round(txArr).toLocaleString()}`;
    document.getElementById('res-total-arr').innerText = `€${Math.round(totalArr).toLocaleString()}`;

    // Update the breakdown graph
    updateRevenueBreakdownChart(setupCapex, softwareArr, txArr);
  };

  // Add event listeners
  [slideFractions, slideFractionPrice, slideExpansion, slideTxFee].forEach(slider => {
    slider.addEventListener('input', updateCalculations);
  });

  // Run initial calculation
  updateCalculations();
}

// 3. Accordion Handler for Modules
function initAccordions() {
  const headers = document.querySelectorAll('.accordion-header');
  headers.forEach(header => {
    header.addEventListener('click', () => {
      const parent = header.parentElement;
      const isActive = parent.classList.contains('active');
      
      // Close all accordions
      document.querySelectorAll('.accordion-item').forEach(item => {
        item.classList.remove('active');
        item.querySelector('.accordion-content').style.maxHeight = null;
      });

      if (!isActive) {
        parent.classList.add('active');
        const content = parent.querySelector('.accordion-content');
        content.style.maxHeight = content.scrollHeight + "px";
      }
    });
  });
}

// 4. Interactive Database Schema Inspector
const dbTablesData = {
  "empresa_gestao": {
    name: "empresa_gestao",
    type: "Entidade Raiz (SaaS Tenant)",
    desc: "Representa a empresa de gestão de condomínios que assina a plataforma SaaS. Todos os condomínios e dados operacionais estão hierarquicamente ligados a esta tabela para garantir o isolamento absoluto de dados entre clientes (Multi-tenancy).",
    fields: [
      { name: "id_empresa", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária do tenant." },
      { name: "nome", type: "VARCHAR(150)", key: "", desc: "Nome comercial da empresa de gestão." },
      { name: "nif", type: "VARCHAR(20)", key: "UK", desc: "NIF fiscal português único." },
      { name: "email", type: "VARCHAR(150)", key: "", desc: "Email de contacto comercial." },
      { name: "telefone", type: "VARCHAR(30)", key: "", desc: "Contacto telefónico corporativo." },
      { name: "morada", type: "VARCHAR(255)", key: "", desc: "Morada fiscal da sede." },
      { name: "estado", type: "ENUM(ATIVO,INATIVO,SUSPENSO)", key: "", desc: "Estado de subscrição SaaS." },
      { name: "created_at", type: "DATETIME", key: "", desc: "Data de criação do registo." },
      { name: "updated_at", type: "DATETIME", key: "", desc: "Data da última atualização." }
    ],
    relations: [
      "empresa_gestao (1:N) condominio (Através de id_empresa)",
      "empresa_gestao (1:N) utilizador (Através de id_empresa)"
    ]
  },
  "condominio": {
    name: "condominio",
    type: "Entidade Operacional",
    desc: "Representa um condomínio físico (prédio ou conjunto residencial) gerido pela empresa.",
    fields: [
      { name: "id_condominio", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária do condomínio." },
      { name: "nome", type: "VARCHAR(150)", key: "", desc: "Nome descritivo (ex: Condomínio Edifício Jardim)." },
      { name: "morada", type: "VARCHAR(255)", key: "", desc: "Morada de localização do prédio." },
      { name: "orcamento_anual", type: "DECIMAL(12,2)", key: "", desc: "Orçamento financeiro anual aprovado." },
      { name: "id_empresa", type: "BIGINT", key: "FK", desc: "Associação ao tenant (empresa_gestao)." },
      { name: "created_at", type: "DATETIME", key: "", desc: "Data de criação." },
      { name: "updated_at", type: "DATETIME", key: "", desc: "Data de atualização." }
    ],
    relations: [
      "condominio (N:1) empresa_gestao (id_empresa)",
      "condominio (1:N) edificio (id_condominio)",
      "condominio (1:N) fracao (id_condominio)",
      "condominio (1:N) reuniao (id_condominio)",
      "condominio (1:N) documento (id_condominio)"
    ]
  },
  "edificio": {
    name: "edificio",
    type: "Entidade Operacional",
    desc: "Bloco físico pertencente a um condomínio (ex: Bloco A, Bloco B).",
    fields: [
      { name: "id_edificio", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "nome", type: "VARCHAR(100)", key: "", desc: "Nome do edifício ou bloco." },
      { name: "bloco", type: "VARCHAR(50)", key: "", desc: "Identificador de bloco." },
      { name: "numero_pisos", type: "INT", key: "", desc: "Pisos totais." },
      { name: "id_condominio", type: "BIGINT", key: "FK", desc: "Associação ao condomínio pai." },
      { name: "created_at", type: "DATETIME", key: "", desc: "Controlo temporal." },
      { name: "updated_at", type: "DATETIME", key: "", desc: "Controlo temporal." }
    ],
    relations: [
      "edificio (N:1) condominio (id_condominio)",
      "edificio (1:N) fracao (id_edificio)"
    ]
  },
  "fracao": {
    name: "fracao",
    type: "Entidade Operacional",
    desc: "Representa a fração autónoma (apartamento, loja, garagem) no condomínio.",
    fields: [
      { name: "id_fracao", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "numero", type: "VARCHAR(20)", key: "", desc: "Número ou letra da fração (ex: 3º Esq, Loja B)." },
      { name: "tipologia", type: "VARCHAR(20)", key: "", desc: "Tipologia habitacional (ex: T2, T3)." },
      { name: "permilagem", type: "DECIMAL(8,4)", key: "", desc: "Permilagem da fração para cálculo de quotas." },
      { name: "area_m2", type: "DECIMAL(8,2)", key: "", desc: "Área total em metros quadrados." },
      { name: "id_condominio", type: "BIGINT", key: "FK", desc: "Associação ao condomínio." },
      { name: "id_edificio", type: "BIGINT", key: "FK", desc: "Associação ao edifício." },
      { name: "created_at", type: "DATETIME", key: "", desc: "Controlo temporal." },
      { name: "updated_at", type: "DATETIME", key: "", desc: "Controlo temporal." }
    ],
    relations: [
      "fracao (N:1) condominio (id_condominio)",
      "fracao (N:1) edificio (id_edificio)",
      "fracao (1:N) quota (id_fracao)",
      "fracao (1:N) condomino (id_fracao)"
    ]
  },
  "condomino": {
    name: "condomino",
    type: "Entidade Operacional",
    desc: "Utilizador final detentor ou residente de uma fração do condomínio.",
    fields: [
      { name: "id_condomino", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "nome", type: "VARCHAR(150)", key: "", desc: "Nome completo do condómino." },
      { name: "nif", type: "VARCHAR(20)", key: "", desc: "NIF fiscal do condómino." },
      { name: "email", type: "VARCHAR(150)", key: "", desc: "Email de contacto." },
      { name: "telefone", type: "VARCHAR(30)", key: "", desc: "Telefone." },
      { name: "tipo", type: "ENUM(PROPRIETARIO,INQUILINO)", key: "", desc: "Tipo de direito sobre a fração." },
      { name: "id_fracao", type: "BIGINT", key: "FK", desc: "Fração associada." },
      { name: "created_at", type: "DATETIME", key: "", desc: "Controlo temporal." },
      { name: "updated_at", type: "DATETIME", key: "", desc: "Controlo temporal." }
    ],
    relations: [
      "condomino (N:1) fracao (id_fracao)"
    ]
  },
  "utilizador": {
    name: "utilizador",
    type: "Entidade de Acesso & Segurança",
    desc: "Utilizadores da plataforma com permissões de login. Pode ser administrador do sistema, gestor da empresa, funcionário, ou condómino.",
    fields: [
      { name: "id_utilizador", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária do utilizador." },
      { name: "nome", type: "VARCHAR(150)", key: "", desc: "Nome do utilizador." },
      { name: "email", type: "VARCHAR(150)", key: "UK", desc: "Email de login (único)." },
      { name: "password", type: "VARCHAR(255)", key: "", desc: "Password cifrada em BCrypt." },
      { name: "ativo", type: "BOOLEAN", key: "", desc: "Estado de acesso ativo ou desativado." },
      { name: "id_empresa", type: "BIGINT", key: "FK", desc: "Referência à empresa a que pertence (nulo se ADMIN_SISTEMA)." },
      { name: "created_at", type: "DATETIME", key: "", desc: "Registo temporal." },
      { name: "updated_at", type: "DATETIME", key: "", desc: "Registo temporal." }
    ],
    relations: [
      "utilizador (N:1) empresa_gestao (id_empresa)",
      "utilizador (M:N) perfil (Via utilizador_perfil)"
    ]
  },
  "perfil": {
    name: "perfil",
    type: "Segurança / Permissões (RBAC)",
    desc: "Armazena os perfis de acesso base que definem as permissões detalhadas do sistema.",
    fields: [
      { name: "id_perfil", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "nome", type: "VARCHAR(50)", key: "", desc: "Identificador (ADMIN_SISTEMA, GESTOR_EMPRESA, FUNCIONARIO, ADMIN_CONDOMINIO, CONDOMINO)." },
      { name: "descricao", type: "VARCHAR(255)", key: "", desc: "Detalhes das permissões." }
    ],
    relations: [
      "perfil (M:N) utilizador (Via utilizador_perfil)"
    ]
  },
  "utilizador_perfil": {
    name: "utilizador_perfil",
    type: "Tabela Intermédia",
    desc: "Mapeamento Many-To-Many entre utilizador e perfil.",
    fields: [
      { name: "id_utilizador", type: "BIGINT", key: "PK, FK", desc: "Chave estrangeira do utilizador." },
      { name: "id_perfil", type: "BIGINT", key: "PK, FK", desc: "Chave estrangeira do perfil." }
    ],
    relations: [
      "Mapeia utilizador e perfil com PK composta (id_utilizador, id_perfil)."
    ]
  },
  "quota": {
    name: "quota",
    type: "Entidade Financeira",
    desc: "Representa a quota mensal (mensalidade) emitida para uma determinada fração com base no orçamento e permilagem.",
    fields: [
      { name: "id_quota", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "mes", type: "INT", key: "", desc: "Mês correspondente da quota." },
      { name: "ano", type: "INT", key: "", desc: "Ano correspondente." },
      { name: "valor", type: "DECIMAL(10,2)", key: "", desc: "Valor a pagar." },
      { name: "estado", type: "ENUM(PENDENTE,PAGO,ATRASADO,ANULADO)", key: "", desc: "Estado da quota." },
      { name: "id_fracao", type: "BIGINT", key: "FK", desc: "Fração associada." },
      { name: "created_at", type: "DATETIME", key: "", desc: "Controlo temporal." },
      { name: "updated_at", type: "DATETIME", key: "", desc: "Controlo temporal." }
    ],
    relations: [
      "quota (N:1) fracao (id_fracao)",
      "quota (1:1) pagamento (Via id_quota)"
    ]
  },
  "pagamento": {
    name: "pagamento",
    type: "Entidade Financeira",
    desc: "Registo do pagamento efetuado para uma quota pendente.",
    fields: [
      { name: "id_pagamento", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "valor", type: "DECIMAL(10,2)", key: "", desc: "Valor liquidado." },
      { name: "data_pagamento", type: "DATETIME", key: "", desc: "Data e hora do pagamento." },
      { name: "metodo", type: "VARCHAR(50)", key: "", desc: "Metodo (MBWAY, TRANSFERENCIA, PAYPAL, MULTIBANCO)." },
      { name: "estado", type: "VARCHAR(50)", key: "", desc: "Estado da transação." },
      { name: "id_quota", type: "BIGINT", key: "FK", desc: "Quota correspondente." }
    ],
    relations: [
      "pagamento (N:1) quota (id_quota)"
    ]
  },
  "despesa": {
    name: "despesa",
    type: "Entidade Financeira",
    desc: "Despesa registada do condomínio (ex: água, eletricidade, elevador).",
    fields: [
      { name: "id_despesa", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "descricao", type: "VARCHAR(255)", key: "", desc: "Descrição do serviço ou produto." },
      { name: "categoria", type: "VARCHAR(100)", key: "", desc: "Categoria (MANUTENCAO, LIMPEZA, AGUA, ELETRICIDADE, etc.)." },
      { name: "valor", type: "DECIMAL(10,2)", key: "", desc: "Valor total da despesa." },
      { name: "data_despesa", type: "DATE", key: "", desc: "Data da fatura ou pagamento." },
      { name: "id_condominio", type: "BIGINT", key: "FK", desc: "Condomínio imputado." }
    ],
    relations: [
      "despesa (N:1) condominio (id_condominio)"
    ]
  },
  "reuniao": {
    name: "reuniao",
    type: "Assembleias & Atas",
    desc: "Reuniões de condomínio (Convocatórias e atas associadas).",
    fields: [
      { name: "id_reuniao", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "data", type: "DATE", key: "", desc: "Data da reunião." },
      { name: "hora", type: "TIME", key: "", desc: "Hora marcada." },
      { name: "local", type: "VARCHAR(255)", key: "", desc: "Local físico ou sala virtual (Teams/Zoom)." },
      { name: "estado", type: "VARCHAR(50)", key: "", desc: "Estado (AGENDADA, REALIZADA, CANCELADA)." },
      { name: "id_condominio", type: "BIGINT", key: "FK", desc: "Condomínio associado." }
    ],
    relations: [
      "reuniao (N:1) condominio (id_condominio)",
      "reuniao (1:1) ata (Via id_reuniao)",
      "reuniao (1:N) votacao (id_reuniao)"
    ]
  },
  "ata": {
    name: "ata",
    type: "Assembleias & Atas",
    desc: "Documento ata digital lavrado no fim de uma reunião do condomínio.",
    fields: [
      { name: "id_ata", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "titulo", type: "VARCHAR(200)", key: "", desc: "Título descritivo da ata." },
      { name: "descricao", type: "TEXT", key: "", desc: "Conteúdo descritivo resumido ou texto." },
      { name: "data_reuniao", type: "DATE", key: "", desc: "Data em que decorreu." },
      { name: "ficheiro", type: "VARCHAR(255)", key: "", desc: "Caminho do ficheiro PDF digitalizado." },
      { name: "id_reuniao", type: "BIGINT", key: "FK", desc: "Reunião associada." }
    ],
    relations: [
      "ata (N:1) reuniao (id_reuniao)"
    ]
  },
  "votacao": {
    name: "votacao",
    type: "Votação Digital",
    desc: "Tópico em votação numa reunião de condomínio.",
    fields: [
      { name: "id_votacao", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "tema", type: "VARCHAR(255)", key: "", desc: "Tema a ser votado." },
      { name: "data_inicio", type: "DATETIME", key: "", desc: "Início do período de voto." },
      { name: "data_fim", type: "DATETIME", key: "", desc: "Fim do período de voto." },
      { name: "id_reuniao", type: "BIGINT", key: "FK", desc: "Reunião a que está ligada." }
    ],
    relations: [
      "votacao (N:1) reuniao (id_reuniao)",
      "votacao (1:N) voto (id_votacao)"
    ]
  },
  "voto": {
    name: "voto",
    type: "Votação Digital",
    desc: "Voto individual do condomínio sobre um tema específico.",
    fields: [
      { name: "id_voto", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "resposta", type: "ENUM(SIM,NAO,ABSTENCAO)", key: "", desc: "Opção de resposta." },
      { name: "id_votacao", type: "BIGINT", key: "FK", desc: "Tópico de votação." },
      { name: "id_condomino", type: "BIGINT", key: "FK", desc: "Autor do voto." }
    ],
    relations: [
      "voto (N:1) votacao (id_votacao)",
      "voto (N:1) condomino (id_condomino)"
    ]
  },
  "mensagem": {
    name: "mensagem",
    type: "Comunicação",
    desc: "Mensagens internas enviadas entre gestores, funcionários e condóminos.",
    fields: [
      { name: "id_mensagem", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "assunto", type: "VARCHAR(200)", key: "", desc: "Assunto da mensagem." },
      { name: "conteudo", type: "TEXT", key: "", desc: "Conteúdo de texto." },
      { name: "data_envio", type: "DATETIME", key: "", desc: "Data/hora de envio." },
      { name: "id_utilizador_origem", type: "BIGINT", key: "FK", desc: "Utilizador remetente." },
      { name: "id_utilizador_destino", type: "BIGINT", key: "FK", desc: "Utilizador destinatário." }
    ],
    relations: [
      "mensagem (N:1) utilizador (id_utilizador_origem)",
      "mensagem (N:1) utilizador (id_utilizador_destino)"
    ]
  },
  "documento": {
    name: "documento",
    type: "Gestão Documental",
    desc: "Arquivamento de ficheiros digitais importantes do condomínio (ex: regulamento, apólices, faturas).",
    fields: [
      { name: "id_documento", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "nome", type: "VARCHAR(255)", key: "", desc: "Nome do documento." },
      { name: "tipo", type: "VARCHAR(100)", key: "", desc: "Tipo (CONTRATO, REGULAMENTO, APOLICE, etc.)." },
      { name: "ficheiro", type: "VARCHAR(255)", key: "", desc: "Caminho ou URL do ficheiro no cloud storage." },
      { name: "id_condominio", type: "BIGINT", key: "FK", desc: "Condomínio associado." }
    ],
    relations: [
      "documento (N:1) condominio (id_condominio)"
    ]
  },
  "ocorrencia": {
    name: "ocorrencia",
    type: "Operações & Incidentes",
    desc: "Pedidos de intervenção, avarias ou incidentes registados no prédio.",
    fields: [
      { name: "id_ocorrencia", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "titulo", type: "VARCHAR(255)", key: "", desc: "Título resumido (ex: Elevador avariado)." },
      { name: "descricao", type: "TEXT", key: "", desc: "Explicação detalhada da ocorrência." },
      { name: "estado", type: "ENUM(ABERTA,EM_ANALISE,EM_EXECUCAO,CONCLUIDA,CANCELADA)", key: "", desc: "Estado de progresso." },
      { name: "prioridade", type: "ENUM(BAIXA,MEDIA,ALTA,URGENTE)", key: "", desc: "Nível de urgência." },
      { name: "id_condominio", type: "BIGINT", key: "FK", desc: "Condomínio onde ocorreu." },
      { name: "id_condomino", type: "BIGINT", key: "FK", desc: "Condómino que efetuou a denúncia." }
    ],
    relations: [
      "ocorrencia (N:1) condominio (id_condominio)",
      "ocorrencia (N:1) condomino (id_condomino)"
    ]
  },
  "historico": {
    name: "historico",
    type: "Auditoria & Logs",
    desc: "Logs permanentes de auditoria do sistema SaaS. Regista logs não-modificáveis de atividades críticas (CRUD, logins, etc.).",
    fields: [
      { name: "id_historico", type: "BIGINT AUTO_INCREMENT", key: "PK", desc: "Chave primária." },
      { name: "id_empresa", type: "BIGINT NOT NULL", key: "FK", desc: "Controlo Multi-Tenant." },
      { name: "utilizador", type: "VARCHAR(150)", key: "", desc: "Utilizador que efetuou a ação." },
      { name: "operacao", type: "VARCHAR(255)", key: "", desc: "Ação (ex: Login, Alteração Fração, Criação Quota)." },
      { name: "data_hora", type: "DATETIME", key: "", desc: "Timestamp." }
    ],
    relations: [
      "Independente. Ligado a id_empresa para segurança."
    ]
  }
};

function selectSchemaTable(tableKey) {
  const table = dbTablesData[tableKey];
  if (!table) return;

  // Active state update in list
  document.querySelectorAll('.table-list-item').forEach(item => {
    if (item.getAttribute('onclick').includes(tableKey)) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Render detail fields
  document.getElementById('db-table-name').innerText = table.name;
  document.getElementById('db-table-type').innerText = table.type;
  document.getElementById('db-table-desc').innerText = table.desc;

  const tbody = document.getElementById('db-table-fields-tbody');
  tbody.innerHTML = '';
  table.fields.forEach(field => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${field.name}</strong></td>
      <td><code>${field.type}</code></td>
      <td><span style="font-weight: 700; color: ${field.key === 'PK' ? 'var(--color-primary)' : 'var(--color-secondary)'};">${field.key}</span></td>
      <td>${field.desc}</td>
    `;
    tbody.appendChild(tr);
  });

  const relContainer = document.getElementById('db-table-relations');
  relContainer.innerHTML = '';
  table.relations.forEach(rel => {
    const li = document.createElement('li');
    li.style.fontSize = '0.8rem';
    li.style.color = 'var(--text-muted)';
    li.style.marginBottom = '0.25rem';
    li.innerText = rel;
    relContainer.appendChild(li);
  });
}

function initDatabaseInspector() {
  const searchInput = document.getElementById('db-schema-search');
  
  const renderTablesList = (filterQuery = '') => {
    const listContainer = document.getElementById('db-tables-list');
    listContainer.innerHTML = '';
    
    Object.keys(dbTablesData).forEach(key => {
      const table = dbTablesData[key];
      if (filterQuery && !table.name.toLowerCase().includes(filterQuery.toLowerCase()) && !table.type.toLowerCase().includes(filterQuery.toLowerCase())) {
        return;
      }
      
      const item = document.createElement('div');
      item.className = 'table-list-item';
      item.setAttribute('onclick', `selectSchemaTable('${key}')`);
      item.innerHTML = `
        <span>${table.name}</span>
        <span class="table-item-badge">${table.fields.length} colunas</span>
      `;
      listContainer.appendChild(item);
    });
  };

  // Add search event
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      renderTablesList(e.target.value);
    });
  }

  // Initial list render & default select
  renderTablesList();
  selectSchemaTable('empresa_gestao');
}

// 5. Chart.js Graphs Initializations
function initCharts() {
  // Global Market Share Doughnut
  const ctxGlobal = document.getElementById('globalMarketChart');
  if (ctxGlobal) {
    globalMarketChart = new Chart(ctxGlobal.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: [
          'América do Norte (42%)',
          'Europa (32%)',
          'Ásia-Pacífico (16%)',
          'América Latina & MEA (10%)'
        ],
        datasets: [{
          data: [42, 32, 16, 10],
          backgroundColor: [
            'rgba(255, 153, 10, 0.85)', // Amber
            'rgba(0, 230, 235, 0.7)',  // Cyan
            'rgba(272, 85, 60, 0.6)',  // Purple
            'rgba(255, 255, 255, 0.08)' // Muted
          ],
          borderColor: [
            'rgba(255, 153, 10, 1)',
            'rgba(0, 230, 235, 1)',
            'rgba(272, 85, 60, 1)',
            'rgba(255, 255, 255, 0.15)'
          ],
          borderWidth: 1.5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#e2e8f0',
              font: { family: 'Outfit', size: 11 }
            }
          }
        },
        cutout: '65%'
      }
    });
  }

  // Competitor Positioning Scatter
  const ctxMatrix = document.getElementById('competitorMatrixChart');
  if (ctxMatrix) {
    competitorMatrixChart = new Chart(ctxMatrix.getContext('2d'), {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: 'Plataforma SGC SaaS (Alvo)',
            data: [{ x: 8.5, y: 9.0 }],
            backgroundColor: 'rgba(255, 153, 10, 1)',
            borderColor: 'rgba(255, 153, 10, 1)',
            pointRadius: 10,
            pointHoverRadius: 12
          },
          {
            label: 'Líderes Locais (Gecond, LDC)',
            data: [
              { x: 7.0, y: 7.5, label: 'Gecond (Improxy)' },
              { x: 5.5, y: 4.5, label: 'LDC (Software Proprietário)' }
            ],
            backgroundColor: 'rgba(0, 230, 235, 0.8)',
            borderColor: 'rgba(0, 230, 235, 1)',
            pointRadius: 7,
            pointHoverRadius: 9
          },
          {
            label: 'Gigantes Globais (AppFolio, Yardi, RealPage)',
            data: [
              { x: 9.0, y: 3.5, label: 'AppFolio (EUA)' },
              { x: 9.5, y: 2.0, label: 'Yardi Systems (EUA)' },
              { x: 9.2, y: 2.5, label: 'RealPage (EUA)' }
            ],
            backgroundColor: 'rgba(255, 255, 255, 0.3)',
            borderColor: 'rgba(255, 255, 255, 0.5)',
            pointRadius: 7,
            pointHoverRadius: 9
          },
          {
            label: 'Soluções Menores / Niche (Moloni, Gesco, CondoSui)',
            data: [
              { x: 2.0, y: 6.0, label: 'Moloni (Apenas Faturação)' },
              { x: 4.5, y: 5.0, label: 'Gesco (Condomínios)' },
              { x: 3.5, y: 6.5, label: 'CondoSui (Brasil/PT)' }
            ],
            backgroundColor: 'rgba(272, 85, 60, 0.6)',
            borderColor: 'rgba(272, 85, 60, 0.8)',
            pointRadius: 7,
            pointHoverRadius: 9
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            min: 0,
            max: 10,
            title: {
              display: true,
              text: 'Funcionalidades & Módulos (Simples Faturação → SaaS Completo Multi-Tenant)',
              color: '#94a3b8',
              font: { family: 'Outfit', size: 10 }
            },
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#94a3b8' }
          },
          y: {
            min: 0,
            max: 10,
            title: {
              display: true,
              text: 'Facilidade / Automação (Manual/Expert → Automação e IA)',
              color: '#94a3b8',
              font: { family: 'Outfit', size: 10 }
            },
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#94a3b8' }
          }
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#e2e8f0',
              font: { family: 'Outfit', size: 9 },
              padding: 10
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const pt = context.raw;
                return pt.label ? `${pt.label} (Funcionalidades: ${pt.x}, Automação: ${pt.y})` : `${context.dataset.label} (Func: ${pt.x}, Auto: ${pt.y})`;
              }
            }
          }
        }
      }
    });
  }

  // National TAM/SAM/SOM breakdown
  const ctxPt = document.getElementById('ptMarketChart');
  if (ctxPt) {
    ptMarketChart = new Chart(ctxPt.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: [
          'TAM: Mercado Total Portugal (4.5M frações) (€13.5M/ano)',
          'SAM: Mercado Acessível Gestoras (3.0M frações) (€9.0M/ano)',
          'SOM: Alvo do Projeto (450k frações) (€1.35M/ano)'
        ],
        datasets: [{
          data: [13500000, 9000000, 1350000],
          backgroundColor: [
            'rgba(255, 255, 255, 0.04)',
            'rgba(0, 230, 235, 0.4)',
            'rgba(255, 153, 10, 0.85)'
          ],
          borderColor: [
            'rgba(255, 255, 255, 0.15)',
            'rgba(0, 230, 235, 0.8)',
            'rgba(255, 153, 10, 1)'
          ],
          borderWidth: 1.5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#e2e8f0',
              font: { family: 'Outfit', size: 10 }
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const val = context.raw;
                return ` ${context.label.split(':')[0]}: €${(val / 1000000).toFixed(2)}M/ano`;
              }
            }
          }
        },
        cutout: '65%'
      }
    });
  }
}

function updateRevenueBreakdownChart(setupCapex, softwareArr, txArr) {
  const canvas = document.getElementById('revenueBreakdownChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  if (revenueBreakdownChart) {
    revenueBreakdownChart.destroy();
  }

  revenueBreakdownChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Setup (CapEx)', 'Software (SaaS ARR)', 'Comissões de Pagamento'],
      datasets: [{
        label: 'Receitas Simuladas (€/ano)',
        data: [setupCapex, softwareArr, txArr],
        backgroundColor: [
          'rgba(255, 255, 255, 0.1)',
          'rgba(0, 230, 235, 0.6)',
          'rgba(255, 153, 10, 0.7)'
        ],
        borderColor: [
          'rgba(255, 255, 255, 0.3)',
          'rgba(0, 230, 235, 1)',
          'rgba(255, 153, 10, 1)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#94a3b8',
            callback: function(value) {
              return '€' + (value / 1000).toFixed(0) + 'k';
            }
          }
        },
        y: {
          grid: { display: false },
          ticks: { color: '#e2e8f0', font: { family: 'Outfit', size: 10 } }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}
