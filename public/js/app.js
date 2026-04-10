// ==================== STATE ====================
let products = [];
let categories = [];
let toppings = [];
let settings = {};
let cart = JSON.parse(localStorage.getItem('rocon_cart') || '[]');
let currentProduct = null;
let modalQty = 1;

const API = '';

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([loadSettings(), loadCategories(), loadProducts(), loadToppings()]);
  renderFeatured();
  renderMenu();
  renderCategoriesNav();
  updateCartUI();
  applySettings();

  // Phone mask
  const phoneInput = document.getElementById('customerPhone');
  if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
      let v = e.target.value.replace(/\D/g, '');
      if (v.length > 11) v = v.slice(0, 11);
      if (v.length > 6) v = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
      else if (v.length > 2) v = `(${v.slice(0,2)}) ${v.slice(2)}`;
      e.target.value = v;
    });
  }

  // Payment method toggle
  document.querySelectorAll('input[name="payment"]').forEach(r => {
    r.addEventListener('change', () => {
      document.getElementById('changeGroup').style.display =
        r.value === 'dinheiro' ? 'block' : 'none';
    });
  });
});

// ==================== API CALLS ====================
async function loadSettings() {
  try {
    const res = await fetch(`${API}/api/settings`);
    settings = await res.json();
  } catch (e) { console.error('Erro ao carregar settings:', e); }
}

async function loadCategories() {
  try {
    const res = await fetch(`${API}/api/categories`);
    categories = await res.json();
  } catch (e) { console.error('Erro ao carregar categorias:', e); }
}

async function loadProducts() {
  try {
    const res = await fetch(`${API}/api/products`);
    products = await res.json();
  } catch (e) { console.error('Erro ao carregar produtos:', e); }
}

async function loadToppings() {
  try {
    const res = await fetch(`${API}/api/toppings`);
    toppings = await res.json();
  } catch (e) { console.error('Erro ao carregar toppings:', e); }
}

// ==================== APPLY SETTINGS ====================
function applySettings() {
  const statusEl = document.getElementById('storeStatus');
  const hoursEl = document.getElementById('storeHours');
  const whatsLink = document.getElementById('whatsappLink');

  if (settings.store_open === '0') {
    statusEl.innerHTML = '<i class="fas fa-circle"></i> Fechado';
    statusEl.classList.add('closed');
  }
  if (settings.opening_hours) {
    hoursEl.innerHTML = `<i class="far fa-clock"></i> ${settings.opening_hours}`;
  }
  if (settings.whatsapp_number) {
    whatsLink.href = `https://wa.me/${settings.whatsapp_number}`;
  }
}

// ==================== RENDER FEATURED ====================
function renderFeatured() {
  const grid = document.getElementById('featuredGrid');
  const featured = products.filter(p => p.featured);
  if (featured.length === 0) {
    document.getElementById('destaques').style.display = 'none';
    return;
  }

  grid.innerHTML = featured.map(p => `
    <div class="featured-card">
      <div class="featured-card-img">${p.category_icon || '🍦'}</div>
      <div class="featured-card-body">
        <span class="category-badge">${p.category_name}</span>
        <h3>${escapeHtml(p.name)}</h3>
        <p style="font-size:0.85rem;color:var(--gray-500);margin-bottom:8px">${escapeHtml(p.description || '')}</p>
        <span class="price">${formatCurrency(p.price)}</span>
        <button class="btn btn-primary btn-sm" onclick="openToppingsModal(${p.id})">
          <i class="fas fa-cart-plus"></i> Adicionar
        </button>
      </div>
    </div>
  `).join('');
}

// ==================== RENDER CATEGORIES NAV ====================
function renderCategoriesNav() {
  const list = document.getElementById('categoriesList');
  list.innerHTML = categories.map(c => `
    <button class="cat-btn" data-cat="${c.id}" onclick="scrollToCategory(${c.id})">
      ${c.icon || '🍦'} ${escapeHtml(c.name)}
    </button>
  `).join('');
}

function scrollToCategory(catId) {
  const el = document.getElementById(`cat-${catId}`);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.cat-btn[data-cat="${catId}"]`)?.classList.add('active');
  }
}

// ==================== RENDER MENU ====================
function renderMenu() {
  const content = document.getElementById('menuContent');
  const grouped = {};

  for (const p of products) {
    if (!grouped[p.category_id]) {
      grouped[p.category_id] = {
        name: p.category_name,
        icon: p.category_icon,
        products: []
      };
    }
    grouped[p.category_id].products.push(p);
  }

  content.innerHTML = Object.entries(grouped).map(([catId, cat]) => `
    <div class="menu-category" id="cat-${catId}">
      <h3 class="menu-category-title">${cat.icon || '🍦'} ${escapeHtml(cat.name)}</h3>
      <div class="menu-grid">
        ${cat.products.map(p => `
          <div class="menu-item">
            <div class="menu-item-icon">${cat.icon || '🍦'}</div>
            <div class="menu-item-info">
              <h4>${escapeHtml(p.name)}</h4>
              <p>${escapeHtml(p.description || '')}</p>
              <div class="menu-item-bottom">
                <span class="menu-item-price">${formatCurrency(p.price)}</span>
                <button class="btn-add" onclick="openToppingsModal(${p.id})" title="Adicionar">
                  <i class="fas fa-plus"></i>
                </button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

// ==================== TOPPINGS MODAL ====================
function openToppingsModal(productId) {
  currentProduct = products.find(p => p.id === productId);
  if (!currentProduct) return;

  modalQty = 1;
  document.getElementById('modalQty').textContent = 1;
  document.getElementById('itemNotes').value = '';

  document.getElementById('toppingsTitle').textContent = currentProduct.name;
  document.getElementById('toppingsProductDetail').innerHTML = `
    <h4>${escapeHtml(currentProduct.name)}</h4>
    <p>${escapeHtml(currentProduct.description || '')}</p>
    <span class="price">${formatCurrency(currentProduct.price)}</span>
  `;

  const list = document.getElementById('toppingsList');
  list.innerHTML = toppings.map(t => `
    <label class="topping-item" onclick="this.classList.toggle('selected')">
      <input type="checkbox" value="${t.id}" data-name="${escapeAttr(t.name)}" data-price="${t.price}">
      <span class="topping-name">${escapeHtml(t.name)}</span>
      <span class="topping-price">+ ${formatCurrency(t.price)}</span>
    </label>
  `).join('');

  list.querySelectorAll('input').forEach(cb => {
    cb.addEventListener('change', updateModalTotal);
  });

  updateModalTotal();
  document.getElementById('toppingsModal').classList.add('open');
}

function closeToppingsModal() {
  document.getElementById('toppingsModal').classList.remove('open');
  currentProduct = null;
}

function changeModalQty(delta) {
  modalQty = Math.max(1, modalQty + delta);
  document.getElementById('modalQty').textContent = modalQty;
  updateModalTotal();
}

function updateModalTotal() {
  if (!currentProduct) return;
  let total = currentProduct.price;
  document.querySelectorAll('#toppingsList input:checked').forEach(cb => {
    total += parseFloat(cb.dataset.price);
  });
  total *= modalQty;
  document.getElementById('modalTotal').textContent = formatCurrency(total);
}

function confirmAddToCart() {
  if (!currentProduct) return;

  const selectedToppings = [];
  document.querySelectorAll('#toppingsList input:checked').forEach(cb => {
    selectedToppings.push({
      id: parseInt(cb.value),
      name: cb.dataset.name,
      price: parseFloat(cb.dataset.price)
    });
  });

  const notes = document.getElementById('itemNotes').value.trim();

  const cartItem = {
    cartId: Date.now() + Math.random(),
    product_id: currentProduct.id,
    product_name: currentProduct.name,
    unit_price: currentProduct.price,
    quantity: modalQty,
    toppings: selectedToppings,
    notes: notes,
    category_icon: currentProduct.category_icon || '🍦'
  };

  cart.push(cartItem);
  saveCart();
  updateCartUI();
  closeToppingsModal();

  // Animate cart button
  const btn = document.getElementById('cartFloat');
  btn.classList.add('pop');
  setTimeout(() => btn.classList.remove('pop'), 300);
}

// ==================== CART ====================
function saveCart() {
  localStorage.setItem('rocon_cart', JSON.stringify(cart));
}

function openCart() {
  document.getElementById('cartOverlay').classList.add('open');
  document.getElementById('cartSidebar').classList.add('open');
}

function closeCart() {
  document.getElementById('cartOverlay').classList.remove('open');
  document.getElementById('cartSidebar').classList.remove('open');
}

function clearCart() {
  if (confirm('Limpar todo o carrinho?')) {
    cart = [];
    saveCart();
    updateCartUI();
  }
}

function removeCartItem(cartId) {
  cart = cart.filter(i => i.cartId !== cartId);
  saveCart();
  updateCartUI();
}

function changeCartQty(cartId, delta) {
  const item = cart.find(i => i.cartId === cartId);
  if (!item) return;
  item.quantity = Math.max(1, item.quantity + delta);
  saveCart();
  updateCartUI();
}

function getItemTotal(item) {
  let total = item.unit_price;
  if (item.toppings) {
    for (const t of item.toppings) total += t.price;
  }
  return total * item.quantity;
}

function getCartSubtotal() {
  return cart.reduce((sum, item) => sum + getItemTotal(item), 0);
}

function getDeliveryFee() {
  return parseFloat(settings.delivery_fee || '5');
}

function updateCartUI() {
  const count = cart.reduce((sum, i) => sum + i.quantity, 0);
  document.getElementById('cartCount').textContent = count;
  document.getElementById('cartCount').style.display = count > 0 ? 'flex' : 'none';

  const itemsEl = document.getElementById('cartItems');
  const emptyEl = document.getElementById('cartEmpty');
  const footerEl = document.getElementById('cartFooter');

  if (cart.length === 0) {
    emptyEl.style.display = 'block';
    footerEl.style.display = 'none';
    itemsEl.innerHTML = '';
    itemsEl.appendChild(emptyEl);
    return;
  }

  emptyEl.style.display = 'none';
  footerEl.style.display = 'block';

  itemsEl.innerHTML = cart.map(item => {
    const toppingsStr = item.toppings?.length
      ? item.toppings.map(t => t.name).join(', ')
      : '';

    return `
      <div class="cart-item">
        <div style="font-size:1.5rem">${item.category_icon || '🍦'}</div>
        <div class="cart-item-info">
          <h4>${escapeHtml(item.product_name)}</h4>
          ${toppingsStr ? `<div class="cart-item-toppings">+ ${escapeHtml(toppingsStr)}</div>` : ''}
          ${item.notes ? `<div class="cart-item-toppings"><em>${escapeHtml(item.notes)}</em></div>` : ''}
          <div class="cart-item-price">${formatCurrency(getItemTotal(item))}</div>
          <div class="cart-item-actions">
            <button class="qty-minus" onclick="changeCartQty(${item.cartId}, -1)"><i class="fas fa-minus"></i></button>
            <span>${item.quantity}</span>
            <button class="qty-plus" onclick="changeCartQty(${item.cartId}, 1)"><i class="fas fa-plus"></i></button>
          </div>
        </div>
        <button class="cart-item-remove" onclick="removeCartItem(${item.cartId})" title="Remover">
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>
    `;
  }).join('');

  const subtotal = getCartSubtotal();
  const delivery = getDeliveryFee();
  document.getElementById('cartSubtotal').textContent = formatCurrency(subtotal);
  document.getElementById('cartDelivery').textContent = formatCurrency(delivery);
  document.getElementById('cartTotal').textContent = formatCurrency(subtotal + delivery);
}

// ==================== CHECKOUT ====================
function openCheckout() {
  if (cart.length === 0) return;
  closeCart();

  const subtotal = getCartSubtotal();
  const delivery = getDeliveryFee();

  document.getElementById('checkoutSummary').innerHTML = cart.map(item => {
    const toppingsStr = item.toppings?.length
      ? ` + ${item.toppings.map(t => t.name).join(', ')}`
      : '';
    return `
      <div class="summary-item">
        <span>${item.quantity}x ${escapeHtml(item.product_name)}${escapeHtml(toppingsStr)}</span>
        <span>${formatCurrency(getItemTotal(item))}</span>
      </div>
    `;
  }).join('');

  document.getElementById('checkoutSubtotal').textContent = formatCurrency(subtotal);
  document.getElementById('checkoutDelivery').textContent = formatCurrency(delivery);
  document.getElementById('checkoutTotal').textContent = formatCurrency(subtotal + delivery);

  document.getElementById('checkoutModal').classList.add('open');
}

function closeCheckout() {
  document.getElementById('checkoutModal').classList.remove('open');
}

async function submitOrder(e) {
  e.preventDefault();

  const btn = document.getElementById('submitOrderBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';

  const paymentEl = document.querySelector('input[name="payment"]:checked');
  if (!paymentEl) {
    alert('Selecione a forma de pagamento');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-paper-plane"></i> Enviar Pedido';
    return;
  }

  const orderData = {
    customer_name: document.getElementById('customerName').value.trim(),
    customer_phone: document.getElementById('customerPhone').value.trim(),
    customer_address: document.getElementById('customerAddress').value.trim(),
    customer_complement: document.getElementById('customerComplement').value.trim(),
    customer_reference: document.getElementById('customerReference').value.trim(),
    payment_method: paymentEl.value,
    change_for: document.getElementById('changeFor').value || null,
    delivery_fee: getDeliveryFee(),
    items: cart.map(item => ({
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      toppings: item.toppings?.length ? JSON.stringify(item.toppings) : null,
      notes: item.notes || ''
    }))
  };

  try {
    const res = await fetch(`${API}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Erro ao enviar pedido');
    }

    const order = await res.json();

    // Clear cart
    cart = [];
    saveCart();
    updateCartUI();
    closeCheckout();

    // Show success
    document.getElementById('orderNumber').textContent = order.id;
    document.getElementById('successDetails').innerHTML = `
      <p><strong>Nome:</strong> ${escapeHtml(order.customer_name)}</p>
      <p><strong>Endereço:</strong> ${escapeHtml(order.customer_address)}</p>
      <p><strong>Total:</strong> ${formatCurrency(order.total)}</p>
      <p><strong>Pagamento:</strong> ${formatPayment(order.payment_method)}</p>
    `;
    document.getElementById('successModal').classList.add('open');

    // Reset form
    document.getElementById('checkoutForm').reset();

  } catch (err) {
    alert('Erro: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-paper-plane"></i> Enviar Pedido';
  }
}

function closeSuccessModal() {
  document.getElementById('successModal').classList.remove('open');
}

// ==================== UTILS ====================
function formatCurrency(value) {
  return 'R$ ' + Number(value).toFixed(2).replace('.', ',');
}

function formatPayment(method) {
  const map = {
    pix: 'Pix',
    cartao_credito: 'Cartão de Crédito',
    cartao_debito: 'Cartão de Débito',
    dinheiro: 'Dinheiro'
  };
  return map[method] || method;
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function escapeAttr(str) {
  if (!str) return '';
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
