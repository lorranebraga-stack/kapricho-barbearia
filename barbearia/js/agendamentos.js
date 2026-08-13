/**
 * agendamentos.js
 * Gerenciamento completo de agendamentos no painel admin:
 * visualização em lista ou calendário, filtros combinados e ações
 * de confirmar / concluir / cancelar / excluir / editar.
 */

const filtrosAgendamentos = { texto: '', data: '', profissional: '', servico: '', status: '' };
const calendarioAdmEstado = { ano: null, mes: null, diaSelecionado: null };

document.addEventListener('DOMContentLoaded', () => {
  const hoje = new Date();
  calendarioAdmEstado.ano = hoje.getFullYear();
  calendarioAdmEstado.mes = hoje.getMonth();

  popularFiltrosSelect();
  renderizarTabelaAgendamentos();

  document.getElementById('busca-agendamentos').addEventListener('input', (e) => { filtrosAgendamentos.texto = e.target.value.toLowerCase().trim(); renderizarTabelaAgendamentos(); });
  document.getElementById('filtro-data-agendamentos').addEventListener('change', (e) => { filtrosAgendamentos.data = e.target.value; renderizarTabelaAgendamentos(); });
  document.getElementById('filtro-profissional-agendamentos').addEventListener('change', (e) => { filtrosAgendamentos.profissional = e.target.value; renderizarTabelaAgendamentos(); });
  document.getElementById('filtro-servico-agendamentos').addEventListener('change', (e) => { filtrosAgendamentos.servico = e.target.value; renderizarTabelaAgendamentos(); });
  document.getElementById('filtro-status-agendamentos').addEventListener('change', (e) => { filtrosAgendamentos.status = e.target.value; renderizarTabelaAgendamentos(); });

  document.getElementById('btn-limpar-filtros-agendamentos').addEventListener('click', () => {
    Object.keys(filtrosAgendamentos).forEach((k) => (filtrosAgendamentos[k] = ''));
    document.querySelectorAll('#busca-agendamentos, #filtro-data-agendamentos, #filtro-profissional-agendamentos, #filtro-servico-agendamentos, #filtro-status-agendamentos').forEach((el) => (el.value = ''));
    renderizarTabelaAgendamentos();
  });

  document.querySelectorAll('[data-visao]').forEach((botao) => {
    botao.addEventListener('click', () => alternarVisao(botao.dataset.visao));
  });

  document.getElementById('calendario-adm-anterior').addEventListener('click', () => mudarMesAdmin(-1));
  document.getElementById('calendario-adm-proximo').addEventListener('click', () => mudarMesAdmin(1));
});

function popularFiltrosSelect() {
  const selectProfissional = document.getElementById('filtro-profissional-agendamentos');
  KaprichoDB.get(DB_KEYS.COLABORADORES).forEach((c) => {
    selectProfissional.insertAdjacentHTML('beforeend', `<option value="${c.id}">${c.nome}</option>`);
  });
  const selectServico = document.getElementById('filtro-servico-agendamentos');
  KaprichoDB.get(DB_KEYS.SERVICOS).forEach((s) => {
    selectServico.insertAdjacentHTML('beforeend', `<option value="${s.id}">${s.nome}</option>`);
  });
}

function alternarVisao(visao) {
  document.querySelectorAll('[data-visao]').forEach((b) => b.classList.toggle('tab-btn--ativa', b.dataset.visao === visao));
  document.getElementById('visao-lista-agendamentos').hidden = visao !== 'lista';
  document.getElementById('visao-calendario-agendamentos').hidden = visao !== 'calendario';
  if (visao === 'calendario') renderizarCalendarioAdmin();
}

function obterAgendamentosFiltrados() {
  return KaprichoDB.get(DB_KEYS.AGENDAMENTOS).filter((a) => {
    const combinaTexto = !filtrosAgendamentos.texto || a.clienteNome.toLowerCase().includes(filtrosAgendamentos.texto);
    const combinaData = !filtrosAgendamentos.data || a.data === filtrosAgendamentos.data;
    const combinaProfissional = !filtrosAgendamentos.profissional || a.colaboradorId === filtrosAgendamentos.profissional;
    const combinaServico = !filtrosAgendamentos.servico || a.servicoId === filtrosAgendamentos.servico;
    const combinaStatus = !filtrosAgendamentos.status || a.status === filtrosAgendamentos.status;
    return combinaTexto && combinaData && combinaProfissional && combinaServico && combinaStatus;
  }).sort((a, b) => (b.data + b.horario).localeCompare(a.data + a.horario));
}

/* --------------------------------- LISTA --------------------------------- */

function renderizarTabelaAgendamentos() {
  const corpo = document.getElementById('tabela-agendamentos');
  const agendamentos = obterAgendamentosFiltrados();

  if (!agendamentos.length) {
    corpo.innerHTML = `<tr><td colspan="8"><div class="estado-vazio"><i class="fa-solid fa-calendar-xmark"></i>Nenhum agendamento encontrado com os filtros aplicados.</div></td></tr>`;
    return;
  }

  corpo.innerHTML = agendamentos.map((a) => `
    <tr>
      <td>
        <div class="pessoa-linha">
          <div class="pessoa-linha__avatar">${iniciaisDoNome(a.clienteNome)}</div>
          <div><strong>${a.clienteNome}</strong></div>
        </div>
      </td>
      <td>${a.servicoNome}</td>
      <td>${a.colaboradorNome}</td>
      <td>${formatarDataBR(a.data)}</td>
      <td>${a.horario}</td>
      <td>${formatarMoeda(a.preco)}</td>
      <td>${htmlBadgeStatus(a.status)}</td>
      <td>
        <div class="acoes-tabela">
          <button class="acao-btn acao-btn--ver" data-ver="${a.id}" title="Visualizar"><i class="fa-solid fa-eye"></i></button>
          ${a.status === 'pendente' ? `<button class="acao-btn acao-btn--confirmar" data-status="${a.id}:confirmado" title="Confirmar"><i class="fa-solid fa-check"></i></button>` : ''}
          ${a.status === 'confirmado' ? `<button class="acao-btn acao-btn--confirmar" data-status="${a.id}:concluido" title="Marcar como concluído"><i class="fa-solid fa-flag-checkered"></i></button>` : ''}
          ${a.status !== 'cancelado' && a.status !== 'concluido' ? `<button class="acao-btn acao-btn--excluir" data-status="${a.id}:cancelado" title="Cancelar"><i class="fa-solid fa-ban"></i></button>` : ''}
          <button class="acao-btn acao-btn--excluir" data-excluir="${a.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');

  corpo.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => abrirModalVisualizarAgendamento(b.dataset.ver)));
  corpo.querySelectorAll('[data-status]').forEach((b) => b.addEventListener('click', () => {
    const [id, novoStatus] = b.dataset.status.split(':');
    atualizarStatusAgendamento(id, novoStatus);
  }));
  corpo.querySelectorAll('[data-excluir]').forEach((b) => b.addEventListener('click', () => excluirAgendamento(b.dataset.excluir)));
}

function atualizarStatusAgendamento(id, novoStatus) {
  KaprichoDB.update(DB_KEYS.AGENDAMENTOS, id, { status: novoStatus });
  const mensagens = { confirmado: 'Agendamento confirmado com sucesso!', concluido: 'Agendamento marcado como concluído!', cancelado: 'Agendamento cancelado.' };
  mostrarToast(mensagens[novoStatus] || 'Status atualizado.', novoStatus === 'cancelado' ? 'info' : 'sucesso');
  renderizarTabelaAgendamentos();
  if (!document.getElementById('visao-calendario-agendamentos').hidden) renderizarListaDiaSelecionado();
}

async function excluirAgendamento(id) {
  const confirmado = await confirmarAcao('Excluir agendamento', 'Tem certeza que deseja excluir este agendamento permanentemente?', 'Excluir');
  if (!confirmado) return;
  KaprichoDB.remove(DB_KEYS.AGENDAMENTOS, id);
  mostrarToast('Agendamento excluído com sucesso!', 'sucesso');
  renderizarTabelaAgendamentos();
}

function abrirModalVisualizarAgendamento(id) {
  const a = KaprichoDB.findById(DB_KEYS.AGENDAMENTOS, id);
  if (!a) return;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal modal--formulario">
      <div class="modal__cabecalho"><h3>Detalhes do agendamento</h3><button type="button" class="modal__fechar" data-fechar><i class="fa-solid fa-xmark"></i></button></div>
      <div class="resumo-agendamento">
        <div class="resumo-agendamento__linha"><span>Cliente</span><span>${a.clienteNome}</span></div>
        <div class="resumo-agendamento__linha"><span>Telefone</span><span>${a.telefone || '—'}</span></div>
        <div class="resumo-agendamento__linha"><span>Serviço</span><span>${a.servicoNome}</span></div>
        <div class="resumo-agendamento__linha"><span>Profissional</span><span>${a.colaboradorNome}</span></div>
        <div class="resumo-agendamento__linha"><span>Data</span><span>${formatarDataBR(a.data)}</span></div>
        <div class="resumo-agendamento__linha"><span>Horário</span><span>${a.horario}</span></div>
        <div class="resumo-agendamento__linha"><span>Status</span><span>${htmlBadgeStatus(a.status)}</span></div>
        <div class="resumo-agendamento__linha resumo-agendamento__total"><span>Valor</span><span>${formatarMoeda(a.preco)}</span></div>
      </div>
      <div class="modal__acoes"><button type="button" class="btn btn--dourado btn--bloco" data-fechar>Fechar</button></div>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('modal-overlay--visivel'));
  const fechar = () => { overlay.classList.remove('modal-overlay--visivel'); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fechar));
  overlay.addEventListener('click', (e) => { if (e.target === overlay) fechar(); });
}

/* ------------------------------- CALENDÁRIO ------------------------------- */

function mudarMesAdmin(delta) {
  calendarioAdmEstado.mes += delta;
  if (calendarioAdmEstado.mes < 0) { calendarioAdmEstado.mes = 11; calendarioAdmEstado.ano--; }
  if (calendarioAdmEstado.mes > 11) { calendarioAdmEstado.mes = 0; calendarioAdmEstado.ano++; }
  calendarioAdmEstado.diaSelecionado = null;
  renderizarCalendarioAdmin();
}

const MESES_PT_ADM = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

function renderizarCalendarioAdmin() {
  const { ano, mes } = calendarioAdmEstado;
  document.getElementById('calendario-adm-mes-ano').textContent = `${MESES_PT_ADM[mes]} de ${ano}`;

  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  const totalDias = new Date(ano, mes + 1, 0).getDate();
  const agendamentos = KaprichoDB.get(DB_KEYS.AGENDAMENTOS);
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);

  let html = '';
  for (let i = 0; i < primeiroDiaSemana; i++) html += `<button class="dia-btn dia-btn--vazio" disabled></button>`;

  for (let dia = 1; dia <= totalDias; dia++) {
    const dataISO = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    const dataObj = new Date(ano, mes, dia);
    const quantidade = agendamentos.filter((a) => a.data === dataISO && a.status !== 'cancelado').length;
    const classes = ['dia-btn'];
    if (dataISO === calendarioAdmEstado.diaSelecionado) classes.push('dia-btn--selecionado');
    if (dataObj.getTime() === hoje.getTime()) classes.push('dia-btn--hoje');
    html += `<button type="button" class="${classes.join(' ')}" data-dia-adm="${dataISO}" style="position:relative">${dia}${quantidade ? `<span style="position:absolute;bottom:3px;width:4px;height:4px;border-radius:50%;background:var(--dourado-claro)"></span>` : ''}</button>`;
  }
  document.getElementById('calendario-adm-dias').innerHTML = html;

  document.querySelectorAll('[data-dia-adm]').forEach((botao) => {
    botao.addEventListener('click', () => {
      calendarioAdmEstado.diaSelecionado = botao.dataset.diaAdm;
      renderizarCalendarioAdmin();
      renderizarListaDiaSelecionado();
    });
  });

  if (!calendarioAdmEstado.diaSelecionado) {
    document.getElementById('lista-dia-selecionado-adm').innerHTML = `<div class="estado-vazio"><i class="fa-solid fa-hand-pointer"></i>Selecione um dia no calendário para ver os agendamentos.</div>`;
  } else {
    renderizarListaDiaSelecionado();
  }
}

function renderizarListaDiaSelecionado() {
  const container = document.getElementById('lista-dia-selecionado-adm');
  const dia = calendarioAdmEstado.diaSelecionado;
  const agendamentosDoDia = KaprichoDB.get(DB_KEYS.AGENDAMENTOS)
    .filter((a) => a.data === dia)
    .sort((a, b) => a.horario.localeCompare(b.horario));

  if (!agendamentosDoDia.length) {
    container.innerHTML = `<div class="estado-vazio"><i class="fa-solid fa-calendar-xmark"></i>Nenhum agendamento em ${formatarDataBR(dia)}.</div>`;
    return;
  }

  container.innerHTML = `<h3 style="font-size:15px;margin-bottom:14px">Agendamentos de ${formatarDataBR(dia)}</h3>` + agendamentosDoDia.map((a) => `
    <div class="resumo-servico" style="margin-bottom:10px">
      <div class="resumo-servico__icone"><i class="fa-solid fa-scissors"></i></div>
      <div style="flex:1">
        <strong>${a.horario} — ${a.clienteNome}</strong>
        <span>${a.servicoNome} · ${a.colaboradorNome}</span>
      </div>
      ${htmlBadgeStatus(a.status)}
    </div>
  `).join('');
}
