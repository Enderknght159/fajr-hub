/* دروس الفجر — views/data.js
   «البيانات»: حالة المصدر، إدارة المونتيرين، التعديلات المحلية (تراجع/مسح/تصدير/استيراد)،
   تصدير CSV، وخطة الكتابة إلى Google Sheets. */

import { openForm, confirmDelete, toastUndo } from '../forms.js';

const SAVE_KEY = 'fajr.hub.data.saved.v1';
const VERSION = '2.0.0';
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
.v-data__card > .card__head { margin-bottom: 0; flex-wrap: wrap; }
.v-data__card > .card__head .section-title { margin-bottom: 0; }
.v-data__head-main {
  display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
  min-width: 0;
}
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
.v-data__btn-danger:disabled { color: var(--muted); border-color: var(--line); }
.v-data__people { display: flex; flex-direction: column; }
.v-data__person {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 0; border-top: 1px solid var(--line);
}
.v-data__person:first-child { border-top: 0; padding-top: 2px; }
.v-data__person-body {
  display: flex; flex-direction: column; gap: 2px;
  flex: 1 1 auto; min-width: 0;
}
.v-data__person-name {
  font-size: 14px; color: var(--green-ink);
  overflow-wrap: anywhere;
}
.v-data__person-meta {
  font-size: 11.5px; color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.v-data__person-actions { display: flex; gap: 6px; flex: none; }
.v-data__person-remove:hover {
  color: var(--danger);
  border-color: rgba(180, 68, 47, .4);
  background: var(--danger-tint);
}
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
  .v-data__person { align-items: flex-start; }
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

function overlayInfo(store) {
  const plain = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
  const listLength = (value) => (Array.isArray(value) ? value.length : 0);
  let parsed = {};
  let raw = '';
  try {
    raw = store.snapshot();
    parsed = JSON.parse(raw) || {};
  } catch (err) {
    parsed = {};
  }
  const dates = new Set();
  ['days', 'production', 'slots'].forEach((key) => {
    Object.keys(plain(parsed[key])).forEach((iso) => dates.add(iso));
  });
  const lessons = Object.keys(plain(parsed.lessons)).length + listLength(parsed.lessonDeletes);
  const sermons = Object.keys(plain(parsed.sermons)).length + listLength(parsed.sermonDeletes);
  const fatwas = Object.keys(plain(parsed.fatwas)).length + listLength(parsed.fatwaDeletes);
  const editorsCustom = Array.isArray(parsed.editors);
  const editors = editorsCustom ? parsed.editors.length : 0;
  let bytes = 0;
  if (raw) {
    try {
      bytes = new Blob([raw]).size;
    } catch (err) {
      bytes = raw.length;
    }
  }
  return {
    days: dates.size,
    lessons,
    sermons,
    fatwas,
    editors,
    present: Boolean(dates.size || lessons || sermons || fatwas || editorsCustom),
    bytes
  };
}

function editorUsage(store) {
  const map = new Map();
  const touch = (value) => {
    const name = String(value || '').trim();
    if (!name) return null;
    if (!map.has(name)) map.set(name, { name, as_editor: 0, as_publisher: 0 });
    return map.get(name);
  };
  (store.editors || []).forEach(touch);
  (store.days || []).forEach((day) => {
    const production = store.production(day.date);
    const editor = touch(production.editor);
    if (editor) editor.as_editor += 1;
    const publisher = touch(production.publisher);
    if (publisher) publisher.as_publisher += 1;
  });
  return map;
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
      el('p', { class: 'muted' }, 'حالة المصدر، المونتيرون، التعديلات المحلية، والتصدير.')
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

    /* ----- 2. editors ----- */

    function openEditorForm(editor) {
      const editing = Boolean(editor);
      openForm({
        ctx,
        title: editing ? 'تعديل المونتير' : 'إضافة منتج',
        subtitle: editing
          ? 'سيُحدَّث الاسم في كل أيام الإنتاج المسندة إليه.'
          : 'سيظهر الاسم في قوائم المونتير والناشر بشاشة الإنتاج.',
        fields: [{
          name: 'name',
          label: 'اسم المونتير',
          type: 'text',
          required: true,
          placeholder: 'الاسم الكامل'
        }],
        values: { name: editing ? editor : '' },
        submitLabel: editing ? 'حفظ' : 'إضافة',
        onSubmit(data) {
          const name = String(data.name || '').trim();
          if (!name) return false;
          const others = store.editors.filter((item) => item !== editor);
          if (others.includes(name)) {
            toast('هذا الاسم موجود مسبقًا في القائمة', 'error');
            return false;
          }
          if (editing) {
            if (name === editor) {
              toast('لم يتغيّر الاسم', 'info');
              return false;
            }
            store.renameEditor(editor, name);
            toast('تم تحديث اسم المونتير', 'ok');
            toastUndo(ctx, `تم تغيير الاسم إلى «${name}»`, () => store.undo());
          } else {
            store.addEditor(name);
            toast('تمت إضافة المونتير', 'ok');
          }
          return true;
        }
      });
    }

    function deleteEditorFlow(entry) {
      const used = entry.as_editor + entry.as_publisher;
      if (!used) {
        confirmDelete({
          ctx,
          title: 'حذف المونتير',
          message: `هل تريد حذف «${entry.name}» من قائمة المونتيرين؟`,
          detail: 'لم يُسند إليه أي يوم في متابعة الإنتاج.',
          onConfirm: () => {
            if (!store.deleteEditor(entry.name)) throw new Error('تعذّر حذف الاسم');
          }
        }).then((ok) => {
          if (ok) toastUndo(ctx, 'تم حذف المونتير', () => store.undo());
        });
        return;
      }
      openForm({
        ctx,
        title: `حذف «${entry.name}»`,
        subtitle: `مسند إلى ${fmt(used)} يومًا في متابعة الإنتاج. اختر كيف تريد معالجة هذه الأيام.`,
        fields: [{
          name: 'mode',
          label: 'طريقة الحذف',
          type: 'select',
          required: true,
          options: [
            { value: 'keep', label: 'حذف الاسم فقط — تبقى الإسنادات كما هي' },
            { value: 'blank', label: 'نقل الإسنادات إلى «—» ثم الحذف' }
          ]
        }],
        values: { mode: 'keep' },
        submitLabel: 'حذف',
        onSubmit(data) {
          if (data.mode === 'blank') {
            store.renameEditor(entry.name, '—');
            store.deleteEditor('—');
            toast('نُقلت الإسنادات إلى «—» وحُذف الاسم', 'ok');
            toastUndo(ctx, 'تم حذف المونتير', () => {
              store.undo();
              store.undo();
            });
          } else {
            store.deleteEditor(entry.name);
            toast('تم حذف الاسم من القائمة', 'ok');
            toastUndo(ctx, 'تم حذف المونتير', () => store.undo());
          }
          return true;
        }
      });
    }

    const editorsCard = el('div', { class: 'card v-data__card' });
    const editorsCount = el('span', { class: 'badge' });
    const editorsHead = el('div', { class: 'card__head' });
    const editorsHeadMain = el('div', { class: 'v-data__head-main' },
      el('h2', { class: 'section-title' }, 'المونتيرون'),
      editorsCount
    );
    const addEditorButton = el('button', { class: 'btn btn-primary btn-sm', type: 'button' },
      el('span', { html: icon('i-plus') }), 'إضافة منتج');
    addEditorButton.addEventListener('click', () => openEditorForm(''));
    editorsHead.append(editorsHeadMain, addEditorButton);
    editorsCard.append(editorsHead);
    editorsCard.append(el('p', { class: 'v-data__lead' },
      'الأسماء المتاحة لقوائم المونتير والناشر في شاشة الإنتاج. الإضافة وإعادة التسمية والحذف تُحفظ محليًا.'
    ));
    const editorsBody = el('div', { class: 'v-data__people' });
    editorsCard.append(editorsBody);
    wrap.append(editorsCard);

    function renderEditors() {
      const list = store.editors || [];
      editorsCount.textContent = fmt(list.length);
      editorsBody.replaceChildren();
      if (!list.length) {
        editorsBody.append(el('p', { class: 'muted small' },
          'لا يوجد مونتيرون بعد. أضف أول اسم عبر «إضافة منتج».'));
        return;
      }
      const usage = editorUsage(store);
      list.forEach((name) => {
        const entry = usage.get(name) || { name, as_editor: 0, as_publisher: 0 };
        const row = el('div', { class: 'v-data__person' });
        const body = el('div', { class: 'v-data__person-body' });
        body.append(
          el('span', { class: 'v-data__person-name' }, entry.name),
          el('span', { class: 'v-data__person-meta' },
            `مونتاج: ${fmt(entry.as_editor)} · نشر: ${fmt(entry.as_publisher)}`)
        );
        const actions = el('div', { class: 'v-data__person-actions' });
        const rename = el('button', {
          class: 'icon-btn',
          type: 'button',
          'aria-label': `إعادة تسمية ${entry.name}`,
          title: 'إعادة تسمية'
        });
        rename.append(el('span', { html: icon('i-edit') }));
        rename.addEventListener('click', () => openEditorForm(entry.name));
        const remove = el('button', {
          class: 'icon-btn v-data__person-remove',
          type: 'button',
          'aria-label': `حذف ${entry.name}`,
          title: 'حذف'
        });
        remove.append(el('span', { html: icon('i-trash') }));
        remove.addEventListener('click', () => deleteEditorFlow(entry));
        actions.append(rename, remove);
        row.append(body, actions);
        editorsBody.append(row);
      });
    }

    /* ----- 3. local edits + backup ----- */

    const localCard = el('div', { class: 'card v-data__card' });
    localCard.append(el('div', { class: 'card__head' },
      el('h2', { class: 'section-title' }, 'التعديلات المحلية'),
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

    function renderOverlay() {
      localBody.replaceChildren();
      const info = overlayInfo(store);
      const savedIso = safeGet(SAVE_KEY);
      const saved = stamp(savedIso);

      localBody.append(el('p', { class: 'v-data__lead' },
        'تعديلات المونتيرين والدروس والخطب والفتاوى والملاحظات تُحفظ في هذا المتصفح (localStorage) '
        + 'ولا تُرسل إلى أي خادم. تبقى محلية حتى يُضاف رابط الكتابة إلى Google Sheets.'
      ));

      const mini = el('div', { class: 'v-data__mini' });
      const miniItem = (value, label) => el('div', { class: 'v-data__mini-item' },
        el('strong', null, value),
        el('span', null, label)
      );
      mini.append(
        miniItem(fmt(info.days), 'أيام معدّلة'),
        miniItem(fmt(info.lessons), 'دروس معدّلة'),
        miniItem(fmt(info.sermons), 'خطب معدّلة'),
        miniItem(fmt(info.fatwas), 'فتاوى معدّلة'),
        miniItem(fmt(info.editors), 'مونتيرون معدّلون'),
        miniItem(formatBytes(info.bytes), 'حجم التعديلات'),
        miniItem(savedIso && saved.time ? `${saved.date} · ${saved.time}` : 'غير مسجَّل', 'آخر حفظ محلي')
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
          renderOverlay();
          toast('تم تنزيل النسخة الاحتياطية', 'ok');
        } else {
          toast('تعذّر إنشاء ملف النسخة الاحتياطية', 'error');
        }
      });

      const importButton = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' },
        el('span', { html: icon('i-upload') }), 'استيراد نسخة');
      importButton.addEventListener('click', () => fileInput.click());

      const undoButton = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' },
        el('span', { html: icon('i-refresh') }), 'تراجع عن آخر تعديل');
      undoButton.disabled = !info.present;
      undoButton.addEventListener('click', () => {
        if (store.undo()) toast('تم التراجع عن آخر تعديل', 'ok');
        else toast('لا يوجد تعديل يمكن التراجع عنه', 'info');
      });

      const resetButton = el('button', { class: 'btn btn-ghost btn-sm v-data__btn-danger', type: 'button' },
        el('span', { html: icon('i-trash') }), 'مسح كل التعديلات');
      resetButton.addEventListener('click', async () => {
        const confirmed = await confirmDialog(
          'سيتم مسح كل التعديلات المحلية (الأيام والدروس والخطب والفتاوى والمونتيرين) في هذا المتصفح، '
          + 'ولا يمكن التراجع. هل تريد المتابعة؟'
        );
        if (!confirmed) return;
        store.resetOverlay();
        safeRemove(SAVE_KEY);
        toast('تم مسح كل التعديلات — ستُعاد البيانات الأصلية', 'ok');
        setTimeout(() => {
          if (!disposed) location.reload();
        }, 600);
      });

      actions.append(exportButton, importButton, undoButton, resetButton);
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
    wrap.append(localCard);

    /* ----- 4. exports ----- */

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

    /* ----- 5. roadmap ----- */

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
        body: 'عبر Apps Script Web App: تُرسل الإضافات والتعديلات إلى الجدول مباشرة. حتى يُضاف رابط الكتابة، تبقى كل عمليات الإضافة والتعديل والحذف محلية في متصفحك.'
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

    /* ----- 6. about ----- */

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

    /* ----- live re-render ----- */

    renderEditors();
    renderOverlay();

    unsubscribe = store.subscribe(() => {
      markSaved();
      renderEditors();
      renderOverlay();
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
