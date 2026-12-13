/* دروس الفجر — app.js
   Boots the shell: data banner, navigation sheet, network state, keyboard shortcut,
   PWA registration and the debug handle. The router mounts views once store.ready settles. */

import { store } from './store.js';
import { el, h, openModal, router, toast } from './core.js';

const NAV = [
  { id: 'today', label: 'اليوم', icon: 'i-today' },
  { id: 'schedule', label: 'الجدول', icon: 'i-schedule' },
  { id: 'lessons', label: 'الدروس', icon: 'i-lessons' },
  { id: 'production', label: 'الإنتاج', icon: 'i-production' },
  { id: 'media', label: 'الخطب والفتاوى', icon: 'i-media' },
  { id: 'rules', label: 'القواعد', icon: 'i-edit' },
  { id: 'thumbs', label: 'الصور المصغرة', icon: 'i-thumbs' },
  { id: 'data', label: 'البيانات', icon: 'i-data' }
];

function icon(id) {
  return `<svg class="i" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
}

/* ---------- data banner ---------- */

function renderBanner() {
  const host = document.getElementById('banner-host');
  if (!host) return;
  host.replaceChildren();
  if (!store.error) return;

  const card = el('div', { class: 'banner banner--error', role: 'alert' });
  card.append(h(`
    <span class="banner__icon" aria-hidden="true">${icon('i-warn')}</span>
    <div class="banner__text">
      <strong>ملف البيانات غير متاح</strong>
      <p>لم يتم العثور على <code class="code">data/app-data.json</code> أو تعذّر قراءته. شغّل
        <code class="code">python tools/build_data.py</code> ثم أعد تحميل الصفحة.</p>
      <p class="banner__detail"></p>
    </div>
  `));
  card.querySelector('.banner__detail').textContent = String(store.error.message || store.error);
  const retry = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'إعادة المحاولة');
  retry.addEventListener('click', () => location.reload());
  card.append(retry);
  host.append(card);
}

/* ---------- date + network ---------- */

function renderToday() {
  const iso = store.todayISO();
  const title = `${store.weekday(iso)} ${store.formatDate(iso)}`.trim();
  const short = `${store.weekday(iso)} · ${store.formatDate(iso).replace(/\s*\d{4}$/, '')}`;
  document.querySelectorAll('[data-today]').forEach((node) => {
    node.textContent = short;
    node.setAttribute('title', title);
  });
}

function renderNetwork() {
  const offline = navigator.onLine === false;
  const badge = document.getElementById('offline-badge');
  if (badge) badge.hidden = !offline;
  document.documentElement.classList.toggle('is-offline', offline);
}

/* ---------- navigation sheet ---------- */

let sheet = null;

function closeNavSheet() {
  const current = sheet;
  sheet = null;
  if (current) current.close();
}

function navSheetBody() {
  const wrap = el('div', { class: 'nav-sheet' });
  const active = router.current();
  NAV.forEach((item) => {
    const link = el('a', {
      class: `nav-sheet__item${item.id === active ? ' is-active' : ''}`,
      href: `#/${item.id}`,
      'data-route': item.id
    });
    link.innerHTML = `${icon(item.icon)}<span></span>`;
    link.querySelector('span').textContent = item.label;
    wrap.append(link);
  });
  return wrap;
}

function openNavSheet() {
  if (sheet) return;
  const menuButton = document.getElementById('btn-menu');
  if (menuButton) menuButton.setAttribute('aria-expanded', 'true');
  sheet = openModal({
    title: 'الأقسام',
    body: navSheetBody(),
    actions: [{ label: 'إغلاق', kind: 'ghost' }],
    onClose: () => {
      sheet = null;
      if (menuButton) menuButton.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ---------- wiring ---------- */

function wireNavigation() {
  document.querySelectorAll('#btn-menu, #btn-more').forEach((button) => {
    button.addEventListener('click', openNavSheet);
  });

  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('[data-route]') : null;
    if (!link) return;
    const id = link.dataset.route;
    if (!id) return;
    event.preventDefault();
    closeNavSheet();
    router.go(id);
  });

  router.onChange(() => closeNavSheet());
}

function wireShortcut() {
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const search = document.querySelector('#view input[type="search"], #view [data-search]');
    if (!search || typeof search.focus !== 'function') return;
    event.preventDefault();
    search.focus();
    if (typeof search.select === 'function') search.select();
  });
}

function wireNetwork() {
  window.addEventListener('offline', () => {
    renderNetwork();
    toast('انقطع الاتصال — تُعرض آخر بيانات محفوظة', 'error');
  });
  window.addEventListener('online', () => {
    renderNetwork();
    toast('عاد الاتصال بالإنترنت', 'ok');
  });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js').catch((err) => {
    console.warn('[app] service worker registration failed', err);
  });
}

/* ---------- boot ---------- */

async function boot() {
  renderToday();
  renderNetwork();
  wireNavigation();
  wireShortcut();
  wireNetwork();
  renderBanner();
  store.subscribe(renderBanner);

  await store.ready;
  renderBanner();

  registerServiceWorker();
  document.documentElement.classList.add('is-ready');
  window.__fajr = { store, router, toast, openModal, version: '1.0.0' };
}

boot();
