/* دروس الفجر — views/data.js
   «البيانات»: حالة المصدر، النسخ الاحتياطي المحلي، التصدير، وخطة الكتابة إلى Google Sheets. */

const OVERLAY_KEY = 'fajr.hub.overlay.v1';
const SAVE_KEY = 'fajr.hub.data.saved.v1';
const VERSION = '1.0.0';
const GITHUB_URL = 'https://github.com/Enderknght159/fajr-hub';

const STYLE = `
.v-data { display: flex; flex-direction: column; gap: 16px; }
.v-data__head {
  display: flex; flex-wrap: wrap; align-items: flex-end;
  justify-content: space-between; gap: 12px;
}
.v-data__head h1 { font-size: clamp(1.45rem, 2.6vw, 1.9rem); }
.v-data__head p { margin-top: 2px; font-size: 13px; }
.v-data__toolbar { margin: 0; }
.v-data__card { display: flex; flex-direction: column; gap: 12px; }
.v-data__card > .card__head { margin-bottom: 0; }
.v-data__card > .card__head .section-title { margin-bottom: 0; }
.v-data__lead { margin: 0; font-size: 13px; line-height: 1.75; color: var(--muted); }
.v-data__facts { display: flex; flex-wrap: wrap; gap: 10px 28px; }
.v-data__fact { display: flex; flex-direction: column; gap: 2px; min-width: 150px; }
.v-data__fact-label { font-size: 11.5px; color: var(--muted); }
.v-data__fact-value {
  font-size: 14px; color: var(--green-ink);
  font-variant-numeric: tabular-nums;
}
.v-data__stats {
  display: grid; gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(94px, 1fr));
}
.v-data__stats .kpi { padding: 11px 12px; }
.v-data__stats .kpi strong { font-size: 23px; }
.v-data__links { display: flex; flex-direction: column; }
.v-data__link {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 11px 0; border-top: 1px solid var(--line);
  color: inherit; text-decoration: none;
}
.v-data__link:first-child { border-top: 0; padding-top: 2px; }
.v-data__link:hover .v-data__link-title { color: var(--green); }
.v-data__link-icon {
  display: grid; place-items: center; flex: none;
  width: 34px; height: 34px;
  border: 1px solid var(--line); border-radius: 10px;
  background: var(--cream-2); color: var(--green-deep);
}
.v-data__link-icon .i { width: 17px; height: 17px; }
.v-data__link-body {
  display: flex; flex-direction: column; gap: 2px;
  flex: 1; min-width: 0;
}
.v-data__link-title {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
  font-size: 14px; color: var(--green-deep); line-height: 1.4;
}
.v-data__link-url {
  font-size: 11px; line-height: 1.5; color: var(--muted);
  direction: ltr; text-align: start; unicode-bidi: isolate;
  overflow-wrap: anywhere;
}
.v-data__mini {
  display: grid; gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
}
.v-data__mini-item {
  display: flex; flex-direction: column; gap: 2px;
  padding: 10px 12px;
  border: 1px solid var(--line); border-radius: var(--radius-sm);
  background: var(--cream-2);
}
.v-data__mini-item strong {
  font-family: var(--font-display); font-weight: 400;
  font-size: 17px; color: var(--green-deep);
  font-variant-numeric: tabular-nums; line-height: 1.35;
}
.v-data__mini-item span { font-size: 11.5px; color: var(--muted); line-height: 1.5; }
.v-data__actions { display: flex; flex-wrap: wrap; gap: 8px; }
.v-data__actions .btn { flex: 1 1 170px; }
.v-data__btn-danger { color: var(--danger); border-color: rgba(180, 68, 47, .35); }
.v-data__btn-danger:hover { background: var(--danger-tint); border-color: var(--danger); }
.v-data__export { display: flex; flex-direction: column; }
.v-data__export-row {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px;
  padding: 11px 0; border-top: 1px solid var(--line);
}
.v-data__export-row:first-child { border-top: 0; padding-top: 2px; }
.v-data__export-body {
  display: flex; flex-direction: column; gap: 2px;
  flex: 1 1 160px; min-width: 0;
}
.v-data__export-title { font-size: 14px; color: var(--green-ink); }
.v-data__export-desc { font-size: 11.5px; line-height: 1.55; color: var(--muted); }
.v-data__steps {
  list-style: none; margin: 0; padding: 0;
  display: flex; flex-direction: column; gap: 12px;
  counter-reset: vdata-step;
}
.v-data__step {
  counter-increment: vdata-step;
  display: grid; grid-template-columns: auto minmax(0, 1fr);
  gap: 10px; align-items: start;
}
.v-data__step::before {
  content: counter(vdata-step);
  display: grid; place-items: center;
  width: 26px; height: 26px; border-radius: 50%;
  border: 1px solid var(--line-strong);
  background: var(--gold-soft); color: #6f571f;
  font-size: 12.5px; line-height: 1;
  font-variant-numeric: tabular-nums;
}
.v-data__step strong {
  display: block; font-family: var(--font-display); font-weight: 400;
  font-size: 15px; color: var(--green-ink); line-height: 1.45;
}
.v-data__step p { margin: 2px 0 0; font-size: 12.5px; line-height: 1.75; color: var(--muted); }
.v-data__about { display: flex; flex-wrap: wrap; gap: 10px 28px; }
.v-data__offline-note {
  display: flex; align-items: center; gap: 8px;
  font-size: 12.5px; color: var(--muted);
}
.v-data__offline-note .i { width: 16px; height: 16px; color: var(--green-deep); }
@media (max-width: 479.98px) {
  .v-data__actions .btn { flex-basis: 100%; }
  .v-data__export-row .btn { flex: none; }
}
`;

/* ---------- helpers ---------- */

function icon(id, className = 'i') {
  return `<svg class="${className}" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
}

function safeGet(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch (err) {
    return '';
  }
}

function safeRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    /* التخزين غير متاح — لا شيء لمسحه */
  }
}

function markSaved() {
  try {
    localStorage.setItem(SAVE_KEY, new Date().toISOString());
  } catch (err) {
    /* التخزين ممتلئ أو محجوب */
  }
}

function stamp(iso) {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return { date: '—', time: '' };
  try {
    return {
      date: new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(date),
      time: new Intl.DateTimeFormat('ar-u-nu-latn', {
        hour: '2-digit', minute: '2-digit', hour12: false
      }).format(date)
    };
  } catch (err) {
    return { date: iso, time: '' };
  }
}

function overlayStats() {
  const raw = safeGet(OVERLAY_KEY);
  let bytes = 0;
  if (raw) {
    try {
      bytes = new Blob([raw]).size;
    } catch (err) {
      bytes = raw.length;
    }
  }
  const dates = new Set();
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      ['production', 'slots', 'notes'].forEach((key) => {
        const section = parsed && parsed[key];
        if (section && typeof section === 'object' && !Array.isArray(section)) {
          Object.keys(section).forEach((iso) => dates.add(iso));
        }
      });
    } catch (err) {
      /* ملف التخزين تالف — يبقى العدّ صفرًا */
    }
  }
  return { bytes, editedDays: dates.size, present: Boolean(raw) };
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 ك.ب';
  if (bytes < 1024) return `${bytes} بايت`;
  return `${(bytes / 1024).toFixed(1)} ك.ب`;
}

function downloadBlob(blob, filename) {
  let url = '';
  try {
    url = URL.createObjectURL(blob);
  } catch (err) {
    return false;
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}

function downloadText(text, filename, type = 'text/plain;charset=utf-8') {
  return downloadBlob(new Blob([text], { type }), filename);
}

/* ---------- CSV ---------- */

function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function buildCSV(headers, rows) {
  const lines = [headers, ...rows].map((row) => row.map(csvCell).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

function yesNo(value) {
  return value ? 'نعم' : 'لا';
}

function csvDate() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/* ---------- view ---------- */

export default {
  id: 'data',
  title: 'البيانات',
  icon: 'i-data',

  mount(root, ctx) {
    const { store, el, toast, confirmDialog, fmt } = ctx;

    const style = document.createElement('style');
    style.textContent = STYLE;
    root.append(style);

    const wrap = el('section', { class: 'v-data', 'aria-labelledby': 'data-title' });
    let unsubscribe = () => {};
    let disposed = false;

    const meta = store.meta || {};
    const counts = meta.counts || {};
    const count = (key, fallback) => {
      const value = counts[key];
      return Number.isFinite(value) ? value : fallback;
    };

    /* ----- toolbar + heading ----- */

    const head = el('div', { class: 'v-data__head' });
    const titles = el('div', null,
      el('h1', { id: 'data-title' }, 'البيانات'),
      el('p', { class: 'muted' }, 'حالة المصدر، النسخ الاحتياطي المحلي، والتصدير.')
    );
    const netBadge = el('span', { class: 'badge' }, navigator.onLine === false ? 'غير متصل' : 'متصل');
    if (navigator.onLine === false) netBadge.classList.add('badge--danger');

    const refreshButton = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' },
      el('span', { html: icon('i-refresh') }), 'تحديث البيانات');
    refreshButton.addEventListener('click', () => {
      refreshButton.disabled = true;
      toast('جارٍ إعادة تحميل البيانات من المصدر…', 'info');
      setTimeout(() => {
        if (disposed) return;
        const url = new URL(location.href);
        url.searchParams.set('v', String(Date.now()));
        location.replace(url.href);
      }, 250);
    });

    const checkButton = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' },
      el('span', { html: icon('i-link') }), 'فحص الاتصال');
    checkButton.addEventListener('click', () => {
      const online = navigator.onLine !== false;
      netBadge.textContent = online ? 'متصل' : 'غير متصل';
      netBadge.className = online ? 'badge' : 'badge badge--danger';
      if (online) toast('متصل بالإنترنت — يمكنك تحديث البيانات', 'ok');
      else toast('غير متصل — تُعرض آخر بيانات محفوظة في هذا المتصفح', 'error');
    });

    head.append(titles, el('div', { class: 'toolbar v-data__toolbar' }, refreshButton, checkButton, netBadge));
    wrap.append(head);

    /* ----- 1. source status ----- */

    const sourceCard = el('div', { class: 'card v-data__card' });
    const sourceHead = el('div', { class: 'card__head' }, el('h2', { class: 'section-title' }, 'حالة المصدر'));
    if (store.error) {
      sourceHead.append(el('span', { class: 'badge badge--danger' }, 'تعذّر تحميل الملف'));
    } else if (meta.generated_at) {
      sourceHead.append(el('span', { class: 'badge' }, 'محفوظ محليًا'));
    }
    sourceCard.append(sourceHead);

    const built = stamp(meta.generated_at);
    const facts = el('div', { class: 'v-data__facts' });
    const fact = (label, value) => el('div', { class: 'v-data__fact' },
      el('span', { class: 'v-data__fact-label' }, label),
      el('span', { class: 'v-data__fact-value' }, value)
    );
    const genTitle = meta.generated_at ? String(meta.generated_at) : '';
    const genValue = el('span', { dir: 'ltr', title: genTitle },
      built.time ? `${built.date} · ${built.time}` : built.date
    );
    facts.append(fact('تاريخ إنشاء البيانات', genValue));
    const range = meta.date_min && meta.date_max_active
      ? `${store.formatDate(meta.date_min)} — ${store.formatDate(meta.date_max_active)}`
      : '—';
    facts.append(fact('المدى الزمني', range));
    sourceCard.append(facts);

    const stats = el('div', { class: 'v-data__stats' });
    const kpi = (value, label) => el('div', { class: 'kpi' },
      el('strong', null, fmt(value)),
      el('span', null, label)
    );
    stats.append(
      kpi(count('days', store.days.length), 'يوم'),
      kpi(count('active_days', store.days.filter((day) => day.active).length), 'يوم نشط'),
      kpi(count('lessons', store.lessons.length), 'درس'),
      kpi(count('sermons', store.sermons.length), 'خطبة'),
      kpi(count('fatwas', store.fatwas.length), 'فتوى')
    );
    sourceCard.append(stats);

    const links = el('div', { class: 'v-data__links' });
    const linksData = [];
    if (meta.sheet_id) {
      linksData.push({
        href: `https://docs.google.com/spreadsheets/d/${encodeURIComponent(meta.sheet_id)}/edit`,
        icon: 'i-file',
        title: 'Google Sheet — الجدول المصدر',
        badge: 'مرجع للقراءة فقط حالياً'
      });
    }
    linksData.push({
      href: `https://t.me/${encodeURIComponent(meta.channel || 'abdkalrifaee')}`,
      icon: 'i-link',
      title: 'قناة التلغرام'
    });
    linksData.push({
      href: GITHUB_URL,
      icon: 'i-link',
      title: 'مستودع GitHub'
    });
    linksData.forEach((item) => {
      const link = el('a', {
        class: 'v-data__link',
        href: item.href,
        target: '_blank',
        rel: 'noopener noreferrer'
      });
      const mark = el('span', { class: 'v-data__link-icon', 'aria-hidden': 'true' });
      mark.innerHTML = icon(item.icon);
      const body = el('span', { class: 'v-data__link-body' });
      const title = el('span', { class: 'v-data__link-title' }, item.title);
      if (item.badge) title.append(el('span', { class: 'badge badge--gold' }, item.badge));
      body.append(
        title,
        el('span', { class: 'v-data__link-url' }, item.href.replace(/^https?:\/\//, ''))
      );
      link.append(mark, body);
      links.append(link);
    });
    sourceCard.append(links);
    wrap.append(sourceCard);

    /* ----- 2. local progress ----- */

    const localCard = el('div', { class: 'card v-data__card' });
    localCard.append(el('div', { class: 'card__head' },
      el('h2', { class: 'section-title' }, 'تقدّمك المحلي'),
      el('span', { class: 'badge badge--muted' }, 'هذا المتصفح فقط')
    ));
    const localBody = el('div', { class: 'stack' });
    localCard.append(localBody);

    const fileInput = el('input', {
      type: 'file',
      accept: '.json,application/json',
      hidden: true,
      'aria-hidden': 'true',
      tabindex: '-1'
    });

    function renderLocal() {
      localBody.replaceChildren();
      const info = overlayStats();
      const savedIso = safeGet(SAVE_KEY);
      const saved = stamp(savedIso);

      localBody.append(el('p', { class: 'v-data__lead' },
        'علامات الإنتاج والملاحظات التي تعدّلها تُحفظ في هذا المتصفح (localStorage) ولا تُرسل إلى أي خادم. '
        + 'النسخة الاحتياطية هي وسيلتك الوحيدة لنقلها إلى جهاز آخر.'
      ));

      const mini = el('div', { class: 'v-data__mini' });
      mini.append(
        el('div', { class: 'v-data__mini-item' },
          el('strong', null, formatBytes(info.bytes)),
          el('span', null, 'حجم التخزين المحلي')
        ),
        el('div', { class: 'v-data__mini-item' },
          el('strong', null, fmt(info.editedDays)),
          el('span', null, 'أيام عليها تعديلات')
        ),
        el('div', { class: 'v-data__mini-item' },
          el('strong', { dir: 'ltr' },
            savedIso && saved.time ? `${saved.date} · ${saved.time}` : 'غير مسجَّل'
          ),
          el('span', null, 'آخر حفظ محلي معروف')
        )
      );
      localBody.append(mini);

      const actions = el('div', { class: 'v-data__actions' });

      const exportButton = el('button', { class: 'btn btn-primary btn-sm', type: 'button' },
        el('span', { html: icon('i-download') }), 'تصدير نسخة احتياطية');
      exportButton.addEventListener('click', () => {
        const ok = downloadText(
          store.exportOverlay(),
          `نسخة-احتياطية-${store.todayISO()}.json`,
          'application/json;charset=utf-8'
        );
        if (ok) {
          markSaved();
          renderLocal();
          toast('تم تنزيل النسخة الاحتياطية', 'ok');
        } else {
          toast('تعذّر إنشاء ملف النسخة الاحتياطية', 'error');
        }
      });

      const importButton = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' },
        el('span', { html: icon('i-upload') }), 'استيراد نسخة');
      importButton.addEventListener('click', () => fileInput.click());

      const clearButton = el('button', { class: 'btn btn-ghost btn-sm v-data__btn-danger', type: 'button' },
        el('span', { html: icon('i-trash') }), 'مسح التعديلات المحلية');
      clearButton.addEventListener('click', async () => {
        const confirmed = await confirmDialog(
          'سيتم مسح كل تعديلات الإنتاج والملاحظات المحفوظة في هذا المتصفح، ولا يمكن التراجع. هل تريد المتابعة؟'
        );
        if (!confirmed) return;
        safeRemove(OVERLAY_KEY);
        safeRemove(SAVE_KEY);
        toast('تم مسح التعديلات المحلية — ستُعاد البيانات الأصلية', 'ok');
        setTimeout(() => {
          if (!disposed) location.reload();
        }, 600);
      });

      actions.append(exportButton, importButton, clearButton);
      localBody.append(actions);
      localBody.append(el('p', { class: 'muted small' },
        'الاستيراد يدمج الملف مع تعديلاتك الحالية ولا يستبدلها.'
      ));
    }

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const ok = store.importOverlay(text);
        if (ok) {
          markSaved();
          renderLocal();
          toast('تم استيراد النسخة الاحتياطية ودمجها مع تعديلاتك', 'ok');
        } else {
          toast('تعذّر الاستيراد — تأكد أن الملف نسخة احتياطية صالحة', 'error');
        }
      } catch (err) {
        console.warn('[data] import failed', err);
        toast('تعذّر قراءة الملف المحدد', 'error');
      }
      fileInput.value = '';
    });
    localCard.append(fileInput);
    renderLocal();
    wrap.append(localCard);

    /* ----- 3. exports ----- */

    const exportCard = el('div', { class: 'card v-data__card' });
    exportCard.append(el('div', { class: 'card__head' },
      el('h2', { class: 'section-title' }, 'تصدير البيانات')
    ));
    exportCard.append(el('p', { class: 'v-data__lead' },
      'ملفات CSV بترميز UTF-8 (مع BOM) تُفتح مباشرة في Excel وGoogle Sheets. تصدير الإنتاج يشمل تعديلاتك المحلية.'
    ));

    const exportList = el('div', { class: 'v-data__export' });
    const exportRow = (title, desc, action) => {
      const row = el('div', { class: 'v-data__export-row' });
      const body = el('div', { class: 'v-data__export-body' },
        el('span', { class: 'v-data__export-title' }, title),
        el('span', { class: 'v-data__export-desc' }, desc)
      );
      const button = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' },
        el('span', { html: icon('i-download') }), 'تنزيل');
      button.addEventListener('click', () => {
        const done = action();
        if (done) toast(`تم تنزيل ${title}`, 'ok');
        else toast('تعذّر تنزيل الملف', 'error');
      });
      row.append(body, button);
      return row;
    };

    exportList.append(
      exportRow('الدروس', `${fmt(store.lessons.length)} درسًا — التاريخ والمادة والرقم والرابط`, () => downloadText(
        buildCSV(
          ['التاريخ', 'اليوم', 'رقم اليوم', 'المادة', 'الرقم', 'رقم الجدول', 'الكتاب', 'الموضوع', 'القارئ', 'الرابط', 'مصحّح', 'في الجدول'],
          store.lessons.map((lesson) => {
            const subject = store.subject(lesson.subject);
            return [
              lesson.date, lesson.weekday, lesson.day_no,
              subject ? subject.name : lesson.subject,
              lesson.no, lesson.no_sheet, lesson.book, lesson.topic, lesson.reciter,
              lesson.url, yesNo(lesson.corrected), yesNo(lesson.in_sheet)
            ];
          })
        ),
        `الدروس-${csvDate()}.csv`,
        'text/csv;charset=utf-8'
      )),
      exportRow('الإنتاج', `${fmt(store.days.length)} يومًا — الحالة والمحرر والناشر والأرشيف`, () => downloadText(
        buildCSV(
          ['التاريخ', 'اليوم', 'الحالة', 'بحاجة مونتاج', 'تم المونتاج', 'تم الرفع', 'منشور', 'صوت منشور', 'مؤرشف', 'المحرر', 'الناشر', 'موقع الأرشيف', 'أفكار ريلز', 'أرشيف المحتوى', 'رابط المحتوى', 'ملاحظة'],
          store.days.map((day) => {
            const production = store.production(day.date);
            return [
              day.date, day.weekday || store.weekday(day.date), production.status,
              yesNo(production.needs_edit), yesNo(production.edited), yesNo(production.uploaded),
              yesNo(production.published), yesNo(production.audio_published), yesNo(production.archived),
              production.editor, production.publisher, production.archive_location,
              yesNo(production.reel_ideas), yesNo(production.content_archive), production.content_link,
              store.note(day.date)
            ];
          })
        ),
        `الإنتاج-${csvDate()}.csv`,
        'text/csv;charset=utf-8'
      )),
      exportRow('الخطب', `${fmt(store.sermons.length)} خطبة — الخطيب والعنوان والفكرة`, () => downloadText(
        buildCSV(
          ['التاريخ', 'الشهر', 'الخطيب', 'عنوان الخطبة', 'الفكرة', 'المحاور', 'الرابط'],
          store.sermons.map((sermon) => [
            sermon.date, sermon.month, sermon.preacher, sermon.title,
            sermon.idea, sermon.axes, sermon.link
          ])
        ),
        `الخطب-${csvDate()}.csv`,
        'text/csv;charset=utf-8'
      )),
      exportRow('الفتاوى', `${fmt(store.fatwas.length)} فتوى — السؤال والمفتي والتصنيف`, () => downloadText(
        buildCSV(
          ['التاريخ', 'الرقم', 'المفتي', 'نص السؤال / الفتوى', 'التصنيف', 'التصنيف الفرعي', 'الملخص', 'الرابط'],
          store.fatwas.map((fatwa) => [
            fatwa.date, fatwa.no, fatwa.mufti, fatwa.text,
            fatwa.category, fatwa.subcategory, fatwa.summary, fatwa.link
          ])
        ),
        `الفتاوى-${csvDate()}.csv`,
        'text/csv;charset=utf-8'
      )),
      exportRow('app-data.json', 'كامل ملف البيانات الحالي كما حُمّل في التطبيق', () => downloadText(
        JSON.stringify(store.data, null, 2),
        'app-data.json',
        'application/json;charset=utf-8'
      ))
    );
    exportCard.append(exportList);
    wrap.append(exportCard);

    /* ----- 4. roadmap ----- */

    const roadmapCard = el('div', { class: 'card v-data__card' });
    roadmapCard.append(
      el('div', { class: 'card__head' },
        el('h2', { class: 'section-title' }, 'المرحلة القادمة'),
        el('span', { class: 'badge badge--muted' }, 'قيد التخطيط')
      ),
      el('p', { class: 'v-data__lead' }, 'ما نعمل عليه بعد هذه النسخة، بالترتيب:')
    );
    const steps = el('ol', { class: 'v-data__steps' });
    [
      {
        title: 'الكتابة المباشرة إلى Google Sheets',
        body: 'عبر Apps Script Web App: تُرسل علامات الإنتاج والملاحظات إلى الجدول مباشرة. سيُضاف رابط الكتابة لاحقاً بعد تجهيز الوصول الآمن.'
      },
      {
        title: 'مزامنة تلقائية بين الأجهزة',
        body: 'ستُقرأ التعديلات وتُدمج تلقائياً بين الجوال والحاسوب بدل الاعتماد على النسخ اليدوية.'
      },
      {
        title: 'استيراد ملف Excel محدّث',
        body: 'رفع ملف الجدول المحدّث من داخل التطبيق بدل إعادة بناء البيانات على الخادم.'
      }
    ].forEach((step) => {
      const item = el('li', { class: 'v-data__step' });
      const text = el('div', null, el('strong', null, step.title), el('p', null, step.body));
      item.append(text);
      steps.append(item);
    });
    roadmapCard.append(steps);
    wrap.append(roadmapCard);

    /* ----- 5. about ----- */

    const aboutCard = el('div', { class: 'card v-data__card' });
    aboutCard.append(
      el('div', { class: 'card__head' }, el('h2', { class: 'section-title' }, 'حول')),
      el('div', { class: 'v-data__about' },
        fact('الإصدار', VERSION),
        fact('تاريخ بناء البيانات', built.date),
        fact('القناة', meta.channel ? `@${meta.channel}` : '—')
      ),
      el('p', { class: 'v-data__offline-note' },
        el('span', { html: icon('i-offline'), 'aria-hidden': 'true' }),
        'يعمل دون اتصال بعد أول زيارة.'
      )
    );
    wrap.append(aboutCard);

    root.append(wrap);

    /* ----- live local stats ----- */

    unsubscribe = store.subscribe(() => {
      markSaved();
      renderLocal();
    });

    this._cleanup = () => {
      disposed = true;
      unsubscribe();
      unsubscribe = () => {};
      style.remove();
    };
  },

  unmount() {
    if (typeof this._cleanup === 'function') {
      this._cleanup();
      this._cleanup = null;
    }
  }
};
