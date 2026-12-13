/* دروس الفجر — views/production.js
   «الإنتاج»: مؤشرات المونتاج/الرفع/النشر، جدول المتأخرات لكل مونتير، وقائمة الأيام
   مع تعديل مباشر (optimistic) يُحفظ في overlay المتصفح عبر store. */

const PAGE = 25;

const STAGES = [
  { key: 'edited', label: 'مونتاج' },
  { key: 'uploaded', label: 'رفع' },
  { key: 'published', label: 'نشر' }
];

const FLAGS = [
  { key: 'reel_ideas', label: 'أفكار ريلز' },
  { key: 'content_archive', label: 'أرشفة المحتوى' }
];

const STATUS_LABEL = { pending: 'معلّق', progress: 'جارٍ', done: 'مكتمل' };

const STATUS_OPTIONS = [
  { value: '', label: 'الكل' },
  { value: 'pending', label: 'معلّق' },
  { value: 'progress', label: 'جارٍ' },
  { value: 'done', label: 'مكتمل' }
];

const MONTH_FORMATTER = (() => {
  try {
    return new Intl.DateTimeFormat('ar-u-nu-latn', { month: 'long', year: 'numeric' });
  } catch (err) {
    return null;
  }
})();

const CSS = `
.v-production {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}
.v-production [hidden] { display: none !important; }

/* header */
.v-production .pd-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 20px;
}
.v-production .pd-head__intro { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.v-production .pd-head__intro h1 { font-size: clamp(1.55rem, 2.6vw, 2rem); }
.v-production .pd-head__intro p { font-size: 13px; line-height: 1.7; max-width: 54ch; }
.v-production .pd-head__actions { display: flex; flex-direction: column; align-items: flex-start; gap: 7px; }
.v-production .pd-head__buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.v-production .pd-savehint {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--muted);
}
.v-production .pd-savehint .i { width: 14px; height: 14px; color: var(--gold-deep); }
@media (min-width: 760px) {
  .v-production .pd-head__actions { align-items: flex-end; text-align: end; }
}

/* KPIs */
.v-production .pd-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(136px, 1fr));
  gap: 10px;
}
.v-production .pd-kpi { padding: 12px 14px; gap: 1px; }
.v-production .pd-kpi .kpi__value { font-size: 25px; line-height: 1.2; }
.v-production .pd-kpi .kpi__label { font-size: 11.5px; }
.v-production .pd-kpi__sub {
  font-size: 10.5px;
  color: var(--muted-2);
  margin-top: 2px;
  font-variant-numeric: tabular-nums;
}
.v-production .pd-bar {
  height: 4px;
  margin-top: 7px;
  border-radius: 999px;
  background: rgba(0, 104, 67, .12);
  overflow: hidden;
}
.v-production .pd-bar > span { display: block; height: 100%; border-radius: inherit; background: var(--green); }

/* filters */
.v-production .pd-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 10px;
  padding: 12px 14px;
}
.v-production .pd-filter { display: flex; flex-direction: column; gap: 4px; flex: 1 1 136px; min-width: 0; }
.v-production .pd-filter--search { flex: 1 1 100%; }
.v-production .pd-filter label { font-size: 11px; color: var(--muted); }
.v-production .pd-filter .input,
.v-production .pd-filter .select { min-height: 38px; font-size: 13px; }
@media (min-width: 760px) {
  .v-production .pd-filter--search { flex: 1 1 220px; }
}

/* late table */
.v-production .pd-late { padding: 0; overflow: hidden; }
.v-production .pd-late__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
}
.v-production .pd-late__title {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 17px;
  color: var(--green-deep);
}
.v-production .pd-late__hint { font-size: 11.5px; line-height: 1.6; }
.v-production .pd-late__table { font-size: 12.5px; }
.v-production .pd-late__table th {
  position: static;
  padding: 8px 14px;
  font-size: 11.5px;
  background: var(--cream-2);
}
.v-production .pd-late__table td { padding: 8px 14px; }
.v-production .pd-late__table tr.is-active td { background: var(--gold-tint); }
.v-production .pd-late__foot {
  margin: 0;
  padding: 8px 16px;
  border-top: 1px solid var(--line);
  font-size: 11px;
  color: var(--muted-2);
}
.v-production .pd-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--green-deep);
  font: inherit;
  font-weight: 700;
}
.v-production .pd-link:hover { text-decoration: underline; }
.v-production .pd-link[aria-pressed="true"] { color: var(--gold-deep); }
.v-production .pd-mini { display: inline-flex; align-items: center; gap: 7px; }
.v-production .pd-mini__bar {
  width: 56px;
  height: 4px;
  border-radius: 999px;
  background: rgba(0, 104, 67, .12);
  overflow: hidden;
}
.v-production .pd-mini__fill { display: block; height: 100%; background: var(--green); }
.v-production .pd-mini__value {
  min-width: 34px;
  text-align: end;
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

/* list */
.v-production .pd-listwrap { display: flex; flex-direction: column; gap: 10px; }
.v-production .pd-listhead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.v-production .pd-listhead .section-title { margin-bottom: 0; }
.v-production .pd-count {
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.v-production .pd-cols {
  display: grid;
  grid-template-columns: 132px minmax(160px, 1fr) 126px 126px 110px 82px 122px;
  gap: 10px;
  align-items: center;
  padding: 8px 14px;
  background: var(--cream-2);
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: var(--radius) var(--radius) 0 0;
  font-size: 11px;
  color: var(--muted);
}
.v-production .pd-list {
  list-style: none;
  margin: 0;
  padding: 0;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 0 0 var(--radius) var(--radius);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}
.v-production .pd-day {
  border-bottom: 1px solid var(--line);
  scroll-margin-block: 90px;
}
.v-production .pd-day:last-child { border-bottom: 0; }
.v-production .pd-grid {
  display: grid;
  grid-template-columns: 132px minmax(160px, 1fr) 126px 126px 110px 82px 122px;
  gap: 10px;
  align-items: center;
  padding: 10px 14px;
}
.v-production .pd-cell { min-width: 0; }
.v-production .pd-cell--date { display: flex; flex-direction: column; gap: 2px; }
.v-production .pd-date__value {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--green-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.v-production .pd-date__meta { font-size: 11px; color: var(--muted); }
.v-production .pd-badges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.v-production .pd-badges .badge { min-height: 19px; padding: 0 7px; font-size: 10px; }
.v-production .pd-cell--stages { display: flex; flex-wrap: wrap; gap: 4px; }
.v-production .pd-chip {
  min-height: 29px;
  padding: 2px 9px;
  font-size: 11.5px;
  gap: 5px;
  background: var(--paper);
  color: var(--muted);
  border-color: var(--line-strong);
}
.v-production .pd-chip:hover { border-color: var(--green); color: var(--green-deep); }
.v-production .pd-chip[aria-pressed="true"] {
  background: var(--green-tint);
  border-color: var(--green);
  color: var(--green-deep);
  font-weight: 700;
}
.v-production .pd-dot {
  width: 7px;
  height: 7px;
  flex: none;
  border-radius: 50%;
  border: 1.5px solid currentColor;
  background: transparent;
}
.v-production .pd-chip[aria-pressed="true"] .pd-dot { background: currentColor; }
.v-production .pd-input,
.v-production .pd-select {
  min-height: 33px;
  padding: 0 9px;
  border-radius: 9px;
  font-size: 12px;
}
.v-production .pd-select {
  padding-inline-end: 26px;
  background-position: left 7px center;
  background-size: 12px;
  text-overflow: ellipsis;
}
.v-production .pd-input { font-variant-numeric: tabular-nums; }
.v-production .pd-cell--actions { display: flex; flex-direction: column; gap: 4px; }
.v-production .pd-actions__row { display: flex; gap: 4px; }
.v-production .pd-bulk { font-size: 10.5px; padding: 0 5px; min-height: 27px; gap: 4px; }
.v-production .pd-bulk .i { width: 12px; height: 12px; }
.v-production .pd-actions__row .btn { flex: 1 1 auto; min-height: 27px; padding: 0 6px; font-size: 11px; }
.v-production .pd-actions__row .pd-iconbtn { flex: 0 0 28px; }
.v-production .pd-iconbtn.has-note {
  background: var(--gold-soft);
  border-color: var(--gold-deep);
  color: var(--gold-deep);
}
.v-production .pd-iconbtn .i { width: 14px; height: 14px; }

/* detail */
.v-production .pd-detail { border-top: 1px dashed var(--line); background: var(--cream-2); padding: 12px 14px 14px; }
.v-production .pd-detail__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
}
.v-production .pd-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.v-production .pd-field__label { font-size: 11px; color: var(--muted); }
.v-production .pd-detail__linkrow { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.v-production .pd-detail__linkrow .pd-input { flex: 1 1 150px; }
.v-production .pd-openlink {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  font-size: 11.5px;
  color: var(--green-deep);
  text-decoration: none;
}
.v-production .pd-openlink:hover { text-decoration: underline; }
.v-production .pd-openlink .i { width: 13px; height: 13px; }
.v-production .pd-flags { display: flex; flex-wrap: wrap; gap: 6px; }
.v-production .pd-note {
  margin: 0 0 6px;
  font-size: 12.5px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.v-production .pd-note.is-empty { color: var(--muted); }
.v-production .pd-note + .btn { align-self: flex-start; }

/* slots */
.v-production .pd-slots { grid-column: 1 / -1; border-top: 1px dashed var(--line); padding-top: 10px; }
.v-production .pd-slots__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 7px;
}
.v-production .pd-slots__title { font-size: 12px; font-weight: 700; color: var(--green-ink); }
.v-production .pd-slots__summary { font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
.v-production .pd-slots__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.v-production .pd-slot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  padding: 6px 9px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 9px;
}
.v-production .pd-slot__name { display: inline-flex; align-items: baseline; gap: 5px; font-size: 12px; }
.v-production .pd-slot__no { font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
.v-production .pd-slot__toggles { display: flex; flex-wrap: wrap; gap: 4px; }
.v-production .pd-chip--xs { min-height: 25px; padding: 1px 7px; font-size: 10.5px; gap: 4px; }
.v-production .pd-chip--xs .pd-dot { width: 6px; height: 6px; }
.v-production .pd-detail__foot { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 12px; }

/* pagination + empty + focus */
.v-production .pd-more { align-self: center; margin-top: 2px; }
.v-production .empty { padding: 36px 20px; }
.v-production .pd-day.is-focus {
  outline: 2px solid var(--gold-deep);
  outline-offset: -2px;
  background: var(--gold-tint);
}

/* card mode */
@media (max-width: 1279.98px) {
  .v-production .pd-cols { display: none; }
  .v-production .pd-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    border: 0;
    background: transparent;
    box-shadow: none;
    overflow: visible;
  }
  .v-production .pd-day {
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--paper);
    box-shadow: var(--shadow-sm);
    overflow: hidden;
  }
  .v-production .pd-day:last-child { border-bottom: 1px solid var(--line); }
  .v-production .pd-day.is-focus { background: var(--gold-soft); }
  .v-production .pd-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 12px;
    padding: 12px 14px;
    align-items: start;
  }
  .v-production .pd-cell--date,
  .v-production .pd-cell--stages,
  .v-production .pd-cell--actions { grid-column: 1 / -1; }
  .v-production .pd-cell--date {
    flex-direction: row;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 10px;
  }
  .v-production .pd-date__value { font-size: 14.5px; }
  .v-production .pd-badges { margin-top: 0; }
  .v-production .pd-cell[data-label]::before {
    content: attr(data-label);
    display: block;
    margin-bottom: 3px;
    font-size: 10.5px;
    color: var(--muted);
  }
  .v-production .pd-cell--actions { flex-direction: row; align-items: center; flex-wrap: wrap; }
  .v-production .pd-bulk { flex: 1 1 auto; min-height: 30px; font-size: 11.5px; }
  .v-production .pd-actions__row { flex: 0 0 auto; }
  .v-production .pd-actions__row .btn { min-height: 30px; font-size: 11.5px; }
  .v-production .pd-detail { padding: 12px 14px 14px; }
}

@media (max-width: 560px) {
  .v-production .pd-grid { grid-template-columns: minmax(0, 1fr); }
  .v-production .pd-cell--date,
  .v-production .pd-cell--stages { grid-column: auto; }
  .v-production .pd-cell--date,
  .v-production .pd-cell--actions { grid-column: 1 / -1; }
}

@media (max-width: 700px) {
  .v-production .pd-late { background: transparent; border: 0; box-shadow: none; overflow: visible; }
  .v-production .pd-late__head { padding: 0 2px 8px; }
  .v-production .pd-late__table { display: block; }
  .v-production .pd-late__table colgroup,
  .v-production .pd-late__table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
  .v-production .pd-late__table tbody { display: block; }
  .v-production .pd-late__table tbody tr {
    display: block;
    margin-bottom: 8px;
    padding: 8px 12px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--paper);
  }
  .v-production .pd-late__table td {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    padding: 4px 0;
    border-bottom: 1px dashed var(--line);
    text-align: end;
  }
  .v-production .pd-late__table td:last-child { border-bottom: 0; }
  .v-production .pd-late__table td::before {
    content: attr(data-label);
    color: var(--muted);
    font-size: 11px;
  }
  .v-production .pd-late__foot { padding: 6px 2px 0; border-top: 0; }
}
`;

let ctx = null;
let el = null;
let rootNode = null;
let shell = null;
let styleNode = null;
let unsubscribe = null;
let statsDebounced = null;
let searchDebounced = null;
let focusTimer = 0;
let selfWrite = false;

let state = null;
let rows = new Map();
let nodes = {};
let kpiRefs = null;
let lateBody = null;

/* ---------- tiny helpers ---------- */

function icon(id, cls = 'i') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${id}`);
  svg.append(use);
  return svg;
}

function write(fn) {
  selfWrite = true;
  try {
    fn();
  } finally {
    selfWrite = false;
  }
}

function percent(part, whole) {
  if (!whole) return 0;
  return Math.max(0, Math.min(100, Math.round((part / whole) * 100)));
}

function safeLink(value) {
  const raw = String(value || '').trim();
  return /^https?:\/\/\S+$/i.test(raw) ? raw : '';
}

function latinDigits(value) {
  return String(value || '').replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

function blurOnEnter(input) {
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      input.blur();
    }
  });
}

function hashParams() {
  const raw = String(location.hash || '');
  const index = raw.indexOf('?');
  return new URLSearchParams(index === -1 ? '' : raw.slice(index + 1));
}

function monthKeys() {
  const keys = new Set();
  ctx.store.days.forEach((day) => {
    if (day.active) keys.add(day.date.slice(0, 7));
  });
  return [...keys].sort().reverse();
}

function monthLabel(key) {
  const date = ctx.store.isoToDate(`${key}-01`);
  if (date && MONTH_FORMATTER) return MONTH_FORMATTER.format(date);
  return key;
}

/* ---------- data views ---------- */

function classify(iso, production) {
  const p = production || ctx.store.production(iso);
  if (p.published) return 'done';
  if (p.edited || p.uploaded || p.audio_published || p.archived) return 'progress';
  const day = ctx.store.getDay(iso);
  const slots = day && Array.isArray(day.slots) ? day.slots : [];
  for (let index = 0; index < slots.length; index++) {
    const slot = ctx.store.slot(iso, index);
    if (slot.edited || slot.uploaded || slot.published) return 'progress';
  }
  return 'pending';
}

function visibleDays() {
  const query = latinDigits(state.q).trim();
  return ctx.store.days.filter((day) => {
    if (!day.active) return false;
    if (state.month && day.date.slice(0, 7) !== state.month) return false;
    const production = ctx.store.production(day.date);
    if (state.editor && (production.editor || '') !== state.editor) return false;
    if (state.status && classify(day.date, production) !== state.status) return false;
    if (query) {
      const matchDate = day.date.includes(query);
      const matchNo = String(day.day_no) === query;
      if (!matchDate && !matchNo) return false;
    }
    return true;
  }).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function computeStats() {
  const today = ctx.store.todayISO();
  const stats = {
    total: 0,
    active: 0,
    edited: 0,
    uploaded: 0,
    published: 0,
    audio: 0,
    archived: 0,
    editors: new Map()
  };
  ctx.store.editors.forEach((name) => stats.editors.set(name, { name, pending: 0, done: 0 }));
  ctx.store.days.forEach((day) => {
    if (day.date > today) return;
    stats.total += 1;
    if (!day.active) return;
    stats.active += 1;
    const production = ctx.store.production(day.date);
    if (production.edited) stats.edited += 1;
    if (production.uploaded) stats.uploaded += 1;
    if (production.published) stats.published += 1;
    if (production.audio_published) stats.audio += 1;
    if (production.archived) stats.archived += 1;
    const row = stats.editors.get(production.editor || '');
    if (row) {
      if (production.published) row.done += 1;
      else row.pending += 1;
    }
  });
  return stats;
}

/* ---------- mutations ---------- */

function toastSaved() {
  ctx.toast('تم الحفظ محلياً', 'ok');
}

function syncRowByIso(iso) {
  const entry = rows.get(iso);
  if (entry) entry.sync();
}

function saveField(iso, key, value) {
  const current = ctx.store.production(iso)[key] || '';
  if (String(current) === String(value || '')) return;
  write(() => ctx.store.setProduction(iso, { [key]: value }));
  toastSaved();
}

function toggleStage(iso, stage) {
  const next = !ctx.store.production(iso)[stage.key];
  write(() => ctx.store.setProduction(iso, { [stage.key]: next }));
  syncRowByIso(iso);
  updateStats();
  toastSaved();
}

function toggleFlag(iso, key, chip) {
  const next = chip.getAttribute('aria-pressed') !== 'true';
  write(() => ctx.store.setProduction(iso, { [key]: next }));
  chip.setAttribute('aria-pressed', String(next));
  syncRowByIso(iso);
  toastSaved();
}

function markDayDone(iso) {
  const day = ctx.store.getDay(iso);
  const slots = day && Array.isArray(day.slots) ? day.slots : [];
  write(() => {
    for (let index = 0; index < slots.length; index++) {
      ctx.store.setSlot(iso, index, { edited: true, uploaded: true, published: true });
    }
    ctx.store.setProduction(iso, {
      needs_edit: false,
      edited: true,
      uploaded: true,
      published: true
    });
  });
  syncRowByIso(iso);
  updateStats();
  toastSaved();
}

function openNote(iso) {
  const area = el('textarea', {
    class: 'input',
    rows: '5',
    placeholder: 'اكتب ملاحظة عن هذا اليوم…',
    'aria-label': 'ملاحظة اليوم'
  });
  area.value = ctx.store.note(iso) || '';
  const body = el('div', { class: 'field' },
    el('label', null, 'ملاحظة اليوم'),
    area,
    el('p', { class: 'field__meta' }, 'تُحفظ على هذا الجهاز داخل نسخة المتصفح. صدّر نسخة احتياطية للاحتفاظ بها.')
  );
  ctx.openModal({
    title: `ملاحظة · ${ctx.store.formatDate(iso)}`,
    body,
    actions: [
      { label: 'إلغاء', kind: 'ghost' },
      {
        label: 'حفظ الملاحظة',
        kind: 'primary',
        onClick: () => {
          write(() => ctx.store.setNote(iso, area.value.trim()));
          syncRowByIso(iso);
          toastSaved();
        }
      }
    ]
  });
  setTimeout(() => area.focus(), 40);
}

function exportProgress() {
  try {
    const blob = new Blob([ctx.store.exportOverlay()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `تقدم-الإنتاج-${ctx.store.todayISO()}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    ctx.toast('تم تجهيز ملف النسخة الاحتياطية', 'ok');
  } catch (err) {
    console.error('[production] export failed', err);
    ctx.toast('تعذّر إنشاء ملف التصدير', 'error');
  }
}

/* ---------- row builders ---------- */

function peopleSelect(iso, key, label) {
  const current = ctx.store.production(iso)[key] || '';
  const select = el('select', {
    class: 'select pd-select',
    'aria-label': `${label} — ${ctx.store.formatDate(iso)}`
  });
  const names = [...ctx.store.editors];
  if (current && !names.includes(current)) names.unshift(current);
  select.append(el('option', { value: '' }, '—'));
  names.forEach((name) => select.append(el('option', { value: name }, name)));
  select.value = current;
  select.title = current || '—';
  select.addEventListener('change', () => {
    saveField(iso, key, select.value);
    select.title = select.value || '—';
    updateStats();
  });
  return select;
}

function paintStatus(badge, status) {
  badge.textContent = STATUS_LABEL[status] || STATUS_LABEL.pending;
  badge.className = 'badge pd-status';
  if (status === 'progress') badge.classList.add('badge--gold');
  if (status === 'pending') badge.classList.add('badge--muted');
  badge.dataset.status = status;
}

function buildSlots(iso) {
  const day = ctx.store.getDay(iso);
  const slots = day && Array.isArray(day.slots) ? day.slots : [];
  const node = el('div', { class: 'pd-slots' });
  const summary = el('span', { class: 'pd-slots__summary' });
  const head = el('div', { class: 'pd-slots__head' },
    el('span', { class: 'pd-slots__title' }, 'تفصيل الدروس'),
    summary
  );
  node.append(head);

  if (!slots.length) {
    node.append(el('p', { class: 'muted small' }, 'لا توجد دروس مفصّلة لهذا اليوم.'));
    return { node, sync() {} };
  }

  const list = el('ul', { class: 'pd-slots__list' });
  const chipMap = [];

  slots.forEach((slot, index) => {
    const subject = ctx.store.subject(slot.subject);
    const name = el('span', { class: 'pd-slot__name' },
      el('span', null, subject ? subject.name : (slot.subject || '—')),
      el('span', { class: 'pd-slot__no' }, `· ${ctx.fmt(slot.no === null || slot.no === undefined ? '—' : slot.no)}`)
    );
    const toggles = el('div', { class: 'pd-slot__toggles' });
    const chips = {};
    STAGES.forEach((stage) => {
      const chip = el('button', {
        class: 'chip pd-chip pd-chip--xs',
        type: 'button',
        'aria-label': `${stage.label} — الدرس ${slot.no}`,
        'aria-pressed': 'false'
      }, el('span', { class: 'pd-dot', 'aria-hidden': 'true' }), el('span', null, stage.label));
      chip.addEventListener('click', () => {
        const next = !ctx.store.slot(iso, index)[stage.key];
        write(() => ctx.store.setSlot(iso, index, { [stage.key]: next }));
        syncRowByIso(iso);
        toastSaved();
      });
      chips[stage.key] = chip;
      toggles.append(chip);
    });
    chipMap[index] = chips;
    list.append(el('li', { class: 'pd-slot' }, name, toggles));
  });

  node.append(list);

  function sync() {
    let done = 0;
    slots.forEach((slot, index) => {
      const merged = ctx.store.slot(iso, index);
      STAGES.forEach((stage) => {
        chipMap[index][stage.key].setAttribute('aria-pressed', String(Boolean(merged[stage.key])));
      });
      if (merged.edited && merged.uploaded && merged.published) done += 1;
    });
    summary.textContent = `${ctx.fmt(done)}/${ctx.fmt(slots.length)} مكتمل`;
  }
  sync();

  return { node, sync };
}

function buildDetail(iso) {
  const wrap = el('div', { class: 'pd-detail__body' });
  const linkId = `pd-link-${iso}`;
  const linkInput = el('input', {
    class: 'input pd-input',
    type: 'url',
    placeholder: 'https://',
    dir: 'ltr',
    id: linkId
  });
  linkInput.value = ctx.store.production(iso).content_link || '';
  const openLink = el('a', {
    class: 'pd-openlink',
    target: '_blank',
    rel: 'noopener noreferrer',
    hidden: true
  }, icon('i-link'), el('span', null, 'فتح'));

  function refreshOpenLink(value) {
    const safe = safeLink(value);
    if (safe) {
      openLink.href = safe;
      openLink.hidden = false;
    } else {
      openLink.removeAttribute('href');
      openLink.hidden = true;
    }
  }
  refreshOpenLink(linkInput.value);

  blurOnEnter(linkInput);
  linkInput.addEventListener('change', () => {
    const raw = linkInput.value.trim();
    if (raw && !safeLink(raw)) {
      ctx.toast('الرابط يجب أن يبدأ بـ http أو https', 'error');
      linkInput.value = ctx.store.production(iso).content_link || '';
      return;
    }
    saveField(iso, 'content_link', raw);
    refreshOpenLink(raw);
  });

  const linkField = el('div', { class: 'pd-field' },
    el('label', { class: 'pd-field__label', for: linkId }, 'رابط المحتوى'),
    el('div', { class: 'pd-detail__linkrow' }, linkInput, openLink)
  );

  const flagsRow = el('div', { class: 'pd-flags' });
  const flagChips = {};
  FLAGS.forEach((flag) => {
    const chip = el('button', {
      class: 'chip pd-chip',
      type: 'button',
      'aria-pressed': String(Boolean(ctx.store.production(iso)[flag.key]))
    }, el('span', { class: 'pd-dot', 'aria-hidden': 'true' }), el('span', null, flag.label));
    chip.addEventListener('click', () => toggleFlag(iso, flag.key, chip));
    flagChips[flag.key] = chip;
    flagsRow.append(chip);
  });
  const flagsField = el('div', { class: 'pd-field' },
    el('span', { class: 'pd-field__label' }, 'أعلام المتابعة'),
    flagsRow
  );

  const noteText = el('p', { class: 'pd-note' });
  const noteEdit = el('button', { class: 'btn btn-ghost btn-xs', type: 'button' }, 'تحرير الملاحظة');
  noteEdit.addEventListener('click', () => openNote(iso));
  const noteField = el('div', { class: 'pd-field' },
    el('span', { class: 'pd-field__label' }, 'الملاحظة'),
    noteText,
    noteEdit
  );

  const grid = el('div', { class: 'pd-detail__grid' }, linkField, flagsField, noteField);

  const slots = buildSlots(iso);
  grid.append(slots.node);

  const thumb = el('a', {
    class: 'btn btn-ghost btn-xs',
    href: `#/thumbs?date=${iso}`,
    title: 'فتح الصورة المصغرة لهذا اليوم'
  }, icon('i-thumbs'), el('span', null, 'الصورة المصغرة'));
  const foot = el('div', { class: 'pd-detail__foot' }, thumb);

  wrap.append(grid, foot);

  function sync() {
    const p = ctx.store.production(iso);
    if (document.activeElement !== linkInput) linkInput.value = p.content_link || '';
    refreshOpenLink(linkInput.value);
    FLAGS.forEach((flag) => {
      flagChips[flag.key].setAttribute('aria-pressed', String(Boolean(p[flag.key])));
    });
    const text = ctx.store.note(iso) || '';
    noteText.textContent = text || 'لا توجد ملاحظة لهذا اليوم.';
    noteText.classList.toggle('is-empty', !text);
    slots.sync();
  }
  sync();

  return { node: wrap, sync };
}

function buildRow(day) {
  const iso = day.date;
  const fullDate = ctx.store.formatDate(iso);
  const shortDate = fullDate.replace(/\s*\d{4}$/, '');
  const lessonCount = (day.lessons || []).length;
  const node = el('li', { class: 'pd-day', dataset: { date: iso } });
  node.id = `production-day-${iso}`;

  const statusBadge = el('span', { class: 'badge pd-status' });
  const badges = el('div', { class: 'pd-badges' },
    statusBadge,
    el('span', { class: 'badge badge--muted' }, `${ctx.fmt(lessonCount)} دروس`)
  );
  if (iso === ctx.store.todayISO()) badges.append(el('span', { class: 'badge badge--gold' }, 'اليوم'));

  const dateCell = el('div', { class: 'pd-cell pd-cell--date' },
    el('span', { class: 'pd-date__value' }, shortDate),
    el('span', { class: 'pd-date__meta' }, `${day.weekday || ctx.store.weekday(iso)} · اليوم ${ctx.fmt(day.day_no)}`),
    badges
  );

  const chipEls = {};
  const stagesCell = el('div', { class: 'pd-cell pd-cell--stages' });
  STAGES.forEach((stage) => {
    const chip = el('button', {
      class: 'chip pd-chip',
      type: 'button',
      'aria-pressed': 'false'
    }, el('span', { class: 'pd-dot', 'aria-hidden': 'true' }), el('span', null, stage.label));
    chip.addEventListener('click', () => toggleStage(iso, stage));
    chipEls[stage.key] = chip;
    stagesCell.append(chip);
  });

  const editorSelect = peopleSelect(iso, 'editor', 'المونتير');
  const publisherSelect = peopleSelect(iso, 'publisher', 'الناشر');

  const archiveInput = el('input', {
    class: 'input pd-input',
    type: 'text',
    placeholder: 'الهارد الأسود',
    list: 'pd-archive-list',
    'aria-label': `موقع أرشفة ${fullDate}`
  });
  archiveInput.value = ctx.store.production(iso).archive_location || '';
  blurOnEnter(archiveInput);
  archiveInput.addEventListener('change', () => saveField(iso, 'archive_location', archiveInput.value.trim()));

  const statusInput = el('input', {
    class: 'input pd-input',
    type: 'text',
    placeholder: 'يوجد درس',
    'aria-label': `حالة يوم ${fullDate}`
  });
  statusInput.value = ctx.store.production(iso).status || '';
  blurOnEnter(statusInput);
  statusInput.addEventListener('change', () => saveField(iso, 'status', statusInput.value.trim()));

  const doneBtn = el('button', {
    class: 'btn btn-ghost btn-xs pd-bulk',
    type: 'button',
    title: 'تم مونتاج اليوم — تعليم كل الدروس كمكتملة'
  }, icon('i-check'), el('span', null, 'تم مونتاج اليوم'));
  doneBtn.addEventListener('click', () => markDayDone(iso));

  const noteBtn = el('button', {
    class: 'btn btn-ghost btn-xs pd-iconbtn',
    type: 'button',
    'aria-label': 'إضافة ملاحظة'
  }, icon('i-file'));
  noteBtn.addEventListener('click', () => openNote(iso));

  const detailId = `pd-detail-${iso}`;
  const detailLabel = el('span', null, 'تفاصيل');
  const detailBtn = el('button', {
    class: 'btn btn-ghost btn-xs',
    type: 'button',
    'aria-expanded': 'false',
    'aria-controls': detailId
  }, detailLabel);

  const actionsRow = el('div', { class: 'pd-actions__row' }, noteBtn, detailBtn);
  const actionsCell = el('div', { class: 'pd-cell pd-cell--actions' }, doneBtn, actionsRow);

  const grid = el('div', { class: 'pd-grid' },
    dateCell,
    stagesCell,
    el('div', { class: 'pd-cell', dataset: { label: 'المونتير' } }, editorSelect),
    el('div', { class: 'pd-cell', dataset: { label: 'الناشر' } }, publisherSelect),
    el('div', { class: 'pd-cell', dataset: { label: 'الأرشفة' } }, archiveInput),
    el('div', { class: 'pd-cell', dataset: { label: 'الحالة' } }, statusInput),
    actionsCell
  );

  const detail = buildDetail(iso);
  detail.node.id = detailId;
  detail.node.hidden = true;

  node.append(grid, detail.node);

  function setExpanded(open) {
    const expanded = Boolean(open);
    detail.node.hidden = !expanded;
    detailBtn.setAttribute('aria-expanded', String(expanded));
    detailLabel.textContent = expanded ? 'إغلاق' : 'تفاصيل';
    if (expanded) state.expanded.add(iso);
    else state.expanded.delete(iso);
  }
  detailBtn.addEventListener('click', () => setExpanded(detail.node.hidden));

  const entry = {
    iso,
    node,
    sync() {
      const p = ctx.store.production(iso);
      STAGES.forEach((stage) => {
        chipEls[stage.key].setAttribute('aria-pressed', String(Boolean(p[stage.key])));
      });
      paintStatus(statusBadge, classify(iso, p));
      if (document.activeElement !== editorSelect) editorSelect.value = p.editor || '';
      if (document.activeElement !== publisherSelect) publisherSelect.value = p.publisher || '';
      if (document.activeElement !== archiveInput) archiveInput.value = p.archive_location || '';
      if (document.activeElement !== statusInput) statusInput.value = p.status || '';
      const hasNote = Boolean(ctx.store.note(iso));
      noteBtn.classList.toggle('has-note', hasNote);
      noteBtn.title = hasNote ? 'تعديل ملاحظة اليوم' : 'إضافة ملاحظة';
      noteBtn.setAttribute('aria-label', noteBtn.title);
      detail.sync();
    }
  };

  entry.sync();
  if (state.expanded.has(iso)) setExpanded(true);

  return entry;
}

/* ---------- shell ---------- */

function buildHeader() {
  const head = el('header', { class: 'pd-head' });
  const intro = el('div', { class: 'pd-head__intro' },
    el('h1', null, 'الإنتاج'),
    el('p', { class: 'muted' }, 'متابعة المونتاج والرفع والنشر لكل يوم، مع جدول المتأخرات وحالة الأرشفة.')
  );

  const hint = el('p', { class: 'pd-savehint' },
    icon('i-info'),
    el('span', null, 'يُحفظ في هذا الجهاز — صدّر نسخة احتياطية')
  );
  const exportBtn = el('button', { class: 'btn btn-primary btn-sm', type: 'button' },
    icon('i-download'),
    el('span', null, 'تصدير التقدم')
  );
  exportBtn.addEventListener('click', exportProgress);
  const importLink = el('a', {
    class: 'btn btn-ghost btn-sm',
    href: '#/data',
    title: 'استيراد نسخة احتياطية من شاشة البيانات'
  }, icon('i-upload'), el('span', null, 'استيراد (شاشة البيانات)'));

  const actions = el('div', { class: 'pd-head__actions' },
    hint,
    el('div', { class: 'pd-head__buttons' }, exportBtn, importLink)
  );

  head.append(intro, actions);
  return head;
}

function buildKpis() {
  const wrap = el('div', { class: 'pd-kpis', role: 'group', 'aria-label': 'مؤشرات الإنتاج' });
  const refs = {};
  [
    ['active', 'أيام نشطة'],
    ['edited', 'مونتاج مكتمل'],
    ['uploaded', 'رفع'],
    ['published', 'نشر'],
    ['audio', 'صوت'],
    ['archived', 'أرشفة']
  ].forEach(([key, label]) => {
    const valueEl = el('strong', { class: 'kpi__value' }, '—');
    const labelEl = el('span', { class: 'kpi__label' }, label);
    const bar = el('div', { class: 'pd-bar', 'aria-hidden': 'true' });
    const fill = el('span');
    bar.append(fill);
    const subEl = el('span', { class: 'pd-kpi__sub' }, '');
    const card = el('div', { class: 'kpi pd-kpi' }, valueEl, labelEl, bar, subEl);
    refs[key] = { valueEl, subEl, fill };
    wrap.append(card);
  });
  return { wrap, refs };
}

function filterField(label, control, extra) {
  const field = el('div', { class: `pd-filter${extra ? ` ${extra}` : ''}` });
  field.append(el('label', { for: control.id }, label), control);
  return field;
}

function buildFilters() {
  const wrap = el('div', { class: 'pd-filters card' });

  const monthSelect = el('select', { class: 'select', id: 'pd-month', 'aria-label': 'الشهر' });
  monthSelect.append(el('option', { value: '' }, 'كل الشهور'));
  monthKeys().forEach((key) => monthSelect.append(el('option', { value: key }, monthLabel(key))));
  monthSelect.value = state.month;
  monthSelect.addEventListener('change', () => {
    state.month = monthSelect.value;
    state.limit = PAGE;
    state.focus = '';
    renderList();
    syncURL();
  });

  const editorSelect = el('select', { class: 'select', id: 'pd-editor', 'aria-label': 'المونتير' });
  editorSelect.append(el('option', { value: '' }, 'الكل'));
  ctx.store.editors.forEach((name) => editorSelect.append(el('option', { value: name }, name)));
  editorSelect.value = state.editor;
  editorSelect.addEventListener('change', () => {
    state.editor = editorSelect.value;
    state.limit = PAGE;
    state.focus = '';
    renderList();
    syncURL();
    updateStats();
  });

  const statusSelect = el('select', { class: 'select', id: 'pd-status', 'aria-label': 'الحالة' });
  STATUS_OPTIONS.forEach((option) => statusSelect.append(el('option', { value: option.value }, option.label)));
  statusSelect.value = state.status;
  statusSelect.addEventListener('change', () => {
    state.status = statusSelect.value;
    state.limit = PAGE;
    state.focus = '';
    renderList();
    syncURL();
  });

  const searchInput = el('input', {
    class: 'input',
    type: 'search',
    id: 'pd-search',
    placeholder: 'ابحث بالتاريخ أو رقم اليوم',
    'data-search': ''
  });
  searchDebounced = ctx.debounce(() => {
    state.q = searchInput.value.trim();
    state.limit = PAGE;
    state.focus = '';
    renderList();
  }, 180);
  searchInput.addEventListener('input', () => searchDebounced());

  wrap.append(
    filterField('الشهر', monthSelect),
    filterField('المونتير', editorSelect),
    filterField('الحالة', statusSelect),
    filterField('بحث', searchInput, 'pd-filter--search')
  );

  nodes.month = monthSelect;
  nodes.editor = editorSelect;
  nodes.status = statusSelect;
  nodes.search = searchInput;
  return wrap;
}

function buildLate() {
  const card = el('section', { class: 'pd-late card', 'aria-labelledby': 'pd-late-title' });
  const headTitle = el('div', null,
    el('h2', { class: 'pd-late__title', id: 'pd-late-title' }, 'متأخرات حسب المونتير'),
    el('p', { class: 'pd-late__hint muted' }, 'اضغط على اسم المونتير لتصفية الأيام. «المنجز» = أيام نُشرت.')
  );
  const head = el('div', { class: 'pd-late__head' }, headTitle);

  lateBody = el('tbody');
  const table = el('table', { class: 'table pd-late__table' });
  const thead = el('thead', null,
    el('tr', null,
      el('th', { scope: 'col' }, 'المونتير'),
      el('th', { scope: 'col' }, 'متأخر'),
      el('th', { scope: 'col' }, 'منجز'),
      el('th', { scope: 'col' }, 'الإنجاز')
    )
  );
  table.append(thead, lateBody);

  card.append(
    head,
    table,
    el('p', { class: 'pd-late__foot' }, 'الأيام بلا مونتير لا تظهر في هذا الجدول، لكنها محسوبة في المؤشرات.')
  );
  return card;
}

function miniPercent(value) {
  const bar = el('span', { class: 'pd-mini__bar', 'aria-hidden': 'true' },
    el('span', { class: 'pd-mini__fill', style: { width: `${value}%` } })
  );
  return el('span', { class: 'pd-mini' },
    bar,
    el('span', { class: 'pd-mini__value' }, `${ctx.fmt(value)}%`)
  );
}

function renderLate(stats) {
  if (!lateBody) return;
  lateBody.replaceChildren();
  const list = [...stats.editors.values()]
    .filter((row) => row.pending || row.done)
    .sort((a, b) => b.pending - a.pending || b.done - a.done || a.name.localeCompare(b.name, 'ar'));

  if (!list.length) {
    lateBody.append(el('tr', null, el('td', { colspan: '4', class: 'muted' }, 'لا توجد أيام نشطة بعد.')));
    return;
  }

  list.forEach((row) => {
    const total = row.pending + row.done;
    const tr = el('tr', { class: state.editor === row.name ? 'is-active' : null });
    const nameBtn = el('button', {
      class: 'pd-link',
      type: 'button',
      'aria-pressed': String(state.editor === row.name),
      title: 'تصفية الأيام حسب هذا المونتير'
    }, row.name);
    nameBtn.addEventListener('click', () => applyEditor(row.name));
    tr.append(
      el('td', { dataset: { label: 'المونتير' } }, nameBtn),
      el('td', { dataset: { label: 'متأخر' } }, ctx.fmt(row.pending)),
      el('td', { dataset: { label: 'منجز' } }, ctx.fmt(row.done)),
      el('td', { dataset: { label: 'الإنجاز' } }, miniPercent(total ? percent(row.done, total) : 0))
    );
    lateBody.append(tr);
  });
}

function buildListSection() {
  const wrap = el('section', { class: 'pd-listwrap', 'aria-labelledby': 'pd-list-title' });
  const head = el('div', { class: 'pd-listhead' });
  head.append(
    el('h2', { class: 'section-title', id: 'pd-list-title' }, 'متابعة الأيام'),
    nodes.count = el('span', { class: 'pd-count' })
  );

  nodes.cols = el('div', { class: 'pd-cols', 'aria-hidden': 'true' });
  ['التاريخ', 'المراحل', 'المونتير', 'الناشر', 'الأرشفة', 'الحالة', 'إجراءات']
    .forEach((label) => nodes.cols.append(el('span', null, label)));

  nodes.list = el('ul', { class: 'pd-list' });

  const reset = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'إزالة الفلاتر');
  reset.addEventListener('click', resetFilters);
  nodes.empty = el('div', { class: 'empty' },
    icon('i-production'),
    el('h3', null, 'لا توجد أيام مطابقة'),
    el('p', null, 'جرّب تغيير الشهر أو المونتير أو حالة العمل، أو امسح كلمة البحث.'),
    reset
  );
  nodes.empty.hidden = true;

  nodes.more = el('button', { class: 'btn btn-ghost pd-more', type: 'button' }, 'تحميل المزيد');
  nodes.more.hidden = true;
  nodes.more.addEventListener('click', loadMore);

  wrap.append(head, nodes.cols, nodes.list, nodes.empty, nodes.more);
  return wrap;
}

function buildShell() {
  shell = el('div', { class: 'v-production' });
  styleNode = el('style', { class: 'pd-style' });
  styleNode.textContent = CSS;
  shell.append(styleNode);

  shell.append(buildHeader());

  const kpis = buildKpis();
  kpiRefs = kpis.refs;
  shell.append(kpis.wrap);

  shell.append(buildFilters());
  shell.append(buildLate());
  shell.append(buildListSection());

  const archiveList = el('datalist', { id: 'pd-archive-list' });
  const seen = new Set(['الهارد الأسود']);
  ctx.store.days.forEach((day) => {
    const value = day.production && day.production.archive_location;
    if (value) seen.add(value);
  });
  seen.forEach((value) => archiveList.append(el('option', { value })));
  shell.append(archiveList);

  rootNode.append(shell);
}

/* ---------- rendering ---------- */

function renderList() {
  if (!nodes.list) return;
  const all = visibleDays();
  const shown = all.slice(0, state.limit);
  rows.clear();
  const fragment = document.createDocumentFragment();
  shown.forEach((day) => {
    const entry = buildRow(day);
    rows.set(day.date, entry);
    fragment.append(entry.node);
  });
  nodes.list.replaceChildren(fragment);

  const hasAny = all.length > 0;
  nodes.list.hidden = !hasAny;
  nodes.cols.hidden = !hasAny;
  nodes.empty.hidden = hasAny;
  nodes.more.hidden = all.length <= state.limit;
  nodes.count.textContent = hasAny
    ? `عرض ${ctx.fmt(shown.length)} من ${ctx.fmt(all.length)} يومًا${state.month ? ` · ${monthLabel(state.month)}` : ''}`
    : '';
}

function loadMore() {
  const all = visibleDays();
  const start = state.limit;
  const next = all.slice(start, start + PAGE);
  if (!next.length) return;
  state.limit = Math.min(all.length, start + PAGE);
  const fragment = document.createDocumentFragment();
  next.forEach((day) => {
    const entry = buildRow(day);
    rows.set(day.date, entry);
    fragment.append(entry.node);
  });
  nodes.list.append(fragment);
  nodes.more.hidden = all.length <= state.limit;
  nodes.count.textContent = `عرض ${ctx.fmt(state.limit)} من ${ctx.fmt(all.length)} يومًا${state.month ? ` · ${monthLabel(state.month)}` : ''}`;
}

function updateStats() {
  if (!ctx || !kpiRefs) return;
  const stats = computeStats();
  const share = (value) => percent(value, stats.active);

  setKpi(kpiRefs.active, ctx.fmt(stats.active), `من ${ctx.fmt(stats.total)} يومًا`, percent(stats.active, stats.total));
  setKpi(kpiRefs.edited, `${ctx.fmt(share(stats.edited))}%`, `${ctx.fmt(stats.edited)} من ${ctx.fmt(stats.active)}`, share(stats.edited));
  setKpi(kpiRefs.uploaded, `${ctx.fmt(share(stats.uploaded))}%`, `${ctx.fmt(stats.uploaded)} من ${ctx.fmt(stats.active)}`, share(stats.uploaded));
  setKpi(kpiRefs.published, `${ctx.fmt(share(stats.published))}%`, `${ctx.fmt(stats.published)} من ${ctx.fmt(stats.active)}`, share(stats.published));
  setKpi(kpiRefs.audio, `${ctx.fmt(share(stats.audio))}%`, `${ctx.fmt(stats.audio)} من ${ctx.fmt(stats.active)}`, share(stats.audio));
  setKpi(kpiRefs.archived, `${ctx.fmt(share(stats.archived))}%`, `${ctx.fmt(stats.archived)} من ${ctx.fmt(stats.active)}`, share(stats.archived));

  renderLate(stats);
}

function setKpi(ref, value, sub, fillPercent) {
  ref.valueEl.textContent = value;
  ref.subEl.textContent = sub;
  ref.fill.style.width = `${fillPercent}%`;
}

/* ---------- state + URL ---------- */

function resetState() {
  state = {
    month: '',
    editor: '',
    status: '',
    q: '',
    limit: PAGE,
    focus: '',
    expanded: new Set()
  };
  rows = new Map();
  nodes = {};
  kpiRefs = null;
  lateBody = null;
  selfWrite = false;
}

function readInitialState() {
  const params = hashParams();
  const months = monthKeys();
  const today = ctx.store.todayISO();

  let date = params.get('date') || '';
  if (date) {
    const day = ctx.store.getDay(date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !day || !day.active) date = '';
  }
  state.focus = date;

  if (date) {
    state.month = date.slice(0, 7);
  } else if (params.has('month')) {
    const month = params.get('month') || '';
    state.month = months.includes(month) ? month : '';
  } else {
    const current = today.slice(0, 7);
    state.month = months.includes(current) ? current : (months[0] || '');
  }

  const editor = params.get('editor') || '';
  state.editor = ctx.store.editors.includes(editor) ? editor : '';

  const status = params.get('status') || '';
  state.status = STATUS_LABEL[status] ? status : '';
}

function syncURL() {
  const params = new URLSearchParams();
  params.set('month', state.month);
  if (state.editor) params.set('editor', state.editor);
  if (state.status) params.set('status', state.status);
  if (state.focus) params.set('date', state.focus);
  const hash = `#/production?${params.toString()}`;
  if (location.hash !== hash) history.replaceState(null, '', hash);
}

function applyEditor(name) {
  state.editor = state.editor === name ? '' : name;
  if (state.editor) state.month = '';
  state.limit = PAGE;
  state.focus = '';
  if (nodes.editor) nodes.editor.value = state.editor;
  if (nodes.month) nodes.month.value = state.month;
  renderList();
  syncURL();
  updateStats();
}

function resetFilters() {
  state.month = '';
  state.editor = '';
  state.status = '';
  state.q = '';
  state.limit = PAGE;
  state.focus = '';
  if (nodes.month) nodes.month.value = '';
  if (nodes.editor) nodes.editor.value = '';
  if (nodes.status) nodes.status.value = '';
  if (nodes.search) nodes.search.value = '';
  renderList();
  syncURL();
  updateStats();
}

function scrollToFocus() {
  focusTimer = 0;
  if (!state.focus) return;
  const entry = rows.get(state.focus);
  if (!entry) return;
  const node = entry.node;
  node.classList.add('is-focus');
  node.scrollIntoView({ block: 'center', behavior: 'smooth' });
  focusTimer = setTimeout(() => {
    node.classList.remove('is-focus');
    focusTimer = 0;
  }, 3200);
}

/* ---------- view ---------- */

export default {
  id: 'production',
  title: 'الإنتاج',
  icon: 'i-production',

  mount(root, context) {
    ctx = context;
    el = context.el;
    rootNode = root;

    if (styleNode) {
      styleNode.remove();
      styleNode = null;
    }
    if (shell) {
      shell.remove();
      shell = null;
    }

    resetState();
    readInitialState();

    if (state.focus) {
      const all = visibleDays();
      const index = all.findIndex((day) => day.date === state.focus);
      if (index >= state.limit) state.limit = Math.min(index + 1, all.length);
    }

    buildShell();
    renderList();
    updateStats();

    statsDebounced = ctx.debounce(() => updateStats(), 160);
    unsubscribe = ctx.store.subscribe(() => {
      if (!selfWrite) statsDebounced();
    });

    if (state.focus) {
      focusTimer = setTimeout(scrollToFocus, 160);
    }
  },

  unmount() {
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
    if (statsDebounced && statsDebounced.cancel) statsDebounced.cancel();
    if (searchDebounced && searchDebounced.cancel) searchDebounced.cancel();
    statsDebounced = null;
    searchDebounced = null;
    if (focusTimer) {
      clearTimeout(focusTimer);
      focusTimer = 0;
    }
    if (styleNode) {
      styleNode.remove();
      styleNode = null;
    }
    if (shell) {
      shell.remove();
      shell = null;
    }
    rows = new Map();
    nodes = {};
    kpiRefs = null;
    lateBody = null;
    selfWrite = false;
    state = null;
    ctx = null;
    el = null;
    rootNode = null;
  }
};
