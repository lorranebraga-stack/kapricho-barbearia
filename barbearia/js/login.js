/**
 * login.js
 * ------------------------------------------------------------------
 * Autenticação simples contra os usuários salvos no localStorage.
 * Em uma versão futura conectada a back-end, a função autenticar()
 * seria trocada por uma chamada fetch() para uma API de login.
 * ------------------------------------------------------------------
 */

document.addEventListener('DOMContentLoaded', () => {
  // Se já existe sessão ativa, vai direto para o painel
  if (localStorage.getItem(DB_KEYS.SESSAO)) {
    window.location.href = 'painel.html';
    return;
  }

  const form = document.getElementById('form-login');
  const campoEmail = document.getElementById('campo-email-login');
  const campoSenha = document.getElementById('campo-senha-login');
  const botaoAlternarSenha = document.getElementById('alternar-senha');

  botaoAlternarSenha.addEventListener('click', () => {
    const oculto = campoSenha.type === 'password';
    campoSenha.type = oculto ? 'text' : 'password';
    botaoAlternarSenha.innerHTML = oculto ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
  });

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();

    [campoEmail, campoSenha].forEach((campo) => campo.closest('.campo').classList.remove('campo--erro'));

    const email = campoEmail.value.trim().toLowerCase();
    const senha = campoSenha.value;

    let valido = true;
    if (!email.includes('@')) { campoEmail.closest('.campo').classList.add('campo--erro'); valido = false; }
    if (!senha) { campoSenha.closest('.campo').classList.add('campo--erro'); valido = false; }
    if (!valido) return;

    const botao = document.getElementById('btn-entrar');
    botao.disabled = true;
    botao.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Entrando...';

    setTimeout(() => {
      const usuarios = KaprichoDB.get(DB_KEYS.USUARIOS);
      const usuario = usuarios.find((u) => u.email.toLowerCase() === email && u.senha === senha);

      if (!usuario) {
        mostrarToast('E-mail ou senha incorretos. Tente novamente.', 'erro');
        botao.disabled = false;
        botao.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Entrar';
        return;
      }

      localStorage.setItem(DB_KEYS.SESSAO, JSON.stringify({ id: usuario.id, nome: usuario.nome, email: usuario.email, cargo: usuario.cargo }));
      mostrarToast(`Bem-vindo, ${usuario.nome.split(' ')[0]}!`, 'sucesso');
      setTimeout(() => { window.location.href = 'painel.html'; }, 500);
    }, 500);
  });
});
