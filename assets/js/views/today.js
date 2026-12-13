/* دروس الفجر — views/today.js
   شاشة «اليوم»: تنقّل بين الأيام، بطاقات دروس اليوم مع حالة الإنتاج،
   مؤشرات الشهر، متأخرات المونتاج حسب المونتير، وآخر الدروس. */

import { openForm, confirmDelete, toastUndo } from '../forms.js';

const STYLE_ID = 'v-today-style';

const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const SUBJECT_ORDER = ['tafsir', 'hadith', 'fikh', 'term', 'sufi', 'nahw', 'usul'];
const PRODUCTION_CHIPS = [
  ['edited', 'تم المونتاج'],
  ['uploaded', 'تم الرفع'],
  ['published', 'تم النشر']
];

const CSS = `
.v-today { display: block; }
.v-today .s-tafsir { --accent: #2E7D6E; --accent-soft: #E6F0EC; --accent-ink: #1F5A4F; }
.v-today .s-hadith { --accent: #2F6F73; --accent-soft: #E5EFF0; --accent-ink: #235357; }
.v-today .s-fikh { --accent: #9A7B33; --accent-soft: #F3E9D2; --accent-ink: #6F571F; }
.v-today .s-term { --accent: #5B6E4A; --accent-soft: #EBEFE5; --accent-ink: #445236; }
.v-today .s-sufi { --accent: #8C5A7A; --accent-soft: #F1E7EE; --accent-ink: #6A4059; }
.v-today .s-nahw { --accent: #35618F; --accent-soft: #E7EDF5; --accent-ink: #27496B; }
.v-today .s-usul { --accent: #A9553F; --accent-soft: #F6E6E0; --accent-ink: #7C3D2D; }

.v-today .hero {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px 24px;
  padding: 2px 2px 20px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 18px;
}
.v-today .hero__main { min-width: 0; }
.v-today .eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  color: var(--gold-deep);
}
.v-today .eyebrow .i { width: 16px; height: 16px; }
.v-today .hero__date {
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 3.6vw, 2.5rem);
  color: var(--green-ink);
  line-height: 1.25;
  margin-top: 4px;
}
.v-today .hero__meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
.v-today .hero__tools { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
.v-today .hero__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
.v-today .hero__nav { display: flex; gap: 6px; }
.v-today .hero__datefield { display: flex; flex-direction: column; gap: 4px; width: 170px; }
.v-today .hero__datefield span { font-size: 11.5px; color: var(--muted); }
.v-today .hero__datefield .input { min-height: 38px; font-size: 14px; }

.v-today .kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.v-today .kpi { gap: 1px; }
.v-today .kpi__hint { font-size: 11px; color: var(--muted-2); }
.v-today .kpi--late strong { color: var(--danger); }
.v-today .kpi--ok strong { color: var(--green); }

.v-today .day-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 16px;
  padding: 12px 14px;
  border: 1px solid rgba(154, 123, 51, .28);
  border-radius: 12px;
  background: var(--gold-soft);
  color: #6F571F;
  font-size: 13.5px;
  line-height: 1.7;
}
.v-today .day-note .i { width: 18px; height: 18px; margin-top: 3px; flex: none; }

.v-today .today-cols {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(290px, 1fr);
  gap: 18px;
  align-items: start;
}
.v-today .today-main,
.v-today .today-side { min-width: 0; display: flex; flex-direction: column; gap: 12px; }
.v-today .today-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}
.v-today .today-head .section-title { margin: 0; }

.v-today .lesson {
  position: relative;
  padding: 16px 18px;
  border: 1px solid var(--line);
  border-inline-start: 4px solid var(--accent, var(--muted));
  border-radius: var(--radius);
  background: var(--paper);
  box-shadow: var(--shadow-sm);
}
.v-today .lesson + .lesson { margin-top: 12px; }
.v-today .lesson__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.v-today .lesson__subject {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--accent-soft, var(--cream));
  color: var(--accent-ink, var(--green-ink));
  font-size: 12.5px;
  font-weight: 700;
}
.v-today .lesson__no {
  font-size: 11.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.v-today .lesson__title {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 400;
  color: var(--green-ink);
  line-height: 1.45;
  margin-top: 8px;
}
.v-today .lesson__title.is-empty {
  color: var(--muted-2);
  font-family: var(--font-text);
  font-size: 16px;
}
.v-today .lesson__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 8px;
  font-size: 13px;
  color: var(--muted);
}
.v-today .lesson__meta > span,
.v-today .lesson__url {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.v-today .lesson__meta .i,
.v-today .lesson__url .i { width: 15px; height: 15px; color: var(--muted-2); flex: none; }
.v-today .lesson__url { color: var(--green-deep); font-size: 13px; text-decoration: none; }
.v-today .lesson__url:hover { text-decoration: underline; }
.v-today .lesson__foot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
}
.v-today .lesson__prod { display: flex; flex-wrap: wrap; gap: 6px; }
.v-today .lesson__actions { display: flex; flex-wrap: wrap; gap: 6px; }
.v-today .lesson__icon {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  color: var(--muted);
}
.v-today .lesson__icon .i { width: 16px; height: 16px; }
.v-today .lesson__icon:hover { color: var(--green-deep); }
.v-today .lesson__icon--danger:hover {
  border-color: rgba(180, 68, 47, .4);
  background: var(--danger-tint);
  color: var(--danger);
}
.v-today .prod-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 9px;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.5;
}
.v-today .prod-chip__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--line-strong);
  flex: none;
}
.v-today .prod-chip.is-on {
  background: var(--green-tint);
  border-color: rgba(0, 128, 83, .22);
  color: var(--green-deep);
}
.v-today .prod-chip.is-on .prod-chip__dot { background: var(--green); }

.v-today .empty { align-items: center; }
.v-today .empty .row { justify-content: center; margin-top: 6px; }
.v-today .empty .btn { margin-top: 0; }

.v-today .side-card { padding: 16px; }
.v-today .side-card .card__head { margin-bottom: 4px; }
.v-today .side-card .card__head h2 { font-size: 16px; }
.v-today .side-card__sub { font-size: 11.5px; margin-bottom: 6px; }
.v-today .side-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.v-today .side-table th {
  position: static;
  padding: 6px 2px;
  background: transparent;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font-size: 11px;
  font-weight: 400;
  text-align: start;
}
.v-today .side-table td { padding: 8px 2px; border-bottom: 1px solid var(--line); }
.v-today .side-table tr:last-child td { border-bottom: 0; }
.v-today .side-table .num {
  text-align: end;
  color: var(--green-deep);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.v-today .link-btn {
  padding: 0;
  border: 0;
  border-bottom: 1px solid transparent;
  background: transparent;
  color: var(--green-deep);
  font: inherit;
  text-align: start;
}
.v-today .link-btn:hover { border-bottom-color: currentColor; }

.v-today .recent { list-style: none; margin: 0; padding: 0; }
.v-today .recent li + li { border-top: 1px solid var(--line); }
.v-today .recent__item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  padding: 9px 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
}
.v-today .recent__item:hover .recent__title { color: var(--green-deep); }
.v-today .recent__mark {
  width: 8px;
  height: 8px;
  margin-top: 7px;
  border-radius: 50%;
  background: var(--accent, var(--muted));
  flex: none;
}
.v-today .recent__body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.v-today .recent__title {
  display: -webkit-box;
  overflow: hidden;
  color: var(--ink);
  font-size: 13.5px;
  line-height: 1.5;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.v-today .recent__meta { font-size: 11px; color: var(--muted); }

.v-today .detail__topic {
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 400;
  color: var(--green-ink);
  line-height: 1.45;
}
.v-today .detail__topic.is-empty {
  color: var(--muted-2);
  font-family: var(--font-text);
  font-size: 17px;
}
.v-today .detail__badges { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 14px; }
.v-today .detail__list {
  display: grid;
  grid-template-columns: minmax(96px, auto) minmax(0, 1fr);
  margin: 0;
  border-top: 1px solid var(--line);
}
.v-today .detail__list dt {
  padding: 8px 0;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font-size: 12.5px;
}
.v-today .detail__list dd {
  margin: 0;
  padding: 8px 0;
  border-bottom: 1px solid var(--line);
  font-size: 13.5px;
  overflow-wrap: anywhere;
}
.v-today .detail__section { margin-top: 16px; }
.v-today .detail__section h3 {
  margin-bottom: 8px;
  font-size: 15px;
  color: var(--green-ink);
}
.v-today .detail__section .row { gap: 6px; }

@media (max-width: 959.98px) {
  .v-today .today-cols { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 860px) {
  .v-today .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
}
@media (max-width: 639.98px) {
  .v-today .hero { padding-bottom: 16px; }
  .v-today .hero__tools { align-items: stretch; width: 100%; }
  .v-today .hero__actions .btn { flex: 1 1 0; }
  .v-today .hero__datefield { width: 100%; }
  .v-today .hero__nav .btn { flex: 1; }
  .v-today .lesson { padding: 14px 15px; }
  .v-today .lesson__title { font-size: 18px; }
  .v-today .lesson__foot { gap: 8px; }
  .v-today .lesson__actions { width: 100%; }
  .v-today .lesson__actions .btn { flex: 1; }
  .v-today .detail__list { grid-template-columns: minmax(0, 1fr); }
  .v-today .detail__list dt {
    padding-bottom: 0;
    border-bottom: 0;
    font-size: 11.5px;
  }
  .v-today .detail__list dd { padding-top: 1px; }
}
`;

let store = null;
let el = null;
let router = null;
let fmt = null;
let openModal = null;
let app = null; // ctx

let rootEl = null;
let styleEl = null;
let unsubscribe = null;
let iso = '';

/* ---------- small helpers ---------- */

function icon(id, className = 'i') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${id}`);
  svg.append(use);
  return svg;
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function monthLabel(isoDate) {
  const date = store.isoToDate(isoDate);
  return date ? `${MONTHS[date.getMonth()]} ${date.getFullYear()}` : '—';
}

function shortDate(isoDate) {
  return store.formatDate(isoDate).replace(/\s*\d{4}$/, '').trim();
}

function subjectName(key) {
  const subject = store.subject(key);
  return subject ? subject.name : String(key || '');
}

function subjectBook(key) {
  const subject = store.subject(key);
  return subject && subject.book ? subject.book : '';
}

function startOfWeek(isoDate) {
  const date = store.isoToDate(isoDate);
  return store.addDays(isoDate, -(date ? date.getDay() : 0));
}

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  styleEl = document.createElement('style');
  styleEl.id = STYLE_ID;
  styleEl.textContent = CSS;
  document.head.append(styleEl);
}

function initialISO() {
  const raw = String(location.hash || '');
  const index = raw.indexOf('?');
  if (index >= 0) {
    const value = new URLSearchParams(raw.slice(index + 1)).get('date') || '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  }
  return store.todayISO();
}

function syncUrl() {
  if (!iso) return;
  const next = `#/today?date=${iso}`;
  if (location.hash === next) return;
  try {
    history.replaceState(null, '', next);
  } catch (err) {
    /* ملف محلي أو متصفح يمنع history — الحالة تبقى في الذاكرة */
  }
}

function selectDate(next) {
  if (!next) return;
  iso = next;
  syncUrl();
  render();
}

/* ---------- data helpers ---------- */

function overdueByEditor() {
  const today = store.todayISO();
  const map = new Map();
  store.days.forEach((day) => {
    if (day.date > today) return;
    const production = store.production(day.date);
    if (!production.needs_edit || production.edited) return;
    const name = String(production.editor || '').trim() || 'غير محدد';
    map.set(name, (map.get(name) || 0) + 1);
  });
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ar'));
}

function recentLessons(limit) {
  return store.lessons.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return SUBJECT_ORDER.indexOf(a.subject) - SUBJECT_ORDER.indexOf(b.subject);
  }).slice(0, limit);
}

function nearestLessons(isoDate) {
  let prev = null;
  let next = null;
  store.days.forEach((day) => {
    if (!day.lessons.length) return;
    if (day.date < isoDate && (!prev || day.date > prev.date)) prev = day;
    if (day.date > isoDate && (!next || day.date < next.date)) next = day;
  });
  return { prev, next };
}

function monthStats(isoDate) {
  const key = isoDate.slice(0, 7);
  const days = store.days.filter((day) => day.date.slice(0, 7) === key);
  const lessonDays = days.filter((day) => day.lessons.length);
  const lessons = days.reduce((sum, day) => sum + day.lessons.length, 0);
  const published = lessonDays.filter((day) => store.production(day.date).published).length;
  const today = store.todayISO();
  const weekStart = startOfWeek(isoDate);
  const weekEnd = store.addDays(weekStart, 6);
  const weekLessons = store.days
    .filter((day) => day.date >= weekStart && day.date <= weekEnd)
    .reduce((sum, day) => sum + day.lessons.length, 0);
  return {
    days,
    lessonDays,
    lessons,
    published,
    ratio: lessonDays.length ? Math.round((published / lessonDays.length) * 100) : 0,
    late: store.days.filter((day) => {
      const production = store.production(day.date);
      return production.needs_edit && !production.edited && day.date <= today;
    }).length,
    weekLessons,
    weekStart,
    weekEnd
  };
}

/* ---------- pieces ---------- */

function buildHero() {
  const day = store.dayView(iso);
  const today = store.todayISO();
  const hero = el('section', { class: 'hero' });

  const main = el('div', { class: 'hero__main' });
  const eyebrow = el('p', { class: 'eyebrow' });
  eyebrow.append(icon('i-today'), 'دروس الفجر · جامع الشيخ عبد الكريم الرفاعي');
  main.append(eyebrow);
  main.append(el('h1', { class: 'hero__date' }, store.formatDate(iso)));

  const meta = el('div', { class: 'hero__meta' });
  meta.append(el('span', { class: 'chip' }, store.weekday(iso)));
  if (day) {
    if (day.day_no !== null && day.day_no !== undefined) {
      meta.append(el('span', { class: 'badge badge--muted' }, `اليوم ${fmt(day.day_no)}`));
    }
    if (day.lessons.length) meta.append(el('span', { class: 'badge' }, `${fmt(day.lessons.length)} دروس`));
  }
  const hasLesson = !day || !day.production || day.production.has_lesson !== false;
  meta.append(hasLesson
    ? el('span', { class: 'badge' }, 'يوجد درس')
    : el('span', { class: 'badge badge--muted' }, 'لا يوجد درس'));
  if (iso === today) meta.append(el('span', { class: 'badge badge--gold' }, 'اليوم الحالي'));
  main.append(meta);
  hero.append(main);

  const tools = el('div', { class: 'hero__tools' });
  const actions = el('div', { class: 'hero__actions' });

  const editDay = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
  editDay.append(icon('i-edit'), 'تعديل اليوم');
  editDay.addEventListener('click', () => openDayForm(iso));

  actions.append(editDay);
  tools.append(actions);

  const nav = el('div', { class: 'hero__nav' });

  const first = store.meta.date_min || (store.days[0] && store.days[0].date) || '';
  const prev = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'السابق');
  prev.disabled = Boolean(first) && iso <= first;
  prev.setAttribute('aria-label', 'اليوم السابق');
  prev.addEventListener('click', () => selectDate(store.addDays(iso, -1)));

  const current = el('button', { class: 'btn btn-primary btn-sm', type: 'button' }, 'اليوم');
  current.disabled = iso === today;
  current.addEventListener('click', () => selectDate(today));

  const next = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'التالي');
  next.disabled = iso >= today;
  next.setAttribute('aria-label', 'اليوم التالي');
  next.addEventListener('click', () => selectDate(store.addDays(iso, 1)));

  nav.append(prev, current, next);

  const field = el('label', { class: 'hero__datefield' });
  field.append(el('span', null, 'اختيار تاريخ'));
  const input = el('input', { class: 'input', type: 'date', max: today, value: iso });
  input.setAttribute('aria-label', 'اختيار تاريخ');
  input.addEventListener('change', () => {
    const value = input.value;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value) && value <= today) selectDate(value);
    else input.value = iso;
  });
  field.append(input);

  tools.append(nav, field);
  hero.append(tools);
  return hero;
}

function buildKpis() {
  const stats = monthStats(iso);
  const strip = el('div', { class: 'kpis' });
  const items = [
    { value: fmt(stats.lessons), label: 'عدد الدروس', hint: monthLabel(iso) },
    {
      value: `${fmt(stats.ratio)}٪`,
      label: 'نسبة النشر',
      hint: `${fmt(stats.published)} من ${fmt(stats.lessonDays.length)} يومًا`,
      tone: stats.ratio >= 70 ? 'ok' : ''
    },
    {
      value: fmt(stats.late),
      label: 'أيام متأخرة',
      hint: 'بحاجة إلى مونتاج',
      tone: stats.late ? 'late' : 'ok'
    },
    {
      value: fmt(stats.weekLessons),
      label: 'دروس هذا الأسبوع',
      hint: `أسبوع ${shortDate(stats.weekStart)}`
    }
  ];
  items.forEach((item) => {
    const kpi = el('div', { class: `kpi${item.tone ? ` kpi--${item.tone}` : ''}` });
    kpi.append(el('strong', null, item.value), el('span', null, item.label), el('span', { class: 'kpi__hint' }, item.hint));
    strip.append(kpi);
  });
  return strip;
}

function prodChips(production) {
  const row = el('div', { class: 'lesson__prod' });
  PRODUCTION_CHIPS.forEach(([key, label]) => {
    const on = Boolean(production[key]);
    const chip = el('span', { class: `prod-chip${on ? ' is-on' : ''}` });
    chip.append(el('span', { class: 'prod-chip__dot' }), label);
    row.append(chip);
  });
  return row;
}

function buildLesson(day, lesson) {
  const subject = store.subject(lesson.subject);
  const production = store.production(day.date);
  const topic = String(lesson.topic || '').trim();
  const card = el('article', { class: `lesson s-${lesson.subject}` });

  const top = el('div', { class: 'lesson__top' });
  top.append(el('span', { class: 'lesson__subject' }, subjectName(lesson.subject)));
  top.append(el('span', { class: 'lesson__no' }, `الدرس ${fmt(lesson.no)}`));
  card.append(top);

  card.append(el('h3', { class: `lesson__title${topic ? '' : ' is-empty'}` }, topic || 'بدون عنوان'));

  const meta = el('div', { class: 'lesson__meta' });
  const book = lesson.book || (subject ? subject.book : '');
  if (book) {
    const row = el('span');
    row.append(icon('i-file'), book);
    meta.append(row);
  }
  if (lesson.reciter) {
    const row = el('span');
    row.append(icon('i-media'), lesson.reciter);
    meta.append(row);
  }
  if (lesson.no_sheet !== lesson.no) {
    const row = el('span');
    row.append(icon('i-edit'), `رقم الجدول ${fmt(lesson.no_sheet)}`);
    meta.append(row);
  }
  if (lesson.url) {
    const link = el('a', {
      class: 'lesson__url',
      href: lesson.url,
      target: '_blank',
      rel: 'noopener noreferrer'
    });
    link.append(icon('i-link'), 'منشور تلغرام');
    meta.append(link);
  } else {
    meta.append(el('span', null, 'لا يوجد رابط'));
  }
  card.append(meta);

  const foot = el('div', { class: 'lesson__foot' });
  foot.append(prodChips(production), el('div', { class: 'spacer' }));

  const actions = el('div', { class: 'lesson__actions' });
  const thumbs = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
  thumbs.append(icon('i-thumbs'), 'الصورة المصغرة');
  thumbs.addEventListener('click', () => {
    router.go(`thumbs?date=${day.date}&subject=${lesson.subject}&no=${lesson.no}`);
  });
  const details = el('button', { class: 'btn btn-sm', type: 'button' });
  details.append(icon('i-info'), 'تفاصيل');
  details.addEventListener('click', () => openDetails(day, lesson));

  const edit = el('button', {
    class: 'icon-btn lesson__icon',
    type: 'button',
    title: 'تعديل الدرس',
    'aria-label': 'تعديل الدرس'
  });
  edit.append(icon('i-edit'));
  edit.addEventListener('click', () => openLessonForm(day.date, lesson));

  const remove = el('button', {
    class: 'icon-btn lesson__icon lesson__icon--danger',
    type: 'button',
    title: 'حذف الدرس',
    'aria-label': 'حذف الدرس'
  });
  remove.append(icon('i-trash'));
  remove.addEventListener('click', () => deleteLessonRow(lesson));

  actions.append(thumbs, details, edit);
  if (!lesson.projected) actions.append(remove);
  foot.append(actions);
  card.append(foot);
  return card;
}

function buildEmpty() {
  const day = store.dayView(iso);
  const weekday = store.weekday(iso);
  const note = store.note(iso);
  const wrap = el('div', { class: 'empty' });
  wrap.append(icon('i-calendar'));

  const weekend = weekday === 'الجمعة' || weekday === 'السبت';
  wrap.append(el('h3', null, day ? 'توقف دروس هذا اليوم' : 'لا يوجد درس في هذا اليوم'));
  wrap.append(el('p', null, note
    || (weekend
      ? 'لا تُعقد دروس الفجر يومي الجمعة والسبت. اختر أقرب يوم متاح.'
      : 'لا توجد بيانات مسجّلة لهذا التاريخ. اختر يومًا آخر من التقويم.')));

  const { prev, next } = nearestLessons(iso);
  const links = el('div', { class: 'row' });
  if (prev) {
    const button = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
    button.append(icon('i-calendar'), `${prev.weekday} ${shortDate(prev.date)}`);
    button.addEventListener('click', () => selectDate(prev.date));
    links.append(button);
  }
  if (next) {
    const button = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
    button.append(icon('i-calendar'), `${next.weekday} ${shortDate(next.date)}`);
    button.addEventListener('click', () => selectDate(next.date));
    links.append(button);
  }
  if (links.children.length) wrap.append(links);
  return wrap;
}

function buildNoLesson() {
  const note = store.note(iso);
  const wrap = el('div', { class: 'empty' });
  wrap.append(icon('i-calendar'));
  wrap.append(el('h3', null, 'لا يوجد درس في هذا اليوم'));
  wrap.append(el('p', null, note || 'تُضاف الدروس تلقائيًا حسب قواعد السلسلة.'));
  return wrap;
}

function openLessonForm(date, lesson) {
  const editing = Boolean(lesson);
  const target = editing ? lesson.date || date : date;

  if (editing && lesson.projected) {
    openForm({
      ctx: app,
      title: 'عنوان الدرس القادم',
      subtitle: `${store.weekday(target)} · ${store.formatDate(target)} — ${subjectName(lesson.subject)} ${lesson.no}`,
      fields: [
        { name: 'topic', label: 'العنوان', type: 'textarea', rows: 3, placeholder: 'اكتب عنوان الدرس قبل وقوعه' }
      ],
      values: { topic: lesson.topic || '' },
      onSubmit: (data) => {
        const ok = store.setTitle(target, lesson.subject, data.topic);
        if (!ok) {
          if (app && typeof app.toast === 'function') app.toast('تعذّر حفظ العنوان', 'error');
          return false;
        }
        if (app && typeof app.toast === 'function') app.toast('تم حفظ عنوان الدرس القادم', 'ok');
        return true;
      }
    });
    return;
  }

  if (editing) {
    const book = lesson.book || subjectName(lesson.subject);
    openForm({
      ctx: app,
      title: 'تعديل بيانات الدرس',
      subtitle: `${subjectName(lesson.subject)} · الدرس ${lesson.no} · ${store.formatDate(target)} · ${book}`,
      fields: [
        { name: 'topic', label: 'العنوان', type: 'textarea', rows: 3, placeholder: 'موضوع الدرس' },
        { name: 'reciter', label: 'القارئ', type: 'text', placeholder: 'اسم القارئ' },
        { name: 'url', label: 'الرابط', type: 'url', placeholder: 'https://t.me/…' }
      ],
      values: { topic: lesson.topic || '', reciter: lesson.reciter || '', url: lesson.url || '' },
      submitLabel: 'حفظ التعديلات',
      onSubmit: (data) => {
        const saved = store.updateLesson(lesson.id, {
          topic: data.topic, reciter: data.reciter, url: data.url
        });
        if (!saved) {
          if (app && typeof app.toast === 'function') app.toast('تعذّر حفظ التعديلات', 'error');
          return false;
        }
        if (app && typeof app.toast === 'function') app.toast('تم تحديث الدرس', 'ok');
        return true;
      }
    });
    return;
  }

  openForm({
    ctx: app,
    title: editing ? 'تعديل الدرس' : 'إضافة درس',
    subtitle: `${store.weekday(target)} · ${store.formatDate(target)}`,
    fields: [
      {
        name: 'subject',
        label: 'المادة',
        type: 'select',
        required: true,
        options: store.subjects.map((subject) => ({ value: subject.key, label: subject.name }))
      },
      { name: 'no', label: 'رقم الدرس', type: 'number', required: true, min: 1, max: 999, step: 1 },
      { name: 'date', label: 'التاريخ', type: 'date', required: true, help: 'تاريخ الدرس داخل الجدول.' },
      { name: 'book', label: 'الكتاب', type: 'text', placeholder: 'اسم الكتاب' },
      { name: 'topic', label: 'العنوان', type: 'textarea', rows: 3, placeholder: 'موضوع الدرس' },
      { name: 'reciter', label: 'القارئ', type: 'text', placeholder: 'اسم القارئ' },
      { name: 'url', label: 'الرابط', type: 'url', placeholder: 'https://t.me/…' }
    ],
    values: editing
      ? {
        subject: lesson.subject,
        no: lesson.no,
        date: target,
        book: lesson.book || '',
        topic: lesson.topic || '',
        reciter: lesson.reciter || '',
        url: lesson.url || ''
      }
      : { subject: '', no: '', date: target, book: '', topic: '', reciter: '', url: '' },
    submitLabel: editing ? 'حفظ التعديلات' : 'إضافة الدرس',
    onSubmit: (data) => {
      const payload = {
        subject: data.subject,
        no: data.no,
        date: data.date,
        book: data.book,
        topic: data.topic,
        reciter: data.reciter,
        url: data.url
      };
      const saved = editing ? store.updateLesson(lesson.id, payload) : store.addLesson(payload);
      if (!saved) {
        if (app && typeof app.toast === 'function') app.toast(editing ? 'تعذّر حفظ التعديلات' : 'تعذّر إضافة الدرس', 'error');
        return false;
      }
      if (!editing || saved.date !== lesson.date) store.updateProduction(saved.date, { has_lesson: true });
      if (app && typeof app.toast === 'function') app.toast(editing ? 'تم تحديث الدرس' : 'تمت إضافة الدرس', 'ok');
      selectDate(saved.date);
      return true;
    }
  });
}

async function deleteLessonRow(lesson) {
  const ok = await confirmDelete({
    ctx: app,
    title: 'حذف الدرس',
    message: 'سيُحذف هذا الدرس من هذا اليوم.',
    detail: `${subjectName(lesson.subject)} · الدرس ${fmt(lesson.no)}`,
    onConfirm: () => { store.deleteLesson(lesson.id); }
  });
  if (!ok) return;
  toastUndo(app, 'تم حذف الدرس', () => { store.undo(); });
}

function openDayForm(date) {
  const day = store.getDay(date);
  const production = store.production(date);

  openForm({
    ctx: app,
    title: 'تعديل اليوم',
    subtitle: `${store.weekday(date)} · ${store.formatDate(date)}`,
    fields: [
      { name: 'note', label: 'ملاحظات اليوم', type: 'textarea', rows: 3 },
      { name: 'day_no', label: 'رقم اليوم', type: 'number', min: 1, max: 999, step: 1 },
      {
        name: 'weekday',
        label: 'اليوم',
        type: 'select',
        options: WEEKDAYS.map((name) => ({ value: name, label: name }))
      },
      { name: 'has_lesson', label: 'يوجد درس', type: 'switch' }
    ],
    values: {
      note: day ? day.note || '' : '',
      day_no: day ? day.day_no : '',
      weekday: day ? day.weekday : store.weekday(date),
      has_lesson: production.has_lesson
    },
    submitLabel: 'حفظ التعديلات',
    onSubmit: (data) => {
      const patch = {
        note: data.note,
        weekday: String(data.weekday || '').trim() || store.weekday(date),
        day_no: data.day_no
      };
      const saved = day ? store.updateDay(date, patch) : store.addDay({ date, ...patch });
      if (!saved) {
        if (app && typeof app.toast === 'function') app.toast('تعذّر تحديث اليوم', 'error');
        return false;
      }
      store.updateProduction(date, { has_lesson: Boolean(data.has_lesson) });
      if (app && typeof app.toast === 'function') app.toast('تم تحديث اليوم', 'ok');
      return true;
    }
  });
}

function buildOverdueCard() {
  const rows = overdueByEditor();
  const total = rows.reduce((sum, row) => sum + row[1], 0);
  const card = el('section', { class: 'card side-card' });

  const head = el('div', { class: 'card__head' });
  head.append(el('h2', null, 'متأخرات المونتاج'));
  head.append(el('span', { class: `badge${total ? ' badge--danger' : ''}` }, fmt(total)));
  card.append(head);
  card.append(el('p', { class: 'side-card__sub muted' }, 'حسب المونتير — الأيام الماضية'));

  if (!rows.length) {
    card.append(el('p', { class: 'muted small' }, 'لا توجد أيام متأخرة حاليًا.'));
    return card;
  }

  const table = el('table', { class: 'side-table' });
  const thead = el('thead');
  const headRow = el('tr');
  headRow.append(el('th', null, 'المونتير'), el('th', { class: 'num' }, 'أيام'));
  thead.append(headRow);
  const tbody = el('tbody');
  rows.forEach(([name, count]) => {
    const row = el('tr');
    const nameCell = el('td');
    if (name === 'غير محدد') {
      nameCell.append(el('span', { class: 'muted' }, name));
    } else {
      const button = el('button', { class: 'link-btn', type: 'button', title: `عرض متأخرات ${name}` }, name);
      button.addEventListener('click', () => {
        router.go(`production?editor=${encodeURIComponent(name)}`);
      });
      nameCell.append(button);
    }
    row.append(nameCell, el('td', { class: 'num' }, fmt(count)));
    tbody.append(row);
  });
  table.append(thead, tbody);
  card.append(table);
  return card;
}

function buildRecentCard() {
  const card = el('section', { class: 'card side-card' });
  const head = el('div', { class: 'card__head' });
  head.append(el('h2', null, 'آخر الدروس'));
  const all = el('a', { class: 'btn btn-ghost btn-sm', href: '#/lessons' }, 'الكل');
  head.append(all);
  card.append(head);

  const items = recentLessons(6);
  if (!items.length) {
    card.append(el('p', { class: 'muted small' }, 'لا توجد دروس مسجّلة بعد.'));
    return card;
  }

  const list = el('ul', { class: 'recent' });
  items.forEach((lesson) => {
    const item = el('li');
    const button = el('button', { class: 'recent__item', type: 'button' });
    button.append(el('span', { class: `recent__mark s-${lesson.subject}` }));
    const body = el('span', { class: 'recent__body' });
    const topic = String(lesson.topic || '').trim();
    body.append(el('span', { class: 'recent__title' }, topic || 'بدون عنوان'));
    body.append(el('span', { class: 'recent__meta' }, `${shortDate(lesson.date)} · ${subjectName(lesson.subject)}`));
    button.append(body);
    button.addEventListener('click', () => selectDate(lesson.date));
    item.append(button);
    list.append(item);
  });
  card.append(list);
  return card;
}

function detailRow(list, term, value) {
  list.append(el('dt', null, term));
  list.append(el('dd', null, value === null || value === undefined || value === '' ? '—' : value));
}

function openDetails(day, lesson) {
  const subject = store.subject(lesson.subject);
  const production = store.production(day.date);
  const body = el('div', { class: 'v-today detail' });

  const topic = String(lesson.topic || '').trim();
  body.append(el('h3', { class: `detail__topic${topic ? '' : ' is-empty'}` }, topic || 'بدون عنوان'));

  const badges = el('div', { class: 'detail__badges' });
  badges.append(el('span', { class: 'badge' }, subjectName(lesson.subject)));
  badges.append(el('span', { class: 'badge badge--muted' }, `الدرس ${fmt(lesson.no)}`));
  if (production.published) badges.append(el('span', { class: 'badge' }, 'تم النشر'));
  else if (production.uploaded) badges.append(el('span', { class: 'badge badge--gold' }, 'تم الرفع'));
  else if (production.edited) badges.append(el('span', { class: 'badge badge--gold' }, 'تم المونتاج'));
  else badges.append(el('span', { class: 'badge badge--danger' }, 'بانتظار المونتاج'));
  body.append(badges);

  const list = el('dl', { class: 'detail__list' });
  detailRow(list, 'التاريخ', `${store.weekday(day.date)} · ${store.formatDate(day.date)}`);
  detailRow(list, 'رقم اليوم', fmt(day.day_no));
  detailRow(list, 'رقم الدرس', fmt(lesson.no));
  detailRow(list, 'رقم الجدول', fmt(lesson.no_sheet));
  detailRow(list, 'الكتاب', lesson.book || (subject ? subject.book : ''));
  detailRow(list, 'القارئ', lesson.reciter || 'غير محدد');
  detailRow(list, 'مثبت في الجدول', lesson.in_sheet ? 'نعم' : 'لا');
  detailRow(list, 'مُصحّح', lesson.corrected ? 'نعم' : 'لا');
  detailRow(list, 'المونتير', production.editor || 'غير محدد');
  detailRow(list, 'الناشر', production.publisher || 'غير محدد');
  detailRow(list, 'مكان الأرشفة', production.archive_location || '—');
  if (store.note(day.date)) detailRow(list, 'ملاحظة اليوم', store.note(day.date));
  if (lesson.url) {
    const link = el('a', { href: lesson.url, target: '_blank', rel: 'noopener noreferrer' }, 'فتح المنشور');
    detailRow(list, 'منشور تلغرام', link);
  } else {
    detailRow(list, 'منشور تلغرام', '—');
  }
  body.append(list);

  const status = el('section', { class: 'detail__section' });
  status.append(el('h3', null, 'حالة الإنتاج'));
  status.append(prodChips(production));
  body.append(status);

  openModal({
    title: subjectName(lesson.subject),
    body,
    actions: [
      { label: 'إغلاق', kind: 'ghost' },
      {
        label: 'الصورة المصغرة',
        kind: 'primary',
        onClick: () => router.go(`thumbs?date=${day.date}&subject=${lesson.subject}&no=${lesson.no}`)
      }
    ]
  });
}

function errorCard() {
  const card = el('div', { class: 'card problem-card' });
  const mark = el('span', { class: 'problem-card__icon', 'aria-hidden': 'true' });
  mark.append(icon('i-warn'));
  card.append(mark);
  card.append(el('h2', { class: 'section-title' }, 'البيانات غير متاحة'));
  card.append(el('p', { class: 'muted' },
    store.error ? String(store.error.message || store.error) : 'تعذّر تحميل ملف البيانات. أعد المحاولة بعد قليل.'));
  const retry = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'إعادة المحاولة');
  retry.addEventListener('click', () => location.reload());
  card.append(el('div', { class: 'row' }, retry));
  return card;
}

/* ---------- screen ---------- */

function render() {
  if (!rootEl) return;
  rootEl.replaceChildren();
  if (!store.days.length) {
    rootEl.append(errorCard());
    return;
  }

  const day = store.dayView(iso);
  const hasLesson = !day || !day.production || day.production.has_lesson !== false;
  rootEl.append(buildHero());
  rootEl.append(buildKpis());

  const note = store.note(iso);
  if (note && day) {
    const noteCard = el('div', { class: 'day-note' });
    noteCard.append(icon('i-info'), note);
    rootEl.append(noteCard);
  }

  const cols = el('div', { class: 'today-cols' });

  const main = el('section', { class: 'today-main' });
  const head = el('div', { class: 'today-head' });
  head.append(el('h2', { class: 'section-title' }, 'دروس اليوم'));
  if (hasLesson && day && day.lessons.length) {
    head.append(el('span', { class: 'muted small' }, `${fmt(day.lessons.length)} مواد`));
  }
  main.append(head);

  if (hasLesson && day && day.lessons.length) {
    day.lessons.forEach((lesson) => main.append(buildLesson(day, lesson)));
  } else if (!hasLesson) {
    main.append(buildNoLesson());
  } else {
    main.append(buildEmpty());
  }

  const side = el('aside', { class: 'today-side' });
  side.append(buildOverdueCard(), buildRecentCard());

  cols.append(main, side);
  rootEl.append(cols);
}

export default {
  id: 'today',
  title: 'اليوم',
  icon: 'i-today',

  mount(root, ctx) {
    app = ctx;
    store = ctx.store;
    el = ctx.el;
    router = ctx.router;
    fmt = ctx.fmt;
    openModal = ctx.openModal;

    rootEl = root;
    root.classList.add('v-today');
    ensureStyle();
    iso = store.days.length ? initialISO() : store.todayISO();
    syncUrl();

    if (store.days.length) unsubscribe = store.subscribe(render);
    render();
  },

  unmount() {
    if (typeof unsubscribe === 'function') unsubscribe();
    unsubscribe = null;
    app = null;
    if (styleEl && styleEl.isConnected) styleEl.remove();
    styleEl = null;
    if (rootEl) rootEl.classList.remove('v-today');
    rootEl = null;
    iso = '';
  }
};
