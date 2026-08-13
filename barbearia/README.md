# Kaprícho Barbearia — Sistema Web

Sistema completo de barbearia com área do cliente (site + agendamento) e
painel administrativo (dashboard, agendamentos, clientes, colaboradores,
serviços, horários e configurações).

Feito em **HTML5 + CSS3 + JavaScript puro**, sem frameworks, com os dados
persistidos no **localStorage** do navegador.

## Estrutura de pastas

```
barbearia/
├── index.html                 → Site da barbearia (home + serviços)
├── pages/
│   ├── agendamento.html       → Fluxo de agendamento do cliente (6 etapas)
│   ├── login.html             → Login administrativo
│   ├── painel.html            → Dashboard
│   ├── clientes.html          → Gestão de clientes
│   ├── colaboradores.html     → Gestão de colaboradores
│   ├── servicos.html          → Gestão de serviços
│   ├── agendamentos.html      → Gestão de agendamentos (lista + calendário)
│   ├── horarios.html          → Configuração de horários de funcionamento
│   └── configuracoes.html     → Configurações gerais
├── css/
│   ├── style.css               → Base: tokens de design, botões, modais, toasts
│   ├── cliente.css             → Site + fluxo de agendamento
│   └── admin.css                → Painel administrativo
├── js/
│   ├── storage.js               → Camada de dados (localStorage) + seed
│   ├── app.js                    → Utilitários: toasts, modal de confirmação, formatação
│   ├── agendamento.js            → Lógica do fluxo de agendamento do cliente
│   ├── admin.js                  → Autenticação, sidebar responsiva, logout
│   ├── login.js                  → Tela de login
│   ├── dashboard.js               → KPIs e próximos agendamentos
│   ├── clientes.js / colaboradores.js / servicos.js / agendamentos.js / horarios.js / configuracoes.js
└── assets/
    ├── img/
    └── icons/
```

## Como executar no VS Code

1. **Crie a pasta do projeto** no seu computador (ex: `kapricho-barbearia`) e
   extraia todos os arquivos deste pacote dentro dela, mantendo a estrutura
   de pastas acima.
2. **Abra a pasta no VS Code**: `File > Open Folder...` e selecione
   `kapricho-barbearia`.
3. **Instale a extensão "Live Server"** (autor: Ritwick Dey) pela aba de
   Extensões do VS Code (ícone de quadrados na barra lateral, busque por
   "Live Server").
4. Com a extensão instalada, clique com o botão direito em `index.html` e
   selecione **"Open with Live Server"**. O site abrirá automaticamente no
   navegador (geralmente em `http://127.0.0.1:5500`).
5. Para acessar o painel administrativo, clique em **"Acesso administrativo"**
   no rodapé do site, ou abra diretamente `pages/login.html` pelo Live Server.

### Login de teste

```
E-mail: admin@kapricho.com
Senha:  123456
```

## Bibliotecas externas usadas (via CDN, já incluídas no `<head>` de cada página)

- **Font Awesome 6** — ícones (`cdnjs.cloudflare.com/ajax/libs/font-awesome`)
- **Google Fonts** — Playfair Display (títulos) + Inter (texto) + JetBrains Mono

Nenhuma instalação via `npm`/`yarn` é necessária — o projeto roda 100% no
navegador.

## Dados de demonstração

Na primeira vez que o `index.html` (ou qualquer página) é aberto, o arquivo
`js/storage.js` popula o localStorage automaticamente com:

- 8 serviços (Corte de Cabelo, Alinha Barba, Corte + Barba, Sobrancelha,
  Alisamento, Corte + Luzes, Corte + Platinado, Hidratação)
- 3 colaboradores (Willian, Alison, João)
- 4 clientes (Carlos Silva, João Santos, Marcos Oliveira, Pedro Souza)
- 6 agendamentos de exemplo em diferentes status
- Horários de funcionamento padrão (Seg a Sáb)
- 1 usuário administrador

Para reiniciar os dados de teste, use **Configurações → Zona de risco →
Limpar dados** no painel administrativo, ou limpe manualmente o localStorage
do navegador para o domínio do projeto.

## Evolução futura

A camada `js/storage.js` foi isolada propositalmente: hoje ela lê e escreve
no `localStorage`, mas todas as telas consomem apenas as funções do objeto
`KaprichoDB` (`get`, `add`, `update`, `remove`, `findById`). Quando o projeto
migrar para um back-end real (Node + MySQL, PHP, Firebase etc.), basta
reescrever essas funções para chamar uma API REST — o restante do sistema
não precisa ser alterado.
