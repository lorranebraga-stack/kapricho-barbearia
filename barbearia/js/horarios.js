/**
 * horarios.js
 * Configuração do funcionamento semanal da barbearia e bloqueio de
 * datas específicas (feriados, folgas coletivas etc).
 */

const DB_KEYS_BLOQUEIOS = 'kapricho_datas_bloqueadas';

document.addEventListener('DOMContentLoaded', () => {
  renderizarFormularioHorarios();
  renderizarDatasBloqueadas();

  document.getElementById('btn-salvar-horarios').addEventListener('click', salvarHorarios);
  document.getElementById('btn-adicionar-bloqueio').addEventListener('click', adicionarDataBloqueada);
});

function renderizarFormularioHorarios() {
  const container = document.getElementById('lista-horarios-config');
  const horarios = KaprichoDB.get(DB_KEYS.HORARIOS);

  container.innerHTML = horarios.map((h, indice) => `
    <div class="painel-bloco" style="margin-bottom:0;border-color:var(--borda)">
      <div class="painel-bloco__corpo" style="display:grid;grid-template-columns:120px 1fr auto;gap:16px;align-items:center;padding:16px 18px">
        <strong>${h.dia}</strong>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px" ${!h.aberto ? 'style="opacity:.4"' : ''}>
          <div class="campo" style="margin:0"><label style="font-size:11px">Abre</label><input type="time" data-campo="abre" data-indice="${indice}" value="${h.abre || ''}" ${!h.aberto ? 'disabled' : ''}></div>
          <div class="campo" style="margin:0"><label style="font-size:11px">Fecha</label><input type="time" data-campo="fecha" data-indice="${indice}" value="${h.fecha || ''}" ${!h.aberto ? 'disabled' : ''}></div>
          <div class="campo" style="margin:0"><label style="font-size:11px">Intervalo início</label><input type="time" data-campo="intervaloInicio" data-indice="${indice}" value="${h.intervaloInicio || ''}" ${!h.aberto ? 'disabled' : ''}></div>
          <div class="campo" style="margin:0"><label style="font-size:11px">Intervalo fim</label><input type="time" data-campo="intervaloFim" data-indice="${indice}" value="${h.intervaloFim || ''}" ${!h.aberto ? 'disabled' : ''}></div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;white-space:nowrap;cursor:pointer">
          <input type="checkbox" data-campo="aberto" data-indice="${indice}" ${h.aberto ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--dourado)">
          Aberto
        </label>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-campo="aberto"]').forEach((checkbox, indice) => {
    checkbox.addEventListener('change', () => {
      // Habilita/desabilita os campos de horário deste dia sem perder os valores já digitados
      const camposDoDia = container.querySelectorAll(`[data-indice="${indice}"]:not([data-campo="aberto"])`);
      camposDoDia.forEach((campo) => (campo.disabled = !checkbox.checked));
    });
  });
}

function salvarHorarios() {
  const horarios = KaprichoDB.get(DB_KEYS.HORARIOS);
  const novos = horarios.map((h, indice) => {
    const checkbox = document.querySelector(`[data-campo="aberto"][data-indice="${indice}"]`);
    const aberto = checkbox ? checkbox.checked : h.aberto;
    const obterValor = (campo) => document.querySelector(`[data-campo="${campo}"][data-indice="${indice}"]`)?.value || '';
    return {
      ...h,
      aberto,
      abre: aberto ? obterValor('abre') : '',
      fecha: aberto ? obterValor('fecha') : '',
      intervaloInicio: aberto ? obterValor('intervaloInicio') : '',
      intervaloFim: aberto ? obterValor('intervaloFim') : ''
    };
  });
  KaprichoDB.set(DB_KEYS.HORARIOS, novos);
  mostrarToast('Horários de funcionamento atualizados com sucesso!', 'sucesso');
  renderizarFormularioHorarios();
}

/* --------------------------- DATAS BLOQUEADAS --------------------------- */

function renderizarDatasBloqueadas() {
  const container = document.getElementById('lista-datas-bloqueadas');
  const bloqueios = KaprichoDB.get(DB_KEYS_BLOQUEIOS);

  if (!bloqueios.length) {
    container.innerHTML = `<div class="estado-vazio"><i class="fa-solid fa-calendar-check"></i>Nenhuma data bloqueada no momento.</div>`;
    return;
  }

  container.innerHTML = bloqueios
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((b) => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:var(--preto-suave);border:1px solid var(--borda);border-radius:var(--raio-sm)">
        <div><strong style="font-size:14px">${formatarDataBR(b.data)}</strong><br><span style="font-size:12.5px;color:var(--cinza)">${b.motivo || 'Sem motivo informado'}</span></div>
        <button class="acao-btn acao-btn--excluir" data-remover-bloqueio="${b.id}" title="Remover"><i class="fa-solid fa-trash"></i></button>
      </div>
    `).join('');

  container.querySelectorAll('[data-remover-bloqueio]').forEach((b) => {
    b.addEventListener('click', () => {
      KaprichoDB.remove(DB_KEYS_BLOQUEIOS, b.dataset.removerBloqueio);
      mostrarToast('Data desbloqueada com sucesso!', 'sucesso');
      renderizarDatasBloqueadas();
    });
  });
}

function adicionarDataBloqueada() {
  const campoData = document.getElementById('campo-nova-data-bloqueada');
  const campoMotivo = document.getElementById('campo-motivo-bloqueio');

  if (!campoData.value) {
    mostrarToast('Selecione uma data para bloquear.', 'erro');
    return;
  }

  KaprichoDB.add(DB_KEYS_BLOQUEIOS, { data: campoData.value, motivo: campoMotivo.value.trim() });
  mostrarToast('Data bloqueada com sucesso!', 'sucesso');
  campoData.value = '';
  campoMotivo.value = '';
  renderizarDatasBloqueadas();
}
