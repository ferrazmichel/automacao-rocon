const MENU_PRINCIPAL = `🍦 *Sorveteria Rocon* - Olá! Bem-vindo(a)!

Como posso te ajudar? Digite o *número* da opção desejada:

*1* - 🛒 Fazer um pedido
*2* - 📦 Consultar pedido em andamento
*3* - 👤 Falar com um atendente`;

const FAZER_PEDIDO = (siteUrl) => `🛒 *Fazer Pedido*

Para montar seu pedido com todos os nossos sabores e opções, acesse nosso cardápio online:

👉 ${siteUrl}

Lá você pode escolher seus itens favoritos, adicionar complementos e finalizar o pedido com entrega! 🚀

Se precisar de ajuda, é só digitar *menu* pra voltar ao início.`;

const CONSULTAR_PEDIDO = `📦 *Consultar Pedido*

Por favor, digite o *número do seu pedido* (ex: 123) para eu verificar o status.

Se não sabe o número, envie seu *telefone com DDD* que eu procuro pra você.

Ou digite *menu* para voltar.`;

const FALAR_ATENDENTE = `👤 *Atendimento Humano*

Estou encaminhando você para um de nossos atendentes. Aguarde um momento, por favor! 🙏

Em breve alguém da equipe vai te responder.

⏰ Nosso horário de atendimento: 10h às 22h`;

const OPCAO_INVALIDA = `❌ Desculpe, não entendi sua mensagem.

Digite *menu* para ver as opções disponíveis.`;

const STATUS_MAP = {
  pending: '⏳ Pendente - Aguardando confirmação',
  confirmed: '✅ Confirmado - Em breve começamos a preparar',
  preparing: '👨‍🍳 Preparando - Seu pedido está sendo preparado',
  delivering: '🛵 A caminho - Saiu para entrega!',
  delivered: '✅ Entregue - Pedido finalizado',
  cancelled: '❌ Cancelado'
};

function formatOrderStatus(order) {
  const status = STATUS_MAP[order.status] || order.status;
  return `📦 *Pedido #${order.id}*
${status}

🍦 Itens: ${order.items?.map(i => `${i.quantity}x ${i.product_name}`).join(', ') || 'Consulte no site'}
💰 Total: R$ ${Number(order.total).toFixed(2).replace('.', ',')}
📍 Endereço: ${order.customer_address}

Atualizado em: ${new Date(order.updated_at + 'Z').toLocaleString('pt-BR')}`;
}

function formatNoOrders() {
  return `🔍 Não encontrei pedidos em andamento com esses dados.

Verifique o número do pedido ou telefone e tente novamente.
Ou digite *menu* para voltar ao início.`;
}

module.exports = {
  MENU_PRINCIPAL,
  FAZER_PEDIDO,
  CONSULTAR_PEDIDO,
  FALAR_ATENDENTE,
  OPCAO_INVALIDA,
  STATUS_MAP,
  formatOrderStatus,
  formatNoOrders
};
