/* دروس الفجر — views/media.js
   شاشة «الخطب والفتاوى»: تبويبان (خطب الجمعة / أرشيف الفتاوى) مع بحث عربي مُطبَّع،
   فلاتر مشتقّة من البيانات نفسها، ترقيم صفحات، وحالة محفوظة في رابط الصفحة،
   وإضافة وتعديل وحذف عبر صندوق النماذج المشترك (forms.js).
   كل نص من البيانات يُدرج كعُقد نصّية، والتظليل يُبنى عقدةً بعقدة. */

import { openForm, confirmDelete, toastUndo } from '../forms.js';

const STYLE_ID = 'v-media-style';
const PAGE_SIZE = { sermons: 20, fatwas: 30 };
const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];
const CATEGORY_COLORS = [
  { fg: '#0f6b52', bg: '#e6efe9' },
  { fg: '#7a5a1f', bg: '#f3ead6' },
  { fg: '#8a4a37', bg: '#f4e7e2' },
  { fg: '#3f5d78', bg: '#e7ecf1' },
  { fg: '#5c4a73', bg: '#ece8f1' },
  { fg: '#565d50', bg: '#e9ebe5' }
];

let app = null;
let el = null;
let h = null;
let queueRender = null;
let queueUrl = null;

const board = {
  tab: 'sermons',
  sermons: freshSermons(),
  fatwas: freshFatwas()
};

/* سجلات أُضيفت للتوّ: تُعرض أولًا ولا يحجبها الفلتر الحالي. */
const pinned = { sermons: new Set(), fatwas: new Set() };

const ui = { panel: null, toolbar: null, results: null, tabs: [], summary: null, unsub: null };
let refreshFrame = 0;

/* ---------- الحالة ---------- */

function freshSermons() {
  return { q: '', preacher: '', month: '', limit: PAGE_SIZE.sermons };
}

function freshFatwas() {
  return { q: '', category: '', subcategory: '', mufti: '', month: '', limit: PAGE_SIZE.fatwas };
}

function readUrl() {
  board.tab = 'sermons';
  board.sermons = freshSermons();
  board.fatwas = freshFatwas();

  const raw = String(location.hash || '');
  const at = raw.indexOf('?');
  if (at === -1) return;

  let params;
  try {
    params = new URLSearchParams(raw.slice(at + 1));
  } catch (err) {
    return;
  }

  const tab = params.get('tab') === 'fatwas' ? 'fatwas' : 'sermons';
  const conf = board[tab];
  board.tab = tab;

  const q = params.get('q');
  if (q) conf.q = q;
  const month = params.get('month');
  if (month) conf.month = month;

  if (tab === 'sermons') {
    const preacher = params.get('preacher');
    if (preacher) conf.preacher = preacher;
    return;
  }

  const category = params.get('category');
  if (category) conf.category = category;
  const subcategory = params.get('subcategory');
  if (subcategory) conf.subcategory = subcategory;
  const mufti = params.get('mufti');
  if (mufti) conf.mufti = mufti;
}

function buildHash() {
  const conf = board[board.tab];
  const params = new URLSearchParams({ tab: board.tab });
  if (conf.q) params.set('q', conf.q);
  if (board.tab === 'sermons') {
    if (conf.preacher) params.set('preacher', conf.preacher);
  } else {
    if (conf.category) params.set('category', conf.category);
    if (conf.subcategory) params.set('subcategory', conf.subcategory);
    if (conf.mufti) params.set('mufti', conf.mufti);
  }
  if (conf.month) params.set('month', conf.month);
  return `#/media?${params.toString()}`;
}

/* الحالة تُكتب بـ replaceState: router.go يعيد تركيب الشاشة فيُفقد التركيز والترقيم. */
function writeUrl() {
  const hash = buildHash();
  if (location.hash === hash) return;
  try {
    history.replaceState(null, '', hash);
  } catch (err) {
    /* لا شيء: الرابط يبقى كما هو إن منع المتصفح الكتابة */
  }
}

function hasFilters(tab) {
  const conf = board[tab];
  if (conf.q) return true;
  if (tab === 'sermons') return Boolean(conf.preacher || conf.month);
  return Boolean(conf.category || conf.subcategory || conf.mufti || conf.month);
}

/* ---------- تطبيع النص العربي ---------- */

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
const LETTERS = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ة': 'ه', 'ى': 'ي', 'ؤ': 'و', 'ئ': 'ي' };

function fold(value) {
  const source = String(value === null || value === undefined ? '' : value);
  const map = [];
  let text = '';
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (DIACRITICS.test(char)) continue;
    text += LETTERS[char] || char.toLowerCase();
    map.push(index);
  }
  return { text, map, source };
}

function foldText(value) {
  return fold(value).text.replace(/\s+/g, ' ').trim();
}

/* كل كلمة بحث تُطابق أيضًا بعد إسقاط «ال» التعريف (الربا ← ربا). */
function queryTokens(query) {
  return foldText(query).split(' ').filter(Boolean).map((token) => {
    if (token.length > 3 && token.startsWith('ال')) return [token, token.slice(2)];
    return [token];
  });
}

function tokenHit(haystack, variants) {
  return variants.some((variant) => haystack.includes(variant));
}

function highlight(value, tokens) {
  const fragment = document.createDocumentFragment();
  const { text: folded, map, source } = fold(value);
  if (!tokens.length) {
    fragment.append(document.createTextNode(source));
    return fragment;
  }

  const ranges = [];
  tokens.forEach((variants) => {
    variants.forEach((variant) => {
      if (!variant) return;
      let from = 0;
      while (from <= folded.length - variant.length) {
        const at = folded.indexOf(variant, from);
        if (at === -1) break;
        ranges.push([map[at], map[at + variant.length - 1] + 1]);
        from = at + variant.length;
      }
    });
  });

  if (!ranges.length) {
    fragment.append(document.createTextNode(source));
    return fragment;
  }

  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  ranges.forEach((range) => {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([range[0], range[1]]);
  });

  let cursor = 0;
  merged.forEach(([start, end]) => {
    if (start > cursor) fragment.append(document.createTextNode(source.slice(cursor, start)));
    fragment.append(el('mark', { class: 'm-mark' }, source.slice(start, end)));
    cursor = end;
  });
  if (cursor < source.length) fragment.append(document.createTextNode(source.slice(cursor)));
  return fragment;
}

/* ---------- الفلاتر المشتقّة ---------- */

function countBy(list, keyOf) {
  const counts = new Map();
  list.forEach((item) => {
    const key = keyOf(item);
    if (!key) return;
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return counts;
}

function countedEntries(counts, labelOf, sortFn) {
  return [...counts.keys()]
    .sort(sortFn)
    .map((key) => [key, `${labelOf ? labelOf(key) : key} (${app.fmt(counts.get(key))})`]);
}

function byCount(counts) {
  return (a, b) => (counts.get(b) - counts.get(a)) || String(a).localeCompare(String(b), 'ar');
}

function sermonMonth(item) {
  if (item.month) return item.month;
  const month = Number(String(item.date || '').slice(5, 7));
  return AR_MONTHS[month - 1] || '';
}

function preacherOptions() {
  const counts = countBy(app.store.sermons || [], (item) => item.preacher);
  return countedEntries(counts, null, byCount(counts));
}

function sermonMonthOptions() {
  const latest = new Map();
  const counts = countBy(app.store.sermons || [], (item) => {
    const key = sermonMonth(item);
    if (key && (!latest.has(key) || String(item.date) > latest.get(key))) latest.set(key, String(item.date));
    return key;
  });
  const keys = [...counts.keys()].sort((a, b) => String(latest.get(b)).localeCompare(String(latest.get(a))));
  return keys.map((key) => [key, `${key} (${app.fmt(counts.get(key))})`]);
}

function categoryOptions() {
  const counts = countBy(app.store.fatwas || [], (item) => item.category);
  return countedEntries(counts, null, byCount(counts));
}

function subcategoryOptions(category) {
  const list = (app.store.fatwas || []).filter((item) => !category || item.category === category);
  const counts = countBy(list, (item) => item.subcategory);
  return countedEntries(counts, null, byCount(counts));
}

function muftiOptions() {
  const counts = countBy(app.store.fatwas || [], (item) => item.mufti);
  return countedEntries(counts, null, byCount(counts));
}

function fatwaMonthOptions() {
  const counts = countBy(app.store.fatwas || [], (item) => {
    const key = String(item.date || '').slice(0, 7);
    return /^\d{4}-\d{2}$/.test(key) ? key : '';
  });
  const keys = [...counts.keys()].sort((a, b) => b.localeCompare(a));
  return keys.map((key) => {
    const [year, month] = key.split('-');
    return [key, `${AR_MONTHS[Number(month) - 1] || month} ${year} (${app.fmt(counts.get(key))})`];
  });
}

/* ---------- الترشيح ---------- */

function sortedSermons() {
  return (app.store.sermons || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function sortedFatwas() {
  return (app.store.fatwas || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function sermonMatches(item, conf, tokens) {
  if (conf.preacher && item.preacher !== conf.preacher) return false;
  if (conf.month && sermonMonth(item) !== conf.month) return false;
  if (!tokens.length) return true;
  const haystack = foldText([item.title, item.idea, item.preacher, item.axes].join(' '));
  return tokens.every((variants) => tokenHit(haystack, variants));
}

function fatwaMatches(item, conf, tokens) {
  if (conf.category && item.category !== conf.category) return false;
  if (conf.subcategory && item.subcategory !== conf.subcategory) return false;
  if (conf.mufti && item.mufti !== conf.mufti) return false;
  if (conf.month && String(item.date || '').slice(0, 7) !== conf.month) return false;
  if (!tokens.length) return true;
  const haystack = foldText([item.text, item.category, item.subcategory, item.mufti].join(' '));
  return tokens.every((variants) => tokenHit(haystack, variants));
}

/* ---------- عناصر مشتركة ---------- */

function icon(id) {
  return h(`<svg class="i" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`);
}

function safeHref(value) {
  const href = String(value || '').trim();
  return /^https?:\/\//i.test(href) ? href : '';
}

function linkButton(href, label) {
  return el('a', {
    class: 'btn btn-ghost btn-sm',
    href,
    target: '_blank',
    rel: 'noopener noreferrer'
  }, icon('i-link'), el('span', null, label));
}

function dateTag(iso) {
  return el('span', { class: 'm-date' }, icon('i-calendar'), el('span', null, app.store.formatDate(iso)));
}

function stableHash(value) {
  const text = String(value || '');
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) % 1000003;
  }
  return hash;
}

function categoryBadge(category) {
  const name = category || 'غير مصنّف';
  const palette = CATEGORY_COLORS[stableHash(name) % CATEGORY_COLORS.length];
  return el('span', {
    class: 'm-badge',
    style: { color: palette.fg, backgroundColor: palette.bg, borderColor: `${palette.fg}33` }
  }, name);
}

function parseAxes(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[•·▪◦*\-–]\s*/, '').trim())
    .filter(Boolean);
}

/* ---------- الإضافة والتعديل ---------- */

function monthFromDate(iso) {
  const index = Number(String(iso || '').slice(5, 7)) - 1;
  return AR_MONTHS[index] || '';
}

function preacherNames() {
  const counts = countBy(app.store.sermons || [], (item) => item.preacher);
  return [...counts.keys()].sort(byCount(counts));
}

function categoryChoices(current) {
  const names = new Set();
  (app.store.fatwas || []).forEach((item) => {
    if (item.category) names.add(item.category);
  });
  if (current) names.add(current);
  names.delete('أخرى');
  const list = [...names].sort((a, b) => String(a).localeCompare(String(b), 'ar'));
  list.push('أخرى');
  return list.map((name) => ({ value: name, label: name }));
}

function sermonFields() {
  return [
    { name: 'date', label: 'التاريخ', type: 'date', required: true },
    { name: 'month', label: 'الشهر', type: 'text', help: 'يُملأ تلقائيًا من التاريخ ويمكن تعديله.' },
    { name: 'preacher', label: 'الخطيب', type: 'text', datalist: preacherNames() },
    { name: 'title', label: 'عنوان الخطبة', type: 'text', required: true },
    { name: 'idea', label: 'فكرة الخطبة', type: 'text' },
    { name: 'link', label: 'رابط الخطبة', type: 'url', placeholder: 'https://…' },
    {
      name: 'axes', label: 'محاور الخطبة', type: 'textarea', rows: 4,
      help: 'كل محور في سطر؛ ويمكن أن يبدأ المحور بنقطة.'
    }
  ];
}

function fatwaFields(item) {
  return [
    { name: 'date', label: 'التاريخ', type: 'date', required: true },
    { name: 'no', label: 'رقم الدرس', type: 'text', placeholder: 'درس الفتوى' },
    { name: 'mufti', label: 'المفتي', type: 'text' },
    { name: 'text', label: 'نص السؤال / الفتوى', type: 'textarea', rows: 4, required: true },
    {
      name: 'category', label: 'التصنيف الرئيسي', type: 'select',
      options: categoryChoices(item && item.category)
    },
    { name: 'subcategory', label: 'التصنيف الفرعي', type: 'text' },
    { name: 'summary', label: 'خلاصة الجواب', type: 'textarea', rows: 3 },
    { name: 'link', label: 'رابط المقطع', type: 'url', placeholder: 'https://…' }
  ];
}

/* صندوق النماذج يبني حقوله متزامنًا، فيمكن ربط الشهر بالتاريخ بعده. */
function bindMonthFromDate() {
  const sheets = document.querySelectorAll('#modal-host .form-sheet');
  const sheet = sheets.length ? sheets[sheets.length - 1] : null;
  if (!sheet) return;
  const dateInput = sheet.querySelector('.form-field[data-field="date"] input');
  const monthInput = sheet.querySelector('.form-field[data-field="month"] input');
  if (!dateInput || !monthInput) return;
  dateInput.addEventListener('change', () => {
    const name = monthFromDate(dateInput.value);
    if (name) monthInput.value = name;
  });
}

function openSermonForm(item) {
  const editing = Boolean(item);
  openForm({
    ctx: app,
    title: editing ? 'تعديل الخطبة' : 'إضافة خطبة',
    values: editing ? item : { date: app.store.todayISO() },
    fields: sermonFields(),
    submitLabel: editing ? 'حفظ التعديلات' : 'حفظ الخطبة',
    onSubmit(data) {
      const payload = {
        date: data.date,
        month: data.month || monthFromDate(data.date),
        preacher: data.preacher,
        title: data.title,
        idea: data.idea,
        link: data.link,
        axes: data.axes
      };
      const saved = editing
        ? app.store.updateSermon(item.id, payload)
        : app.store.addSermon(payload);
      if (!saved) {
        app.toast(editing ? 'تعذّر حفظ التعديلات' : 'تعذّر حفظ الخطبة', 'error');
        return false;
      }
      if (!editing) pinned.sermons.add(saved.id);
      app.toast('تم الحفظ', 'ok');
      rebuildPanel();
      return true;
    }
  });
  bindMonthFromDate();
}

function openFatwaForm(item) {
  const editing = Boolean(item);
  openForm({
    ctx: app,
    title: editing ? 'تعديل الفتوى' : 'إضافة فتوى',
    values: editing ? item : { date: app.store.todayISO(), no: 'درس الفتوى' },
    fields: fatwaFields(item),
    submitLabel: editing ? 'حفظ التعديلات' : 'حفظ الفتوى',
    onSubmit(data) {
      const saved = editing
        ? app.store.updateFatwa(item.id, data)
        : app.store.addFatwa(data);
      if (!saved) {
        app.toast(editing ? 'تعذّر حفظ التعديلات' : 'تعذّر حفظ الفتوى', 'error');
        return false;
      }
      if (!editing) pinned.fatwas.add(saved.id);
      app.toast('تم الحفظ', 'ok');
      rebuildPanel();
      return true;
    }
  });
}

async function deleteSermon(item) {
  const ok = await confirmDelete({
    ctx: app,
    title: 'حذف الخطبة',
    message: 'ستُحذف هذه الخطبة من الأرشيف. يمكن التراجع بعد الحذف.',
    detail: item.title || item.date,
    onConfirm: () => {
      if (!app.store.deleteSermon(item.id)) throw new Error('تعذّر حذف الخطبة');
    }
  });
  if (!ok) return;
  pinned.sermons.delete(item.id);
  rebuildPanel();
  toastUndo(app, 'تم حذف الخطبة', () => {
    if (app.store.undo()) rebuildPanel();
  });
}

async function deleteFatwa(item) {
  const ok = await confirmDelete({
    ctx: app,
    title: 'حذف الفتوى',
    message: 'ستُحذف هذه الفتوى من الأرشيف. يمكن التراجع بعد الحذف.',
    detail: item.text || item.date,
    onConfirm: () => {
      if (!app.store.deleteFatwa(item.id)) throw new Error('تعذّر حذف الفتوى');
    }
  });
  if (!ok) return;
  pinned.fatwas.delete(item.id);
  rebuildPanel();
  toastUndo(app, 'تم حذف الفتوى', () => {
    if (app.store.undo()) rebuildPanel();
  });
}

function cardActions(tab, item) {
  const group = el('div', { class: 'm-card__actions' });
  const edit = el('button', {
    class: 'btn btn-xs btn-ghost m-icon-btn', type: 'button', title: 'تعديل', 'aria-label': 'تعديل'
  }, icon('i-edit'));
  edit.addEventListener('click', () => {
    if (tab === 'sermons') openSermonForm(item);
    else openFatwaForm(item);
  });
  const remove = el('button', {
    class: 'btn btn-xs btn-ghost m-icon-btn m-icon-btn--danger',
    type: 'button', title: 'حذف', 'aria-label': 'حذف'
  }, icon('i-trash'));
  remove.addEventListener('click', () => {
    if (tab === 'sermons') deleteSermon(item);
    else deleteFatwa(item);
  });
  group.append(edit, remove);
  return group;
}

/* ---------- البطاقات ---------- */

function sermonCard(item, tokens) {
  const card = el('article', { class: 'card m-card m-sermon' });
  const meta = el('div', { class: 'm-card__meta' });
  meta.append(dateTag(item.date));
  if (item.preacher) meta.append(el('span', { class: 'm-preacher' }, highlight(item.preacher, tokens)));
  meta.append(cardActions('sermons', item));
  card.append(meta);

  card.append(el('h3', { class: 'm-card__title' }, highlight(item.title || 'بدون عنوان', tokens)));
  if (item.idea) card.append(el('p', { class: 'm-card__idea' }, highlight(item.idea, tokens)));

  const axes = parseAxes(item.axes);
  if (axes.length) {
    const details = el('details', { class: 'm-axes' });
    const list = el('ul', { class: 'm-axes__list' });
    axes.forEach((line) => list.append(el('li', null, line)));
    details.append(el('summary', { class: 'm-axes__head' }, `المحاور (${app.fmt(axes.length)})`), list);
    card.append(details);
  }

  const foot = el('div', { class: 'm-card__foot' });
  const href = safeHref(item.link);
  if (href) foot.append(linkButton(href, 'مشاهدة'));
  else foot.append(el('span', { class: 'm-nolink' }, icon('i-link'), el('span', null, 'لا يوجد رابط')));
  card.append(foot);
  return card;
}

function fatwaCard(item, tokens) {
  const card = el('article', { class: 'card m-card m-fatwa' });
  const meta = el('div', { class: 'm-card__meta' });
  meta.append(categoryBadge(item.category), dateTag(item.date));
  if (item.mufti) meta.append(el('span', null, highlight(item.mufti, tokens)));
  meta.append(cardActions('fatwas', item));
  card.append(meta);

  card.append(el('p', { class: 'm-ftext' }, highlight(item.text || '—', tokens)));

  const toggle = el('button', {
    class: 'btn btn-xs btn-ghost m-toggle',
    type: 'button',
    'aria-expanded': 'false',
    hidden: true
  }, 'المزيد');
  toggle.addEventListener('click', () => {
    const open = card.classList.toggle('is-open');
    toggle.textContent = open ? 'أقل' : 'المزيد';
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  card.append(toggle);

  const foot = el('div', { class: 'm-card__foot' });
  if (item.subcategory) foot.append(el('span', { class: 'badge badge--muted' }, item.subcategory));
  const href = safeHref(item.link);
  if (href) foot.append(linkButton(href, 'مشاهدة'));
  else foot.append(el('span', { class: 'm-nolink' }, icon('i-link'), el('span', null, 'لا يوجد رابط')));
  card.append(foot);
  return card;
}

/* ---------- النتائج ---------- */

function emptyState(tab) {
  const filtered = hasFilters(tab);
  const box = el('div', { class: 'empty' });
  box.append(icon(filtered ? 'i-search' : 'i-file'));
  box.append(el('h3', null, filtered ? 'لا نتائج مطابقة' : 'الأرشيف فارغ'));
  box.append(el('p', null, filtered
    ? 'جرّب كلمة أخرى أو أعد ضبط الفلاتر لعرض الأرشيف كاملًا.'
    : 'لم تُضَف أي بيانات إلى هذا الأرشيف بعد.'));
  if (filtered) {
    const clear = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, icon('i-close'), 'مسح الفلاتر');
    clear.addEventListener('click', () => clearFilters(tab));
    box.append(clear);
  } else {
    const add = el('button', { class: 'btn btn-primary btn-sm', type: 'button' },
      icon('i-plus'), el('span', null, tab === 'sermons' ? 'إضافة خطبة' : 'إضافة فتوى'));
    add.addEventListener('click', () => {
      if (tab === 'sermons') openSermonForm();
      else openFatwaForm();
    });
    box.append(add);
  }
  return box;
}

function noteLine(text) {
  return el('p', { class: 'm-note' }, text);
}

function kpiLine(total, matched) {
  const ratio = total ? (matched / total) * 100 : 0;
  const percent = `${ratio.toFixed(1).replace(/\.0$/, '')}%`;
  return el('div', { class: 'm-kpi', role: 'group', 'aria-label': 'ملخّص النتائج' },
    el('span', { class: 'stat' }, el('strong', null, app.fmt(total)), el('span', null, 'إجمالي الأرشيف')),
    el('span', { class: 'stat' }, el('strong', null, app.fmt(matched)), el('span', null, 'مطابقة')),
    el('span', { class: 'stat' }, el('strong', null, percent), el('span', null, 'نسبة البحث'))
  );
}

function loadMoreRow(tab, shown, total) {
  if (total <= shown) return null;
  const row = el('div', { class: 'm-more' });
  const button = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' },
    `تحميل المزيد (${app.fmt(total - shown)})`);
  button.addEventListener('click', () => {
    board[tab].limit += PAGE_SIZE[tab];
    renderResults();
    const next = ui.results.querySelector('.m-more .btn');
    if (next) next.focus({ preventScroll: true });
    else ui.results.focus({ preventScroll: true });
  });
  row.append(button);
  return row;
}

function pinnedFirst(list, set) {
  if (!set.size) return list;
  const front = [];
  const rest = [];
  list.forEach((item) => (set.has(item.id) ? front : rest).push(item));
  return front.concat(rest);
}

function renderSermons() {
  const conf = board.sermons;
  const tokens = queryTokens(conf.q);
  const matched = sortedSermons().filter((item) => pinned.sermons.has(item.id) || sermonMatches(item, conf, tokens));
  const list = pinnedFirst(matched, pinned.sermons);
  const visible = list.slice(0, conf.limit);

  ui.results.textContent = '';
  if (!list.length) {
    ui.results.append(emptyState('sermons'));
    return;
  }

  ui.results.append(noteLine(`عرض ${app.fmt(visible.length)} من ${app.fmt(list.length)} خطبة`));
  const grid = el('div', { class: 'm-grid' });
  visible.forEach((item) => grid.append(sermonCard(item, tokens)));
  ui.results.append(grid);
  const more = loadMoreRow('sermons', visible.length, list.length);
  if (more) ui.results.append(more);
}

function renderFatwas() {
  const conf = board.fatwas;
  const tokens = queryTokens(conf.q);
  const all = sortedFatwas();
  const matched = all.filter((item) => pinned.fatwas.has(item.id) || fatwaMatches(item, conf, tokens));
  const list = pinnedFirst(matched, pinned.fatwas);
  const visible = list.slice(0, conf.limit);

  ui.results.textContent = '';
  ui.results.append(kpiLine(all.length, list.length));
  if (!list.length) {
    ui.results.append(emptyState('fatwas'));
    return;
  }

  const grid = el('div', { class: 'm-grid' });
  visible.forEach((item) => grid.append(fatwaCard(item, tokens)));
  ui.results.append(grid);
  const more = loadMoreRow('fatwas', visible.length, list.length);
  if (more) ui.results.append(more);
  revealClampedText();
}

function revealClampedText() {
  requestAnimationFrame(() => {
    if (!ui.results) return;
    ui.results.querySelectorAll('.m-fatwa').forEach((card) => {
      if (card.classList.contains('is-open')) return;
      const text = card.querySelector('.m-ftext');
      const toggle = card.querySelector('.m-toggle');
      if (!text || !toggle) return;
      toggle.hidden = text.scrollHeight <= text.clientHeight + 2;
    });
  });
}

function renderResults() {
  if (!app || !ui.results) return;
  if (board.tab === 'fatwas') renderFatwas();
  else renderSermons();
}

/* ---------- شريط الفلاتر ---------- */

function fillOptions(select, entries, current, placeholder) {
  select.textContent = '';
  select.append(el('option', { value: '' }, placeholder));
  entries.forEach(([value, label]) => select.append(el('option', { value }, label)));
  select.value = entries.some(([value]) => value === current) ? current : '';
}

function searchField(conf, placeholder) {
  const wrap = el('div', { class: 'm-search' });
  const input = el('input', {
    class: 'input',
    type: 'search',
    id: `media-q-${board.tab}`,
    placeholder,
    'aria-label': 'بحث'
  });
  input.value = conf.q || '';
  input.addEventListener('input', () => {
    conf.q = input.value;
    conf.limit = PAGE_SIZE[board.tab];
    pinned[board.tab].clear();
    if (queueRender) queueRender();
    if (queueUrl) queueUrl();
  });
  wrap.append(icon('i-search'), input);
  return wrap;
}

function addSelect(container, { key, label, entries, placeholder, conf, onPick }) {
  const id = `media-${board.tab}-${key}`;
  const select = el('select', { class: 'select', id });
  fillOptions(select, entries, conf[key], placeholder);
  conf[key] = select.value;
  const field = el('div', { class: 'field' }, el('label', { for: id }, label), select);
  select.addEventListener('change', () => {
    conf[key] = select.value;
    if (typeof onPick === 'function') onPick(select.value);
  });
  container.append(field);
  return select;
}

function onFilterChange(conf) {
  conf.limit = PAGE_SIZE[board.tab];
  pinned[board.tab].clear();
  renderResults();
  if (queueUrl) queueUrl();
}

function buildToolbar() {
  const wrap = el('div', { class: 'm-filters' });

  if (board.tab === 'sermons') {
    const conf = board.sermons;
    wrap.append(searchField(conf, 'ابحث في العنوان أو الفكرة أو الخطيب أو المحاور'));
    addSelect(wrap, {
      key: 'preacher', label: 'الخطيب', entries: preacherOptions(), placeholder: 'كل الخطباء',
      conf, onPick: () => onFilterChange(conf)
    });
    addSelect(wrap, {
      key: 'month', label: 'الشهر', entries: sermonMonthOptions(), placeholder: 'كل الشهور',
      conf, onPick: () => onFilterChange(conf)
    });
  } else {
    const conf = board.fatwas;
    let subSelect = null;
    wrap.append(searchField(conf, 'ابحث في نص السؤال أو التصنيف أو المفتي'));
    addSelect(wrap, {
      key: 'category', label: 'التصنيف', entries: categoryOptions(), placeholder: 'كل التصنيفات',
      conf,
      onPick: () => {
        conf.subcategory = '';
        if (subSelect) {
          fillOptions(subSelect, subcategoryOptions(conf.category), '', 'كل الأقسام');
          conf.subcategory = subSelect.value;
        }
        onFilterChange(conf);
      }
    });
    subSelect = addSelect(wrap, {
      key: 'subcategory', label: 'القسم', entries: subcategoryOptions(conf.category), placeholder: 'كل الأقسام',
      conf, onPick: () => onFilterChange(conf)
    });
    addSelect(wrap, {
      key: 'mufti', label: 'المفتي', entries: muftiOptions(), placeholder: 'كل المفتين',
      conf, onPick: () => onFilterChange(conf)
    });
    addSelect(wrap, {
      key: 'month', label: 'الشهر', entries: fatwaMonthOptions(), placeholder: 'كل الشهور',
      conf, onPick: () => onFilterChange(conf)
    });
  }

  const actions = el('div', { class: 'm-actions' });
  const add = el('button', { class: 'btn btn-primary btn-sm', type: 'button' },
    icon('i-plus'), el('span', null, board.tab === 'sermons' ? 'إضافة خطبة' : 'إضافة فتوى'));
  add.addEventListener('click', () => {
    if (board.tab === 'sermons') openSermonForm();
    else openFatwaForm();
  });
  const clear = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' },
    icon('i-close'), el('span', null, 'مسح الفلاتر'));
  clear.addEventListener('click', () => clearFilters(board.tab));
  actions.append(add, clear);
  wrap.append(actions);
  return wrap;
}

function refreshCounts() {
  const sermons = (app.store.sermons || []).length;
  const fatwas = (app.store.fatwas || []).length;
  ui.tabs.forEach((button) => {
    const count = button.dataset.tab === 'fatwas' ? fatwas : sermons;
    const node = button.querySelector('.m-count');
    if (node) node.textContent = app.fmt(count);
  });
  if (ui.summary) {
    ui.summary.textContent = `أرشيف جامع الشيخ عبد الكريم الرفاعي: ${app.fmt(sermons)} خطبة جمعة `
      + `و${app.fmt(fatwas)} فتوى، مع بحث وفلاتر.`;
  }
}

function rebuildPanel() {
  if (!app || !ui.toolbar || !ui.results) return;
  refreshCounts();
  ui.toolbar.textContent = '';
  ui.toolbar.append(buildToolbar());
  renderResults();
}

/* تغيير المتجر (حفظ/حذف/تراجع) يعيد بناء اللوحة مرة واحدة في الإطار التالي. */
function scheduleRefresh() {
  if (refreshFrame) return;
  refreshFrame = requestAnimationFrame(() => {
    refreshFrame = 0;
    rebuildPanel();
  });
}

function clearFilters(tab) {
  if (!app) return;
  Object.assign(board[tab], tab === 'sermons'
    ? freshSermons()
    : freshFatwas());
  pinned[tab].clear();
  rebuildPanel();
  writeUrl();
  const input = ui.panel && ui.panel.querySelector('.m-search .input');
  if (input) input.focus({ preventScroll: true });
}

/* ---------- الهيكل ---------- */

function tabButton(tab, label, count) {
  const active = board.tab === tab;
  const button = el('button', {
    type: 'button',
    class: active ? 'is-active' : '',
    'aria-pressed': active ? 'true' : 'false',
    dataset: { tab }
  }, el('span', null, label), el('span', { class: 'm-count' }, app.fmt(count)));
  button.addEventListener('click', () => setTab(tab));
  return button;
}

function setTab(tab) {
  if (board.tab === tab) return;
  board.tab = tab;
  ui.tabs.forEach((button) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  rebuildPanel();
  writeUrl();
}

function buildShell() {
  const sermons = (app.store.sermons || []).length;
  const fatwas = (app.store.fatwas || []).length;
  const view = el('div', { class: 'v-media' });

  ui.summary = el('p', { class: 'muted' },
    `أرشيف جامع الشيخ عبد الكريم الرفاعي: ${app.fmt(sermons)} خطبة جمعة و${app.fmt(fatwas)} فتوى، مع بحث وفلاتر.`);
  view.append(el('header', { class: 'm-head' },
    el('h1', null, 'الخطب والفتاوى'),
    ui.summary
  ));

  ui.tabs = [
    tabButton('sermons', 'خطب الجمعة', sermons),
    tabButton('fatwas', 'أرشيف الفتاوى', fatwas)
  ];
  const tabs = el('div', { class: 'm-tabs segmented', role: 'group', 'aria-label': 'اختر الأرشيف' });
  ui.tabs.forEach((button) => tabs.append(button));
  view.append(tabs);

  ui.toolbar = el('div');
  ui.results = el('div', { class: 'm-results', tabindex: '-1' });
  ui.panel = el('div', { class: 'm-panel' }, ui.toolbar, ui.results);
  view.append(ui.panel);
  return view;
}

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  document.head.append(el('style', { id: STYLE_ID }, STYLES));
}

/* ---------- الواجهة ---------- */

const STYLES = `
.v-media { display: flex; flex-direction: column; gap: 18px; }
.v-media .m-head h1 { font-size: clamp(1.5rem, 3vw, 2rem); }
.v-media .m-head p { margin-top: 4px; font-size: 13px; }
.v-media .m-tabs { align-self: flex-start; max-width: 100%; }
.v-media .m-tabs button { display: inline-flex; align-items: center; gap: 7px; }
.v-media .m-count { font-size: 11.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
.v-media .m-tabs button.is-active .m-count { color: var(--gold-deep); }
.v-media .m-panel { display: flex; flex-direction: column; gap: 16px; }
.v-media .m-filters {
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--paper);
  box-shadow: var(--shadow-sm);
}
.v-media .m-filters .field { margin-bottom: 0; }
.v-media .m-filters .field > label { font-size: 12px; color: var(--muted); }
.v-media .m-search { position: relative; grid-column: 1 / -1; }
.v-media .m-search > .i {
  position: absolute;
  inset-inline-start: 13px;
  top: 50%;
  transform: translateY(-50%);
  width: 17px;
  height: 17px;
  color: var(--muted);
  pointer-events: none;
}
.v-media .m-search .input { padding-inline-start: 40px; }
.v-media .m-actions { grid-column: 1 / -1; display: flex; justify-content: flex-end; }
.v-media .m-card__actions { display: inline-flex; align-items: center; gap: 4px; margin-inline-start: auto; }
.v-media .m-icon-btn { width: 32px; height: 32px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; }
.v-media .m-icon-btn .i { width: 16px; height: 16px; }
.v-media .m-icon-btn--danger { color: var(--danger); }
.v-media .m-icon-btn--danger:hover { background: rgba(180,68,47,.08); }
.v-media .m-results { display: flex; flex-direction: column; gap: 12px; outline: none; }
.v-media .m-note { font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
.v-media .m-kpi {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 24px;
  padding: 12px 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--cream-2);
}
.v-media .m-grid { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr); align-items: start; }
.v-media .m-card { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.v-media .m-card__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
  font-size: 12px;
  color: var(--muted);
}
.v-media .m-date { display: inline-flex; align-items: center; gap: 5px; font-variant-numeric: tabular-nums; }
.v-media .m-date .i { width: 14px; height: 14px; }
.v-media .m-preacher { color: var(--green-deep); }
.v-media .m-badge {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 1px 9px;
  border: 1px solid;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1.5;
  white-space: nowrap;
}
.v-media .m-card__title {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 400;
  line-height: 1.45;
  color: var(--green-ink);
  overflow-wrap: anywhere;
}
.v-media .m-card__idea { font-size: 13.5px; line-height: 1.65; color: var(--muted); }
.v-media .m-axes { padding-top: 8px; border-top: 1px dashed var(--line); }
.v-media .m-axes summary {
  cursor: pointer;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--green-deep);
}
.v-media .m-axes__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 8px 0 0;
  padding-inline-start: 18px;
}
.v-media .m-axes__list li { font-size: 13px; line-height: 1.65; }
.v-media .m-ftext {
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--ink);
  max-height: 5.1em;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.v-media .m-fatwa.is-open .m-ftext { max-height: none; }
.v-media .m-toggle { align-self: flex-start; }
.v-media .m-card__foot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
  padding-top: 10px;
}
.v-media .m-card__foot .btn { margin-inline-start: auto; }
.v-media .m-nolink { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted-2); }
.v-media .m-nolink .i { width: 14px; height: 14px; }
.v-media .m-mark { padding: 0 1px; border-radius: 3px; background: var(--gold-soft); color: var(--green-ink); }
.v-media .m-more { display: flex; justify-content: center; padding-top: 4px; }
@media (min-width: 640px) {
  .v-media .m-filters { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 760px) {
  .v-media .m-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .v-media .m-card { padding: 16px; }
}
@media (min-width: 980px) {
  .v-media .m-filters { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .v-media .m-search { grid-column: 1 / -1; }
}
@media (min-width: 1200px) {
  .v-media .m-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
`;

/* ---------- دورة الحياة ---------- */

function mount(root, ctx) {
  app = ctx;
  el = ctx.el;
  h = ctx.h;

  readUrl();
  injectStyles();

  ui.tabs = [];
  pinned.sermons.clear();
  pinned.fatwas.clear();
  refreshFrame = 0;
  root.append(buildShell());
  rebuildPanel();

  ui.unsub = app.store.subscribe(scheduleRefresh);

  if (!/[?&]tab=/.test(String(location.hash || ''))) writeUrl();

  queueRender = app.debounce(renderResults, 160);
  queueUrl = app.debounce(writeUrl, 400);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(revealClampedText).catch(() => {});
  }
}

function unmount() {
  if (queueRender && queueRender.cancel) queueRender.cancel();
  if (queueUrl && queueUrl.cancel) queueUrl.cancel();
  if (refreshFrame) cancelAnimationFrame(refreshFrame);
  refreshFrame = 0;
  if (typeof ui.unsub === 'function') ui.unsub();
  ui.unsub = null;
  queueRender = null;
  queueUrl = null;
  ui.panel = null;
  ui.toolbar = null;
  ui.results = null;
  ui.summary = null;
  ui.tabs = [];
  pinned.sermons.clear();
  pinned.fatwas.clear();
  app = null;
  el = null;
  h = null;
  const style = document.getElementById(STYLE_ID);
  if (style) style.remove();
}

export default {
  id: 'media',
  title: 'الخطب والفتاوى',
  icon: 'i-media',
  mount,
  unmount
};
