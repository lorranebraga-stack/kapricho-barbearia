/**
 * app.js
 * ------------------------------------------------------------------
 * Utilitários compartilhados por TODAS as telas do sistema:
 * toasts, modal de confirmação, formatação de moeda/data e o
 * comportamento do menu mobile (hambúrguer).
 * ------------------------------------------------------------------
 */

/* ---------------------------- TOASTS ---------------------------- */

function garantirToastContainer() {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  return container;
}

/**
 * Mostra um toast temporário no canto da tela.
 * @param {string} mensagem
 * @param {'sucesso'|'erro'|'info'|'aviso'} tipo
 */
function mostrarToast(mensagem, tipo = 'sucesso') {
  const container = garantirToastContainer();

  const icones = {
    sucesso: 'fa-circle-check',
    erro: 'fa-circle-xmark',
    info: 'fa-circle-info',
    aviso: 'fa-triangle-exclamation'
  };

  const toast = document.createElement('div');
  toast.className = `toast toast--${tipo}`;
  toast.innerHTML = `
    <i class="fa-solid ${icones[tipo] || icones.info}"></i>
    <span>${mensagem}</span>
  `;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('toast--visivel'));

  setTimeout(() => {
    toast.classList.remove('toast--visivel');
    setTimeout(() => toast.remove(), 300);
  }, 3800);
}

/* ------------------------ MODAL DE CONFIRMAÇÃO ------------------------ */

/**
 * Exibe um modal de confirmação e retorna uma Promise<boolean>.
 * @param {string} titulo
 * @param {string} mensagem
 * @param {string} textoConfirmar
 */
function confirmarAcao(titulo, mensagem, textoConfirmar = 'Confirmar') {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal modal--confirmacao" role="dialog" aria-modal="true">
        <div class="modal__icone modal__icone--aviso"><i class="fa-solid fa-triangle-exclamation"></i></div>
        <h3>${titulo}</h3>
        <p>${mensagem}</p>
        <div class="modal__acoes">
          <button type="button" class="btn btn--ghost" data-acao="cancelar">Cancelar</button>
          <button type="button" class="btn btn--perigo" data-acao="confirmar">${textoConfirmar}</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('modal-overlay--visivel'));

    const fechar = (resultado) => {
      overlay.classList.remove('modal-overlay--visivel');
      setTimeout(() => overlay.remove(), 200);
      resolve(resultado);
    };

    overlay.querySelector('[data-acao="cancelar"]').addEventListener('click', () => fechar(false));
    overlay.querySelector('[data-acao="confirmar"]').addEventListener('click', () => fechar(true));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) fechar(false); });
  });
}

/* ------------------------------ FORMATAÇÃO ------------------------------ */

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarDataBR(dataISO) {
  if (!dataISO) return '—';
  const [ano, mes, dia] = dataISO.split('-');
  return `${dia}/${mes}/${ano}`;
}

function nomeDoDia(dataISO) {
  const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const data = new Date(dataISO + 'T00:00:00');
  return dias[data.getDay()];
}

function iniciaisDoNome(nome = '') {
  const partes = nome.trim().split(' ').filter(Boolean);
  if (!partes.length) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

/* ------------------------------ BADGES DE STATUS ------------------------------ */

const ROTULOS_STATUS = {
  confirmado: 'Confirmado',
  pendente: 'Pendente',
  cancelado: 'Cancelado',
  concluido: 'Concluído',
  ativo: 'Ativo',
  inativo: 'Inativo'
};

/** Retorna o HTML de um badge colorido para o status informado */
function htmlBadgeStatus(status) {
  const rotulo = ROTULOS_STATUS[status] || status;
  return `<span class="badge badge--${status}">${rotulo}</span>`;
}

/* --------------------------- MENU MOBILE (CLIENTE) --------------------------- */

function iniciarMenuMobile() {
  const botao = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  if (!botao || !menu) return;

  botao.addEventListener('click', () => {
    const aberto = menu.classList.toggle('menu--aberto');
    botao.classList.toggle('menu-toggle--ativo', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
    document.body.classList.toggle('sem-scroll', aberto);
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menu.classList.remove('menu--aberto');
      botao.classList.remove('menu-toggle--ativo');
      document.body.classList.remove('sem-scroll');
    });
  });
}

document.addEventListener('DOMContentLoaded', iniciarMenuMobile);
