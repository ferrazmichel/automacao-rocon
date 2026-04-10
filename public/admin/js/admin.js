// ==================== STATE ====================
const API = '';
let allCategories = [];
let allProducts = [];
let allToppings = [];
let currentSettings = {};

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('todayDate').textContent =
    new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  loadDashboard();
  // Auto-refresh pending orders every 30s
  setInterval(loadDashboardStats, 30000);
});

// ==================== NAVIGATION ====================
function navigate(page, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${page}`).classList.remove('hidden');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');

  switch (page) {
    case 'dashboard': loadDashboard(); break;
    case 'orders': loadOrders(); break;
    case 'products': loadProducts(); break;
    case 'categories': loadCategories(); break;
    case 'toppings': loadToppings(); break;
    case 'settings': loadSettings(); break;
  }

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ==================== DASHBOARD ====================
async function loadDashboard() {
  await loadDashboardStats();
  await loadRecentOrders();
}

async function loadDashboardStats() {
  try {
    const res = await fetch(`${API}/api/orders/stats/today`);
    const stats = await res.json();
    document.getElementById('statOrders').textContent = stats.today_orders;
    document.getElementById('statRevenue').textContent = formatCurrency(stats.today_revenue);
    document.getElementById('statPending').textContent = stats.pending;
    document.getElementById('statDelivering').textContent = stats.delivering;

    const badge = document.getElementById('pendingBadge');
    if (stats.pending > 0) {
      badge.textContent = stats.pending;
      badge.style.display = 'inline';
    } else {
      badge.style.display = 'none';
    }
  } catch (e) { console.error(e); }
}

async function loadRecentOrders() {
  try {
    const res = await fetch(`${API}/api/orders`);
    const orders = await res.json();
    renderOrdersTable(orders.slice(0, 10), 'recentOrdersList');
  } catch (e) { console.error(e); }
}

// ==================== ORDERS ====================
async function loadOrders() {
  const status = document.getElementById('orderStatusFilter').value;
  const date = document.getElementById('orderDateFilter').value;

  let url = `${API}/api/orders?`;
  if (status !== 'all') url += `status=${status}&`;
  if (date) url += `date=${date}&`;

  try {
    const res = await fetch(url);
    const orders = await res.json();
    renderOrdersTable(orders, 'ordersList');
  } catch (e) { console.error(e); }
}

function renderOrdersTable(orders, containerId) {
  const container = document.getElementById(containerId);
  if (orders.length === 0) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-receipt"></i><p>Nenhum pedido encontrado</p></div>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>#</th><th>Cliente</th><th>Total</th>
          <th>Pagamento</th><th>Status</th><th>Data</th><th>Ações</th>
        </tr>
      </thead>
      <tbody>
        ${orders.map(o => `
          <tr>
            <td><strong>${o.id}</strong></td>
            <td>${escapeHtml(o.customer_name)}<br><small>${escapeHtml(o.customer_phone)}</small></td>
            <td><strong>${formatCurrency(o.total)}</strong></td>
            <td>${formatPayment(o.payment_method)}</td>
            <td><span class="status status-${o.status}">${formatStatus(o.status)}</span></td>
            <td><small>${formatDate(o.created_at)}</small></td>
            <td>
              <div class="actions">
                <button class="btn btn-sm btn-info" onclick="viewOrder(${o.id})" title="Ver"><i class="fas fa-eye"></i></button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function viewOrder(id) {
  try {
    const res = await fetch(`${API}/api/orders/${id}`);
    const order = await res.json();

    document.getElementById('detailOrderId').textContent = order.id;

    let toppingsHtml = '';
    const body = document.getElementById('orderDetailBody');
    body.innerHTML = `
      <div class="order-info">
        <p><strong>Cliente:</strong> ${escapeHtml(order.customer_name)}</p>
        <p><strong>Telefone:</strong> ${escapeHtml(order.customer_phone)}</p>
        <p><strong>Endereço:</strong> ${escapeHtml(order.customer_address)}</p>
        ${order.customer_complement ? `<p><strong>Complemento:</strong> ${escapeHtml(order.customer_complement)}</p>` : ''}
        ${order.customer_reference ? `<p><strong>Referência:</strong> ${escapeHtml(order.customer_reference)}</p>` : ''}
        <p><strong>Pagamento:</strong> ${formatPayment(order.payment_method)}</p>
        ${order.change_for ? `<p><strong>Troco para:</strong> ${formatCurrency(order.change_for)}</p>` : ''}
        ${order.notes ? `<p><strong>Obs:</strong> ${escapeHtml(order.notes)}</p>` : ''}
        <p><strong>Status:</strong> <span class="status status-${order.status}">${formatStatus(order.status)}</span></p>
        <p><strong>Data:</strong> ${formatDate(order.created_at)}</p>
      </div>
      <h4>Itens do Pedido</h4>
      <div class="order-items-list">
        ${order.items.map(item => {
          let itemToppings = '';
          if (item.toppings) {
            try {
              const t = JSON.parse(item.toppings);
              itemToppings = t.map(x => x.name).join(', ');
            } catch(e) {}
          }
          return `
            <div class="order-item-row">
              <span>${item.quantity}x ${escapeHtml(item.product_name)}${itemToppings ? ` <small>(${escapeHtml(itemToppings)})</small>` : ''}</span>
              <span>${formatCurrency(item.unit_price * item.quantity)}</span>
            </div>
          `;
        }).join('')}
      </div>
      <div class="order-totals">
        <div class="line"><span>Subtotal</span><span>${formatCurrency(order.subtotal)}</span></div>
        <div class="line"><span>Entrega</span><span>${formatCurrency(order.delivery_fee)}</span></div>
        <div class="line total"><span>Total</span><span>${formatCurrency(order.total)}</span></div>
      </div>
    `;

    const footer = document.getElementById('orderDetailFooter');
    const statusButtons = getStatusButtons(order);
    footer.innerHTML = statusButtons;

    document.getElementById('orderDetailModal').classList.add('open');
  } catch (e) { console.error(e); toast('Erro ao carregar pedido', 'error'); }
}

function getStatusButtons(order) {
  const flows = {
    pending: [
      { status: 'confirmed', label: 'Confirmar', class: 'btn-success', icon: 'fa-check' },
      { status: 'cancelled', label: 'Cancelar', class: 'btn-danger', icon: 'fa-times' }
    ],
    confirmed: [
      { status: 'preparing', label: 'Preparando', class: 'btn-info', icon: 'fa-blender' }
    ],
    preparing: [
      { status: 'delivering', label: 'Saiu p/ Entrega', class: 'btn-warning', icon: 'fa-motorcycle' }
    ],
    delivering: [
      { status: 'delivered', label: 'Entregue', class: 'btn-success', icon: 'fa-check-double' }
    ]
  };

  const buttons = flows[order.status] || [];
  return buttons.map(b =>
    `<button class="btn ${b.class}" onclick="updateOrderStatus(${order.id}, '${b.status}')">
      <i class="fas ${b.icon}"></i> ${b.label}
    </button>`
  ).join('');
}

async function updateOrderStatus(id, status) {
  try {
    await fetch(`${API}/api/orders/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    toast(`Pedido #${id} atualizado para ${formatStatus(status)}`, 'success');
    closeOrderDetail();
    loadDashboardStats();

    // Refresh whichever page is visible
    const ordersPage = document.getElementById('page-orders');
    if (!ordersPage.classList.contains('hidden')) loadOrders();
    const dashPage = document.getElementById('page-dashboard');
    if (!dashPage.classList.contains('hidden')) loadRecentOrders();
  } catch (e) { toast('Erro ao atualizar pedido', 'error'); }
}

function closeOrderDetail() {
  document.getElementById('orderDetailModal').classList.remove('open');
}

// ==================== PRODUCTS ====================
async function loadProducts() {
  try {
    const [pRes, cRes] = await Promise.all([
      fetch(`${API}/api/products/admin`),
      fetch(`${API}/api/categories/admin`)
    ]);
    allProducts = await pRes.json();
    allCategories = await cRes.json();
    renderProducts();
  } catch (e) { console.error(e); }
}

function renderProducts() {
  const container = document.getElementById('productsList');
  if (allProducts.length === 0) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-ice-cream"></i><p>Nenhum produto cadastrado</p></div>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead><tr><th>Produto</th><th>Categoria</th><th>Preço</th><th>Status</th><th>Ações</th></tr></thead>
      <tbody>
        ${allProducts.map(p => `
          <tr style="opacity: ${p.active ? 1 : 0.5}">
            <td>
              <strong>${escapeHtml(p.name)}</strong>
              ${p.featured ? ' ⭐' : ''}
              <br><small>${escapeHtml(p.description || '')}</small>
            </td>
            <td>${escapeHtml(p.category_name)}</td>
            <td><strong>${formatCurrency(p.price)}</strong></td>
            <td>${p.active ? '<span class="status status-confirmed">Ativo</span>' : '<span class="status status-cancelled">Inativo</span>'}</td>
            <td>
              <div class="actions">
                <button class="btn btn-sm btn-info" onclick="editProduct(${p.id})" title="Editar"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteProduct(${p.id})" title="Excluir"><i class="fas fa-trash"></i></button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function openProductForm(product = null) {
  document.getElementById('productFormTitle').textContent = product ? 'Editar Produto' : 'Novo Produto';
  const catSelect = document.getElementById('productCategory');
  catSelect.innerHTML = allCategories.map(c =>
    `<option value="${c.id}">${escapeHtml(c.name)}</option>`
  ).join('');

  if (product) {
    document.getElementById('productId').value = product.id;
    document.getElementById('productCategory').value = product.category_id;
    document.getElementById('productName').value = product.name;
    document.getElementById('productDescription').value = product.description || '';
    document.getElementById('productPrice').value = product.price;
    document.getElementById('productImage').value = product.image_url || '';
    document.getElementById('productFeatured').checked = product.featured;
    document.getElementById('productActive').checked = product.active;
  } else {
    document.getElementById('productId').value = '';
    document.getElementById('productForm').reset();
    document.getElementById('productActive').checked = true;
  }
  document.getElementById('productFormModal').classList.add('open');
}

function closeProductForm() {
  document.getElementById('productFormModal').classList.remove('open');
}

function editProduct(id) {
  const product = allProducts.find(p => p.id === id);
  if (product) openProductForm(product);
}

async function saveProduct(e) {
  e.preventDefault();
  const id = document.getElementById('productId').value;
  const data = {
    category_id: parseInt(document.getElementById('productCategory').value),
    name: document.getElementById('productName').value.trim(),
    description: document.getElementById('productDescription').value.trim(),
    price: parseFloat(document.getElementById('productPrice').value),
    image_url: document.getElementById('productImage').value.trim(),
    featured: document.getElementById('productFeatured').checked ? 1 : 0,
    active: document.getElementById('productActive').checked ? 1 : 0
  };

  try {
    const url = id ? `${API}/api/products/${id}` : `${API}/api/products`;
    const method = id ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    toast(id ? 'Produto atualizado!' : 'Produto criado!', 'success');
    closeProductForm();
    loadProducts();
  } catch (e) { toast('Erro ao salvar produto', 'error'); }
}

async function deleteProduct(id) {
  if (!confirm('Excluir este produto?')) return;
  try {
    await fetch(`${API}/api/products/${id}`, { method: 'DELETE' });
    toast('Produto excluído', 'success');
    loadProducts();
  } catch (e) { toast('Erro ao excluir', 'error'); }
}

// ==================== CATEGORIES ====================
async function loadCategories() {
  try {
    const res = await fetch(`${API}/api/categories/admin`);
    allCategories = await res.json();
    renderCategories();
  } catch (e) { console.error(e); }
}

function renderCategories() {
  const container = document.getElementById('categoriesList');
  if (allCategories.length === 0) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-tags"></i><p>Nenhuma categoria</p></div>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead><tr><th>Ícone</th><th>Nome</th><th>Descrição</th><th>Status</th><th>Ações</th></tr></thead>
      <tbody>
        ${allCategories.map(c => `
          <tr style="opacity: ${c.active ? 1 : 0.5}">
            <td style="font-size:1.5rem">${c.icon || '🍦'}</td>
            <td><strong>${escapeHtml(c.name)}</strong></td>
            <td><small>${escapeHtml(c.description || '')}</small></td>
            <td>${c.active ? '<span class="status status-confirmed">Ativa</span>' : '<span class="status status-cancelled">Inativa</span>'}</td>
            <td>
              <div class="actions">
                <button class="btn btn-sm btn-info" onclick="editCategory(${c.id})" title="Editar"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteCategory(${c.id})" title="Excluir"><i class="fas fa-trash"></i></button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function openCategoryForm(cat = null) {
  document.getElementById('categoryFormTitle').textContent = cat ? 'Editar Categoria' : 'Nova Categoria';
  if (cat) {
    document.getElementById('categoryId').value = cat.id;
    document.getElementById('categoryName').value = cat.name;
    document.getElementById('categoryDescription').value = cat.description || '';
    document.getElementById('categoryIcon').value = cat.icon || '';
  } else {
    document.getElementById('categoryId').value = '';
    document.getElementById('categoryForm').reset();
  }
  document.getElementById('categoryFormModal').classList.add('open');
}

function closeCategoryForm() {
  document.getElementById('categoryFormModal').classList.remove('open');
}

function editCategory(id) {
  const cat = allCategories.find(c => c.id === id);
  if (cat) openCategoryForm(cat);
}

async function saveCategory(e) {
  e.preventDefault();
  const id = document.getElementById('categoryId').value;
  const data = {
    name: document.getElementById('categoryName').value.trim(),
    description: document.getElementById('categoryDescription').value.trim(),
    icon: document.getElementById('categoryIcon').value.trim() || '🍦'
  };

  try {
    const url = id ? `${API}/api/categories/${id}` : `${API}/api/categories`;
    const method = id ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    toast(id ? 'Categoria atualizada!' : 'Categoria criada!', 'success');
    closeCategoryForm();
    loadCategories();
  } catch (e) { toast('Erro ao salvar', 'error'); }
}

async function deleteCategory(id) {
  if (!confirm('Excluir esta categoria? (precisa remover os produtos antes)')) return;
  try {
    const res = await fetch(`${API}/api/categories/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const err = await res.json();
      toast(err.error, 'error');
      return;
    }
    toast('Categoria excluída', 'success');
    loadCategories();
  } catch (e) { toast('Erro ao excluir', 'error'); }
}

// ==================== TOPPINGS ====================
async function loadToppings() {
  try {
    const res = await fetch(`${API}/api/toppings/admin`);
    allToppings = await res.json();
    renderToppings();
  } catch (e) { console.error(e); }
}

function renderToppings() {
  const container = document.getElementById('toppingsList');
  if (allToppings.length === 0) {
    container.innerHTML = '<div class="empty-state"><i class="fas fa-cookie-bite"></i><p>Nenhum complemento</p></div>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead><tr><th>Nome</th><th>Preço</th><th>Status</th><th>Ações</th></tr></thead>
      <tbody>
        ${allToppings.map(t => `
          <tr style="opacity: ${t.active ? 1 : 0.5}">
            <td><strong>${escapeHtml(t.name)}</strong></td>
            <td>${formatCurrency(t.price)}</td>
            <td>${t.active ? '<span class="status status-confirmed">Ativo</span>' : '<span class="status status-cancelled">Inativo</span>'}</td>
            <td>
              <div class="actions">
                <button class="btn btn-sm btn-info" onclick="editTopping(${t.id})" title="Editar"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteTopping(${t.id})" title="Excluir"><i class="fas fa-trash"></i></button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function openToppingForm(topping = null) {
  document.getElementById('toppingFormTitle').textContent = topping ? 'Editar Complemento' : 'Novo Complemento';
  if (topping) {
    document.getElementById('toppingId').value = topping.id;
    document.getElementById('toppingName').value = topping.name;
    document.getElementById('toppingPrice').value = topping.price;
  } else {
    document.getElementById('toppingId').value = '';
    document.getElementById('toppingForm').reset();
  }
  document.getElementById('toppingFormModal').classList.add('open');
}

function closeToppingForm() {
  document.getElementById('toppingFormModal').classList.remove('open');
}

function editTopping(id) {
  const t = allToppings.find(x => x.id === id);
  if (t) openToppingForm(t);
}

async function saveTopping(e) {
  e.preventDefault();
  const id = document.getElementById('toppingId').value;
  const data = {
    name: document.getElementById('toppingName').value.trim(),
    price: parseFloat(document.getElementById('toppingPrice').value)
  };

  try {
    const url = id ? `${API}/api/toppings/${id}` : `${API}/api/toppings`;
    const method = id ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    toast(id ? 'Complemento atualizado!' : 'Complemento criado!', 'success');
    closeToppingForm();
    loadToppings();
  } catch (e) { toast('Erro ao salvar', 'error'); }
}

async function deleteTopping(id) {
  if (!confirm('Excluir este complemento?')) return;
  try {
    await fetch(`${API}/api/toppings/${id}`, { method: 'DELETE' });
    toast('Complemento excluído', 'success');
    loadToppings();
  } catch (e) { toast('Erro ao excluir', 'error'); }
}

// ==================== SETTINGS ====================
async function loadSettings() {
  try {
    const res = await fetch(`${API}/api/settings`);
    currentSettings = await res.json();
    document.getElementById('setStoreName').value = currentSettings.store_name || '';
    document.getElementById('setStorePhone').value = currentSettings.store_phone || '';
    document.getElementById('setStoreAddress').value = currentSettings.store_address || '';
    document.getElementById('setWhatsapp').value = currentSettings.whatsapp_number || '';
    document.getElementById('setSiteUrl').value = currentSettings.site_url || '';
    document.getElementById('setOpeningHours').value = currentSettings.opening_hours || '';
    document.getElementById('setDeliveryFee').value = currentSettings.delivery_fee || '';
    document.getElementById('setMinOrder').value = currentSettings.min_order || '';
    document.getElementById('setStoreOpen').checked = currentSettings.store_open === '1';
  } catch (e) { console.error(e); }
}

async function saveSettings(e) {
  e.preventDefault();
  const data = {
    store_name: document.getElementById('setStoreName').value.trim(),
    store_phone: document.getElementById('setStorePhone').value.trim(),
    store_address: document.getElementById('setStoreAddress').value.trim(),
    whatsapp_number: document.getElementById('setWhatsapp').value.trim(),
    site_url: document.getElementById('setSiteUrl').value.trim(),
    opening_hours: document.getElementById('setOpeningHours').value.trim(),
    delivery_fee: document.getElementById('setDeliveryFee').value,
    min_order: document.getElementById('setMinOrder').value,
    store_open: document.getElementById('setStoreOpen').checked ? '1' : '0'
  };

  try {
    await fetch(`${API}/api/settings`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    toast('Configurações salvas!', 'success');
  } catch (e) { toast('Erro ao salvar', 'error'); }
}

// ==================== UTILS ====================
function formatCurrency(value) {
  return 'R$ ' + Number(value).toFixed(2).replace('.', ',');
}

function formatPayment(method) {
  const map = { pix: 'Pix', cartao_credito: 'Cartão Crédito', cartao_debito: 'Cartão Débito', dinheiro: 'Dinheiro' };
  return map[method] || method;
}

function formatStatus(status) {
  const map = {
    pending: 'Pendente', confirmed: 'Confirmado', preparing: 'Preparando',
    delivering: 'Em Entrega', delivered: 'Entregue', cancelled: 'Cancelado'
  };
  return map[status] || status;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'Z');
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function toast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i> ${message}`;
  container.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}
