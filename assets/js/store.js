/* دروس الفجر — store.js (v2)
   ... */
import { deriveRules, mergeRules, dayView as buildDayView } from './projection.js';

const DATA_PATH = '../../data/app-data.json';
const OVERLAY_KEY = 'fajr.hub.overlay.v2';
const LEGACY_KEY = 'fajr.hub.overlay.v1';
const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const STATUS_YES = 'يوجد درس';
const STATUS_NO = 'لا يوجد درس';
const STAGE_KEYS = ['needs_edit', 'edited', 'uploaded', 'published', 'audio_published', 'archived'];
const UNDO_LIMIT = 20;

const PRODUCTION_DEFAULTS = {
  needs_edit: false, edited: false, uploaded: false, published: false,
  audio_published: false, archived: false, editor: '', publisher: '',
  archive_location: '', status: '', reel_ideas: false, content_archive: false,
  content_link: '', has_lesson: false
};

const dateFormatter = (() => {
  try {
    return new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch (err) {
    return null;
  }
})();

const hayCache = new WeakMap();
const listeners = new Set();

const state = {
  base: emptyData(),
  view: null,
  error: null,
  days: [],
  lessons: [],
  sermons: [],
  fatwas: [],
  editors: [],
  dayIndex: new Map(),
  baseDayIndex: new Map(),
  baseLessonIds: new Set()
};

let overlay = readOverlay();
const undoStack = [];

/* ---------- shape helpers ---------- */

function emptyData() {
  return { meta: {}, subjects: [], editors: [], days: [], lessons: [], sermons: [], fatwas: [] };
}

function baseRules() {
  if (!state.baseRules) state.baseRules = deriveRules(state.base || emptyData());
  return state.baseRules;
}

function emptyOverlay() {
  return {
    version: 2,
    days: {},
    production: {},
    slots: {},
    lessons: {},
    lessonDeletes: [],
    sermons: {},
    sermonDeletes: [],
    fatwas: {},
    fatwaDeletes: [],
    editors: null,
    rules: { weekdays: {}, editors: [], stops: [], books: [], resets: [] },
    titles: {},
    prefs: { hiddenSubjects: [] }
  };
}

function plainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function own(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function asText(value) {
  return value === null || value === undefined ? '' : String(value);
}

function asNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function cleanList(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim()))];
}

function newId(prefix) {
  try {
    if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID()}`;
    }
  } catch (err) {
    /* fall through */
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function fail(message) {
  console.warn('[store]', message);
  notify();
  return null;
}

function notify() {
  listeners.forEach((fn) => {
    try {
      fn(store);
    } catch (err) {
      console.error('[store] subscriber failed', err);
    }
  });
}

/* ---------- overlay storage ---------- */

function normalizeDayPatch(raw) {
  const patch = plainObject(raw);
  const out = {};
  if (typeof patch.note === 'string') out.note = patch.note;
  if (typeof patch.weekday === 'string' && patch.weekday) out.weekday = patch.weekday;
  const dayNo = asNumber(patch.day_no);
  if (dayNo !== null) out.day_no = dayNo;
  if (patch.deleted) out.deleted = true;
  return out;
}

function normalizeRecords(raw) {
  const out = {};
  Object.keys(plainObject(raw)).forEach((id) => {
    const record = plainObject(raw[id]);
    if (!Object.keys(record).length) return;
    out[String(id)] = { ...record };
  });
  return out;
}

function normalizePatches(raw) {
  const out = {};
  Object.keys(plainObject(raw)).forEach((iso) => {
    const patch = plainObject(raw[iso]);
    if (Object.keys(patch).length) out[String(iso)] = { ...patch };
  });
  return out;
}

function normalizeSlotPatches(raw) {
  const out = {};
  Object.keys(plainObject(raw)).forEach((iso) => {
    const list = raw[iso];
    if (!Array.isArray(list)) return;
    out[String(iso)] = list.map((item) => (item && typeof item === 'object' ? { ...item } : null));
  });
  return out;
}

function looksV1(source) {
  if (source.version === 2) return false;
  if (source.version === 1) return true;
  return own(source, 'notes');
}

function migrateV1(source) {
  const raw = plainObject(source);
  const next = emptyOverlay();
  next.production = normalizePatches(raw.production);
  next.slots = normalizeSlotPatches(raw.slots);
  Object.keys(plainObject(raw.notes)).forEach((iso) => {
    next.days[iso] = { ...(next.days[iso] || {}), note: asText(raw.notes[iso]) };
  });
  const prefs = plainObject(raw.prefs);
  next.prefs = { ...prefs, hiddenSubjects: cleanList(prefs.hiddenSubjects) };
  return next;
}

function normalizeOverlay(raw) {
  if (looksV1(plainObject(raw))) return migrateV1(raw);
  const source = plainObject(raw);
  const next = emptyOverlay();
  const days = plainObject(source.days);
  Object.keys(days).forEach((iso) => {
    const patch = normalizeDayPatch(days[iso]);
    if (Object.keys(patch).length) next.days[String(iso)] = patch;
  });
  next.production = normalizePatches(source.production);
  next.slots = normalizeSlotPatches(source.slots);
  next.lessons = normalizeRecords(source.lessons);
  next.lessonDeletes = cleanList(source.lessonDeletes);
  next.sermons = normalizeRecords(source.sermons);
  next.sermonDeletes = cleanList(source.sermonDeletes);
  next.fatwas = normalizeRecords(source.fatwas);
  next.fatwaDeletes = cleanList(source.fatwaDeletes);
  next.editors = Array.isArray(source.editors) ? cleanList(source.editors) : null;
  const rules = plainObject(source.rules);
  next.rules = {
    weekdays: plainObject(rules.weekdays),
    editors: Array.isArray(rules.editors) ? rules.editors.filter((x) => x && x.id) : [],
    stops: Array.isArray(rules.stops) ? rules.stops.filter((x) => x && x.id) : [],
    books: Array.isArray(rules.books) ? rules.books.filter((x) => x && x.id) : [],
    resets: Array.isArray(rules.resets) ? rules.resets.filter((x) => x && x.id) : []
  };
  next.titles = plainObject(source.titles);
  const prefs = plainObject(source.prefs);
  next.prefs = { ...prefs, hiddenSubjects: cleanList(prefs.hiddenSubjects) };
  return next;
}

function readOverlay() {
  try {
    const rawV2 = localStorage.getItem(OVERLAY_KEY);
    if (rawV2) return normalizeOverlay(JSON.parse(rawV2));
  } catch (err) {
    console.warn('[store] overlay v2 unreadable', err);
  }
  try {
    const rawV1 = localStorage.getItem(LEGACY_KEY);
    if (rawV1) {
      const migrated = migrateV1(JSON.parse(rawV1));
      try {
        localStorage.setItem(OVERLAY_KEY, JSON.stringify(migrated));
      } catch (err) {
        console.warn('[store] overlay migration not saved', err);
      }
      return migrated;
    }
  } catch (err) {
    console.warn('[store] overlay v1 unreadable', err);
  }
  return emptyOverlay();
}

function saveOverlay() {
  try {
    localStorage.setItem(OVERLAY_KEY, JSON.stringify(overlay));
  } catch (err) {
    console.warn('[store] overlay not saved', err);
  }
}

function pushUndo() {
  undoStack.push(JSON.stringify(overlay));
  while (undoStack.length > UNDO_LIMIT) undoStack.shift();
}

function mutate(fn) {
  pushUndo();
  try {
    fn();
  } catch (err) {
    undoStack.pop();
    console.error('[store] mutation failed', err);
    return false;
  }
  saveOverlay();
  rebuild();
  notify();
  return true;
}

/* ---------- dates ---------- */

function isoToDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateToISO(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeISODate(value) {
  const text = asText(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = isoToDate(text);
  if (!date) return null;
  return dateToISO(date) === text ? text : null;
}

function dateWeekday(iso) {
  const date = isoToDate(iso);
  return date ? WEEKDAYS[date.getDay()] : '';
}

function monthName(iso) {
  const date = isoToDate(iso);
  return date ? MONTHS[date.getMonth()] : '';
}

function todayISO() {
  return dateToISO(new Date());
}

function formatDate(iso) {
  const date = isoToDate(iso);
  if (!date) return '—';
  return dateFormatter ? dateFormatter.format(date) : iso;
}

function weekday(iso) {
  const day = getDay(iso);
  if (day && day.weekday) return day.weekday;
  return dateWeekday(iso);
}

function getDay(iso) {
  return state.dayIndex.get(String(iso)) || null;
}

function addDays(iso, count) {
  const date = isoToDate(iso);
  if (!date) return iso;
  date.setDate(date.getDate() + (Number(count) || 0));
  return dateToISO(date);
}

/* ---------- Arabic text ---------- */

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

function normalizeArabic(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ؤئ]/g, (m) => (m === 'ؤ' ? 'و' : 'ي'))
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function lessonHaystack(lesson) {
  const cached = hayCache.get(lesson);
  if (cached !== undefined) return cached;
  const subject = (state.base.subjects || []).find((item) => item.key === lesson.subject);
  const hay = normalizeArabic([
    lesson.topic, lesson.book, lesson.reciter, subject && subject.name,
    lesson.weekday, lesson.date, lesson.no, lesson.no_sheet
  ].filter((part) => part !== null && part !== undefined && part !== '').join(' '));
  hayCache.set(lesson, hay);
  return hay;
}

/* ---------- derived state ---------- */

function statusHasLesson(status) {
  const text = asText(status);
  if (text.includes('لا يوجد')) return false;
  return text.includes('يوجد');
}

function mergeProduction(baseDay, iso, lessonCount) {
  const merged = {
    ...PRODUCTION_DEFAULTS,
    ...(baseDay && baseDay.production ? baseDay.production : {}),
    ...(overlay.production[iso] || {})
  };
  if (typeof merged.has_lesson !== 'boolean') {
    merged.has_lesson = lessonCount > 0 || statusHasLesson(merged.status);
  }
  if (!merged.has_lesson) {
    merged.status = STATUS_NO;
    STAGE_KEYS.forEach((key) => { merged[key] = false; });
  } else if (!merged.status) {
    merged.status = STATUS_YES;
  }
  return merged;
}

function mergeSlots(baseDay, iso) {
  const baseList = Array.isArray(baseDay && baseDay.slots) ? baseDay.slots : [];
  const patchList = Array.isArray(overlay.slots[iso]) ? overlay.slots[iso] : [];
  const size = Math.max(baseList.length, patchList.length);
  const out = [];
  for (let index = 0; index < size; index += 1) {
    out.push({ ...plainObject(baseList[index]), ...plainObject(patchList[index]) });
  }
  return out;
}

function mergedProduction(iso) {
  const key = String(iso || '');
  const day = state.dayIndex.get(key) || null;
  return mergeProduction(state.baseDayIndex.get(key) || null, key, day ? day.lessons.length : 0);
}

function mergedSlot(iso, index) {
  const key = String(iso || '');
  const list = mergeSlots(state.baseDayIndex.get(key) || null, key);
  return list[index] || {};
}

function deriveSermons() {
  const deletes = new Set(overlay.sermonDeletes);
  const seen = new Set();
  const out = [];
  (state.base.sermons || []).forEach((sermon, index) => {
    if (!sermon || !sermon.date) return;
    const id = sermon.id ? String(sermon.id) : `s-${sermon.date}-i${index}`;
    if (seen.has(id)) return;
    seen.add(id);
    if (deletes.has(id)) return;
    out.push({ ...sermon, ...(overlay.sermons[id] || {}), id });
  });
  Object.keys(overlay.sermons).forEach((id) => {
    if (seen.has(id) || deletes.has(id)) return;
    const record = overlay.sermons[id];
    if (!record || !record.date) return;
    out.push({ ...record, id });
  });
  out.sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)));
  return out;
}

function deriveFatwas() {
  const deletes = new Set(overlay.fatwaDeletes);
  const seen = new Set();
  const out = [];
  (state.base.fatwas || []).forEach((fatwa, index) => {
    if (!fatwa || !fatwa.date) return;
    const id = fatwa.id ? String(fatwa.id) : `f-${fatwa.date}-i${index}`;
    if (seen.has(id)) return;
    seen.add(id);
    if (deletes.has(id)) return;
    out.push({ ...fatwa, ...(overlay.fatwas[id] || {}), id });
  });
  Object.keys(overlay.fatwas).forEach((id) => {
    if (seen.has(id) || deletes.has(id)) return;
    const record = overlay.fatwas[id];
    if (!record || !record.date) return;
    out.push({ ...record, id });
  });
  out.sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)));
  return out;
}

function rebuild() {
  const base = state.base || emptyData();
  const baseDays = Array.isArray(base.days) ? base.days : [];

  const baseDayIndex = new Map();
  baseDays.forEach((day) => {
    if (day && day.date) baseDayIndex.set(String(day.date), day);
  });
  state.baseDayIndex = baseDayIndex;

  const deletedDays = new Set();
  Object.keys(overlay.days).forEach((iso) => {
    if (overlay.days[iso] && overlay.days[iso].deleted) deletedDays.add(iso);
  });

  const lessonDeletes = new Set(overlay.lessonDeletes);
  const baseLessonIds = new Set();
  const lessons = [];
  const usedIds = new Set();

  const baseLessons = Array.isArray(base.lessons) && base.lessons.length
    ? base.lessons
    : baseDays.flatMap((day) => (day.lessons || []).map((lesson) => ({
      date: day.date, weekday: day.weekday, day_no: day.day_no, ...lesson
    })));

  baseLessons.forEach((lesson) => {
    if (!lesson || !lesson.date) return;
    let id = lesson.id ? String(lesson.id) : '';
    if (!id) {
      const number = lesson.no !== null && lesson.no !== undefined ? lesson.no : lesson.no_sheet;
      const baseId = `l-${lesson.date}-${lesson.subject}-${number}`;
      id = baseId;
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${baseId}-${suffix}`;
        suffix += 1;
      }
    }
    if (usedIds.has(id)) return;
    usedIds.add(id);
    baseLessonIds.add(id);
    if (lessonDeletes.has(id)) return;
    lessons.push({ ...lesson, ...(overlay.lessons[id] || {}), id });
  });

  Object.keys(overlay.lessons).forEach((id) => {
    if (baseLessonIds.has(id) || lessonDeletes.has(id)) return;
    const record = overlay.lessons[id];
    if (!record || !record.date) return;
    lessons.push({ ...record, id });
  });

  const lessonsByDate = new Map();
  lessons.forEach((lesson) => {
    const iso = String(lesson.date || '');
    if (!iso || deletedDays.has(iso)) return;
    if (!lessonsByDate.has(iso)) lessonsByDate.set(iso, []);
    lessonsByDate.get(iso).push(lesson);
  });

  const subjectRank = new Map();
  (base.subjects || []).forEach((subject, index) => subjectRank.set(subject.key, index));
  const rankOf = (lesson) => {
    const rank = subjectRank.get(lesson.subject);
    return rank === undefined ? 99 : rank;
  };
  lessonsByDate.forEach((list) => {
    list.sort((a, b) => rankOf(a) - rankOf(b)
      || (asNumber(a.no) || 0) - (asNumber(b.no) || 0)
      || String(a.id).localeCompare(String(b.id)));
  });

  const dayDates = new Set();
  baseDays.forEach((day) => {
    if (day && day.date && !deletedDays.has(String(day.date))) dayDates.add(String(day.date));
  });
  Object.keys(overlay.days).forEach((iso) => {
    if (iso && !deletedDays.has(iso)) dayDates.add(iso);
  });
  lessonsByDate.forEach((list, iso) => dayDates.add(iso));

  const days = [];
  Array.from(dayDates).sort().forEach((iso) => {
    const baseDay = baseDayIndex.get(iso) || null;
    const patch = overlay.days[iso] || {};
    const dayLessons = lessonsByDate.get(iso) || [];
    const dayNo = patch.day_no !== undefined
      ? patch.day_no
      : (baseDay && baseDay.day_no !== undefined ? baseDay.day_no : 0);
    const weekdayName = patch.weekday || (baseDay && baseDay.weekday) || dateWeekday(iso);
    const note = patch.note !== undefined ? patch.note : ((baseDay && baseDay.note) || '');
    days.push({
      id: iso,
      date: iso,
      weekday: weekdayName,
      day_no: dayNo,
      active: dayLessons.length > 0,
      note,
      lessons: dayLessons.map((lesson) => ({
        ...lesson, date: iso, weekday: weekdayName, day_no: dayNo
      })),
      production: mergeProduction(baseDay, iso, dayLessons.length),
      slots: mergeSlots(baseDay, iso)
    });
  });

  const flatLessons = [];
  days.forEach((day) => {
    day.lessons.forEach((lesson) => flatLessons.push(lesson));
  });

  const dayIndex = new Map();
  days.forEach((day) => dayIndex.set(day.date, day));

  state.days = days;
  state.dayIndex = dayIndex;
  state.lessons = flatLessons;
  state.sermons = deriveSermons();
  state.fatwas = deriveFatwas();
  state.editors = Array.isArray(overlay.editors)
    ? overlay.editors.slice()
    : (base.editors || []).slice();
  state.baseLessonIds = baseLessonIds;
  state.view = {
    ...base,
    days: state.days,
    lessons: state.lessons,
    sermons: state.sermons,
    fatwas: state.fatwas,
    editors: state.editors
  };
}

/* ---------- lookups ---------- */

function findLessonById(id) {
  const key = String(id || '');
  if (!key) return null;
  return state.lessons.find((lesson) => lesson.id === key) || null;
}

function getLesson(key) {
  if (!key) return null;
  const text = String(key);
  if (text.startsWith('l-') || text.startsWith('x-')) {
    const byId = findLessonById(text);
    if (byId) return byId;
  }
  const [date, subject, no] = text.split('|');
  if (!date || !subject) return null;
  const matches = state.lessons.filter((lesson) => lesson.date === date && lesson.subject === subject);
  if (no === undefined || no === '') return matches[0] || null;
  const wanted = Number(no);
  return matches.find((lesson) => lesson.no === wanted)
    || matches.find((lesson) => lesson.no_sheet === wanted)
    || null;
}

function filterLessons(options = {}) {
  const query = options || {};
  const tokens = normalizeArabic(query.q).split(' ').filter(Boolean);
  const subjectKey = String(query.subject || '');
  const wantedBook = normalizeArabic(query.book);
  const wantedReciter = normalizeArabic(query.reciter);
  const from = String(query.from || '');
  const to = String(query.to || '');

  return (state.lessons || []).filter((lesson) => {
    if (subjectKey && lesson.subject !== subjectKey) return false;
    if (wantedBook && !normalizeArabic(lesson.book).includes(wantedBook)) return false;
    if (wantedReciter && !normalizeArabic(lesson.reciter).includes(wantedReciter)) return false;
    if (from && String(lesson.date) < from) return false;
    if (to && String(lesson.date) > to) return false;
    if (tokens.length) {
      const hay = lessonHaystack(lesson);
      return tokens.every((token) => hay.includes(token));
    }
    return true;
  });
}

function nextDayNo() {
  let max = 0;
  state.days.forEach((day) => {
    const value = asNumber(day.day_no);
    if (value !== null && value > max) max = value;
  });
  Object.keys(overlay.days).forEach((iso) => {
    const value = asNumber(overlay.days[iso] && overlay.days[iso].day_no);
    if (value !== null && value > max) max = value;
  });
  return max + 1;
}

function currentNote(iso) {
  const day = getDay(iso);
  if (day) return day.note || '';
  return '';
}

/* ---------- loading ---------- */

async function loadData() {
  try {
    const url = new URL(DATA_PATH, import.meta.url);
    url.searchParams.set('v', String(Date.now()));
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`تعذّر تحميل البيانات (HTTP ${response.status})`);
    const json = await response.json();
    if (!json || typeof json !== 'object' || !Array.isArray(json.days)) {
      throw new Error('ملف البيانات لا يطابق المخطط المتوقّع');
    }
    state.base = json;
    state.baseRules = null;
    state.error = null;
    rebuild();
    notify();
  } catch (err) {
    state.error = err instanceof Error ? err : new Error(String(err));
    console.warn('[store] data unavailable', err);
    notify();
  }
}

/* ---------- public API ---------- */

const store = {
  ready: null,
  get data() { return state.view || state.base; },
  get error() { return state.error; },
  get meta() { return state.base.meta || {}; },
  get subjects() { return state.base.subjects || []; },
  get days() { return state.days; },
  get lessons() { return state.lessons; },
  get sermons() { return state.sermons; },
  get fatwas() { return state.fatwas; },
  get editors() { return state.editors; },
  get prefs() { return overlay.prefs; },
  get rules() { return mergeRules(baseRules(), overlay.rules); },

  dayView(iso) {
    const key = String(iso || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
    return buildDayView(state.base || emptyData(), this.rules, key, overlay);
  },

  setTitle(iso, subject, text) {
    const key = `${String(iso || '')}|${String(subject || '')}`;
    if (!iso || !subject) return false;
    return mutate(() => {
      const value = asText(text).trim();
      if (value) overlay.titles[key] = value;
      else delete overlay.titles[key];
    });
  },

  addStop(input = {}) {
    const data = plainObject(input);
    const from = normalizeISODate(data.from);
    const to = normalizeISODate(data.to) || from;
    if (!from) return fail('بداية التوقف غير صالحة');
    const id = newId('stop');
    const done = mutate(() => {
      overlay.rules.stops.push({
        id, from, to,
        reason: asText(data.reason).trim(),
        subject: data.subject ? asText(data.subject) : null
      });
    });
    return done ? id : null;
  },

  updateStop(id, patch) {
    const target = overlay.rules.stops.find((x) => x.id === id);
    if (!target) return false;
    const changes = plainObject(patch);
    return mutate(() => {
      if (own(changes, 'from')) {
        const from = normalizeISODate(changes.from);
        if (from) target.from = from;
      }
      if (own(changes, 'to')) {
        const to = normalizeISODate(changes.to);
        target.to = to || target.from;
      }
      if (own(changes, 'reason')) target.reason = asText(changes.reason).trim();
      if (own(changes, 'subject')) target.subject = changes.subject ? asText(changes.subject) : null;
    });
  },

  removeStop(id) {
    if (!overlay.rules.stops.some((x) => x.id === id)) return false;
    return mutate(() => { overlay.rules.stops = overlay.rules.stops.filter((x) => x.id !== id); });
  },

  addEditorRule(input = {}) {
    const data = plainObject(input);
    const from = normalizeISODate(data.from);
    if (!from) return fail('تاريخ قاعدة المونتير غير صالح');
    const id = newId('editor');
    const done = mutate(() => {
      overlay.rules.editors.push({ id, from, map: plainObject(data.map) });
    });
    return done ? id : null;
  },

  updateEditorRule(id, patch) {
    const target = overlay.rules.editors.find((x) => x.id === id);
    if (!target) return false;
    const changes = plainObject(patch);
    return mutate(() => {
      if (own(changes, 'from')) {
        const from = normalizeISODate(changes.from);
        if (from) target.from = from;
      }
      if (own(changes, 'map')) target.map = plainObject(changes.map);
    });
  },

  removeEditorRule(id) {
    if (!overlay.rules.editors.some((x) => x.id === id)) return false;
    return mutate(() => { overlay.rules.editors = overlay.rules.editors.filter((x) => x.id !== id); });
  },

  addBookRule(input = {}) {
    const data = plainObject(input);
    const from = normalizeISODate(data.from);
    const subject = asText(data.subject).trim();
    if (!from || !subject) return fail('بيانات تغيير الكتاب غير مكتملة');
    const id = newId('book');
    const done = mutate(() => {
      overlay.rules.books.push({ id, subject, from, book: asText(data.book).trim() });
    });
    return done ? id : null;
  },

  updateBookRule(id, patch) {
    const target = overlay.rules.books.find((x) => x.id === id);
    if (!target) return false;
    const changes = plainObject(patch);
    return mutate(() => {
      if (own(changes, 'from')) {
        const from = normalizeISODate(changes.from);
        if (from) target.from = from;
      }
      if (own(changes, 'subject')) target.subject = asText(changes.subject).trim() || target.subject;
      if (own(changes, 'book')) target.book = asText(changes.book).trim();
    });
  },

  removeBookRule(id) {
    if (!overlay.rules.books.some((x) => x.id === id)) return false;
    return mutate(() => { overlay.rules.books = overlay.rules.books.filter((x) => x.id !== id); });
  },

  addReset(input = {}) {
    const data = plainObject(input);
    const from = normalizeISODate(data.from);
    const subject = asText(data.subject).trim();
    const no = asNumber(data.no);
    if (!from || !subject || no === null) return fail('بيانات تصفير الترقيم غير مكتملة');
    const id = newId('reset');
    const done = mutate(() => {
      overlay.rules.resets.push({ id, subject, from, no });
    });
    return done ? id : null;
  },

  updateReset(id, patch) {
    const target = overlay.rules.resets.find((x) => x.id === id);
    if (!target) return false;
    const changes = plainObject(patch);
    return mutate(() => {
      if (own(changes, 'from')) {
        const from = normalizeISODate(changes.from);
        if (from) target.from = from;
      }
      if (own(changes, 'subject')) target.subject = asText(changes.subject).trim() || target.subject;
      const no = asNumber(changes.no);
      if (no !== null) target.no = no;
    });
  },

  removeReset(id) {
    if (!overlay.rules.resets.some((x) => x.id === id)) return false;
    return mutate(() => { overlay.rules.resets = overlay.rules.resets.filter((x) => x.id !== id); });
  },

  setWeekdays(subject, list) {
    const key = asText(subject).trim();
    if (!key) return false;
    const days = Array.isArray(list)
      ? [...new Set(list.map(Number).filter((n) => n >= 0 && n <= 6))].sort()
      : [];
    return mutate(() => { overlay.rules.weekdays[key] = days; });
  },


  subject(key) {
    return (state.base.subjects || []).find((item) => item.key === key) || null;
  },

  getDay,
  getLesson,
  filterLessons,

  production(iso) {
    return mergedProduction(iso);
  },

  setProduction(iso, patch) {
    const key = String(iso || '');
    if (!key) return fail('يوم غير صالح');
    const changes = plainObject(patch);
    const done = mutate(() => {
      const current = mergedProduction(key);
      const next = { ...(overlay.production[key] || {}), ...changes };
      let hasLesson = current.has_lesson;
      if (own(changes, 'has_lesson')) hasLesson = Boolean(changes.has_lesson);
      else if (own(changes, 'status')) hasLesson = statusHasLesson(changes.status);
      next.has_lesson = hasLesson;
      if (!own(changes, 'status')) next.status = hasLesson ? STATUS_YES : STATUS_NO;
      if (!hasLesson) STAGE_KEYS.forEach((stage) => { next[stage] = false; });
      overlay.production[key] = next;
    });
    return done ? mergedProduction(key) : null;
  },

  updateProduction(iso, patch) {
    return store.setProduction(iso, patch);
  },

  slot(iso, index) {
    return mergedSlot(iso, index);
  },

  setSlot(iso, index, patch) {
    const key = String(iso || '');
    const position = Number(index);
    if (!key || !Number.isInteger(position) || position < 0) return fail('موضع غير صالح');
    mutate(() => {
      const list = Array.isArray(overlay.slots[key]) ? overlay.slots[key].slice() : [];
      while (list.length <= position) list.push(null);
      list[position] = { ...(list[position] || {}), ...plainObject(patch) };
      overlay.slots[key] = list;
    });
    return mergedSlot(key, position);
  },

  note(iso) {
    return currentNote(iso);
  },

  setNote(iso, text) {
    const key = String(iso || '');
    if (!key) return fail('يوم غير صالح');
    mutate(() => {
      overlay.days[key] = { ...(overlay.days[key] || {}), note: asText(text) };
    });
    return currentNote(key);
  },

  /* ---------- days ---------- */

  addDay(input = {}) {
    const data = plainObject(input);
    const iso = normalizeISODate(data.date);
    if (!iso) return fail('تاريخ غير صالح');
    if (getDay(iso)) return fail('اليوم موجود مسبقاً');
    const dayNo = asNumber(data.day_no);
    const done = mutate(() => {
      overlay.days[iso] = {
        note: asText(data.note),
        weekday: typeof data.weekday === 'string' && data.weekday ? data.weekday : dateWeekday(iso),
        day_no: dayNo !== null ? dayNo : nextDayNo(),
        deleted: false
      };
    });
    return done ? getDay(iso) : null;
  },

  updateDay(date, patch) {
    const iso = normalizeISODate(date);
    if (!iso) return fail('تاريخ غير صالح');
    const changes = plainObject(patch);
    const done = mutate(() => {
      const next = { ...(overlay.days[iso] || {}) };
      if (own(changes, 'note')) next.note = asText(changes.note);
      if (typeof changes.weekday === 'string' && changes.weekday) next.weekday = changes.weekday;
      const dayNo = asNumber(changes.day_no);
      if (dayNo !== null) next.day_no = dayNo;
      overlay.days[iso] = next;
    });
    return done ? getDay(iso) : null;
  },

  deleteDay(date) {
    const iso = String(date || '');
    if (!getDay(iso)) return fail('اليوم غير موجود');
    const done = mutate(() => {
      overlay.days[iso] = { ...(overlay.days[iso] || {}), deleted: true };
    });
    return done;
  },

  /* ---------- lessons ---------- */

  addLesson(input = {}) {
    const data = plainObject(input);
    const iso = normalizeISODate(data.date);
    const subject = asText(data.subject).trim();
    if (!iso || !subject) return fail('بيانات الدرس غير مكتملة');
    const id = newId('x');
    const done = mutate(() => {
      if (!getDay(iso)) {
        overlay.days[iso] = {
          ...(overlay.days[iso] || {}),
          weekday: dateWeekday(iso),
          day_no: nextDayNo(),
          deleted: false
        };
      }
      overlay.lessons[id] = {
        date: iso,
        subject,
        no: asNumber(data.no),
        no_sheet: asNumber(data.no_sheet),
        book: asText(data.book) || null,
        topic: asText(data.topic) || null,
        reciter: asText(data.reciter) || null,
        url: asText(data.url) || null,
        tg_id: null,
        corrected: false,
        in_sheet: false
      };
    });
    return done ? findLessonById(id) : null;
  },

  updateLesson(id, patch) {
    const key = String(id || '');
    const current = findLessonById(key);
    if (!current) return fail('الدرس غير موجود');
    const changes = plainObject(patch);
    const done = mutate(() => {
      const next = { ...current, ...changes, id: key };
      if (own(changes, 'no')) next.no = asNumber(changes.no);
      if (own(changes, 'no_sheet')) next.no_sheet = asNumber(changes.no_sheet);
      if (own(changes, 'date')) {
        const iso = normalizeISODate(changes.date);
        if (iso) next.date = iso;
      }
      if (own(changes, 'subject') && asText(changes.subject).trim()) {
        next.subject = asText(changes.subject).trim();
      }
      overlay.lessons[key] = next;
    });
    return done ? findLessonById(key) : null;
  },

  deleteLesson(id) {
    const key = String(id || '');
    if (!findLessonById(key)) return fail('الدرس غير موجود');
    return mutate(() => {
      if (state.baseLessonIds.has(key)) {
        if (!overlay.lessonDeletes.includes(key)) overlay.lessonDeletes.push(key);
        delete overlay.lessons[key];
      } else {
        delete overlay.lessons[key];
        overlay.lessonDeletes = overlay.lessonDeletes.filter((item) => item !== key);
      }
    });
  },

  /* ---------- sermons ---------- */

  addSermon(input = {}) {
    const data = plainObject(input);
    const iso = normalizeISODate(data.date);
    if (!iso) return fail('تاريخ الخطبة غير صالح');
    const id = newId('x');
    const done = mutate(() => {
      overlay.sermons[id] = {
        date: iso,
        month: asText(data.month) || monthName(iso),
        preacher: asText(data.preacher),
        title: asText(data.title),
        idea: asText(data.idea),
        link: asText(data.link),
        axes: asText(data.axes)
      };
    });
    return done ? state.sermons.find((item) => item.id === id) || null : null;
  },

  updateSermon(id, patch) {
    const key = String(id || '');
    const current = state.sermons.find((item) => item.id === key);
    if (!current) return fail('الخطبة غير موجودة');
    const changes = plainObject(patch);
    const done = mutate(() => {
      const next = { ...current, ...changes, id: key };
      const iso = normalizeISODate(changes.date);
      if (iso) next.date = iso;
      overlay.sermons[key] = next;
    });
    return done ? state.sermons.find((item) => item.id === key) || null : null;
  },

  deleteSermon(id) {
    const key = String(id || '');
    if (!state.sermons.some((item) => item.id === key)) return fail('الخطبة غير موجودة');
    const isBase = (state.base.sermons || []).some((item) => item.id === key);
    return mutate(() => {
      if (isBase && !overlay.sermonDeletes.includes(key)) overlay.sermonDeletes.push(key);
      delete overlay.sermons[key];
      if (!isBase) overlay.sermonDeletes = overlay.sermonDeletes.filter((item) => item !== key);
    });
  },

  /* ---------- fatwas ---------- */

  addFatwa(input = {}) {
    const data = plainObject(input);
    const iso = normalizeISODate(data.date);
    if (!iso) return fail('تاريخ الفتوى غير صالح');
    const id = newId('x');
    const done = mutate(() => {
      overlay.fatwas[id] = {
        date: iso,
        no: asText(data.no),
        mufti: asText(data.mufti),
        text: asText(data.text),
        category: asText(data.category),
        subcategory: asText(data.subcategory),
        summary: asText(data.summary),
        link: asText(data.link)
      };
    });
    return done ? state.fatwas.find((item) => item.id === id) || null : null;
  },

  updateFatwa(id, patch) {
    const key = String(id || '');
    const current = state.fatwas.find((item) => item.id === key);
    if (!current) return fail('الفتوى غير موجودة');
    const changes = plainObject(patch);
    const done = mutate(() => {
      const next = { ...current, ...changes, id: key };
      const iso = normalizeISODate(changes.date);
      if (iso) next.date = iso;
      overlay.fatwas[key] = next;
    });
    return done ? state.fatwas.find((item) => item.id === key) || null : null;
  },

  deleteFatwa(id) {
    const key = String(id || '');
    if (!state.fatwas.some((item) => item.id === key)) return fail('الفتوى غير موجودة');
    const isBase = (state.base.fatwas || []).some((item) => item.id === key);
    return mutate(() => {
      if (isBase && !overlay.fatwaDeletes.includes(key)) overlay.fatwaDeletes.push(key);
      delete overlay.fatwas[key];
      if (!isBase) overlay.fatwaDeletes = overlay.fatwaDeletes.filter((item) => item !== key);
    });
  },

  /* ---------- editors ---------- */

  setEditors(list) {
    mutate(() => {
      overlay.editors = cleanList(Array.isArray(list) ? list : []);
    });
    return state.editors;
  },

  addEditor(name) {
    const value = asText(name).trim();
    if (!value) return fail('اسم المحرر فارغ');
    mutate(() => {
      overlay.editors = cleanList([...(state.editors || []), value]);
    });
    return state.editors;
  },

  renameEditor(oldName, newName) {
    const from = asText(oldName).trim();
    const to = asText(newName).trim();
    if (!from || !to) return fail('اسم المحرر فارغ');
    mutate(() => {
      overlay.editors = cleanList((state.editors || []).map((name) => (name === from ? to : name)));
      if (!overlay.editors.includes(to)) overlay.editors.push(to);
      const patchFor = (iso) => {
        const baseDay = state.baseDayIndex.get(iso) || null;
        const base = baseDay && baseDay.production ? baseDay.production : {};
        const current = { ...base, ...(overlay.production[iso] || {}) };
        const next = { ...(overlay.production[iso] || {}) };
        let touched = false;
        ['editor', 'publisher'].forEach((key) => {
          if (current[key] === from) {
            next[key] = to;
            touched = true;
          }
        });
        return touched ? next : null;
      };
      state.days.forEach((day) => {
        const next = patchFor(day.date);
        if (next) overlay.production[day.date] = next;
      });
    });
    return state.editors;
  },

  deleteEditor(name) {
    const value = asText(name).trim();
    if (!value) return fail('اسم المحرر فارغ');
    mutate(() => {
      overlay.editors = cleanList((state.editors || []).filter((item) => item !== value));
    });
    return state.editors;
  },

  /* ---------- prefs ---------- */

  toggle(subjectKey) {
    const hidden = new Set(overlay.prefs.hiddenSubjects || []);
    if (hidden.has(subjectKey)) hidden.delete(subjectKey);
    else hidden.add(subjectKey);
    overlay.prefs = { ...overlay.prefs, hiddenSubjects: [...hidden] };
    saveOverlay();
    notify();
    return !hidden.has(subjectKey);
  },

  /* ---------- overlay I/O ---------- */

  exportOverlay() {
    return JSON.stringify(overlay, null, 2);
  },

  importOverlay(text) {
    let parsed = text;
    if (typeof text === 'string') {
      try {
        parsed = JSON.parse(text);
      } catch (err) {
        console.warn('[store] overlay import is not JSON', err);
        return false;
      }
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      console.warn('[store] overlay import has a bad shape');
      return false;
    }
    const incoming = normalizeOverlay(parsed);
    return mutate(() => {
      const next = emptyOverlay();
      Object.keys(overlay.days).forEach((iso) => {
        next.days[iso] = { ...(overlay.days[iso] || {}) };
      });
      Object.keys(incoming.days).forEach((iso) => {
        next.days[iso] = { ...(next.days[iso] || {}), ...incoming.days[iso] };
      });
      Object.keys(overlay.production).forEach((iso) => {
        next.production[iso] = { ...(overlay.production[iso] || {}) };
      });
      Object.keys(incoming.production).forEach((iso) => {
        next.production[iso] = { ...(next.production[iso] || {}), ...incoming.production[iso] };
      });
      Object.keys(overlay.slots).forEach((iso) => {
        next.slots[iso] = (overlay.slots[iso] || []).slice();
      });
      Object.keys(incoming.slots).forEach((iso) => {
        const merged = (next.slots[iso] || []).slice();
        (incoming.slots[iso] || []).forEach((patch, index) => {
          if (!patch) return;
          while (merged.length <= index) merged.push(null);
          merged[index] = { ...(merged[index] || {}), ...patch };
        });
        next.slots[iso] = merged;
      });
      next.lessons = { ...overlay.lessons, ...incoming.lessons };
      next.sermons = { ...overlay.sermons, ...incoming.sermons };
      next.fatwas = { ...overlay.fatwas, ...incoming.fatwas };
      next.lessonDeletes = cleanList([...overlay.lessonDeletes, ...incoming.lessonDeletes]);
      next.sermonDeletes = cleanList([...overlay.sermonDeletes, ...incoming.sermonDeletes]);
      next.fatwaDeletes = cleanList([...overlay.fatwaDeletes, ...incoming.fatwaDeletes]);
      next.editors = incoming.editors === null ? overlay.editors : incoming.editors;
      next.prefs = {
        ...overlay.prefs,
        ...incoming.prefs,
        hiddenSubjects: cleanList([
          ...(overlay.prefs.hiddenSubjects || []),
          ...(incoming.prefs.hiddenSubjects || [])
        ])
      };
      overlay = next;
    });
  },

  snapshot() {
    return JSON.stringify(overlay);
  },

  undo() {
    if (!undoStack.length) return false;
    const previous = undoStack.pop();
    try {
      overlay = normalizeOverlay(JSON.parse(previous));
    } catch (err) {
      console.warn('[store] undo snapshot unreadable', err);
      return false;
    }
    saveOverlay();
    rebuild();
    notify();
    return true;
  },

  resetOverlay() {
    overlay = emptyOverlay();
    undoStack.length = 0;
    try {
      localStorage.removeItem(OVERLAY_KEY);
    } catch (err) {
      console.warn('[store] overlay key not removed', err);
    }
    saveOverlay();
    rebuild();
    notify();
    return true;
  },

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  todayISO,
  formatDate,
  weekday,
  addDays,
  isoToDate,
  dateToISO
};

export { store };
store.ready = loadData();
