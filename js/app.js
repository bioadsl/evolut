/**
 * EVOLUT — Lógica Principal da Vitrine Digital (ES Module)
 * Catálogo dinâmico via JSON, busca/filtros/ordenação, modal de produto,
 * carrinho persistente em localStorage, cupons, checkout WhatsApp com
 * comprovante visual e painel administrativo (#admin) exportador de JSON.
 */

import { initDnaBackground } from './dna-bg.js';

/* ==========================================================================
   Configurações da Loja (edite aqui para personalizar sua vitrine)
   ========================================================================== */
const CONFIG = {
  storeName: 'EVOLUT',
  // Formato internacional sem +, espaços ou traços: DDI (55) + DDD + Número
  whatsappNumber: '5511999999999',
  // Senha simples do painel #admin (lado cliente, apenas para evitar abertura acidental)
  adminPassword: 'evolut2026',
  productsUrl: './data/produtos.json',
  storageKeys: {
    cart: 'evolut_cart_v1',
    coupon: 'evolut_coupon_v1',
    adminSession: 'evolut_admin_auth_v1',
  },
  coupons: {
    EVOLUT10: { type: 'percent', value: 10, minSubtotal: 0, label: '10% OFF' },
    EVOLUT15: { type: 'percent', value: 15, minSubtotal: 500, label: '15% OFF acima de R$ 500' },
    DNAVIP: { type: 'fixed', value: 30, minSubtotal: 200, label: 'R$ 30 OFF acima de R$ 200' },
  },
};

const FALLBACK_IMAGE_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23070D19'/%3E%3Cpolygon points='200,120 270,160 270,240 200,280 130,240 130,160' fill='none' stroke='%23F5B041' stroke-width='4'/%3E%3Ccircle cx='200' cy='200' r='16' fill='%2300E5FF'/%3E%3Ctext x='200' y='330' text-anchor='middle' fill='%23E2E8F0' font-family='sans-serif' font-size='18' font-weight='700'%3EEVOLUT%3C/text%3E%3C/svg%3E";

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

/* ==========================================================================
   Estado da Aplicação
   ========================================================================== */
const state = {
  products: [],
  cart: loadCartFromStorage(),
  appliedCoupon: loadCouponFromStorage(),
  searchQuery: '',
  activeCategory: 'Todos',
  onlyFeatured: false,
  sortBy: 'relevance',
  selectedProductId: null,
  lastOrderText: '',
  editingProductId: null,
  adminSearchQuery: '',
  isAdminAuthenticated: readSessionAuth(),
};

/* ==========================================================================
   Referências do DOM
   ========================================================================== */
const dom = {};

function cacheDomReferences() {
  const ids = [
    'dna-canvas',
    'header-cart-btn',
    'header-cart-count',
    'header-cart-total',
    'nav-featured-btn',
    'hero-offers-btn',
    'hero-coupon-btn',
    'results-count',
    'search-input',
    'search-clear',
    'sort-select',
    'category-pills',
    'products-grid',
    'empty-state',
    'reset-filters-btn',
    'error-state',
    'error-state-message',
    'retry-load-btn',
    'current-year',
    'mobile-search-btn',
    'mobile-offers-btn',
    'mobile-cart-btn',
    'mobile-cart-count',
    // Modal de produto
    'product-modal',
    'pm-image',
    'pm-badge',
    'pm-category',
    'pm-title',
    'pm-price-old',
    'pm-price-current',
    'pm-discount-pill',
    'pm-stock',
    'pm-description',
    'pm-qty-minus',
    'pm-qty-input',
    'pm-qty-plus',
    'pm-add-btn',
    // Carrinho e Checkout
    'cart-overlay',
    'cart-drawer',
    'drawer-item-summary',
    'clear-cart-btn',
    'close-cart-btn',
    'cart-items',
    'cart-empty',
    'empty-cart-browse-btn',
    'cart-checkout-area',
    'coupon-input',
    'apply-coupon-btn',
    'coupon-feedback',
    'remove-coupon-btn',
    'cart-subtotal',
    'cart-discount-row',
    'cart-discount-label',
    'cart-discount-value',
    'cart-total',
    'checkout-form',
    'customer-name',
    'customer-location',
    'delivery-method',
    'payment-method',
    'order-notes',
    'checkout-error',
    // Comprovante
    'receipt-modal',
    'receipt-code',
    'receipt-datetime',
    'receipt-items',
    'receipt-subtotal',
    'receipt-discount-row',
    'receipt-discount-label',
    'receipt-discount-value',
    'receipt-total',
    'receipt-customer',
    'receipt-whatsapp-link',
    'receipt-copy-btn',
    'receipt-new-order-btn',
    // Painel Admin
    'admin-modal',
    'admin-close-btn',
    'admin-login-view',
    'admin-login-form',
    'admin-password-input',
    'admin-login-error',
    'admin-workspace-view',
    'admin-new-btn',
    'admin-import-input',
    'admin-copy-json-btn',
    'admin-export-btn',
    'admin-logout-btn',
    'admin-search-input',
    'admin-product-list',
    'admin-product-form',
    'admin-form-title',
    'admin-editing-id',
    'adm-preview',
    'adm-image',
    'adm-id',
    'adm-category',
    'adm-category-list',
    'adm-name',
    'adm-description',
    'adm-price-orig',
    'adm-price-promo',
    'adm-stock',
    'adm-badge',
    'adm-featured',
    'admin-reset-form-btn',
    // Toasts
    'toast-container',
  ];

  ids.forEach((id) => {
    dom[id] = document.getElementById(id);
  });
}

/* ==========================================================================
   Funções Utilitárias Puras e de Segurança
   ========================================================================== */
function formatCurrency(value) {
  const numeric = Number(value);
  return currencyFormatter.format(Number.isFinite(numeric) ? numeric : 0);
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function sanitizeImageUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return FALLBACK_IMAGE_URI;

  const isRelative = raw.startsWith('./') || raw.startsWith('/') || raw.startsWith('../');
  const isSafeHttp = /^https?:\/\//i.test(raw);
  const isSafeDataImage = /^data:image\/(svg\+xml|png|jpe?g|webp)[;,]/i.test(raw);

  if (isRelative || isSafeHttp || isSafeDataImage) {
    return raw;
  }
  return FALLBACK_IMAGE_URI;
}

function hasPromoPrice(product) {
  const original = Number(product.precoOriginal);
  const promo = product.precoPromocional;
  return promo !== null && promo !== '' && Number(promo) > 0 && Number(promo) < original;
}

function getEffectivePrice(product) {
  return hasPromoPrice(product) ? Number(product.precoPromocional) : Number(product.precoOriginal);
}

function getDiscountPercent(product) {
  if (!hasPromoPrice(product)) return 0;
  const original = Number(product.precoOriginal);
  const promo = Number(product.precoPromocional);
  if (original <= 0) return 0;
  return Math.round(((original - promo) / original) * 100);
}

function findProductById(productId) {
  return state.products.find((item) => item.id === productId) || null;
}

function showToast(message, variant = 'default') {
  if (!dom['toast-container']) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  if (variant === 'gold') toast.classList.add('is-gold');
  if (variant === 'error') toast.classList.add('is-error');
  toast.textContent = message;

  dom['toast-container'].appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 3200);
}

function syncBodyScrollLock() {
  const hasOpenModal =
    !dom['product-modal'].hidden ||
    !dom['receipt-modal'].hidden ||
    !dom['admin-modal'].hidden ||
    dom['cart-drawer'].classList.contains('is-open');

  document.body.classList.toggle('scroll-locked', hasOpenModal);
}

/* ==========================================================================
   Persistência (localStorage / sessionStorage)
   ========================================================================== */
function loadCartFromStorage() {
  try {
    const raw = window.localStorage.getItem(CONFIG.storageKeys.cart);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.id === 'string' && Number(entry.qty) > 0)
      .map((entry) => ({ id: entry.id, qty: Math.floor(Number(entry.qty)) }));
  } catch {
    return [];
  }
}

function saveCartToStorage() {
  try {
    window.localStorage.setItem(CONFIG.storageKeys.cart, JSON.stringify(state.cart));
  } catch {
    // Falha silenciosa em modo privado restrito
  }
}

function loadCouponFromStorage() {
  try {
    const raw = window.localStorage.getItem(CONFIG.storageKeys.coupon);
    return raw ? String(raw).toUpperCase().trim() : '';
  } catch {
    return '';
  }
}

function saveCouponToStorage() {
  try {
    if (state.appliedCoupon) {
      window.localStorage.setItem(CONFIG.storageKeys.coupon, state.appliedCoupon);
    } else {
      window.localStorage.removeItem(CONFIG.storageKeys.coupon);
    }
  } catch {
    // Falha silenciosa
  }
}

function readSessionAuth() {
  try {
    return window.sessionStorage.getItem(CONFIG.storageKeys.adminSession) === 'true';
  } catch {
    return false;
  }
}

function writeSessionAuth(authenticated) {
  try {
    if (authenticated) {
      window.sessionStorage.setItem(CONFIG.storageKeys.adminSession, 'true');
    } else {
      window.sessionStorage.removeItem(CONFIG.storageKeys.adminSession);
    }
  } catch {
    // Falha silenciosa
  }
}

/* ==========================================================================
   Carregamento e Renderização do Catálogo
   ========================================================================== */
function normalizeProductObject(item, index) {
  return {
    id: String(item.id || `evolut-${String(index + 1).padStart(3, '0')}`).trim(),
    nome: String(item.nome || 'Produto sem nome').trim(),
    categoria: String(item.categoria || 'Importados').trim(),
    descricao: String(item.descricao || '').trim(),
    precoOriginal: Math.max(0, Number(item.precoOriginal) || 0),
    precoPromocional:
      item.precoPromocional !== null &&
      item.precoPromocional !== '' &&
      item.precoPromocional !== undefined &&
      Number(item.precoPromocional) > 0
        ? Number(item.precoPromocional)
        : null,
    estoque: Math.max(0, Math.floor(Number(item.estoque) || 0)),
    destaque: Boolean(item.destaque),
    badge: String(item.badge || '').trim(),
    imagem: String(item.imagem || '').trim() || FALLBACK_IMAGE_URI,
  };
}

async function loadProducts() {
  dom['error-state'].hidden = true;
  dom['empty-state'].hidden = true;
  dom['results-count'].textContent = 'Carregando produtos…';

  try {
    const response = await fetch(CONFIG.productsUrl, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('Formato de produtos.json inválido.');
    }

    state.products = data.map(normalizeProductObject);
    pruneCartAgainstProducts();
    renderCategoryPills();
    renderCatalog();
    renderCart();
    updateAdminCategorySuggestions();
  } catch (error) {
    dom['products-grid'].innerHTML = '';
    dom['results-count'].textContent = 'Erro ao carregar';
    dom['error-state-message'].textContent = `Não foi possível ler ${CONFIG.productsUrl} (${error.message}). Abra o site por um servidor HTTP local ou pelo GitHub Pages.`;
    dom['error-state'].hidden = false;
  }
}

function getCategories() {
  const unique = new Set();
  state.products.forEach((p) => {
    if (p.categoria) unique.add(p.categoria);
  });
  return ['Todos', ...Array.from(unique)];
}

function renderCategoryPills() {
  const categories = getCategories();
  const container = dom['category-pills'];
  container.innerHTML = '';

  categories.forEach((category) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'category-pill';
    pill.setAttribute('role', 'tab');
    const isActive = !state.onlyFeatured && state.activeCategory === category;
    pill.classList.toggle('is-active', isActive);
    pill.setAttribute('aria-selected', String(isActive));
    pill.textContent = category;

    pill.addEventListener('click', () => {
      state.onlyFeatured = false;
      state.activeCategory = category;
      renderCategoryPills();
      renderCatalog();
    });

    container.appendChild(pill);
  });

  // Pill especial para destaques
  const featuredPill = document.createElement('button');
  featuredPill.type = 'button';
  featuredPill.className = 'category-pill';
  featuredPill.setAttribute('role', 'tab');
  featuredPill.classList.toggle('is-active', state.onlyFeatured);
  featuredPill.setAttribute('aria-selected', String(state.onlyFeatured));
  featuredPill.textContent = '★ Destaques';
  featuredPill.addEventListener('click', () => {
    state.onlyFeatured = !state.onlyFeatured;
    if (state.onlyFeatured) state.activeCategory = 'Todos';
    renderCategoryPills();
    renderCatalog();
  });
  container.appendChild(featuredPill);
}

function getFilteredAndSortedProducts() {
  const normalizedQuery = normalizeText(state.searchQuery);

  const filtered = state.products.filter((product) => {
    if (state.onlyFeatured && !product.destaque) return false;
    if (!state.onlyFeatured && state.activeCategory !== 'Todos' && product.categoria !== state.activeCategory) {
      return false;
    }

    if (!normalizedQuery) return true;
    const haystack = normalizeText(`${product.nome} ${product.categoria} ${product.descricao} ${product.badge}`);
    return haystack.includes(normalizedQuery);
  });

  const sorted = [...filtered];
  switch (state.sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
      break;
    case 'price-desc':
      sorted.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
      break;
    case 'offers':
      sorted.sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
      break;
    default:
      sorted.sort((a, b) => Number(b.destaque) - Number(a.destaque));
      break;
  }

  return sorted;
}

function createProductCardElement(product) {
  const card = document.createElement('article');
  card.className = 'product-card';

  const discountPct = getDiscountPercent(product);
  const effectivePrice = getEffectivePrice(product);
  const isOutOfStock = product.estoque <= 0;
  const isLowStock = product.estoque > 0 && product.estoque <= 5;

  // Botão da imagem
  const mediaBtn = document.createElement('button');
  mediaBtn.type = 'button';
  mediaBtn.className = 'product-media-btn';
  mediaBtn.setAttribute('aria-label', `Ver detalhes de ${product.nome}`);
  mediaBtn.addEventListener('click', () => openProductModal(product.id));

  const img = document.createElement('img');
  img.className = 'product-img';
  img.src = sanitizeImageUrl(product.imagem);
  img.alt = product.nome;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.addEventListener('error', () => {
    img.src = FALLBACK_IMAGE_URI;
  });
  mediaBtn.appendChild(img);

  if (product.badge) {
    const badge = document.createElement('span');
    badge.className = 'product-badge';
    badge.textContent = product.badge;
    mediaBtn.appendChild(badge);
  }

  if (discountPct > 0) {
    const discount = document.createElement('span');
    discount.className = 'discount-pill product-discount-overlay';
    discount.textContent = `-${discountPct}%`;
    mediaBtn.appendChild(discount);
  }

  // Corpo do card
  const body = document.createElement('div');
  body.className = 'product-body';

  const category = document.createElement('span');
  category.className = 'product-category';
  category.textContent = product.categoria;

  const titleBtn = document.createElement('button');
  titleBtn.type = 'button';
  titleBtn.className = 'product-title-btn';
  titleBtn.textContent = product.nome;
  titleBtn.addEventListener('click', () => openProductModal(product.id));

  const desc = document.createElement('p');
  desc.className = 'product-desc';
  desc.textContent = product.descricao;

  body.append(category, titleBtn, desc);

  if (isOutOfStock) {
    const stockNote = document.createElement('span');
    stockNote.className = 'product-stock-out';
    stockNote.textContent = 'Esgotado no momento';
    body.appendChild(stockNote);
  } else if (isLowStock) {
    const stockNote = document.createElement('span');
    stockNote.className = 'product-stock-warn';
    stockNote.textContent = `Últimas ${product.estoque} unidade${product.estoque === 1 ? '' : 's'}!`;
    body.appendChild(stockNote);
  }

  // Rodapé do card
  const footer = document.createElement('div');
  footer.className = 'product-footer';

  const priceGroup = document.createElement('div');
  priceGroup.className = 'price-group';

  if (hasPromoPrice(product)) {
    const oldPrice = document.createElement('span');
    oldPrice.className = 'price-old';
    oldPrice.textContent = formatCurrency(product.precoOriginal);
    priceGroup.appendChild(oldPrice);
  }

  const currentPrice = document.createElement('span');
  currentPrice.className = 'price-current';
  currentPrice.textContent = formatCurrency(effectivePrice);
  priceGroup.appendChild(currentPrice);

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'btn btn-gold btn-card-add';
  addBtn.disabled = isOutOfStock;
  addBtn.textContent = isOutOfStock ? 'Indisponível' : 'Adicionar';
  addBtn.addEventListener('click', () => addToCart(product.id, 1));

  const viewBtn = document.createElement('button');
  viewBtn.type = 'button';
  viewBtn.className = 'btn-card-view';
  viewBtn.setAttribute('aria-label', `Detalhes de ${product.nome}`);
  viewBtn.title = 'Ver detalhes';
  viewBtn.textContent = '+';
  viewBtn.addEventListener('click', () => openProductModal(product.id));

  actions.append(addBtn, viewBtn);
  footer.append(priceGroup, actions);
  body.appendChild(footer);
  card.append(mediaBtn, body);

  return card;
}

function renderCatalog() {
  const list = getFilteredAndSortedProducts();
  const grid = dom['products-grid'];
  grid.innerHTML = '';

  dom['results-count'].textContent = `${list.length} ${list.length === 1 ? 'produto encontrado' : 'produtos encontrados'}`;

  if (list.length === 0) {
    dom['empty-state'].hidden = state.products.length === 0;
    if (state.products.length > 0) {
      dom['empty-state'].hidden = false;
    }
    return;
  }

  dom['empty-state'].hidden = true;
  const fragment = document.createDocumentFragment();
  list.forEach((product) => {
    fragment.appendChild(createProductCardElement(product));
  });
  grid.appendChild(fragment);
}

/* ==========================================================================
   Modal de Detalhes do Produto
   ========================================================================== */
function openProductModal(productId) {
  const product = findProductById(productId);
  if (!product) return;

  state.selectedProductId = productId;

  dom['pm-image'].src = sanitizeImageUrl(product.imagem);
  dom['pm-image'].alt = product.nome;
  dom['pm-image'].onerror = () => {
    dom['pm-image'].src = FALLBACK_IMAGE_URI;
  };

  if (product.badge) {
    dom['pm-badge'].textContent = product.badge;
    dom['pm-badge'].hidden = false;
  } else {
    dom['pm-badge'].hidden = true;
  }

  dom['pm-category'].textContent = product.categoria;
  dom['pm-title'].textContent = product.nome;
  dom['pm-description'].textContent = product.descricao;

  const discountPct = getDiscountPercent(product);
  if (hasPromoPrice(product)) {
    dom['pm-price-old'].textContent = formatCurrency(product.precoOriginal);
    dom['pm-price-old'].hidden = false;
    dom['pm-discount-pill'].textContent = `-${discountPct}% OFF`;
    dom['pm-discount-pill'].hidden = false;
  } else {
    dom['pm-price-old'].hidden = true;
    dom['pm-discount-pill'].hidden = true;
  }

  dom['pm-price-current'].textContent = formatCurrency(getEffectivePrice(product));

  dom['pm-stock'].classList.remove('is-low', 'is-out');
  if (product.estoque <= 0) {
    dom['pm-stock'].textContent = 'Produto esgotado no momento';
    dom['pm-stock'].classList.add('is-out');
    dom['pm-add-btn'].disabled = true;
    dom['pm-qty-input'].value = '0';
    dom['pm-qty-input'].disabled = true;
  } else if (product.estoque <= 5) {
    dom['pm-stock'].textContent = `Restam apenas ${product.estoque} unidade${product.estoque === 1 ? '' : 's'} em estoque`;
    dom['pm-stock'].classList.add('is-low');
    dom['pm-add-btn'].disabled = false;
    dom['pm-qty-input'].value = '1';
    dom['pm-qty-input'].max = String(product.estoque);
    dom['pm-qty-input'].disabled = false;
  } else {
    dom['pm-stock'].textContent = `Em estoque (${product.estoque} disponíveis)`;
    dom['pm-add-btn'].disabled = false;
    dom['pm-qty-input'].value = '1';
    dom['pm-qty-input'].max = String(product.estoque);
    dom['pm-qty-input'].disabled = false;
  }

  dom['product-modal'].hidden = false;
  syncBodyScrollLock();
}

function closeModalById(modalId) {
  const modal = dom[modalId];
  if (!modal) return;
  modal.hidden = true;
  syncBodyScrollLock();
}

function adjustModalQuantity(delta) {
  const product = findProductById(state.selectedProductId);
  if (!product || product.estoque <= 0) return;

  const current = parseInt(dom['pm-qty-input'].value, 10) || 1;
  const next = Math.min(product.estoque, Math.max(1, current + delta));
  dom['pm-qty-input'].value = String(next);
}

/* ==========================================================================
   Carrinho Persistente (localStorage) & Cupons
   ========================================================================== */
function pruneCartAgainstProducts() {
  if (state.products.length === 0) return;
  const validIds = new Set(state.products.map((p) => p.id));
  state.cart = state.cart.filter((item) => validIds.has(item.id));
  saveCartToStorage();
}

function addToCart(productId, qtyToAdd = 1) {
  const product = findProductById(productId);
  if (!product || product.estoque <= 0) {
    showToast('Produto indisponível no momento.', 'error');
    return;
  }

  const quantity = Math.max(1, Math.floor(Number(qtyToAdd) || 1));
  const existing = state.cart.find((item) => item.id === productId);

  if (existing) {
    const nextQty = Math.min(product.estoque, existing.qty + quantity);
    if (nextQty === existing.qty) {
      showToast(`Limite de estoque atingido (${product.estoque} un.).`, 'gold');
      return;
    }
    existing.qty = nextQty;
  } else {
    state.cart.push({ id: productId, qty: Math.min(product.estoque, quantity) });
  }

  saveCartToStorage();
  renderCart();
  showToast(`${product.nome} adicionado ao carrinho!`, 'gold');
}

function updateCartItemQty(productId, delta) {
  const item = state.cart.find((entry) => entry.id === productId);
  const product = findProductById(productId);
  if (!item || !product) return;

  const nextQty = item.qty + delta;
  if (nextQty <= 0) {
    removeCartItem(productId);
    return;
  }
  if (nextQty > product.estoque) {
    showToast(`Estoque máximo disponível: ${product.estoque} un.`, 'gold');
    return;
  }

  item.qty = nextQty;
  saveCartToStorage();
  renderCart();
}

function removeCartItem(productId) {
  state.cart = state.cart.filter((entry) => entry.id !== productId);
  saveCartToStorage();
  renderCart();
}

function clearCart() {
  state.cart = [];
  state.appliedCoupon = '';
  saveCartToStorage();
  saveCouponToStorage();
  if (dom['coupon-input']) dom['coupon-input'].value = '';
  renderCart();
}

function calculateCartTotals() {
  let itemCount = 0;
  let subtotal = 0;
  const detailedItems = [];

  state.cart.forEach((entry) => {
    const product = findProductById(entry.id);
    if (!product) return;
    const unitPrice = getEffectivePrice(product);
    const lineTotal = unitPrice * entry.qty;
    itemCount += entry.qty;
    subtotal += lineTotal;
    detailedItems.push({ product, qty: entry.qty, unitPrice, lineTotal });
  });

  let discount = 0;
  let couponValid = false;
  let couponLabel = '';
  let couponReason = '';

  if (state.appliedCoupon) {
    const coupon = CONFIG.coupons[state.appliedCoupon];
    if (!coupon) {
      couponReason = 'Cupom inválido ou expirado.';
    } else if (subtotal < coupon.minSubtotal) {
      couponReason = `Pedido mínimo de ${formatCurrency(coupon.minSubtotal)} para ${state.appliedCoupon}.`;
    } else {
      couponValid = true;
      couponLabel = `${state.appliedCoupon} (${coupon.label})`;
      discount = coupon.type === 'percent' ? subtotal * (coupon.value / 100) : coupon.value;
      discount = Math.min(subtotal, Math.max(0, discount));
    }
  }

  const total = Math.max(0, subtotal - discount);
  return {
    detailedItems,
    itemCount,
    subtotal,
    discount,
    total,
    couponValid,
    couponLabel,
    couponReason,
  };
}

function applyCoupon(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    dom['coupon-feedback'].textContent = 'Digite um código de cupom.';
    dom['coupon-feedback'].className = 'coupon-feedback is-err';
    return;
  }

  const coupon = CONFIG.coupons[code];
  if (!coupon) {
    dom['coupon-feedback'].textContent = `Cupom "${code}" inválido. Experimente EVOLUT10.`;
    dom['coupon-feedback'].className = 'coupon-feedback is-err';
    return;
  }

  state.appliedCoupon = code;
  saveCouponToStorage();
  renderCart();

  const totals = calculateCartTotals();
  if (totals.couponValid) {
    showToast(`Cupom ${code} aplicado com sucesso!`, 'gold');
  }
}

function removeCoupon() {
  state.appliedCoupon = '';
  saveCouponToStorage();
  dom['coupon-input'].value = '';
  renderCart();
  showToast('Cupom removido.');
}

function renderCart() {
  const totals = calculateCartTotals();

  // Badges de contagem e subtotal no header e barra mobile
  dom['header-cart-count'].textContent = String(totals.itemCount);
  dom['mobile-cart-count'].textContent = String(totals.itemCount);
  dom['header-cart-total'].textContent = formatCurrency(totals.total);
  dom['drawer-item-summary'].textContent = `${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'itens'}`;

  const isEmpty = totals.detailedItems.length === 0;
  dom['cart-empty'].hidden = !isEmpty;
  dom['cart-checkout-area'].hidden = isEmpty;
  dom['clear-cart-btn'].hidden = isEmpty;

  const listEl = dom['cart-items'];
  listEl.innerHTML = '';

  const fragment = document.createDocumentFragment();
  totals.detailedItems.forEach(({ product, qty, lineTotal }) => {
    const row = document.createElement('div');
    row.className = 'cart-item';

    const img = document.createElement('img');
    img.className = 'cart-item-img';
    img.src = sanitizeImageUrl(product.imagem);
    img.alt = product.nome;
    img.onerror = () => {
      img.src = FALLBACK_IMAGE_URI;
    };

    const body = document.createElement('div');
    body.className = 'cart-item-body';

    const top = document.createElement('div');
    top.className = 'cart-item-top';

    const name = document.createElement('span');
    name.className = 'cart-item-name';
    name.textContent = product.nome;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cart-item-remove';
    removeBtn.setAttribute('aria-label', `Remover ${product.nome}`);
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => removeCartItem(product.id));

    top.append(name, removeBtn);

    const bottom = document.createElement('div');
    bottom.className = 'cart-item-bottom';

    const qtyCtrl = document.createElement('div');
    qtyCtrl.className = 'cart-qty-control';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'cart-qty-btn';
    minusBtn.setAttribute('aria-label', `Diminuir quantidade de ${product.nome}`);
    minusBtn.textContent = '−';
    minusBtn.addEventListener('click', () => updateCartItemQty(product.id, -1));

    const qtyVal = document.createElement('span');
    qtyVal.className = 'cart-qty-val';
    qtyVal.textContent = String(qty);

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'cart-qty-btn';
    plusBtn.setAttribute('aria-label', `Aumentar quantidade de ${product.nome}`);
    plusBtn.textContent = '+';
    plusBtn.addEventListener('click', () => updateCartItemQty(product.id, 1));

    qtyCtrl.append(minusBtn, qtyVal, plusBtn);

    const price = document.createElement('span');
    price.className = 'cart-item-price';
    price.textContent = formatCurrency(lineTotal);

    bottom.append(qtyCtrl, price);
    body.append(top, bottom);
    row.append(img, body);
    fragment.appendChild(row);
  });

  listEl.appendChild(fragment);

  // Totais e cupom
  dom['cart-subtotal'].textContent = formatCurrency(totals.subtotal);
  dom['cart-total'].textContent = formatCurrency(totals.total);

  if (totals.couponValid && totals.discount > 0) {
    dom['cart-discount-row'].hidden = false;
    dom['cart-discount-label'].textContent = `Desconto (${state.appliedCoupon})`;
    dom['cart-discount-value'].textContent = `− ${formatCurrency(totals.discount)}`;
    dom['coupon-feedback'].textContent = `Cupom aplicado: ${totals.couponLabel}`;
    dom['coupon-feedback'].className = 'coupon-feedback is-ok';
    dom['remove-coupon-btn'].hidden = false;
    if (!dom['coupon-input'].value) dom['coupon-input'].value = state.appliedCoupon;
  } else if (state.appliedCoupon) {
    dom['cart-discount-row'].hidden = true;
    dom['coupon-feedback'].textContent = totals.couponReason;
    dom['coupon-feedback'].className = 'coupon-feedback is-err';
    dom['remove-coupon-btn'].hidden = false;
  } else {
    dom['cart-discount-row'].hidden = true;
    dom['coupon-feedback'].textContent = 'Experimente: EVOLUT10 (10% OFF)';
    dom['coupon-feedback'].className = 'coupon-feedback';
    dom['remove-coupon-btn'].hidden = true;
  }
}

function openCartDrawer() {
  dom['cart-overlay'].hidden = false;
  dom['cart-drawer'].classList.add('is-open');
  dom['cart-drawer'].setAttribute('aria-hidden', 'false');
  dom['header-cart-btn'].setAttribute('aria-expanded', 'true');
  syncBodyScrollLock();
}

function closeCartDrawer() {
  dom['cart-overlay'].hidden = true;
  dom['cart-drawer'].classList.remove('is-open');
  dom['cart-drawer'].setAttribute('aria-hidden', 'true');
  dom['header-cart-btn'].setAttribute('aria-expanded', 'false');
  syncBodyScrollLock();
}

/* ==========================================================================
   Checkout Inteligente via WhatsApp + Comprovante Visual
   ========================================================================== */
function generateOrderCode() {
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `EVL-${randomPart}`;
}

function buildWhatsAppMessage(order) {
  const lines = [
    `🛍️ *NOVO PEDIDO — ${CONFIG.storeName}*`,
    `🧾 *Código:* ${order.code}`,
    `📅 *Data:* ${order.datetime}`,
    '',
    '📦 *Itens do Pedido:*',
  ];

  order.totals.detailedItems.forEach(({ product, qty, unitPrice, lineTotal }) => {
    lines.push(`• ${qty}x ${product.nome} (${formatCurrency(unitPrice)} un.) = ${formatCurrency(lineTotal)}`);
  });

  lines.push('');
  lines.push(`💰 *Subtotal:* ${formatCurrency(order.totals.subtotal)}`);

  if (order.totals.couponValid && order.totals.discount > 0) {
    lines.push(`🏷️ *Cupom ${state.appliedCoupon}:* -${formatCurrency(order.totals.discount)}`);
  }

  lines.push(`✅ *TOTAL:* *${formatCurrency(order.totals.total)}*`);
  lines.push('');
  lines.push('👤 *Dados do Cliente:*');
  lines.push(`• *Nome:* ${order.customerName}`);
  lines.push(`• *CEP / Cidade:* ${order.customerLocation}`);
  lines.push(`• *Entrega:* ${order.deliveryMethod}`);
  lines.push(`• *Pagamento:* ${order.paymentMethod}`);

  if (order.notes) {
    lines.push(`• *Observações:* ${order.notes}`);
  }

  lines.push('');
  lines.push('Aguardo a confirmação e detalhes para finalizar! ⚡');

  return lines.join('\n');
}

function renderReceiptModal(order, waUrl) {
  dom['receipt-code'].textContent = order.code;
  dom['receipt-datetime'].textContent = order.datetime;

  const itemsContainer = dom['receipt-items'];
  itemsContainer.innerHTML = '';
  order.totals.detailedItems.forEach(({ product, qty, lineTotal }) => {
    const line = document.createElement('div');
    line.className = 'receipt-item-line';

    const label = document.createElement('span');
    label.textContent = `${qty}x ${product.nome}`;

    const value = document.createElement('strong');
    value.textContent = formatCurrency(lineTotal);

    line.append(label, value);
    itemsContainer.appendChild(line);
  });

  dom['receipt-subtotal'].textContent = formatCurrency(order.totals.subtotal);
  if (order.totals.couponValid && order.totals.discount > 0) {
    dom['receipt-discount-row'].hidden = false;
    dom['receipt-discount-label'].textContent = `Cupom (${state.appliedCoupon})`;
    dom['receipt-discount-value'].textContent = `− ${formatCurrency(order.totals.discount)}`;
  } else {
    dom['receipt-discount-row'].hidden = true;
  }
  dom['receipt-total'].textContent = formatCurrency(order.totals.total);

  const customerContainer = dom['receipt-customer'];
  customerContainer.innerHTML = '';
  const customerDetails = [
    ['Cliente', order.customerName],
    ['Localidade', order.customerLocation],
    ['Entrega', order.deliveryMethod],
    ['Pagamento', order.paymentMethod],
  ];
  if (order.notes) customerDetails.push(['Observações', order.notes]);

  customerDetails.forEach(([key, val]) => {
    const p = document.createElement('span');
    const strong = document.createElement('strong');
    strong.textContent = `${key}: `;
    p.append(strong, document.createTextNode(val));
    customerContainer.appendChild(p);
  });

  dom['receipt-whatsapp-link'].href = waUrl;
  dom['receipt-modal'].hidden = false;
  syncBodyScrollLock();
}

function handleCheckoutSubmit(event) {
  event.preventDefault();
  dom['checkout-error'].hidden = true;

  const totals = calculateCartTotals();
  if (totals.detailedItems.length === 0) {
    dom['checkout-error'].textContent = 'Adicione pelo menos um produto ao carrinho.';
    dom['checkout-error'].hidden = false;
    return;
  }

  const customerName = dom['customer-name'].value.trim();
  const customerLocation = dom['customer-location'].value.trim();
  const deliveryMethod = dom['delivery-method'].value;
  const paymentMethod = dom['payment-method'].value;
  const notes = dom['order-notes'].value.trim();

  if (customerName.length < 2) {
    dom['checkout-error'].textContent = 'Informe seu nome completo para continuar.';
    dom['checkout-error'].hidden = false;
    dom['customer-name'].focus();
    return;
  }

  if (customerLocation.length < 3) {
    dom['checkout-error'].textContent = 'Informe seu CEP ou cidade.';
    dom['checkout-error'].hidden = false;
    dom['customer-location'].focus();
    return;
  }

  const cleanPhone = String(CONFIG.whatsappNumber).replace(/\D/g, '');
  const now = new Date();
  const order = {
    code: generateOrderCode(),
    datetime: now.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }),
    customerName,
    customerLocation,
    deliveryMethod,
    paymentMethod,
    notes,
    totals,
  };

  const message = buildWhatsAppMessage(order);
  state.lastOrderText = message;
  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

  closeCartDrawer();
  renderReceiptModal(order, waUrl);

  // Tenta abrir o WhatsApp automaticamente (link no comprovante serve de fallback se houver bloqueador)
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  showToast('Pedido pronto! Comprovante gerado.', 'gold');
}

/* ==========================================================================
   Painel Administrativo (#admin) — Exportador de produtos.json
   ========================================================================== */
function openAdminModal() {
  dom['admin-modal'].hidden = false;
  dom['admin-login-error'].hidden = true;
  if (state.isAdminAuthenticated) {
    showAdminWorkspace();
  } else {
    dom['admin-login-view'].hidden = false;
    dom['admin-workspace-view'].hidden = true;
  }
  syncBodyScrollLock();
}

function closeAdminModal() {
  dom['admin-modal'].hidden = true;
  if (window.location.hash === '#admin') {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  syncBodyScrollLock();
}

function showAdminWorkspace() {
  dom['admin-login-view'].hidden = true;
  dom['admin-workspace-view'].hidden = false;
  updateAdminCategorySuggestions();
  renderAdminProductList();
  resetAdminProductForm();
}

function handleAdminLogin(event) {
  event.preventDefault();
  const password = dom['admin-password-input'].value;

  if (password !== CONFIG.adminPassword) {
    dom['admin-login-error'].textContent = 'Senha incorreta. Verifique em CONFIG.adminPassword (js/app.js).';
    dom['admin-login-error'].hidden = false;
    return;
  }

  state.isAdminAuthenticated = true;
  writeSessionAuth(true);
  dom['admin-password-input'].value = '';
  dom['admin-login-error'].hidden = true;
  showAdminWorkspace();
  showToast('Painel administrativo desbloqueado.', 'gold');
}

function handleAdminLogout() {
  state.isAdminAuthenticated = false;
  writeSessionAuth(false);
  dom['admin-login-view'].hidden = false;
  dom['admin-workspace-view'].hidden = true;
  showToast('Sessão administrativa encerrada.');
}

function updateAdminCategorySuggestions() {
  const datalist = dom['adm-category-list'];
  if (!datalist) return;
  datalist.innerHTML = '';

  const categories = getCategories().filter((c) => c !== 'Todos');
  categories.forEach((cat) => {
    const opt = document.createElement('option');
    opt.value = cat;
    datalist.appendChild(opt);
  });
}

function renderAdminProductList() {
  const container = dom['admin-product-list'];
  container.innerHTML = '';

  const q = normalizeText(state.adminSearchQuery);
  const filtered = state.products.filter((p) => {
    if (!q) return true;
    return normalizeText(`${p.id} ${p.nome} ${p.categoria}`).includes(q);
  });

  if (filtered.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'drawer-subtitle';
    empty.textContent = 'Nenhum produto encontrado.';
    container.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach((product) => {
    const row = document.createElement('div');
    row.className = 'admin-item-row';

    const img = document.createElement('img');
    img.className = 'admin-item-thumb';
    img.src = sanitizeImageUrl(product.imagem);
    img.alt = product.nome;
    img.onerror = () => {
      img.src = FALLBACK_IMAGE_URI;
    };

    const info = document.createElement('div');
    info.className = 'admin-item-info';

    const name = document.createElement('div');
    name.className = 'admin-item-name';
    name.textContent = product.nome;

    const meta = document.createElement('div');
    meta.className = 'admin-item-meta';
    meta.textContent = `${product.id} • ${formatCurrency(getEffectivePrice(product))} • Estoque: ${product.estoque}`;

    info.append(name, meta);

    const btns = document.createElement('div');
    btns.className = 'admin-item-btns';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-cyan-outline';
    editBtn.textContent = 'Editar';
    editBtn.addEventListener('click', () => fillAdminProductForm(product));

    const dupBtn = document.createElement('button');
    dupBtn.type = 'button';
    dupBtn.className = 'btn btn-ghost';
    dupBtn.textContent = 'Duplicar';
    dupBtn.addEventListener('click', () => duplicateAdminProduct(product));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger-ghost';
    delBtn.textContent = 'Excluir';
    delBtn.addEventListener('click', () => deleteAdminProduct(product.id));

    btns.append(editBtn, dupBtn, delBtn);
    row.append(img, info, btns);
    fragment.appendChild(row);
  });

  container.appendChild(fragment);
}

function generateNextProductId() {
  let maxNum = state.products.length;
  state.products.forEach((p) => {
    const match = String(p.id).match(/(\d+)$/);
    if (match) maxNum = Math.max(maxNum, parseInt(match[1], 10));
  });
  return `evolut-${String(maxNum + 1).padStart(3, '0')}`;
}

function resetAdminProductForm() {
  state.editingProductId = null;
  dom['admin-form-title'].textContent = 'Novo Produto';
  dom['admin-editing-id'].textContent = '';
  dom['adm-id'].value = generateNextProductId();
  dom['adm-category'].value = '';
  dom['adm-name'].value = '';
  dom['adm-description'].value = '';
  dom['adm-price-orig'].value = '';
  dom['adm-price-promo'].value = '';
  dom['adm-stock'].value = '10';
  dom['adm-badge'].value = '';
  dom['adm-featured'].checked = false;
  dom['adm-image'].value = './assets/img/prod-01.svg';
  dom['adm-preview'].src = './assets/img/prod-01.svg';
}

function fillAdminProductForm(product) {
  state.editingProductId = product.id;
  dom['admin-form-title'].textContent = 'Editar Produto';
  dom['admin-editing-id'].textContent = product.id;
  dom['adm-id'].value = product.id;
  dom['adm-category'].value = product.categoria;
  dom['adm-name'].value = product.nome;
  dom['adm-description'].value = product.descricao;
  dom['adm-price-orig'].value = String(product.precoOriginal);
  dom['adm-price-promo'].value = product.precoPromocional !== null ? String(product.precoPromocional) : '';
  dom['adm-stock'].value = String(product.estoque);
  dom['adm-badge'].value = product.badge || '';
  dom['adm-featured'].checked = Boolean(product.destaque);
  dom['adm-image'].value = product.imagem;
  dom['adm-preview'].src = sanitizeImageUrl(product.imagem);
}

function duplicateAdminProduct(product) {
  const copy = {
    ...product,
    id: generateNextProductId(),
    nome: `${product.nome} (Cópia)`,
  };
  state.products.push(copy);
  renderAdminProductList();
  renderCategoryPills();
  renderCatalog();
  fillAdminProductForm(copy);
  showToast('Produto duplicado! Lembre-se de exportar o JSON.', 'gold');
}

function deleteAdminProduct(productId) {
  const product = findProductById(productId);
  if (!product) return;

  const confirmed = window.confirm(`Deseja remover "${product.nome}" do catálogo?`);
  if (!confirmed) return;

  state.products = state.products.filter((p) => p.id !== productId);
  pruneCartAgainstProducts();
  renderAdminProductList();
  renderCategoryPills();
  renderCatalog();
  renderCart();

  if (state.editingProductId === productId) {
    resetAdminProductForm();
  }
  showToast('Produto removido da sessão. Exporte o JSON para salvar no GitHub.');
}

function handleAdminProductSubmit(event) {
  event.preventDefault();

  const rawPriceOrig = Number(dom['adm-price-orig'].value);
  const rawPricePromo = dom['adm-price-promo'].value.trim();
  const parsedPromo = rawPricePromo !== '' ? Number(rawPricePromo) : null;

  if (!Number.isFinite(rawPriceOrig) || rawPriceOrig <= 0) {
    showToast('Informe um preço original válido maior que zero.', 'error');
    return;
  }

  if (parsedPromo !== null && (!Number.isFinite(parsedPromo) || parsedPromo >= rawPriceOrig)) {
    showToast('O preço promocional deve ser menor que o preço original.', 'error');
    return;
  }

  const productData = normalizeProductObject(
    {
      id: dom['adm-id'].value.trim(),
      nome: dom['adm-name'].value.trim(),
      categoria: dom['adm-category'].value.trim(),
      descricao: dom['adm-description'].value.trim(),
      precoOriginal: rawPriceOrig,
      precoPromocional: parsedPromo,
      estoque: Number(dom['adm-stock'].value),
      destaque: dom['adm-featured'].checked,
      badge: dom['adm-badge'].value.trim(),
      imagem: dom['adm-image'].value.trim(),
    },
    state.products.length
  );

  if (state.editingProductId) {
    const idx = state.products.findIndex((p) => p.id === state.editingProductId);
    if (idx >= 0) {
      state.products[idx] = productData;
    } else {
      state.products.push(productData);
    }
    showToast('Produto atualizado na vitrine!', 'gold');
  } else {
    const exists = state.products.some((p) => p.id === productData.id);
    if (exists) {
      showToast(`Já existe um produto com o ID "${productData.id}".`, 'error');
      return;
    }
    state.products.push(productData);
    showToast('Novo produto cadastrado na vitrine!', 'gold');
  }

  renderAdminProductList();
  updateAdminCategorySuggestions();
  renderCategoryPills();
  renderCatalog();
  renderCart();
  resetAdminProductForm();
}

function getSerializedProductsJson() {
  return JSON.stringify(state.products, null, 2);
}

function exportProductsJson() {
  const jsonContent = getSerializedProductsJson();
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'produtos.json';
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Arquivo produtos.json baixado! Substitua em data/produtos.json no GitHub.', 'gold');
}

async function copyProductsJson() {
  try {
    await navigator.clipboard.writeText(getSerializedProductsJson());
    showToast('JSON copiado para a área de transferência!', 'gold');
  } catch {
    showToast('Não foi possível copiar automaticamente.', 'error');
  }
}

function handleImportJson(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!Array.isArray(parsed)) {
        throw new Error('O JSON deve conter uma lista (array) de produtos.');
      }
      state.products = parsed.map(normalizeProductObject);
      pruneCartAgainstProducts();
      renderAdminProductList();
      updateAdminCategorySuggestions();
      renderCategoryPills();
      renderCatalog();
      renderCart();
      resetAdminProductForm();
      showToast(`${state.products.length} produtos importados com sucesso!`, 'gold');
    } catch (err) {
      showToast(`Erro ao importar JSON: ${err.message}`, 'error');
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}

/* ==========================================================================
   Eventos Globais e Inicialização
   ========================================================================== */
function bindEvents() {
  // Ano dinâmico no rodapé
  if (dom['current-year']) {
    dom['current-year'].textContent = String(new Date().getFullYear());
  }

  // Navegação e Hero CTAs
  dom['nav-featured-btn'].addEventListener('click', () => {
    state.onlyFeatured = true;
    state.activeCategory = 'Todos';
    renderCategoryPills();
    renderCatalog();
    document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' });
  });

  const showOffers = () => {
    state.onlyFeatured = false;
    state.activeCategory = 'Todos';
    state.sortBy = 'offers';
    dom['sort-select'].value = 'offers';
    renderCategoryPills();
    renderCatalog();
    document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' });
  };

  dom['hero-offers-btn'].addEventListener('click', showOffers);
  dom['mobile-offers-btn'].addEventListener('click', showOffers);

  dom['mobile-search-btn'].addEventListener('click', () => {
    document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => dom['search-input'].focus(), 250);
  });

  dom['hero-coupon-btn'].addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('EVOLUT10');
      showToast('Cupom EVOLUT10 copiado! Cole no carrinho.', 'gold');
    } catch {
      showToast('Use o cupom EVOLUT10 no carrinho (10% OFF).', 'gold');
    }
  });

  // Busca e ordenação
  dom['search-input'].addEventListener('input', (event) => {
    state.searchQuery = event.target.value;
    dom['search-clear'].hidden = state.searchQuery.length === 0;
    renderCatalog();
  });

  dom['search-clear'].addEventListener('click', () => {
    state.searchQuery = '';
    dom['search-input'].value = '';
    dom['search-clear'].hidden = true;
    dom['search-input'].focus();
    renderCatalog();
  });

  dom['sort-select'].addEventListener('change', (event) => {
    state.sortBy = event.target.value;
    renderCatalog();
  });

  dom['reset-filters-btn'].addEventListener('click', () => {
    state.searchQuery = '';
    state.activeCategory = 'Todos';
    state.onlyFeatured = false;
    state.sortBy = 'relevance';
    dom['search-input'].value = '';
    dom['search-clear'].hidden = true;
    dom['sort-select'].value = 'relevance';
    renderCategoryPills();
    renderCatalog();
  });

  dom['retry-load-btn'].addEventListener('click', loadProducts);

  // Modal de Produto
  dom['pm-qty-minus'].addEventListener('click', () => adjustModalQuantity(-1));
  dom['pm-qty-plus'].addEventListener('click', () => adjustModalQuantity(1));
  dom['pm-add-btn'].addEventListener('click', () => {
    const qty = parseInt(dom['pm-qty-input'].value, 10) || 1;
    addToCart(state.selectedProductId, qty);
    closeModalById('product-modal');
    openCartDrawer();
  });

  // Carrinho
  dom['header-cart-btn'].addEventListener('click', openCartDrawer);
  dom['mobile-cart-btn'].addEventListener('click', openCartDrawer);
  dom['close-cart-btn'].addEventListener('click', closeCartDrawer);
  dom['cart-overlay'].addEventListener('click', closeCartDrawer);
  dom['empty-cart-browse-btn'].addEventListener('click', () => {
    closeCartDrawer();
    document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' });
  });

  dom['clear-cart-btn'].addEventListener('click', () => {
    if (window.confirm('Deseja limpar todos os itens do carrinho?')) {
      clearCart();
    }
  });

  dom['apply-coupon-btn'].addEventListener('click', () => applyCoupon(dom['coupon-input'].value));
  dom['coupon-input'].addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      applyCoupon(dom['coupon-input'].value);
    }
  });
  dom['remove-coupon-btn'].addEventListener('click', removeCoupon);

  dom['checkout-form'].addEventListener('submit', handleCheckoutSubmit);

  // Comprovante
  dom['receipt-copy-btn'].addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(state.lastOrderText);
      showToast('Resumo do pedido copiado!', 'gold');
    } catch {
      showToast('Não foi possível copiar o resumo.', 'error');
    }
  });

  dom['receipt-new-order-btn'].addEventListener('click', () => {
    clearCart();
    closeModalById('receipt-modal');
    dom['checkout-form'].reset();
    showToast('Carrinho limpo! Pronto para um novo pedido.');
  });

  // Fechamento genérico de modais
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModalById(btn.dataset.closeModal));
  });

  ['product-modal', 'receipt-modal', 'admin-modal'].forEach((modalId) => {
    dom[modalId].addEventListener('click', (event) => {
      if (event.target === dom[modalId]) {
        if (modalId === 'admin-modal') closeAdminModal();
        else closeModalById(modalId);
      }
    });
  });

  // Tecla Escape fecha modais e drawer
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!dom['admin-modal'].hidden) closeAdminModal();
    else if (!dom['receipt-modal'].hidden) closeModalById('receipt-modal');
    else if (!dom['product-modal'].hidden) closeModalById('product-modal');
    else if (dom['cart-drawer'].classList.contains('is-open')) closeCartDrawer();
  });

  // Painel Admin (#admin)
  dom['admin-close-btn'].addEventListener('click', closeAdminModal);
  dom['admin-login-form'].addEventListener('submit', handleAdminLogin);
  dom['admin-logout-btn'].addEventListener('click', handleAdminLogout);
  dom['admin-new-btn'].addEventListener('click', resetAdminProductForm);
  dom['admin-reset-form-btn'].addEventListener('click', resetAdminProductForm);
  dom['admin-product-form'].addEventListener('submit', handleAdminProductSubmit);
  dom['admin-export-btn'].addEventListener('click', exportProductsJson);
  dom['admin-copy-json-btn'].addEventListener('click', copyProductsJson);
  dom['admin-import-input'].addEventListener('change', handleImportJson);

  dom['admin-search-input'].addEventListener('input', (event) => {
    state.adminSearchQuery = event.target.value;
    renderAdminProductList();
  });

  dom['adm-image'].addEventListener('input', (event) => {
    dom['adm-preview'].src = sanitizeImageUrl(event.target.value);
  });

  dom['adm-preview'].addEventListener('error', () => {
    dom['adm-preview'].src = FALLBACK_IMAGE_URI;
  });

  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#admin') {
      openAdminModal();
    }
  });
}

function init() {
  cacheDomReferences();
  initDnaBackground(dom['dna-canvas']);
  bindEvents();
  renderCart();
  loadProducts();

  if (window.location.hash === '#admin') {
    openAdminModal();
  }
}

init();
