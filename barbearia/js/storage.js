/**
 * storage.js
 * ------------------------------------------------------------------
 * Camada de persistência do Kaprícho Barbearia.
 * Hoje os dados vivem no localStorage, organizados por "coleções"
 * (arrays de objetos com "id"), exatamente como registros de uma
 * tabela de banco de dados relacional.
 *
 * Quando o projeto evoluir para um back-end real (Node + MySQL,
 * Firebase, PHP, etc.) basta trocar a implementação interna de
 * KaprichoDB.get / set / add / update / remove por chamadas fetch()
 * para uma API REST — o restante do sistema (telas e componentes)
 * não precisa mudar, pois todos consomem apenas estas funções.
 * ------------------------------------------------------------------
 */

const DB_KEYS = {
  CLIENTES: 'kapricho_clientes',
  COLABORADORES: 'kapricho_colaboradores',
  SERVICOS: 'kapricho_servicos',
  AGENDAMENTOS: 'kapricho_agendamentos',
  HORARIOS: 'kapricho_horarios',
  USUARIOS: 'kapricho_usuarios',
  CONFIGURACOES: 'kapricho_configuracoes',
  SESSAO: 'kapricho_sessao',
  SEED_FLAG: 'kapricho_seed_v1'
};

/** Gera um identificador único simples (fallback caso crypto.randomUUID não exista) */
function gerarId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

const KaprichoDB = {
  /** Lê uma coleção inteira (array). Retorna [] se ainda não existir. */
  get(chave) {
    try {
      const dados = localStorage.getItem(chave);
      return dados ? JSON.parse(dados) : [];
    } catch (erro) {
      console.error(`Erro ao ler "${chave}" do localStorage:`, erro);
      return [];
    }
  },

  /** Sobrescreve uma coleção inteira */
  set(chave, valor) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
      return true;
    } catch (erro) {
      console.error(`Erro ao salvar "${chave}" no localStorage:`, erro);
      return false;
    }
  },

  /** Adiciona um novo registro a uma coleção, gerando id e timestamps */
  add(chave, registro) {
    const colecao = this.get(chave);
    const novo = {
      id: gerarId(),
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
      ...registro
    };
    colecao.push(novo);
    this.set(chave, colecao);
    return novo;
  },

  /** Atualiza um registro existente pelo id (merge parcial) */
  update(chave, id, dadosNovos) {
    const colecao = this.get(chave);
    const indice = colecao.findIndex((item) => item.id === id);
    if (indice === -1) return null;
    colecao[indice] = {
      ...colecao[indice],
      ...dadosNovos,
      atualizadoEm: new Date().toISOString()
    };
    this.set(chave, colecao);
    return colecao[indice];
  },

  /** Remove um registro pelo id */
  remove(chave, id) {
    const colecao = this.get(chave);
    const nova = colecao.filter((item) => item.id !== id);
    this.set(chave, nova);
    return nova.length !== colecao.length;
  },

  /** Busca um único registro pelo id */
  findById(chave, id) {
    return this.get(chave).find((item) => item.id === id) || null;
  },

  /** Limpa uma coleção específica */
  clear(chave) {
    localStorage.removeItem(chave);
  },

  /** Apaga TODOS os dados do sistema (usado em "Configurações") */
  clearAll() {
    Object.values(DB_KEYS).forEach((chave) => localStorage.removeItem(chave));
  }
};

/* ------------------------------------------------------------------
 * SEED — dados fictícios de demonstração
 * Executa apenas uma vez (controlado pela flag DB_KEYS.SEED_FLAG)
 * ------------------------------------------------------------------ */
function seedDatabase() {
  if (localStorage.getItem(DB_KEYS.SEED_FLAG)) return;

  // Serviços
  const servicos = [
    { nome: 'Corte de Cabelo', descricao: 'Corte tradicional ou moderno, finalizado na navalha.', preco: 35, duracao: 30, status: 'ativo', icone: 'fa-scissors' },
    { nome: 'Alinha Barba', descricao: 'Alinhamento e desenho completo da barba.', preco: 20, duracao: 20, status: 'ativo', icone: 'fa-user-tie' },
    { nome: 'Corte + Barba', descricao: 'Combo completo: cabelo e barba na régua.', preco: 50, duracao: 50, status: 'ativo', icone: 'fa-scissors' },
    { nome: 'Sobrancelha', descricao: 'Design de sobrancelha na navalha ou pinça.', preco: 15, duracao: 15, status: 'ativo', icone: 'fa-eye' },
    { nome: 'Alisamento', descricao: 'Alisamento profissional com produtos de qualidade.', preco: 60, duracao: 60, status: 'ativo', icone: 'fa-wind' },
    { nome: 'Corte + Luzes', descricao: 'Corte + mechas iluminadas para um visual único.', preco: 90, duracao: 90, status: 'ativo', icone: 'fa-sun' },
    { nome: 'Corte + Platinado', descricao: 'Corte + descoloração platinada completa.', preco: 120, duracao: 120, status: 'ativo', icone: 'fa-star' },
    { nome: 'Hidratação', descricao: 'Hidratação profunda para cabelo e couro cabeludo.', preco: 40, duracao: 30, status: 'ativo', icone: 'fa-droplet' }
  ];

  // Colaboradores
  const colaboradores = [
    { nome: 'Willian Souza', telefone: '(21) 98888-1010', email: 'willian@kapricho.com', especialidade: 'Barbeiro Master', status: 'ativo', foto: '', horarioTrabalho: 'Seg a Sáb, 09:00–19:00' },
    { nome: 'Alison Costa', telefone: '(21) 98888-2020', email: 'alison@kapricho.com', especialidade: 'Barbeiro', status: 'ativo', foto: '', horarioTrabalho: 'Seg a Sáb, 09:00–19:00' },
    { nome: 'João Pedro', telefone: '(21) 98888-3030', email: 'joao@kapricho.com', especialidade: 'Barbeiro / Colorista', status: 'ativo', foto: '', horarioTrabalho: 'Ter a Sáb, 10:00–20:00' }
  ];

  // Clientes
  const clientes = [
    { nome: 'Carlos Silva', cpf: '111.222.333-44', telefone: '(21) 99111-0001', whatsapp: '(21) 99111-0001', email: 'carlos.silva@email.com', nascimento: '1990-04-12', observacoes: 'Prefere corte baixo nas laterais.', ultimoAtendimento: '2026-08-02', status: 'ativo' },
    { nome: 'João Santos', cpf: '222.333.444-55', telefone: '(21) 99111-0002', whatsapp: '(21) 99111-0002', email: 'joao.santos@email.com', nascimento: '1988-11-30', observacoes: '', ultimoAtendimento: '2026-07-28', status: 'ativo' },
    { nome: 'Marcos Oliveira', cpf: '333.444.555-66', telefone: '(21) 99111-0003', whatsapp: '(21) 99111-0003', email: 'marcos.oliveira@email.com', nascimento: '1995-02-18', observacoes: 'Alérgico a determinados produtos de alisamento.', ultimoAtendimento: '2026-08-05', status: 'ativo' },
    { nome: 'Pedro Souza', cpf: '444.555.666-77', telefone: '(21) 99111-0004', whatsapp: '(21) 99111-0004', email: 'pedro.souza@email.com', nascimento: '1993-07-09', observacoes: '', ultimoAtendimento: '2026-06-20', status: 'inativo' }
  ];

  const seedCollection = (chave, itens) => itens.forEach((item) => KaprichoDB.add(chave, item));
  seedCollection(DB_KEYS.SERVICOS, servicos);
  seedCollection(DB_KEYS.COLABORADORES, colaboradores);
  seedCollection(DB_KEYS.CLIENTES, clientes);

  // Recupera os ids recém-criados para montar agendamentos coerentes
  const servicosSalvos = KaprichoDB.get(DB_KEYS.SERVICOS);
  const colaboradoresSalvos = KaprichoDB.get(DB_KEYS.COLABORADORES);
  const clientesSalvos = KaprichoDB.get(DB_KEYS.CLIENTES);

  const hoje = new Date();
  const formatarData = (offsetDias) => {
    const d = new Date(hoje);
    d.setDate(d.getDate() + offsetDias);
    return d.toISOString().slice(0, 10);
  };

  const agendamentos = [
    { clienteId: clientesSalvos[0].id, clienteNome: clientesSalvos[0].nome, servicoId: servicosSalvos[0].id, servicoNome: servicosSalvos[0].nome, colaboradorId: colaboradoresSalvos[0].id, colaboradorNome: colaboradoresSalvos[0].nome, data: formatarData(0), horario: '10:00', preco: servicosSalvos[0].preco, status: 'confirmado', telefone: clientesSalvos[0].telefone },
    { clienteId: clientesSalvos[1].id, clienteNome: clientesSalvos[1].nome, servicoId: servicosSalvos[2].id, servicoNome: servicosSalvos[2].nome, colaboradorId: colaboradoresSalvos[1].id, colaboradorNome: colaboradoresSalvos[1].nome, data: formatarData(0), horario: '11:00', preco: servicosSalvos[2].preco, status: 'pendente', telefone: clientesSalvos[1].telefone },
    { clienteId: clientesSalvos[2].id, clienteNome: clientesSalvos[2].nome, servicoId: servicosSalvos[4].id, servicoNome: servicosSalvos[4].nome, colaboradorId: colaboradoresSalvos[2].id, colaboradorNome: colaboradoresSalvos[2].nome, data: formatarData(0), horario: '14:30', preco: servicosSalvos[4].preco, status: 'confirmado', telefone: clientesSalvos[2].telefone },
    { clienteId: clientesSalvos[3].id, clienteNome: clientesSalvos[3].nome, servicoId: servicosSalvos[1].id, servicoNome: servicosSalvos[1].nome, colaboradorId: colaboradoresSalvos[0].id, colaboradorNome: colaboradoresSalvos[0].nome, data: formatarData(1), horario: '09:30', preco: servicosSalvos[1].preco, status: 'pendente', telefone: clientesSalvos[3].telefone },
    { clienteId: clientesSalvos[0].id, clienteNome: clientesSalvos[0].nome, servicoId: servicosSalvos[5].id, servicoNome: servicosSalvos[5].nome, colaboradorId: colaboradoresSalvos[2].id, colaboradorNome: colaboradoresSalvos[2].nome, data: formatarData(-2), horario: '15:00', preco: servicosSalvos[5].preco, status: 'concluido', telefone: clientesSalvos[0].telefone },
    { clienteId: clientesSalvos[1].id, clienteNome: clientesSalvos[1].nome, servicoId: servicosSalvos[0].id, servicoNome: servicosSalvos[0].nome, colaboradorId: colaboradoresSalvos[1].id, colaboradorNome: colaboradoresSalvos[1].nome, data: formatarData(-1), horario: '17:00', preco: servicosSalvos[0].preco, status: 'cancelado', telefone: clientesSalvos[1].telefone }
  ];
  seedCollection(DB_KEYS.AGENDAMENTOS, agendamentos);

  // Horários de funcionamento
  KaprichoDB.set(DB_KEYS.HORARIOS, [
    { dia: 'Segunda', abre: '08:00', fecha: '19:00', intervaloInicio: '12:00', intervaloFim: '13:00', aberto: true },
    { dia: 'Terça', abre: '08:00', fecha: '19:00', intervaloInicio: '12:00', intervaloFim: '13:00', aberto: true },
    { dia: 'Quarta', abre: '08:00', fecha: '19:00', intervaloInicio: '12:00', intervaloFim: '13:00', aberto: true },
    { dia: 'Quinta', abre: '08:00', fecha: '19:00', intervaloInicio: '12:00', intervaloFim: '13:00', aberto: true },
    { dia: 'Sexta', abre: '08:00', fecha: '20:00', intervaloInicio: '12:00', intervaloFim: '13:00', aberto: true },
    { dia: 'Sábado', abre: '08:00', fecha: '18:00', intervaloInicio: '', intervaloFim: '', aberto: true },
    { dia: 'Domingo', abre: '', fecha: '', intervaloInicio: '', intervaloFim: '', aberto: false }
  ]);

  // Usuário administrador fictício
  KaprichoDB.set(DB_KEYS.USUARIOS, [
    { id: gerarId(), nome: 'Administrador Kaprícho', email: 'admin@kapricho.com', senha: '123456', cargo: 'Gestor' }
  ]);

  // Configurações gerais
  KaprichoDB.set(DB_KEYS.CONFIGURACOES, {
    nomeBarbearia: 'Kaprícho Barbearia',
    plano: 'Plano Gold',
    telefone: '(21) 99999-0000',
    endereco: 'Rua das Tesouras, 123 — Rio de Janeiro/RJ',
    instagram: '@kapricho.barbearia',
    corPrimaria: '#caa646'
  });

  localStorage.setItem(DB_KEYS.SEED_FLAG, 'true');
}

seedDatabase();
