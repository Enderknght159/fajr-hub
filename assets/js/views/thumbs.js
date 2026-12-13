/* دروس الفجر — الصور المصغرة (thumbs.js)
   استوديو توليد ثمبنيلات الدروس: حسب اليوم أو حسب الدرس، معاينة مباشرة،
   تنزيل PNG فرادى أو ملف ZIP. يعتمد على محرّك assets/js/thumbnails.js. */

const STYLE_ID = 'fajr-thumbs-view-style';

const CSS = `
.v-thumbs{display:flex;flex-direction:column;gap:16px;}
.v-thumbs .thumbs-head{display:flex;flex-direction:column;gap:8px;}
.v-thumbs .thumbs-head__row{display:flex;align-items:center;flex-wrap:wrap;gap:10px;}
.v-thumbs .thumbs-title{font-family:var(--font-display);font-size:clamp(1.5rem,3vw,1.95rem);line-height:1.25;color:var(--green-deep);}
.v-thumbs .thumbs-sub{margin:0;max-width:88ch;font-size:13px;line-height:1.7;color:var(--muted);}
.v-thumbs .thumbs-controls{display:flex;align-items:center;flex-wrap:wrap;gap:10px;}
.v-thumbs .thumbs-controls .spacer{flex:1;}
.v-thumbs .thumbs-family{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0;max-width:100%;}
.v-thumbs .thumbs-family .segmented{max-width:100%;}
.v-thumbs .thumbs-hint{margin:0;font-size:12px;line-height:1.6;color:var(--muted);}
.v-thumbs .thumbs-progress{font-size:12.5px;line-height:1.6;color:var(--green-deep);}
.v-thumbs .thumbs-progress:empty{display:none;}
.v-thumbs .thumbs-body{display:flex;flex-direction:column;gap:16px;}
.v-thumbs .thumbs-pane{display:flex;flex-direction:column;gap:14px;}
.v-thumbs .thumbs-pane[hidden]{display:none;}
.v-thumbs .card__head{flex-wrap:wrap;}
.v-thumbs .thumbs-daybar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px;}
.v-thumbs .thumbs-daybar .spacer{flex:1;}
.v-thumbs .thumbs-date{display:inline-flex;align-items:center;padding-inline:10px;border:1px solid var(--line-strong);border-radius:12px;background:var(--paper);color:var(--green-deep);}
.v-thumbs .thumbs-date:focus-within{border-color:var(--green);box-shadow:var(--ring);}
.v-thumbs .thumbs-date .input{width:auto;min-height:40px;padding:0;border:0;background:transparent;box-shadow:none;}
.v-thumbs .thumbs-note{display:flex;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:12px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--radius);background:var(--cream-2);}
.v-thumbs .thumbs-note .i{flex:none;margin-top:3px;color:var(--gold-deep);}
.v-thumbs .thumbs-note p{flex:1;min-width:180px;margin:0;font-size:13.5px;line-height:1.7;}
.v-thumbs .thumbs-list{display:flex;flex-direction:column;gap:10px;}
.v-thumbs .thumbs-item{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--cream-2);}
.v-thumbs .thumbs-item.is-off{background:var(--paper);opacity:.7;}
.v-thumbs .thumbs-item__check{width:22px;height:22px;margin-top:3px;accent-color:var(--green-deep);}
.v-thumbs .thumbs-item__body{display:flex;flex-direction:column;gap:6px;min-width:0;}
.v-thumbs .thumbs-item__head{display:flex;align-items:center;flex-wrap:wrap;gap:8px;}
.v-thumbs .thumbs-item__name{font-size:14px;color:var(--green-ink);cursor:pointer;}
.v-thumbs .thumbs-item__topic{margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12.5px;line-height:1.65;color:var(--muted);}
.v-thumbs .thumbs-item__fields{display:flex;flex-direction:column;gap:6px;min-width:0;}
.v-thumbs .thumbs-item__book{display:flex;align-items:center;gap:8px;min-width:0;max-width:520px;}
.v-thumbs .thumbs-item__book .input{min-height:38px;font-size:13px;}
.v-thumbs .thumbs-item__booklabel{flex:none;font-size:11.5px;color:var(--muted);}
.v-thumbs .thumbs-previews{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));}
.v-thumbs .thumbs-previews.is-scroll{max-height:560px;overflow:auto;padding-inline-end:4px;}
.v-thumbs .thumbs-preview{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--cream-2);}
.v-thumbs .thumbs-shot{display:block;width:100%;padding:0;border:0;border-radius:9px;background:var(--cream);line-height:0;cursor:zoom-in;}
.v-thumbs .thumbs-shot canvas{display:block;width:100%;max-width:100%;height:auto;aspect-ratio:16/9;}
.v-thumbs .thumbs-preview__meta{display:flex;align-items:center;justify-content:space-between;gap:8px;}
.v-thumbs .thumbs-preview__meta .btn{flex:none;}
.v-thumbs .thumbs-preview__title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:var(--green-ink);}
.v-thumbs .thumbs-preview.is-failed .thumbs-shot{border:1px dashed var(--danger);}
.v-thumbs .thumbs-actions{margin-top:14px;}
.v-thumbs .thumbs-split{display:grid;gap:14px;align-items:start;}
.v-thumbs .thumbs-search{display:grid;gap:8px;grid-template-columns:minmax(0,1fr);margin-bottom:10px;}
.v-thumbs .thumbs-searchbox{position:relative;display:flex;align-items:center;}
.v-thumbs .thumbs-searchbox .i{position:absolute;inset-inline-start:12px;width:18px;height:18px;color:var(--muted);pointer-events:none;}
.v-thumbs .thumbs-searchbox .input{padding-inline-start:38px;}
.v-thumbs .thumbs-results{display:flex;flex-direction:column;gap:6px;max-height:440px;overflow:auto;margin-bottom:10px;padding-inline-end:4px;}
.v-thumbs .thumbs-result{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--paper);text-align:start;}
.v-thumbs .thumbs-result:hover{border-color:var(--line-strong);background:var(--cream-2);}
.v-thumbs .thumbs-result.is-active{border-color:var(--green);background:var(--green-tint);}
.v-thumbs .thumbs-result__main{display:flex;flex:1;flex-direction:column;gap:2px;min-width:0;}
.v-thumbs .thumbs-result__title{font-size:13.5px;color:var(--green-ink);}
.v-thumbs .thumbs-result__topic{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;color:var(--muted);}
.v-thumbs .thumbs-result__date{flex:none;font-size:11.5px;color:var(--muted);font-variant-numeric:tabular-nums;}
.v-thumbs .thumbs-two{display:grid;grid-template-columns:1fr 1fr;gap:0 12px;}
.v-thumbs .thumbs-blank{display:flex;flex-direction:column;align-items:center;gap:8px;padding:34px 16px;border:1.5px dashed rgba(0,104,67,.2);border-radius:var(--radius);background:var(--cream-2);text-align:center;font-size:13px;line-height:1.7;color:var(--muted);}
.v-thumbs .thumbs-blank .i{width:30px;height:30px;color:var(--gold-deep);}
@media (max-width:520px){.v-thumbs .thumbs-item__book{flex-direction:column;align-items:stretch;}}
@media (max-width:480px){.v-thumbs .thumbs-two{grid-template-columns:1fr;}}
@media (max-width:400px){.v-thumbs .thumbs-family .segmented{width:100%;}.v-thumbs .thumbs-family .segmented button{flex:1;min-height:36px;}}
@media (min-width:560px){.v-thumbs .thumbs-search{grid-template-columns:minmax(0,1fr) 180px;}}
@media (min-width:900px){.v-thumbs .thumbs-split{grid-template-columns:minmax(0,1fr) minmax(0,1fr);}}
`;

const PAGE_SIZE = 40;
const PREVIEW_SCALE = 0.45;
const PREVIEW_LIMIT = 6;
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

let teardown = null;

export default {
  id: 'thumbs',
  title: 'الصور المصغرة',
  icon: 'i-thumbs',
  async mount(root, ctx) {
    const studio = createStudio(root, ctx);
    teardown = () => studio.stop();
    await studio.start();
  },
  unmount() {
    const stop = teardown;
    teardown = null;
    if (typeof stop === 'function') stop();
  }
};

function createStudio(root, ctx) {
  const { el, h, toast, openModal, router, store, debounce, fmt } = ctx;

  let running = false;
  let T = null;
  let C = null;
  let styleEl = null;
  let family = 'green';
  let mode = 'day';
  let dateISO = '';
  let items = [];
  let busy = false;
  let token = 0;
  let rafId = 0;
  let selection = null;
  let draft = null;
  let lessonCard = null;
  let query = '';
  let filter = '';
  let limit = PAGE_SIZE;
  let activeDatesCache = null;

  const timers = new Set();
  const modals = new Set();
  const progressNodes = [];
  const refs = {};

  const queueDayPreview = debounce(() => {
    if (running) paintDayPreviews();
  }, 220);
  const queueLessonPreview = debounce(() => {
    if (running) paintLessonPreview();
  }, 220);
  const runSearch = debounce(() => {
    if (!running) return;
    query = refs.searchInput ? refs.searchInput.value : '';
    limit = PAGE_SIZE;
    renderLessonResults();
  }, 220);
  const writeURL = debounce(() => {
    if (running) writeURLNow();
  }, 600);

  /* ---------- helpers ---------- */

  function icon(id) {
    return h(`<svg class="i" aria-hidden="true" focusable="false"><use href="#${id}"></use></svg>`);
  }

  function validISO(value) {
    return typeof value === 'string' && ISO_RE.test(value);
  }

  function dmy(iso) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    return match ? `${Number(match[3])}-${Number(match[2])}-${match[1]}` : '';
  }

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (running) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function sleep(ms) {
    return new Promise((resolve) => later(resolve, ms));
  }

  function nextFrame() {
    return new Promise((resolve) => {
      rafId = requestAnimationFrame(() => resolve());
    });
  }

  function errorText(err) {
    const message = err && err.message ? String(err.message) : '';
    return message || 'تعذّر توليد الصورة. أعد المحاولة.';
  }

  function blank(iconId, text) {
    const node = el('div', { class: 'thumbs-blank' });
    node.append(icon(iconId), el('span', null, text));
    return node;
  }

  function statusNode() {
    const node = el('span', { class: 'thumbs-progress', role: 'status', 'aria-live': 'polite' });
    progressNodes.push(node);
    return node;
  }

  function setProgress(text) {
    progressNodes.forEach((node) => { node.textContent = text || ''; });
  }

  function subjectInfo(key) {
    const engineList = T && Array.isArray(T.SUBJECTS) ? T.SUBJECTS : [];
    const engine = engineList.find((item) => item.key === key);
    const stored = store.subject(key);
    return {
      key,
      name: (engine && engine.name) || (stored && stored.name) || String(key || '—'),
      book: (engine && engine.book) || (stored && stored.book) || '',
      hasPlate: engine ? !!engine.hasPlate : !!(stored && stored.has_plate)
    };
  }

  function isGeneric(subjectKey, book) {
    const info = subjectInfo(subjectKey);
    if (!info.hasPlate) return true;
    if (!T) return false;
    return T.normalizeBook(book || '') !== T.normalizeBook(info.book || '');
  }

  function activeDates() {
    if (!activeDatesCache) {
      activeDatesCache = store.days
        .filter((day) => Array.isArray(day.lessons) && day.lessons.length)
        .map((day) => day.date)
        .sort();
    }
    return activeDatesCache;
  }

  function nearestLessonDate(iso) {
    const target = store.isoToDate(iso);
    if (!target) return '';
    const time = target.getTime();
    let best = '';
    let bestDiff = Infinity;
    activeDates().forEach((date) => {
      const parsed = store.isoToDate(date);
      if (!parsed) return;
      const diff = Math.abs(parsed.getTime() - time);
      if (diff <= bestDiff) {
        bestDiff = diff;
        best = date;
      }
    });
    return best;
  }

  function defaultDate() {
    const today = store.todayISO();
    const day = store.getDay(today);
    if (day && Array.isArray(day.lessons) && day.lessons.length) return today;
    return nearestLessonDate(today) || today;
  }

  function readParams() {
    const raw = String(location.hash || '');
    const index = raw.indexOf('?');
    return new URLSearchParams(index === -1 ? '' : raw.slice(index + 1));
  }

  function findLesson(subjectKey, number, date) {
    const wanted = Number(number);
    if (!subjectKey || !Number.isFinite(wanted)) return null;
    if (validISO(date)) {
      const exact = store.getLesson(`${date}|${subjectKey}|${wanted}`);
      if (exact) return exact;
    }
    const list = store.lessons;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const lesson = list[i];
      if (lesson.subject === subjectKey && (lesson.no === wanted || lesson.no_sheet === wanted)) return lesson;
    }
    return null;
  }

  function rowKey(lesson) {
    return lesson ? `${lesson.date}|${lesson.subject}|${lesson.no}` : '';
  }

  function injectStyle() {
    const existing = document.getElementById(STYLE_ID);
    if (existing) {
      styleEl = existing;
      return;
    }
    styleEl = el('style', { id: STYLE_ID }, CSS);
    document.head.append(styleEl);
  }

  /* ---------- shell ---------- */

  function loadingCard() {
    return el('div', { class: 'card' },
      el('div', { class: 'view-loading' },
        el('span', { class: 'skeleton', style: { width: '40%' } }),
        el('span', { class: 'skeleton skeleton--card' })
      ),
      el('p', { class: 'thumbs-hint', style: { marginTop: '10px' } }, 'جارٍ تجهيز الخطوط والقوالب…')
    );
  }

  function buildShell() {
    root.replaceChildren();
    const wrap = el('div', { class: 'v-thumbs' });
    refs.wrap = wrap;

    const seg = el('div', { class: 'segmented', role: 'group', 'aria-label': 'طريقة الاختيار' });
    refs.btnDay = el('button', { type: 'button', 'aria-pressed': mode === 'day' ? 'true' : 'false' }, 'حسب اليوم');
    refs.btnLesson = el('button', { type: 'button', 'aria-pressed': mode === 'lesson' ? 'true' : 'false' }, 'حسب الدرس');
    refs.btnDay.addEventListener('click', () => switchMode('day'));
    refs.btnLesson.addEventListener('click', () => switchMode('lesson'));
    seg.append(refs.btnDay, refs.btnLesson);

    const reset = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
    reset.append(icon('i-refresh'), 'إعادة ضبط');
    reset.addEventListener('click', resetAll);

    const famSeg = el('div', { class: 'segmented thumbs-family', role: 'group', 'aria-label': 'نوع القالب' });
    refs.btnGreen = el('button', { type: 'button', 'aria-pressed': family === 'green' ? 'true' : 'false' }, 'بطاقات المونتاج');
    refs.btnCard = el('button', { type: 'button', 'aria-pressed': family === 'card' ? 'true' : 'false' }, 'بطاقات النشر');
    refs.btnGreen.addEventListener('click', () => switchFamily('green'));
    refs.btnCard.addEventListener('click', () => switchFamily('card'));
    famSeg.append(refs.btnGreen, refs.btnCard);

    const controls = el('div', { class: 'thumbs-controls' },
      seg,
      famSeg,
      reset,
      el('span', { class: 'spacer' }),
      el('span', { class: 'thumbs-hint' }, 'المقاس ', el('span', { class: 'ltr' }, '1920×1080'), ' — PNG')
    );

    const head = el('header', { class: 'thumbs-head' },
      el('div', { class: 'thumbs-head__row' }, el('h1', { class: 'thumbs-title' }, 'الصور المصغرة')),
      el('p', { class: 'thumbs-sub' }, 'ولّد صور الدروس جاهزة للنشر — حسب اليوم أو حسب الدرس — ونزّلها فرادى أو في ملف ZIP واحد.'),
      controls
    );

    refs.body = el('div', { class: 'thumbs-body' }, loadingCard());
    wrap.append(head, refs.body);
    root.append(wrap);
  }

  /* ---------- engine ---------- */

  async function bootEngine() {
    try {
      if (family === 'card') {
        const mod = await import('../cards.js');
        if (!mod || typeof mod.preloadCards !== 'function' || typeof mod.renderCard !== 'function') {
          throw new Error('محرّك بطاقات النشر غير متاح');
        }
        await mod.preloadCards();
        C = mod;
        return true;
      }
      const mod = await ctx.thumbs;
      if (!mod || typeof mod.preload !== 'function' || typeof mod.renderThumb !== 'function') {
        throw new Error('محرّك الصور غير متاح');
      }
      await mod.preload();
      T = mod;
      return true;
    } catch (err) {
      if (family === 'card') C = null;
      else T = null;
      if (running) renderEngineError(err);
      return false;
    }
  }

  function renderEngineError(err) {
    refs.body.replaceChildren();
    const card = el('section', { class: 'card problem-card' });
    const mark = el('span', { class: 'problem-card__icon', 'aria-hidden': 'true' });
    mark.append(icon('i-warn'));
    const retry = el('button', { class: 'btn btn-primary btn-sm', type: 'button' });
    retry.append(icon('i-refresh'), 'إعادة المحاولة');
    retry.addEventListener('click', async () => {
      retry.disabled = true;
      refs.body.replaceChildren(loadingCard());
      const ok = await bootEngine();
      if (!running) return;
      if (ok) buildBody();
    });
    card.append(
      mark,
      el('h2', { class: 'section-title' }, 'تعذّر تجهيز محرّك الصور'),
      el('p', { class: 'muted' }, 'لم تُحمَّل خطوط القوالب أو صور الخلفيات. تأكّد من الاتصال ثم أعد المحاولة.'),
      retry
    );
    if (err && err.message) {
      card.append(el('details', { class: 'problem-card__details' },
        el('summary', null, 'تفاصيل الخطأ'),
        el('pre', null, String(err.message))
      ));
    }
    refs.body.append(card);
  }

  /* ---------- URL + mode ---------- */

  function readURL() {
    const params = readParams();
    family = params.get('family') === 'card' ? 'card' : 'green';
    const wantDate = params.get('date') || '';
    const wantSubject = params.get('subject') || '';
    const wantNo = params.get('no') || '';
    dateISO = validISO(wantDate) ? wantDate : defaultDate();
    if (wantSubject && wantNo) {
      mode = 'lesson';
      const lesson = findLesson(wantSubject, wantNo, wantDate);
      if (lesson) setSelection(lesson, true);
    } else {
      mode = 'day';
    }
  }

  function writeURLNow() {
    if (!running) return;
    const fam = family === 'card' ? '&family=card' : '';
    let path = 'thumbs';
    if (mode === 'day' && validISO(dateISO)) {
      path = `thumbs?date=${dateISO}${fam}`;
    } else if (mode === 'lesson' && selection) {
      path = `thumbs?subject=${encodeURIComponent(selection.subject)}&no=${encodeURIComponent(selection.no)}&date=${selection.date}${fam}`;
    } else {
      return;
    }
    if (location.hash === `#/${path}`) return;
    router.go(path);
  }

  function applyMode() {
    if (refs.btnDay) {
      refs.btnDay.setAttribute('aria-pressed', mode === 'day' ? 'true' : 'false');
      refs.btnLesson.setAttribute('aria-pressed', mode === 'lesson' ? 'true' : 'false');
    }
    if (refs.dayPane) refs.dayPane.hidden = mode !== 'day';
    if (refs.lessonPane) refs.lessonPane.hidden = mode !== 'lesson';
    applyFamily();
  }

  function applyFamily() {
    if (refs.btnGreen) refs.btnGreen.setAttribute('aria-pressed', family === 'green' ? 'true' : 'false');
    if (refs.btnCard) refs.btnCard.setAttribute('aria-pressed', family === 'card' ? 'true' : 'false');
  }

  async function switchFamily(next) {
    if (family === next || busy) return;
    family = next;
    applyFamily();
    refs.body.replaceChildren(loadingCard());
    const ok = await bootEngine();
    if (!running || !ok) return;
    buildBody();
    writeURLNow();
  }

  function switchMode(next) {
    if (mode === next) return;
    mode = next;
    if (next === 'day' && selection && validISO(selection.date) && selection.date !== dateISO) {
      dateISO = selection.date;
      renderDayView();
    }
    applyMode();
    if (next === 'lesson' && refs.searchInput) {
      try {
        refs.searchInput.focus({ preventScroll: true });
      } catch (err) {
        refs.searchInput.focus();
      }
    }
    writeURL();
  }

  function resetAll() {
    if (busy) {
      toast('انتظر انتهاء التوليد الحالي', 'info');
      return;
    }
    setProgress('');
    if (mode === 'day') {
      dateISO = defaultDate();
      renderDayView();
    } else {
      selection = null;
      draft = null;
      query = '';
      filter = '';
      limit = PAGE_SIZE;
      if (refs.searchInput) refs.searchInput.value = '';
      if (refs.filterSelect) refs.filterSelect.value = '';
      renderLessonResults();
      renderLessonSelection();
    }
    writeURL();
    toast('أُعيد الضبط إلى الوضع الافتراضي', 'ok');
  }

  /* ---------- body ---------- */

  function buildBody() {
    if (!refs.body) return;
    progressNodes.length = 0;
    refs.body.replaceChildren();
    buildDayPane();
    buildLessonPane();
    refs.body.append(refs.dayPane, refs.lessonPane);
    renderDayView();
    renderLessonResults();
    renderLessonSelection();
    applyMode();
    updateBusyUI();
  }

  /* ---------- day pane ---------- */

  function buildDayPane() {
    const pane = el('div', { class: 'thumbs-pane' });

    const card = el('section', { class: 'card' });
    refs.dayBadge = el('span', { class: 'badge badge--muted' }, '—');
    card.append(el('div', { class: 'card__head' }, el('h2', null, 'دروس اليوم'), refs.dayBadge));

    const bar = el('div', { class: 'thumbs-daybar' });
    const dateWrap = el('label', { class: 'thumbs-date' });
    refs.dateInput = el('input', { class: 'input', type: 'date', 'aria-label': 'تاريخ الدرس' });
    refs.dateInput.addEventListener('change', () => {
      if (validISO(refs.dateInput.value)) goToDate(refs.dateInput.value);
    });
    dateWrap.append(refs.dateInput);

    const prev = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'السابق');
    const next = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'التالي');
    const today = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, 'اليوم');
    prev.addEventListener('click', () => stepDay(-1));
    next.addEventListener('click', () => stepDay(1));
    today.addEventListener('click', () => goToDate(store.todayISO()));
    bar.append(dateWrap, prev, next, today, el('span', { class: 'spacer' }));

    refs.noticeHost = el('div');
    refs.checklistHost = el('div');
    card.append(bar, refs.noticeHost, refs.checklistHost);

    const previewCard = el('section', { class: 'card' });
    refs.previewCount = el('span', { class: 'badge badge--muted' }, '—');
    previewCard.append(
      el('div', { class: 'card__head' }, el('h2', null, 'المعاينة'), refs.previewCount)
    );

    refs.previewHost = el('div', { class: 'thumbs-previews' });
    const actions = el('div', { class: 'row thumbs-actions' });
    refs.zipBtn = el('button', { class: 'btn btn-primary', type: 'button' });
    refs.zipBtn.append(icon('i-download'), 'تحميل المحدد ZIP');
    refs.allBtn = el('button', { class: 'btn btn-ghost', type: 'button' });
    refs.allBtn.append(icon('i-download'), 'تحميل الكل PNG');
    refs.zipBtn.addEventListener('click', downloadZip);
    refs.allBtn.addEventListener('click', downloadAll);
    actions.append(refs.zipBtn, refs.allBtn, statusNode());

    previewCard.append(refs.previewHost, actions);
    pane.append(card, previewCard);
    refs.dayPane = pane;
  }

  function goToDate(iso) {
    if (!validISO(iso)) return;
    dateISO = iso;
    renderDayView();
    writeURL();
  }

  function stepDay(direction) {
    const dates = activeDates();
    let target = '';
    if (direction < 0) {
      for (let i = dates.length - 1; i >= 0; i -= 1) {
        if (dates[i] < dateISO) {
          target = dates[i];
          break;
        }
      }
    } else {
      for (let i = 0; i < dates.length; i += 1) {
        if (dates[i] > dateISO) {
          target = dates[i];
          break;
        }
      }
    }
    if (!target) {
      toast(direction < 0 ? 'لا يوجد يوم دروس قبل هذا التاريخ' : 'لا يوجد يوم دروس بعد هذا التاريخ', 'info');
      return;
    }
    goToDate(target);
  }

  function loadItems() {
    const day = store.getDay(dateISO);
    const lessons = day && Array.isArray(day.lessons) ? day.lessons : [];
    items = lessons.map((lesson, index) => {
      const info = subjectInfo(lesson.subject);
      const book = (lesson.book && String(lesson.book).trim()) || info.book || '';
      const title = (lesson.topic && String(lesson.topic).trim()) || book || info.name;
      return { index, lesson, info, book, title, selected: true };
    });
  }

  function renderDayView() {
    if (!refs.dayPane) return;
    loadItems();
    refs.dateInput.value = dateISO;
    refs.dayBadge.textContent = `${store.weekday(dateISO)} · ${store.formatDate(dateISO)}`;
    renderNotice();
    renderChecklist();
    paintDayPreviews();
    updateDayActions();
  }

  function renderNotice() {
    refs.noticeHost.replaceChildren();
    const day = store.getDay(dateISO);
    if (day && Array.isArray(day.lessons) && day.lessons.length) return;
    const note = el('div', { class: 'thumbs-note', role: 'status' });
    note.append(icon('i-info'), el('p', null, `لا يوجد درس مسجّل في ${store.formatDate(dateISO)} (${store.weekday(dateISO)}).`));
    const nearest = nearestLessonDate(dateISO);
    if (nearest && nearest !== dateISO) {
      const go = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, `أقرب يوم دروس: ${store.formatDate(nearest)}`);
      go.addEventListener('click', () => goToDate(nearest));
      note.append(go);
    }
    refs.noticeHost.append(note);
  }

  function renderChecklist() {
    refs.checklistHost.replaceChildren();
    refs.previewCount.textContent = '—';
    if (!items.length) {
      refs.checklistHost.append(blank('i-thumbs', 'لا توجد دروس لعرضها في هذا اليوم.'));
      return;
    }
    const list = el('div', { class: 'thumbs-list' });
    items.forEach((item) => list.append(makeItemRow(item)));
    refs.checklistHost.append(list);
  }

  function makeItemRow(item) {
    const row = el('div', { class: `thumbs-item${item.selected ? '' : ' is-off'}` });
    const checkId = `th-item-${item.index}`;
    const check = el('input', {
      class: 'thumbs-item__check', type: 'checkbox', id: checkId, checked: item.selected
    });
    check.addEventListener('change', () => {
      item.selected = check.checked;
      row.classList.toggle('is-off', !check.checked);
      paintDayPreviews();
      updateDayActions();
    });

    const badge = el('span', { class: 'badge badge--gold' }, 'قالب عام');
    badge.hidden = !isGeneric(item.lesson.subject, item.book);

    const book = el('input', {
      class: 'input', type: 'text', value: item.book,
      'aria-label': `عنوان كتاب ${item.info.name}`
    });
    book.addEventListener('input', () => {
      item.book = book.value;
      badge.hidden = !isGeneric(item.lesson.subject, item.book);
      queueDayPreview();
    });

    const title = el('input', {
      class: 'input', type: 'text', value: item.title,
      'aria-label': `عنوان درس ${item.info.name}`
    });
    title.addEventListener('input', () => {
      item.title = title.value;
      queueDayPreview();
    });

    row.append(
      check,
      el('div', { class: 'thumbs-item__body' },
        el('div', { class: 'thumbs-item__head' },
          el('label', { class: 'thumbs-item__name', for: checkId }, `${item.info.name} · الدرس (${fmt(item.lesson.no)})`),
          badge
        ),
        el('div', { class: 'thumbs-item__book' },
          el('span', { class: 'thumbs-item__booklabel' }, 'العنوان'),
          title
        ),
        el('div', { class: 'thumbs-item__book' },
          el('span', { class: 'thumbs-item__booklabel' }, 'الكتاب'),
          book
        )
      )
    );
    return row;
  }

  function selectedItems() {
    return items.filter((item) => item.selected);
  }

  function subjectCounts(list) {
    const counts = new Map();
    list.forEach((item) => {
      const key = item.lesson.subject;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }

  function nameFor(item, counts) {
    const base = family === 'card' && C
      ? `بطاقة_${C.cardFilenameFor({ subjectKey: item.lesson.subject, dateISO })}`
      : T.filenameFor({ subjectKey: item.lesson.subject, dateISO });
    const total = counts.get(item.lesson.subject) || 1;
    if (total <= 1) return base;
    return base.replace(/\.png$/i, `_الدرس-${item.lesson.no}.png`);
  }

  function dayOpts(item) {
    return {
      subjectKey: item.lesson.subject,
      lessonNo: item.lesson.no,
      dateISO,
      book: item.book,
      title: item.title || item.info.name,
      filename: nameFor(item, subjectCounts(selectedItems()))
    };
  }

  function paintDayPreviews() {
    if (!refs.previewHost) return;
    const chosen = selectedItems();
    const stamp = ++token;
    refs.previewHost.replaceChildren();
    refs.previewHost.classList.toggle('is-scroll', chosen.length > 4);
    refs.previewCount.textContent = items.length ? `${fmt(chosen.length)} من ${fmt(items.length)} محددة` : '—';
    if (!chosen.length) {
      refs.previewHost.classList.remove('is-scroll');
      refs.previewHost.append(blank('i-thumbs', 'حدّد درسًا واحدًا على الأقل لعرض المعاينة.'));
      return;
    }
    const shown = chosen.slice(0, PREVIEW_LIMIT);
    const cards = [];
    shown.forEach((item) => {
      const card = makePreviewCard({
        title: item.info.name,
        meta: `الدرس (${fmt(item.lesson.no)})`,
        onOpen: () => openLightbox(dayOpts(item)),
        onDownload: () => downloadFrom(dayOpts(item))
      });
      cards.push({ canvas: card.canvas, node: card.node, opts: dayOpts(item) });
      refs.previewHost.append(card.node);
    });
    if (chosen.length > shown.length) {
      refs.previewHost.append(el('p', { class: 'thumbs-hint' },
        `+${fmt(chosen.length - shown.length)} دروس أخرى محددة — تُصدَّر كاملة مع الملف.`));
    }
    paintCards(cards, stamp);
  }

  function updateDayActions() {
    const count = selectedItems().length;
    if (refs.zipBtn) refs.zipBtn.disabled = busy || count === 0;
    if (refs.allBtn) refs.allBtn.disabled = busy || count === 0;
  }

  /* ---------- previews ---------- */

  function makePreviewCard({ title, meta, onOpen, onDownload }) {
    const node = el('div', { class: 'thumbs-preview' });
    const shot = el('button', {
      class: 'thumbs-shot', type: 'button', 'aria-label': `عرض ${title} — ${meta} بالحجم الكامل`
    });
    const canvas = el('canvas');
    shot.append(canvas);
    shot.addEventListener('click', onOpen);

    const download = el('button', { class: 'btn btn-ghost btn-xs', type: 'button', dataset: { download: '1' } });
    download.append(icon('i-download'), 'تحميل');
    download.disabled = busy;
    download.addEventListener('click', onDownload);

    node.append(
      shot,
      el('div', { class: 'thumbs-preview__meta' },
        el('span', { class: 'thumbs-preview__title' }, `${title} · ${meta}`),
        download
      )
    );
    return { node, canvas };
  }

  function drawInto(canvas, opts, scale) {
    try {
      if (family === 'card') {
        if (!C) return false;
        C.renderCard(canvas, {
          subjectKey: opts.subjectKey,
          lessonNo: opts.lessonNo,
          dateISO: opts.dateISO,
          title: opts.title,
          bookTitle: opts.book,
          scale
        });
        return true;
      }
      if (!T) return false;
      T.renderThumb(canvas, {
        subjectKey: opts.subjectKey,
        lessonNo: opts.lessonNo,
        dateISO: opts.dateISO,
        bookTitle: opts.book,
        scale
      });
      return true;
    } catch (err) {
      return false;
    }
  }

  async function paintCards(cards, stamp) {
    for (const card of cards) {
      if (!running || stamp !== token) return;
      await nextFrame();
      if (!running || stamp !== token) return;
      if (!drawInto(card.canvas, card.opts, PREVIEW_SCALE)) card.node.classList.add('is-failed');
    }
  }

  function openLightbox(opts) {
    const canvas = el('canvas', {
      style: { display: 'block', width: '100%', height: 'auto', borderRadius: '10px', background: 'var(--cream)' }
    });
    const body = el('div', { class: 'stack' },
      canvas,
      el('p', { class: 'muted small' },
        `${opts.title || ''} · الدرس (${fmt(opts.lessonNo)}) · ${store.formatDate(opts.dateISO)}`)
    );
    let modal = null;
    modal = openModal({
      title: 'معاينة الصورة المصغرة',
      body,
      actions: [
        { label: 'تحميل PNG', kind: 'primary', onClick: () => { downloadFrom(opts); return false; } },
        { label: 'إغلاق', kind: 'ghost' }
      ],
      onClose: () => { if (modal) modals.delete(modal); }
    });
    modals.add(modal);
    drawInto(canvas, opts, 1);
  }

  /* ---------- busy + downloads ---------- */

  function updateBusyUI() {
    if (!refs.wrap) return;
    refs.wrap.classList.toggle('is-busy', busy);
    refs.wrap.setAttribute('aria-busy', busy ? 'true' : 'false');
    refs.wrap.querySelectorAll('[data-download]').forEach((node) => { node.disabled = busy; });
    const count = selectedItems().length;
    if (refs.zipBtn) refs.zipBtn.disabled = busy || count === 0;
    if (refs.allBtn) refs.allBtn.disabled = busy || count === 0;
    if (refs.lessonDownload) refs.lessonDownload.disabled = busy || !selection;
  }

  async function downloadFrom(opts) {
    if (!running || busy) return;
    if (!validISO(opts.dateISO)) {
      toast('اختر تاريخًا صحيحًا للدرس', 'error');
      return;
    }
    busy = true;
    updateBusyUI();
    setProgress('جارٍ التوليد…');
    try {
      if (family === 'card') {
        if (!C) throw new Error('محرّك البطاقة غير جاهز');
        await C.downloadCardOne({
          subjectKey: opts.subjectKey,
          lessonNo: opts.lessonNo,
          dateISO: opts.dateISO,
          title: opts.title,
          bookTitle: opts.book
        }, opts.filename);
      } else {
        await T.downloadOne({
          subjectKey: opts.subjectKey,
          lessonNo: opts.lessonNo,
          dateISO: opts.dateISO,
          bookTitle: opts.book
        }, opts.filename);
      }
      if (!running) return;
      setProgress('');
      toast('تم تنزيل الصورة المصغرة', 'ok');
    } catch (err) {
      if (!running) return;
      setProgress('');
      toast(errorText(err), 'error');
    } finally {
      if (running) {
        busy = false;
        updateBusyUI();
      }
    }
  }

  async function downloadZip() {
    if (!running || busy) return;
    const chosen = selectedItems();
    if (!chosen.length) {
      toast('حدّد درسًا واحدًا على الأقل', 'error');
      return;
    }
    busy = true;
    updateBusyUI();
    setProgress('جارٍ التوليد…');
    try {
      const counts = subjectCounts(chosen);
      const payload = chosen.map((item) => ({
        subjectKey: item.lesson.subject,
        lessonNo: item.lesson.no,
        dateISO,
        title: item.title,
        bookTitle: item.book,
        book: item.book,
        filename: nameFor(item, counts)
      }));
      if (family === 'card') {
        if (!C) throw new Error('محرّك البطاقة غير جاهز');
        await C.downloadCardsZip(payload, `بطاقات_${dmy(dateISO)}.zip`);
      } else {
        await T.downloadZip(payload, `ثمبنيلات_${dmy(dateISO)}.zip`);
      }
      if (!running) return;
      setProgress('');
      toast(`تم تنزيل ${fmt(chosen.length)} صورة في ملف ZIP`, 'ok');
    } catch (err) {
      if (!running) return;
      setProgress('');
      toast(errorText(err), 'error');
    } finally {
      if (running) {
        busy = false;
        updateBusyUI();
      }
    }
  }

  async function downloadAll() {
    if (!running || busy) return;
    const chosen = selectedItems();
    if (!chosen.length) {
      toast('حدّد درسًا واحدًا على الأقل', 'error');
      return;
    }
    busy = true;
    updateBusyUI();
    const counts = subjectCounts(chosen);
    try {
      for (let i = 0; i < chosen.length; i += 1) {
        if (!running) return;
        setProgress(`جارٍ التوليد… (${fmt(i + 1)}/${fmt(chosen.length)})`);
        const item = chosen[i];
        if (family === 'card') {
          if (!C) throw new Error('محرّك البطاقة غير جاهز');
          await C.downloadCardOne({
            subjectKey: item.lesson.subject,
            lessonNo: item.lesson.no,
            dateISO,
            title: item.title,
            bookTitle: item.book
          }, nameFor(item, counts));
        } else {
          await T.downloadOne({
            subjectKey: item.lesson.subject,
            lessonNo: item.lesson.no,
            dateISO,
            bookTitle: item.book
          }, nameFor(item, counts));
        }
        await sleep(400);
      }
      if (!running) return;
      setProgress('');
      toast(`تم تنزيل ${fmt(chosen.length)} صورة`, 'ok');
    } catch (err) {
      if (!running) return;
      setProgress('');
      toast(errorText(err), 'error');
    } finally {
      if (running) {
        busy = false;
        updateBusyUI();
      }
    }
  }

  /* ---------- lesson pane ---------- */

  function buildLessonPane() {
    const pane = el('div', { class: 'thumbs-pane thumbs-split' });

    const searchCard = el('section', { class: 'card' });
    searchCard.append(el('div', { class: 'card__head' },
      el('h2', null, 'اختر درسًا'),
      el('span', { class: 'thumbs-hint' }, `${fmt(store.lessons.length)} درسًا`)
    ));

    refs.searchInput = el('input', {
      class: 'input', type: 'search', placeholder: 'ابحث بالموضوع أو الكتاب أو القارئ',
      'aria-label': 'البحث في الدروس', 'data-search': 'true'
    });
    refs.searchInput.addEventListener('input', () => runSearch());
    const searchBox = el('div', { class: 'thumbs-searchbox' }, icon('i-search'), refs.searchInput);

    refs.filterSelect = el('select', { class: 'select', 'aria-label': 'تصفية بالمادة' });
    refs.filterSelect.append(el('option', { value: '' }, 'كل المواد'));
    store.subjects.forEach((item) => refs.filterSelect.append(el('option', { value: item.key }, item.name)));
    refs.filterSelect.addEventListener('change', () => {
      filter = refs.filterSelect.value;
      limit = PAGE_SIZE;
      renderLessonResults();
    });

    refs.count = el('p', { class: 'thumbs-hint' }, '');
    refs.resultsHost = el('div', { class: 'thumbs-results' });
    refs.more = el('button', { class: 'btn btn-ghost btn-sm btn-block', type: 'button' }, 'عرض المزيد');
    refs.more.hidden = true;
    refs.more.addEventListener('click', () => {
      limit += PAGE_SIZE;
      renderLessonResults();
    });

    searchCard.append(
      el('div', { class: 'thumbs-search' }, searchBox, refs.filterSelect),
      refs.count,
      refs.resultsHost,
      refs.more
    );

    refs.formHost = el('div');
    refs.previewCard = el('section', { class: 'card' });
    refs.lessonPreview = el('div');
    refs.previewCard.append(
      el('div', { class: 'card__head' }, el('h2', null, 'المعاينة'), statusNode()),
      refs.lessonPreview
    );
    refs.previewCard.hidden = true;

    const side = el('div', { class: 'stack' }, refs.formHost, refs.previewCard);
    pane.append(searchCard, side);
    refs.lessonPane = pane;
  }

  function byDateDesc(a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    const sa = (T ? T.SUBJECTS.findIndex((s) => s.key === a.subject) : -1);
    const sb = (T ? T.SUBJECTS.findIndex((s) => s.key === b.subject) : -1);
    const orderA = sa === -1 ? 99 : sa;
    const orderB = sb === -1 ? 99 : sb;
    if (orderA !== orderB) return orderA - orderB;
    return (b.no || 0) - (a.no || 0);
  }

  function renderLessonResults() {
    if (!refs.resultsHost) return;
    const list = store.filterLessons({ q: query, subject: filter }).slice().sort(byDateDesc);
    const total = list.length;
    const shown = list.slice(0, limit);
    refs.resultsHost.replaceChildren();
    if (!total) {
      refs.resultsHost.append(blank('i-search', 'لا توجد نتائج مطابقة. جرّب كلمة أخرى.'));
    } else {
      shown.forEach((lesson) => refs.resultsHost.append(makeResultRow(lesson)));
    }
    refs.count.textContent = total ? `عرض ${fmt(shown.length)} من ${fmt(total)} درسًا` : 'لا نتائج';
    refs.more.hidden = shown.length >= total;
  }

  function makeResultRow(lesson) {
    const info = subjectInfo(lesson.subject);
    const key = rowKey(lesson);
    const active = selection !== null && rowKey(selection) === key;
    const button = el('button', {
      class: `thumbs-result${active ? ' is-active' : ''}`,
      type: 'button',
      'aria-pressed': active ? 'true' : 'false',
      dataset: { lesson: key }
    });
    button.append(
      el('span', { class: 'thumbs-result__main' },
        el('span', { class: 'thumbs-result__title' }, `${info.name} · الدرس (${fmt(lesson.no)})`),
        el('span', { class: 'thumbs-result__topic' }, lesson.topic || 'بدون موضوع مسجّل')
      ),
      el('span', { class: 'thumbs-result__date' }, store.formatDate(lesson.date))
    );
    button.addEventListener('click', () => setSelection(lesson));
    return button;
  }

  function syncResultsActive() {
    if (!refs.resultsHost) return;
    const active = rowKey(selection);
    refs.resultsHost.querySelectorAll('[data-lesson]').forEach((node) => {
      const on = node.dataset.lesson === active;
      node.classList.toggle('is-active', on);
      node.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setSelection(lesson, quiet) {
    selection = lesson || null;
    if (selection) {
      const info = subjectInfo(selection.subject);
      draft = {
        no: selection.no === null || selection.no === undefined ? '' : String(selection.no),
        date: selection.date || dateISO,
        book: (selection.book && String(selection.book).trim()) || info.book || '',
        title: (selection.topic && String(selection.topic).trim())
          || (selection.book && String(selection.book).trim()) || info.name
      };
    } else {
      draft = null;
    }
    if (quiet || !refs.lessonPane) return;
    syncResultsActive();
    renderLessonSelection();
    writeURL();
  }

  function lessonNumber() {
    const raw = draft ? String(draft.no).trim() : '';
    if (!raw) return 0;
    const value = Number(raw);
    return Number.isFinite(value) ? value : 0;
  }

  function currentLessonOpts() {
    const info = selection ? subjectInfo(selection.subject) : { name: '' };
    const dateValue = draft && validISO(draft.date) ? draft.date : (selection ? selection.date : '');
    let filename = '';
    if (selection) {
      filename = family === 'card' && C
        ? C.cardFilenameFor({ subjectKey: selection.subject, dateISO: dateValue })
        : (T ? T.filenameFor({ subjectKey: selection.subject, dateISO: dateValue }) : '');
    }
    return {
      subjectKey: selection ? selection.subject : '',
      lessonNo: lessonNumber(),
      dateISO: dateValue,
      book: draft ? draft.book : '',
      title: draft ? draft.title : info.name,
      filename
    };
  }

  function renderLessonSelection() {
    if (!refs.formHost) return;
    refs.formHost.replaceChildren();
    lessonCard = null;
    refs.lessonDownload = null;
    refs.lessonPreview.replaceChildren();

    if (!selection || !draft) {
      refs.previewCard.hidden = true;
      const card = el('section', { class: 'card' });
      card.append(blank('i-search', 'اختر درسًا من القائمة لعرض معاينته وضبط بياناته.'));
      refs.formHost.append(card);
      return;
    }

    const info = subjectInfo(selection.subject);
    refs.previewCard.hidden = false;

    const form = el('form', { class: 'card', novalidate: 'novalidate' });
    form.addEventListener('submit', (event) => event.preventDefault());

    const badge = el('span', { class: 'badge badge--gold' }, 'قالب عام');
    badge.hidden = !isGeneric(selection.subject, draft.book);

    const subjectInput = el('input', {
      id: 'th-subject', class: 'input', type: 'text', readonly: 'readonly', value: info.name
    });
    const numberInput = el('input', {
      id: 'th-no', class: 'input', type: 'number', min: '0', step: '1', inputmode: 'numeric', value: draft.no
    });
    const dateInput = el('input', {
      id: 'th-date', class: 'input', type: 'date', value: draft.date
    });
    const bookInput = el('input', {
      id: 'th-book', class: 'input', type: 'text', value: draft.book
    });
    const titleInput = el('input', {
      id: 'th-title', class: 'input', type: 'text', value: draft.title || ''
    });

    numberInput.addEventListener('input', () => {
      draft.no = numberInput.value;
      refreshLessonLabels();
      queueLessonPreview();
    });
    dateInput.addEventListener('change', () => {
      draft.date = dateInput.value;
      queueLessonPreview();
    });
    bookInput.addEventListener('input', () => {
      draft.book = bookInput.value;
      refreshLessonLabels();
      queueLessonPreview();
    });
    titleInput.addEventListener('input', () => {
      draft.title = titleInput.value;
      queueLessonPreview();
    });

    const download = el('button', { class: 'btn btn-primary', type: 'button', dataset: { download: '1' } });
    download.append(icon('i-download'), 'تحميل PNG');
    download.disabled = busy;
    download.addEventListener('click', () => downloadFrom(currentLessonOpts()));
    refs.lessonDownload = download;

    const restore = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' });
    restore.append(icon('i-refresh'), 'استعادة بيانات الدرس');
    restore.addEventListener('click', () => {
      setSelection(selection, true);
      renderLessonSelection();
      queueLessonPreview();
    });

    form.append(
      el('div', { class: 'card__head' }, el('h2', null, 'بيانات الصورة'), badge),
      el('div', { class: 'field' }, el('label', { for: 'th-subject' }, 'المادة'), subjectInput),
      el('div', { class: 'thumbs-two' },
        el('div', { class: 'field' }, el('label', { for: 'th-no' }, 'رقم الدرس'), numberInput),
        el('div', { class: 'field' }, el('label', { for: 'th-date' }, 'التاريخ'), dateInput)
      ),
      el('div', { class: 'field' },
        el('label', { for: 'th-book' }, 'عنوان الكتاب'),
        bookInput,
        el('span', { class: 'field__meta' }, `الكتاب المدمج في القالب: ${info.book || '—'}`)
      ),
      el('div', { class: 'field' },
        el('label', { for: 'th-title' }, 'عنوان الدرس'),
        titleInput,
        el('span', { class: 'field__meta' }, 'يُستخدم في فقاعات البطاقة؛ اتركه فارغًا لاستخدام العنوان المسجّل.')
      ),
      el('div', { class: 'row' }, download, restore, statusNode())
    );
    refs.formHost.append(form);
    refs.formBadge = badge;

    const card = makePreviewCard({
      title: info.name,
      meta: `الدرس (${fmt(lessonNumber())})`,
      onOpen: () => openLightbox(currentLessonOpts()),
      onDownload: () => downloadFrom(currentLessonOpts())
    });
    refs.lessonPreview.append(card.node);
    lessonCard = { canvas: card.canvas, node: card.node };
    paintLessonPreview();
  }

  function refreshLessonLabels() {
    if (refs.formBadge && selection) refs.formBadge.hidden = !isGeneric(selection.subject, draft.book);
    if (lessonCard) {
      const title = refs.lessonPreview.querySelector('.thumbs-preview__title');
      if (title && selection) {
        title.textContent = `${subjectInfo(selection.subject).name} · الدرس (${fmt(lessonNumber())})`;
      }
    }
  }

  function paintLessonPreview() {
    if (!lessonCard || !selection || !running) return;
    paintCards([{ canvas: lessonCard.canvas, node: lessonCard.node, opts: currentLessonOpts() }], ++token);
  }

  /* ---------- lifecycle ---------- */

  async function start() {
    running = true;
    injectStyle();
    readURL();
    buildShell();
    const ok = await bootEngine();
    if (!running || !ok) return;
    buildBody();
  }

  function stop() {
    running = false;
    token += 1;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
    [writeURL, runSearch, queueDayPreview, queueLessonPreview].forEach((fn) => {
      if (fn && typeof fn.cancel === 'function') fn.cancel();
    });
    [...modals].forEach((modal) => {
      try {
        modal.close();
      } catch (err) {
        /* already closed */
      }
    });
    modals.clear();
    if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    styleEl = null;
    refs.wrap = null;
  }

  return { start, stop };
}
