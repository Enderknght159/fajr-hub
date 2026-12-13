/* دروس الفجر — store.js
   Loads data/app-data.json and keeps a local overlay (production, slots, notes, prefs)
   in localStorage. Every write notifies subscribers. Never throws on missing data:
   it records `error` and notifies so the shell can show a clear card. */

const DATA_PATH = '../../data/app-data.json';
const OVERLAY_KEY = 'fajr.hub.overlay.v1';
const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const PRODUCTION_DEFAULTS = {
  needs_edit: false, edited: false, uploaded: false, published: false,
  audio_published: false, archived: false, editor: '', publisher: '',
  archive_location: '', status: '', reel_ideas: false, content_archive: false,
  content_link: ''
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
  data: emptyData(),
  error: null
};

let overlay = readOverlay();
let dayIndex = new Map();

/* ---------- shape helpers ---------- */

function emptyData() {
  return { meta: {}, subjects: [], editors: [], days: [], lessons: [], sermons: [], fatwas: [] };
}

function plainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function normalizeOverlay(raw) {
  const source = plainObject(raw);
  const prefs = plainObject(source.prefs);
  const hidden = Array.isArray(prefs.hiddenSubjects)
    ? prefs.hiddenSubjects.filter((key) => typeof key === 'string')
    : [];
  return {
    production: plainObject(source.production),
    slots: plainObject(source.slots),
    notes: plainObject(source.notes),
    prefs: { ...prefs, hiddenSubjects: [...new Set(hidden)] }
  };
}

function readOverlay() {
  try {
    const raw = localStorage.getItem(OVERLAY_KEY);
    return normalizeOverlay(raw ? JSON.parse(raw) : {});
  } catch (err) {
    console.warn('[store] overlay unreadable, starting clean', err);
    return normalizeOverlay({});
  }
}

function saveOverlay() {
  try {
    localStorage.setItem(OVERLAY_KEY, JSON.stringify(overlay));
  } catch (err) {
    console.warn('[store] overlay not saved', err);
  }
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
  const subject = (state.data.subjects || []).find((item) => item.key === lesson.subject);
  const hay = normalizeArabic([
    lesson.topic, lesson.book, lesson.reciter, subject && subject.name,
    lesson.weekday, lesson.date, lesson.no, lesson.no_sheet
  ].filter((part) => part !== null && part !== undefined && part !== '').join(' '));
  hayCache.set(lesson, hay);
  return hay;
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
  const date = isoToDate(iso);
  return date ? WEEKDAYS[date.getDay()] : '';
}

function getDay(iso) {
  return dayIndex.get(String(iso)) || null;
}

function addDays(iso, count) {
  const date = isoToDate(iso);
  if (!date) return iso;
  date.setDate(date.getDate() + (Number(count) || 0));
  return dateToISO(date);
}

/* ---------- filtering ---------- */

function filterLessons(options = {}) {
  const query = options || {};
  const tokens = normalizeArabic(query.q).split(' ').filter(Boolean);
  const subjectKey = String(query.subject || '');
  const wantedBook = normalizeArabic(query.book);
  const wantedReciter = normalizeArabic(query.reciter);
  const from = String(query.from || '');
  const to = String(query.to || '');

  return (state.data.lessons || []).filter((lesson) => {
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

function getLesson(key) {
  if (!key) return null;
  const [date, subject, no] = String(key).split('|');
  if (!date || !subject) return null;
  const matches = (state.data.lessons || []).filter((lesson) => lesson.date === date && lesson.subject === subject);
  if (no === undefined || no === '') return matches[0] || null;
  const wanted = Number(no);
  return matches.find((lesson) => lesson.no === wanted)
    || matches.find((lesson) => lesson.no_sheet === wanted)
    || null;
}

/* ---------- merged views of the overlay ---------- */

function mergedProduction(iso) {
  const day = getDay(iso);
  return {
    ...PRODUCTION_DEFAULTS,
    ...(day && day.production ? day.production : {}),
    ...(overlay.production[iso] || {})
  };
}

function mergedSlot(iso, index) {
  const day = getDay(iso);
  const base = (day && Array.isArray(day.slots) ? day.slots[index] : null) || {};
  const patch = Array.isArray(overlay.slots[iso]) ? overlay.slots[iso][index] : null;
  return { ...base, ...(patch || {}) };
}

function currentNote(iso) {
  if (Object.prototype.hasOwnProperty.call(overlay.notes, iso)) return overlay.notes[iso];
  const day = getDay(iso);
  return day && day.note ? day.note : '';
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
    state.data = json;
    state.error = null;
    dayIndex = new Map(json.days.map((day) => [day.date, day]));
    notify();
  } catch (err) {
    state.error = err instanceof Error ? err : new Error(String(err));
    console.warn('[store] data unavailable', err);
    notify();
  }
}

/* ---------- public API ---------- */

export const store = {
  ready: null,
  get data() { return state.data; },
  get error() { return state.error; },
  get meta() { return state.data.meta || {}; },
  get subjects() { return state.data.subjects || []; },
  get days() { return state.data.days || []; },
  get lessons() { return state.data.lessons || []; },
  get sermons() { return state.data.sermons || []; },
  get fatwas() { return state.data.fatwas || []; },
  get editors() { return state.data.editors || []; },
  get prefs() { return overlay.prefs; },

  subject(key) {
    return (state.data.subjects || []).find((item) => item.key === key) || null;
  },

  getDay,
  getLesson,
  filterLessons,

  production(iso) {
    return mergedProduction(iso);
  },

  setProduction(iso, patch) {
    overlay.production[iso] = { ...(overlay.production[iso] || {}), ...(patch || {}) };
    saveOverlay();
    notify();
  },

  slot(iso, index) {
    return mergedSlot(iso, index);
  },

  setSlot(iso, index, patch) {
    const list = Array.isArray(overlay.slots[iso]) ? overlay.slots[iso].slice() : [];
    while (list.length <= index) list.push(null);
    list[index] = { ...(list[index] || {}), ...(patch || {}) };
    overlay.slots[iso] = list;
    saveOverlay();
    notify();
  },

  note(iso) {
    return currentNote(iso);
  },

  setNote(iso, text) {
    overlay.notes[iso] = String(text === null || text === undefined ? '' : text);
    saveOverlay();
    notify();
  },

  toggle(subjectKey) {
    const hidden = new Set(overlay.prefs.hiddenSubjects || []);
    if (hidden.has(subjectKey)) hidden.delete(subjectKey);
    else hidden.add(subjectKey);
    overlay.prefs = { ...overlay.prefs, hiddenSubjects: [...hidden] };
    saveOverlay();
    notify();
    return !hidden.has(subjectKey);
  },

  exportOverlay() {
    return JSON.stringify(overlay, null, 2);
  },

  importOverlay(text) {
    try {
      const parsed = typeof text === 'string' ? JSON.parse(text) : text;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('صيغة الملف غير صالحة');
      }
      const next = normalizeOverlay(parsed);
      overlay = {
        production: { ...overlay.production, ...next.production },
        slots: { ...overlay.slots, ...next.slots },
        notes: { ...overlay.notes, ...next.notes },
        prefs: {
          ...overlay.prefs,
          ...next.prefs,
          hiddenSubjects: [...new Set([
            ...(overlay.prefs.hiddenSubjects || []),
            ...next.prefs.hiddenSubjects
          ])]
        }
      };
      saveOverlay();
      notify();
      return true;
    } catch (err) {
      console.warn('[store] importOverlay failed', err);
      return false;
    }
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

store.ready = loadData();
