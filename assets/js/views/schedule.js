/* دروس الفجر — views/schedule.js
   شاشة «الجدول»: تقويم شهري (شبكة أو جدول) مع فلاتر اليوم والمادة والبحث،
   ولوحة تفاصيل اليوم المحدد، وإنشاء/تعديل/حذف الأيام والدروس. */

import { openForm, confirmDelete, toastUndo } from '../forms.js';

const STYLE_ID = 'v-schedule-style';

const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const SUBJECTS = [
  ['tafsir', 'التفسير'],
  ['hadith', 'الحديث'],
  ['fikh', 'الفقه'],
  ['term', 'مصطلح الحديث'],
  ['sufi', 'التصوف'],
  ['nahw', 'النحو'],
  ['usul', 'أصول الفقه']
];
const TABLE_SUBJECTS = [
  { keys: ['tafsir'], label: 'التفسير' },
  { keys: ['hadith'], label: 'الحديث' },
  { keys: ['fikh'], label: 'الفقه' },
  { keys: ['term', 'usul'], label: 'المصطلح أو الأصول' },
  { keys: ['sufi'], label: 'التصوف' },
  { keys: ['nahw'], label: 'النحو' }
];

const CSS = `
.v-schedule { display: block; }
.v-schedule .s-tafsir { --accent: #2E7D6E; --accent-soft: #E6F0EC; --accent-ink: #1F5A4F; }
.v-schedule .s-hadith { --accent: #2F6F73; --accent-soft: #E5EFF0; --accent-ink: #235357; }
.v-schedule .s-fikh { --accent: #9A7B33; --accent-soft: #F3E9D2; --accent-ink: #6F571F; }
.v-schedule .s-term { --accent: #5B6E4A; --accent-soft: #EBEFE5; --accent-ink: #445236; }
.v-schedule .s-sufi { --accent: #8C5A7A; --accent-soft: #F1E7EE; --accent-ink: #6A4059; }
.v-schedule .s-nahw { --accent: #35618F; --accent-soft: #E7EDF5; --accent-ink: #27496B; }
.v-schedule .s-usul { --accent: #A9553F; --accent-soft: #F6E6E0; --accent-ink: #7C3D2D; }

.v-schedule .sched-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 2px 2px 16px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 14px;
}
.v-schedule .sched-head__main { min-width: 0; }
.v-schedule .eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  color: var(--gold-deep);
}
.v-schedule .eyebrow .i { width: 16px; height: 16px; }
.v-schedule .sched-head h1 {
  margin-top: 2px;
  font-size: clamp(1.7rem, 3.2vw, 2.3rem);
  color: var(--green-ink);
  line-height: 1.25;
}
.v-schedule .sched-head__hint { margin-top: 4px; font-size: 12.5px; }
.v-schedule .sched-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.v-schedule .month-nav { display: flex; align-items: center; gap: 6px; }
.v-schedule .month-nav .input { width: 148px; min-height: 38px; font-size: 14px; }

.v-schedule .sched-filters { gap: 12px; align-items: flex-end; }
.v-schedule .filter { display: flex; flex-direction: column; gap: 4px; min-width: 132px; }
.v-schedule .filter > span { font-size: 11.5px; color: var(--muted); }
.v-schedule .filter .input,
.v-schedule .filter .select { min-height: 38px; font-size: 14px; }
.v-schedule .filter--search { flex: 1 1 220px; min-width: 0; }
.v-schedule .sched-counts {
  display: flex;
  align-items: baseline;
  gap: 16px;
  margin-inline-start: auto;
  padding-bottom: 6px;
}

.v-schedule .sched-body {
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  grid-template-areas: "panel cal";
  gap: 16px;
  align-items: start;
}
.v-schedule .cal-panel { grid-area: cal; min-width: 0; }
.v-schedule .day-panel { grid-area: panel; min-width: 0; }

.v-schedule .cal-card { padding: 14px; }
.v-schedule .cal-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
.v-schedule .legend { display: flex; flex-wrap: wrap; gap: 10px; font-size: 11px; color: var(--muted); }
.v-schedule .legend span { display: inline-flex; align-items: center; gap: 5px; }
.v-schedule .cal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
.v-schedule .cal__dow {
  padding: 5px 0;
  text-align: center;
  font-size: 11.5px;
  color: var(--muted);
}
.v-schedule .cal__dow.is-off { color: var(--muted-2); }
.v-schedule .cal__blank {
  min-height: 92px;
  border: 1px dashed rgba(0, 104, 67, .08);
  border-radius: 10px;
}
.v-schedule .cal__cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-height: 92px;
  padding: 6px 7px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  text-align: start;
  overflow: hidden;
  transition: background-color .15s ease, border-color .15s ease;
}
.v-schedule button.cal__cell { cursor: pointer; }
.v-schedule .cal__cell:hover { border-color: var(--line-strong); background: var(--cream-2); }
.v-schedule .cal__cell.is-selected {
  border-color: var(--green);
  background: var(--green-tint);
  box-shadow: 0 0 0 1px rgba(0, 126, 83, .18);
}
.v-schedule .cal__cell.is-today {
  border-color: var(--gold);
  box-shadow: inset 0 0 0 1px var(--gold);
}
.v-schedule .cal__cell.is-muted {
  background: var(--cream-2);
  border-style: dashed;
  border-color: rgba(0, 104, 67, .1);
  color: var(--muted-2);
}
.v-schedule .cal__cell.is-dim { opacity: .45; }
.v-schedule .cal__top { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; }
.v-schedule .cal__num {
  font-family: var(--font-display);
  font-size: 17px;
  line-height: 1.2;
  color: var(--green-ink);
  font-variant-numeric: tabular-nums;
}
.v-schedule .cal__cell.is-muted .cal__num { color: var(--muted-2); }
.v-schedule .cal__serial {
  font-size: 9.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.v-schedule .cal__dots { display: flex; flex-wrap: wrap; gap: 3px; }
.v-schedule .cal__dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 6px;
  background: var(--accent-soft, var(--cream));
  color: var(--accent-ink, var(--green-ink));
  font-size: 10px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.v-schedule .cal__more { align-self: center; font-size: 9.5px; color: var(--muted); }
.v-schedule .cal__off { font-size: 9.5px; color: var(--muted-2); }
.v-schedule .cal__foot { display: flex; align-items: center; gap: 4px; margin-top: auto; }

.v-schedule .prod-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(111, 118, 110, .35);
  flex: none;
}
.v-schedule .prod-dot--ok { background: var(--green); }
.v-schedule .prod-dot--warn { background: var(--gold-deep); }
.v-schedule .prod-dot--late { background: var(--danger); }

.v-schedule .day-panel { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.v-schedule .day-panel__weekday { font-size: 12px; color: var(--gold-deep); }
.v-schedule .day-panel h2 {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 400;
  color: var(--green-ink);
  line-height: 1.35;
}
.v-schedule .day-panel__meta { gap: 6px; }
.v-schedule .day-panel__note {
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--gold-soft);
  color: #6F571F;
  font-size: 12.5px;
  line-height: 1.6;
}
.v-schedule .day-panel__lessons { display: flex; flex-direction: column; border-top: 1px solid var(--line); }
.v-schedule .drow { display: flex; align-items: flex-start; gap: 9px; padding: 9px 0; border-bottom: 1px solid var(--line); }
.v-schedule .drow__no {
  display: grid;
  place-items: center;
  align-self: flex-start;
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  border-radius: 8px;
  background: var(--accent-soft, var(--cream));
  color: var(--accent-ink, var(--green-ink));
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
}
.v-schedule .drow__body { display: flex; flex: 1 1 auto; flex-direction: column; gap: 1px; min-width: 0; }
.v-schedule .drow__subject { font-size: 10.5px; color: var(--accent-ink, var(--muted)); }
.v-schedule .drow__topic { font-size: 13.5px; line-height: 1.5; color: var(--ink); }
.v-schedule .drow__topic.is-empty { color: var(--muted-2); }
.v-schedule .drow__meta { font-size: 11px; color: var(--muted); line-height: 1.6; overflow-wrap: anywhere; }
.v-schedule .day-panel__prod h3 {
  margin-bottom: 6px;
  font-family: var(--font-text);
  font-size: 13px;
  color: var(--muted);
}
.v-schedule .day-panel__prod .row { gap: 5px; }
.v-schedule .day-panel__actions { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 2px; }
.v-schedule .day-panel__actions .btn { flex: 1; }
.v-schedule .day-panel__crud { display: flex; flex-wrap: wrap; gap: 6px; }
.v-schedule .day-panel__crud .btn { flex: 1 1 auto; }
.v-schedule .day-panel__crud .day-panel__delete { color: var(--danger); }
.v-schedule .day-panel__crud .day-panel__delete:hover {
  border-color: var(--danger);
  background: var(--danger-tint);
}
.v-schedule .drow__acts { display: flex; flex: none; gap: 4px; }
.v-schedule .drow__btn {
  width: 28px;
  height: 28px;
  min-height: 28px;
  border-radius: 8px;
}
.v-schedule .drow__btn .i { width: 15px; height: 15px; }
.v-schedule .drow__btn.is-danger { color: var(--danger); }
.v-schedule .day-panel__empty p { margin-bottom: 8px; }
.v-schedule .sched-add { min-height: 38px; }
.v-schedule .day-panel__empty { padding: 18px 0; text-align: center; color: var(--muted); font-size: 13px; }

.v-schedule .sched-table { font-size: 13.5px; }
.v-schedule .sched-table th { white-space: nowrap; }
.v-schedule .sched-table td { white-space: nowrap; }
.v-schedule .sched-table td.note-cell { min-width: 160px; max-width: 280px; white-space: normal; }
.v-schedule .sched-table tbody tr { cursor: pointer; }
.v-schedule .sched-table tbody tr.is-selected td { background: var(--green-tint); }
.v-schedule .sched-table tbody tr.is-today td { box-shadow: inset 0 2px 0 var(--gold); }
.v-schedule .cell-date {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--green-deep);
  font: inherit;
  text-align: start;
}
.v-schedule .cell-date:hover { text-decoration: underline; }
.v-schedule .num { font-variant-numeric: tabular-nums; }

.v-schedule .sched-empty { margin-top: 4px; }

@media (min-width: 1100px) {
  .v-schedule .day-panel { position: sticky; top: 18px; }
}
@media (max-width: 1099.98px) {
  .v-schedule .sched-body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "cal" "panel";
  }
}
@media (max-width: 639.98px) {
  .v-schedule .sched-tools { width: 100%; align-items: stretch; }
  .v-schedule .month-nav { flex: 1 1 100%; }
  .v-schedule .month-nav .input { flex: 1; width: auto; }
  .v-schedule .sched-filters { gap: 10px; }
  .v-schedule .filter { flex: 1 1 132px; }
  .v-schedule .filter--search { flex-basis: 100%; }
  .v-schedule .sched-counts { margin-inline-start: 0; padding-bottom: 0; }
  .v-schedule .cal { gap: 4px; }
  .v-schedule .cal__blank,
  .v-schedule .cal__cell { min-height: 66px; }
  .v-schedule .cal__cell { padding: 4px; gap: 3px; }
  .v-schedule .cal__num { font-size: 13.5px; }
  .v-schedule .cal__serial { display: none; }
  .v-schedule .cal__dot { min-width: 15px; height: 15px; padding: 0 3px; font-size: 9px; }
  .v-schedule .cal__dow { padding: 3px 0; font-size: 9.5px; }
  .v-schedule .sched-table td { white-space: normal; }
  .v-schedule .sched-table td.note-cell { max-width: none; }
  .v-schedule .day-panel__actions .btn { flex: 1 1 100%; }
  .v-schedule .day-panel__crud .btn { flex: 1 1 100%; }
}
`;

let store = null;
let el = null;
let router = null;
let fmt = null;
let app = null; // ctx

let rootEl = null;
let styleEl = null;
let unsubscribe = null;
let searchWrite = null;

let state = { date: '', month: '', view: 'grid', dow: '', subject: '', q: '' };
let bodyEl = null;
let countsActive = null;
let countsLessons = null;

/* ---------- helpers ---------- */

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

function monthLabel(month) {
  const [year, index] = String(month).split('-').map(Number);
  if (!year || !index) return '—';
  return `${MONTHS[index - 1]} ${year}`;
}

function shiftMonth(month, delta) {
  const [year, index] = String(month).split('-').map(Number);
  const date = new Date(year, index - 1 + delta, 1);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

function normalizeMonth(month) {
  if (!/^\d{4}-\d{2}$/.test(String(month))) return store.todayISO().slice(0, 7);
  const [year, index] = month.split('-').map(Number);
  if (index < 1 || index > 12 || year < 2000 || year > 2100) return store.todayISO().slice(0, 7);
  return month;
}

function normalizeArabic(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ؤئ]/g, (m) => (m === 'ؤ' ? 'و' : 'ي'))
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function subjectName(key) {
  const subject = store.subject(key);
  return subject ? subject.name : String(key || '');
}

function subjectBook(key) {
  const subject = store.subject(key);
  return subject && subject.book ? subject.book : '';
}

/* ---------- نماذج الإنشاء والتعديل ---------- */

function knownBooks() {
  const books = new Set();
  store.subjects.forEach((subject) => {
    if (subject.book) books.add(String(subject.book).trim());
  });
  store.lessons.forEach((lesson) => {
    const book = String(lesson.book || '').trim();
    if (book) books.add(book);
  });
  return [...books].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ar'));
}

function knownReciters() {
  const reciters = new Set();
  store.lessons.forEach((lesson) => {
    const reciter = String(lesson.reciter || '').trim();
    if (reciter) reciters.add(reciter);
  });
  return [...reciters].sort((a, b) => a.localeCompare(b, 'ar'));
}

function nextDayNo() {
  let max = 0;
  store.days.forEach((day) => {
    const value = Number(day.day_no);
    if (Number.isFinite(value) && value > max) max = value;
  });
  return max + 1;
}

function freeSubject(isoDate) {
  const day = store.getDay(isoDate);
  const used = new Set(day ? day.lessons.map((lesson) => lesson.subject) : []);
  const free = store.subjects.find((subject) => !used.has(subject.key));
  return free ? free.key : '';
}

/* forms.js لا يعيد عناصر التحكّم، فنربط «التاريخ ← اليوم» من الورقة المفتوحة. */
function wireDayForm() {
  const sheets = document.querySelectorAll('.modal.form-sheet');
  const sheet = sheets.length ? sheets[sheets.length - 1] : null;
  if (!sheet) return;
  const dateInput = sheet.querySelector('input[name="date"]');
  const weekday = sheet.querySelector('select[name="weekday"]');
  if (!dateInput || !weekday) return;
  const sync = () => {
    const iso = String(dateInput.value || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
    const name = store.weekday(iso);
    if (name) weekday.value = name;
  };
  dateInput.addEventListener('input', sync);
  dateInput.addEventListener('change', sync);
  if (dateInput.value) sync();
}

function saveLesson(date, lesson, data) {
  const payload = {
    subject: data.subject,
    no: data.no,
    book: data.book,
    topic: data.topic,
    reciter: data.reciter,
    url: data.url
  };
  const saved = lesson ? store.updateLesson(lesson.id, payload) : store.addLesson({ ...payload, date });
  if (!saved) {
    app.toast(lesson ? 'تعذّر حفظ التعديلات' : 'تعذّر إضافة الدرس', 'error');
    return false;
  }
  const day = store.getDay(saved.date);
  const same = day
    ? day.lessons.filter((item) => item.subject === saved.subject && Number(item.no) === Number(saved.no))
    : [];
  if (same.length > 1) app.toast('يوجد أكثر من درس بنفس المادة والرقم في هذا اليوم', 'info');
  app.toast(lesson ? 'تم تحديث الدرس' : 'تمت إضافة الدرس', 'ok');
  return true;
}

function openLessonForm(date, lesson) {
  const editing = Boolean(lesson);
  if (lesson && lesson.projected) {
    openForm({
      ctx: app,
      title: 'عنوان الدرس القادم',
      subtitle: `${store.weekday(lesson.date || date)} · ${store.formatDate(lesson.date || date)} — ${subjectName(lesson.subject)} ${lesson.no}`,
      fields: [{ name: 'topic', label: 'العنوان', type: 'textarea', rows: 3, placeholder: 'اكتب عنوان الدرس قبل وقوعه' }],
      values: { topic: lesson.topic || '' },
      onSubmit: (data) => {
        const ok = store.setTitle(lesson.date || date, lesson.subject, data.topic);
        if (!ok) { app.toast('تعذّر حفظ العنوان', 'error'); return false; }
        app.toast('تم حفظ عنوان الدرس القادم', 'ok');
        return true;
      }
    });
    return;
  }
  if (editing) {
    const book = lesson.book || subjectBook(lesson.subject);
    openForm({
      ctx: app,
      title: 'تعديل بيانات الدرس',
      subtitle: `${subjectName(lesson.subject)} · الدرس ${lesson.no} · ${store.formatDate(lesson.date || date)} · ${book}`,
      fields: [
        { name: 'topic', label: 'العنوان', type: 'textarea', rows: 3, placeholder: 'موضوع الدرس' },
        { name: 'reciter', label: 'القارئ', type: 'text', datalist: knownReciters(), placeholder: 'اسم القارئ' },
        { name: 'url', label: 'الرابط', type: 'url', placeholder: 'https://t.me/…' }
      ],
      values: { topic: lesson.topic || '', reciter: lesson.reciter || '', url: lesson.url || '' },
      submitLabel: 'حفظ التعديلات',
      onSubmit: (data) => {
        const saved = store.updateLesson(lesson.id, {
          topic: data.topic, reciter: data.reciter, url: data.url
        });
        if (!saved) { app.toast('تعذّر حفظ التعديلات', 'error'); return false; }
        app.toast('تم تحديث الدرس', 'ok');
        return true;
      }
    });
    return;
  }
  openForm({
    ctx: app,
    title: editing ? 'تعديل الدرس' : 'إضافة درس',
    subtitle: `${store.weekday(date)} · ${store.formatDate(date)}`,
    fields: [
      {
        name: 'subject',
        label: 'المادة',
        type: 'select',
        required: true,
        options: store.subjects.map((subject) => ({ value: subject.key, label: subject.name }))
      },
      { name: 'no', label: 'رقم الدرس', type: 'number', required: true, min: 1, max: 999, step: 1 },
      { name: 'book', label: 'الكتاب', type: 'text', datalist: knownBooks(), placeholder: 'اسم الكتاب' },
      { name: 'topic', label: 'العنوان', type: 'textarea', rows: 3, placeholder: 'موضوع الدرس' },
      { name: 'reciter', label: 'القارئ', type: 'text', datalist: knownReciters(), placeholder: 'اسم القارئ' },
      { name: 'url', label: 'الرابط', type: 'url', placeholder: 'https://t.me/…' }
    ],
    values: editing
      ? {
        subject: lesson.subject,
        no: lesson.no,
        book: lesson.book || '',
        topic: lesson.topic || '',
        reciter: lesson.reciter || '',
        url: lesson.url || ''
      }
      : { subject: freeSubject(date), no: '', book: '', topic: '', reciter: '', url: '' },
    submitLabel: editing ? 'حفظ التعديلات' : 'إضافة الدرس',
    onSubmit: (data) => saveLesson(date, lesson, data)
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

function openDayForm(day) {
  const editing = Boolean(day);
  const values = editing
    ? {
      date: day.date,
      weekday: day.weekday,
      day_no: day.day_no,
      note: day.note || '',
      has_lesson: day.production ? day.production.has_lesson : store.production(day.date).has_lesson
    }
    : { date: '', weekday: '', day_no: nextDayNo(), note: '', has_lesson: true };

  openForm({
    ctx: app,
    title: editing ? 'تعديل اليوم' : 'إضافة يوم',
    subtitle: editing
      ? `${store.weekday(day.date)} · ${store.formatDate(day.date)}`
      : 'أنشئ يومًا جديدًا في الجدول.',
    fields: [
      {
        name: 'date',
        label: 'التاريخ',
        type: 'date',
        required: !editing,
        disabled: editing,
        help: editing ? 'لا يمكن تغيير تاريخ اليوم بعد إنشائه.' : 'اختر تاريخ اليوم الجديد.'
      },
      {
        name: 'weekday',
        label: 'اليوم',
        type: 'select',
        options: WEEKDAYS.map((name) => ({ value: name, label: name })),
        help: 'يُملأ تلقائيًا من التاريخ.'
      },
      { name: 'day_no', label: 'رقم اليوم', type: 'number', required: true, min: 1, max: 999, step: 1 },
      { name: 'note', label: 'ملاحظات', type: 'textarea', rows: 3 },
      { name: 'has_lesson', label: 'يوجد درس', type: 'switch' }
    ],
    values,
    submitLabel: editing ? 'حفظ التعديلات' : 'إضافة اليوم',
    onSubmit: (data) => {
      const iso = String(editing ? day.date : data.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
        app.toast('اختر تاريخًا صحيحًا', 'error');
        return false;
      }
      const weekdayName = String(data.weekday || '').trim() || store.weekday(iso);
      if (editing) {
        const updated = store.updateDay(iso, {
          weekday: weekdayName,
          day_no: data.day_no,
          note: data.note
        });
        if (!updated) {
          app.toast('تعذّر تحديث اليوم', 'error');
          return false;
        }
        store.updateProduction(iso, { has_lesson: Boolean(data.has_lesson) });
        app.toast('تم تحديث اليوم', 'ok');
        return true;
      }
      if (store.getDay(iso)) {
        app.toast('هذا اليوم موجود في الجدول مسبقًا', 'error');
        return false;
      }
      const created = store.addDay({
        date: iso,
        weekday: weekdayName,
        day_no: data.day_no,
        note: data.note
      });
      if (!created) {
        app.toast('تعذّر إنشاء اليوم', 'error');
        return false;
      }
      store.updateProduction(iso, { has_lesson: Boolean(data.has_lesson) });
      app.toast('تمت إضافة اليوم', 'ok');
      go({ ...state, month: iso.slice(0, 7), date: iso });
      return true;
    }
  });
  wireDayForm();
}

async function deleteDayRecord(day) {
  const count = day.lessons ? day.lessons.length : 0;
  const ok = await confirmDelete({
    ctx: app,
    title: 'حذف اليوم',
    message: count
      ? 'سيُحذف هذا اليوم مع كل دروسه من الجدول.'
      : 'سيُحذف هذا اليوم من الجدول.',
    detail: `${store.weekday(day.date)} · ${store.formatDate(day.date)}${count ? ` — ${fmt(count)} دروس` : ''}`,
    onConfirm: () => { store.deleteDay(day.date); }
  });
  if (!ok) return;
  toastUndo(app, 'تم حذف اليوم', () => { store.undo(); });
}

function hasFilters(current) {
  return Boolean(current && (current.dow !== '' || current.subject || current.q));
}

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  styleEl = document.createElement('style');
  styleEl.id = STYLE_ID;
  styleEl.textContent = CSS;
  document.head.append(styleEl);
}

/* ---------- state <-> url ---------- */

function readState() {
  const raw = String(location.hash || '');
  const index = raw.indexOf('?');
  const params = new URLSearchParams(index >= 0 ? raw.slice(index + 1) : '');
  const today = store.todayISO();
  const dateParam = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : '';
  const monthParam = /^\d{4}-\d{2}$/.test(params.get('month') || '') ? params.get('month') : '';
  const month = normalizeMonth(monthParam || (dateParam ? dateParam.slice(0, 7) : today.slice(0, 7)));
  const date = dateParam && dateParam.slice(0, 7) === month ? dateParam : '';
  const dow = /^[0-6]$/.test(params.get('dow') || '') ? params.get('dow') : '';
  const subjectParam = params.get('subject') || '';
  return {
    date,
    month,
    view: params.get('view') === 'table' ? 'table' : 'grid',
    dow,
    subject: store.subject(subjectParam) ? subjectParam : '',
    q: (params.get('q') || '').trim()
  };
}

function buildPath(current) {
  const params = new URLSearchParams();
  if (current.date) params.set('date', current.date);
  params.set('month', current.month);
  if (current.view === 'table') params.set('view', 'table');
  if (current.dow !== '') params.set('dow', current.dow);
  if (current.subject) params.set('subject', current.subject);
  if (current.q) params.set('q', current.q);
  return `schedule?${params.toString()}`;
}

function go(next) {
  const target = buildPath(next);
  if (`#/${target}` === location.hash) {
    state = next;
    render();
    return;
  }
  router.go(target);
}

/* ---------- data ---------- */

function tokenize(query) {
  return normalizeArabic(query).split(' ').filter(Boolean);
}

function lessonMatches(lesson, tokens) {
  if (!tokens.length) return true;
  const hay = normalizeArabic(`${lesson.topic || ''} ${lesson.book || ''}`);
  return tokens.every((token) => hay.includes(token));
}

function currentDays(current) {
  const tokens = tokenize(current.q);
  return store.days
    .map((day) => resolveDay(day.date, day))
    .filter((day) => day.date.slice(0, 7) === current.month)
    .filter((day) => {
      if (current.dow !== '') {
        const date = store.isoToDate(day.date);
        if (!date || String(date.getDay()) !== current.dow) return false;
      }
      if (current.subject && !day.lessons.some((lesson) => lesson.subject === current.subject)) return false;
      if (tokens.length && !day.lessons.some((lesson) => lessonMatches(lesson, tokens))) return false;
      return true;
    })
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

function pickSelection(preferred, days, month) {
  const dates = new Set(days.map((day) => day.date));
  if (preferred && preferred.slice(0, 7) === month && dates.has(preferred)) return preferred;
  const today = store.todayISO();
  if (today.slice(0, 7) === month && dates.has(today)) return today;
  const withLessons = days.find((day) => day.lessons.length);
  if (withLessons) return withLessons.date;
  return days.length ? days[0].date : '';
}

function monthTotals(monthDays) {
  const lessons = monthDays.reduce((sum, day) => sum + day.lessons.length, 0);
  return { lessons, active: monthDays.filter((day) => day.lessons.length).length };
}

function resolveDay(iso, day) {
  if (day && Array.isArray(day.lessons) && day.lessons.length) return day;
  if (iso > store.todayISO()) {
    const view = store.dayView(iso);
    if (view) return view;
  }
  return day;
}

function productionTone(day) {
  if (!day) return { tone: 'idle', label: 'لا بيانات' };
  const production = day.production || store.production(day.date);
  if (day.projected && production.has_lesson) return { tone: 'idle', label: 'قادم' };
  if (!production.has_lesson) return { tone: 'idle', label: 'لا يوجد درس' };
  if (!day.lessons.length) return { tone: 'idle', label: 'لا دروس' };
  if (production.published) return { tone: 'ok', label: 'تم النشر' };
  if (production.edited || production.uploaded) return { tone: 'warn', label: 'قيد الإنتاج' };
  return { tone: 'late', label: 'بانتظار المونتاج' };
}

function updateCounts(days) {
  if (!countsActive || !countsLessons) return;
  let active = 0;
  let lessons = 0;
  days.forEach((day) => {
    const list = state.subject ? day.lessons.filter((lesson) => lesson.subject === state.subject) : day.lessons;
    if (!list.length) return;
    active += 1;
    lessons += list.length;
  });
  countsActive.textContent = fmt(active);
  countsLessons.textContent = fmt(lessons);
}

/* ---------- header + toolbar ---------- */

function buildHead() {
  const monthDays = store.days
    .filter((day) => day.date.slice(0, 7) === state.month)
    .map((day) => resolveDay(day.date, day));
  const totals = monthTotals(monthDays);

  const head = el('header', { class: 'sched-head' });
  const main = el('div', { class: 'sched-head__main' });
  const eyebrow = el('p', { class: 'eyebrow' });
  eyebrow.append(icon('i-schedule'), 'جدول دروس الفجر');
  main.append(eyebrow);
  main.append(el('h1', null, monthLabel(state.month)));
  main.append(el('p', { class: 'sched-head__hint muted' },
    `${fmt(monthDays.length)} يومًا · ${fmt(totals.lessons)} درسًا · ${fmt(totals.active)} أيام نشطة`));
  head.append(main);

  const tools = el('div', { class: 'sched-tools' });

  const segmented = el('div', { class: 'segmented', role: 'group', 'aria-label': 'طريقة العرض' });
  [['grid', 'شبكة'], ['table', 'جدول']].forEach(([mode, label]) => {
    const active = state.view === mode;
    const button = el('button', {
      type: 'button',
      class: active ? 'is-active' : '',
      'aria-pressed': active ? 'true' : 'false'
    }, label);
    button.addEventListener('click', () => {
      if (state.view === mode) return;
      go({ ...state, view: mode });
    });
    segmented.append(button);
  });
  tools.append(segmented);

  const nav = el('div', { class: 'month-nav' });
  const prev = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'السابق');
  prev.setAttribute('aria-label', 'الشهر السابق');
  prev.addEventListener('click', () => go({ ...state, month: shiftMonth(state.month, -1), date: '' }));
  const current = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'الشهر الحالي');
  current.addEventListener('click', () => go({ ...state, month: store.todayISO().slice(0, 7), date: '' }));
  const next = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'التالي');
  next.setAttribute('aria-label', 'الشهر التالي');
  next.addEventListener('click', () => go({ ...state, month: shiftMonth(state.month, 1), date: '' }));

  const input = el('input', { class: 'input', type: 'month', value: state.month });
  input.setAttribute('aria-label', 'اختيار الشهر');
  input.addEventListener('change', () => {
    const value = input.value;
    if (/^\d{4}-\d{2}$/.test(value)) go({ ...state, month: value, date: '' });
    else input.value = state.month;
  });

  nav.append(prev, current, next, input);
  tools.append(nav);

  const rulesBtn = el('button', { class: 'btn btn-primary btn-sm sched-add', type: 'button' },
    icon('i-edit'), 'قواعد السلسلة');
  rulesBtn.addEventListener('click', () => app.router.go('rules'));
  tools.append(rulesBtn);

  head.append(tools);
  return head;
}

function buildToolbar() {
  const bar = el('div', { class: 'toolbar sched-filters' });

  const dowField = el('label', { class: 'filter' });
  dowField.append(el('span', null, 'اليوم'));
  const dowSelect = el('select', { class: 'select' });
  dowSelect.append(el('option', { value: '' }, 'كل الأيام'));
  WEEKDAYS.forEach((name, index) => dowSelect.append(el('option', { value: String(index) }, name)));
  dowSelect.value = state.dow;
  dowSelect.setAttribute('aria-label', 'فلترة حسب اليوم');
  dowSelect.addEventListener('change', () => go({ ...state, dow: dowSelect.value, date: '' }));
  dowField.append(dowSelect);

  const subjectField = el('label', { class: 'filter' });
  subjectField.append(el('span', null, 'المادة'));
  const subjectSelect = el('select', { class: 'select' });
  subjectSelect.append(el('option', { value: '' }, 'كل المواد'));
  SUBJECTS.forEach(([key, name]) => subjectSelect.append(el('option', { value: key }, name)));
  subjectSelect.value = state.subject;
  subjectSelect.setAttribute('aria-label', 'فلترة حسب المادة');
  subjectSelect.addEventListener('change', () => go({ ...state, subject: subjectSelect.value, date: '' }));
  subjectField.append(subjectSelect);

  const searchField = el('label', { class: 'filter filter--search' });
  searchField.append(el('span', null, 'البحث'));
  const search = el('input', {
    class: 'input',
    type: 'search',
    value: state.q,
    placeholder: 'ابحث في الموضوع أو الكتاب'
  });
  search.setAttribute('aria-label', 'البحث في الموضوع أو الكتاب');
  search.addEventListener('input', () => {
    state.q = search.value.trim();
    replaceBody();
    if (searchWrite) searchWrite();
  });
  searchField.append(search);

  countsActive = el('strong');
  countsLessons = el('strong');
  const counts = el('div', { class: 'sched-counts' });
  counts.append(
    el('span', { class: 'stat' }, countsActive, el('span', null, 'أيام نشطة')),
    el('span', { class: 'stat' }, countsLessons, el('span', null, 'دروس'))
  );

  bar.append(dowField, subjectField, searchField);
  if (hasFilters(state)) {
    const clear = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
    clear.append(icon('i-close'), 'مسح الفلاتر');
    clear.addEventListener('click', () => go({ ...state, dow: '', subject: '', q: '', date: '' }));
    bar.append(clear);
  }
  bar.append(counts);
  return bar;
}

/* ---------- calendar ---------- */

function buildCalendar(days) {
  const matched = new Set(days.map((day) => day.date));
  const byDate = new Map(store.days.map((day) => [day.date, resolveDay(day.date, day)]));
  const [year, monthIndex] = state.month.split('-').map(Number);

  const card = el('section', { class: 'card cal-card' });
  const head = el('div', { class: 'cal-head' });
  head.append(el('span', { class: 'muted small' }, 'اختر يومًا لعرض تفاصيله'));
  const legend = el('div', { class: 'legend' });
  [['ok', 'مكتمل النشر'], ['warn', 'قيد الإنتاج'], ['late', 'بانتظار المونتاج']].forEach(([tone, label]) => {
    const item = el('span');
    item.append(el('span', { class: `prod-dot prod-dot--${tone}` }), label);
    legend.append(item);
  });
  head.append(legend);
  card.append(head);

  const grid = el('div', { class: 'cal', role: 'grid', 'aria-label': monthLabel(state.month) });
  WEEKDAYS.forEach((name) => {
    const off = name === 'الجمعة' || name === 'السبت';
    grid.append(el('div', { class: `cal__dow${off ? ' is-off' : ''}`, role: 'columnheader' }, name));
  });

  const first = new Date(year, monthIndex - 1, 1);
  const lead = first.getDay();
  for (let i = 0; i < lead; i += 1) {
    grid.append(el('div', { class: 'cal__blank', 'aria-hidden': 'true' }));
  }

  const daysInMonth = new Date(year, monthIndex, 0).getDate();
  for (let number = 1; number <= daysInMonth; number += 1) {
    const isoDate = `${state.month}-${pad2(number)}`;
    grid.append(buildCell(isoDate, byDate.get(isoDate), matched, number));
  }

  const total = lead + daysInMonth;
  const tail = (7 - (total % 7)) % 7;
  for (let i = 0; i < tail; i += 1) {
    grid.append(el('div', { class: 'cal__blank', 'aria-hidden': 'true' }));
  }

  card.append(grid);
  return card;
}

function buildCell(isoDate, day, matched, number) {
  const selectable = Boolean(day) && matched.has(isoDate);
  const classes = ['cal__cell'];
  if (!day) classes.push('is-muted');
  if (day && !selectable) classes.push('is-dim');
  if (isoDate === store.todayISO()) classes.push('is-today');
  if (isoDate === state.date) classes.push('is-selected');

  const cell = el(selectable ? 'button' : 'div', { class: classes.join(' ') });
  if (selectable) {
    cell.setAttribute('type', 'button');
    cell.dataset.date = isoDate;
    cell.setAttribute('aria-label',
      `${store.weekday(isoDate)} ${store.formatDate(isoDate)} — ${fmt(day.lessons.length)} دروس`);
    cell.setAttribute('aria-pressed', isoDate === state.date ? 'true' : 'false');
    cell.addEventListener('click', () => selectDate(isoDate));
  }

  const top = el('div', { class: 'cal__top' });
  top.append(el('span', { class: 'cal__num' }, fmt(number)));
  if (day) top.append(el('span', { class: 'cal__serial' }, `#${fmt(day.day_no)}`));
  cell.append(top);

  if (!selectable) return cell;

  const lessons = state.subject
    ? day.lessons.filter((lesson) => lesson.subject === state.subject)
    : day.lessons;
  const dots = el('div', { class: 'cal__dots' });
  lessons.slice(0, 3).forEach((lesson) => {
    const dot = el('span', {
      class: `cal__dot s-${lesson.subject}`,
      title: `${subjectName(lesson.subject)} · الدرس ${fmt(lesson.no)}`
    }, fmt(lesson.no));
    dots.append(dot);
  });
  if (lessons.length > 3) dots.append(el('span', { class: 'cal__more' }, `+${fmt(lessons.length - 3)}`));
  if (!lessons.length) dots.append(el('span', { class: 'cal__off' }, day.note ? 'توقف' : 'لا دروس'));
  cell.append(dots);

  const foot = el('div', { class: 'cal__foot' });
  const status = productionTone(day);
  foot.append(el('span', { class: `prod-dot prod-dot--${status.tone}`, title: status.label }));
  cell.append(foot);
  return cell;
}

/* ---------- table ---------- */

function buildTable(days) {
  if (!days.length) return buildNoResults();
  const wrap = el('div', { class: 'table-wrap' });
  const table = el('table', { class: 'table sched-table' });

  const thead = el('thead');
  const headRow = el('tr');
  ['التاريخ', 'اليوم', 'رقم اليوم'].forEach((label) => headRow.append(el('th', { scope: 'col' }, label)));
  TABLE_SUBJECTS.forEach((column) => headRow.append(el('th', { scope: 'col' }, column.label)));
  headRow.append(el('th', { scope: 'col' }, 'ملاحظات'));
  thead.append(headRow);

  const tbody = el('tbody');
  days.forEach((day) => tbody.append(buildTableRow(day)));
  table.append(thead, tbody);
  wrap.append(table);
  return wrap;
}

function tableSubjectCell(day, keys, label) {
  const cell = el('td', { class: 'num', 'data-label': label });
  const lesson = day.lessons.find((item) => keys.includes(item.subject));
  if (!lesson) {
    cell.append(el('span', { class: 'muted' }, '—'));
    return cell;
  }
  const subject = subjectName(lesson.subject);
  const title = `${subject} · الدرس ${fmt(lesson.no)}${lesson.topic ? ` · ${lesson.topic}` : ''}`;
  cell.append(el('span', { title }, fmt(lesson.no)));
  return cell;
}

function buildTableRow(day) {
  const classes = [];
  if (day.date === store.todayISO()) classes.push('is-today');
  if (day.date === state.date) classes.push('is-selected');
  const row = el('tr', {
    class: classes.join(' '),
    'data-date': day.date,
    tabindex: '0'
  });

  const dateCell = el('td', { 'data-label': 'التاريخ' });
  const dateButton = el('button', { class: 'cell-date', type: 'button' }, store.formatDate(day.date));
  dateButton.addEventListener('click', (event) => {
    event.stopPropagation();
    selectDate(day.date);
  });
  dateCell.append(dateButton);
  row.append(dateCell);

  row.append(el('td', { 'data-label': 'اليوم' }, day.weekday));
  row.append(el('td', { class: 'num', 'data-label': 'رقم اليوم' }, fmt(day.day_no)));

  TABLE_SUBJECTS.forEach((column) => {
    row.append(tableSubjectCell(day, column.keys, column.label));
  });

  const note = store.note(day.date);
  const noteCell = el('td', { class: 'note-cell', 'data-label': 'ملاحظات', title: note || '' });
  noteCell.append(note ? el('span', null, note) : el('span', { class: 'muted' }, '—'));
  row.append(noteCell);

  row.addEventListener('click', () => selectDate(day.date));
  row.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    selectDate(day.date);
  });
  return row;
}

/* ---------- panel ---------- */

function buildDayPanel(days) {
  const panel = el('aside', { class: 'card day-panel' });
  const available = days.some((day) => day.date === state.date);
  const day = available ? store.dayView(state.date) : null;

  if (!day) {
    panel.append(el('h2', null, available ? store.formatDate(state.date) : 'لا يوجد يوم محدد'));
    panel.append(el('p', { class: 'day-panel__empty' },
      hasFilters(state) ? 'لا توجد أيام مطابقة للفلاتر الحالية.' : 'اختر يومًا من التقويم لعرض دروسه.'));
    return panel;
  }

  const production = day.production || store.production(day.date);
  const status = productionTone(day);
  panel.append(el('p', { class: 'day-panel__weekday' }, store.weekday(day.date)));
  panel.append(el('h2', null, store.formatDate(day.date)));

  const meta = el('div', { class: 'row day-panel__meta' });
  meta.append(el('span', { class: 'badge badge--muted' }, `رقم اليوم ${fmt(day.day_no)}`));
  meta.append(el('span', {
    class: `badge${day.active ? '' : ' badge--muted'}`
  }, day.active ? `${fmt(day.lessons.length)} دروس` : 'لا دروس'));
  if (day.date === store.todayISO()) meta.append(el('span', { class: 'badge badge--gold' }, 'اليوم'));
  panel.append(meta);

  const note = store.note(day.date);
  if (note) panel.append(el('p', { class: 'day-panel__note' }, note));

  const crud = el('div', { class: 'day-panel__crud' });
  const editDay = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' },
    icon('i-edit'), 'تعديل اليوم');
  editDay.addEventListener('click', () => openDayForm(day));
  const deleteDay = el('button', {
    class: 'btn btn-ghost btn-sm day-panel__delete',
    type: 'button'
  }, icon('i-trash'), 'حذف اليوم');
  deleteDay.addEventListener('click', () => deleteDayRecord(day));
  crud.append(...(day.projected ? [editDay] : [editDay, deleteDay]));
  panel.append(crud);

  if (day.lessons.length) {
    const list = el('div', { class: 'day-panel__lessons' });
    day.lessons.forEach((lesson) => {
      const row = el('div', { class: `drow s-${lesson.subject}` });
      row.append(el('span', { class: 'drow__no' }, fmt(lesson.no)));
      const body = el('div', { class: 'drow__body' });
      body.append(el('span', { class: 'drow__subject' }, subjectName(lesson.subject)));
      const topic = String(lesson.topic || '').trim();
      body.append(el('span', { class: `drow__topic${topic ? '' : ' is-empty'}` }, topic || 'بدون عنوان'));
      const book = lesson.book || subjectBook(lesson.subject);
      const metaParts = [book, lesson.reciter].filter(Boolean);
      if (metaParts.length) body.append(el('span', { class: 'drow__meta' }, metaParts.join(' · ')));

      const acts = el('div', { class: 'drow__acts' });
      const editLesson = el('button', {
        class: 'icon-btn drow__btn',
        type: 'button',
        'aria-label': `تعديل درس ${subjectName(lesson.subject)}`,
        title: 'تعديل الدرس'
      }, icon('i-edit'));
      editLesson.addEventListener('click', () => openLessonForm(day.date, lesson));
      const removeLesson = el('button', {
        class: 'icon-btn drow__btn is-danger',
        type: 'button',
        'aria-label': `حذف درس ${subjectName(lesson.subject)}`,
        title: 'حذف الدرس'
      }, icon('i-trash'));
      removeLesson.addEventListener('click', () => deleteLessonRow(lesson));
      acts.append(editLesson);
      if (!lesson.projected) acts.append(removeLesson);

      row.append(body, acts);
      list.append(row);
    });
    panel.append(list);
  } else {
    const empty = el('div', { class: 'day-panel__empty' });
    empty.append(el('p', null, day.stop ? (day.reason || 'توقف الدروس في هذا اليوم') : 'لا توجد دروس في هذا اليوم'));
    panel.append(empty);
  }

  const prodBlock = el('div', { class: 'day-panel__prod' });
  const prodHead = el('h3');
  prodHead.append(`حالة الإنتاج · ${status.label}`);
  prodBlock.append(prodHead);
  const chips = el('div', { class: 'row' });
  [['edited', 'المونتاج'], ['uploaded', 'الرفع'], ['published', 'النشر']].forEach(([key, label]) => {
    const on = Boolean(production[key]);
    chips.append(el('span', { class: `badge${on ? '' : ' badge--muted'}` }, on ? `تم ${label}` : `لم يتم ${label}`));
  });
  prodBlock.append(chips);
  if (production.editor) prodBlock.append(el('p', { class: 'small muted' }, `المونتير: ${production.editor}`));
  panel.append(prodBlock);

  const actions = el('div', { class: 'day-panel__actions' });
  const productionButton = el('button', { class: 'btn btn-primary btn-sm', type: 'button' });
  productionButton.append(icon('i-production'), 'فتح الإنتاج');
  productionButton.addEventListener('click', () => router.go(`production?date=${day.date}`));
  const thumbsButton = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
  thumbsButton.append(icon('i-thumbs'), 'صور اليوم');
  thumbsButton.addEventListener('click', () => router.go(`thumbs?date=${day.date}`));
  actions.append(productionButton, thumbsButton);
  panel.append(actions);
  return panel;
}

/* ---------- body ---------- */

function buildNoResults() {
  const wrap = el('div', { class: 'empty sched-empty' });
  wrap.append(icon('i-search'));
  wrap.append(el('h3', null, 'لا توجد أيام مطابقة'));
  wrap.append(el('p', null, 'لا تطابق الفلاتر الحالية أي يوم في هذا الشهر. جرّب شهرًا آخر أو أزل الفلاتر.'));
  if (hasFilters(state)) {
    const clear = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'إزالة الفلاتر');
    clear.addEventListener('click', () => go({ ...state, dow: '', subject: '', q: '', date: '' }));
    wrap.append(clear);
  }
  return wrap;
}

function buildBody(days) {
  const wrap = el('div', { class: 'sched-body' });
  const calendar = el('div', { class: 'cal-panel' });
  if (!days.length) calendar.append(buildNoResults());
  else calendar.append(state.view === 'table' ? buildTable(days) : buildCalendar(days));
  wrap.append(calendar, buildDayPanel(days));
  return wrap;
}

function replaceBody() {
  const days = currentDays(state);
  state.date = pickSelection(state.date, days, state.month);
  const focused = document.activeElement && document.activeElement.dataset
    ? document.activeElement.dataset.date
    : '';
  const next = buildBody(days);
  bodyEl.replaceWith(next);
  bodyEl = next;
  updateCounts(days);
  if (focused) {
    const match = next.querySelector(`[data-date="${focused}"]`);
    if (match && typeof match.focus === 'function') {
      try {
        match.focus({ preventScroll: true });
      } catch (err) {
        /* العنصر ليس قابلًا للتركيز */
      }
    }
  }
  return days;
}

function selectDate(isoDate) {
  if (!isoDate || isoDate === state.date) return;
  state.date = isoDate;
  replaceBody();
  try {
    history.replaceState(null, '', `#/${buildPath(state)}`);
  } catch (err) {
    /* تجاهل قيود history */
  }
}

/* ---------- screen ---------- */

function render() {
  if (!rootEl) return;
  rootEl.replaceChildren();
  if (!store.days.length) {
    rootEl.append(errorCard());
    return;
  }

  state.month = normalizeMonth(state.month);
  const days = currentDays(state);
  state.date = pickSelection(state.date, days, state.month);

  rootEl.append(buildHead());
  rootEl.append(buildToolbar());
  bodyEl = buildBody(days);
  rootEl.append(bodyEl);
  updateCounts(days);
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

export default {
  id: 'schedule',
  title: 'الجدول',
  icon: 'i-schedule',

  mount(root, ctx) {
    app = ctx;
    store = ctx.store;
    el = ctx.el;
    router = ctx.router;
    fmt = ctx.fmt;

    rootEl = root;
    root.classList.add('v-schedule');
    ensureStyle();
    state = readState();

    searchWrite = ctx.debounce(() => {
      try {
        history.replaceState(null, '', `#/${buildPath(state)}`);
      } catch (err) {
        /* تجاهل قيود history */
      }
    }, 350);

    if (store.days.length) unsubscribe = store.subscribe(render);
    render();
  },

  unmount() {
    if (typeof unsubscribe === 'function') unsubscribe();
    unsubscribe = null;
    if (searchWrite) searchWrite.cancel();
    searchWrite = null;
    if (styleEl && styleEl.isConnected) styleEl.remove();
    styleEl = null;
    if (rootEl) rootEl.classList.remove('v-schedule');
    rootEl = null;
    bodyEl = null;
    countsActive = null;
    countsLessons = null;
    app = null;
  }
};
