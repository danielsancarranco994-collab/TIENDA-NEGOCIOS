/* Negocios & S.R — Premium FX: Holographic 3D splash controller + 3D tilt cards */
(function () {
  'use strict';

  // Proactively refresh any registered Service Worker so stale caches never block modules
  if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      regs.forEach(function (r) { r.update().catch(function () {}); });
    }).catch(function () {});
  }

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- HOLOGRAPHIC 3D SPLASH SCREEN ---------------- */
  var splash = document.getElementById('appSplash');
  if (splash) {
    var fill = document.getElementById('splashFill');
    var pctEl = document.getElementById('splashPct');
    var textEl = document.getElementById('splashText');
    var SEEN_KEY = 'nsr_splash_seen_v2';
    var seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) { seen = false; }

    var MIN_DURATION = reduceMotion ? 350 : (seen ? 750 : 1650);
    var MAX_WAIT = 2600;
    var startedAt = performance.now();
    var progress = 0;
    var ready = Boolean(window.__appReady);
    var finished = false;

    var steps = [
      { at: 0, text: 'Cargando...' },
      { at: 35, text: 'Sincronizando catálogo...' },
      { at: 75, text: 'Preparando tienda...' },
      { at: 97, text: '¡Bienvenido!' }
    ];

    function setProgress(value) {
      progress = Math.max(progress, Math.min(100, value));
      var rounded = Math.round(progress);
      if (fill) fill.style.width = rounded + '%';
      if (pctEl) pctEl.textContent = rounded + '%';
      if (textEl) {
        for (var i = steps.length - 1; i >= 0; i--) {
          if (rounded >= steps[i].at) {
            if (textEl.textContent !== steps[i].text) textEl.textContent = steps[i].text;
            break;
          }
        }
      }
    }

    function hideSplash() {
      if (finished) return;
      finished = true;
      setProgress(100);
      try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* ignore */ }
      setTimeout(function () {
        splash.classList.add('is-leaving');
        document.body.classList.add('app-entering');
        splash.setAttribute('aria-hidden', 'true');
        setTimeout(function () {
          if (splash.parentNode) splash.parentNode.removeChild(splash);
          setTimeout(function () { document.body.classList.remove('app-entering'); }, 1000);
        }, 600);
      }, 180);
    }

    function tick() {
      if (finished) return;
      var elapsed = performance.now() - startedAt;
      var ratio = Math.min(1, elapsed / MIN_DURATION);
      var target = ready ? 100 * ratio : Math.min(94, 94 * (1 - Math.pow(1 - ratio, 2)));
      setProgress(progress + (target - progress) * 0.18);

      if ((ready && elapsed >= MIN_DURATION) || elapsed >= MAX_WAIT) {
        hideSplash();
        return;
      }
      requestAnimationFrame(tick);
    }

    var stage = splash.querySelector('.splash-stage');
    if (stage && !reduceMotion) {
      splash.addEventListener('pointermove', function (e) {
        var nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        var ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        stage.style.transform = 'perspective(960px) rotateX(' + (-ny * 10).toFixed(2) + 'deg) rotateY(' + (nx * 14).toFixed(2) + 'deg)';
      }, { passive: true });
    }

    splash.addEventListener('click', function () {
      hideSplash();
    });

    window.addEventListener('app:ready', function () { ready = true; });
    requestAnimationFrame(tick);
  }

  /* ---------------- 3D TILT CARDS ---------------- */
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!reduceMotion && finePointer) {
    var MAX_TILT = 8;
    var activeCard = null;
    var frame = 0;
    var lastEvent = null;

    function applyTilt() {
      frame = 0;
      if (!activeCard || !lastEvent) return;
      var rect = activeCard.getBoundingClientRect();
      var x = (lastEvent.clientX - rect.left) / rect.width;
      var y = (lastEvent.clientY - rect.top) / rect.height;
      var ry = (x - 0.5) * 2 * MAX_TILT;
      var rx = (0.5 - y) * 2 * MAX_TILT;
      activeCard.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      activeCard.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      activeCard.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      activeCard.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    }

    function resetCard(card) {
      if (!card) return;
      card.classList.remove('is-tilting');
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    }

    document.addEventListener('pointermove', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.product-card, .hero-stat-card, .kpi-card') : null;
      if (card !== activeCard) {
        resetCard(activeCard);
        activeCard = card;
        if (activeCard) activeCard.classList.add('is-tilting');
      }
      if (!activeCard) return;
      lastEvent = e;
      if (!frame) frame = requestAnimationFrame(applyTilt);
    }, { passive: true });

    document.addEventListener('pointerleave', function () {
      resetCard(activeCard);
      activeCard = null;
    });
  }
})();
