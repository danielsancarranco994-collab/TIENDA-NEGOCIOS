import {
  apiRequest,
  buildProductPromo,
  closeTopLayer,
  enableDialogLightDismiss,
  escapeHtml,
  formatDate,
  formatFileSize,
  formatMoney,
  hydrateLazyImages,
  initPasswordToggles,
  initPwaInstall,
  initThemeToggle,
  renderMediaPreview,
  renderStars,
  setButtonLoading,
  showToast,
  uploadFileWithProgress,
  whatsappLink,
  registerPWA
} from './api.js?v=20261224-2';

const STORAGE_CUSTOMER_KEY = 'eliu_customer_v1';
const STORAGE_TOKEN_KEY = 'eliu_customer_token_v1';
const STORAGE_CART_KEY = 'eliu_cart_v1';
const STORAGE_VIEW_KEY = 'eliu_view_mode_v1';
const VISIBLE_BATCH = 24;

const state = {
  products: [],
  productsLoaded: false,
  googleClientId: '',
  activeCategory: 'Todos',
  search: '',
  sort: 'newest',
  viewMode: localStorage.getItem(STORAGE_VIEW_KEY) === 'list' ? 'list' : 'grid',
  visibleCount: VISIBLE_BATCH,
  customer: loadJson(STORAGE_CUSTOMER_KEY, null),
  customerToken: localStorage.getItem(STORAGE_TOKEN_KEY) || '',
  cart: loadJson(STORAGE_CART_KEY, []),
  customerOrders: [],
  purchasedProductIds: new Set(),
  ratingsByProduct: {},
  pendingProductId: null,
  selectedStars: 5,
  paymentConfig: null,
  selectedPaymentMethodId: 'yape',
  deliveryType: 'envio',
  uploadedReceipt: null
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveCustomerSession(customer, token = '') {
  state.customer = customer;
  state.customerToken = customer ? token : '';
  if (customer && token) {
    localStorage.setItem(STORAGE_CUSTOMER_KEY, JSON.stringify(customer));
    localStorage.setItem(STORAGE_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(STORAGE_CUSTOMER_KEY);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
  }
  updateHeaderCustomerUI();
}

function customerApi(url, options = {}) {
  return apiRequest(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(state.customerToken ? { 'X-Customer-Token': state.customerToken } : {})
    }
  });
}

function saveCart() {
  localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(state.cart));
  updateCartUI();
}

// DOM refs
const searchInput = document.getElementById('searchInput');
const categoryPills = document.getElementById('categoryPills');
const sortSelect = document.getElementById('sortSelect');
const productsGrid = document.getElementById('productsGrid');
const productsSummary = document.getElementById('productsSummary');
const statProducts = document.getElementById('statProducts');
const statCategories = document.getElementById('statCategories');
const statInStock = document.getElementById('statInStock');
const heroCartBtn = document.getElementById('heroCartBtn');
const customerBtn = document.getElementById('customerBtn');
const registerTopBtn = document.getElementById('registerTopBtn');
const shareStoreBtn = document.getElementById('shareStoreBtn');
const myOrdersBtn = document.getElementById('myOrdersBtn');
const cartBtn = document.getElementById('cartBtn');
const cartCount = document.getElementById('cartCount');
const mobileCartBadge = document.getElementById('mobileCartBadge');
const mobileAccountLabel = document.getElementById('mobileAccountLabel');

const registerDialog = document.getElementById('registerDialog');
const authModalTitle = document.getElementById('authModalTitle');
const accountProfileView = document.getElementById('accountProfileView');
const authFormsView = document.getElementById('authFormsView');
const profileAvatar = document.getElementById('profileAvatar');
const profileName = document.getElementById('profileName');
const profileGoogleBadge = document.getElementById('profileGoogleBadge');
const profileUsername = document.getElementById('profileUsername');
const profileEmailTag = document.getElementById('profileEmailTag');
const profilePhone = document.getElementById('profilePhone');
const profileUpdateForm = document.getElementById('profileUpdateForm');
const editProfileName = document.getElementById('editProfileName');
const editProfileEmail = document.getElementById('editProfileEmail');
const editProfilePhone = document.getElementById('editProfilePhone');
const editProfileAddress = document.getElementById('editProfileAddress');
const editProfilePassword = document.getElementById('editProfilePassword');
const saveProfileBtn = document.getElementById('saveProfileBtn');

const authModeTabs = document.getElementById('authModeTabs');
const authTabLogin = document.getElementById('authTabLogin');
const authTabRegister = document.getElementById('authTabRegister');
const authAlertBox = document.getElementById('authAlertBox');

const goToRegisterBtn = document.getElementById('goToRegisterBtn');
const goToLoginBtn = document.getElementById('goToLoginBtn');
const registerForm = document.getElementById('registerForm');
const customerLoginForm = document.getElementById('customerLoginForm');
const custNameInput = document.getElementById('custName');
const custEmailInput = document.getElementById('custEmail');
const custPhoneInput = document.getElementById('custPhone');
const custAddressInput = document.getElementById('custAddress');
const custUsernameInput = document.getElementById('custUsername');
const custPasswordInput = document.getElementById('custPassword');
const custPasswordConfirmInput = document.getElementById('custPasswordConfirm');
const acceptLegalTerms = document.getElementById('acceptLegalTerms');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const registerSubmitBtn = document.getElementById('registerSubmitBtn');
const termsDialog = document.getElementById('termsDialog');
const privacyDialog = document.getElementById('privacyDialog');

initThemeToggle();
const loginUsernameInput = document.getElementById('loginUsername');
const loginPasswordInput = document.getElementById('loginPassword');
const logoutCustomerBtn = document.getElementById('logoutCustomerBtn');

const productDialog = document.getElementById('productDialog');
const detailTitle = document.getElementById('detailTitle');
const productDetailBody = document.getElementById('productDetailBody');

const ordersDialog = document.getElementById('ordersDialog');
const myOrdersBody = document.getElementById('myOrdersBody');

const rateDialog = document.getElementById('rateDialog');
const rateForm = document.getElementById('rateForm');
const rateProductId = document.getElementById('rateProductId');
const rateProductName = document.getElementById('rateProductName');
const rateComment = document.getElementById('rateComment');
const starPicker = document.getElementById('starPicker');

const cartDrawer = document.getElementById('cartDrawer');
const cartItemsEl = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const cartCustomerSummary = document.getElementById('cartCustomerSummary');
const cartPaymentSection = document.getElementById('cartPaymentSection');
const cartMissingPhoneBox = document.getElementById('cartMissingPhoneBox');
const cartPhoneInput = document.getElementById('cartPhoneInput');
const cartAddressFieldWrap = document.getElementById('cartAddressFieldWrap');
const cartAddressInput = document.getElementById('cartAddressInput');
const cartNotesInput = document.getElementById('cartNotesInput');
const paymentMethodPills = document.getElementById('paymentMethodPills');
const paymentDestinationBox = document.getElementById('paymentDestinationBox');
const paymentRefInput = document.getElementById('paymentRefInput');
const selectReceiptBtn = document.getElementById('selectReceiptBtn');
const receiptDropzone = document.getElementById('receiptDropzone');
const receiptFileInput = document.getElementById('receiptFileInput');
const receiptUploadProgress = document.getElementById('receiptUploadProgress');
const receiptUploadName = document.getElementById('receiptUploadName');
const receiptUploadPct = document.getElementById('receiptUploadPct');
const receiptUploadFill = document.getElementById('receiptUploadFill');
const receiptUploadStatus = document.getElementById('receiptUploadStatus');
const receiptUploadSize = document.getElementById('receiptUploadSize');
const receiptPreviewBox = document.getElementById('receiptPreviewBox');
const checkoutBtn = document.getElementById('checkoutBtn');
const installAppBtn = document.getElementById('installAppBtn');
const installAppDialog = document.getElementById('installAppDialog');

const receiptViewDialog = document.getElementById('receiptViewDialog');
const receiptViewTitle = document.getElementById('receiptViewTitle');
const receiptViewBody = document.getElementById('receiptViewBody');

[registerDialog, productDialog, ordersDialog, rateDialog, cartDrawer, receiptViewDialog, termsDialog, privacyDialog, installAppDialog]
  .filter(Boolean)
  .forEach(enableDialogLightDismiss);

document.querySelectorAll('[data-open-legal]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const id = btn.getAttribute('data-open-legal');
    const dialog = document.getElementById(id);
    if (dialog && typeof dialog.showModal === 'function') {
      dialog.showModal();
    }
  });
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-close');
    closeTopLayer(document.getElementById(id));
  });
});

let loadMoreObserver = null;

function applyViewMode(mode) {
  state.viewMode = mode === 'list' ? 'list' : 'grid';
  try {
    localStorage.setItem(STORAGE_VIEW_KEY, state.viewMode);
  } catch {
    // ignore
  }
  productsGrid.classList.toggle('view-list', state.viewMode === 'list');
  document.querySelectorAll('[data-view-mode]').forEach((btn) => {
    const active = btn.getAttribute('data-view-mode') === state.viewMode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

document.querySelectorAll('[data-view-mode]').forEach((btn) => {
  btn.addEventListener('click', () => applyViewMode(btn.getAttribute('data-view-mode')));
});
applyViewMode(state.viewMode);

function renderProductSkeletons(count = 8) {
  productsGrid.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <div class="skeleton-card" aria-hidden="true">
        <div class="skeleton skeleton-media"></div>
        <div class="skeleton-body">
          <div class="skeleton skeleton-line w-40"></div>
          <div class="skeleton skeleton-line h-lg w-80"></div>
          <div class="skeleton skeleton-line w-100"></div>
          <div class="skeleton skeleton-line w-60"></div>
          <div class="skeleton-footer">
            <div class="skeleton skeleton-line h-lg w-40"></div>
            <div class="skeleton skeleton-btn"></div>
          </div>
        </div>
      </div>`
    )
    .join('');
}

function updateHeaderCustomerUI() {
  if (state.customer) {
    const firstName = state.customer.name.split(' ')[0];
    customerBtn.textContent = `👤 ${firstName}`;
    if (mobileAccountLabel) mobileAccountLabel.textContent = firstName;
    registerTopBtn?.classList.add('hidden');
    myOrdersBtn.classList.remove('hidden');
  } else {
    customerBtn.textContent = '👤 Iniciar sesión';
    if (mobileAccountLabel) mobileAccountLabel.textContent = 'Mi Cuenta';
    registerTopBtn?.classList.remove('hidden');
    myOrdersBtn.classList.add('hidden');
  }
}

async function verifyCustomerSession() {
  if (!state.customerToken) {
    if (state.customer) saveCustomerSession(null, '');
    return;
  }
  try {
    const data = await customerApi('/api/customers/session');
    if (data.authenticated && data.customer) {
      saveCustomerSession(data.customer, state.customerToken);
    } else {
      saveCustomerSession(null, '');
    }
  } catch {
    saveCustomerSession(null, '');
  }
}

function renderProductsLoading() {
  if (productsSummary) productsSummary.textContent = 'Cargando productos...';
  if (!productsGrid) return;
  renderProductSkeletons(8);
}

async function fetchProducts() {
  if (!state.productsLoaded) renderProductsLoading();
  const [prodData, payData] = await Promise.all([
    apiRequest('/api/products'),
    apiRequest('/api/payment-config').catch(() => ({ paymentConfig: null }))
  ]);
  state.products = prodData.products || [];
  state.productsLoaded = true;
  if (payData.paymentConfig) {
    state.paymentConfig = payData.paymentConfig;
  }
  updateWhatsAppFab();
  updateStoreStats();
  renderCategories();
  renderProducts();
  updateCartUI();
}

async function fetchCustomerOrders() {
  if (!state.customer || !state.customerToken) {
    state.customerOrders = [];
    state.purchasedProductIds = new Set();
    state.ratingsByProduct = {};
    return;
  }
  try {
    const data = await customerApi(`/api/customers/${encodeURIComponent(state.customer.id)}/orders`);
    state.customerOrders = data.orders || [];
    state.purchasedProductIds = new Set(data.purchasedProductIds || []);
    state.ratingsByProduct = data.ratingsByProduct || {};
  } catch {
    saveCustomerSession(null, '');
  }
}

function updateStoreStats() {
  const total = state.products.length;
  const categories = new Set(state.products.map((p) => p.category || 'General')).size;
  const inStock = state.products.filter((p) => Number(p.stock) > 0).length;
  if (statProducts) statProducts.textContent = String(total);
  if (statCategories) statCategories.textContent = String(categories);
  if (statInStock) statInStock.textContent = String(inStock);
}

function renderCategories() {
  const cats = ['Todos', ...Array.from(new Set(state.products.map((p) => p.category || 'General')))];
  if (!cats.includes(state.activeCategory)) state.activeCategory = 'Todos';

  categoryPills.innerHTML = cats
    .map(
      (cat) =>
        `<button type="button" class="pill ${cat === state.activeCategory ? 'active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
    )
    .join('');

  categoryPills.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.getAttribute('data-cat');
      renderCategories();
      renderProducts(true);
    });
  });
}

function getFilteredProducts() {
  const q = state.search.trim().toLowerCase();
  let list = state.products.filter((p) => {
    if (state.activeCategory !== 'Todos' && (p.category || 'General') !== state.activeCategory) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      p.name,
      p.category,
      p.referenceCode,
      p.description,
      ...(p.references || []),
      ...(p.details || []).map((d) => `${d.label} ${d.value}`)
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else if (state.sort === 'rating-desc') list.sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0));
  else {
    list.sort((a, b) => {
      if (Boolean(b.featured) !== Boolean(a.featured)) return b.featured ? 1 : -1;
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
  }

  return list;
}

function formatBadgeText(media) {
  const kind = media?.kind || 'image';
  if (kind === 'video') return '🎬 Video';
  if (kind === 'pdf') return '📄 PDF';
  if (kind === 'audio') return '🎵 Audio';
  if (kind === 'file') return '📎 Archivo';
  return '📷 Foto';
}

function renderProducts(resetBatch = false) {
  if (resetBatch) state.visibleCount = VISIBLE_BATCH;
  if (loadMoreObserver) {
    loadMoreObserver.disconnect();
    loadMoreObserver = null;
  }

  const list = getFilteredProducts();
  updateWhatsAppFab();
  updateStoreStats();
  if (productsSummary) {
    const total = state.products.length;
    const label = list.length === 1 ? 'producto' : 'productos';
    const extra = state.activeCategory !== 'Todos' ? ` en "${state.activeCategory}"` : '';
    productsSummary.textContent = total
      ? `Mostrando ${Math.min(state.visibleCount, list.length)} de ${list.length} ${label}${extra} (${total} en catálogo).`
      : 'Aún no hay productos publicados. Cuando se agreguen, aparecerán aquí.';
  }
  if (!list.length) {
    productsGrid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div style="font-size:2rem;margin-bottom:8px;">🔎</div>
        <h3>No encontramos productos con ese criterio</h3>
        <p>Prueba otra búsqueda o selecciona otra categoría.</p>
      </div>`;
    return;
  }

  const visibleItems = list.slice(0, state.visibleCount);
  const remaining = list.length - visibleItems.length;

  productsGrid.innerHTML =
    visibleItems
      .map((p, index) => {
        const stockClass = p.stock === 0 ? 'stock-out' : p.stock <= 5 ? 'stock-low' : 'stock-ok';
        const stockLabel = p.stock === 0 ? 'Agotado' : `${p.stock} disp.`;
        const ratingText = p.ratingCount
          ? `<span class="stars">${renderStars(p.avgRating)}</span> <strong>${p.avgRating}</strong> <span class="text-muted">(${p.ratingCount})</span>`
          : `<span class="text-muted">Sin calificaciones aún</span>`;
        const hasDiscount = Number(p.oldPrice) > Number(p.price);
        const discountPct = hasDiscount ? Math.round(((Number(p.oldPrice) - Number(p.price)) / Number(p.oldPrice)) * 100) : 0;
        // Defer off-screen rendering only for below-the-fold cards (index >= 8)
        const deferredClass = index >= 8 ? ' product-card-deferred' : '';

        return `
        <article class="product-card${deferredClass}" data-id="${escapeHtml(p.id)}">
          <div class="product-media" data-action="detail">
            ${renderMediaPreview(p.media, p.name, true)}
            <span class="media-badge">${formatBadgeText(p.media)}</span>
            <span class="stock-badge ${stockClass}">${stockLabel}</span>
            ${hasDiscount ? `<span class="promo-badge-discount">🔥 -${discountPct}%</span>` : ''}
            ${p.featured ? `<span class="promo-badge-featured">⭐ Destacado</span>` : ''}
          </div>
          <div class="product-body">
            <div class="product-meta-row">
              <span>${escapeHtml(p.category || 'General')}</span>
              <span class="ref-tag">${escapeHtml(p.referenceCode || '')}</span>
            </div>
            <h3 class="product-title" data-action="detail">${escapeHtml(p.name)}</h3>
            <p class="product-desc">${escapeHtml(p.description || 'Sin descripción.')}</p>
            <div class="rating-row">${ratingText}</div>
            <div class="product-footer">
              <div>
                ${hasDiscount ? `<span class="price-old">${formatMoney(p.oldPrice)}</span>` : ''}
                <span class="price">${formatMoney(p.price)}</span>
              </div>
              <div class="product-actions">
                <button type="button" class="btn btn-secondary btn-sm share-icon-btn desk-only-btn" data-action="share" title="Compartir producto">📢</button>
                <button type="button" class="btn btn-secondary btn-sm desk-only-btn" data-action="detail">Detalles</button>
                <button type="button" class="btn btn-primary btn-sm desk-only-btn" data-action="add" ${p.stock === 0 ? 'disabled' : ''}>
                  + Carrito
                </button>
                <button type="button" class="btn btn-whatsapp btn-sm mob-wa-btn" data-action="wa">
                  Pedir por WhatsApp 💬
                </button>
                <button type="button" class="btn btn-secondary btn-sm mob-cart-btn" data-action="add" title="Agregar al carrito" aria-label="Agregar al carrito" ${p.stock === 0 ? 'disabled' : ''}>
                  🛒
                </button>
              </div>
            </div>
          </div>
        </article>`;
      })
      .join('') +
    (remaining > 0
      ? `<div class="virtual-load-more" id="virtualLoadMore">
          <button type="button" id="loadMoreProductsBtn" class="btn btn-secondary">
            Cargar más productos (${remaining} restantes)
          </button>
          <span class="virtual-load-hint">Mostrando ${visibleItems.length} de ${list.length}</span>
        </div>`
      : '');

  hydrateLazyImages(productsGrid);

  const loadMoreBtn = document.getElementById('loadMoreProductsBtn');
  const sentinel = document.getElementById('virtualLoadMore');
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      state.visibleCount += VISIBLE_BATCH;
      renderProducts(false);
    });
  }
  if (sentinel && 'IntersectionObserver' in window) {
    loadMoreObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          state.visibleCount += VISIBLE_BATCH;
          renderProducts(false);
        }
      },
      { rootMargin: '260px 0px' }
    );
    loadMoreObserver.observe(sentinel);
  }

  productsGrid.querySelectorAll('.product-card').forEach((card) => {
    const id = card.getAttribute('data-id');
    card.querySelectorAll('[data-action="detail"]').forEach((el) => {
      el.addEventListener('click', () => openProductDetail(id));
    });
    card.querySelectorAll('[data-action="add"]').forEach((addBtn) => {
      addBtn.addEventListener('click', () => handleAddToCart(id));
    });
    const waBtn = card.querySelector('[data-action="wa"]');
    if (waBtn) {
      waBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const prod = state.products.find((item) => item.id === id);
        if (!prod) return;
        const storePhone = state.paymentConfig?.storeWhatsapp || '+51 987 654 321';
        const customerLine = state.customer
          ? `Soy ${state.customer.name} (${state.customer.phone || state.customer.email || ''}). `
          : '';
        const msg = `Hola, ${customerLine}me interesa pedir: *${prod.name}* (${formatMoney(prod.price)}) - Ref: ${prod.referenceCode || prod.id}.`;
        window.open(whatsappLink(storePhone, msg), '_blank', 'noopener');
      });
    }
    const shareBtn = card.querySelector('[data-action="share"]');
    if (shareBtn) {
      shareBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        shareProduct(id);
      });
    }
  });
}

function openProductDetail(productId) {
  const p = state.products.find((item) => item.id === productId);
  if (!p) return;

  detailTitle.textContent = p.name;
  const canRate = state.customer && state.purchasedProductIds.has(p.id);
  const myRating = state.ratingsByProduct[p.id];

  const refsHtml =
    p.references && p.references.length
      ? `<ul class="ref-list">${p.references.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>`
      : `<p class="text-muted" style="margin:0;font-size:0.86rem;">Sin referencias adicionales.</p>`;

  const detailsHtml =
    p.details && p.details.length
      ? `<table class="specs-table">${p.details
          .map((d) => `<tr><td>${escapeHtml(d.label)}</td><td>${escapeHtml(d.value)}</td></tr>`)
          .join('')}</table>`
      : `<p class="text-muted" style="margin:0;font-size:0.86rem;">Sin especificaciones adicionales.</p>`;

  const reviewsHtml =
    p.ratings && p.ratings.length
      ? p.ratings
          .map(
            (r) => `
          <div class="review-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
              <strong>${escapeHtml(r.customerName)}</strong>
              <span class="stars">${renderStars(r.stars)}</span>
            </div>
            <p style="margin:0 0 4px;font-size:0.9rem;">${escapeHtml(r.comment || 'Calificación sin comentario.')}</p>
            <small class="text-muted">${formatDate(r.updatedAt || r.createdAt)}</small>
          </div>`
          )
          .join('')
      : `<p class="text-muted" style="margin:0;font-size:0.88rem;">Aún no hay reseñas para este producto.</p>`;

  productDetailBody.innerHTML = `
    <div class="detail-grid">
      <div>
        <div class="detail-media-box">
          ${renderMediaPreview(p.media, p.name, false)}
        </div>
        ${
          p.media?.url && p.media.kind !== 'image'
            ? `<div style="margin-top:8px;text-align:center;">
                <a href="${escapeHtml(p.media.url)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Abrir / Descargar archivo original</a>
              </div>`
            : ''
        }
      </div>

      <div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
          <span class="pill active" style="cursor:default;padding:4px 10px;font-size:0.78rem;">${escapeHtml(p.category || 'General')}</span>
          <span class="ref-tag">${escapeHtml(p.referenceCode || '')}</span>
          <span class="text-muted" style="font-size:0.82rem;">Stock: <strong>${p.stock}</strong></span>
        </div>

        <div style="margin:6px 0 10px;">
          ${Number(p.oldPrice) > Number(p.price) ? `<span class="price-old" style="font-size:0.95rem;">Antes: ${formatMoney(p.oldPrice)}</span>` : ''}
          <div class="price" style="font-size:1.7rem;">${formatMoney(p.price)}</div>
        </div>

        <div class="rating-row" style="margin-bottom:12px;">
          ${
            p.ratingCount
              ? `<span class="stars" style="font-size:1.1rem;">${renderStars(p.avgRating)}</span> <strong>${p.avgRating} / 5</strong> <span class="text-muted">(${p.ratingCount} opiniones)</span>`
              : `<span class="text-muted">Sin calificaciones todavía</span>`
          }
        </div>

        <p style="margin:0 0 16px;font-size:0.94rem;">${escapeHtml(p.description || 'Sin descripción.')}</p>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button id="detailAddBtn" type="button" class="btn btn-primary" ${p.stock === 0 ? 'disabled' : ''}>
            🛒 Agregar al carrito
          </button>
          <button id="detailShareWaBtn" type="button" class="btn btn-whatsapp btn-sm">
            📢 Compartir en WhatsApp
          </button>
          <button id="detailCopyLinkBtn" type="button" class="btn btn-secondary btn-sm">
            🔗 Copiar enlace
          </button>
          ${
            canRate
              ? `<button id="detailRateBtn" type="button" class="btn btn-secondary btn-sm">
                  ⭐ ${myRating ? 'Editar mi calificación' : 'Calificar producto'}
                </button>`
              : ''
          }
        </div>
        ${
          !canRate
            ? `<p class="field-hint" style="margin-top:8px;">💡 Podrás calificar este producto una vez que lo compres.</p>`
            : ''
        }
      </div>
    </div>

    <div class="detail-section">
      <h4>Referencias del producto</h4>
      ${refsHtml}
    </div>

    <div class="detail-section">
      <h4>Detalles y especificaciones</h4>
      ${detailsHtml}
    </div>

    <div class="detail-section">
      <h4>Calificaciones de compradores (${p.ratingCount || 0})</h4>
      ${reviewsHtml}
    </div>
  `;

  document.getElementById('detailAddBtn')?.addEventListener('click', () => {
    closeTopLayer(productDialog);
    handleAddToCart(p.id);
  });

  document.getElementById('detailRateBtn')?.addEventListener('click', () => {
    closeTopLayer(productDialog);
    openRateDialog(p.id, p.name);
  });

  document.getElementById('detailShareWaBtn')?.addEventListener('click', () => {
    const promo = buildProductPromo(p);
    window.open(`https://wa.me/?text=${encodeURIComponent(promo.text)}`, '_blank', 'noopener');
  });

  document.getElementById('detailCopyLinkBtn')?.addEventListener('click', async () => {
    const promo = buildProductPromo(p);
    try {
      await navigator.clipboard.writeText(promo.url);
      showToast('Enlace directo del producto copiado.', 'success');
    } catch {
      showToast(promo.url, 'info');
    }
  });

  hydrateLazyImages(productDetailBody);
  productDialog.showModal();
}

function handleAddToCart(productId) {
  const product = state.products.find((p) => p.id === productId);
  if (!product) return;
  if (product.stock <= 0) {
    showToast('Este producto está agotado.', 'error');
    return;
  }

  // Mandatory basic customer registration before adding to cart
  if (!state.customer) {
    state.pendingProductId = productId;
    showToast('Inicia sesión o continúa con tu correo de Google para agregar al carrito.', 'info');
    openRegisterDialog('register');
    return;
  }

  addProductToCartConfirmed(product);
}

function addProductToCartConfirmed(product) {
  const existing = state.cart.find((item) => item.productId === product.id);
  if (existing) {
    if (existing.quantity >= product.stock) {
      showToast(`Ya tienes el máximo disponible (${product.stock}) en tu carrito.`, 'error');
      return;
    }
    existing.quantity += 1;
  } else {
    state.cart.push({ productId: product.id, quantity: 1 });
  }
  saveCart();
  showToast(`"${product.name}" agregado al carrito.`, 'success');
}

function setAuthAlert(message = '', type = 'error') {
  if (!authAlertBox) return;
  if (!message) {
    authAlertBox.classList.add('hidden');
    authAlertBox.textContent = '';
    return;
  }
  authAlertBox.className = `inline-alert ${type === 'success' ? 'inline-alert-success' : 'inline-alert-error'}`;
  authAlertBox.textContent = message;
}

async function shareProduct(productId) {
  const p = state.products.find((item) => item.id === productId);
  if (!p) return;
  const promo = buildProductPromo(p);
  if (navigator.share) {
    try {
      await navigator.share({ title: p.name, text: promo.text, url: promo.url });
      return;
    } catch {
      // user cancelled or unsupported fallback
    }
  }
  try {
    await navigator.clipboard.writeText(promo.text);
    showToast('Texto promocional y enlace copiados para compartir.', 'success');
  } catch {
    window.open(`https://wa.me/?text=${encodeURIComponent(promo.text)}`, '_blank', 'noopener');
  }
}

shareStoreBtn?.addEventListener('click', async () => {
  const url = window.location.origin;
  const text = `🛍️ Explora el catálogo de *Negocios & S.R* y haz tu pedido en línea aquí: ${url}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Negocios & S.R', text, url });
      return;
    } catch {
      // fallback to copy
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast('Enlace de la tienda copiado para compartir.', 'success');
  } catch {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }
});

function switchAuthMode(mode) {
  setAuthAlert('');
  const isRegister = mode === 'register';
  authModalTitle.textContent = isRegister ? 'Registrarse como Cliente' : 'Iniciar Sesión';
  authModeTabs?.classList.remove('hidden');
  if (authTabLogin && authTabRegister) {
    authTabLogin.classList.toggle('active', !isRegister);
    authTabLogin.setAttribute('aria-selected', String(!isRegister));
    authTabRegister.classList.toggle('active', isRegister);
    authTabRegister.setAttribute('aria-selected', String(isRegister));
  }
  registerForm.classList.toggle('hidden', !isRegister);
  customerLoginForm.classList.toggle('hidden', isRegister);
  (isRegister ? custNameInput : loginUsernameInput)?.focus();
}

goToRegisterBtn.addEventListener('click', () => switchAuthMode('register'));
goToLoginBtn.addEventListener('click', () => switchAuthMode('login'));
authTabLogin?.addEventListener('click', () => switchAuthMode('login'));
authTabRegister?.addEventListener('click', () => switchAuthMode('register'));
registerTopBtn?.addEventListener('click', () => openRegisterDialog('register'));

function populateProfileModal() {
  if (!state.customer) return;
  const c = state.customer;
  profileName.textContent = c.name || 'Cliente';
  profileUsername.textContent = c.username ? `@${c.username}` : '';
  profileUsername.classList.toggle('hidden', !c.username);
  if (profileEmailTag) {
    profileEmailTag.textContent = c.email ? `📧 ${c.email}` : '';
  }
  const isGoogleUser = c.authProvider === 'google' || c.authProvider === 'google-email' || Boolean(c.googleId);
  profileGoogleBadge?.classList.toggle('hidden', !isGoogleUser);
  profilePhone.textContent = c.phone
    ? `📱 WhatsApp: ${c.phone}`
    : '📱 Agrega tu WhatsApp abajo para coordinar entregas';

  if (profileAvatar) {
    if (c.avatarUrl) {
      profileAvatar.innerHTML = `<img src="${escapeHtml(c.avatarUrl)}" alt="${escapeHtml(c.name)}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;" />`;
    } else {
      const initial = String(c.name || c.email || 'U').trim().charAt(0).toUpperCase();
      profileAvatar.textContent = initial || '👤';
    }
  }
  if (editProfileName) editProfileName.value = c.name || '';
  if (editProfileEmail) editProfileEmail.value = c.email || '';
  if (editProfilePhone) editProfilePhone.value = c.phone || '';
  if (editProfileAddress) editProfileAddress.value = c.address || '';
  if (editProfilePassword) editProfilePassword.value = '';
}

function openRegisterDialog(defaultMode = 'login') {
  if (state.customer && state.customerToken) {
    authModalTitle.textContent = 'Mi Cuenta';
    accountProfileView.classList.remove('hidden');
    authFormsView.classList.add('hidden');
    populateProfileModal();
    registerDialog.showModal();
  } else {
    accountProfileView.classList.add('hidden');
    authFormsView.classList.remove('hidden');
    registerDialog.showModal();
    switchAuthMode(defaultMode);
  }
}

async function handleAuthSuccess(customer, token, welcomeMsg) {
  saveCustomerSession(customer, token);
  await fetchCustomerOrders();
  registerForm.reset();
  customerLoginForm.reset();
  updateCartUI();
  await closeTopLayer(registerDialog);
  showToast(welcomeMsg, 'success');

  if (state.pendingProductId) {
    const prod = state.products.find((p) => p.id === state.pendingProductId);
    state.pendingProductId = null;
    if (prod) {
      addProductToCartConfirmed(prod);
      cartDrawer.showModal();
    }
  }
}

profileUpdateForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  setButtonLoading(saveProfileBtn, true, 'Guardando...');
  try {
    const body = {
      name: editProfileName.value.trim(),
      email: editProfileEmail.value.trim(),
      phone: editProfilePhone.value.trim(),
      address: editProfileAddress ? editProfileAddress.value.trim() : ''
    };
    if (editProfilePassword.value) {
      body.password = editProfilePassword.value;
    }
    const data = await customerApi('/api/customers/profile', {
      method: 'PATCH',
      body
    });
    saveCustomerSession(data.customer, state.customerToken);
    populateProfileModal();
    updateCartUI();
    showToast('Datos de tu cuenta actualizados.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setButtonLoading(saveProfileBtn, false);
  }
});

function slugifyUsernameFromName(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 30);
}

let usernameManuallyEdited = false;

custNameInput.addEventListener('input', () => {
  if (!usernameManuallyEdited) {
    custUsernameInput.value = slugifyUsernameFromName(custNameInput.value);
  }
});

custUsernameInput.addEventListener('input', () => {
  usernameManuallyEdited = custUsernameInput.value.trim().length > 0;
});

custEmailInput?.addEventListener('input', () => {
  if (!usernameManuallyEdited && !custNameInput.value.trim()) {
    const localPart = custEmailInput.value.split('@')[0] || '';
    custUsernameInput.value = slugifyUsernameFromName(localPart);
  }
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = registerForm.querySelector('button[type="submit"]');
  const name = custNameInput.value.trim();
  const email = custEmailInput ? custEmailInput.value.trim() : '';
  const phone = custPhoneInput.value.trim();
  const address = custAddressInput ? custAddressInput.value.trim() : '';
  const username = custUsernameInput.value.trim() || slugifyUsernameFromName(email ? email.split('@')[0] : name);
  const password = custPasswordInput.value;
  const confirm = custPasswordConfirmInput.value;

  if (password !== confirm) {
    setAuthAlert('Las contraseñas no coinciden. Revisa ambos campos.');
    showToast('Las contraseñas no coinciden.', 'error');
    custPasswordConfirmInput.focus();
    return;
  }

  if (acceptLegalTerms && !acceptLegalTerms.checked) {
    setAuthAlert('Marca la casilla de Términos y Política de Privacidad para continuar.');
    showToast('Debes aceptar los Términos y Condiciones y la Política de Privacidad.', 'error');
    acceptLegalTerms.focus();
    return;
  }

  try {
    setAuthAlert('');
    setButtonLoading(submitBtn, true, 'Creando cuenta...');
    const data = await apiRequest('/api/customers/register', {
      method: 'POST',
      body: { name, email, phone, address, username, password }
    });
    usernameManuallyEdited = false;
    await handleAuthSuccess(data.customer, data.token, `¡Cuenta creada! Bienvenido, ${data.customer.name}.`);
  } catch (err) {
    setAuthAlert(err.message || 'No se pudo crear la cuenta.');
    showToast(err.message || 'No se pudo crear la cuenta.', 'error');
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

customerLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = customerLoginForm.querySelector('button[type="submit"]');
  const username = loginUsernameInput.value.trim();
  const password = loginPasswordInput.value;
  try {
    setAuthAlert('');
    setButtonLoading(submitBtn, true, 'Ingresando...');
    const data = await apiRequest('/api/customers/login', {
      method: 'POST',
      body: { username, password }
    });
    if (data.role === 'admin' && data.token) {
      try {
        localStorage.setItem('eliu_admin_token_v1', data.token);
      } catch { /* ignore */ }
      sessionStorage.setItem('eliu_admin_token_v1', data.token);
      customerLoginForm.reset();
      await closeTopLayer(registerDialog);
      showToast('Acceso administrador verificado. Abriendo panel...', 'success');
      window.location.href = '/admin';
      return;
    }
    await handleAuthSuccess(data.customer, data.token, `¡Hola de nuevo, ${data.customer.name}!`);
  } catch (err) {
    setAuthAlert(err.message || 'Usuario o contraseña incorrectos.');
    showToast(err.message || 'No se pudo iniciar sesión.', 'error');
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

logoutCustomerBtn.addEventListener('click', async () => {
  try {
    await customerApi('/api/customers/logout', { method: 'POST' });
  } catch {
    // ignore
  }
  saveCustomerSession(null, '');
  state.customerOrders = [];
  state.purchasedProductIds = new Set();
  state.ratingsByProduct = {};
  state.cart = [];
  saveCart();
  await closeTopLayer(registerDialog);
  showToast('Sesión cerrada.');
});

function updateCartUI() {
  // Only prune removed/out-of-stock products AFTER products have actually loaded from server
  if (state.productsLoaded) {
    state.cart = state.cart
      .map((item) => {
        const prod = state.products.find((p) => p.id === item.productId);
        if (!prod || prod.stock <= 0) return null;
        return { ...item, quantity: Math.min(item.quantity, prod.stock) };
      })
      .filter(Boolean);
  }

  const totalItems = state.cart.reduce((sum, i) => sum + i.quantity, 0);
  cartCount.textContent = String(totalItems);
  if (mobileCartBadge) mobileCartBadge.textContent = `(${totalItems})`;

  if (state.customer) {
    const contactInfo = state.customer.phone || state.customer.email || `@${state.customer.username || ''}`;
    cartCustomerSummary.innerHTML = `Cliente: <strong>${escapeHtml(state.customer.name)}</strong> · ${escapeHtml(contactInfo)} <button type="button" id="editCartCustomerBtn" class="btn btn-ghost btn-sm" style="padding:2px 6px;font-size:0.75rem;color:var(--primary);">Editar perfil</button>`;
    document.getElementById('editCartCustomerBtn')?.addEventListener('click', async () => {
      await closeTopLayer(cartDrawer);
      openRegisterDialog('login');
    });
    if (cartPhoneInput && !cartPhoneInput.value && state.customer.phone) {
      cartPhoneInput.value = state.customer.phone;
    }
    if (cartAddressInput && !cartAddressInput.value && state.customer.address) {
      cartAddressInput.value = state.customer.address;
    }
  } else {
    cartCustomerSummary.textContent = 'Inicia sesión o regístrate para identificar tu pedido y coordinar tu entrega.';
  }

  cartMissingPhoneBox?.classList.remove('hidden');

  if (!state.cart.length) {
    cartItemsEl.innerHTML = `
      <div class="empty-state">
        <p style="font-size:2rem;margin:0 0 8px;">🛒</p>
        <p style="margin:0;">Tu carrito está vacío.</p>
      </div>`;
    cartTotalEl.textContent = formatMoney(0);
    cartPaymentSection.classList.add('hidden');
    checkoutBtn.disabled = true;
    return;
  }

  cartPaymentSection.classList.remove('hidden');
  renderCartPaymentUI();

  let total = 0;
  cartItemsEl.innerHTML = state.cart
    .map((item) => {
      const p = state.products.find((prod) => prod.id === item.productId);
      if (!p) return '';
      const subtotal = p.price * item.quantity;
      total += subtotal;
      const thumb =
        p.media?.kind === 'image'
          ? `<img class="cart-thumb" src="${escapeHtml(p.media.url)}" alt="${escapeHtml(p.name)}" />`
          : `<div class="cart-thumb">${p.media?.kind === 'video' ? '🎬' : p.media?.kind === 'pdf' ? '📄' : '📎'}</div>`;

      return `
        <div class="cart-item" data-id="${escapeHtml(p.id)}">
          ${thumb}
          <div>
            <div style="font-weight:700;font-size:0.9rem;line-height:1.25;">${escapeHtml(p.name)}</div>
            <div class="text-muted" style="font-size:0.8rem;">${formatMoney(p.price)} c/u</div>
            <div class="cart-item-actions" style="display:flex;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap;">
              <div class="qty-control">
                <button type="button" data-qty="-1">−</button>
                <span>${item.quantity}</span>
                <button type="button" data-qty="1">+</button>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-remove style="color:var(--danger);padding:4px 6px;">Eliminar</button>
            </div>
          </div>
          <div style="font-weight:800;font-size:0.95rem;">${formatMoney(subtotal)}</div>
        </div>`;
    })
    .join('');

  cartTotalEl.textContent = formatMoney(total);
  checkoutBtn.disabled = false;

  cartItemsEl.querySelectorAll('.cart-item').forEach((row) => {
    const id = row.getAttribute('data-id');
    row.querySelectorAll('[data-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.getAttribute('data-qty'));
        const item = state.cart.find((i) => i.productId === id);
        const prod = state.products.find((p) => p.id === id);
        if (!item || !prod) return;
        const nextQty = item.quantity + delta;
        if (nextQty <= 0) {
          state.cart = state.cart.filter((i) => i.productId !== id);
        } else if (nextQty > prod.stock) {
          showToast(`Solo hay ${prod.stock} unidades disponibles.`, 'error');
          return;
        } else {
          item.quantity = nextQty;
        }
        saveCart();
      });
    });
    row.querySelector('[data-remove]')?.addEventListener('click', () => {
      state.cart = state.cart.filter((i) => i.productId !== id);
      saveCart();
    });
  });
}

function updateWhatsAppFab() {
  const fab = document.getElementById('whatsAppFab');
  if (!fab) return;
  const raw = state.paymentConfig?.storeWhatsapp || '+51 987 654 321';
  const digits = String(raw).replace(/\D+/g, '');
  if (digits) {
    fab.href = `https://wa.me/${digits}?text=${encodeURIComponent('Hola, necesito ayuda con una compra en Negocios & S.R')}`;
  }
}

function renderCartPaymentUI() {
  const cfg = state.paymentConfig || {
    holderName: 'Negocios & S.R',
    storeWhatsapp: '+51 987 654 321',
    methods: [
      { id: 'yape', name: 'Yape', badge: '💜 Yape', number: '987 654 321', instructions: 'Yapea al número indicado y sube la captura o factura de pago.' },
      { id: 'plin', name: 'Plin', badge: '🩵 Plin', number: '987 654 321', instructions: 'Envía el pago por Plin al número indicado y adjunta tu comprobante.' },
      { id: 'transferencia', name: 'Transferencia Bancaria', badge: '🏦 Transferencia', number: '191-98765432-0-15', instructions: 'Transfiere a la cuenta en Soles y adjunta tu voucher o factura.' },
      { id: 'otro', name: 'Otro medio de pago', badge: '💳 Otro pago', number: '987 654 321', instructions: 'Realiza el pago al número indicado y sube tu comprobante.' }
    ]
  };
  updateWhatsAppFab();

  if (!cfg.methods.some((m) => m.id === state.selectedPaymentMethodId)) {
    state.selectedPaymentMethodId = cfg.methods[0]?.id || 'yape';
  }

  paymentMethodPills.innerHTML = cfg.methods
    .map(
      (m) => `
      <button type="button" class="pill ${m.id === state.selectedPaymentMethodId ? 'active' : ''}" data-pay-method="${escapeHtml(m.id)}" style="padding:5px 10px;font-size:0.78rem;">
        ${escapeHtml(m.badge || m.name)}
      </button>`
    )
    .join('');

  paymentMethodPills.querySelectorAll('[data-pay-method]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedPaymentMethodId = btn.getAttribute('data-pay-method');
      renderCartPaymentUI();
    });
  });

  const activeMethod = cfg.methods.find((m) => m.id === state.selectedPaymentMethodId) || cfg.methods[0];
  paymentDestinationBox.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <div>
        <div style="font-size:0.75rem;color:#1e40af;font-weight:600;">Pagar por ${escapeHtml(activeMethod.name)} a:</div>
        <div style="font-size:1.05rem;font-weight:800;color:#0f172a;letter-spacing:0.01em;">${escapeHtml(activeMethod.number)}</div>
        <div style="font-size:0.76rem;color:#334155;">Titular: <strong>${escapeHtml(cfg.holderName)}</strong></div>
      </div>
      <button type="button" id="copyPayNumberBtn" class="btn btn-secondary btn-sm" style="padding:4px 9px;font-size:0.75rem;">
        📋 Copiar
      </button>
    </div>
    <div style="margin-top:6px;font-size:0.75rem;color:#475569;">${escapeHtml(activeMethod.instructions || '')}</div>
  `;

  document.getElementById('copyPayNumberBtn')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(activeMethod.number);
    showToast(`Número ${activeMethod.number} copiado.`, 'success');
  });

  renderReceiptPreviewBox();
}

function renderReceiptPreviewBox() {
  if (!state.uploadedReceipt) {
    receiptPreviewBox.classList.add('hidden');
    receiptPreviewBox.innerHTML = '';
    selectReceiptBtn.textContent = '📤 Subir factura / comprobante de pago';
    return;
  }
  receiptPreviewBox.classList.remove('hidden');
  selectReceiptBtn.textContent = '🔄 Cambiar factura / comprobante';

  const rec = state.uploadedReceipt;
  const previewSrc = escapeHtml(rec.localPreviewUrl || rec.url || '');
  const isPdf = rec.kind === 'pdf' || String(rec.fileName || '').toLowerCase().endsWith('.pdf');
  const isImage = !isPdf && Boolean(previewSrc);

  const visualPreviewHtml = isImage
    ? `<div style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:6px;text-align:center;">
        <img id="inlineCartReceiptImg" src="${previewSrc}" alt="Vista previa del comprobante" title="Haz clic para ampliar" style="width:100%;max-height:185px;object-fit:contain;border-radius:6px;cursor:zoom-in;margin:0 auto;" />
        <div class="text-muted" style="font-size:0.72rem;margin-top:4px;">Vista previa de la imagen que estás enviando (clic para ampliar)</div>
      </div>`
    : `<div style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:10px;text-align:center;">
        <div style="font-size:1.8rem;">📄</div>
        <div style="font-weight:600;font-size:0.78rem;">Documento PDF listo para enviar</div>
      </div>`;

  receiptPreviewBox.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
        ✅ <strong>${escapeHtml(rec.fileName)}</strong>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;">
        <button type="button" id="previewCartReceiptBtn" class="btn btn-secondary btn-sm" style="padding:3px 8px;font-size:0.74rem;">🔍 Ampliar</button>
        <button type="button" id="removeCartReceiptBtn" class="btn btn-danger btn-sm" style="padding:3px 8px;font-size:0.74rem;">✕ Quitar</button>
      </div>
    </div>
    ${visualPreviewHtml}
  `;

  document.getElementById('inlineCartReceiptImg')?.addEventListener('click', () => {
    openReceiptViewer(state.uploadedReceipt, 'Vista previa de tu comprobante');
  });
  document.getElementById('previewCartReceiptBtn')?.addEventListener('click', () => {
    openReceiptViewer(state.uploadedReceipt, 'Vista previa de tu comprobante');
  });
  document.getElementById('removeCartReceiptBtn')?.addEventListener('click', () => {
    if (state.uploadedReceipt?.localPreviewUrl) {
      URL.revokeObjectURL(state.uploadedReceipt.localPreviewUrl);
    }
    state.uploadedReceipt = null;
    receiptFileInput.value = '';
    renderReceiptPreviewBox();
  });
}

function openReceiptViewer(receipt, titleText = 'Factura / Comprobante de Pago') {
  if (!receipt || !receipt.url) return;
  receiptViewTitle.textContent = titleText;
  const url = escapeHtml(receipt.url);
  if (receipt.kind === 'pdf' || url.toLowerCase().endsWith('.pdf')) {
    receiptViewBody.innerHTML = `
      <div style="padding:18px;">
        <p style="font-size:2.4rem;margin:0 0 8px;">📄</p>
        <p style="font-weight:700;margin:0 0 12px;">${escapeHtml(receipt.fileName || 'Factura PDF')}</p>
        <a href="${url}" target="_blank" rel="noopener" class="btn btn-primary">Abrir Factura / Comprobante PDF</a>
      </div>`;
  } else {
    receiptViewBody.innerHTML = `
      <img src="${url}" alt="Comprobante de pago" style="max-height:62vh;margin:0 auto;border-radius:10px;border:1px solid var(--border);" />
      <div style="margin-top:12px;">
        <a href="${url}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Abrir imagen en tamaño completo</a>
      </div>`;
  }
  receiptViewDialog.showModal();
}

async function handleReceiptFileUpload(file) {
  if (!file) return;
  if (!state.customer || !state.customerToken) {
    closeTopLayer(cartDrawer);
    openRegisterDialog('login');
    showToast('Inicia sesión primero para adjuntar tu factura o comprobante de pago.');
    return;
  }
  if (file.size > 25 * 1024 * 1024) {
    showToast('El archivo supera el límite de 25 MB.', 'error');
    return;
  }

  const localPreviewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
  if (receiptUploadProgress) {
    receiptUploadProgress.classList.remove('hidden');
    receiptUploadName.textContent = file.name;
    receiptUploadPct.textContent = '0%';
    receiptUploadFill.style.width = '0%';
    receiptUploadStatus.textContent = 'Subiendo comprobante...';
    receiptUploadSize.textContent = formatFileSize(file.size);
  }

  try {
    selectReceiptBtn.textContent = '⏳ Subiendo comprobante...';
    const data = await uploadFileWithProgress('/api/upload-receipt', file, {
      headers: state.customerToken ? { 'X-Customer-Token': state.customerToken } : {},
      onProgress: (pct, loaded, total) => {
        if (!receiptUploadProgress) return;
        receiptUploadPct.textContent = `${pct}%`;
        receiptUploadFill.style.width = `${pct}%`;
        receiptUploadStatus.textContent = pct >= 100 ? 'Procesando archivo...' : 'Subiendo comprobante...';
        receiptUploadSize.textContent = `${formatFileSize(loaded)} / ${formatFileSize(total)}`;
      }
    });
    if (state.uploadedReceipt?.localPreviewUrl) {
      URL.revokeObjectURL(state.uploadedReceipt.localPreviewUrl);
    }
    state.uploadedReceipt = { ...data, localPreviewUrl, size: file.size };
    renderReceiptPreviewBox();
    showToast('Factura / comprobante de pago adjuntado.', 'success');
  } catch (err) {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    showToast(err.message, 'error');
    renderReceiptPreviewBox();
  } finally {
    if (receiptUploadProgress) {
      setTimeout(() => receiptUploadProgress.classList.add('hidden'), 350);
    }
  }
}

function triggerReceiptPicker() {
  if (!state.customer || !state.customerToken) {
    closeTopLayer(cartDrawer);
    openRegisterDialog('login');
    showToast('Inicia sesión primero para adjuntar tu factura o comprobante de pago.');
    return;
  }
  receiptFileInput.click();
}

if (receiptDropzone) {
  receiptDropzone.addEventListener('click', (e) => {
    if (e.target !== receiptFileInput) triggerReceiptPicker();
  });
  receiptDropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerReceiptPicker();
    }
  });
  receiptDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    receiptDropzone.classList.add('dragover');
  });
  receiptDropzone.addEventListener('dragleave', () => receiptDropzone.classList.remove('dragover'));
  receiptDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    receiptDropzone.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleReceiptFileUpload(file);
  });
} else {
  selectReceiptBtn.addEventListener('click', triggerReceiptPicker);
}

receiptFileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) handleReceiptFileUpload(file);
});

document.querySelectorAll('[data-delivery-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.deliveryType = btn.getAttribute('data-delivery-mode') === 'recojo' ? 'recojo' : 'envio';
    document.querySelectorAll('[data-delivery-mode]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-delivery-mode') === state.deliveryType);
    });
    if (cartAddressFieldWrap) {
      const label = cartAddressFieldWrap.querySelector('label');
      if (state.deliveryType === 'recojo') {
        if (label) label.textContent = '🏪 Punto o horario preferido de recojo (opcional)';
        if (cartAddressInput) cartAddressInput.placeholder = 'Ej. Paso a recoger hoy a las 5:00 pm';
      } else {
        if (label) label.textContent = '🏠 Dirección, distrito o referencia de entrega *';
        if (cartAddressInput) cartAddressInput.placeholder = 'Ej. Jr. Las Flores 230, San Borja (frente al parque)';
      }
    }
  });
});

checkoutBtn.addEventListener('click', async () => {
  if (!state.customer) {
    await closeTopLayer(cartDrawer);
    openRegisterDialog('register');
    return;
  }
  if (!state.cart.length) return;

  const typedPhone = cartPhoneInput ? cartPhoneInput.value.trim() : '';
  const currentPhone = String(state.customer.phone || '').trim();
  const effectivePhone = typedPhone || currentPhone;
  if (effectivePhone.replace(/\D+/g, '').length < 7) {
    showToast('Ingresa tu número de WhatsApp o teléfono para poder contactarte.', 'error');
    cartPhoneInput?.focus();
    return;
  }

  const deliveryAddress = cartAddressInput ? cartAddressInput.value.trim() : (state.customer.address || '');
  if (state.deliveryType === 'envio' && deliveryAddress.length < 3) {
    showToast('Indica tu dirección, distrito o referencia para enviarte tu pedido.', 'error');
    cartAddressInput?.focus();
    return;
  }
  const orderNotes = cartNotesInput ? cartNotesInput.value.trim() : '';

  if (!state.uploadedReceipt) {
    showToast('Por favor sube la captura o factura de tu pago antes de confirmar la compra.', 'error');
    receiptDropzone?.focus();
    return;
  }

  try {
    setButtonLoading(checkoutBtn, true, 'Enviando pago y pedido...');
    const data = await customerApi('/api/orders', {
      method: 'POST',
      body: {
        items: state.cart,
        customerPhone: effectivePhone,
        deliveryType: state.deliveryType,
        deliveryAddress,
        orderNotes,
        paymentMethodId: state.selectedPaymentMethodId,
        paymentReference: paymentRefInput.value.trim(),
        paymentReceipt: state.uploadedReceipt
      }
    });
    saveCustomerSession(
      {
        ...state.customer,
        phone: effectivePhone,
        address: deliveryAddress || state.customer.address || ''
      },
      state.customerToken
    );
    state.cart = [];
    state.uploadedReceipt = null;
    paymentRefInput.value = '';
    if (cartNotesInput) cartNotesInput.value = '';
    receiptFileInput.value = '';
    saveCart();
    await closeTopLayer(cartDrawer);
    await Promise.all([fetchProducts(), fetchCustomerOrders()]);
    showToast(`¡Pedido ${data.order.id} registrado! Te contactaremos por WhatsApp.`, 'success');
    openMyOrdersDialog();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setButtonLoading(checkoutBtn, false);
  }
});

async function openMyOrdersDialog() {
  if (!state.customer) {
    openRegisterDialog('register');
    return;
  }
  await fetchCustomerOrders();

  if (!state.customerOrders.length) {
    myOrdersBody.innerHTML = `
      <div class="empty-state">
        <p style="font-size:2rem;margin:0 0 8px;">📦</p>
        <p style="margin:0;">Aún no has realizado compras. Agrega productos al carrito para empezar.</p>
      </div>`;
    ordersDialog.showModal();
    return;
  }

  const storePhone = state.paymentConfig?.storeWhatsapp || '+51 987 654 321';

  myOrdersBody.innerHTML = state.customerOrders
    .map((order) => {
      const payLabel = order.paymentMethodName
        ? `${order.paymentMethodName} (${order.paymentNumber || ''})`
        : 'Pago registrado';
      const refLabel = order.paymentReference ? ` · Op: ${order.paymentReference}` : '';
      const deliveryDesc = order.deliveryType === 'recojo'
        ? `Recojo acordado${order.deliveryAddress ? ` (${order.deliveryAddress})` : ''}`
        : `Envío a: ${order.deliveryAddress || 'Por coordinar'}`;
      const notesLine = order.orderNotes ? `\nDetalle solicitado: ${order.orderNotes}` : '';
      const waMsg = `Hola, soy ${order.customerName} (${order.customerPhone}). Realicé el pedido ${order.id} por ${formatMoney(order.totalRevenue)} mediante ${payLabel}${refLabel}.\nEntrega: ${deliveryDesc}${notesLine}\nProductos solicitados:\n${order.items
        .map((i) => `- ${i.quantity}x ${i.name} (${i.referenceCode || 'S/R'})`)
        .join('\n')}`;

      const itemsHtml = order.items
        .map((item) => {
          const existing = state.ratingsByProduct[item.productId];
          const canRate = order.status !== 'cancelado';
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:wrap;">
              <div>
                <strong>${escapeHtml(item.name)}</strong>
                <div class="text-muted" style="font-size:0.82rem;">
                  ${item.quantity} × ${formatMoney(item.unitPrice)} · Ref: ${escapeHtml(item.referenceCode || 'N/A')}
                </div>
                ${
                  existing
                    ? `<div style="font-size:0.82rem;margin-top:2px;">Tu calificación: <span class="stars">${renderStars(existing.stars)}</span></div>`
                    : ''
                }
              </div>
              ${
                canRate
                  ? `<button type="button" class="btn btn-secondary btn-sm" data-rate-id="${escapeHtml(item.productId)}" data-rate-name="${escapeHtml(item.name)}">
                      ⭐ ${existing ? 'Editar calificación' : 'Calificar'}
                    </button>`
                  : ''
              }
            </div>`;
        })
        .join('');

      const receiptHtml = order.paymentReceipt?.url
        ? `<button type="button" class="btn btn-secondary btn-sm" data-view-order-receipt="${escapeHtml(order.id)}">
            🧾 Ver mi factura / comprobante enviado
          </button>`
        : `<span class="text-muted" style="font-size:0.82rem;">Sin comprobante adjunto</span>`;

      return `
        <div class="card" style="margin-bottom:14px;padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap;">
            <div>
              <strong>Pedido ${escapeHtml(order.id)}</strong>
              <span class="text-muted" style="margin-left:8px;font-size:0.84rem;">${formatDate(order.date || order.createdAt)}</span>
            </div>
            <span class="status-badge status-${escapeHtml(order.status)}">${escapeHtml(order.status)}</span>
          </div>

          <div style="background:var(--surface-alt);border:1px solid var(--border);border-radius:9px;padding:8px 12px;margin-bottom:10px;font-size:0.83rem;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              💳 <strong>${escapeHtml(order.paymentMethodName || 'Yape')}</strong>
              ${order.paymentNumber ? `<span class="text-muted">→ ${escapeHtml(order.paymentNumber)}</span>` : ''}
              ${order.paymentReference ? `<span class="ref-tag" style="margin-left:6px;">Op: ${escapeHtml(order.paymentReference)}</span>` : ''}
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              ${receiptHtml}
              <button type="button" class="btn btn-ghost btn-sm" data-reupload-receipt="${escapeHtml(order.id)}" style="font-size:0.78rem;">
                📤 ${order.paymentReceipt?.url ? 'Actualizar factura' : 'Subir factura'}
              </button>
            </div>
          </div>

          <div>${itemsHtml}</div>
          <div class="order-spec-box">
            <div><strong>${order.deliveryType === 'recojo' ? '🏪 Recojo:' : '🚚 Dirección de entrega:'}</strong> ${escapeHtml(order.deliveryAddress || 'Por coordinar por WhatsApp')}</div>
            <div><strong>📱 Teléfono de contacto:</strong> ${escapeHtml(order.customerPhone || '—')}</div>
            ${order.orderNotes ? `<div class="order-notes-highlight"><strong>📝 Lo que pediste:</strong> ${escapeHtml(order.orderNotes)}</div>` : ''}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;flex-wrap:wrap;gap:10px;">
            <strong>Total pagado: ${formatMoney(order.totalRevenue)}</strong>
            <a href="${whatsappLink(storePhone, waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
              💬 Avisar pago y coordinar entrega (WhatsApp)
            </a>
          </div>
        </div>`;
    })
    .join('');

  myOrdersBody.querySelectorAll('[data-rate-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openRateDialog(btn.getAttribute('data-rate-id'), btn.getAttribute('data-rate-name'));
    });
  });

  myOrdersBody.querySelectorAll('[data-view-order-receipt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ord = state.customerOrders.find((o) => o.id === btn.getAttribute('data-view-order-receipt'));
      if (ord?.paymentReceipt) {
        openReceiptViewer(ord.paymentReceipt, `Factura / Comprobante — Pedido ${ord.id}`);
      }
    });
  });

  myOrdersBody.querySelectorAll('[data-reupload-receipt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const orderId = btn.getAttribute('data-reupload-receipt');
      const picker = document.createElement('input');
      picker.type = 'file';
      picker.accept = 'image/*,.pdf';
      picker.addEventListener('change', async () => {
        const file = picker.files?.[0];
        if (!file) return;
        if (file.size > 25 * 1024 * 1024) {
          showToast('El archivo supera el límite de 25 MB.', 'error');
          return;
        }
        setButtonLoading(btn, true, 'Subiendo...');
        try {
          const uploaded = await uploadFileWithProgress('/api/upload-receipt', file, {
            headers: state.customerToken ? { 'X-Customer-Token': state.customerToken } : {}
          });
          await customerApi(`/api/orders/${encodeURIComponent(orderId)}/receipt`, {
            method: 'PATCH',
            body: { paymentReceipt: uploaded }
          });
          showToast('Factura / comprobante actualizado en tu pedido.', 'success');
          await openMyOrdersDialog();
        } catch (err) {
          showToast(err.message, 'error');
          setButtonLoading(btn, false);
        }
      });
      picker.click();
    });
  });

  ordersDialog.showModal();
}

function setStarPickerValue(val) {
  state.selectedStars = val;
  starPicker.querySelectorAll('.star-btn').forEach((btn) => {
    const s = Number(btn.getAttribute('data-star'));
    btn.classList.toggle('active', s <= val);
  });
}

starPicker.querySelectorAll('.star-btn').forEach((btn) => {
  btn.addEventListener('click', () => setStarPickerValue(Number(btn.getAttribute('data-star'))));
});

function openRateDialog(productId, productName) {
  const existing = state.ratingsByProduct[productId];
  rateProductId.value = productId;
  rateProductName.textContent = productName;
  rateComment.value = existing?.comment || '';
  setStarPickerValue(existing?.stars || 5);
  rateDialog.showModal();
}

rateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.customer) return;
  const productId = rateProductId.value;
  try {
    await customerApi(`/api/products/${encodeURIComponent(productId)}/ratings`, {
      method: 'POST',
      body: {
        stars: state.selectedStars,
        comment: rateComment.value.trim()
      }
    });
    await closeTopLayer(rateDialog);
    await Promise.all([fetchProducts(), fetchCustomerOrders()]);
    showToast('¡Gracias! Tu calificación fue guardada.', 'success');
    if (ordersDialog.open) {
      openMyOrdersDialog();
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// Events
customerBtn.addEventListener('click', () => openRegisterDialog('login'));
myOrdersBtn.addEventListener('click', openMyOrdersDialog);
cartBtn.addEventListener('click', () => {
  updateCartUI();
  cartDrawer.showModal();
});
heroCartBtn?.addEventListener('click', () => {
  updateCartUI();
  cartDrawer.showModal();
});

// Mobile bottom navigation bar (visible only on <= 768px)
document.querySelectorAll('[data-mob-nav]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-mob-nav');
    document.querySelectorAll('[data-mob-nav]').forEach((b) => b.classList.toggle('active', b === btn));
    if (target === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (target === 'catalog') {
      document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (target === 'cart') {
      updateCartUI();
      cartDrawer.showModal();
    } else if (target === 'orders') {
      openMyOrdersDialog();
    } else if (target === 'account') {
      openRegisterDialog('login');
    }
  });
});
searchInput.addEventListener('input', (e) => {
  state.search = e.target.value;
  renderProducts(true);
});
sortSelect.addEventListener('change', (e) => {
  state.sort = e.target.value;
  renderProducts(true);
});

// Init
initPasswordToggles();
initPwaInstall(installAppBtn);
registerPWA();
updateHeaderCustomerUI();
renderProductSkeletons(8);
(async () => {
  try {
    await verifyCustomerSession();
    await Promise.all([fetchProducts(), fetchCustomerOrders()]);
    // Open shared product deep-link (?producto=...) automatically
    const sharedProdId = new URLSearchParams(window.location.search).get('producto');
    if (sharedProdId && state.products.some((p) => p.id === sharedProdId)) {
      openProductDetail(sharedProdId);
    }
  } catch (err) {
    showToast(err.message || 'Error al cargar la tienda.', 'error');
  } finally {
    window.__appReady = true;
    window.dispatchEvent(new Event('app:ready'));
  }
})();










