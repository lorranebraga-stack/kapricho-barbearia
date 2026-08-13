/**
 * dashboard.js
 * Calcula os indicadores (KPIs) e monta a tabela de próximos
 * agendamentos exibida na tela inicial do painel administrativo.
 */

document.addEventListener('DOMContentLoaded', () => {
  renderizarKpis();
  renderizarProximosAgendamentos();
});

function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function renderizarKpis() {
  const agendamentos = KaprichoDB.get(DB_KEYS.AGENDAMENTOS);
  const clientes = KaprichoDB.get(DB_KEYS.CLIENTES);
  const colaboradores = KaprichoDB.get(DB_KEYS.COLABORADORES).filter((c) => c.status === 'ativo');

  const hoje = hojeISO();
  const agendamentosHoje = agendamentos.filter((a) => a.data === hoje && a.status !== 'cancelado');
  const faturamento = agendamentos.filter((a) => a.status === 'concluido').reduce((soma, a) => soma + Number(a.preco || 0), 0);

  document.getElementById('kpi-agendamentos-hoje').textContent = agendamentosHoje.length;
  document.getElementById('kpi-total-clientes').textContent = clientes.length;
  document.getElementById('kpi-total-colaboradores').textContent = colaboradores.length;
  document.getElementById('kpi-faturamento').textContent = formatarMoeda(faturamento);
}

function renderizarProximosAgendamentos() {
  const corpo = document.getElementById('tabela-proximos-agendamentos');
  const hoje = hojeISO();

  const proximos = KaprichoDB.get(DB_KEYS.AGENDAMENTOS)
    .filter((a) => a.data >= hoje && a.status !== 'cancelado')
    .sort((a, b) => (a.data + a.horario).localeCompare(b.data + b.horario))
    .slice(0, 8);

  if (!proximos.length) {
    corpo.innerHTML = `<tr><td colspan="7"><div class="estado-vazio"><i class="fa-solid fa-calendar-xmark"></i>Nenhum agendamento futuro encontrado.</div></td></tr>`;
    return;
  }

  corpo.innerHTML = proximos.map((a) => `
    <tr>
      <td>
        <div class="pessoa-linha">
          <div class="pessoa-linha__avatar">${iniciaisDoNome(a.clienteNome)}</div>
          <div><strong>${a.clienteNome}</strong><br><span style="color:var(--cinza);font-size:12px">${a.telefone || ''}</span></div>
        </div>
      </td>
      <td>${a.servicoNome}</td>
      <td>${a.colaboradorNome}</td>
      <td>${formatarDataBR(a.data)}</td>
      <td>${a.horario}</td>
      <td>${htmlBadgeStatus(a.status)}</td>
      <td>
        <div class="acoes-tabela">
          ${a.status === 'pendente' ? `<button class="acao-btn acao-btn--confirmar" data-confirmar="${a.id}" title="Confirmar"><i class="fa-solid fa-check"></i></button>` : ''}
          <button class="acao-btn acao-btn--excluir" data-cancelar="${a.id}" title="Cancelar"><i class="fa-solid fa-xmark"></i></button>
        </div>
      </td>
    </tr>
  `).join('');

  corpo.querySelectorAll('[data-confirmar]').forEach((botao) => {
    botao.addEventListener('click', () => {
      KaprichoDB.update(DB_KEYS.AGENDAMENTOS, botao.dataset.confirmar, { status: 'confirmado' });
      mostrarToast('Agendamento confirmado com sucesso!', 'sucesso');
      renderizarKpis();
      renderizarProximosAgendamentos();
    });
  });

  corpo.querySelectorAll('[data-cancelar]').forEach((botao) => {
    botao.addEventListener('click', async () => {
      const confirmado = await confirmarAcao('Cancelar agendamento', 'Tem certeza que deseja cancelar este agendamento?', 'Cancelar');
      if (!confirmado) return;
      KaprichoDB.update(DB_KEYS.AGENDAMENTOS, botao.dataset.cancelar, { status: 'cancelado' });
      mostrarToast('Agendamento cancelado.', 'info');
      renderizarKpis();
      renderizarProximosAgendamentos();
    });
  });
}
