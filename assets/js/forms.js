/* دروس الفجر — forms.js
   Shared CRUD UX kit: openForm, confirmDelete, toastUndo.
   Built with ctx.el/ctx.h only — no user data ever goes through innerHTML.
   The router context (ctx) is the same object views receive from core.js. */

const STYLE_ID = 'fajr-forms-css';
const DANGER_RESET_MS = 4000;
const UNDO_MS = 7000;
const AR_DIGITS = /[\u0660-\u0669\u06f0-\u06f9]/;

let seq = 0;

const CSS = `
/* ---------- form sheet ---------- */

.modal.form-sheet--wide .modal__dialog { max-width: 760px; }

.form-body { display: block; }
.form-subtitle { margin: 0 0 14px; font-size: 13px; line-height: 1.7; color: var(--muted); }

.form-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.form-grid .field { margin-bottom: 0; }

.form-field { min-width: 0; }
.form-field--wide { grid-column: 1 / -1; }

.form-field > label {
  display: flex;
  align-items: baseline;
  gap: 5px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--green-ink);
}
.form-req { color: var(--danger); font-size: 13px; line-height: 1; }
.form-help { margin: 0; font-size: 11.5px; line-height: 1.6; color: var(--muted); }
.form-warn { margin: 0; font-size: 11.5px; line-height: 1.6; color: var(--gold-deep); }
.form-error { margin: 0; font-size: 12px; line-height: 1.6; color: var(--danger); }

.form-field .input,
.form-field .select { font-variant-numeric: tabular-nums; }
.form-field [aria-invalid="true"] { border-color: var(--danger); background: var(--paper); }
.form-field [aria-invalid="true"]:focus {
  border-color: var(--danger);
  box-shadow: 0 0 0 3px rgba(180, 68, 47, .18);
}
.form-field textarea.input { min-height: 92px; }

.form-sheet :focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }

/* switch */

.form-switch {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  cursor: pointer;
}
.form-switch__input {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  padding: 0;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}
.form-switch__track {
  position: relative;
  flex: none;
  width: 46px;
  height: 26px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: rgba(0, 104, 67, .16);
  transition: background-color .18s ease, border-color .18s ease;
}
.form-switch__track::after {
  content: "";
  position: absolute;
  top: 2px;
  inset-inline-start: 2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--paper);
  box-shadow: var(--shadow-sm);
  transition: transform .18s ease;
}
.form-switch__input:checked + .form-switch__track {
  background: var(--green);
  border-color: var(--green);
}
.form-switch__input:checked + .form-switch__track::after { transform: translateX(-18px); }
[dir="ltr"] .form-switch__input:checked + .form-switch__track::after { transform: translateX(18px); }
.form-switch__input:focus-visible + .form-switch__track {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
.form-switch__input:disabled + .form-switch__track { opacity: .5; }
.form-switch__text { font-size: 14px; line-height: 1.5; color: var(--ink); }

/* footer */

.modal__foot.form-foot { justify-content: flex-start; }
.form-foot__spacer { flex: 1 1 auto; }
.form-foot .btn { min-height: 44px; }
.form-foot .btn.is-armed { box-shadow: inset 0 0 0 2px var(--gold-soft); }

/* delete confirmation */

.form-confirm { display: flex; flex-direction: column; gap: 8px; }
.form-confirm__detail {
  margin: 0;
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--cream-2);
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink);
}

/* undo toast */

.toast--undo { border-inline-start-color: var(--gold-deep); }
.toast--undo .toast__icon { color: var(--gold-deep); }
.toast__undo {
  flex: none;
  min-height: 30px;
  padding: 0 10px;
  border: 1px solid var(--line-strong);
  border-radius: 8px;
  background: var(--paper);
  color: var(--green-deep);
  font-size: 13px;
  font-weight: 700;
  transition: background-color .15s ease, border-color .15s ease;
}
.toast__undo:hover { background: var(--green-tint); border-color: var(--green); }

/* ---------- responsive ---------- */

@media (min-width: 720px) {
  .form-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 639.98px) {
  .modal.form-sheet { place-items: end stretch; padding: 0; }
  .form-sheet .modal__dialog {
    max-width: none;
    max-height: 92vh;
    max-height: 92dvh;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    border-bottom: 0;
    animation: formSheetIn .22s ease both;
  }
  .form-sheet .modal__head { padding-top: 14px; }
  .form-sheet .modal__body {
    padding-bottom: 18px;
    -webkit-overflow-scrolling: touch;
  }
  .form-sheet .modal__foot {
    position: sticky;
    bottom: 0;
    gap: 8px;
    padding-bottom: max(12px, env(safe-area-inset-bottom));
  }
  .form-foot .btn { flex: 1 1 0; min-height: 46px; font-size: 15px; }
  .form-foot .btn-danger { flex: 1 1 100%; order: -1; }
  .form-foot__spacer { display: none; }
  .form-sheet .input,
  .form-sheet .select,
  .form-sheet textarea.input { font-size: 16px; }
  .form-switch { min-height: 48px; }
  .form-switch__text { font-size: 15px; }
}

@keyframes formSheetIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: none; }
}
`;

/* ---------- internals ---------- */

function ensureStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.append(style);
}

function iconEl(id, className = 'i') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${id}`);
  svg.append(use);
  return svg;
}

function latinDigits(value) {
  const text = String(value ?? '');
  if (!AR_DIGITS.test(text)) return text;
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function looksLikeDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function str(value) {
  return value === null || value === undefined ? '' : String(value);
}

function fieldName(field) {
  return str(field && field.name);
}

/* ---------- field construction ---------- */

function buildField(ctx, field, rawValue, index) {
  const type = field.type || 'text';
  const id = `fajr-${seq}-${index}-${fieldName(field).replace(/[^A-Za-z0-9_-]/g, '-') || 'field'}`;
  const errorId = `${id}-error`;
  const warnId = `${id}-warn`;
  const helpId = field.help ? `${id}-help` : '';
  const wide = type === 'textarea' || type === 'switch';
  const wrap = ctx.el('div', { class: `field form-field${wide ? ' form-field--wide' : ''}` });
  wrap.dataset.field = fieldName(field);

  const ref = {
    field,
    type,
    control: null,
    errorNode: null,
    warnNode: null,
    helpId,
    errorId,
    warnId,
    errorText: '',
    warnText: ''
  };

  const markRequired = (label) => {
    if (field.required) label.append(' ', ctx.el('span', { class: 'form-req', 'aria-hidden': 'true' }, '*'));
    return label;
  };

  if (type === 'switch') {
    const input = ctx.el('input', {
      id,
      name: fieldName(field),
      type: 'checkbox',
      class: 'form-switch__input',
      role: 'switch',
      'aria-required': field.required ? 'true' : null,
      disabled: !!field.disabled
    });
    input.checked = rawValue === true || rawValue === 1 || rawValue === 'true' || rawValue === '1';
    const text = ctx.el('span', { class: 'form-switch__text' }, str(field.label) || fieldName(field));
    const label = ctx.el('label', { class: 'form-switch', for: id }, input,
      ctx.el('span', { class: 'form-switch__track', 'aria-hidden': 'true' }), markRequired(text));
    wrap.append(label);
    ref.control = input;
  } else {
    let control;
    if (type === 'textarea') {
      control = ctx.el('textarea', {
        id,
        name: fieldName(field),
        class: 'input',
        rows: field.rows || 3,
        placeholder: field.placeholder || null,
        autocomplete: field.autocomplete || 'off',
        inputmode: field.inputmode || null,
        required: !!field.required,
        'aria-required': field.required ? 'true' : null,
        disabled: !!field.disabled
      });
      control.value = str(rawValue);
    } else if (type === 'select') {
      const options = Array.isArray(field.options) ? field.options : [];
      const hasEmpty = options.some((option) => str(option && option.value) === '');
      const children = [];
      if (!hasEmpty) children.push(ctx.el('option', { value: '' }, str(field.placeholder) || 'اختر…'));
      for (const option of options) {
        children.push(ctx.el('option', { value: str(option && option.value) }, str(option && option.label) || str(option && option.value)));
      }
      control = ctx.el('select', {
        id,
        name: fieldName(field),
        class: 'select',
        required: !!field.required,
        'aria-required': field.required ? 'true' : null,
        disabled: !!field.disabled
      }, children);
      control.value = str(rawValue);
      if (control.value === '' && !hasEmpty) control.selectedIndex = 0;
    } else {
      const inputType = ['text', 'number', 'date', 'url', 'tel'].includes(type) ? type : 'text';
      let listId = null;
      if (Array.isArray(field.datalist) && field.datalist.length) {
        listId = `${id}-list`;
        const list = ctx.el('datalist', { id: listId });
        for (const item of field.datalist) {
          const value = item && typeof item === 'object' ? item.value : item;
          const label = item && typeof item === 'object' ? item.label : item;
          list.append(ctx.el('option', { value: str(value) }, str(label)));
        }
        wrap.append(list);
      }
      let inputmode = field.inputmode || null;
      if (!inputmode && inputType === 'number') inputmode = field.step && Number(field.step) % 1 !== 0 ? 'decimal' : 'numeric';
      if (!inputmode && inputType === 'tel') inputmode = 'tel';
      if (!inputmode && inputType === 'url') inputmode = 'url';
      control = ctx.el('input', {
        id,
        name: fieldName(field),
        type: inputType,
        class: 'input',
        placeholder: field.placeholder || null,
        autocomplete: field.autocomplete || 'off',
        inputmode,
        list: listId,
        min: inputType === 'number' && field.min !== undefined && field.min !== null ? field.min : null,
        max: inputType === 'number' && field.max !== undefined && field.max !== null ? field.max : null,
        step: inputType === 'number' ? (field.step === undefined || field.step === null ? 'any' : field.step) : null,
        required: !!field.required,
        'aria-required': field.required ? 'true' : null,
        disabled: !!field.disabled
      });
      control.value = str(rawValue);
      if (inputType === 'date' && control.value && !looksLikeDate(control.value)) control.value = '';
    }
    const label = markRequired(ctx.el('label', { for: id }, str(field.label) || fieldName(field)));
    wrap.insertBefore(label, wrap.firstChild);
    wrap.append(control);
    ref.control = control;
  }

  if (field.help) {
    wrap.append(ctx.el('p', { class: 'form-help', id: helpId }, str(field.help)));
  }
  ref.warnNode = ctx.el('p', { class: 'form-warn', id: warnId, hidden: true });
  ref.errorNode = ctx.el('p', { class: 'form-error', id: errorId, hidden: true });
  wrap.append(ref.warnNode, ref.errorNode);

  return { ref, wrap };
}

function syncDescribedBy(ref) {
  const ids = [];
  if (ref.helpId) ids.push(ref.helpId);
  if (ref.warnText) ids.push(ref.warnId);
  if (ref.errorText) ids.push(ref.errorId);
  if (ids.length) ref.control.setAttribute('aria-describedby', ids.join(' '));
  else ref.control.removeAttribute('aria-describedby');
}

function clearMessages(ref) {
  ref.errorText = '';
  ref.warnText = '';
  ref.errorNode.textContent = '';
  ref.warnNode.textContent = '';
  ref.errorNode.hidden = true;
  ref.warnNode.hidden = true;
  ref.control.removeAttribute('aria-invalid');
  syncDescribedBy(ref);
}

function setError(ref, message) {
  ref.errorText = message;
  ref.errorNode.textContent = message;
  ref.errorNode.hidden = false;
  ref.control.setAttribute('aria-invalid', 'true');
  syncDescribedBy(ref);
}

function setWarning(ref, message) {
  ref.warnText = message;
  ref.warnNode.textContent = message;
  ref.warnNode.hidden = false;
  syncDescribedBy(ref);
}

/* ---------- validation ---------- */

function numberValue(ref) {
  const { field, control } = ref;
  const raw = latinDigits(control.value).replace(/[,\u066c\s]/g, '');
  if (!raw) {
    if (field.required) {
      setError(ref, 'هذا الحقل مطلوب');
      return { ok: false, value: '' };
    }
    return { ok: true, value: '' };
  }
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    setError(ref, 'أدخل رقمًا صحيحًا');
    return { ok: false, value: '' };
  }
  const hasMin = field.min !== undefined && field.min !== null && field.min !== '';
  const hasMax = field.max !== undefined && field.max !== null && field.max !== '';
  if (hasMin && value < Number(field.min)) {
    setError(ref, `القيمة يجب ألا تقل عن ${field.min}`);
    return { ok: false, value };
  }
  if (hasMax && value > Number(field.max)) {
    setError(ref, `القيمة يجب ألا تتجاوز ${field.max}`);
    return { ok: false, value };
  }
  return { ok: true, value };
}

function validateField(ref) {
  const { field, control, type } = ref;
  clearMessages(ref);

  if (field.disabled) {
    if (type === 'switch') return { ok: true, value: !!control.checked };
    if (type === 'number') {
      const raw = latinDigits(control.value).replace(/[,\u066c\s]/g, '');
      return { ok: true, value: raw ? Number(raw) : '' };
    }
    return { ok: true, value: str(control.value).trim() };
  }

  if (type === 'switch') {
    const value = !!control.checked;
    if (field.required && !value) {
      setError(ref, 'فعّل هذا الخيار للمتابعة');
      return { ok: false, value };
    }
    return { ok: true, value };
  }

  if (type === 'number') return numberValue(ref);

  const value = str(control.value).trim();

  if (!value) {
    if (field.required) {
      setError(ref, type === 'select' ? 'اختر قيمة' : 'هذا الحقل مطلوب');
      return { ok: false, value: '' };
    }
    return { ok: true, value: '' };
  }

  if (type === 'date' && !looksLikeDate(value)) {
    setError(ref, 'تاريخ غير صالح');
    return { ok: false, value };
  }

  if (type === 'url' && !/^https?:\/\//i.test(value)) {
    setWarning(ref, 'يُفضّل أن يبدأ الرابط بـ http:// أو https://');
  }

  return { ok: true, value };
}

function validateAll(refs) {
  const data = {};
  let firstInvalid = null;
  for (const ref of refs) {
    const result = validateField(ref);
    data[fieldName(ref.field)] = result.value;
    if (!result.ok && !firstInvalid) firstInvalid = ref;
  }
  return { data, firstInvalid };
}

/* ---------- openForm ---------- */

export function openForm({
  ctx,
  title = '',
  subtitle = '',
  fields = [],
  values = {},
  submitLabel = 'حفظ',
  onSubmit,
  danger,
  wide = false
} = {}) {
  if (!ctx || typeof ctx.el !== 'function' || typeof ctx.openModal !== 'function') {
    throw new TypeError('openForm: ctx.el و ctx.openModal مطلوبان');
  }
  ensureStyles();
  seq += 1;

  const list = Array.isArray(fields) ? fields.filter((field) => field && fieldName(field)) : [];
  const source = values && typeof values === 'object' ? values : {};
  const body = ctx.el('div', { class: 'form-body' });
  if (subtitle) body.append(ctx.el('p', { class: 'form-subtitle' }, str(subtitle)));
  const form = ctx.el('form', { class: 'form-grid', novalidate: true });
  const refs = [];

  list.forEach((field, index) => {
    const built = buildField(ctx, field, source[fieldName(field)], index);
    refs.push(built.ref);
    form.append(built.wrap);
  });
  body.append(form);

  const modal = ctx.openModal({ title: str(title), body, actions: [] });
  if (!modal || !modal.el) return modal || { close() {} };
  modal.el.classList.add('form-sheet');
  if (wide) modal.el.classList.add('form-sheet--wide');

  const footer = modal.el.querySelector('.modal__foot');
  const saveBtn = ctx.el('button', { class: 'btn btn-primary', type: 'button' }, str(submitLabel) || 'حفظ');
  const cancelBtn = ctx.el('button', { class: 'btn btn-ghost', type: 'button' }, 'إلغاء');
  const spacer = ctx.el('span', { class: 'form-foot__spacer', 'aria-hidden': 'true' });
  cancelBtn.addEventListener('click', () => modal.close());

  footer.replaceChildren();
  footer.classList.add('form-foot');

  let dangerBtn = null;
  let dangerArmed = false;
  let dangerTimer = 0;
  let saving = false;
  let dangerBusy = false;

  const toastError = (err, fallback) => {
    const message = err && err.message ? err.message : fallback;
    if (typeof ctx.toast === 'function') ctx.toast(message, 'error');
    console.error('[forms]', err);
  };

  if (danger && typeof danger.onConfirm === 'function') {
    const label = str(danger.label) || 'حذف';
    const confirmLabel = str(danger.confirmLabel) || 'تأكيد الحذف';
    dangerBtn = ctx.el('button', { class: 'btn btn-danger', type: 'button' }, label);
    const disarm = () => {
      dangerArmed = false;
      dangerBtn.textContent = label;
      dangerBtn.classList.remove('is-armed');
      clearTimeout(dangerTimer);
    };
    const arm = () => {
      dangerArmed = true;
      dangerBtn.textContent = confirmLabel;
      dangerBtn.classList.add('is-armed');
      clearTimeout(dangerTimer);
      dangerTimer = setTimeout(disarm, DANGER_RESET_MS);
    };
    dangerBtn.addEventListener('click', async () => {
      if (saving || dangerBusy) return;
      if (!dangerArmed) {
        arm();
        return;
      }
      clearTimeout(dangerTimer);
      dangerArmed = false;
      dangerBusy = true;
      dangerBtn.disabled = true;
      dangerBtn.textContent = 'جارٍ التنفيذ…';
      try {
        const result = await danger.onConfirm();
        if (result !== false) modal.close();
      } catch (err) {
        toastError(err, 'تعذّر تنفيذ الإجراء');
        dangerBtn.disabled = false;
        dangerBtn.textContent = label;
      } finally {
        dangerBusy = false;
      }
    });
    footer.append(dangerBtn);
  }

  footer.append(spacer, cancelBtn, saveBtn);

  const setSaving = (on) => {
    saving = on;
    saveBtn.disabled = on;
    cancelBtn.disabled = on;
    if (dangerBtn && !dangerBusy) dangerBtn.disabled = on;
    saveBtn.textContent = on ? 'جارٍ الحفظ…' : str(submitLabel) || 'حفظ';
  };

  async function submit() {
    if (saving) return;
    const { data, firstInvalid } = validateAll(refs);
    if (firstInvalid) {
      firstInvalid.control.focus({ preventScroll: false });
      if (firstInvalid.errorNode) firstInvalid.errorNode.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (typeof onSubmit !== 'function') {
      modal.close();
      return;
    }
    let result;
    try {
      result = onSubmit(data);
      if (result && typeof result.then === 'function') {
        setSaving(true);
        result = await result;
      }
    } catch (err) {
      setSaving(false);
      toastError(err, 'تعذّر الحفظ');
      return;
    }
    setSaving(false);
    if (result !== false) modal.close();
  }

  saveBtn.addEventListener('click', () => { submit(); });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });

  modal.el.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      submit();
      return;
    }
    const target = event.target;
    if (!target || target.tagName !== 'INPUT') return;
    if (['button', 'checkbox', 'submit'].includes(target.type)) return;
    event.preventDefault();
    submit();
  });

  const firstControl = refs.length ? refs[0].control : null;
  requestAnimationFrame(() => {
    if (!modal.el.isConnected || !firstControl) return;
    const active = document.activeElement;
    if (active && modal.el.contains(active) && active !== modal.el.querySelector('.modal__close')) return;
    firstControl.focus({ preventScroll: true });
  });

  return { close: () => modal.close() };
}

/* ---------- confirmDelete ---------- */

export function confirmDelete({ ctx, title = 'حذف', message = '', detail = '', onConfirm } = {}) {
  if (!ctx || typeof ctx.el !== 'function') {
    throw new TypeError('confirmDelete: ctx.el مطلوب');
  }
  ensureStyles();

  return new Promise((resolve) => {
    let settled = false;
    let busy = false;
    const settle = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    const body = ctx.el('div', { class: 'form-confirm' }, ctx.el('p', { class: 'modal__text' }, str(message)));
    if (detail) body.append(ctx.el('p', { class: 'form-confirm__detail' }, str(detail)));

    if (typeof ctx.openModal !== 'function') {
      Promise.resolve(ctx.confirmDialog ? ctx.confirmDialog(str(message)) : false).then(async (ok) => {
        if (!ok) {
          settle(false);
          return;
        }
        try {
          if (typeof onConfirm === 'function') await onConfirm();
          settle(true);
        } catch (err) {
          if (typeof ctx.toast === 'function') ctx.toast((err && err.message) || 'تعذّر الحذف', 'error');
          console.error('[forms] delete failed', err);
          settle(false);
        }
      });
      return;
    }

    const modal = ctx.openModal({
      title: str(title) || 'حذف',
      body,
      actions: [],
      onClose: () => settle(false)
    });
    if (!modal || !modal.el) {
      settle(false);
      return;
    }
    modal.el.classList.add('form-sheet');
    const footer = modal.el.querySelector('.modal__foot');
    footer.replaceChildren();
    footer.classList.add('form-foot');

    const cancelBtn = ctx.el('button', { class: 'btn btn-ghost', type: 'button' }, 'إلغاء');
    const deleteBtn = ctx.el('button', { class: 'btn btn-danger', type: 'button' }, 'حذف');
    const spacer = ctx.el('span', { class: 'form-foot__spacer', 'aria-hidden': 'true' });
    footer.append(spacer, cancelBtn, deleteBtn);

    cancelBtn.addEventListener('click', () => modal.close());

    deleteBtn.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      deleteBtn.disabled = true;
      cancelBtn.disabled = true;
      deleteBtn.textContent = 'جارٍ الحذف…';
      try {
        if (typeof onConfirm === 'function') await onConfirm();
        busy = false;
        settle(true);
        modal.close();
      } catch (err) {
        busy = false;
        deleteBtn.disabled = false;
        cancelBtn.disabled = false;
        deleteBtn.textContent = 'حذف';
        if (typeof ctx.toast === 'function') ctx.toast((err && err.message) || 'تعذّر الحذف', 'error');
        console.error('[forms] delete failed', err);
      }
    });

    requestAnimationFrame(() => {
      if (cancelBtn.isConnected) cancelBtn.focus({ preventScroll: true });
    });
  });
}

/* ---------- toastUndo ---------- */

export function toastUndo(ctx, message, onUndo) {
  if (!ctx || typeof ctx.el !== 'function') {
    throw new TypeError('toastUndo: ctx.el مطلوب');
  }
  ensureStyles();
  const host = document.getElementById('toast-host');
  if (!host) return () => {};

  const node = ctx.el('div', { class: 'toast toast--undo', role: 'status' });
  const undoBtn = ctx.el('button', { class: 'toast__undo', type: 'button' }, 'تراجع');
  const closeBtn = ctx.el('button', { class: 'toast__close', type: 'button', 'aria-label': 'إغلاق' }, iconEl('i-close'));
  node.append(
    ctx.el('span', { class: 'toast__icon', 'aria-hidden': 'true' }, iconEl('i-info')),
    ctx.el('p', { class: 'toast__text' }, str(message)),
    undoBtn,
    closeBtn
  );

  let remaining = UNDO_MS;
  let startedAt = 0;
  let timer = 0;
  let called = false;

  const close = () => {
    clearTimeout(timer);
    timer = 0;
    if (!node.isConnected) return;
    node.classList.add('toast--out');
    setTimeout(() => node.remove(), 200);
  };
  const start = () => {
    startedAt = Date.now();
    timer = setTimeout(close, remaining);
  };
  const pause = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    remaining = Math.max(1500, remaining - (Date.now() - startedAt));
  };
  const resume = () => {
    if (timer || called || !node.isConnected) return;
    start();
  };
  const undo = () => {
    if (called || !node.isConnected) return;
    called = true;
    clearTimeout(timer);
    timer = 0;
    undoBtn.disabled = true;
    try {
      if (typeof onUndo === 'function') onUndo();
    } catch (err) {
      console.error('[forms] undo failed', err);
    }
    close();
  };

  undoBtn.addEventListener('click', undo);
  closeBtn.addEventListener('click', close);
  node.addEventListener('mouseenter', pause);
  node.addEventListener('mouseleave', resume);
  node.addEventListener('focusin', pause);
  node.addEventListener('focusout', (event) => {
    if (!node.contains(event.relatedTarget)) resume();
  });

  host.append(node);
  start();
  return close;
}
