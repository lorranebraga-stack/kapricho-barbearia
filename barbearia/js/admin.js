/**
 * admin.js
 * ------------------------------------------------------------------
 * Comportamento compartilhado por TODAS as páginas do painel admin:
 * proteção de rota (auth guard), menu lateral responsivo, destaque do
 * link ativo, dados do usuário logado e logout.
 * ------------------------------------------------------------------
 */

(function protegerRota() {
  const sessao = localStorage.getItem(DB_KEYS.SESSAO);
  if (!sessao) {
    window.location.href = 'login.html';
  }
})();

document.addEventListener('DOMContentLoaded', () => {
  const sessao = JSON.parse(localStorage.getItem(DB_KEYS.SESSAO) || 'null');
  if (!sessao) return;

  // Preenche os dados do usuário logado na sidebar / topbar
  document.querySelectorAll('[data-usuario-nome]').forEach((el) => (el.textContent = sessao.nome));
  document.querySelectorAll('[data-usuario-cargo]').forEach((el) => (el.textContent = sessao.cargo || 'Administrador'));
  document.querySelectorAll('[data-usuario-iniciais]').forEach((el) => (el.textContent = iniciaisDoNome(sessao.nome)));

  // Destaca o link do menu correspondente à página atual
  const paginaAtual = window.location.pathname.split('/').pop();
  document.querySelectorAll('.sidebar__link').forEach((link) => {
    const alvo = link.getAttribute('href');
    link.classList.toggle('sidebar__link--ativo', alvo === paginaAtual);
  });

  // ---- Menu lateral responsivo (mobile) ----
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  const botaoAbrir = document.querySelector('[data-abrir-sidebar]');
  const botaoFechar = document.querySelector('[data-fechar-sidebar]');

  const abrirSidebar = () => { sidebar.classList.add('sidebar--aberta'); overlay.classList.add('sidebar-overlay--ativo'); };
  const fecharSidebar = () => { sidebar.classList.remove('sidebar--aberta'); overlay.classList.remove('sidebar-overlay--ativo'); };

  botaoAbrir?.addEventListener('click', abrirSidebar);
  botaoFechar?.addEventListener('click', fecharSidebar);
  overlay?.addEventListener('click', fecharSidebar);

  // ---- Logout ----
  document.querySelectorAll('[data-logout]').forEach((botao) => {
    botao.addEventListener('click', async () => {
      const confirmado = await confirmarAcao('Sair do sistema', 'Tem certeza que deseja encerrar sua sessão administrativa?', 'Sair');
      if (!confirmado) return;
      localStorage.removeItem(DB_KEYS.SESSAO);
      window.location.href = 'login.html';
    });
  });
});
