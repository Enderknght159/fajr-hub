/* دروس الفجر — قواعد السلسلة
   فترات التوقف، المونتيرون حسب أيام الأسبوع، الكتب، تصفير الترقيم، أيام الدروس،
   ومعاينة الأيام القادمة مع إدخال عنوان كل درس قبل وقوعه. */
import { openForm, confirmDelete, toastUndo } from '../forms.js';

const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const TEACHING = [0, 1, 2, 3, 4];
const STYLE_ID = 'fajr-rules-css';
const PREVIEW_DAYS = 14;

let rootEl = null;
let app = null;
let styleEl = null;
let unsubscribe = null;

const CSS = `
.v-rules{display:flex;flex-direction:column;gap:16px}
.v-rules .r-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap}
.v-rules .r-title{font-family:var(--font-display);font-size:clamp(1.45rem,3vw,2rem);color:var(--green-ink);margin:0}
.v-rules .r-sub{margin:4px 0 0;color:var(--muted);font-size:13px;line-height:1.7}
.v-rules .r-card{padding:16px 18px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);box-shadow:var(--shadow-sm)}
.v-rules .r-card h2{font-size:15px;margin:0 0 3px;color:var(--green-ink)}
.v-rules .r-card .r-hint{margin:0 0 12px;color:var(--muted);font-size:12.5px;line-height:1.7}
.v-rules .r-list{display:flex;flex-direction:column;gap:8px;margin:0 0 12px}
.v-rules .r-item{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 11px;border:1px solid var(--line);border-radius:10px;background:var(--cream-2);font-size:13px}
.v-rules .r-item strong{font-weight:400;color:var(--green-deep)}
.v-rules .r-item .r-grow{flex:1;min-width:0}
.v-rules .r-item .r-reason{color:var(--muted);font-size:12.5px}
.v-rules .r-actions{display:flex;gap:4px;margin-inline-start:auto}
.v-rules .r-act{width:31px;height:31px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--muted);cursor:pointer}
.v-rules .r-act:hover{background:var(--cream);color:var(--green-deep)}
.v-rules .r-act--danger:hover{color:var(--danger);background:rgba(180,68,47,.08)}
.v-rules .r-act .i{width:15px;height:15px}
.v-rules .r-week{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.v-rules .r-day{display:inline-flex;align-items:center;gap:5px;font-size:12px;padding:5px 9px;border:1px solid var(--line);border-radius:999px;background:var(--cream-2);cursor:pointer}
.v-rules .r-day input{accent-color:var(--green)}
.v-rules .r-day.on{border-color:var(--green);background:rgba(0,128,83,.08);color:var(--green-deep)}
.v-rules .r-preview{display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}
.v-rules .r-pday{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--cream-2)}
.v-rules .r-pday.is-stop{background:rgba(180,68,47,.06);border-color:rgba(180,68,47,.25)}
.v-rules .r-phead{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;font-size:12.5px;color:var(--muted)}
.v-rules .r-phead strong{font-weight:400;color:var(--green-deep);font-size:13.5px}
.v-rules .r-plesson{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:center;margin-top:6px}
.v-rules .r-plabel{font-size:12px;color:var(--green-deep);white-space:nowrap}
.v-rules .r-ptitle{min-height:36px;font-size:13px}
.v-rules .r-empty{padding:14px;border:1.5px dashed rgba(0,104,67,.2);border-radius:10px;text-align:center;color:var(--muted);font-size:12.5px}
@media (max-width:520px){.v-rules .r-card{padding:13px 12px}.v-rules .r-plesson{grid-template-columns:1fr}.v-rules .r-plabel{font-size:11px}}
`;

function icon(id) {
  return app.h(`<svg class="i" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`).firstElementChild;
}

function button(label, kind, onClick, iconId) {
  const b = app.el('button', { class: `btn btn-${kind || 'ghost'} btn-sm`, type: 'button' });
  if (iconId) b.append(icon(iconId));
  b.append(label);
  b.addEventListener('click', onClick);
  return b;
}

function card(title, hint, ...children) {
  const box = app.el('section', { class: 'r-card' });
  box.append(app.el('h2', null, title));
  if (hint) box.append(app.el('p', { class: 'r-hint' }, hint));
  children.forEach((child) => { if (child) box.append(child); });
  return box;
}

function subjectName(key) {
  const s = app.store.subject(key);
  return s ? s.name : key;
}

/* ---------- stops ---------- */

function openStopForm(stop) {
  const editing = Boolean(stop);
  openForm({
    ctx: app,
    title: editing ? 'تعديل فترة التوقف' : 'إضافة فترة توقف',
    subtitle: 'خلال الفترة تتوقف الدروس ولا يتقدم الترقيم، ثم يتابع من حيث توقف.',
    fields: [
      { name: 'from', label: 'من تاريخ', type: 'date', required: true, help: 'أول يوم توقف؛ تتوقف الدروس فيه وفي الأيام التالية حتى «إلى تاريخ».' },
      { name: 'to', label: 'إلى تاريخ', type: 'date', help: 'آخر يوم توقف (شامل). اتركه فارغًا ليوم واحد.' },
      { name: 'reason', label: 'السبب', type: 'text', placeholder: 'مثال: سفر الشيخ حفظه الله' },
      {
        name: 'subject', label: 'النطاق', type: 'select',
        options: [{ value: '', label: 'كل المواد' }].concat(
          app.store.subjects.map((s) => ({ value: s.key, label: s.name }))
        )
      }
    ],
    values: editing ? {
      from: stop.from, to: stop.to || '', reason: stop.reason || '', subject: stop.subject || ''
    } : { from: app.store.todayISO(), to: '', reason: '', subject: '' },
    onSubmit: (data) => {
      const payload = {
        from: data.from, to: data.to || data.from, reason: data.reason, subject: data.subject || null
      };
      const ok = editing ? app.store.updateStop(stop.id, payload) : app.store.addStop(payload);
      if (!ok) { app.toast('تعذّر حفظ التوقف', 'error'); return false; }
      app.toast(editing ? 'تم تحديث التوقف' : 'تمت إضافة التوقف', 'ok');
      return true;
    }
  });
}

function stopsCard() {
  const rules = app.store.rules;
  const list = app.el('div', { class: 'r-list' });
  if (!rules.stops.length) {
    list.append(app.el('div', { class: 'r-empty' }, 'لا توجد فترات توقف. كل أيام الدروس تعمل حسب القاعدة.'));
  }
  rules.stops.slice().sort((a, b) => String(a.from).localeCompare(String(b.from))).forEach((stop) => {
    const row = app.el('div', { class: 'r-item' });
    const grow = app.el('div', { class: 'r-grow' });
    const range = stop.to && stop.to !== stop.from ? `${app.store.formatDate(stop.from)} → ${app.store.formatDate(stop.to)}` : app.store.formatDate(stop.from);
    grow.append(app.el('strong', null, range));
    grow.append(app.el('div', { class: 'r-reason' }, `${stop.subject ? subjectName(stop.subject) : 'كل المواد'}${stop.reason ? ' · ' + stop.reason : ''}`));
    row.append(grow);
    const actions = app.el('div', { class: 'r-actions' });
    if (!stop.base) {
      const edit = app.el('button', { class: 'r-act', type: 'button', 'aria-label': 'تعديل التوقف' }, icon('i-edit'));
      edit.addEventListener('click', () => openStopForm(stop));
      const del = app.el('button', { class: 'r-act r-act--danger', type: 'button', 'aria-label': 'حذف التوقف' }, icon('i-trash'));
      del.addEventListener('click', async () => {
        const ok = await confirmDelete({ ctx: app, title: 'حذف التوقف', message: 'سيُعاد تشغيل الدروس في هذه الفترة.', detail: 'يمكن التراجع من الإشعار.' });
        if (!ok) return;
        if (app.store.removeStop(stop.id)) toastUndo(app, 'تم حذف التوقف', () => app.store.undo());
      });
      actions.append(edit, del);
    } else {
      actions.append(app.el('span', { class: 'badge badge--muted' }, 'أساسي'));
    }
    row.append(actions);
    list.append(row);
  });
  return card('فترات التوقف', 'حدّد فترة سفر أو انقطاع؛ تتوقف الدروس خلالها ثم يتابع الترقيم بعدها.', list,
    button('إضافة توقف', 'primary', () => openStopForm(null), 'i-plus'));
}

/* ---------- editors ---------- */

function openEditorRuleForm(rule) {
  const editing = Boolean(rule && !rule.base);
  const map = (rule && rule.map) || {};
  const fields = [{ name: 'from', label: 'يبدأ التطبيق من تاريخ', type: 'date', required: true, help: 'يُعيَّن المونتير المحدد لكل يوم من هذا التاريخ فصاعدًا.' }];
  TEACHING.forEach((d) => {
    fields.push({
      name: `d${d}`, label: WEEKDAYS[d], type: 'select',
      options: [{ value: '', label: '—' }].concat(app.store.editors.map((e) => ({ value: e, label: e })))
    });
  });
  const values = { from: rule ? rule.from : app.store.todayISO() };
  TEACHING.forEach((d) => { values[`d${d}`] = map[String(d)] || ''; });
  openForm({
    ctx: app,
    title: editing ? 'تعديل قاعدة المونتير' : 'تغيير المونتير من تاريخ',
    subtitle: 'يُعيَّن منتج كل يوم حسب يوم الأسبوع، بدءًا من التاريخ المحدد.',
    fields,
    values,
    onSubmit: (data) => {
      const nextMap = {};
      TEACHING.forEach((d) => { if (data[`d${d}`]) nextMap[String(d)] = data[`d${d}`]; });
      const payload = { from: data.from, map: nextMap };
      const ok = editing ? app.store.updateEditorRule(rule.id, payload) : app.store.addEditorRule(payload);
      if (!ok) { app.toast('تعذّر حفظ القاعدة', 'error'); return false; }
      app.toast('تم حفظ قاعدة المونتير', 'ok');
      return true;
    }
  });
}

function editorsCard() {
  const rules = app.store.rules;
  const list = app.el('div', { class: 'r-list' });
  rules.editors.slice().sort((a, b) => String(a.from).localeCompare(String(b.from))).forEach((rule) => {
    const row = app.el('div', { class: 'r-item' });
    const grow = app.el('div', { class: 'r-grow' });
    grow.append(app.el('strong', null, `من ${app.store.formatDate(rule.from)}`));
    const map = rule.map || {};
    grow.append(app.el('div', { class: 'r-reason' },
      TEACHING.map((d) => `${WEEKDAYS[d].replace('ال', '')}: ${map[String(d)] || '—'}`).join(' · ')));
    row.append(grow);
    const actions = app.el('div', { class: 'r-actions' });
    if (!rule.base) {
      const edit = app.el('button', { class: 'r-act', type: 'button', 'aria-label': 'تعديل قاعدة المونتير' }, icon('i-edit'));
      edit.addEventListener('click', () => openEditorRuleForm(rule));
      const del = app.el('button', { class: 'r-act r-act--danger', type: 'button', 'aria-label': 'حذف قاعدة المونتير' }, icon('i-trash'));
      del.addEventListener('click', async () => {
        const ok = await confirmDelete({ ctx: app, title: 'حذف القاعدة', message: 'ستُلغى هذه القاعدة ويعود العمل بالقاعدة السابقة.' });
        if (!ok) return;
        if (app.store.removeEditorRule(rule.id)) toastUndo(app, 'تم حذف القاعدة', () => app.store.undo());
      });
      actions.append(edit, del);
    } else {
      actions.append(app.el('span', { class: 'badge badge--muted' }, 'أساسي'));
    }
    row.append(actions);
    list.append(row);
  });
  return card('المونتيرون حسب أيام الأسبوع', 'يتغيّر المونتير تلقائيًا حسب اليوم؛ أضف قاعدة جديدة عند تغيير التوزيع.', list,
    button('تغيير من تاريخ', 'primary', () => openEditorRuleForm(null), 'i-plus'));
}

/* ---------- books + numbering + weekdays ---------- */

function openBookForm() {
  openForm({
    ctx: app,
    title: 'تغيير الكتاب من تاريخ',
    subtitle: 'يُطبَّق الكتاب على كل دروس المادة ابتداءً من التاريخ المحدد.',
    fields: [
      { name: 'subject', label: 'المادة', type: 'select', required: true, options: app.store.subjects.map((s) => ({ value: s.key, label: s.name })) },
      { name: 'from', label: 'يبدأ التطبيق من تاريخ', type: 'date', required: true, help: 'أول درس في هذا التاريخ أو بعده يأخذ الكتاب الجديد.' },
      { name: 'book', label: 'اسم الكتاب', type: 'text', required: true, datalist: app.store.subjects.map((s) => s.book).filter(Boolean) }
    ],
    values: { subject: app.store.subjects[0] ? app.store.subjects[0].key : '', from: app.store.todayISO(), book: '' },
    onSubmit: (data) => {
      const ok = app.store.addBookRule({ subject: data.subject, from: data.from, book: data.book });
      if (!ok) { app.toast('تعذّر حفظ الكتاب', 'error'); return false; }
      app.toast('تم حفظ الكتاب', 'ok');
      return true;
    }
  });
}

function openResetForm() {
  openForm({
    ctx: app,
    title: 'تصفير ترقيم مادة',
    subtitle: 'يبدأ الترقيم من الرقم المحدد في أول درس بعد التاريخ المحدد.',
    fields: [
      { name: 'subject', label: 'المادة', type: 'select', required: true, options: app.store.subjects.map((s) => ({ value: s.key, label: s.name })) },
      { name: 'from', label: 'يبدأ التطبيق من تاريخ', type: 'date', required: true, help: 'أول درس بعد هذا التاريخ يبدأ بالرقم المحدد، ثم يتقدم طبيعيًا.' },
      { name: 'no', label: 'يبدأ من الرقم', type: 'number', required: true, min: 1, max: 999 }
    ],
    values: { subject: app.store.subjects[0] ? app.store.subjects[0].key : '', from: app.store.todayISO(), no: 1 },
    onSubmit: (data) => {
      const ok = app.store.addReset({ subject: data.subject, from: data.from, no: data.no });
      if (!ok) { app.toast('تعذّر حفظ الترقيم', 'error'); return false; }
      app.toast('تم حفظ الترقيم', 'ok');
      return true;
    }
  });
}

function ruleRow(text, sub, onDelete) {
  const row = app.el('div', { class: 'r-item' });
  const grow = app.el('div', { class: 'r-grow' });
  grow.append(app.el('strong', null, text));
  if (sub) grow.append(app.el('div', { class: 'r-reason' }, sub));
  row.append(grow);
  const actions = app.el('div', { class: 'r-actions' });
  const del = app.el('button', { class: 'r-act r-act--danger', type: 'button', 'aria-label': 'حذف' }, icon('i-trash'));
  del.addEventListener('click', onDelete);
  actions.append(del);
  row.append(actions);
  return row;
}

function seriesCard() {
  const rules = app.store.rules;
  const list = app.el('div', { class: 'r-list' });
  rules.books.filter((r) => !r.base).forEach((rule) => {
    list.append(ruleRow(`${subjectName(rule.subject)} · ${rule.book}`, `من ${app.store.formatDate(rule.from)}`, async () => {
      const ok = await confirmDelete({ ctx: app, title: 'حذف تغيير الكتاب', message: 'سيعود الكتاب السابق.' });
      if (!ok) return;
      if (app.store.removeBookRule(rule.id)) toastUndo(app, 'تم حذف تغيير الكتاب', () => app.store.undo());
    }));
  });
  rules.resets.forEach((rule) => {
    list.append(ruleRow(`${subjectName(rule.subject)} يبدأ من ${rule.no}`, `من ${app.store.formatDate(rule.from)}`, async () => {
      const ok = await confirmDelete({ ctx: app, title: 'حذف التصفير', message: 'سيعود الترقيم السابق.' });
      if (!ok) return;
      if (app.store.removeReset(rule.id)) toastUndo(app, 'تم حذف التصفير', () => app.store.undo());
    }));
  });
  if (!list.children.length) list.append(app.el('div', { class: 'r-empty' }, 'لا توجد تغييرات على الكتب أو الترقيم.'));

  const actions = app.el('div', { class: 'row' },
    button('تغيير كتاب', 'ghost', openBookForm, 'i-file'),
    button('تصفير ترقيم', 'ghost', openResetForm, 'i-refresh')
  );
  return card('الكتب والترقيم', 'غيّر كتاب مادة أو ابدأ ترقيمها من رقم جديد ابتداءً من تاريخ.', list, actions);
}

function weekdaysCard() {
  const rules = app.store.rules;
  const list = app.el('div');
  app.store.subjects.forEach((subject) => {
    const row = app.el('div', { class: 'r-item' });
    const label = app.el('div', { class: 'r-grow' }, app.el('strong', null, subject.name));
    row.append(label);
    const days = app.el('div', { class: 'r-week' });
    TEACHING.forEach((d) => {
      const on = (rules.weekdays[subject.key] || []).includes(d);
      const wrap = app.el('label', { class: `r-day${on ? ' on' : ''}` });
      const cb = app.el('input', { type: 'checkbox', checked: on });
      cb.addEventListener('change', () => {
        const current = new Set(rules.weekdays[subject.key] || []);
        if (cb.checked) current.add(d); else current.delete(d);
        app.store.setWeekdays(subject.key, [...current]);
      });
      wrap.append(cb, WEEKDAYS[d]);
      days.append(wrap);
    });
    row.append(days);
    list.append(row);
  });
  return card('أيام الدروس', 'حدّد أيام كل مادة؛ الترقيم يتقدم فقط في الأيام المحددة.', list);
}

/* ---------- preview ---------- */

function previewCard() {
  const box = app.el('div', { class: 'r-preview' });
  const start = app.store.todayISO();
  for (let i = 0; i < PREVIEW_DAYS; i += 1) {
    const iso = app.store.addDays(start, i);
    const day = app.store.dayView(iso);
    if (!day) continue;
    const row = app.el('div', { class: `r-pday${day.stop ? ' is-stop' : ''}` });
    const head = app.el('div', { class: 'r-phead' });
    head.append(app.el('strong', null, app.store.formatDate(iso)), app.el('span', null, day.weekday));
    if (day.stop) head.append(app.el('span', { class: 'badge badge--muted' }, 'توقف'));
    else if (day.projected) head.append(app.el('span', { class: 'badge badge--gold' }, 'قادم'));
    if (day.production && day.production.editor) head.append(app.el('span', null, `المونتير: ${day.production.editor}`));
    row.append(head);
    if (day.stop) {
      row.append(app.el('div', { class: 'r-reason' }, day.reason || 'لا توجد دروس في هذه الفترة.'));
    } else if (!day.lessons.length) {
      row.append(app.el('div', { class: 'r-reason' }, 'لا توجد دروس في هذا اليوم.'));
    } else {
      day.lessons.forEach((lesson) => {
        const line = app.el('div', { class: 'r-plesson' });
        line.append(app.el('span', { class: 'r-plabel' }, `${subjectName(lesson.subject)} · ${lesson.no}`));
        const input = app.el('input', {
          class: 'input r-ptitle', type: 'text',
          placeholder: 'عنوان الدرس (يمكن إدخاله قبل وقوعه)',
          value: lesson.topic || '',
          'aria-label': `عنوان ${subjectName(lesson.subject)} ${lesson.no}`
        });
        const save = () => {
          const value = input.value.trim();
          if ((lesson.topic || '') === value) return;
          if (app.store.setTitle(iso, lesson.subject, value)) app.toast('تم حفظ العنوان', 'ok');
        };
        input.addEventListener('blur', save);
        input.addEventListener('keydown', (event) => {
          if (event.key === 'Enter') { event.preventDefault(); input.blur(); }
        });
        line.append(input);
        row.append(line);
      });
    }
    box.append(row);
  }
  return card('معاينة الأيام القادمة', 'الأيام التالية تُولَّد من القواعد؛ أضف عنوان كل درس هنا دون انتظار وقوعه.', box);
}

/* ---------- screen ---------- */

function render() {
  if (!rootEl) return;
  rootEl.replaceChildren();
  const head = app.el('div', { class: 'r-head' });
  head.append(
    app.el('div', null,
      app.el('h1', { class: 'r-title' }, 'قواعد السلسلة'),
      app.el('p', { class: 'r-sub' }, 'اضبط التوقف والمونتيرين والكتب والترقيم؛ الدروس القادمة تُولَّد تلقائيًا وتظهر للمعاينة.'))
  );
  rootEl.append(head, stopsCard(), editorsCard(), seriesCard(), weekdaysCard(), previewCard());
}

export default {
  id: 'rules',
  title: 'القواعد',
  icon: 'i-edit',
  mount(root, ctx) {
    app = ctx;
    rootEl = root;
    root.classList.add('v-rules');
    if (!document.getElementById(STYLE_ID)) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ID;
      styleEl.textContent = CSS;
      document.head.append(styleEl);
    } else {
      styleEl = document.getElementById(STYLE_ID);
    }
    render();
    unsubscribe = app.store.subscribe(render);
  },
  unmount() {
    if (typeof unsubscribe === 'function') unsubscribe();
    unsubscribe = null;
    app = null;
    rootEl = null;
    if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    styleEl = null;
  }
};
