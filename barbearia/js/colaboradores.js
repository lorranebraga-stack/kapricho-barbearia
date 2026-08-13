/**
 * colaboradores.js
 * Gerenciamento dos profissionais (barbeiros) da barbearia.
 */

let filtroTextoColab = '';
let filtroStatusColab = '';

document.addEventListener('DOMContentLoaded', () => {
  renderizarTabelaColaboradores();
  document.getElementById('btn-novo-colaborador').addEventListener('click', () => abrirModalColaborador());
  document.getElementById('busca-colaboradores').addEventListener('input', (e) => {
    filtroTextoColab = e.target.value.toLowerCase().trim();
    renderizarTabelaColaboradores();
  });
  document.getElementById('filtro-status-colaboradores').addEventListener('change', (e) => {
    filtroStatusColab = e.target.value;
    renderizarTabelaColaboradores();
  });
});

function obterColaboradoresFiltrados() {
  return KaprichoDB.get(DB_KEYS.COLABORADORES).filter((c) => {
    const combinaTexto = !filtroTextoColab ||
      c.nome.toLowerCase().includes(filtroTextoColab) ||
      (c.especialidade || '').toLowerCase().includes(filtroTextoColab);
    const combinaStatus = !filtroStatusColab || c.status === filtroStatusColab;
    return combinaTexto && combinaStatus;
  }).sort((a, b) => a.nome.localeCompare(b.nome));
}

function renderizarTabelaColaboradores() {
  const corpo = document.getElementById('tabela-colaboradores');
  const colaboradores = obterColaboradoresFiltrados();

  if (!colaboradores.length) {
    corpo.innerHTML = `<tr><td colspan="6"><div class="estado-vazio"><i class="fa-solid fa-user-tie"></i>Nenhum colaborador encontrado.</div></td></tr>`;
    return;
  }

  corpo.innerHTML = colaboradores.map((c) => `
    <tr>
      <td>
        <div class="pessoa-linha">
          <div class="pessoa-linha__avatar">${iniciaisDoNome(c.nome)}</div>
          <div><strong>${c.nome}</strong></div>
        </div>
      </td>
      <td>${c.telefone || '—'}<br><span style="color:var(--cinza);font-size:12px">${c.email || ''}</span></td>
      <td>${c.especialidade || '—'}</td>
      <td>${c.horarioTrabalho || '—'}</td>
      <td>${htmlBadgeStatus(c.status || 'ativo')}</td>
      <td>
        <div class="acoes-tabela">
          <button class="acao-btn acao-btn--confirmar" data-alternar="${c.id}" title="${c.status === 'ativo' ? 'Desativar' : 'Ativar'}">
            <i class="fa-solid ${c.status === 'ativo' ? 'fa-toggle-on' : 'fa-toggle-off'}"></i>
          </button>
          <button class="acao-btn acao-btn--editar" data-editar="${c.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
          <button class="acao-btn acao-btn--excluir" data-excluir="${c.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');

  corpo.querySelectorAll('[data-editar]').forEach((b) => b.addEventListener('click', () => abrirModalColaborador(b.dataset.editar)));
  corpo.querySelectorAll('[data-excluir]').forEach((b) => b.addEventListener('click', () => excluirColaborador(b.dataset.excluir)));
  corpo.querySelectorAll('[data-alternar]').forEach((b) => b.addEventListener('click', () => alternarStatusColaborador(b.dataset.alternar)));
}

function alternarStatusColaborador(id) {
  const colaborador = KaprichoDB.findById(DB_KEYS.COLABORADORES, id);
  const novoStatus = colaborador.status === 'ativo' ? 'inativo' : 'ativo';
  KaprichoDB.update(DB_KEYS.COLABORADORES, id, { status: novoStatus });
  mostrarToast(`Colaborador ${novoStatus === 'ativo' ? 'ativado' : 'desativado'} com sucesso!`, 'sucesso');
  renderizarTabelaColaboradores();
}

async function excluirColaborador(id) {
  const colaborador = KaprichoDB.findById(DB_KEYS.COLABORADORES, id);
  const confirmado = await confirmarAcao('Excluir colaborador', `Tem certeza que deseja excluir "${colaborador?.nome}"?`, 'Excluir');
  if (!confirmado) return;
  KaprichoDB.remove(DB_KEYS.COLABORADORES, id);
  mostrarToast('Colaborador excluído com sucesso!', 'sucesso');
  renderizarTabelaColaboradores();
}

function abrirModalColaborador(id = null) {
  const colaborador = id ? KaprichoDB.findById(DB_KEYS.COLABORADORES, id) : null;
  const ehEdicao = !!colaborador;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal modal--formulario">
      <div class="modal__cabecalho">
        <h3>${ehEdicao ? 'Editar colaborador' : 'Novo colaborador'}</h3>
        <button type="button" class="modal__fechar" data-fechar><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form id="form-colaborador">
        <div class="campo"><label>Nome completo <span class="obrigatorio">*</span></label><input type="text" name="nome" required value="${colaborador?.nome || ''}"></div>
        <div class="linha-campos">
          <div class="campo"><label>Telefone</label><input type="tel" name="telefone" placeholder="(00) 00000-0000" value="${colaborador?.telefone || ''}"></div>
          <div class="campo"><label>E-mail</label><input type="email" name="email" value="${colaborador?.email || ''}"></div>
        </div>
        <div class="campo"><label>Especialidade</label><input type="text" name="especialidade" placeholder="Ex: Barbeiro Master" value="${colaborador?.especialidade || ''}"></div>
        <div class="campo"><label>Horário de trabalho</label><input type="text" name="horarioTrabalho" placeholder="Ex: Seg a Sáb, 09:00–19:00" value="${colaborador?.horarioTrabalho || ''}"></div>
        <div class="campo"><label>Status</label>
          <select name="status">
            <option value="ativo" ${colaborador?.status !== 'inativo' ? 'selected' : ''}>Ativo</option>
            <option value="inativo" ${colaborador?.status === 'inativo' ? 'selected' : ''}>Inativo</option>
          </select>
        </div>
        <div class="modal__acoes">
          <button type="button" class="btn btn--ghost" data-fechar>Cancelar</button>
          <button type="submit" class="btn btn--dourado">Salvar</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('modal-overlay--visivel'));
  const fechar = () => { overlay.classList.remove('modal-overlay--visivel'); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fechar));
  overlay.addEventListener('click', (e) => { if (e.target === overlay) fechar(); });

  overlay.querySelector('#form-colaborador').addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(e.target).entries());
    if (!dados.nome.trim()) { mostrarToast('Informe o nome do colaborador.', 'erro'); return; }

    if (ehEdicao) {
      KaprichoDB.update(DB_KEYS.COLABORADORES, colaborador.id, dados);
      mostrarToast('Colaborador atualizado com sucesso!', 'sucesso');
    } else {
      KaprichoDB.add(DB_KEYS.COLABORADORES, { ...dados, foto: '' });
      mostrarToast('Colaborador cadastrado com sucesso!', 'sucesso');
    }
    fechar();
    renderizarTabelaColaboradores();
  });
}
