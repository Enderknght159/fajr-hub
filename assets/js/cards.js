/* دروس الفجر — بطاقات النشر (cards.js)
   قوالب «بطاقات النشر»: صورة الشيخ وغلاف الكتاب مدمجان في اللوحة، وتُرسم فوقهما
   لوحة رقم الدرس والعنوان والتاريخ. لوحة الكتاب تُعاد عند مقاربة كتاب مختلف.
   لا مكتبات خارجية؛ كل النصوص عبر fillText. */

const CANVAS_W = 1920;
const CANVAS_H = 1080;

const FONT_FAMILY = '"Hacen Algeria HD"';
const CREAM = '#efe7d5';
const WHITE = '#ffffff';
const GOLD = '#BFA35A';
const GOLD_PILL = '#C9AC5F';
const GREEN_TEXT = '#0F7C5A';
const COVER_GREEN = '#0c3a2b';
const MUTED = '#a08f63';

const NUMBER_LABEL_SIZE = 24;
const NUMBER_SIZE = 86;
const STAMP_SIZE = 46;

const PANEL = { x: 1448, y: 188, w: 462, h: 660, r: 46 };
const COVER = { x: 1518, y: 222, w: 306, h: 372, r: 14 };
const COVER_PILL = { x: 1518, y: 638, w: 306, h: 62, r: 31 };

const TITLE_SIZES = [84, 80, 76, 72, 68, 64, 60, 56, 52, 50, 48, 46];

const CARD_BASE = new URL('../cards/', import.meta.url);

const SUBJECTS = [
  { key: 'tafsir', name: 'التفسير', book: 'كتاب تفسير آيات الأحكام', plate: 'tafsir' },
  { key: 'hadith', name: 'الحديث', book: 'كتاب طرح التثريب في شرح التقريب', plate: 'hadith' },
  { key: 'fikh', name: 'الفقه', book: 'كتاب فتح المعين بشرح قرّة العين', plate: 'fikh' },
  { key: 'term', name: 'مصطلح الحديث', book: 'كتاب نزهة النظر في شرح نخبة الفكر', plate: 'term' },
  { key: 'sufi', name: 'التصوف', book: 'كتاب التعرّف لمذهب أهل التصوف', plate: 'sufi' },
  { key: 'nahw', name: 'النحو', book: 'كتاب الإعراب عن قواعد الإعراب', plate: 'nahw' },
  { key: 'usul', name: 'أصول الفقه', book: 'كتاب سلم الوصول إلى علم الأصول', plate: 'term' }
];

// الكتاب المطبوخ داخل كل لوحة (لا يمكن تغييره إلا بتغطية اللوحة اليمنى).
const BAKED_BOOK = {
  tafsir: 'كتاب تفسير آيات الأحكام',
  hadith: 'كتاب طرح التثريب في شرح التقريب',
  fikh: 'كتاب فتح المعين بشرح قرّة العين',
  term: 'كتاب نزهة النظر في شرح نخبة الفكر',
  sufi: 'كتاب التعرّف لمذهب أهل التصوف',
  nahw: 'كتاب قواعد اللغة العربية المشهور بالرابع'
};

// تملؤها preloadCards من assets/cards/layout.json.
export const CARD_LAYOUT = {};

const plates = {};
let fontsInjected = false;
let preloadPromise = null;

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function isoParts(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return null;
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

function formatStampDate(iso) {
  const p = isoParts(iso);
  return p ? `${p.d}/${p.m}/${p.y}` : '—';
}

function formatFileNameDate(iso) {
  const p = isoParts(iso);
  return p ? `${p.d}-${p.m}-${p.y}` : '—';
}

function sanitizeFileName(name) {
  return String(name).replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim();
}

function normalizeBook(value) {
  return String(value ?? '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^كتاب\s+/i, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function subjectByKey(key) {
  return SUBJECTS.find((s) => s.key === key) || null;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/* Assets                                                             */
/* ------------------------------------------------------------------ */

function injectFonts() {
  if (fontsInjected || !document.head) return;
  fontsInjected = true;
  const faces = [
    ['"Hacen Algeria HD"', 'HacenAlgeriaHD.ttf'],
    ['"Hacen Algeria"', 'HacenAlgeria.ttf']
  ];
  const style = document.createElement('style');
  style.id = 'fajr-card-fonts';
  style.textContent = faces
    .map(([family, file]) => '@font-face{font-family:' + family
      + `;font-style:normal;font-weight:400;font-display:block;src:url("`
      + new URL(`../fonts/${file}`, import.meta.url).href + '") format("truetype")}')
    .join('\n');
  document.head.appendChild(style);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`تعذّر تحميل ${src}`));
    img.src = src;
  });
}

async function doPreload() {
  injectFonts();
  try {
    if (document.fonts && document.fonts.load) {
      await Promise.allSettled([
        document.fonts.load(`400 ${NUMBER_SIZE}px ${FONT_FAMILY}`),
        document.fonts.load(`400 ${STAMP_SIZE}px ${FONT_FAMILY}`)
      ]);
      if (document.fonts.ready) await document.fonts.ready;
    }
  } catch { /* fonts are best-effort */ }

  const response = await fetch(new URL('layout.json', CARD_BASE).href, { cache: 'no-cache' });
  if (!response.ok) throw new Error('تعذّر تحميل قوالب بطاقات النشر');
  const layout = await response.json();
  Object.assign(CARD_LAYOUT, layout);

  await Promise.all(Object.keys(layout).map((key) => loadImage(
    new URL(layout[key].plate, CARD_BASE).href
  ).then((img) => { plates[key] = img; })));
}

export function preloadCards() {
  if (!preloadPromise) {
    preloadPromise = doPreload().catch((err) => {
      preloadPromise = null;
      throw err;
    });
  }
  return preloadPromise;
}

/* ------------------------------------------------------------------ */
/* Text fitting                                                       */
/* ------------------------------------------------------------------ */

function wrapTitle(ctx, text, bubbles, size) {
  ctx.font = `400 ${size}px ${FONT_FAMILY}`;
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let index = 0;
  while (index < words.length) {
    if (lines.length >= bubbles.length) return null;
    const limit = bubbles[lines.length].w - 56;
    let line = words[index++];
    while (index < words.length) {
      const trial = `${line} ${words[index]}`;
      if (ctx.measureText(trial).width > limit) break;
      line = trial;
      index += 1;
    }
    lines.push(line);
  }
  if (!lines.length) return null;
  const fits = lines.every((line, i) => ctx.measureText(line).width <= bubbles[i].w - 28);
  return fits ? lines : null;
}

function truncateTitle(ctx, text, bubbles, size) {
  ctx.font = `400 ${size}px ${FONT_FAMILY}`;
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let index = 0;
  while (index < words.length && lines.length < bubbles.length) {
    const limit = bubbles[lines.length].w - 56;
    let line = words[index++];
    while (index < words.length) {
      const trial = `${line} ${words[index]}`;
      if (ctx.measureText(trial).width > limit) break;
      line = trial;
      index += 1;
    }
    lines.push(line);
  }
  if (!lines.length) return ['…'];
  if (index < words.length) {
    const limit = bubbles[lines.length - 1].w - 56;
    let last = lines[lines.length - 1];
    while (last && ctx.measureText(`${last} …`).width > limit) {
      const parts = last.split(' ');
      parts.pop();
      last = parts.join(' ');
    }
    lines[lines.length - 1] = last ? `${last} …` : '…';
  }
  return lines;
}

function wrapWords(ctx, text, maxWidth, size, maxLines) {
  ctx.font = `400 ${size}px ${FONT_FAMILY}`;
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let index = 0;
  while (index < words.length && lines.length < maxLines) {
    let line = words[index++];
    while (index < words.length) {
      const trial = `${line} ${words[index]}`;
      if (ctx.measureText(trial).width > maxWidth) break;
      line = trial;
      index += 1;
    }
    lines.push(line);
  }
  return { lines, done: index >= words.length };
}

function fitText(ctx, text, maxWidth, maxSize, minSize, maxLines) {
  let best = null;
  for (let size = maxSize; size >= minSize; size -= 2) {
    best = wrapWords(ctx, text, maxWidth, size, maxLines);
    best.size = size;
    if (best.done) return best;
  }
  const limit = maxWidth;
  let last = best.lines[best.lines.length - 1] || '';
  while (last && ctx.measureText(`${last} …`).width > limit) {
    const parts = last.split(' ');
    parts.pop();
    last = parts.join(' ');
  }
  best.lines[best.lines.length - 1] = last ? `${last} …` : '…';
  return best;
}

/* ------------------------------------------------------------------ */
/* Rendering                                                          */
/* ------------------------------------------------------------------ */

function prepareCanvas(canvas, scale) {
  canvas.width = Math.round(CANVAS_W * scale);
  canvas.height = Math.round(CANVAS_H * scale);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textBaseline = 'alphabetic';
  return ctx;
}

function drawNumber(ctx, box, lessonNo) {
  const cx = box.x + box.w / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = `400 ${NUMBER_LABEL_SIZE}px ${FONT_FAMILY}`;
  ctx.fillText('رقم الدرس', cx, box.y + 38);
  ctx.fillStyle = WHITE;
  ctx.font = `400 ${NUMBER_SIZE}px ${FONT_FAMILY}`;
  ctx.fillText(String(lessonNo ?? ''), cx, box.y + 128, box.w - 30);
}

function drawTitle(ctx, text, bubbles) {
  let size = TITLE_SIZES[TITLE_SIZES.length - 1];
  let lines = null;
  for (const candidate of TITLE_SIZES) {
    const wrapped = wrapTitle(ctx, text, bubbles, candidate);
    if (wrapped) {
      size = candidate;
      lines = wrapped;
      break;
    }
  }
  if (!lines) lines = truncateTitle(ctx, text, bubbles, size);

  ctx.font = `400 ${size}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = WHITE;
  lines.forEach((line, i) => {
    const box = bubbles[i];
    if (!box) return;
    ctx.fillText(line, box.x + box.w / 2, box.y + box.h / 2 + size * 0.36, box.w - 28);
  });
}

function drawStamp(ctx, box, text) {
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN_TEXT;
  ctx.font = `400 ${STAMP_SIZE}px ${FONT_FAMILY}`;
  ctx.fillText(text, box.x + box.w / 2, box.y + box.h / 2 + STAMP_SIZE * 0.36, box.w - 24);
}

function overrideBook(subject, bookTitle) {
  if (subject.key === 'usul') {
    return { title: 'كتاب سلم الوصول إلى علم الأصول', author: 'حافظ بن أحمد الحكمي' };
  }
  if (subject.key === 'nahw') {
    return {
      title: bookTitle || 'كتاب قواعد اللغة العربية المشهور بالرابع',
      author: 'مجموعة من المؤلفين'
    };
  }
  return { title: bookTitle || subject.book, author: 'دروس الفجر' };
}

function drawPanel(ctx, subject, plateKey, bookTitle) {
  const book = overrideBook(subject, bookTitle);

  ctx.save();
  ctx.shadowColor = 'rgba(12,58,43,.20)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  roundRectPath(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, PANEL.r);
  ctx.fillStyle = '#fffdf8';
  ctx.fill();
  ctx.restore();

  roundRectPath(ctx, COVER.x, COVER.y, COVER.w, COVER.h, COVER.r);
  ctx.fillStyle = COVER_GREEN;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = GOLD;
  ctx.stroke();

  const coverWidth = COVER.w - 52;
  const coverText = fitText(ctx, book.title, coverWidth, 34, 20, 4);
  ctx.font = `400 ${coverText.size}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  const lineHeight = coverText.size * 1.5;
  const coverTop = COVER.y + (COVER.h - 46 - coverText.lines.length * lineHeight) / 2;
  coverText.lines.forEach((line, i) => {
    ctx.fillText(line, COVER.x + COVER.w / 2, coverTop + coverText.size + i * lineHeight, coverWidth);
  });
  ctx.fillStyle = CREAM;
  ctx.font = `400 20px ${FONT_FAMILY}`;
  ctx.fillText(book.author, COVER.x + COVER.w / 2, COVER.y + COVER.h - 26, coverWidth);

  roundRectPath(ctx, COVER_PILL.x, COVER_PILL.y, COVER_PILL.w, COVER_PILL.h, COVER_PILL.r);
  ctx.fillStyle = GOLD_PILL;
  ctx.fill();
  ctx.fillStyle = WHITE;
  ctx.font = `400 38px ${FONT_FAMILY}`;
  ctx.fillText(
    `درس ${subject.name}`,
    COVER_PILL.x + COVER_PILL.w / 2,
    COVER_PILL.y + COVER_PILL.h / 2 + 38 * 0.36,
    COVER_PILL.w - 26
  );

  const titleLines = fitText(ctx, book.title, COVER_PILL.w - 34, 30, 22, 2);
  ctx.fillStyle = GREEN_TEXT;
  ctx.font = `400 ${titleLines.size}px ${FONT_FAMILY}`;
  titleLines.lines.forEach((line, i) => {
    ctx.fillText(line, 1701, 735 + i * 36, COVER_PILL.w - 34);
  });
  ctx.fillStyle = MUTED;
  ctx.font = `400 26px ${FONT_FAMILY}`;
  ctx.fillText(book.author, 1701, 790, COVER_PILL.w - 34);
}

export function renderCard(canvas, {
  subjectKey, lessonNo, dateISO, title, bookTitle, scale = 0.5
} = {}) {
  const subject = subjectByKey(subjectKey);
  if (!subject) throw new Error(`مادة غير معروفة: ${subjectKey}`);
  if (!canvas || typeof canvas.getContext !== 'function') throw new Error('عنصر canvas غير صالح');

  const plateKey = subject.plate;
  const layout = CARD_LAYOUT[plateKey];
  if (!layout) throw new Error('لم تُحمَّل قوالب بطاقات النشر بعد');

  const shownBook = (bookTitle && String(bookTitle).trim()) || subject.book;
  const heading = (title && String(title).trim()) || shownBook || subject.name;
  const needsPanel = subject.key === 'usul'
    || normalizeBook(shownBook) !== normalizeBook(BAKED_BOOK[plateKey]);

  const ctx = prepareCanvas(canvas, scale);
  const img = plates[plateKey];
  if (img) {
    ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
  } else {
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  drawTitle(ctx, heading, layout.bubbles);
  drawNumber(ctx, layout.number, lessonNo);
  drawStamp(ctx, layout.date, `بتاريخ : ${formatStampDate(dateISO)}`);
  drawStamp(ctx, layout.lesson, `الدرس : ${lessonNo ?? ''}`);
  if (needsPanel) drawPanel(ctx, subject, plateKey, shownBook);
}

/* ------------------------------------------------------------------ */
/* Export                                                             */
/* ------------------------------------------------------------------ */

export function cardFilenameFor({ subjectKey, dateISO } = {}) {
  const subject = subjectByKey(subjectKey);
  const name = subject ? subject.name : 'بطاقة';
  return sanitizeFileName(`${name}_${formatFileNameDate(dateISO)}.png`);
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('تعذّر إنشاء صورة PNG'));
      }, 'image/png');
    } catch (err) {
      reject(err);
    }
  });
}

export async function downloadCardOne(opts = {}, filename) {
  await preloadCards();
  const canvas = document.createElement('canvas');
  renderCard(canvas, { ...opts, scale: 1 });
  const blob = await canvasToBlob(canvas);
  const name = sanitizeFileName(filename || cardFilenameFor(opts));
  downloadBlob(blob, name);
  return name;
}

export async function downloadCardsZip(items, zipName) {
  const list = (items || []).filter(Boolean);
  if (!list.length) throw new Error('لا توجد بطاقات للتصدير');
  await preloadCards();

  const canvas = document.createElement('canvas');
  const groups = new Map();
  list.forEach((item) => {
    const key = `${item.subjectKey}|${item.dateISO}`;
    groups.set(key, (groups.get(key) || 0) + 1);
  });

  const files = [];
  const usedNames = new Set();
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    renderCard(canvas, { ...item, scale: 1 });
    const blob = await canvasToBlob(canvas);
    const data = new Uint8Array(await blob.arrayBuffer());
    let name = sanitizeFileName(item.filename || cardFilenameFor(item));
    if (!item.filename && (groups.get(`${item.subjectKey}|${item.dateISO}`) || 1) > 1) {
      name = sanitizeFileName(name.replace(/(\.png)$/i, `_الدرس-${item.lessonNo ?? i + 1}$1`));
    }
    if (usedNames.has(name)) {
      name = sanitizeFileName(name.replace(/(\.png)$/i, `_${i + 1}$1`));
    }
    usedNames.add(name);
    files.push({ name, data });
  }

  downloadBlob(makeZip(files), sanitizeFileName(zipName || 'بطاقات-دروس-الفجر.zip'));
  return files.map((f) => f.name);
}

/* ------------------------------------------------------------------ */
/* ZIP (store, UTF-8 names)                                           */
/* ------------------------------------------------------------------ */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosDateTime(date = new Date()) {
  const time = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | ((Math.floor(date.getSeconds() / 2)) & 0x1f);
  const day = (((date.getFullYear() - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f);
  return { time, day };
}

function makeZip(files) {
  const encoder = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  const { time, day } = dosDateTime();

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = file.data;
    const crc = crc32(data);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, time, true);
    lv.setUint16(12, day, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    parts.push(local, data);

    const cen = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, day, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cen.set(nameBytes, 46);
    central.push(cen);

    offset += local.length + data.length;
  }

  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...parts, ...central, end], { type: 'application/zip' });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
