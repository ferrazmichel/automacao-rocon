const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const {
  MENU_PRINCIPAL, FAZER_PEDIDO, CONSULTAR_PEDIDO,
  FALAR_ATENDENTE, OPCAO_INVALIDA,
  formatOrderStatus, formatNoOrders
} = require('./messages');

// ==================== CONFIG ====================
const API_URL = process.env.API_URL || 'http://localhost:3000';

// Track user conversation state
const userStates = new Map();

// ==================== CLIENT ====================
const client = new Client({
  authStrategy: new LocalAuth({ dataPath: '.wwebjs_auth' }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  }
});

client.on('qr', (qr) => {
  console.log('\n📱 Escaneie o QR Code abaixo com seu WhatsApp:\n');
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
  console.log('\n✅ Bot do WhatsApp conectado e pronto!');
  console.log('💬 Aguardando mensagens...\n');
});

client.on('authenticated', () => {
  console.log('🔐 Autenticado com sucesso!');
});

client.on('auth_failure', (msg) => {
  console.error('❌ Falha na autenticação:', msg);
});

client.on('disconnected', (reason) => {
  console.log('🔌 Desconectado:', reason);
});

// ==================== MESSAGE HANDLER ====================
client.on('message', async (msg) => {
  // Ignore group messages and status broadcasts
  if (msg.from.includes('@g.us') || msg.from === 'status@broadcast') return;

  const text = msg.body.trim().toLowerCase();
  const userId = msg.from;

  // Get user's current state
  const state = userStates.get(userId) || 'menu';

  try {
    // "menu" or "inicio" always resets to main menu
    if (text === 'menu' || text === 'inicio' || text === 'início' || text === 'oi' || text === 'olá' || text === 'ola' || text === 'hi' || text === 'hello') {
      userStates.set(userId, 'menu');
      await msg.reply(MENU_PRINCIPAL);
      return;
    }

    // Handle based on state
    switch (state) {
      case 'menu':
        await handleMenu(msg, text, userId);
        break;
      case 'awaiting_order_query':
        await handleOrderQuery(msg, text, userId);
        break;
      default:
        userStates.set(userId, 'menu');
        await msg.reply(MENU_PRINCIPAL);
    }
  } catch (error) {
    console.error('Erro ao processar mensagem:', error);
    await msg.reply('⚠️ Ocorreu um erro. Digite *menu* para recomeçar.');
  }
});

// ==================== HANDLERS ====================
async function handleMenu(msg, text, userId) {
  switch (text) {
    case '1': {
      // Fetch site URL from settings
      let siteUrl = API_URL;
      try {
        const res = await fetch(`${API_URL}/api/settings`);
        const settings = await res.json();
        if (settings.site_url) siteUrl = settings.site_url;
      } catch (e) { /* use default */ }
      await msg.reply(FAZER_PEDIDO(siteUrl));
      break;
    }
    case '2':
      userStates.set(userId, 'awaiting_order_query');
      await msg.reply(CONSULTAR_PEDIDO);
      break;
    case '3':
      userStates.set(userId, 'menu');
      await msg.reply(FALAR_ATENDENTE);
      // Here you could notify the admin/attendant
      console.log(`👤 Atendimento solicitado por: ${msg.from}`);
      break;
    default:
      // First message from user - show menu
      userStates.set(userId, 'menu');
      await msg.reply(MENU_PRINCIPAL);
  }
}

async function handleOrderQuery(msg, text, userId) {
  // Check if it's an order number or phone
  const isOrderNumber = /^\d{1,10}$/.test(text);
  const isPhone = /^\d{10,11}$/.test(text.replace(/\D/g, ''));

  try {
    let orders = [];

    if (isOrderNumber && text.length <= 6) {
      // Search by order ID
      const res = await fetch(`${API_URL}/api/orders/${text}`);
      if (res.ok) {
        const order = await res.json();
        orders = [order];
      }
    } else if (isPhone || text.replace(/\D/g, '').length >= 10) {
      // Search by phone
      const phone = text.replace(/\D/g, '');
      const res = await fetch(`${API_URL}/api/orders/track/${phone}`);
      if (res.ok) {
        orders = await res.json();
      }
    } else {
      await msg.reply('🤔 Não entendi. Envie o *número do pedido* ou seu *telefone com DDD*.\n\nOu digite *menu* para voltar.');
      return;
    }

    if (orders.length > 0) {
      for (const order of orders.slice(0, 3)) {
        await msg.reply(formatOrderStatus(order));
      }
      if (orders.length > 3) {
        await msg.reply(`... e mais ${orders.length - 3} pedido(s). Acesse o site para ver todos.`);
      }
    } else {
      await msg.reply(formatNoOrders());
    }
  } catch (error) {
    console.error('Erro ao buscar pedido:', error);
    await msg.reply('⚠️ Erro ao consultar pedido. Tente novamente ou digite *menu*.');
  }

  // Reset to menu after query
  userStates.set(userId, 'menu');
}

// ==================== START ====================
console.log('🤖 Iniciando Bot do WhatsApp - Sorveteria Rocon...');
console.log('   Certifique-se que o servidor web está rodando em', API_URL);
client.initialize();
