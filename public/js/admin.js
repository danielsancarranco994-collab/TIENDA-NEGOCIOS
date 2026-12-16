import {
  apiRequest,
  buildProductPromo,
  closeTopLayer,
  enableDialogLightDismiss,
  escapeHtml,
  formatDate,
  formatFileSize,
  formatMoney,
  initPasswordToggles,
  initThemeToggle,
  renderStars,
  setButtonLoading,
  showToast,
  uploadFileWithProgress,
  whatsappLink,
  registerPWA
} from './api.js?v=20261216-3';

const TOKEN_KEY = 'eliu_admin_token_v1';

const state = {
  token: localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '',
  products: [],
  orders: [],
  customers: [],
  expenses: [],
  uploadedMedia: null
};

// DOM refs
const loginScreen = document.getElementById('loginScreen');
const loginForm = document.getElementById('loginForm');
const adminLoginAlert = document.getElementById('adminLoginAlert');
const adminUsername = document.getElementById('adminUsername');
const adminPassword = document.getElementById('adminPassword');
const adminApp = document.getElementById('adminApp');
const adminLogoutBtn = document.getElementById('adminLogoutBtn');
const exportExcelBtn = document.getElementById('exportExcelBtn');
const shareCatalogAdminBtn = document.getElementById('shareCatalogAdminBtn');

const kpiGrid = document.getElementById('kpiGrid');
const daysRangeSelect = document.getElementById('daysRangeSelect');
const dailyChart = document.getElementById('dailyChart');
const dailyTableBody = document.getElementById('dailyTableBody');

const expenseForm = document.getElementById('expenseForm');
const expDate = document.getElementById('expDate');
const expType = document.getElementById('expType');
const expCategory = document.getElementById('expCategory');
const expAmount = document.getElementById('expAmount');
const expDescription = document.getElementById('expDescription');
const expensesTableBody = document.getElementById('expensesTableBody');

const productForm = document.getElementById('productForm');
const productFormTitle = document.getElementById('productFormTitle');
const saveProductBtn = document.getElementById('saveProductBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const prodId = document.getElementById('prodId');
const prodName = document.getElementById('prodName');
const prodCategory = document.getElementById('prodCategory');
const prodPrice = document.getElementById('prodPrice');
const prodOldPrice = document.getElementById('prodOldPrice');
const prodCost = document.getElementById('prodCost');
const prodStock = document.getElementById('prodStock');
const prodRefCode = document.getElementById('prodRefCode');
const prodFeatured = document.getElementById('prodFeatured');
const prodMediaUrl = document.getElementById('prodMediaUrl');
const prodDescription = document.getElementById('prodDescription');
const uploadDropzone = document.getElementById('uploadDropzone');
const prodFileInput = document.getElementById('prodFileInput');
const adminUploadProgress = document.getElementById('adminUploadProgress');
const adminUploadName = document.getElementById('adminUploadName');
const adminUploadPct = document.getElementById('adminUploadPct');
const adminUploadFill = document.getElementById('adminUploadFill');
const adminUploadStatus = document.getElementById('adminUploadStatus');
const adminUploadSize = document.getElementById('adminUploadSize');
const uploadPreview = document.getElementById('uploadPreview');
const referencesList = document.getElementById('referencesList');
const detailsList = document.getElementById('detailsList');
const addRefBtn = document.getElementById('addRefBtn');
const addDetailBtn = document.getElementById('addDetailBtn');
const adminProductsBody = document.getElementById('adminProductsBody');

const adminOrdersBody = document.getElementById('adminOrdersBody');
const adminCustomersBody = document.getElementById('adminCustomersBody');

const paymentConfigForm = document.getElementById('paymentConfigForm');
const cfgHolderName = document.getElementById('cfgHolderName');
const cfgStoreWhatsapp = document.getElementById('cfgStoreWhatsapp');
const cfgYapeNumber = document.getElementById('cfgYapeNumber');
const cfgPlinNumber = document.getElementById('cfgPlinNumber');
const cfgBankNumber = document.getElementById('cfgBankNumber');
const cfgOtherNumber = document.getElementById('cfgOtherNumber');
const googleConfigForm = document.getElementById('googleConfigForm');
const cfgGoogleClientId = document.getElementById('cfgGoogleClientId');
const saveGoogleCfgBtn = document.getElementById('saveGoogleCfgBtn');

const adminReceiptDialog = document.getElementById('adminReceiptDialog');
const adminReceiptTitle = document.getElementById('adminReceiptTitle');
const adminReceiptBody = document.getElementById('adminReceiptBody');
const closeAdminReceiptBtn = document.getElementById('closeAdminReceiptBtn');
enableDialogLightDismiss(adminReceiptDialog);
closeAdminReceiptBtn?.addEventListener('click', () => closeTopLayer(adminReceiptDialog));

function adminHeaders() {
  return { 'X-Admin-Token': state.token };
}

function adminApi(url, options = {}) {
  return apiRequest(url, {
    ...options,
    headers: { ...adminHeaders(), ...(options.headers || {}) }
  });
}

function todayDateInput() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

expDate.value = todayDateInput();

// Tabs
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-tab');
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== `tab-${target}`);
    });
  });
});

// Auth
async function checkSession() {
  if (!state.token) {
    showLogin();
    return;
  }
  try {
    const res = await adminApi('/api/admin/session');
    if (res.authenticated) {
      showApp();
      await loadAllAdminData();
    } else {
      showLogin();
    }
  } catch {
    showLogin();
  }
}

function showLogin() {
  loginScreen.classList.remove('hidden');
  adminApp.classList.add('hidden');
  adminLogoutBtn.classList.add('hidden');
  exportExcelBtn?.classList.add('hidden');
  shareCatalogAdminBtn?.classList.add('hidden');
}

function showApp() {
  loginScreen.classList.add('hidden');
  adminApp.classList.remove('hidden');
  adminLogoutBtn.classList.remove('hidden');
  exportExcelBtn?.classList.remove('hidden');
  shareCatalogAdminBtn?.classList.remove('hidden');
}

shareCatalogAdminBtn?.addEventListener('click', async () => {
  const url = window.location.origin;
  const text = `🛍️ Conoce nuestros productos en *Negocios & S.R* y pide en línea aquí: ${url}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Catálogo Negocios & S.R', text, url });
      return;
    } catch { /* fallback */ }
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast('Enlace promocional de tu tienda copiado.', 'success');
  } catch {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }
});

async function downloadSalesExcel(triggerBtn) {
  const originalText = triggerBtn ? triggerBtn.textContent : '';
  try {
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = '⏳ Generando Excel...';
    }
    const res = await fetch('/api/export/excel?days=0', {
      headers: adminHeaders()
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'No se pudo generar el archivo Excel.');
    }
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const fileName = match ? match[1] : `reporte-ventas-${todayDateInput()}.xlsx`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Excel descargado: ${fileName}`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    if (triggerBtn) {
      triggerBtn.disabled = false;
      triggerBtn.textContent = originalText;
    }
  }
}

exportExcelBtn?.addEventListener('click', () => downloadSalesExcel(exportExcelBtn));
document.querySelectorAll('[data-export-excel]').forEach((btn) => {
  btn.addEventListener('click', () => downloadSalesExcel(btn));
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = loginForm.querySelector('button[type="submit"]');
  if (adminLoginAlert) {
    adminLoginAlert.classList.add('hidden');
    adminLoginAlert.textContent = '';
  }
  try {
    setButtonLoading(submitBtn, true, 'Ingresando...');
    const data = await apiRequest('/api/admin/login', {
      method: 'POST',
      body: {
        username: adminUsername.value.trim(),
        password: adminPassword.value
      }
    });
    state.token = data.token;
    try { localStorage.setItem(TOKEN_KEY, data.token); } catch { /* ignore */ }
    sessionStorage.setItem(TOKEN_KEY, data.token);
    adminUsername.value = '';
    adminPassword.value = '';
    showApp();
    showToast('Sesión iniciada correctamente.', 'success');
    await loadAllAdminData();
  } catch (err) {
    if (adminLoginAlert) {
      adminLoginAlert.textContent = err.message || 'Usuario o contraseña incorrectos.';
      adminLoginAlert.classList.remove('hidden');
    }
    showToast(err.message, 'error');
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

adminLogoutBtn.addEventListener('click', async () => {
  try {
    await adminApi('/api/admin/logout', { method: 'POST' });
  } catch {
    // ignore
  }
  state.token = '';
  try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  sessionStorage.removeItem(TOKEN_KEY);
  showLogin();
  showToast('Sesión cerrada.');
});

async function loadAllAdminData() {
  const results = await Promise.allSettled([
    loadFinance(),
    loadProducts(),
    loadOrders(),
    loadCustomers(),
    loadPaymentConfig(),
    loadGoogleConfig()
  ]);
  const failed = results.filter((r) => r.status === 'rejected').length;
  if (failed) {
    console.warn('Algunos módulos del panel no cargaron completamente.', results);
  }
}

async function loadGoogleConfig() {
  if (!cfgGoogleClientId) return;
  try {
    const data = await adminApi('/api/auth/google-config');
    cfgGoogleClientId.value = data.clientId || '';
    cfgGoogleClientId.disabled = Boolean(data.fromEnv);
  } catch {
    // ignore
  }
}

googleConfigForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  setButtonLoading(saveGoogleCfgBtn, true, 'Guardando...');
  try {
    await adminApi('/api/auth/google-config', {
      method: 'PUT',
      body: { clientId: cfgGoogleClientId.value.trim() }
    });
    showToast('Configuración de Google actualizada.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setButtonLoading(saveGoogleCfgBtn, false);
  }
});

function updateWhatsAppFab(number) {
  const fab = document.getElementById('whatsAppFab');
  if (!fab) return;
  const raw = number || cfgStoreWhatsapp?.value || '+51 987 654 321';
  const digits = String(raw).replace(/\D+/g, '');
  if (digits) {
    fab.href = `https://wa.me/${digits}?text=${encodeURIComponent('Hola, necesito soporte con el sistema de ventas Negocios & S.R')}`;
  }
}

async function loadPaymentConfig() {
  try {
    const data = await adminApi('/api/payment-config');
    const cfg = data.paymentConfig;
    if (!cfg) return;
    cfgHolderName.value = cfg.holderName || '';
    cfgStoreWhatsapp.value = cfg.storeWhatsapp || '';
    const byId = Object.fromEntries((cfg.methods || []).map((m) => [m.id, m]));
    cfgYapeNumber.value = byId.yape?.number || '';
    cfgPlinNumber.value = byId.plin?.number || '';
    cfgBankNumber.value = byId.transferencia?.number || '';
    cfgOtherNumber.value = byId.otro?.number || '';
    updateWhatsAppFab(cfg.storeWhatsapp);
  } catch {
    // ignore
  }
}

paymentConfigForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await adminApi('/api/payment-config', {
      method: 'PUT',
      body: {
        holderName: cfgHolderName.value.trim(),
        storeWhatsapp: cfgStoreWhatsapp.value.trim(),
        methods: [
          { id: 'yape', number: cfgYapeNumber.value.trim() },
          { id: 'plin', number: cfgPlinNumber.value.trim() },
          { id: 'transferencia', number: cfgBankNumber.value.trim() },
          { id: 'otro', number: cfgOtherNumber.value.trim() }
        ]
      }
    });
    updateWhatsAppFab(cfgStoreWhatsapp.value.trim());
    showToast('Números de pago actualizados para el carrito de compras.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// --- FINANCE & DAILY PROFIT/LOSS ---
function renderFinanceSkeletons() {
  kpiGrid.innerHTML = Array.from({ length: 4 })
    .map(
      () => `
      <div class="skeleton-kpi" aria-hidden="true">
        <div class="skeleton skeleton-line w-60"></div>
        <div class="skeleton skeleton-line h-lg w-80"></div>
        <div class="skeleton skeleton-line w-40"></div>
      </div>`
    )
    .join('');
  dailyChart.innerHTML = '<div class="skeleton skeleton-chart" aria-hidden="true"></div>';
}

async function loadFinance() {
  renderFinanceSkeletons();
  const days = daysRangeSelect.value;
  const [report, expData] = await Promise.all([
    adminApi(`/api/analytics/daily?days=${encodeURIComponent(days)}`),
    adminApi('/api/expenses')
  ]);
  state.expenses = expData.expenses || [];
  renderKPIs(report);
  renderDailyChart(report.days || []);
  renderDailyTable(report.days || []);
  renderExpensesTable();
}

function renderKPIs(report) {
  const t = report.totals;
  const netClass = t.netProfit >= 0 ? 'text-success' : 'text-danger';
  const netAccent = t.netProfit >= 0 ? 'kpi-success' : 'kpi-danger';
  kpiGrid.innerHTML = `
    <div class="kpi-card ${netAccent}">
      <div class="kpi-top">
        <div class="kpi-label" style="margin:0;">Balance Neto del Período</div>
        <div class="kpi-icon" aria-hidden="true">${t.netProfit >= 0 ? '📈' : '📉'}</div>
      </div>
      <div class="kpi-value ${netClass}">${t.netProfit >= 0 ? '+' : ''}${formatMoney(t.netProfit)}</div>
      <div class="kpi-sub">${t.netProfit >= 0 ? 'Ganancia neta acumulada' : 'Pérdida neta acumulada'}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-top">
        <div class="kpi-label" style="margin:0;">Ingresos por Ventas</div>
        <div class="kpi-icon" aria-hidden="true">💰</div>
      </div>
      <div class="kpi-value">${formatMoney(t.revenue)}</div>
      <div class="kpi-sub">${t.ordersCount} pedidos válidos · Costo: ${formatMoney(t.productCost)}</div>
    </div>
    <div class="kpi-card kpi-danger">
      <div class="kpi-top">
        <div class="kpi-label" style="margin:0;">Pérdidas y Gastos</div>
        <div class="kpi-icon" aria-hidden="true">🧾</div>
      </div>
      <div class="kpi-value text-danger">${formatMoney(t.expensesAndLosses)}</div>
      <div class="kpi-sub">Merma, devoluciones y gastos operativos</div>
    </div>
    <div class="kpi-card kpi-indigo">
      <div class="kpi-top">
        <div class="kpi-label" style="margin:0;">Catálogo y Clientes</div>
        <div class="kpi-icon" aria-hidden="true">🛍️</div>
      </div>
      <div class="kpi-value">${report.counts.products} / ${report.counts.customers}</div>
      <div class="kpi-sub">${report.counts.products} productos · ${report.counts.customers} clientes</div>
    </div>
  `;
}

function renderDailyChart(days) {
  if (!days.length) {
    dailyChart.innerHTML = '<div class="empty-state">No hay movimientos registrados todavía.</div>';
    return;
  }

  const maxAbs = Math.max(
    10,
    ...days.map((d) => Math.max(Math.abs(d.netProfit), d.revenue, d.expensesAndLosses))
  );

  const barGroupWidth = Math.max(62, Math.min(96, Math.floor(880 / days.length)));
  const width = Math.max(660, days.length * barGroupWidth + 72);
  const height = 276;
  const zeroY = 186;
  const maxUpHeight = 144;
  const maxDownHeight = 58;

  const gridLevels = [0.25, 0.5, 0.75, 1];
  const gridSvg = gridLevels
    .map((ratio) => {
      const gy = Math.round(zeroY - ratio * maxUpHeight);
      const val = Math.round(maxAbs * ratio);
      return `
        <line x1="48" y1="${gy}" x2="${width - 16}" y2="${gy}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="4 4" />
        <text x="42" y="${gy + 4}" text-anchor="end" font-size="10" fill="#94a3b8">${val}</text>`;
    })
    .join('');

  const barsSvg = days
    .map((d, idx) => {
      const x = 56 + idx * barGroupWidth;
      const revH = Math.round((d.revenue / maxAbs) * maxUpHeight);
      const revY = zeroY - revH;

      let netBar = '';
      if (d.netProfit >= 0) {
        const netH = Math.round((d.netProfit / maxAbs) * maxUpHeight);
        const netY = zeroY - netH;
        netBar = `
          <rect class="bar-shape" x="${x + 25}" y="${netY}" width="18" height="${Math.max(netH, d.netProfit > 0 ? 4 : 0)}" rx="5" fill="url(#gradProfit)"></rect>
          ${d.netProfit > 0 ? `<text x="${x + 34}" y="${netY - 6}" text-anchor="middle" font-size="10" font-weight="700" fill="#059669">+${Math.round(d.netProfit)}</text>` : ''}
        `;
      } else {
        const lossH = Math.round((Math.abs(d.netProfit) / maxAbs) * maxDownHeight);
        netBar = `
          <rect class="bar-shape" x="${x + 25}" y="${zeroY}" width="18" height="${Math.max(lossH, 5)}" rx="5" fill="url(#gradLoss)"></rect>
          <text x="${x + 34}" y="${zeroY + Math.max(lossH, 5) + 13}" text-anchor="middle" font-size="10" font-weight="700" fill="#dc2626">-${Math.round(Math.abs(d.netProfit))}</text>
        `;
      }

      const shortDate = d.date.slice(5).split('-').reverse().join('/');
      return `
        <g class="chart-bar-group" data-day-idx="${idx}" tabindex="0">
          <rect class="chart-hover-band" x="${x - 4}" y="14" width="${barGroupWidth - 4}" height="${height - 28}" rx="10"></rect>
          <rect class="bar-shape" x="${x + 5}" y="${revY}" width="16" height="${Math.max(revH, d.revenue > 0 ? 4 : 0)}" rx="5" fill="url(#gradRevenue)"></rect>
          ${netBar}
          <text x="${x + 23}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">${shortDate}</text>
        </g>
      `;
    })
    .join('');

  dailyChart.innerHTML = `
    <div class="chart-wrap-interactive">
      <div class="chart-tooltip" id="dailyChartTooltip" role="status" aria-live="polite"></div>
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" style="min-width:${Math.min(width, 640)}px;">
        <defs>
          <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3b82f6" />
            <stop offset="100%" stop-color="#1d4ed8" />
          </linearGradient>
          <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10b981" />
            <stop offset="100%" stop-color="#047857" />
          </linearGradient>
          <linearGradient id="gradLoss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f87171" />
            <stop offset="100%" stop-color="#b91c1c" />
          </linearGradient>
        </defs>
        ${gridSvg}
        <line x1="48" y1="${zeroY}" x2="${width - 16}" y2="${zeroY}" stroke="#94a3b8" stroke-width="1.5" />
        <text x="42" y="${zeroY + 4}" text-anchor="end" font-size="10" font-weight="700" fill="#94a3b8">S/ 0</text>
        ${barsSvg}
      </svg>
    </div>
  `;

  const wrap = dailyChart.querySelector('.chart-wrap-interactive');
  const tooltip = document.getElementById('dailyChartTooltip');
  if (!wrap || !tooltip) return;

  const showDayTooltip = (idx, clientX, clientY) => {
    const d = days[idx];
    if (!d) return;
    const netPrefix = d.netProfit > 0 ? '+' : '';
    const netColor = d.netProfit >= 0 ? '#34d399' : '#f87171';
    tooltip.innerHTML = `
      <div class="chart-tooltip-date">${formatDate(d.date)} · ${d.ordersCount} ${d.ordersCount === 1 ? 'venta' : 'ventas'}</div>
      <div class="chart-tooltip-row"><span>Ingresos:</span><strong>${formatMoney(d.revenue)}</strong></div>
      <div class="chart-tooltip-row"><span>Costo prod.:</span><span>${formatMoney(d.productCost)}</span></div>
      <div class="chart-tooltip-row"><span>Gastos/Pérd.:</span><span style="color:#fca5a5;">${formatMoney(d.expensesAndLosses)}</span></div>
      <div class="chart-tooltip-row" style="margin-top:4px;padding-top:4px;border-top:1px solid rgba(148,163,184,0.2);">
        <span>Balance neto:</span><strong style="color:${netColor};">${netPrefix}${formatMoney(d.netProfit)}</strong>
      </div>
    `;
    const rect = wrap.getBoundingClientRect();
    let left = (clientX ? clientX - rect.left : rect.width / 2) + 14;
    if (left + 210 > rect.width) left = Math.max(8, left - 224);
    const top = Math.max(8, Math.min(rect.height - 125, (clientY ? clientY - rect.top : 40) - 24));
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.classList.add('visible');
  };

  wrap.querySelectorAll('.chart-bar-group').forEach((group) => {
    const idx = Number(group.getAttribute('data-day-idx'));
    group.addEventListener('mouseenter', (e) => showDayTooltip(idx, e.clientX, e.clientY));
    group.addEventListener('mousemove', (e) => showDayTooltip(idx, e.clientX, e.clientY));
    group.addEventListener('focus', () => showDayTooltip(idx, 0, 0));
    group.addEventListener('mouseleave', () => tooltip.classList.remove('visible'));
    group.addEventListener('blur', () => tooltip.classList.remove('visible'));
  });
}

function renderDailyTable(days) {
  const reversed = [...days].reverse();
  if (!reversed.length) {
    dailyTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">Sin datos diarios.</td></tr>';
    return;
  }

  dailyTableBody.innerHTML = reversed
    .map((d, idx) => {
      const cls = d.netProfit > 0 ? 'text-success' : d.netProfit < 0 ? 'text-danger' : 'text-muted';
      const prefix = d.netProfit > 0 ? '+' : '';
      const rowCls = idx >= 14 ? ' class="row-deferred"' : '';
      return `
        <tr${rowCls}>
          <td><strong>${formatDate(d.date)}</strong></td>
          <td>${d.ordersCount}</td>
          <td>${formatMoney(d.revenue)}</td>
          <td>${formatMoney(d.productCost)}</td>
          <td class="${d.expensesAndLosses > 0 ? 'text-danger' : 'text-muted'}">${formatMoney(d.expensesAndLosses)}</td>
          <td class="${cls}"><strong>${prefix}${formatMoney(d.netProfit)}</strong></td>
        </tr>`;
    })
    .join('');
}

function renderExpensesTable() {
  if (!state.expenses.length) {
    expensesTableBody.innerHTML = '<tr><td colspan="6" class="empty-state">No hay pérdidas ni gastos registrados.</td></tr>';
    return;
  }

  expensesTableBody.innerHTML = state.expenses
    .map(
      (e) => `
      <tr>
        <td>${formatDate(e.date)}</td>
        <td><span class="status-badge ${e.type === 'perdida' ? 'status-cancelado' : 'status-pendiente'}">${escapeHtml(e.type)}</span></td>
        <td>${escapeHtml(e.category)}</td>
        <td>${escapeHtml(e.description || '—')}</td>
        <td class="text-danger"><strong>-${formatMoney(e.amount)}</strong></td>
        <td>
          <button type="button" class="btn btn-danger btn-sm" data-del-exp="${escapeHtml(e.id)}">Eliminar</button>
        </td>
      </tr>`
    )
    .join('');

  expensesTableBody.querySelectorAll('[data-del-exp]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-exp');
      try {
        await adminApi(`/api/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' });
        showToast('Registro eliminado.', 'success');
        await loadFinance();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

daysRangeSelect.addEventListener('change', loadFinance);

expenseForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await adminApi('/api/expenses', {
      method: 'POST',
      body: {
        date: expDate.value,
        type: expType.value,
        category: expCategory.value.trim(),
        amount: Number(expAmount.value),
        description: expDescription.value.trim()
      }
    });
    expCategory.value = '';
    expAmount.value = '';
    expDescription.value = '';
    showToast('Pérdida/gasto registrado en el balance diario.', 'success');
    await loadFinance();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// --- PRODUCTS: PUBLISH, UPLOAD ANY FORMAT, REFERENCES & DETAILS ---
function addReferenceRow(value = '') {
  const row = document.createElement('div');
  row.className = 'dynamic-row';
  row.innerHTML = `
    <input type="text" class="ref-input" placeholder="Ej. Proveedor XYZ / Modelo 2026 / Código alterno" value="${escapeHtml(value)}" />
    <button type="button" class="btn btn-danger btn-sm">✕</button>
  `;
  row.querySelector('button').addEventListener('click', () => row.remove());
  referencesList.appendChild(row);
}

function addDetailRow(label = '', value = '') {
  const row = document.createElement('div');
  row.className = 'dynamic-row';
  row.innerHTML = `
    <input type="text" class="detail-label" placeholder="Característica (ej. Material, Garantía)" value="${escapeHtml(label)}" />
    <input type="text" class="detail-value" placeholder="Valor (ej. Acero inoxidable, 1 año)" value="${escapeHtml(value)}" />
    <button type="button" class="btn btn-danger btn-sm">✕</button>
  `;
  row.querySelector('button').addEventListener('click', () => row.remove());
  detailsList.appendChild(row);
}

addRefBtn.addEventListener('click', () => addReferenceRow());
addDetailBtn.addEventListener('click', () => addDetailRow());

// Background auto-refresh of orders every 25s while logged in and tab is visible
setInterval(() => {
  if (state.token && document.visibilityState === 'visible' && !adminApp.classList.contains('hidden')) {
    loadOrders().catch(() => {});
  }
}, 25000);

// Initialize with one empty row each
addReferenceRow();
addDetailRow();

function renderUploadPreview(media) {
  if (!media || !media.url) {
    uploadPreview.classList.add('hidden');
    uploadPreview.innerHTML = '';
    return;
  }
  uploadPreview.classList.remove('hidden');
  const thumb =
    media.kind === 'image'
      ? `<img src="${escapeHtml(media.url)}" alt="Vista previa" />`
      : `<div style="font-size:2rem;">${media.kind === 'video' ? '🎬' : media.kind === 'pdf' ? '📄' : media.kind === 'audio' ? '🎵' : '📎'}</div>`;

  uploadPreview.innerHTML = `
    ${thumb}
    <div style="flex:1;min-width:0;">
      <div style="font-weight:700;font-size:0.9rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(media.fileName || media.url)}</div>
      <div class="text-muted" style="font-size:0.78rem;">Formato detectado: <strong>${escapeHtml(media.kind || 'archivo')}</strong></div>
    </div>
    <button type="button" id="clearUploadBtn" class="btn btn-danger btn-sm">Quitar</button>
  `;
  document.getElementById('clearUploadBtn')?.addEventListener('click', () => {
    state.uploadedMedia = null;
    prodFileInput.value = '';
    renderUploadPreview(null);
  });
}

async function uploadSelectedFile(file) {
  if (!file) return;
  if (file.size > 25 * 1024 * 1024) {
    showToast('El archivo supera el límite máximo de 25 MB.', 'error');
    return;
  }
  if (adminUploadProgress) {
    adminUploadProgress.classList.remove('hidden');
    adminUploadName.textContent = file.name;
    adminUploadPct.textContent = '0%';
    adminUploadFill.style.width = '0%';
    adminUploadStatus.textContent = 'Subiendo archivo...';
    adminUploadSize.textContent = formatFileSize(file.size);
  }
  try {
    const data = await uploadFileWithProgress('/api/upload', file, {
      headers: adminHeaders(),
      onProgress: (pct, loaded, total) => {
        if (!adminUploadProgress) return;
        adminUploadPct.textContent = `${pct}%`;
        adminUploadFill.style.width = `${pct}%`;
        adminUploadStatus.textContent = pct >= 100 ? 'Procesando archivo...' : 'Subiendo archivo...';
        adminUploadSize.textContent = `${formatFileSize(loaded)} / ${formatFileSize(total)}`;
      }
    });
    state.uploadedMedia = { ...data, size: file.size };
    prodMediaUrl.value = '';
    renderUploadPreview(state.uploadedMedia);
    showToast(`Archivo "${file.name}" cargado correctamente.`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    if (adminUploadProgress) {
      setTimeout(() => adminUploadProgress.classList.add('hidden'), 350);
    }
  }
}

uploadDropzone.addEventListener('click', () => prodFileInput.click());
uploadDropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    prodFileInput.click();
  }
});
prodFileInput.addEventListener('change', (e) => {
  if (e.target.files?.[0]) uploadSelectedFile(e.target.files[0]);
});
uploadDropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadDropzone.classList.add('dragover');
});
uploadDropzone.addEventListener('dragleave', () => uploadDropzone.classList.remove('dragover'));
uploadDropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadDropzone.classList.remove('dragover');
  if (e.dataTransfer?.files?.[0]) uploadSelectedFile(e.dataTransfer.files[0]);
});

function resetProductForm() {
  prodId.value = '';
  productForm.reset();
  prodStock.value = '10';
  state.uploadedMedia = null;
  renderUploadPreview(null);
  referencesList.innerHTML = '';
  detailsList.innerHTML = '';
  addReferenceRow();
  addDetailRow();
  productFormTitle.textContent = 'Publicar Nuevo Producto';
  saveProductBtn.textContent = 'Publicar Producto';
  cancelEditBtn.classList.add('hidden');
}

cancelEditBtn.addEventListener('click', resetProductForm);

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const references = Array.from(referencesList.querySelectorAll('.ref-input'))
    .map((el) => el.value.trim())
    .filter(Boolean);

  const details = Array.from(detailsList.querySelectorAll('.dynamic-row'))
    .map((row) => ({
      label: row.querySelector('.detail-label')?.value.trim() || '',
      value: row.querySelector('.detail-value')?.value.trim() || ''
    }))
    .filter((d) => d.label && d.value);

  let media = state.uploadedMedia;
  const externalUrl = prodMediaUrl.value.trim();
  if (!media && externalUrl) {
    media = {
      url: externalUrl,
      fileName: externalUrl.split('/').pop()?.split('?')[0] || 'archivo-externo'
    };
  }

  const payload = {
    name: prodName.value.trim(),
    category: prodCategory.value.trim(),
    price: Number(prodPrice.value),
    oldPrice: prodOldPrice && prodOldPrice.value ? Number(prodOldPrice.value) : null,
    featured: Boolean(prodFeatured && prodFeatured.checked),
    cost: Number(prodCost.value),
    stock: Number(prodStock.value),
    referenceCode: prodRefCode.value.trim(),
    description: prodDescription.value.trim(),
    references,
    details,
    media
  };

  try {
    const editingId = prodId.value;
    setButtonLoading(saveProductBtn, true, editingId ? 'Guardando cambios...' : 'Publicando...');
    if (editingId) {
      await adminApi(`/api/products/${encodeURIComponent(editingId)}`, {
        method: 'PUT',
        body: payload
      });
      showToast('Producto actualizado correctamente.', 'success');
    } else {
      await adminApi('/api/products', {
        method: 'POST',
        body: payload
      });
      showToast('¡Producto publicado en la tienda!', 'success');
    }
    resetProductForm();
    await Promise.all([loadProducts(), loadFinance()]);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setButtonLoading(saveProductBtn, false);
  }
});

async function loadProducts() {
  const data = await adminApi('/api/products');
  state.products = data.products || [];
  renderAdminProducts();
}

function renderAdminProducts() {
  if (!state.products.length) {
    adminProductsBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-state">
          <div style="margin-bottom:10px;">No hay productos publicados todavía.</div>
          <button type="button" id="seedDemoProductsBtn" class="btn btn-secondary btn-sm">✨ Cargar 4 productos de demostración</button>
        </td>
      </tr>`;
    document.getElementById('seedDemoProductsBtn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      setButtonLoading(btn, true, 'Cargando ejemplos...');
      try {
        await adminApi('/api/admin/seed-demo', { method: 'POST' });
        showToast('Productos de demostración cargados.', 'success');
        await Promise.all([loadProducts(), loadFinance()]);
      } catch (err) {
        showToast(err.message, 'error');
        setButtonLoading(btn, false);
      }
    });
    return;
  }

  adminProductsBody.innerHTML = state.products
    .map((p, idx) => {
      const margin = Number((p.price - (p.cost || 0)).toFixed(2));
      const hasDiscount = Number(p.oldPrice) > Number(p.price);
      const discountPct = hasDiscount ? Math.round(((Number(p.oldPrice) - Number(p.price)) / Number(p.oldPrice)) * 100) : 0;
      const rowCls = idx >= 14 ? ' class="row-deferred"' : '';
      return `
        <tr${rowCls}>
          <td>
            <div style="font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span>${escapeHtml(p.name)}</span>
              ${p.featured ? '<span class="ref-tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a;">⭐ Destacado</span>' : ''}
              ${hasDiscount ? `<span class="ref-tag" style="background:#fee2e2;color:#b91c1c;border-color:#fecaca;">🔥 -${discountPct}%</span>` : ''}
            </div>
            <small class="text-muted">${escapeHtml(p.category || 'General')}</small>
          </td>
          <td><span class="ref-tag">${escapeHtml(p.referenceCode || '—')}</span></td>
          <td><span class="ref-tag">${escapeHtml(p.media?.kind || 'image')}</span></td>
          <td>
            <div><strong>${formatMoney(p.price)}</strong> ${hasDiscount ? `<small class="text-muted" style="text-decoration:line-through;">${formatMoney(p.oldPrice)}</small>` : ''}</div>
            <small class="text-muted">Costo: ${formatMoney(p.cost)} · Margen: <span class="text-success">+${formatMoney(margin)}</span></small>
          </td>
          <td><strong>${p.stock}</strong></td>
          <td>
            ${p.ratingCount
          ? `<span class="stars">${renderStars(p.avgRating)}</span> <small>(${p.avgRating} / ${p.ratingCount})</small>`
          : '<small class="text-muted">Sin reseñas</small>'
        }
          </td>
          <td>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button type="button" class="btn btn-whatsapp btn-sm" data-promo-prod="${escapeHtml(p.id)}" title="Compartir anuncio por WhatsApp o redes">📢 Promocionar</button>
              <button type="button" class="btn btn-secondary btn-sm" data-copy-prod="${escapeHtml(p.id)}" title="Copiar enlace directo">🔗 Link</button>
              <button type="button" class="btn btn-secondary btn-sm" data-edit-prod="${escapeHtml(p.id)}">Editar</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-prod="${escapeHtml(p.id)}">Eliminar</button>
            </div>
          </td>
        </tr>`;
    })
    .join('');

  adminProductsBody.querySelectorAll('[data-promo-prod]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const p = state.products.find((item) => item.id === btn.getAttribute('data-promo-prod'));
      if (!p) return;
      const promo = buildProductPromo(p);
      if (navigator.share) {
        try {
          await navigator.share({ title: p.name, text: promo.text, url: promo.url });
          return;
        } catch { /* fallback to WhatsApp */ }
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(promo.text)}`, '_blank', 'noopener');
    });
  });

  adminProductsBody.querySelectorAll('[data-copy-prod]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const p = state.products.find((item) => item.id === btn.getAttribute('data-copy-prod'));
      if (!p) return;
      const promo = buildProductPromo(p);
      try {
        await navigator.clipboard.writeText(promo.text);
        showToast('Anuncio y enlace del producto copiados.', 'success');
      } catch {
        showToast(promo.url, 'info');
      }
    });
  });

  adminProductsBody.querySelectorAll('[data-edit-prod]').forEach((btn) => {
    btn.addEventListener('click', () => startEditProduct(btn.getAttribute('data-edit-prod')));
  });

  adminProductsBody.querySelectorAll('[data-del-prod]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-prod');
      if (!confirm('¿Eliminar este producto del catálogo?')) return;
      try {
        await adminApi(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
        showToast('Producto eliminado.', 'success');
        await Promise.all([loadProducts(), loadFinance()]);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function startEditProduct(id) {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;
  prodId.value = p.id;
  prodName.value = p.name;
  prodCategory.value = p.category || '';
  prodPrice.value = p.price;
  if (prodOldPrice) prodOldPrice.value = p.oldPrice || '';
  if (prodFeatured) prodFeatured.checked = Boolean(p.featured);
  prodCost.value = p.cost ?? 0;
  prodStock.value = p.stock;
  prodRefCode.value = p.referenceCode || '';
  prodDescription.value = p.description || '';
  prodMediaUrl.value = '';
  state.uploadedMedia = p.media || null;
  renderUploadPreview(state.uploadedMedia);

  referencesList.innerHTML = '';
  if (p.references && p.references.length) {
    p.references.forEach((r) => addReferenceRow(r));
  } else {
    addReferenceRow();
  }

  detailsList.innerHTML = '';
  if (p.details && p.details.length) {
    p.details.forEach((d) => addDetailRow(d.label, d.value));
  } else {
    addDetailRow();
  }

  productFormTitle.textContent = `Editando: ${p.name}`;
  saveProductBtn.textContent = 'Guardar Cambios';
  cancelEditBtn.classList.remove('hidden');
  productForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// --- ORDERS ---
const pendingOrdersBadge = document.getElementById('pendingOrdersBadge');
const orderSearchInput = document.getElementById('orderSearchInput');
const orderStatusFilter = document.getElementById('orderStatusFilter');
const refreshOrdersBtn = document.getElementById('refreshOrdersBtn');

function updatePendingOrdersBadge() {
  if (!pendingOrdersBadge) return;
  const pendingCount = state.orders.filter((o) => o.status === 'pendiente').length;
  pendingOrdersBadge.textContent = String(pendingCount);
  pendingOrdersBadge.classList.toggle('hidden', pendingCount === 0);
}

async function loadOrders() {
  const data = await adminApi('/api/orders');
  state.orders = data.orders || [];
  updatePendingOrdersBadge();
  renderAdminOrders();
}

orderSearchInput?.addEventListener('input', () => renderAdminOrders());
orderStatusFilter?.addEventListener('change', () => renderAdminOrders());
refreshOrdersBtn?.addEventListener('click', async () => {
  setButtonLoading(refreshOrdersBtn, true, 'Actualizando...');
  try {
    await Promise.all([loadOrders(), loadCustomers(), loadFinance()]);
    showToast('Pedidos actualizados.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setButtonLoading(refreshOrdersBtn, false);
  }
});

function openAdminReceiptModal(order) {
  const receipt = order?.paymentReceipt;
  if (!receipt?.url) return;
  adminReceiptTitle.textContent = `Factura / Comprobante — Pedido ${order.id}`;
  const url = escapeHtml(receipt.url);
  const metaHtml = `
    <div style="margin-bottom:12px;padding:10px;background:var(--surface-alt);border:1px solid var(--border);border-radius:10px;font-size:0.86rem;text-align:left;">
      <div><strong>Cliente:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(order.customerPhone)})</div>
      <div><strong>Método de pago:</strong> ${escapeHtml(order.paymentMethodName || 'Yape')} ${order.paymentNumber ? `→ ${escapeHtml(order.paymentNumber)}` : ''}</div>
      ${order.paymentReference ? `<div><strong>N° Operación:</strong> ${escapeHtml(order.paymentReference)}</div>` : ''}
      <div><strong>Total del pedido:</strong> ${formatMoney(order.totalRevenue)}</div>
    </div>`;

  if (receipt.kind === 'pdf' || url.toLowerCase().endsWith('.pdf')) {
    adminReceiptBody.innerHTML = `
      ${metaHtml}
      <div style="padding:20px;">
        <p style="font-size:2.5rem;margin:0 0 8px;">📄</p>
        <p style="font-weight:700;margin:0 0 12px;">${escapeHtml(receipt.fileName || 'Factura PDF')}</p>
        <a href="${url}" target="_blank" rel="noopener" class="btn btn-primary">Abrir Factura / Comprobante PDF</a>
      </div>`;
  } else {
    adminReceiptBody.innerHTML = `
      ${metaHtml}
      <img src="${url}" alt="Factura de pago" style="max-height:58vh;margin:0 auto;border-radius:10px;border:1px solid var(--border);" />
      <div style="margin-top:12px;">
        <a href="${url}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Abrir imagen original en nueva pestaña</a>
      </div>`;
  }
  adminReceiptDialog.showModal();
}

function renderAdminOrders() {
  const q = (orderSearchInput?.value || '').trim().toLowerCase();
  const statusFilter = orderStatusFilter?.value || 'all';

  const filteredOrders = state.orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (!q) return true;
    const haystack = [
      o.id,
      o.customerName,
      o.customerPhone,
      o.customerEmail,
      o.deliveryAddress,
      o.orderNotes,
      ...(o.items || []).map((i) => `${i.name} ${i.referenceCode || ''}`)
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  if (!filteredOrders.length) {
    adminOrdersBody.innerHTML = `<tr><td colspan="6" class="empty-state">${
      state.orders.length ? 'No hay pedidos que coincidan con ese filtro.' : 'Aún no hay pedidos registrados.'
    }</td></tr>`;
    return;
  }

  adminOrdersBody.innerHTML = filteredOrders
    .map((o) => {
      const itemsText = o.items
        .map(
          (i) =>
            `<div style="margin-bottom:3px;"><strong>${i.quantity}× ${escapeHtml(i.name)}</strong> ${
              i.referenceCode ? `<span class="ref-tag">${escapeHtml(i.referenceCode)}</span>` : ''
            } <small class="text-muted">(${formatMoney(i.unitPrice)} c/u)</small></div>`
        )
        .join('');

      const deliveryBlock = `
        <div class="order-spec-box">
          <div><strong>${o.deliveryType === 'recojo' ? '🏪 Recojo:' : '🚚 Entregar en:'}</strong> ${escapeHtml(
            o.deliveryAddress || 'Coordinar con el cliente'
          )}</div>
          ${
            o.orderNotes
              ? `<div class="order-notes-highlight"><strong>📝 Lo que pide:</strong> ${escapeHtml(o.orderNotes)}</div>`
              : ''
          }
        </div>`;

      const payMethod = o.paymentMethodName || 'Yape';
      const payNum = o.paymentNumber ? `<div class="text-muted" style="font-size:0.76rem;">A: ${escapeHtml(o.paymentNumber)}</div>` : '';
      const payRef = o.paymentReference ? `<div style="margin-top:3px;"><span class="ref-tag">Op: ${escapeHtml(o.paymentReference)}</span></div>` : '';

      let receiptBadge = `<div class="text-muted" style="font-size:0.78rem;margin-top:4px;">Sin factura adjunta</div>`;
      if (o.paymentReceipt?.url) {
        const isImg = o.paymentReceipt.kind === 'image';
        receiptBadge = `
          <div style="margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${isImg ? `<img src="${escapeHtml(o.paymentReceipt.url)}" alt="Factura" style="width:42px;height:42px;object-fit:cover;border-radius:6px;border:1px solid var(--border);cursor:pointer;" data-view-receipt="${escapeHtml(o.id)}" />` : ''}
            <button type="button" class="btn btn-primary btn-sm" data-view-receipt="${escapeHtml(o.id)}" style="padding:5px 9px;font-size:0.76rem;">
              🧾 Ver factura de pago
            </button>
          </div>`;
      }

      const itemsPlain = o.items.map((i) => `- ${i.quantity}x ${i.name}`).join('\n');
      const deliveryPlain = o.deliveryAddress
        ? `\n${o.deliveryType === 'recojo' ? 'Recojo' : 'Dirección'}: ${o.deliveryAddress}`
        : '';
      const notesPlain = o.orderNotes ? `\nIndicaciones: ${o.orderNotes}` : '';
      const deliveryWaMsg = `Hola ${o.customerName}, te escribimos de Negocios & S.R por tu pedido ${o.id} (${formatMoney(
        o.totalRevenue
      )} por ${payMethod}).\nDetalle de tu pedido:\n${itemsPlain}${deliveryPlain}${notesPlain}\nCoordinemos la entrega.`;

      const cleanDigits = String(o.customerPhone || '').replace(/\D+/g, '');
      const hasValidPhone = cleanDigits.length >= 7;
      const contactActionHtml = hasValidPhone
        ? `<a href="${whatsappLink(o.customerPhone, deliveryWaMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm" style="width:100%;justify-content:center;font-size:0.76rem;padding:5px 8px;">
             💬 Contactar por WhatsApp
           </a>`
        : o.customerEmail
          ? `<a href="mailto:${escapeHtml(o.customerEmail)}?subject=${encodeURIComponent(`Pedido ${o.id} - Negocios & S.R`)}&body=${encodeURIComponent(deliveryWaMsg)}" class="btn btn-secondary btn-sm" style="width:100%;justify-content:center;font-size:0.76rem;padding:5px 8px;">
               📧 Contactar por correo
             </a>`
          : '';

      const quickContactBtns = `
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px;">
          ${
            hasValidPhone
              ? `<a href="tel:${escapeHtml(o.customerPhone)}" class="btn btn-secondary btn-sm" style="padding:3px 7px;font-size:0.73rem;">📞 Llamar</a>
                 <button type="button" class="btn btn-secondary btn-sm" data-copy-phone="${escapeHtml(o.customerPhone)}" style="padding:3px 7px;font-size:0.73rem;">📋 Copiar</button>`
              : ''
          }
        </div>`;

      return `
        <tr>
          <td>
            <div><strong>${escapeHtml(o.id)}</strong></div>
            <small class="text-muted">${formatDate(o.date || o.createdAt)}</small>
            <div style="margin-top:4px;"><span class="status-badge status-${escapeHtml(o.status)}">${escapeHtml(o.status)}</span></div>
          </td>
          <td>
            <div><strong>${escapeHtml(o.customerName)}</strong></div>
            ${o.customerUsername ? `<div><small class="ref-tag">@${escapeHtml(o.customerUsername)}</small></div>` : ''}
            ${o.customerPhone ? `<div style="font-size:0.82rem;color:var(--text);font-weight:600;margin-top:2px;">📱 ${escapeHtml(o.customerPhone)}</div>` : ''}
            ${o.customerEmail ? `<div style="font-size:0.8rem;color:var(--text-muted);">📧 ${escapeHtml(o.customerEmail)}</div>` : ''}
            ${quickContactBtns}
          </td>
          <td>
            ${itemsText}
            ${deliveryBlock}
          </td>
          <td>
            <div><strong>💳 ${escapeHtml(payMethod)}</strong></div>
            ${payNum}
            ${payRef}
            ${receiptBadge}
          </td>
          <td>
            <div><strong>${formatMoney(o.totalRevenue)}</strong></div>
            <small class="text-success">Ganancia: +${formatMoney(o.grossProfit)}</small>
          </td>
          <td>
            <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start;">
              <select class="select-input" data-order-status="${escapeHtml(o.id)}" style="width:100%;">
                ${['pendiente', 'confirmado', 'entregado', 'cancelado']
          .map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`)
          .join('')}
              </select>
              ${contactActionHtml}
            </div>
          </td>
        </tr>`;
    })
    .join('');

  adminOrdersBody.querySelectorAll('[data-copy-phone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const phone = btn.getAttribute('data-copy-phone');
      navigator.clipboard?.writeText(phone);
      showToast(`Teléfono ${phone} copiado.`, 'success');
    });
  });

  adminOrdersBody.querySelectorAll('[data-view-receipt]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-view-receipt');
      const ord = state.orders.find((o) => o.id === id);
      if (ord) openAdminReceiptModal(ord);
    });
  });

  adminOrdersBody.querySelectorAll('[data-order-status]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const id = sel.getAttribute('data-order-status');
      try {
        await adminApi(`/api/orders/${encodeURIComponent(id)}/status`, {
          method: 'PATCH',
          body: { status: sel.value }
        });
        showToast(`Pedido ${id} actualizado a "${sel.value}".`, 'success');
        await Promise.all([loadOrders(), loadFinance(), loadProducts(), loadCustomers()]);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

// --- CUSTOMERS ---
async function loadCustomers() {
  const data = await adminApi('/api/customers');
  state.customers = data.customers || [];
  renderAdminCustomers();
}

function renderAdminCustomers() {
  if (!state.customers.length) {
    adminCustomersBody.innerHTML = '<tr><td colspan="5" class="empty-state">No hay clientes registrados todavía.</td></tr>';
    return;
  }

  adminCustomersBody.innerHTML = state.customers
    .map(
      (c, idx) => {
        const isGoogle = c.authProvider === 'google' || c.authProvider === 'google-email' || Boolean(c.googleId);
        const hasPhone = String(c.phone || '').replace(/\D+/g, '').length >= 7;
        const rowCls = idx >= 14 ? ' class="row-deferred"' : '';
        return `
      <tr${rowCls}>
        <td>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong>${escapeHtml(c.name)}</strong>
            ${isGoogle ? '<span class="google-badge">Google</span>' : ''}
          </div>
          ${c.username ? `<small class="ref-tag">@${escapeHtml(c.username)}</small>` : ''}
        </td>
        <td>
          ${c.phone ? `<div style="font-size:0.84rem;font-weight:600;">📱 ${escapeHtml(c.phone)}</div>` : '<small class="text-muted">Sin WhatsApp aún</small>'}
          ${c.email ? `<div style="font-size:0.82rem;color:var(--text-muted);">📧 ${escapeHtml(c.email)}</div>` : ''}
          ${c.address ? `<div style="font-size:0.79rem;color:var(--text-muted);">🏠 ${escapeHtml(c.address)}</div>` : ''}
        </td>
        <td>${c.ordersCount}</td>
        <td><strong>${formatMoney(c.totalSpent)}</strong></td>
        <td>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            ${
              hasPhone
                ? `<a href="${whatsappLink(c.phone, `Hola ${c.name}, te saludamos de Negocios & S.R.`)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">
                    💬 WhatsApp
                  </a>
                  <a href="tel:${escapeHtml(c.phone)}" class="btn btn-secondary btn-sm">📞 Llamar</a>`
                : c.email
                  ? `<a href="mailto:${escapeHtml(c.email)}?subject=${encodeURIComponent('Bienvenido a Negocios & S.R')}" class="btn btn-secondary btn-sm">
                      📧 Correo
                    </a>`
                  : ''
            }
            <button type="button" class="btn btn-danger btn-sm" data-del-cust="${escapeHtml(c.id)}">Eliminar</button>
          </div>
        </td>
      </tr>`;
      }
    )
    .join('');

  adminCustomersBody.querySelectorAll('[data-del-cust]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-cust');
      const customer = state.customers.find((c) => c.id === id);
      const label = customer ? `"${customer.name}"` : 'este cliente';
      if (!confirm(`¿Eliminar a ${label}? Sus pedidos anteriores se conservarán en el historial.`)) return;
      try {
        await adminApi(`/api/customers/${encodeURIComponent(id)}`, { method: 'DELETE' });
        showToast('Cliente eliminado.', 'success');
        await Promise.all([loadCustomers(), loadFinance()]);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

// Background auto-refresh of orders every 25s while logged in and tab is visible
setInterval(() => {
  if (state.token && document.visibilityState === 'visible' && !adminApp.classList.contains('hidden')) {
    loadOrders().catch(() => {});
  }
}, 25000);

// Init
initThemeToggle();
initPasswordToggles();
registerPWA();
checkSession()
  .catch(() => {})
  .finally(() => {
    window.__appReady = true;
    window.dispatchEvent(new Event('app:ready'));
  });




