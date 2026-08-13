/**
 * clientes.js
 * Gerenciamento completo de clientes: listagem com busca/filtro,
 * criação, edição, visualização e exclusão — tudo persistido no
 * localStorage através de KaprichoDB.
 */

let filtroTextoClientes = '';
let filtroStatusClientes = '';

document.addEventListener('DOMContentLoaded', () => {
  renderizarTabelaClientes();

  document.getElementById('btn-novo-cliente').addEventListener('click', () => abrirModalCliente());

  document.getElementById('busca-clientes').addEventListener('input', (e) => {
    filtroTextoClientes = e.target.value.toLowerCase().trim();
    renderizarTabelaClientes();
  });

  document.getElementById('filtro-status-clientes').addEventListener('change', (e) => {
    filtroStatusClientes = e.target.value;
    renderizarTabelaClientes();
  });
});

function obterClientesFiltrados() {
  return KaprichoDB.get(DB_KEYS.CLIENTES).filter((c) => {
    const combinaTexto = !filtroTextoClientes ||
      c.nome.toLowerCase().includes(filtroTextoClientes) ||
      (c.telefone || '').includes(filtroTextoClientes) ||
      (c.email || '').toLowerCase().includes(filtroTextoClientes);
    const combinaStatus = !filtroStatusClientes || c.status === filtroStatusClientes;
    return combinaTexto && combinaStatus;
  }).sort((a, b) => a.nome.localeCompare(b.nome));
}

function renderizarTabelaClientes() {
  const corpo = document.getElementById('tabela-clientes');
  const clientes = obterClientesFiltrados();

  if (!clientes.length) {
    corpo.innerHTML = `<tr><td colspan="6"><div class="estado-vazio"><i class="fa-solid fa-user-slash"></i>Nenhum cliente encontrado.</div></td></tr>`;
    return;
  }

  corpo.innerHTML = clientes.map((c) => `
    <tr>
      <td>
        <div class="pessoa-linha">
          <div class="pessoa-linha__avatar">${iniciaisDoNome(c.nome)}</div>
          <div><strong>${c.nome}</strong></div>
        </div>
      </td>
      <td>${c.telefone || '—'}</td>
      <td>${c.email || '—'}</td>
      <td>${c.ultimoAtendimento ? formatarDataBR(c.ultimoAtendimento) : '—'}</td>
      <td>${htmlBadgeStatus(c.status || 'ativo')}</td>
      <td>
        <div class="acoes-tabela">
          <button class="acao-btn acao-btn--ver" data-ver="${c.id}" title="Visualizar"><i class="fa-solid fa-eye"></i></button>
          <button class="acao-btn acao-btn--editar" data-editar="${c.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
          <button class="acao-btn acao-btn--excluir" data-excluir="${c.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');

  corpo.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => abrirModalVisualizarCliente(b.dataset.ver)));
  corpo.querySelectorAll('[data-editar]').forEach((b) => b.addEventListener('click', () => abrirModalCliente(b.dataset.editar)));
  corpo.querySelectorAll('[data-excluir]').forEach((b) => b.addEventListener('click', () => excluirCliente(b.dataset.excluir)));
}

async function excluirCliente(id) {
  const cliente = KaprichoDB.findById(DB_KEYS.CLIENTES, id);
  const confirmado = await confirmarAcao('Excluir cliente', `Tem certeza que deseja excluir "${cliente?.nome}"? Esta ação não pode ser desfeita.`, 'Excluir');
  if (!confirmado) return;
  KaprichoDB.remove(DB_KEYS.CLIENTES, id);
  mostrarToast('Cliente excluído com sucesso!', 'sucesso');
  renderizarTabelaClientes();
}

/* -------------------------- MODAL DE CADASTRO/EDIÇÃO -------------------------- */

function abrirModalCliente(id = null) {
  const cliente = id ? KaprichoDB.findById(DB_KEYS.CLIENTES, id) : null;
  const ehEdicao = !!cliente;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal modal--formulario">
      <div class="modal__cabecalho">
        <h3>${ehEdicao ? 'Editar cliente' : 'Novo cliente'}</h3>
        <button type="button" class="modal__fechar" data-fechar><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form id="form-cliente">
        <div class="campo">
          <label>Nome completo <span class="obrigatorio">*</span></label>
          <input type="text" name="nome" required value="${cliente?.nome || ''}">
        </div>
        <div class="linha-campos">
          <div class="campo"><label>CPF</label><input type="text" name="cpf" placeholder="000.000.000-00" value="${cliente?.cpf || ''}"></div>
          <div class="campo"><label>Data de nascimento</label><input type="date" name="nascimento" value="${cliente?.nascimento || ''}"></div>
        </div>
        <div class="linha-campos">
          <div class="campo"><label>Telefone <span class="obrigatorio">*</span></label><input type="tel" name="telefone" required placeholder="(00) 00000-0000" value="${cliente?.telefone || ''}"></div>
          <div class="campo"><label>WhatsApp</label><input type="tel" name="whatsapp" placeholder="(00) 00000-0000" value="${cliente?.whatsapp || ''}"></div>
        </div>
        <div class="campo"><label>E-mail</label><input type="email" name="email" placeholder="cliente@email.com" value="${cliente?.email || ''}"></div>
        <div class="campo"><label>Status</label>
          <select name="status">
            <option value="ativo" ${cliente?.status !== 'inativo' ? 'selected' : ''}>Ativo</option>
            <option value="inativo" ${cliente?.status === 'inativo' ? 'selected' : ''}>Inativo</option>
          </select>
        </div>
        <div class="campo"><label>Observações</label><textarea name="observacoes" placeholder="Preferências, alergias, observações gerais...">${cliente?.observacoes || ''}</textarea></div>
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

  overlay.querySelector('#form-cliente').addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(e.target).entries());

    if (!dados.nome.trim() || !dados.telefone.trim()) {
      mostrarToast('Preencha os campos obrigatórios.', 'erro');
      return;
    }

    if (ehEdicao) {
      KaprichoDB.update(DB_KEYS.CLIENTES, cliente.id, dados);
      mostrarToast('Cliente atualizado com sucesso!', 'sucesso');
    } else {
      KaprichoDB.add(DB_KEYS.CLIENTES, dados);
      mostrarToast('Cliente cadastrado com sucesso!', 'sucesso');
    }
    fechar();
    renderizarTabelaClientes();
  });
}

/* ------------------------------ MODAL DE VISUALIZAÇÃO ------------------------------ */

function abrirModalVisualizarCliente(id) {
  const c = KaprichoDB.findById(DB_KEYS.CLIENTES, id);
  if (!c) return;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal modal--formulario">
      <div class="modal__cabecalho">
        <h3>Detalhes do cliente</h3>
        <button type="button" class="modal__fechar" data-fechar><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:20px">
        <div class="pessoa-linha__avatar" style="width:52px;height:52px;font-size:16px">${iniciaisDoNome(c.nome)}</div>
        <div><strong style="font-size:16px">${c.nome}</strong><br>${htmlBadgeStatus(c.status || 'ativo')}</div>
      </div>
      <div class="resumo-agendamento">
        <div class="resumo-agendamento__linha"><span>Telefone</span><span>${c.telefone || '—'}</span></div>
        <div class="resumo-agendamento__linha"><span>WhatsApp</span><span>${c.whatsapp || '—'}</span></div>
        <div class="resumo-agendamento__linha"><span>E-mail</span><span>${c.email || '—'}</span></div>
        <div class="resumo-agendamento__linha"><span>CPF</span><span>${c.cpf || '—'}</span></div>
        <div class="resumo-agendamento__linha"><span>Nascimento</span><span>${c.nascimento ? formatarDataBR(c.nascimento) : '—'}</span></div>
        <div class="resumo-agendamento__linha"><span>Último atendimento</span><span>${c.ultimoAtendimento ? formatarDataBR(c.ultimoAtendimento) : '—'}</span></div>
      </div>
      ${c.observacoes ? `<div class="campo"><label>Observações</label><p style="color:var(--branco-suave);font-size:14px">${c.observacoes}</p></div>` : ''}
      <div class="modal__acoes"><button type="button" class="btn btn--dourado btn--bloco" data-fechar>Fechar</button></div>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('modal-overlay--visivel'));
  const fechar = () => { overlay.classList.remove('modal-overlay--visivel'); setTimeout(() => overlay.remove(), 200); };
  overlay.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fechar));
  overlay.addEventListener('click', (e) => { if (e.target === overlay) fechar(); });
}
