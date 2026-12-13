/* دروس الفجر — lessons.js
   The lessons browser: a sticky toolbar over all 748 records, derived book and
   reciter facets, three sort orders, stacked cards on phones and a table from
   900px up, paged results and a details modal. The hash is the source of truth,
   so every filtered view is a deep link. Create, edit and delete run through the
   shared forms kit; every mutation re-renders the current filtered page. */

import { openForm, confirmDelete, toastUndo } from '../forms.js';

const PAGE = 60;
const WIDE_QUERY = '(min-width: 900px)';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

const SORTS = [
  { value: 'new', label: 'الأحدث أولاً' },
  { value: 'old', label: 'الأقدم أولاً' },
  { value: 'subject', label: 'حسب المادة' }
];
const SORT_VALUES = new Set(SORTS.map((item) => item.value));

const facetCache = { source: null, facets: null };
let mounted = null;

/* ---------- helpers ---------- */

function effectiveBook(lesson, subjects) {
  const own = lesson.book ? String(lesson.book).trim() : '';
  if (own) return own;
  const subject = subjects.get(lesson.subject);
  return subject && subject.book ? String(subject.book).trim() : '';
}

function safeHref(url) {
  const text = String(url === null || url === undefined ? '' : url).trim();
  return /^https?:\/\//i.test(text) ? text : '';
}

function isoParam(value) {
  const text = String(value === null || value === undefined ? '' : value).trim();
  return DATE_RE.test(text) ? text : '';
}

function readParams(store) {
  const out = { q: '', subject: '', book: '', reciter: '', from: '', to: '', sort: 'new' };
  const hash = String(location.hash || '');
  const at = hash.indexOf('?');
  if (at === -1) return out;
  let params;
  try {
    params = new URLSearchParams(hash.slice(at + 1));
  } catch (err) {
    return out;
  }
  const q = (params.get('q') || '').trim();
  if (q) out.q = q;
  const subject = params.get('subject') || '';
  if (subject && store.subject(subject)) out.subject = subject;
  out.book = (params.get('book') || '').trim();
  out.reciter = (params.get('reciter') || '').trim();
  out.from = isoParam(params.get('from'));
  out.to = isoParam(params.get('to'));
  const sort = params.get('sort') || '';
  if (SORT_VALUES.has(sort)) out.sort = sort;
  return out;
}

function buildFacets(store) {
  if (facetCache.source === store.lessons) return facetCache.facets;
  const subjects = new Map(store.subjects.map((subject) => [subject.key, subject]));
  const order = new Map(store.subjects.map((subject, index) => [subject.key, index]));
  const books = new Map();
  const reciters = new Map();
  const rank = (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'ar');

  for (const lesson of store.lessons) {
    const book = effectiveBook(lesson, subjects);
    if (book) books.set(book, (books.get(book) || 0) + 1);
    const reciter = lesson.reciter ? String(lesson.reciter).trim() : '';
    if (reciter) reciters.set(reciter, (reciters.get(reciter) || 0) + 1);
  }

  const facets = {
    subjects,
    order,
    books: [...books].sort(rank).map(([name, count]) => ({ name, count })),
    reciters: [...reciters].sort(rank).map(([name, count]) => ({ name, count }))
  };
  facetCache.source = store.lessons;
  facetCache.facets = facets;
  return facets;
}

function sortRows(rows, sort, order) {
  const subjectOrder = (lesson) => {
    const value = order.get(lesson.subject);
    return value === undefined ? 99 : value;
  };
  const byDate = (a, b) => String(a.date).localeCompare(String(b.date))
    || Number(a.no || 0) - Number(b.no || 0);
  if (sort === 'old') rows.sort((a, b) => byDate(a, b) || subjectOrder(a) - subjectOrder(b));
  else if (sort === 'subject') rows.sort((a, b) => subjectOrder(a) - subjectOrder(b) || byDate(b, a));
  else rows.sort((a, b) => byDate(b, a) || subjectOrder(a) - subjectOrder(b));
  return rows;
}

const STYLES = `
.v-lessons { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.v-lessons .ls-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; }

.v-lessons .ls-toolbar {
  position: sticky;
  top: 0;
  z-index: 6;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 10px 0 12px;
  background: var(--cream);
  border-bottom: 1px solid var(--line);
}
.v-lessons .ls-search { display: flex; min-width: 0; }
.v-lessons .ls-search .input { min-height: 42px; min-width: 0; }
.v-lessons .ls-filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(146px, 1fr));
  gap: 8px;
  min-width: 0;
  align-items: end;
}
.v-lessons .ls-filters .field { margin: 0; gap: 4px; min-width: 0; }
.v-lessons .ls-filters .field > label { font-size: 11.5px; color: var(--muted); }
.v-lessons .ls-filters .input,
.v-lessons .ls-filters .select { min-height: 38px; min-width: 0; font-size: 13.5px; }
.v-lessons .ls-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.v-lessons .ls-actions .segmented button { min-height: 30px; padding: 0 10px; font-size: 12.5px; }

.v-lessons .ls-summary { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.v-lessons .ls-count { font-size: 13.5px; font-weight: 700; color: var(--green-ink); }
.v-lessons .ls-chips { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
.v-lessons .ls-chip { max-width: 100%; }
.v-lessons .ls-chip > span { max-width: 24ch; overflow: hidden; text-overflow: ellipsis; }
.v-lessons .ls-chip .i { width: 12px; height: 12px; opacity: .7; }

.v-lessons .ls-cards { display: grid; gap: 10px; }
.v-lessons .ls-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 16px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
}
.v-lessons .ls-card::before {
  content: "";
  position: absolute;
  inset-inline-start: 0;
  top: 10px;
  bottom: 10px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--ls-accent, var(--green));
}
.v-lessons .ls-card:hover { border-color: var(--line-strong); }
.v-lessons .ls-card__top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.v-lessons .ls-subject { font-size: 12.5px; color: var(--muted); }
.v-lessons .ls-dot { width: 9px; height: 9px; border-radius: 50%; flex: none; background: var(--ls-accent, var(--green)); }
.v-lessons .ls-icon-link {
  margin-inline-start: auto;
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--paper);
  color: var(--green-deep);
}
.v-lessons .ls-icon-link:hover { border-color: var(--green); background: var(--green-tint); }
.v-lessons .ls-icon-link .i { width: 16px; height: 16px; }
.v-lessons .ls-card__top .ls-icon-link { margin-inline-start: 0; }
.v-lessons .ls-card__top .ls-row-actions { margin-inline-start: auto; }
.v-lessons .ls-row-actions { display: inline-flex; align-items: center; gap: 4px; flex: none; }
.v-lessons .ls-act {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--paper);
  color: var(--green-deep);
}
.v-lessons .ls-act:hover { border-color: var(--green); background: var(--green-tint); }
.v-lessons .ls-act--danger { color: var(--danger); }
.v-lessons .ls-act--danger:hover { border-color: var(--danger); background: rgba(180, 68, 47, .1); }
.v-lessons .ls-act .i { width: 15px; height: 15px; }
.v-lessons .ls-topic {
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ink);
  font-family: var(--font-text);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.6;
  text-align: start;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.v-lessons .ls-topic:hover { color: var(--green-deep); }
.v-lessons .ls-topic--empty { color: var(--muted); font-weight: 400; }
.v-lessons .ls-book { font-size: 12.5px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.v-lessons .ls-card__foot { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 11.5px; color: var(--muted); }
.v-lessons .ls-meta { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
.v-lessons .ls-meta .i { width: 14px; height: 14px; }

.v-lessons .table-wrap { margin: 0; }
.v-lessons .ls-table { font-size: 13.5px; }
.v-lessons .ls-table tbody tr { cursor: pointer; }
.v-lessons .ls-table tbody tr:nth-child(even) td { background: rgba(242, 236, 223, .5); }
.v-lessons .ls-table tbody tr:hover td { background: rgba(201, 171, 95, .16); }
.v-lessons .ls-table td { padding: 9px 12px; }
.v-lessons .ls-cell-date { white-space: nowrap; }
.v-lessons .ls-weekday { display: block; font-size: 11px; color: var(--muted); }
.v-lessons .ls-cell-subject { white-space: nowrap; }
.v-lessons .ls-cell-subject .ls-meta { gap: 7px; }
.v-lessons .ls-cell-no { white-space: nowrap; font-variant-numeric: tabular-nums; }
.v-lessons .ls-cell-title { min-width: 200px; }
.v-lessons .ls-cell-book,
.v-lessons .ls-cell-reciter { max-width: 190px; color: var(--muted); }
.v-lessons .ls-cell-book .ls-topic { font-size: 13.5px; line-height: 1.55; }
.v-lessons .ls-ellipsis { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.v-lessons .ls-cell-link { white-space: nowrap; }
.v-lessons .ls-cell-link a {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--green-deep);
}
.v-lessons .ls-cell-link a:hover { border-color: var(--green); background: var(--green-tint); }
.v-lessons .ls-cell-link .i { width: 15px; height: 15px; }

.v-lessons .ls-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.v-lessons .ls-foot-count { font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums; }

.ls-detail { display: flex; flex-direction: column; gap: 14px; }
.ls-detail__meta { gap: 6px; }
.ls-detail__topic {
  font-family: var(--font-display);
  font-size: 17px;
  line-height: 1.65;
  color: var(--green-ink);
  overflow-wrap: anywhere;
}
.ls-detail__list { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 8px 14px; margin: 0; font-size: 13.5px; }
.ls-detail__list dt { color: var(--muted); }
.ls-detail__list dd { margin: 0; color: var(--ink); overflow-wrap: anywhere; }
.ls-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid rgba(154, 123, 51, .3);
  border-radius: var(--radius-sm);
  background: var(--gold-soft);
  color: #6f571f;
  font-size: 12.5px;
  line-height: 1.65;
}
.ls-note .i { width: 16px; height: 16px; flex: none; margin-top: 3px; }

@media (max-width: 979.98px) {
  .v-lessons .ls-toolbar { top: var(--topbar-h); }
}
`;

/* ---------- view ---------- */

export default {
  id: 'lessons',
  title: 'الدروس',
  icon: 'i-lessons',

  mount(root, ctx) {
    const { store, el, fmt } = ctx;

    const style = document.createElement('style');
    style.textContent = STYLES;
    document.head.append(style);

    const icon = (id) => ctx.h(`<svg class="i" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`).firstElementChild;

    let facets = buildFacets(store);
    let sourceLessons = store.lessons;
    const state = readParams(store);
    if (state.book && !facets.books.some((item) => item.name === state.book)) state.book = '';
    if (state.reciter && !facets.reciters.some((item) => item.name === state.reciter)) state.reciter = '';

    const view = { rows: [], limit: PAGE, wide: window.matchMedia(WIDE_QUERY).matches };
    const refs = {};

    if (!store.lessons.length) {
      const box = el('div', { class: 'empty' });
      box.append(
        icon('i-file'),
        el('h3', null, 'لا توجد دروس في البيانات'),
        el('p', null, 'لم تُحمّل أي دروس. تحقّق من data/app-data.json أو أعد تحميل الصفحة.')
      );
      root.append(box);
      mounted = { style, media: null, onMedia: null, unsubscribe: () => {}, cancel: () => {} };
      return;
    }

    /* ---------- toolbar ---------- */

    const field = (text, control) => el('div', { class: 'field' }, el('label', { for: control.id }, text), control);
    const optionList = (allLabel, items) => {
      const frag = document.createDocumentFragment();
      frag.append(el('option', { value: '' }, allLabel));
      items.forEach((item) => frag.append(el('option', { value: item.name }, `${item.name} (${fmt(item.count)})`)));
      return frag;
    };

    refs.search = el('input', {
      class: 'input',
      id: 'ls-q',
      type: 'search',
      placeholder: 'ابحث في العنوان أو الكتاب أو القارئ…',
      'data-search': '',
      autocomplete: 'off',
      'aria-label': 'بحث في الدروس'
    });
    refs.search.value = state.q;

    refs.subject = el('select', { class: 'select', id: 'ls-subject', 'aria-label': 'المادة' });
    refs.subject.append(el('option', { value: '' }, 'كل المواد'));
    store.subjects.forEach((subject) => refs.subject.append(el('option', { value: subject.key }, subject.name)));
    refs.subject.value = state.subject;

    refs.book = el('select', { class: 'select', id: 'ls-book', 'aria-label': 'الكتاب' });
    refs.book.append(optionList('كل الكتب', facets.books));
    refs.book.value = state.book;

    refs.reciter = el('select', { class: 'select', id: 'ls-reciter', 'aria-label': 'القارئ' });
    refs.reciter.append(optionList('كل القرّاء', facets.reciters));
    refs.reciter.value = state.reciter;

    refs.from = el('input', { class: 'input', id: 'ls-from', type: 'date', 'aria-label': 'من تاريخ' });
    refs.from.value = state.from;
    refs.to = el('input', { class: 'input', id: 'ls-to', type: 'date', 'aria-label': 'إلى تاريخ' });
    refs.to.value = state.to;

    const filters = el('div', { class: 'ls-filters' },
      field('المادة', refs.subject),
      field('الكتاب', refs.book),
      field('القارئ', refs.reciter),
      field('من تاريخ', refs.from),
      field('إلى تاريخ', refs.to)
    );

    const sortGroup = el('div', { class: 'segmented', role: 'group', 'aria-label': 'ترتيب النتائج' });
    refs.sortButtons = new Map();
    SORTS.forEach((item) => {
      const active = state.sort === item.value;
      const button = el('button', {
        type: 'button',
        class: active ? 'is-active' : '',
        'aria-pressed': active ? 'true' : 'false'
      }, item.label);
      button.addEventListener('click', () => setSort(item.value));
      refs.sortButtons.set(item.value, button);
      sortGroup.append(button);
    });

    const clearButton = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
    clearButton.append(icon('i-close'), 'مسح الفلاتر');
    clearButton.addEventListener('click', () => clearFilters());

    const actions = el('div', { class: 'ls-actions' },
      sortGroup,
      el('span', { class: 'spacer', 'aria-hidden': 'true' }),
      clearButton
    );

    const toolbar = el('div', { class: 'ls-toolbar' },
      el('div', { class: 'ls-search' }, refs.search),
      filters,
      actions
    );

    refs.total = el('span', { class: 'badge badge--muted' }, `${fmt(store.lessons.length)} درسًا`);

    const head = el('div', { class: 'ls-head' },
      el('h1', { class: 'ls-title' }, 'الدروس'),
      refs.total
    );

    refs.count = el('p', { class: 'ls-count', 'aria-live': 'polite' });
    refs.chips = el('div', { class: 'ls-chips' });
    const summary = el('div', { class: 'ls-summary' }, refs.count, refs.chips);

    refs.results = el('div', { class: 'ls-results' });
    refs.footCount = el('span', { class: 'ls-foot-count' });
    refs.more = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
    refs.more.append('تحميل المزيد', icon('i-plus'));
    refs.more.addEventListener('click', () => appendMore());
    refs.foot = el('div', { class: 'ls-foot' }, refs.footCount, refs.more);

    const wrapper = el('div', { class: 'v-lessons' }, head, toolbar, summary, refs.results, refs.foot);
    root.append(wrapper);

    /* ---------- data ---------- */

    const filterRows = () => {
      const rows = store.filterLessons({
        q: state.q,
        subject: state.subject,
        reciter: state.reciter,
        from: state.from,
        to: state.to
      });
      if (!state.book) return rows;
      return rows.filter((lesson) => effectiveBook(lesson, facets.subjects) === state.book);
    };

    const rebuildFacets = () => {
      facets = buildFacets(store);
      if (state.book && !facets.books.some((item) => item.name === state.book)) state.book = '';
      if (state.reciter && !facets.reciters.some((item) => item.name === state.reciter)) state.reciter = '';
      refs.book.replaceChildren(optionList('كل الكتب', facets.books));
      refs.reciter.replaceChildren(optionList('كل القرّاء', facets.reciters));
      syncControls();
    };

    /* ---------- rendering ---------- */

    const subjectWeekday = (lesson) => lesson.weekday || store.weekday(lesson.date) || '';

    const detailRow = (list, label, value) => {
      list.append(el('dt', null, label), el('dd', null, value));
    };

    const removeLesson = async (lesson) => {
      if (!lesson) return;
      const subject = facets.subjects.get(lesson.subject);
      const ok = await confirmDelete({
        ctx,
        title: 'حذف الدرس',
        message: `سيُحذف درس ${subject ? subject.name : ''} رقم ${fmt(lesson.no)} بتاريخ ${store.formatDate(lesson.date)}.`,
        detail: 'يمكن التراجع عن الحذف فورًا من الإشعار.',
        onConfirm: () => true
      });
      if (!ok) return;
      if (!store.deleteLesson(lesson.id)) {
        ctx.toast('تعذّر حذف الدرس', 'error');
        return;
      }
      toastUndo(ctx, 'تم حذف الدرس', () => {
        if (store.undo()) ctx.toast('تم التراجع عن الحذف', 'ok');
      });
    };

    const lessonForm = ({ lesson = null, defaults = {} } = {}) => {
      const editing = Boolean(lesson);
      const current = lesson || {};
      const books = facets.books.map((item) => item.name);
      const reciters = facets.reciters.map((item) => item.name);
      if (editing) {
        const subject = facets.subjects.get(lesson.subject);
        const book = effectiveBook(lesson, facets.subjects);
        openForm({
          ctx,
          title: 'تعديل بيانات الدرس',
          subtitle: `${subject ? subject.name : lesson.subject} · الدرس ${fmt(lesson.no)} · ${store.formatDate(lesson.date)}${book ? ' · ' + book : ''}`,
          fields: [
            { name: 'topic', label: 'العنوان', type: 'textarea', rows: 3 },
            { name: 'reciter', label: 'القارئ', type: 'text', datalist: reciters },
            { name: 'url', label: 'الرابط', type: 'url' }
          ],
          values: { topic: lesson.topic || '', reciter: lesson.reciter || '', url: lesson.url || '' },
          submitLabel: 'حفظ التعديلات',
          onSubmit: (data) => {
            const saved = store.updateLesson(lesson.id, {
              topic: String(data.topic || '').trim(),
              reciter: String(data.reciter || '').trim(),
              url: String(data.url || '').trim()
            });
            if (!saved) { ctx.toast('تعذّر حفظ التعديلات', 'error'); return false; }
            ctx.toast('تم تحديث الدرس', 'ok');
            return true;
          }
        });
        return;
      }
      openForm({
        ctx,
        title: editing ? 'تعديل الدرس' : 'إضافة درس',
        subtitle: editing ? 'عدّل الحقول ثم احفظ.' : 'أضف درسًا جديدًا إلى الأرشيف والجدول.',
        submitLabel: editing ? 'حفظ التعديل' : 'إضافة الدرس',
        fields: [
          {
            name: 'subject', label: 'المادة', type: 'select', required: true,
            options: store.subjects.map((item) => ({ value: item.key, label: item.name }))
          },
          { name: 'no', label: 'رقم الدرس', type: 'number', required: true, min: 1, max: 999 },
          { name: 'date', label: 'التاريخ', type: 'date', required: true },
          { name: 'book', label: 'الكتاب', type: 'text', datalist: books },
          { name: 'topic', label: 'العنوان', type: 'textarea', rows: 3 },
          { name: 'reciter', label: 'القارئ', type: 'text', datalist: reciters },
          { name: 'url', label: 'الرابط', type: 'url' }
        ],
        values: {
          subject: current.subject || defaults.subject || (store.subjects[0] && store.subjects[0].key) || '',
          no: current.no === null || current.no === undefined ? '' : current.no,
          date: current.date || defaults.date || store.todayISO(),
          book: current.book || '',
          topic: current.topic || '',
          reciter: current.reciter || '',
          url: current.url || ''
        },
        onSubmit: (data) => {
          const payload = {
            date: String(data.date || '').trim(),
            subject: String(data.subject || '').trim(),
            no: Number(data.no),
            book: String(data.book || '').trim(),
            topic: String(data.topic || '').trim(),
            reciter: String(data.reciter || '').trim(),
            url: String(data.url || '').trim()
          };
          if (!payload.date || !payload.subject || !Number.isFinite(payload.no)) {
            ctx.toast('أكمل الحقول المطلوبة', 'error');
            return false;
          }
          const saved = editing ? store.updateLesson(lesson.id, payload) : store.addLesson(payload);
          if (!saved) {
            ctx.toast('تعذّر حفظ الدرس', 'error');
            return false;
          }
          ctx.toast(editing ? 'تم تحديث الدرس' : 'تمت إضافة الدرس', 'ok');
          const visible = store.filterLessons({
            q: state.q, subject: state.subject, reciter: state.reciter, from: state.from, to: state.to
          }).some((item) => item.id === saved.id);
          if (!visible) ctx.toast('قد لا يظهر الدرس ضمن الفلتر الحالي', 'info');
          return true;
        }
      });
    };

    const rowActions = (lesson) => {
      const wrap = el('div', { class: 'ls-row-actions' });
      const edit = el('button', {
        class: 'ls-act', type: 'button', title: 'تعديل', 'aria-label': 'تعديل الدرس'
      }, icon('i-edit'));
      edit.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        lessonForm({ lesson });
      });
      const remove = el('button', {
        class: 'ls-act ls-act--danger', type: 'button', title: 'حذف', 'aria-label': 'حذف الدرس'
      }, icon('i-trash'));
      remove.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        removeLesson(lesson);
      });
      wrap.append(edit, remove);
      return wrap;
    };

    const openDetails = (lesson) => {
      const subject = facets.subjects.get(lesson.subject) || null;
      const book = effectiveBook(lesson, facets.subjects);
      const reciter = lesson.reciter ? String(lesson.reciter).trim() : '';
      const topic = lesson.topic ? String(lesson.topic).trim() : '';
      const no = lesson.no;
      const noSheet = lesson.no_sheet === null || lesson.no_sheet === undefined ? null : lesson.no_sheet;
      const href = safeHref(lesson.url);

      const body = el('div', { class: 'ls-detail' });
      const meta = el('div', { class: 'row ls-detail__meta' });
      meta.append(
        el('span', { class: 'badge' }, subject ? subject.name : '—'),
        el('span', { class: 'badge badge--muted' }, `الدرس ${fmt(no)}`)
      );
      body.append(meta);
      if (topic) body.append(el('p', { class: 'ls-detail__topic' }, topic));

      const list = el('dl', { class: 'ls-detail__list' });
      detailRow(list, 'المادة', subject ? subject.name : '—');
      detailRow(list, 'الكتاب', book || '—');
      detailRow(list, 'القارئ', reciter || '—');
      detailRow(list, 'التاريخ', `${subjectWeekday(lesson)} · ${store.formatDate(lesson.date)}`);
      if (lesson.day_no !== null && lesson.day_no !== undefined) detailRow(list, 'يوم الإنتاج', `اليوم ${fmt(lesson.day_no)}`);
      detailRow(list, 'رقم النشر', fmt(no));
      if (noSheet === null) detailRow(list, 'رقم الجدول', 'غير مدرج في الجدول');
      else if (Number(noSheet) !== Number(no)) detailRow(list, 'رقم الجدول', fmt(noSheet));
      body.append(list);

      if (href) {
        const link = el('a', { class: 'btn btn-ghost btn-sm', href, target: '_blank', rel: 'noopener noreferrer' });
        link.append(icon('i-link'), 'فتح في تيليجرام');
        body.append(el('div', { class: 'row' }, link));
      } else {
        body.append(el('p', { class: 'muted small' }, 'لا يوجد رابط تيليجرام لهذا الدرس.'));
      }

      if (lesson.corrected) {
        const note = el('div', { class: 'ls-note' });
        note.append(icon('i-info'), el('p', null, 'صُحّحت بيانات هذا الدرس أثناء المزامنة مع القناة (الرقم أو العنوان).'));
        body.append(note);
      }

      ctx.openModal({
        title: subject ? `${subject.name} · الدرس ${fmt(no)}` : `الدرس ${fmt(no)}`,
        body,
        actions: [
          {
            label: 'الصورة المصغرة',
            kind: 'ghost',
            onClick: () => {
              ctx.router.go(`thumbs?date=${encodeURIComponent(lesson.date)}&subject=${encodeURIComponent(lesson.subject)}&no=${encodeURIComponent(no)}`);
            }
          },
          {
            label: 'فتح يوم الإنتاج',
            kind: 'primary',
            onClick: () => {
              ctx.router.go(`production?date=${encodeURIComponent(lesson.date)}`);
            }
          },
          {
            label: 'تعديل',
            kind: 'ghost',
            onClick: () => {
              lessonForm({ lesson });
            }
          },
          {
            label: 'حذف',
            kind: 'danger',
            onClick: () => {
              removeLesson(lesson);
            }
          },
          { label: 'إغلاق', kind: 'ghost' }
        ]
      });
    };

    const cardNode = (lesson, index) => {
      const subject = facets.subjects.get(lesson.subject) || null;
      const accent = subject && COLOR_RE.test(String(subject.color || '')) ? subject.color : '';
      const topicText = lesson.topic ? String(lesson.topic).trim() : '';
      const book = effectiveBook(lesson, facets.subjects);
      const reciter = lesson.reciter ? String(lesson.reciter).trim() : '';
      const href = safeHref(lesson.url);
      const card = el('article', { class: 'ls-card', 'data-index': index });
      if (accent) card.style.setProperty('--ls-accent', accent);

      const top = el('div', { class: 'ls-card__top' });
      top.append(
        el('span', { class: 'ls-dot', 'aria-hidden': 'true' }),
        el('span', { class: 'ls-subject' }, subject ? subject.name : lesson.subject || '—'),
        el('span', { class: 'badge badge--muted' }, `الدرس ${fmt(lesson.no)}`)
      );
      if (href) {
        const link = el('a', {
          class: 'ls-icon-link',
          href,
          target: '_blank',
          rel: 'noopener noreferrer',
          'aria-label': 'رابط الدرس على تيليجرام'
        });
        link.append(icon('i-link'));
        top.append(link);
      }
      top.append(rowActions(lesson));

      const topic = el('button', {
        class: `ls-topic${topicText ? '' : ' ls-topic--empty'}`,
        type: 'button'
      }, topicText || 'بدون عنوان');

      const foot = el('div', { class: 'ls-card__foot' });
      const dateMeta = el('span', { class: 'ls-meta' });
      dateMeta.append(icon('i-calendar'), `${subjectWeekday(lesson)} · ${store.formatDate(lesson.date)}`);
      foot.append(dateMeta, el('span', { class: 'ls-meta' }, `القارئ: ${reciter || '—'}`));

      card.append(top, topic, el('p', { class: 'ls-book', title: book }, book || '—'), foot);
      return card;
    };

    const cardsFragment = (list, offset) => {
      const frag = document.createDocumentFragment();
      list.forEach((lesson, index) => frag.append(cardNode(lesson, offset + index)));
      return frag;
    };

    const rowNode = (lesson, index) => {
      const subject = facets.subjects.get(lesson.subject) || null;
      const accent = subject && COLOR_RE.test(String(subject.color || '')) ? subject.color : '';
      const topicText = lesson.topic ? String(lesson.topic).trim() : '';
      const book = effectiveBook(lesson, facets.subjects);
      const reciter = lesson.reciter ? String(lesson.reciter).trim() : '';
      const href = safeHref(lesson.url);
      const row = el('tr', { class: 'ls-row', 'data-index': index });

      const dateCell = el('td', { class: 'ls-cell-date' });
      dateCell.append(
        el('span', null, store.formatDate(lesson.date)),
        el('span', { class: 'ls-weekday' }, subjectWeekday(lesson))
      );

      const subjectCell = el('td', { class: 'ls-cell-subject' });
      if (accent) subjectCell.style.setProperty('--ls-accent', accent);
      const subjectMeta = el('span', { class: 'ls-meta' });
      subjectMeta.append(
        el('span', { class: 'ls-dot', 'aria-hidden': 'true' }),
        el('span', null, subject ? subject.name : lesson.subject || '—')
      );
      subjectCell.append(subjectMeta);

      const titleCell = el('td', { class: 'ls-cell-title' });
      titleCell.append(el('button', {
        class: `ls-topic${topicText ? '' : ' ls-topic--empty'}`,
        type: 'button'
      }, topicText || 'بدون عنوان'));

      const linkCell = el('td', { class: 'ls-cell-link' });
      if (href) {
        const link = el('a', { href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'رابط الدرس على تيليجرام' });
        link.append(icon('i-link'));
        linkCell.append(link);
      } else {
        linkCell.append(el('span', { class: 'muted' }, '—'));
      }

      row.append(
        dateCell,
        subjectCell,
        el('td', { class: 'ls-cell-no' }, fmt(lesson.no)),
        titleCell,
        el('td', { class: 'ls-cell-book' }, el('span', { class: 'ls-ellipsis', title: book }, book || '—')),
        el('td', { class: 'ls-cell-reciter' }, el('span', { class: 'ls-ellipsis', title: reciter }, reciter || '—')),
        linkCell,
        el('td', { class: 'ls-cell-actions' }, rowActions(lesson))
      );
      return row;
    };

    const appendRows = (tbody, list, offset) => {
      const frag = document.createDocumentFragment();
      list.forEach((lesson, index) => frag.append(rowNode(lesson, offset + index)));
      tbody.append(frag);
    };

    const tableNode = (list, offset) => {
      const headRow = el('tr');
      ['التاريخ', 'المادة', 'الدرس', 'العنوان', 'الكتاب', 'القارئ', 'الرابط', 'إجراءات'].forEach((label) => {
        headRow.append(el('th', { scope: 'col' }, label));
      });
      const tbody = el('tbody');
      appendRows(tbody, list, offset);
      const table = el('table', { class: 'table ls-table' }, el('thead', null, headRow), tbody);
      return el('div', { class: 'table-wrap' }, table);
    };

    const emptyState = () => {
      const box = el('div', { class: 'empty' });
      box.append(
        icon('i-search'),
        el('h3', null, 'لا توجد دروس مطابقة'),
        el('p', null, 'لم نجد درسًا يطابق البحث أو الفلاتر الحالية. جرّب كلمة أخرى أو أزل بعض الفلاتر.')
      );
      const button = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'مسح الفلاتر');
      button.addEventListener('click', () => clearFilters());
      box.append(button);
      return box;
    };

    const renderFoot = (shown, total) => {
      if (!total) {
        refs.foot.hidden = true;
        refs.more.disabled = true;
        refs.footCount.textContent = '';
        return;
      }
      refs.foot.hidden = false;
      refs.footCount.textContent = `عرض ${fmt(shown)} من ${fmt(total)}`;
      refs.more.disabled = shown >= total;
      refs.more.hidden = shown >= total;
    };

    const renderList = () => {
      const rows = view.rows;
      const shown = Math.min(view.limit, rows.length);
      refs.results.replaceChildren();
      if (!rows.length) {
        refs.results.append(emptyState());
        renderFoot(0, 0);
        return;
      }
      if (view.wide) {
        refs.results.append(tableNode(rows.slice(0, shown), 0));
      } else {
        refs.results.append(el('div', { class: 'ls-cards' }, cardsFragment(rows.slice(0, shown), 0)));
      }
      renderFoot(shown, rows.length);
    };

    const appendMore = () => {
      const rows = view.rows;
      if (view.limit >= rows.length) return;
      const start = view.limit;
      view.limit = Math.min(view.limit + PAGE, rows.length);
      const slice = rows.slice(start, view.limit);
      if (!slice.length) return;
      if (view.wide) {
        const tbody = refs.results.querySelector('.ls-table tbody');
        if (tbody) {
          appendRows(tbody, slice, start);
          renderFoot(view.limit, rows.length);
          return;
        }
      }
      const cards = refs.results.querySelector('.ls-cards');
      if (cards) {
        cards.append(cardsFragment(slice, start));
        renderFoot(view.limit, rows.length);
        return;
      }
      renderList();
    };

    const renderSummary = () => {
      const total = view.rows.length;
      refs.count.textContent = total ? `${fmt(total)} درسًا` : 'لا توجد دروس مطابقة';
      refs.chips.replaceChildren();
      const chips = [];
      if (state.q) chips.push({ key: 'q', label: `بحث: ${state.q}` });
      if (state.subject) {
        const subject = facets.subjects.get(state.subject);
        chips.push({ key: 'subject', label: subject ? subject.name : state.subject });
      }
      if (state.book) chips.push({ key: 'book', label: state.book });
      if (state.reciter) chips.push({ key: 'reciter', label: state.reciter });
      if (state.from) chips.push({ key: 'from', label: `من ${store.formatDate(state.from)}` });
      if (state.to) chips.push({ key: 'to', label: `إلى ${store.formatDate(state.to)}` });
      chips.forEach((chip) => {
        const button = el('button', {
          class: 'chip ls-chip',
          type: 'button',
          'aria-label': `إزالة الفلتر: ${chip.label}`
        }, el('span', null, chip.label), icon('i-close'));
        button.addEventListener('click', () => {
          state[chip.key] = '';
          syncControls();
          refresh();
          scheduleWrite();
        });
        refs.chips.append(button);
      });
    };

    /* ---------- state ---------- */

    const refresh = () => {
      view.rows = sortRows(filterRows(), state.sort, facets.order);
      view.limit = PAGE;
      if (refs.total) refs.total.textContent = `${fmt(store.lessons.length)} درسًا`;
      renderSummary();
      renderList();
    };

    const syncControls = () => {
      refs.search.value = state.q;
      refs.subject.value = state.subject;
      refs.book.value = state.book;
      refs.reciter.value = state.reciter;
      refs.from.value = state.from;
      refs.to.value = state.to;
    };

    const clearFilters = () => {
      state.q = '';
      state.subject = '';
      state.book = '';
      state.reciter = '';
      state.from = '';
      state.to = '';
      syncControls();
      refresh();
      scheduleWrite();
      refs.search.focus({ preventScroll: true });
    };

    const setSort = (value) => {
      if (!SORT_VALUES.has(value) || state.sort === value) return;
      state.sort = value;
      refs.sortButtons.forEach((button, key) => {
        const active = key === value;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      refresh();
      scheduleWrite();
    };

    const writeUrl = () => {
      const params = new URLSearchParams();
      if (state.q) params.set('q', state.q);
      if (state.subject) params.set('subject', state.subject);
      if (state.book) params.set('book', state.book);
      if (state.reciter) params.set('reciter', state.reciter);
      if (state.from) params.set('from', state.from);
      if (state.to) params.set('to', state.to);
      if (state.sort !== 'new') params.set('sort', state.sort);
      const query = params.toString();
      const target = `#/lessons${query ? `?${query}` : ''}`;
      if (location.hash === target) return;
      try {
        history.replaceState(null, '', target);
      } catch (err) {
        /* the address bar may be locked down; filters still work */
      }
    };
    const scheduleWrite = ctx.debounce(writeUrl, 300);

    /* ---------- events ---------- */

    const applySearch = () => {
      state.q = refs.search.value.trim();
      refresh();
      scheduleWrite();
    };
    const applySearchLater = ctx.debounce(applySearch, 250);

    refs.search.addEventListener('input', applySearchLater);
    refs.search.addEventListener('search', applySearchLater);
    refs.search.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      applySearchLater.cancel();
      applySearch();
      if (view.rows.length) openDetails(view.rows[0]);
    });

    const controlled = (node, key) => {
      node.addEventListener('change', () => {
        state[key] = node.value;
        refresh();
        scheduleWrite();
      });
    };
    controlled(refs.subject, 'subject');
    controlled(refs.book, 'book');
    controlled(refs.reciter, 'reciter');
    controlled(refs.from, 'from');
    controlled(refs.to, 'to');

    refs.results.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || target.closest('a[href]')) return;
      const node = target.closest('[data-index]');
      if (!node) return;
      const lesson = view.rows[Number(node.dataset.index)];
      if (lesson) openDetails(lesson);
    });

    const media = window.matchMedia(WIDE_QUERY);
    const onMedia = () => {
      if (media.matches === view.wide) return;
      view.wide = media.matches;
      renderList();
    };
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onMedia);
    else if (typeof media.addListener === 'function') media.addListener(onMedia);

    const unsubscribe = store.subscribe(() => {
      if (store.lessons === sourceLessons) return;
      sourceLessons = store.lessons;
      rebuildFacets();
      refresh();
    });

    refresh();
    writeUrl();

    mounted = {
      style,
      media,
      onMedia,
      unsubscribe,
      cancel: () => {
        applySearchLater.cancel();
        scheduleWrite.cancel();
      }
    };
  },

  unmount() {
    if (!mounted) return;
    const current = mounted;
    mounted = null;
    if (typeof current.cancel === 'function') current.cancel();
    if (typeof current.unsubscribe === 'function') current.unsubscribe();
    if (current.media) {
      if (typeof current.media.removeEventListener === 'function') current.media.removeEventListener('change', current.onMedia);
      else if (typeof current.media.removeListener === 'function') current.media.removeListener(current.onMedia);
    }
    if (current.style && current.style.isConnected) current.style.remove();
  }
};
