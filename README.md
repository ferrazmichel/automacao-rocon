# Automação Rocon - Sorveteria & Açaiteria

Sistema completo para sorveteria/açaiteria com:
- 🍦 **Site de pedidos** - Clientes montam seus pedidos online
- 📋 **Painel administrativo** - Gestão de pedidos, cardápio e preços
- 💬 **Chatbot WhatsApp** - Atendimento automático

## Como rodar

### 1. Instalar dependências
```bash
npm install
```

### 2. Iniciar o servidor web
```bash
npm run dev
```

O servidor iniciará em `http://localhost:3000`:
- **Loja do cliente**: http://localhost:3000
- **Painel admin**: http://localhost:3000/admin

### 3. Iniciar o bot do WhatsApp (em outro terminal)
```bash
npm run bot
```
Escaneie o QR Code que aparecerá no terminal com seu WhatsApp.

## Estrutura do Projeto

```
automacao_rocon/
├── server/                  # Backend (Express + SQLite)
│   ├── index.js             # Servidor principal
│   ├── database.js          # Configuração do banco de dados
│   └── routes/
│       ├── products.js      # API de produtos
│       ├── orders.js        # API de pedidos
│       └── categories.js    # API de categorias
├── public/                  # Frontend
│   ├── index.html           # Loja do cliente
│   ├── css/style.css        # Estilos da loja
│   ├── js/app.js            # Lógica da loja
│   └── admin/               # Painel administrativo
│       ├── index.html
│       ├── css/admin.css
│       └── js/admin.js
├── whatsapp-bot/            # Bot do WhatsApp
│   ├── index.js
│   └── messages.js
└── data/                    # Banco de dados SQLite (gerado automaticamente)
```

## Fluxo do WhatsApp Bot

1. Cliente envia mensagem → Bot responde com menu
2. Opção 1: Fazer pedido → Envia link do site
3. Opção 2: Pedido em andamento → Solicita número do pedido
4. Opção 3: Falar com atendente → Sinaliza para atendimento humano
