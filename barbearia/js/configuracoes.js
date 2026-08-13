/**
 * configuracoes.js
 * Tela de configurações gerais da barbearia e área de risco
 * (limpeza total dos dados salvos no localStorage).
 */

document.addEventListener('DOMContentLoaded', () => {
  const config = KaprichoDB.get(DB_KEYS.CONFIGURACOES) || {};
  const form = document.getElementById('form-configuracoes');

  Object.keys(config).forEach((chave) => {
    const campo = form.elements[chave];
    if (campo) campo.value = config[chave];
  });

  const sessao = JSON.parse(localStorage.getItem(DB_KEYS.SESSAO) || 'null');
  if (sessao) {
    document.getElementById('config-usuario-nome').value = sessao.nome;
    document.getElementById('config-usuario-email').value = sessao.email;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(form).entries());
    KaprichoDB.set(DB_KEYS.CONFIGURACOES, { ...config, ...dados });
    mostrarToast('Configurações salvas com sucesso!', 'sucesso');
  });

  document.getElementById('btn-limpar-dados').addEventListener('click', async () => {
    const confirmado = await confirmarAcao(
      'Limpar todos os dados',
      'Isso removerá permanentemente todos os clientes, agendamentos, colaboradores e serviços cadastrados. Deseja continuar?',
      'Limpar tudo'
    );
    if (!confirmado) return;
    KaprichoDB.clearAll();
    mostrarToast('Todos os dados foram removidos. Você será redirecionado.', 'aviso');
    setTimeout(() => { window.location.href = 'login.html'; }, 1500);
  });
});
