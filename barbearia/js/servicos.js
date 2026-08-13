/**
 * servicos.js
 * Gerenciamento do catálogo de serviços da barbearia.
 */

let filtroTextoServicos = '';
let filtroStatusServicos = '';

const ICONES_SERVICO = ['fa-scissors', 'fa-user-tie', 'fa-eye', 'fa-wind', 'fa-sun', 'fa-star', 'fa-droplet', 'fa-spray-can-sparkles'];

document.addEventListener('DOMContentLoaded', () => {
  renderizarTabelaServicos();
  document.getElementById('btn-novo-servico').addEventListener('click', () => abrirModalServico());
  document.getElementById('busca-servicos').addEventListener('input', (e) => {
    filtroTextoServicos = e.target.value.toLowerCase().trim();
    renderizarTabelaServicos();
  });
  document.getElementById('filtro-status-servicos').addEventListener('change', (e) => {
    filtroStatusServicos = e.target.value;
    renderizarTabelaServicos();
  });
});

function obterServicosFiltrados() {
  return KaprichoDB.get(DB_KEYS.SERVICOS).filter((s) => {
    const combinaTexto = !filtroTextoServicos || s.nome.toLowerCase().includes(filtroTextoServicos);
    const combinaStatus = !filtroStatusServicos || s.status === filtroStatusServicos;
    return combinaTexto && combinaStatus;
  }).sort((a, b) => a.nome.localeCompare(b.nome));
}

function renderizarTabelaServicos() {
  const corpo = document.getElementById('tabela-servicos');
  const servicos = obterServicosFiltrados();

  if (!servicos.length) {
    corpo.innerHTML = `<tr><td colspan="6"><div class="estado-vazio"><i class="fa-solid fa-scissors"></i>Nenhum serviço encontrado.</div></td></tr>`;
    return;
  }

  corpo.innerHTML = servicos.map((s) => `
    <tr>
      <td>
        <div class="pessoa-linha">
          <div class="pessoa-linha__avatar"><i class="fa-solid ${s.icone || 'fa-scissors'}"></i></div>
          <div><strong>${s.nome}</strong></div>
        </div>
      </td>
      <td style="max-width:260px;color:var(--cinza)">${s.descricao || '—'}</td>
      <td>${formatarMoeda(s.preco)}</td>
      <td>${s.duracao} min</td>
      <td>${htmlBadgeStatus(s.status || 'ativo')}</td>
      <td>
        <div class="acoes-tabela">
          <button class="acao-btn acao-btn--confirmar" data-alternar="${s.id}" title="${s.status === 'ativo' ? 'Desativar' : 'Ativar'}">
            <i class="fa-solid ${s.status === 'ativo' ? 'fa-toggle-on' : 'fa-toggle-off'}"></i>
          </button>
          <button class="acao-btn acao-btn--editar" data-editar="${s.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
          <button class="acao-btn acao-btn--excluir" data-excluir="${s.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');

  corpo.querySelectorAll('[data-editar]').forEach((b) => b.addEventListener('click', () => abrirModalServico(b.dataset.editar)));
  corpo.querySelectorAll('[data-excluir]').forEach((b) => b.addEventListener('click', () => excluirServico(b.dataset.excluir)));
  corpo.querySelectorAll('[data-alternar]').forEach((b) => b.addEventListener('click', () => alternarStatusServico(b.dataset.alternar)));
}

function alternarStatusServico(id) {
  const servico = KaprichoDB.findById(DB_KEYS.SERVICOS, id);
  const novoStatus = servico.status === 'ativo' ? 'inativo' : 'ativo';
  KaprichoDB.update(DB_KEYS.SERVICOS, id, { status: novoStatus });
  mostrarToast(`Serviço ${novoStatus === 'ativo' ? 'ativado' : 'desativado'} com sucesso!`, 'sucesso');
  renderizarTabelaServicos();
}

async function excluirServico(id) {
  const servico = KaprichoDB.findById(DB_KEYS.SERVICOS, id);
  const confirmado = await confirmarAcao('Excluir serviço', `Tem certeza que deseja excluir "${servico?.nome}"?`, 'Excluir');
  if (!confirmado) return;
  KaprichoDB.remove(DB_KEYS.SERVICOS, id);
  mostrarToast('Serviço excluído com sucesso!', 'sucesso');
  renderizarTabelaServicos();
}

function abrirModalServico(id = null) {
  const servico = id ? KaprichoDB.findById(DB_KEYS.SERVICOS, id) : null;
  const ehEdicao = !!servico;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal modal--formulario">
      <div class="modal__cabecalho">
        <h3>${ehEdicao ? 'Editar serviço' : 'Novo serviço'}</h3>
        <button type="button" class="modal__fechar" data-fechar><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form id="form-servico">
        <div class="campo"><label>Nome do serviço <span class="obrigatorio">*</span></label><input type="text" name="nome" required value="${servico?.nome || ''}"></div>
        <div class="campo"><label>Descrição</label><textarea name="descricao" placeholder="Descrição breve do serviço...">${servico?.descricao || ''}</textarea></div>
        <div class="linha-campos">
          <div class="campo"><label>Preço (R$) <span class="obrigatorio">*</span></label><input type="number" name="preco" min="0" step="0.01" required value="${servico?.preco ?? ''}"></div>
          <div class="campo"><label>Duração (minutos) <span class="obrigatorio">*</span></label><input type="number" name="duracao" min="5" step="5" required value="${servico?.duracao ?? ''}"></div>
        </div>
        <div class="campo"><label>Ícone</label>
          <select name="icone">
            ${ICONES_SERVICO.map((i) => `<option value="${i}" ${servico?.icone === i ? 'selected' : ''}>${i.replace('fa-', '')}</option>`).join('')}
          </select>
        </div>
        <div class="campo"><label>Status</label>
          <select name="status">
            <option value="ativo" ${servico?.status !== 'inativo' ? 'selected' : ''}>Ativo</option>
            <option value="inativo" ${servico?.status === 'inativo' ? 'selected' : ''}>Inativo</option>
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

  overlay.querySelector('#form-servico').addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(e.target).entries());
    dados.preco = Number(dados.preco);
    dados.duracao = Number(dados.duracao);

    if (!dados.nome.trim() || !dados.preco || !dados.duracao) {
      mostrarToast('Preencha os campos obrigatórios corretamente.', 'erro');
      return;
    }

    if (ehEdicao) {
      KaprichoDB.update(DB_KEYS.SERVICOS, servico.id, dados);
      mostrarToast('Serviço atualizado com sucesso!', 'sucesso');
    } else {
      KaprichoDB.add(DB_KEYS.SERVICOS, dados);
      mostrarToast('Serviço cadastrado com sucesso!', 'sucesso');
    }
    fechar();
    renderizarTabelaServicos();
  });
}
