/* دروس الفجر — محرك توليد السلسلة
   يحوّل القواعد (أيام الأسبوع، الكتب، المونتير، الترقيم، فترات التوقف) إلى
   دروس مستقبلية قابلة للمعاينة، مع الإبقاء على البيانات المستوردة كمرجع. */

export const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const DAY_KEYS = ['0', '1', '2', '3', '4', '5', '6'];

export function isoToDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function dateToISO(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function addDays(iso, n) {
  const d = isoToDate(iso);
  if (!d) return iso;
  d.setDate(d.getDate() + Number(n || 0));
  return dateToISO(d);
}

export function dow(iso) {
  const d = isoToDate(iso);
  return d ? d.getDay() : -1;
}

function norm(value) {
  return String(value === null || value === undefined ? '' : value).trim();
}

function normBook(value) {
  return norm(value).replace(/[\u064B-\u065F\u0670]/g, '').replace(/^كتاب\s+/, '').replace(/\s+/g, ' ');
}

/* ---------------------------------------------------------------- */
/* القواعد الافتراضية من البيانات المستوردة                          */
/* ---------------------------------------------------------------- */

export function deriveRules(data) {
  const days = Array.isArray(data.days) ? data.days : [];
  const subjects = Array.isArray(data.subjects) ? data.subjects : [];
  const weekdays = {};
  const anchors = {};

  subjects.forEach((subject) => {
    const counts = {};
    let last = null;
    days.forEach((day) => {
      const iso = String(day.date || '');
      if (!iso) return;
      (day.lessons || []).forEach((lesson) => {
        if (lesson.subject !== subject.key) return;
        const d = dow(iso);
        counts[d] = (counts[d] || 0) + 1;
        if (!last || iso > last.date) {
          last = { date: iso, no: lesson.no, book: lesson.book || subject.book || '' };
        }
      });
    });
    weekdays[subject.key] = (() => {
      const values = Object.keys(counts).map((d) => [Number(d), counts[d]]);
      const max = Math.max(0, ...values.map((x) => x[1]));
      return values.filter((x) => x[1] >= Math.max(2, max * 0.5)).map((x) => x[0]).sort((a, b) => a - b);
    })();
    anchors[subject.key] = last;
  });

  const editorCounts = {};
  days.forEach((day) => {
    const e = day.production && day.production.editor;
    if (!e) return;
    const d = dow(day.date);
    editorCounts[d] = editorCounts[d] || {};
    editorCounts[d][e] = (editorCounts[d][e] || 0) + 1;
  });
  const map = {};
  Object.keys(editorCounts).forEach((d) => {
    map[d] = Object.entries(editorCounts[d]).sort((a, b) => b[1] - a[1])[0][0];
  });

  const books = [];
  subjects.forEach((subject) => {
    (subject.books || []).forEach((range, index) => {
      books.push({
        id: `book-${subject.key}-${index}`,
        subject: subject.key,
        from: range.from,
        book: range.name,
        base: true
      });
    });
  });

  const stops = [];
  if (anchors.term && anchors.term.date) {
    stops.push({
      id: 'stop-term-end',
      from: addDays(anchors.term.date, 1),
      to: '',
      reason: 'انتهت سلسلة مصطلح الحديث وبدأت أصول الفقه',
      subject: 'term',
      base: true
    });
  }

  return {
    weekdays,
    anchors,
    editors: [{ id: 'editor-base', from: (data.meta && data.meta.date_min) || '', map, base: true }],
    stops,
    books,
    resets: []
  };
}

export function mergeRules(base, overlay) {
  const o = overlay || {};
  const weekdays = { ...(base.weekdays || {}) };
  Object.keys(o.weekdays || {}).forEach((key) => {
    if (Array.isArray(o.weekdays[key])) weekdays[key] = o.weekdays[key].slice();
  });
  const mergeList = (a, b) => [...(a || []), ...(b || [])].filter((x) => x && x.id);
  return {
    weekdays,
    anchors: base.anchors || {},
    editors: mergeList(base.editors, o.editors),
    stops: mergeList(base.stops, o.stops),
    books: mergeList(base.books, o.books),
    resets: mergeList(base.resets, o.resets)
  };
}

/* ---------------------------------------------------------------- */
/* القواعد                                                           */
/* ---------------------------------------------------------------- */

function latestByFrom(list, fromField = 'from') {
  return (list || []).filter((x) => x && x[fromField]).sort((a, b) => String(b[fromField]).localeCompare(String(a[fromField])));
}

export function editorFor(rules, iso) {
  const list = latestByFrom(rules.editors).filter((r) => r.from <= iso);
  if (!list.length) return '';
  return (list[0].map && list[0].map[String(dow(iso))]) || '';
}

export function bookFor(rules, subject, iso) {
  const list = latestByFrom(rules.books).filter((r) => r.subject === subject && r.from <= iso);
  return list.length ? list[0].book : '';
}

export function isStopped(rules, iso, subject) {
  return (rules.stops || []).some((stop) => {
    if (!stop || !stop.from) return false;
    if (stop.to ? (iso < stop.from || iso > stop.to) : (iso < stop.from)) return false;
    if (stop.subject && stop.subject !== subject) return false;
    return true;
  });
}

export function stopFor(rules, iso, subject = null) {
  const list = (rules.stops || []).filter((stop) => {
    if (!stop || !stop.from) return false;
    return stop.to ? (iso >= stop.from && iso <= stop.to) : (iso >= stop.from);
  });
  if (subject) return list.find((stop) => !stop.subject || stop.subject === subject) || null;
  return list.find((stop) => !stop.subject) || null;
}

export function latestReset(rules, subject, iso) {
  const list = latestByFrom(
    (rules.resets || []).filter((r) => r.subject === subject && r.from <= iso)
  );
  return list[0] || null;
}

/* ---------------------------------------------------------------- */
/* التوليد                                                           */
/* ---------------------------------------------------------------- */

const MAX_DAYS = 500;

export function projectSubject(rules, subject, horizon) {
  const anchor = rules.anchors && rules.anchors[subject];
  if (!anchor || !anchor.date) return [];
  const weekdays = rules.weekdays[subject] || [];
  if (!weekdays.length) return [];

  let date = anchor.date;
  let no = Number(anchor.no) || 0;
  let appliedReset = null;
  const out = [];

  for (let i = 0; i < MAX_DAYS; i += 1) {
    date = addDays(date, 1);
    if (!date || date > horizon) break;
    if (!weekdays.includes(dow(date))) continue;
    if (isStopped(rules, date, subject)) continue;

    const reset = latestReset(rules, subject, date);
    if (reset && (!appliedReset || reset.id !== appliedReset.id)) {
      no = Number(reset.no) || 1;
      appliedReset = reset;
    } else {
      no += 1;
    }
    out.push({
      date,
      subject,
      no,
      book: bookFor(rules, subject, date) || anchor.book || '',
      editor: editorFor(rules, date),
      projected: true
    });
  }
  return out;
}

export function projectRange(rules, subjects, from, to) {
  const byDate = new Map();
  const horizon = to;
  (subjects || []).forEach((subject) => {
    projectSubject(rules, subject.key || subject, horizon).forEach((lesson) => {
      if (lesson.date < from) return;
      if (!byDate.has(lesson.date)) byDate.set(lesson.date, []);
      byDate.get(lesson.date).push(lesson);
    });
  });
  return byDate;
}

export function projectDay(rules, data, iso) {
  const subjects = Array.isArray(data.subjects) ? data.subjects : [];
  const lessons = [];
  subjects.forEach((subject) => {
    const list = projectSubject(rules, subject.key, iso);
    const hit = list.find((l) => l.date === iso);
    if (hit) lessons.push(hit);
  });
  const stop = stopFor(rules, iso);
  if (stop) {
    return { date: iso, weekday: WEEKDAYS[dow(iso)] || '', lessons: [], stop: true, reason: stop.reason || '', projected: true };
  }
  return {
    date: iso,
    weekday: WEEKDAYS[dow(iso)] || '',
    lessons,
    stop: false,
    reason: '',
    projected: true
  };
}

export function dayView(data, rules, iso, overlay) {
  const base = (data.days || []).find((day) => day.date === iso) || null;
  const titles = (overlay && overlay.titles) || {};
  const prodOverlay = (overlay && overlay.production && overlay.production[iso]) || {};
  const dayOverlay = (overlay && overlay.days && overlay.days[iso]) || {};
  const decorate = (lesson) => {
    const key = `${iso}|${lesson.subject}`;
    const book = bookFor(rules, lesson.subject, iso) || lesson.book || '';
    return {
      ...lesson,
      book,
      topic: titles[key] !== undefined ? titles[key] : (lesson.topic || null),
      editor: lesson.editor || editorFor(rules, iso)
    };
  };
  const editor = editorFor(rules, iso);

  if (base && Array.isArray(base.lessons) && base.lessons.length) {
    return {
      ...base,
      note: dayOverlay.note !== undefined ? dayOverlay.note : base.note || '',
      projected: false,
      lessons: base.lessons.map(decorate),
      production: {
        ...(base.production || {}),
        ...(editor ? { editor } : {}),
        ...prodOverlay
      }
    };
  }

  const projected = projectDay(rules, data, iso);
  if (projected.stop) return projected;

  if (projected.lessons.length) {
    return {
      ...projected,
      active: projected.lessons.length > 0,
      day_no: dayOverlay.day_no !== undefined ? dayOverlay.day_no : (base ? base.day_no : null),
      note: dayOverlay.note !== undefined ? dayOverlay.note : (base ? base.note || '' : ''),
      lessons: projected.lessons.map(decorate),
      production: {
        has_lesson: true,
        editor,
        publisher: '',
        needs_edit: true,
        edited: false,
        uploaded: false,
        published: false,
        audio_published: false,
        archived: false,
        archive_location: '',
        status: 'قادم',
        reel_ideas: false,
        content_archive: false,
        content_link: '',
        ...prodOverlay
      }
    };
  }

  return {
    ...(base || { date: iso, weekday: WEEKDAYS[dow(iso)] || '', lessons: [] }),
    note: dayOverlay.note !== undefined ? dayOverlay.note : (base ? base.note || '' : ''),
    production: { has_lesson: false, editor, ...prodOverlay },
    stop: false,
    reason: '',
    projected: true
  };
}
