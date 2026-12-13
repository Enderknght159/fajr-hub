/* دروس الفجر — core.js
   DOM helpers, toasts, modals, the hash router and small formatters.
   The router loads views lazily from ./views/<id>.js and always renders something. */

import { store } from './store.js';

/* ---------- DOM ---------- */

export function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  if (attrs && typeof attrs === 'object' && !(attrs instanceof Node) && !Array.isArray(attrs)) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'class' || key === 'className') {
        node.className = Array.isArray(value) ? value.filter(Boolean).join(' ') : String(value);
      } else if (key === 'dataset' && typeof value === 'object') {
        for (const [dataKey, dataValue] of Object.entries(value)) {
          if (dataValue !== null && dataValue !== undefined) node.dataset[dataKey] = String(dataValue);
        }
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(node.style, value);
      } else if (key === 'html') {
        node.innerHTML = String(value);
      } else if (key === 'text') {
        node.textContent = String(value);
      } else if (key === 'value' && 'value' in node) {
        node.value = value;
      } else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (value === true) {
        node.setAttribute(key, '');
      } else {
        node.setAttribute(key, String(value));
      }
    }
  } else if (attrs !== null && attrs !== undefined) {
    children.unshift(attrs);
  }
  appendChildren(node, children);
  return node;
}

function appendChildren(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false || child === true) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

export function h(html) {
  const template = document.createElement('template');
  template.innerHTML = String(html === null || html === undefined ? '' : html).trim();
  return template.content;
}

/* ---------- internals ---------- */

const ICONS = {
  info: 'i-info',
  ok: 'i-check',
  error: 'i-warn'
};

function icon(id, className = 'i') {
  return `<svg class="${className}" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
}

/* ---------- toast ---------- */

const TOAST_LIMIT = 4;
let toastSeq = 0;

export function toast(message, kind = 'info') {
  const host = document.getElementById('toast-host');
  if (!host) return () => {};
  const tone = ICONS[kind] ? kind : 'info';
  const id = `toast-${++toastSeq}`;
  const node = el('div', { class: `toast toast--${tone}`, id, role: tone === 'error' ? 'alert' : 'status' });
  const fragment = h(`
    <span class="toast__icon" aria-hidden="true">${icon(ICONS[tone])}</span>
    <p class="toast__text"></p>
    <button class="toast__close" type="button" aria-label="إغلاق">${icon('i-close')}</button>
  `);
  node.append(fragment);
  node.querySelector('.toast__text').textContent = String(message === null || message === undefined ? '' : message);

  let timer = 0;
  const dismiss = () => {
    if (!node.isConnected) return;
    clearTimeout(timer);
    node.classList.add('toast--out');
    setTimeout(() => node.remove(), 200);
  };
  node.querySelector('.toast__close').addEventListener('click', dismiss);
  node.addEventListener('mouseenter', () => clearTimeout(timer));
  node.addEventListener('mouseleave', () => { timer = setTimeout(dismiss, 2200); });

  host.append(node);
  while (host.children.length > TOAST_LIMIT) host.firstElementChild.remove();
  timer = setTimeout(dismiss, tone === 'error' ? 6500 : 4200);
  return dismiss;
}

/* ---------- modal ---------- */

const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled])',
  'select:not([disabled])', 'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',');
const modalStack = [];
let modalSeq = 0;
let scrollLocks = 0;

function lockScroll() {
  if (scrollLocks++ === 0) document.body.classList.add('is-locked');
}

function unlockScroll() {
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks === 0) document.body.classList.remove('is-locked');
}

export function openModal({ title = '', body = null, actions = [], onClose = null } = {}) {
  const host = document.getElementById('modal-host');
  if (!host) return { close() {} };

  const titleId = `modal-title-${++modalSeq}`;
  const previouslyFocused = document.activeElement;
  const wrap = el('div', { class: 'modal', role: 'presentation' });
  wrap.innerHTML = `
    <div class="modal__backdrop" data-close aria-hidden="true"></div>
    <div class="modal__dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}">
      <header class="modal__head">
        <h2 class="modal__title" id="${titleId}"></h2>
        <button class="icon-btn modal__close" type="button" data-close aria-label="إغلاق">${icon('i-close')}</button>
      </header>
      <div class="modal__body"></div>
      <footer class="modal__foot"></footer>
    </div>
  `;
  wrap.querySelector('.modal__title').textContent = String(title || '');
  const bodyHost = wrap.querySelector('.modal__body');
  appendContent(bodyHost, body);
  const footer = wrap.querySelector('.modal__foot');
  const list = Array.isArray(actions) ? actions.filter(Boolean) : [];

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKeydown, true);
    wrap.remove();
    unlockScroll();
    const index = modalStack.indexOf(entry);
    if (index !== -1) modalStack.splice(index, 1);
    if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
      previouslyFocused.focus({ preventScroll: true });
    }
    if (typeof onClose === 'function') {
      try {
        onClose();
      } catch (err) {
        console.error('[core] modal onClose failed', err);
      }
    }
  };
  const entry = { close, wrap };
  modalStack.push(entry);

  if (!list.length) list.push({ label: 'إغلاق', kind: 'ghost' });
  list.forEach((action) => {
    const button = el('button', {
      class: `btn btn-${action.kind || 'ghost'} btn-sm`,
      type: 'button'
    }, String(action.label || 'حسنًا'));
    button.addEventListener('click', () => {
      let result;
      try {
        result = typeof action.onClick === 'function' ? action.onClick() : undefined;
      } catch (err) {
        console.error('[core] modal action failed', err);
      }
      if (result !== false) close();
    });
    footer.append(button);
  });

  function onKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const dialog = wrap.querySelector('.modal__dialog');
    const items = [...dialog.querySelectorAll(FOCUSABLE)].filter((node) => node.offsetParent !== null || node === document.activeElement);
    if (!items.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  wrap.querySelectorAll('[data-close]').forEach((node) => node.addEventListener('click', close));
  document.addEventListener('keydown', onKeydown, true);
  host.append(wrap);
  lockScroll();

  const dialog = wrap.querySelector('.modal__dialog');
  const focusTarget = dialog.querySelector(FOCUSABLE) || dialog;
  requestAnimationFrame(() => {
    if (!closed) focusTarget.focus({ preventScroll: true });
  });

  return { close, el: wrap };
}

function appendContent(target, body) {
  if (body === null || body === undefined || body === false) return;
  if (Array.isArray(body)) {
    body.forEach((item) => appendContent(target, item));
    return;
  }
  if (body instanceof Node) {
    target.append(body);
    return;
  }
  target.append(h(String(body)));
}

export function confirmDialog(message) {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    openModal({
      title: 'تأكيد',
      body: el('p', { class: 'modal__text' }, String(message === null || message === undefined ? '' : message)),
      actions: [
        { label: 'إلغاء', kind: 'ghost', onClick: () => settle(false) },
        { label: 'تأكيد', kind: 'primary', onClick: () => settle(true) }
      ],
      onClose: () => settle(false)
    });
  });
}

/* ---------- router ---------- */

const ROUTES = {
  today: { title: 'اليوم' },
  schedule: { title: 'الجدول' },
  rules: { title: 'القواعد' },
  lessons: { title: 'الدروس' },
  production: { title: 'الإنتاج' },
  media: { title: 'الخطب والفتاوى' },
  thumbs: { title: 'الصور المصغرة' },
  data: { title: 'البيانات' }
};

const MORE_ROUTES = new Set(['rules', 'thumbs', 'data']);
const routeListeners = new Set();
let currentId = null;
let currentView = null;
let renderToken = 0;
let started = false;

function routeFromHash() {
  const raw = String(location.hash || '').trim();
  if (!raw || raw === '#') return 'today';
  if (!raw.startsWith('#/')) return null;
  const id = decodeURIComponent(raw.slice(2).split('?')[0]).replace(/\/+$/, '').trim();
  return id || 'today';
}

function hashFor(path) {
  return `#/${String(path || 'today').trim().replace(/^#\/?/, '').replace(/^\/+/, '')}`;
}

export const router = {
  go(path) {
    const target = hashFor(path);
    if (location.hash === target) {
      renderRoute();
      return;
    }
    location.hash = target;
  },
  current() {
    return currentId || routeFromHash() || 'today';
  },
  onChange(fn) {
    if (typeof fn !== 'function') return () => {};
    routeListeners.add(fn);
    return () => routeListeners.delete(fn);
  }
};

const ctx = {
  store,
  el,
  h,
  toast,
  openModal,
  confirmDialog,
  router,
  fmt,
  debounce
};
Object.defineProperty(ctx, 'thumbs', {
  enumerable: true,
  get() {
    return import('./thumbnails.js');
  }
});

function notifyRoute(id, meta) {
  routeListeners.forEach((fn) => {
    try {
      fn({ id, title: meta ? meta.title : '' });
    } catch (err) {
      console.error('[core] route listener failed', err);
    }
  });
}

function setActiveNav(id) {
  document.querySelectorAll('[data-route]').forEach((node) => {
    const active = node.dataset.route === id;
    node.classList.toggle('is-active', active);
    if (active) node.setAttribute('aria-current', 'page');
    else node.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-more]').forEach((node) => {
    const active = MORE_ROUTES.has(id);
    node.classList.toggle('is-active', active);
    if (active) node.setAttribute('aria-current', 'page');
    else node.removeAttribute('aria-current');
  });
}

function finishRender(root) {
  root.setAttribute('aria-busy', 'false');
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  const active = document.activeElement;
  const viewOwnsFocus = active && active !== root && root.contains(active);
  if (!viewOwnsFocus) root.focus({ preventScroll: true });
}

function renderProblem(root, { heading, message, id, error, showError = false }) {
  const card = el('div', { class: 'card problem-card' });
  const mark = el('span', { class: 'problem-card__icon', 'aria-hidden': 'true' });
  mark.innerHTML = icon('i-warn');
  const route = el('p', { class: 'problem-card__route' }, 'المسار: ');
  route.append(el('code', { class: 'code' }, id));
  card.append(mark, el('h2', { class: 'section-title' }, heading), el('p', { class: 'muted' }, message), route);
  if (showError && error) {
    const details = el('details', { class: 'problem-card__details' });
    details.append(el('summary', null, 'تفاصيل الخطأ'), el('pre', null, String(error.message || error)));
    card.append(details);
  }
  card.append(el('div', { class: 'row' }, el('a', { class: 'btn btn-ghost btn-sm', href: '#/today' }, 'العودة إلى اليوم')));
  root.append(card);
}

async function renderRoute() {
  const id = routeFromHash();
  if (id === null) return;
  const root = document.getElementById('view');
  if (!root) return;
  const token = ++renderToken;

  if (currentView && typeof currentView.unmount === 'function') {
    try {
      currentView.unmount();
    } catch (err) {
      console.error(`[router] unmount ${id} failed`, err);
    }
  }
  currentView = null;
  root.innerHTML = '';
  root.setAttribute('aria-busy', 'true');
  currentId = id;
  setActiveNav(id);

  const meta = ROUTES[id];
  document.title = meta ? `${meta.title} — دروس الفجر` : 'دروس الفجر';
  notifyRoute(id, meta);

  if (!meta) {
    renderProblem(root, {
      heading: 'الصفحة غير موجودة',
      message: 'لا توجد شاشة بهذا المسار. اختر قسمًا من القائمة.',
      id
    });
    finishRender(root);
    return;
  }

  root.innerHTML = '<div class="view-loading" role="status" aria-label="جارٍ التحميل"><span class="skeleton"></span></div>';

  try {
    const module = await import(`./views/${id}.js`);
    if (token !== renderToken) return;
    const view = module && module.default ? module.default : module;
    if (!view || typeof view.mount !== 'function') throw new Error('الوحدة لا تصدّر mount()');
    root.innerHTML = '';
    view.id = view.id || id;
    await view.mount(root, ctx);
    if (token !== renderToken) return;
    currentView = view;
  } catch (error) {
    if (token !== renderToken) return;
    console.warn(`[router] ${id}`, error);
    root.innerHTML = '';
    renderProblem(root, {
      heading: 'هذه الشاشة قيد الإنشاء',
      message: 'لم تُضَف هذه الشاشة إلى التطبيق بعد. ستعمل تلقائيًا عند إضافتها.',
      id,
      error,
      showError: true
    });
  }

  finishRender(root);
}

function startRouter() {
  if (started) return;
  started = true;
  Promise.resolve(store.ready).then(renderRoute).catch((err) => {
    console.error('[router] start failed', err);
  });
}

window.addEventListener('hashchange', () => {
  if (started) renderRoute();
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startRouter);
} else {
  queueMicrotask(startRouter);
}

/* ---------- formatters ---------- */

export function fmt(value) {
  if (value === null || value === undefined || value === '') return '—';
  const number = typeof value === 'number' ? value : Number(String(value).replace(/[,\s]/g, ''));
  if (!Number.isFinite(number)) return String(value);
  try {
    return new Intl.NumberFormat('ar-u-nu-latn').format(number);
  } catch (err) {
    return String(number);
  }
}

export function debounce(fn, ms = 200) {
  let timer = 0;
  const wrapped = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(null, args), ms);
  };
  wrapped.cancel = () => clearTimeout(timer);
  return wrapped;
}
