/**
 * agendamento.js
 * ------------------------------------------------------------------
 * Controla todo o fluxo de agendamento do cliente (6 etapas):
 * 1) Serviço  2) Data  3) Horário  4) Profissional  5) Dados  6) Confirmação
 * ------------------------------------------------------------------
 */

const TOTAL_ETAPAS = 6;

const estadoAgendamento = {
  etapaAtual: 1,
  servico: null,
  data: null,       // 'YYYY-MM-DD'
  horario: null,    // 'HH:MM'
  profissional: null, // objeto colaborador OU { id: 'qualquer', nome: 'Qualquer profissional' }
  cliente: { nome: '', telefone: '', whatsapp: '', email: '' }
};

const calendarioEstado = { ano: null, mes: null }; // mes: 0-11

const ROTULOS_ETAPA = {
  1: 'Escolha um serviço',
  2: 'Escolha uma data',
  3: 'Escolha um horário',
  4: 'Escolha um profissional',
  5: 'Seus dados',
  6: 'Confirme seu agendamento'
};

document.addEventListener('DOMContentLoaded', () => {
  const hoje = new Date();
  calendarioEstado.ano = hoje.getFullYear();
  calendarioEstado.mes = hoje.getMonth();

  // Pré-seleciona serviço vindo da home (?servico=ID)
  const idServicoUrl = new URLSearchParams(window.location.search).get('servico');
  if (idServicoUrl) {
    const servico = KaprichoDB.findById(DB_KEYS.SERVICOS, idServicoUrl);
    if (servico) estadoAgendamento.servico = servico;
  }

  renderizarEtapa1();
  atualizarInterfaceEtapa();

  document.getElementById('btn-etapa-continuar').addEventListener('click', avancarEtapa);
  document.getElementById('btn-etapa-voltar').addEventListener('click', voltarEtapa);
  document.getElementById('btn-voltar-topo').addEventListener('click', (e) => {
    if (estadoAgendamento.etapaAtual > 1 && !etapaSucessoAtiva()) {
      e.preventDefault();
      voltarEtapa();
    }
  });
  document.getElementById('mes-anterior').addEventListener('click', () => mudarMes(-1));
  document.getElementById('mes-proximo').addEventListener('click', () => mudarMes(1));
});

function etapaSucessoAtiva() {
  return document.querySelector('[data-etapa="sucesso"]').hidden === false;
}

/* ------------------------------ NAVEGAÇÃO ------------------------------ */

function irParaEtapa(numero) {
  document.querySelectorAll('.agendar-passo').forEach((secao) => {
    secao.hidden = Number(secao.dataset.etapa) !== numero;
  });
  estadoAgendamento.etapaAtual = numero;
  atualizarInterfaceEtapa();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (numero === 2) renderizarCalendario();
  if (numero === 3) renderizarHorarios();
  if (numero === 4) renderizarProfissionais();
  if (numero === 6) renderizarResumoFinal();
}

function atualizarInterfaceEtapa() {
  const n = estadoAgendamento.etapaAtual;

  document.getElementById('rotulo-etapa-atual').textContent = ROTULOS_ETAPA[n];

  // Indicador de progresso
  document.querySelectorAll('[data-etapa-indicador]').forEach((el) => {
    const num = Number(el.dataset.etapaIndicador);
    el.classList.remove('etapa--ativa', 'etapa--concluida');
    if (num < n) el.classList.add('etapa--concluida');
    if (num === n) el.classList.add('etapa--ativa');
  });

  // Botões do rodapé
  const btnVoltar = document.getElementById('btn-etapa-voltar');
  const btnContinuar = document.getElementById('btn-etapa-continuar');
  const precoRodape = document.getElementById('preco-rodape');

  btnVoltar.hidden = n === 1;
  precoRodape.hidden = !estadoAgendamento.servico;
  if (estadoAgendamento.servico) {
    document.getElementById('valor-total-rodape').textContent = formatarMoeda(estadoAgendamento.servico.preco);
  }

  btnContinuar.textContent = n === TOTAL_ETAPAS ? 'Confirmar agendamento' : 'Continuar';
  btnContinuar.disabled = !etapaValida(n);
}

function etapaValida(n) {
  switch (n) {
    case 1: return !!estadoAgendamento.servico;
    case 2: return !!estadoAgendamento.data;
    case 3: return !!estadoAgendamento.horario;
    case 4: return !!estadoAgendamento.profissional;
    case 5: return estadoAgendamento.cliente.nome.trim().length >= 3 && estadoAgendamento.cliente.telefone.trim().length >= 8;
    case 6: return true;
    default: return false;
  }
}

function avancarEtapa() {
  const n = estadoAgendamento.etapaAtual;

  if (n === 5 && !validarFormularioCliente()) return;

  if (n === TOTAL_ETAPAS) {
    confirmarAgendamentoFinal();
    return;
  }
  irParaEtapa(n + 1);
}

function voltarEtapa() {
  if (estadoAgendamento.etapaAtual === 1) {
    window.location.href = '../index.html';
    return;
  }
  irParaEtapa(estadoAgendamento.etapaAtual - 1);
}

/* -------------------------- ETAPA 1 · SERVIÇO -------------------------- */

function renderizarEtapa1() {
  const container = document.getElementById('lista-servicos');
  const servicos = KaprichoDB.get(DB_KEYS.SERVICOS).filter((s) => s.status === 'ativo');

  if (!servicos.length) {
    container.innerHTML = '<div class="estado-vazio"><i class="fa-solid fa-scissors"></i>Nenhum serviço disponível no momento.</div>';
    return;
  }

  container.innerHTML = servicos.map((s) => `
    <button type="button" class="opcao-servico ${estadoAgendamento.servico?.id === s.id ? 'opcao-servico--selecionada' : ''}" data-servico-id="${s.id}">
      <div class="opcao-servico__icone"><i class="fa-solid ${s.icone || 'fa-scissors'}"></i></div>
      <div class="opcao-servico__info">
        <strong>${s.nome}</strong>
        <span>${s.duracao} min</span>
      </div>
      <div class="opcao-servico__preco">${formatarMoeda(s.preco)}</div>
    </button>
  `).join('');

  container.querySelectorAll('[data-servico-id]').forEach((botao) => {
    botao.addEventListener('click', () => {
      const servico = KaprichoDB.findById(DB_KEYS.SERVICOS, botao.dataset.servicoId);
      estadoAgendamento.servico = servico;
      container.querySelectorAll('.opcao-servico').forEach((b) => b.classList.remove('opcao-servico--selecionada'));
      botao.classList.add('opcao-servico--selecionada');
      atualizarInterfaceEtapa();
    });
  });
}

function htmlResumoServico() {
  const s = estadoAgendamento.servico;
  if (!s) return '';
  return `
    <div class="resumo-servico__icone"><i class="fa-solid ${s.icone || 'fa-scissors'}"></i></div>
    <div>
      <strong>${s.nome}</strong>
      <span>${s.duracao} min · ${formatarMoeda(s.preco)}</span>
    </div>
  `;
}

/* ---------------------------- ETAPA 2 · DATA ---------------------------- */

const MESES_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS_SEMANA_PT = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function mudarMes(delta) {
  calendarioEstado.mes += delta;
  if (calendarioEstado.mes < 0) { calendarioEstado.mes = 11; calendarioEstado.ano--; }
  if (calendarioEstado.mes > 11) { calendarioEstado.mes = 0; calendarioEstado.ano++; }
  renderizarCalendario();
}

function renderizarCalendario() {
  document.getElementById('resumo-servico-2').innerHTML = htmlResumoServico();

  const { ano, mes } = calendarioEstado;
  document.getElementById('calendario-mes-ano').textContent = `${MESES_PT[mes]} de ${ano}`;

  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  const totalDias = new Date(ano, mes + 1, 0).getDate();
  const horarios = KaprichoDB.get(DB_KEYS.HORARIOS);

  const hojeMesAno = hoje.getFullYear() === ano && hoje.getMonth() === mes;
  document.getElementById('mes-anterior').disabled = hojeMesAno;

  let html = '';
  for (let i = 0; i < primeiroDiaSemana; i++) html += `<button class="dia-btn dia-btn--vazio" disabled></button>`;

  for (let dia = 1; dia <= totalDias; dia++) {
    const dataObj = new Date(ano, mes, dia);
    const dataISO = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    const ehPassado = dataObj < hoje;
    const diaSemana = DIAS_SEMANA_PT[dataObj.getDay()];
    const configDia = horarios.find((h) => h.dia === diaSemana);
    const fechado = configDia && !configDia.aberto;
    const desabilitado = ehPassado || fechado;

    const classes = ['dia-btn'];
    if (dataISO === estadoAgendamento.data) classes.push('dia-btn--selecionado');
    if (dataObj.getTime() === hoje.getTime()) classes.push('dia-btn--hoje');

    html += `<button type="button" class="${classes.join(' ')}" data-data-iso="${dataISO}" ${desabilitado ? 'disabled' : ''}>${dia}</button>`;
  }

  document.getElementById('calendario-dias').innerHTML = html;

  document.querySelectorAll('[data-data-iso]').forEach((botao) => {
    if (botao.disabled) return;
    botao.addEventListener('click', () => {
      estadoAgendamento.data = botao.dataset.dataIso;
      estadoAgendamento.horario = null; // reseta horário ao trocar de data
      renderizarCalendario();
      atualizarInterfaceEtapa();
    });
  });
}

/* -------------------------- ETAPA 3 · HORÁRIO -------------------------- */

function gerarHorariosDoDia(dataISO) {
  const diaSemana = nomeDoDia(dataISO);
  const config = KaprichoDB.get(DB_KEYS.HORARIOS).find((h) => h.dia === diaSemana);
  if (!config || !config.aberto || !config.abre || !config.fecha) return [];

  const paraMinutos = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const paraHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

  const inicio = paraMinutos(config.abre);
  const fim = paraMinutos(config.fecha);
  const intervaloIni = config.intervaloInicio ? paraMinutos(config.intervaloInicio) : null;
  const intervaloFim = config.intervaloFim ? paraMinutos(config.intervaloFim) : null;

  const lista = [];
  for (let m = inicio; m + 30 <= fim; m += 30) {
    if (intervaloIni !== null && m >= intervaloIni && m < intervaloFim) continue;
    lista.push(paraHHMM(m));
  }
  return lista;
}

function renderizarHorarios() {
  document.getElementById('resumo-servico-3').innerHTML = htmlResumoServico();
  document.getElementById('subtitulo-data-escolhida').textContent =
    `${nomeDoDia(estadoAgendamento.data)}, ${formatarDataBR(estadoAgendamento.data)} — selecione um horário disponível.`;

  const container = document.getElementById('grade-horarios');
  const horariosPossiveis = gerarHorariosDoDia(estadoAgendamento.data);

  if (!horariosPossiveis.length) {
    container.innerHTML = '<div class="estado-vazio" style="grid-column:1/-1"><i class="fa-solid fa-calendar-xmark"></i>A barbearia não abre neste dia.</div>';
    return;
  }

  const totalColaboradoresAtivos = KaprichoDB.get(DB_KEYS.COLABORADORES).filter((c) => c.status === 'ativo').length || 1;
  const agendamentosDoDia = KaprichoDB.get(DB_KEYS.AGENDAMENTOS).filter(
    (a) => a.data === estadoAgendamento.data && a.status !== 'cancelado'
  );

  container.innerHTML = horariosPossiveis.map((h) => {
    const ocupados = agendamentosDoDia.filter((a) => a.horario === h).length;
    const indisponivel = ocupados >= totalColaboradoresAtivos;
    const selecionado = estadoAgendamento.horario === h;
    return `<button type="button" class="horario-btn ${selecionado ? 'horario-btn--selecionado' : ''}" data-horario="${h}" ${indisponivel ? 'disabled' : ''}>${h}</button>`;
  }).join('');

  container.querySelectorAll('[data-horario]').forEach((botao) => {
    if (botao.disabled) return;
    botao.addEventListener('click', () => {
      estadoAgendamento.horario = botao.dataset.horario;
      estadoAgendamento.profissional = null; // reseta profissional ao trocar horário
      renderizarHorarios();
      atualizarInterfaceEtapa();
    });
  });
}

/* ------------------------ ETAPA 4 · PROFISSIONAL ------------------------ */

function renderizarProfissionais() {
  document.getElementById('resumo-servico-4').innerHTML = htmlResumoServico();
  const container = document.getElementById('lista-profissionais');

  const ocupadosNesseHorario = KaprichoDB.get(DB_KEYS.AGENDAMENTOS)
    .filter((a) => a.data === estadoAgendamento.data && a.horario === estadoAgendamento.horario && a.status !== 'cancelado')
    .map((a) => a.colaboradorId);

  const colaboradores = KaprichoDB.get(DB_KEYS.COLABORADORES).filter((c) => c.status === 'ativo');
  const opcoes = [
    { id: 'qualquer', nome: 'Qualquer profissional', especialidade: 'Deixe com a casa — você será atendido por quem estiver livre', disponivel: true },
    ...colaboradores.map((c) => ({ ...c, disponivel: !ocupadosNesseHorario.includes(c.id) }))
  ];

  container.innerHTML = opcoes.map((p) => {
    const selecionado = estadoAgendamento.profissional?.id === p.id;
    return `
      <button type="button" class="opcao-profissional ${selecionado ? 'opcao-profissional--selecionada' : ''}" data-profissional-id="${p.id}" ${!p.disponivel ? 'disabled style="opacity:.4;cursor:not-allowed"' : ''}>
        <div class="opcao-profissional__avatar">${p.id === 'qualquer' ? '<i class="fa-solid fa-users"></i>' : iniciaisDoNome(p.nome)}</div>
        <div class="opcao-profissional__info">
          <strong>${p.nome}</strong>
          <span>${p.especialidade || ''}${!p.disponivel ? ' · Indisponível neste horário' : ''}</span>
        </div>
        <div class="opcao-profissional__check"><i class="fa-solid fa-check"></i></div>
      </button>
    `;
  }).join('');

  container.querySelectorAll('[data-profissional-id]:not(:disabled)').forEach((botao) => {
    botao.addEventListener('click', () => {
      const id = botao.dataset.profissionalId;
      estadoAgendamento.profissional = id === 'qualquer'
        ? { id: 'qualquer', nome: 'Qualquer profissional' }
        : KaprichoDB.findById(DB_KEYS.COLABORADORES, id);
      renderizarProfissionais();
      atualizarInterfaceEtapa();
    });
  });
}

/* -------------------------- ETAPA 5 · DADOS -------------------------- */

['campo-nome', 'campo-telefone', 'campo-whatsapp', 'campo-email'].forEach((idCampo) => {
  document.addEventListener('DOMContentLoaded', () => {
    const el = document.getElementById(idCampo);
    if (!el) return;
    el.addEventListener('input', () => {
      const chave = idCampo.replace('campo-', '');
      estadoAgendamento.cliente[chave] = el.value;
      atualizarInterfaceEtapa();
    });
  });
});

function validarFormularioCliente() {
  let valido = true;
  const nomeInput = document.getElementById('campo-nome');
  const telefoneInput = document.getElementById('campo-telefone');

  [nomeInput, telefoneInput].forEach((input) => input.closest('.campo').classList.remove('campo--erro'));

  if (nomeInput.value.trim().length < 3) {
    nomeInput.closest('.campo').classList.add('campo--erro');
    valido = false;
  }
  if (telefoneInput.value.trim().length < 8) {
    telefoneInput.closest('.campo').classList.add('campo--erro');
    valido = false;
  }
  if (!valido) mostrarToast('Preencha os campos obrigatórios corretamente.', 'erro');
  return valido;
}

/* ------------------------- ETAPA 6 · CONFIRMAÇÃO ------------------------- */

function renderizarResumoFinal() {
  const e = estadoAgendamento;
  document.getElementById('resumo-final').innerHTML = `
    <div class="resumo-agendamento__linha"><span>Serviço</span><span>${e.servico.nome}</span></div>
    <div class="resumo-agendamento__linha"><span>Profissional</span><span>${e.profissional.nome}</span></div>
    <div class="resumo-agendamento__linha"><span>Data</span><span>${formatarDataBR(e.data)}</span></div>
    <div class="resumo-agendamento__linha"><span>Horário</span><span>${e.horario}</span></div>
    <div class="resumo-agendamento__linha"><span>Cliente</span><span>${e.cliente.nome}</span></div>
    <div class="resumo-agendamento__linha"><span>Telefone</span><span>${e.cliente.telefone}</span></div>
    <div class="resumo-agendamento__linha resumo-agendamento__total"><span>Valor</span><span>${formatarMoeda(e.servico.preco)}</span></div>
  `;
}

function confirmarAgendamentoFinal() {
  const e = estadoAgendamento;

  // Tenta localizar um cadastro de cliente existente pelo telefone; se não houver, cria um novo
  const clientes = KaprichoDB.get(DB_KEYS.CLIENTES);
  let cliente = clientes.find((c) => c.telefone === e.cliente.telefone);
  if (!cliente) {
    cliente = KaprichoDB.add(DB_KEYS.CLIENTES, {
      nome: e.cliente.nome,
      telefone: e.cliente.telefone,
      whatsapp: e.cliente.whatsapp || e.cliente.telefone,
      email: e.cliente.email || '',
      cpf: '', nascimento: '', observacoes: '',
      ultimoAtendimento: e.data,
      status: 'ativo'
    });
  }

  const colaboradorFinal = e.profissional.id === 'qualquer'
    ? (KaprichoDB.get(DB_KEYS.COLABORADORES).filter((c) => c.status === 'ativo')[0] || { id: '', nome: 'A definir' })
    : e.profissional;

  KaprichoDB.add(DB_KEYS.AGENDAMENTOS, {
    clienteId: cliente.id,
    clienteNome: e.cliente.nome,
    servicoId: e.servico.id,
    servicoNome: e.servico.nome,
    colaboradorId: colaboradorFinal.id,
    colaboradorNome: e.profissional.nome,
    data: e.data,
    horario: e.horario,
    preco: e.servico.preco,
    status: 'pendente',
    telefone: e.cliente.telefone
  });

  document.querySelectorAll('.agendar-passo').forEach((s) => (s.hidden = true));
  document.querySelector('[data-etapa="sucesso"]').hidden = false;
  document.getElementById('indicador-etapas').style.display = 'none';
  document.getElementById('rodape-acoes').style.display = 'none';
  document.getElementById('rotulo-etapa-atual').textContent = 'Agendamento concluído';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
