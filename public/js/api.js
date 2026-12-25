export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatMoney(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2
  }).format(num);
}

export function formatDate(iso) {
  if (!iso) return '';
  const datePart = String(iso).slice(0, 10);
  const [y, m, d] = datePart.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function renderStars(avg) {
  const rounded = Math.round(Number(avg) || 0);
  let out = '';
  for (let i = 1; i <= 5; i++) {
    out += i <= rounded ? '★' : '☆';
  }
  return out;
}

export function whatsappLink(phone, text = '') {
  const digits = String(phone || '').replace(/\D+/g, '');
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('aria-atomic', 'false');
    if ('popover' in HTMLElement.prototype) {
      container.setAttribute('popover', 'manual');
    }
    document.body.appendChild(container);
  }
  // Re-promote popover to top of top-layer stack above any open <dialog>
  if (typeof container.showPopover === 'function') {
    try {
      if (container.matches(':popover-open')) container.hidePopover();
      container.showPopover();
    } catch {
      // ignore if unsupported
    }
  }
  while (container.children.length > 2) {
    container.firstElementChild?.remove();
  }

  const el = document.createElement('div');
  const variant = type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : '';
  el.className = `toast ${variant}`.trim();
  const icon = type === 'success' ? '✓' : type === 'error' ? '!' : 'ℹ';
  el.innerHTML = `<span class="toast-icon" aria-hidden="true">${icon}</span><span class="toast-message">${escapeHtml(message)}</span><button type="button" class="toast-close" aria-label="Cerrar">×</button>`;
  container.appendChild(el);

  const remove = () => {
    if (!el.isConnected) return;
    el.classList.add('is-hiding');
    setTimeout(() => el.remove(), 180);
  };
  el.querySelector('.toast-close')?.addEventListener('click', remove);
  setTimeout(remove, 3600);
}

export function buildProductPromo(product, origin = window.location.origin) {
  const url = `${origin}/?producto=${encodeURIComponent(product.id)}`;
  const priceStr = formatMoney(product.price);
  const hasDiscount = Number(product.oldPrice) > Number(product.price);
  const discountPct = hasDiscount
    ? Math.round(((Number(product.oldPrice) - Number(product.price)) / Number(product.oldPrice)) * 100)
    : 0;
  const priceLine = hasDiscount
    ? `🔥 *OFERTA -${discountPct}%:* ${priceStr} (Antes: ${formatMoney(product.oldPrice)})`
    : `💰 *Precio:* ${priceStr}`;
  const desc = product.description ? `\n${product.description.slice(0, 140)}` : '';
  const text = `✨ *${product.name}* — Negocios & S.R\n${priceLine}${desc}\n👉 Ver fotos y pedir aquí: ${url}`;
  return { url, text, discountPct, hasDiscount };
}

export function formatFileSize(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

let activeRequests = 0;
let progressBarEl = null;

function ensureProgressBar() {
  if (progressBarEl) return progressBarEl;
  progressBarEl = document.createElement('div');
  progressBarEl.className = 'app-progress-bar';
  progressBarEl.setAttribute('role', 'progressbar');
  progressBarEl.setAttribute('aria-label', 'Cargando');
  progressBarEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progressBarEl);
  return progressBarEl;
}

export function setTopProgress(isLoading) {
  const bar = ensureProgressBar();
  if (isLoading) {
    activeRequests += 1;
    bar.classList.add('is-active');
    bar.setAttribute('aria-hidden', 'false');
  } else {
    activeRequests = Math.max(0, activeRequests - 1);
    if (activeRequests === 0) {
      bar.classList.remove('is-active');
      bar.setAttribute('aria-hidden', 'true');
    }
  }
}

export function setButtonLoading(btn, isLoading, loadingText = 'Procesando...') {
  if (!btn) return;
  if (isLoading) {
    if (!btn.dataset.originalHtml) {
      btn.dataset.originalHtml = btn.innerHTML;
    }
    btn.disabled = true;
    btn.classList.add('is-loading');
    btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${escapeHtml(loadingText)}</span>`;
  } else {
    btn.disabled = false;
    btn.classList.remove('is-loading');
    if (btn.dataset.originalHtml !== undefined) {
      btn.innerHTML = btn.dataset.originalHtml;
      delete btn.dataset.originalHtml;
    }
  }
}

export async function apiRequest(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !(options.body instanceof Blob) && !(options.body instanceof File) && typeof options.body === 'object') {
    headers['Content-Type'] = 'application/json';
    options = { ...options, body: JSON.stringify(options.body) };
  }
  setTopProgress(true);
  try {
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Error ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  } finally {
    setTopProgress(false);
  }
}

export function uploadFileWithProgress(url, file, { headers = {}, onProgress } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    Object.entries(headers).forEach(([key, val]) => {
      if (val !== undefined && val !== null) xhr.setRequestHeader(key, String(val));
    });
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

    setTopProgress(true);

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && typeof onProgress === 'function') {
        const percent = Math.min(100, Math.round((e.loaded / e.total) * 100));
        onProgress(percent, e.loaded, e.total);
      }
    });

    xhr.addEventListener('load', () => {
      setTopProgress(false);
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        if (typeof onProgress === 'function') onProgress(100, file.size, file.size);
        resolve(data);
      } else {
        reject(new Error(data.error || `Error al subir (${xhr.status})`));
      }
    });

    xhr.addEventListener('error', () => {
      setTopProgress(false);
      reject(new Error('Error de red al subir el archivo. Verifica tu conexión.'));
    });

    xhr.addEventListener('abort', () => {
      setTopProgress(false);
      reject(new Error('Carga cancelada.'));
    });

    xhr.send(file);
  });
}

let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

export async function closeTopLayer(dialog) {
  if (!dialog || !dialog.open) return;
  if (!supportsTopLayerExit()) {
    if (dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations ? dialog.getAnimations({ subtree: true }) : [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 400))
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

export function enableDialogLightDismiss(dialog) {
  if (!dialog) return;
  dialog.addEventListener('close', () => {
    dialog.removeAttribute('data-closing');
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      closeTopLayer(dialog);
    }
  });
  dialog.addEventListener('cancel', (e) => {
    if (!supportsTopLayerExit()) {
      e.preventDefault();
      closeTopLayer(dialog);
    }
  });
}

export function initPwaInstall(buttonEl) {
  const buttons = Array.from(document.querySelectorAll('[data-install-app]'));
  if (buttonEl && !buttons.includes(buttonEl)) buttons.push(buttonEl);
  if (!buttons.length) return;

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  if (isStandalone) {
    buttons.forEach((b) => b.classList.add('hidden'));
    return;
  }

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    buttons.forEach((b) => b.classList.remove('hidden'));
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    buttons.forEach((b) => b.classList.add('hidden'));
    showToast('¡Aplicación instalada correctamente!', 'success');
  });

  const openInstallGuide = () => {
    const dialog = document.getElementById('installAppDialog');
    if (!dialog || typeof dialog.showModal !== 'function') {
      showToast('Usa el menú de tu navegador → "Agregar a pantalla de inicio".', 'info');
      return;
    }
    const ua = navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    document.getElementById('installGuideIos')?.classList.toggle('is-detected', isIos);
    document.getElementById('installGuideAndroid')?.classList.toggle('is-detected', !isIos && isAndroid);
    dialog.showModal();
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try {
          const choice = await deferredPrompt.userChoice;
          if (choice?.outcome === 'accepted') {
            deferredPrompt = null;
            return;
          }
        } catch {
          // fall back to visual guide
        }
        deferredPrompt = null;
      }
      openInstallGuide();
    });
  });
}

export function initPasswordToggles() {
  const eye = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.7"/></svg>';
  const eyeOff = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.58 10.58a2 2 0 1 0 2.83 2.83"/><path d="M9.36 5.37A11.4 11.4 0 0 1 12 5c6.5 0 10 7 10 7a17.1 17.1 0 0 1-4.07 4.93M6.61 6.61A17.2 17.2 0 0 0 2 12s3.5 7 10 7a11.4 11.4 0 0 0 5.39-1.33"/></svg>';

  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.classList.add('password-toggle-basic');
    btn.innerHTML = eye;
    btn.setAttribute('aria-label', 'Mostrar contraseña');
    btn.setAttribute('title', 'Mostrar contraseña');
    btn.setAttribute('aria-pressed', 'false');

    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.innerHTML = isHidden ? eyeOff : eye;
      btn.setAttribute('aria-label', isHidden ? 'Ocultar contraseña' : 'Mostrar contraseña');
      btn.setAttribute('title', isHidden ? 'Ocultar contraseña' : 'Mostrar contraseña');
      btn.setAttribute('aria-pressed', String(isHidden));
    });
  });
}

export function hydrateLazyImages(root = document) {
  root.querySelectorAll('img.media-img').forEach((img) => {
    const markLoaded = () => {
      img.classList.add('is-loaded');
      img.closest('.product-media, .detail-media-box')?.classList.add('media-loaded');
    };
    if (img.complete && img.naturalWidth > 0) {
      markLoaded();
    } else {
      img.addEventListener('load', markLoaded, { once: true });
      img.addEventListener('error', markLoaded, { once: true });
    }
  });
}

export function renderMediaPreview(media, alt = 'Producto', compact = false) {
  const m = media || {};
  const url = escapeHtml(m.url || '');
  const fileName = escapeHtml(m.fileName || 'Archivo');
  const kind = m.kind || 'image';

  if (kind === 'image' && url) {
    return `<img class="media-img" src="${url}" alt="${escapeHtml(alt)}" loading="${compact ? 'lazy' : 'eager'}" decoding="async" />`;
  }
  if (kind === 'video' && url) {
    return compact
      ? `<video src="${url}" muted playsinline preload="metadata"></video>`
      : `<video src="${url}" controls playsinline></video>`;
  }
  if (kind === 'audio' && url) {
    return `<div class="file-preview-box">
      <div class="file-preview-icon">🎵</div>
      <div class="file-preview-name">${fileName}</div>
      ${compact ? '' : `<audio src="${url}" controls style="width:90%;margin-top:8px;"></audio>`}
    </div>`;
  }
  if (kind === 'pdf' && url) {
    if (!compact) {
      return `<div class="file-preview-box" style="width:100%;">
        <div class="file-preview-icon">📄</div>
        <div class="file-preview-name">${fileName}</div>
        <a href="${url}" target="_blank" rel="noopener" class="btn btn-primary btn-sm" style="margin-top:6px;">Abrir documento PDF</a>
      </div>`;
    }
    return `<div class="file-preview-box">
      <div class="file-preview-icon">📄</div>
      <div class="file-preview-name">${fileName}</div>
      <span class="ref-tag">Documento PDF</span>
    </div>`;
  }
  return `<div class="file-preview-box">
    <div class="file-preview-icon">📎</div>
    <div class="file-preview-name">${fileName}</div>
    ${compact ? '<span class="ref-tag">Archivo adjunto</span>' : `<a href="${url}" download class="btn btn-primary btn-sm" style="margin-top:6px;">Descargar archivo</a>`}
  </div>`;
}

const THEME_STORAGE_KEY = 'eliu_theme_v1';

export function initThemeToggle() {
  const applyTheme = (theme) => {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.textContent = isDark ? '☀️' : '🌙';
      const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
      btn.setAttribute('title', label);
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    });
  };

  let saved = '';
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY) || '';
  } catch {
    saved = '';
  }
  const initialTheme = saved === 'dark' || saved === 'light' ? saved : 'light';
  applyTheme(initialTheme);

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      applyTheme(next);
    });
  });
}


export function registerPWA() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // no-op: app still works online without SW
    });
  });
}


