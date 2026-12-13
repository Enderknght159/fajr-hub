/* دروس الفجر — محرّك ثمبنيلات الدروس (Canvas 1920×1080).
   قوالب ثابتة لكل مادة + لوحة عامة لأي كتاب آخر. لا مكتبات خارجية ولا شبكة. */

const CANVAS_W = 1920;
const CANVAS_H = 1080;

export const SUBJECTS = [
  { key: 'tafsir', name: 'التفسير', book: 'كتاب تفسير آيات الأحكام', hasPlate: true },
  { key: 'hadith', name: 'الحديث', book: 'كتاب طرح التثريب في شرح التقريب', hasPlate: true },
  { key: 'fikh', name: 'الفقه', book: 'كتاب فتح المعين بشرح قرَّة العين', hasPlate: true },
  { key: 'term', name: 'مصطلح الحديث', book: 'كتاب نزهة النظر في شرح نخبة الفكر', hasPlate: true },
  { key: 'sufi', name: 'التصوف', book: 'كتاب التعرُّف لمذهب أهل التَّصوف', hasPlate: true },
  { key: 'nahw', name: 'النحو', book: 'كتاب الإعراب عن قواعد الإعراب', hasPlate: true },
  { key: 'usul', name: 'أصول الفقه', book: 'كتاب سلم الوصول إلى علم الأصول', hasPlate: false },
];

// Pixel-accurate positions measured from the master PSD (1920x1080).
export const LAYOUT = {
  tafsir: { date: { x: 576.96, y: 880.71 }, lesson: { x: 1384.84, y: 878.84, size: 48.72 } },
  term:   { date: { x: 576.96, y: 836.31 }, lesson: { x: 1392.39, y: 833.56, size: 47.472 } },
  fikh:   { date: { x: 576.96, y: 829.71 }, lesson: { x: 1376.96, y: 829.71, size: 52.512 } },
  hadith: { date: { x: 576.96, y: 840.71 }, lesson: { x: 1401.04, y: 838.88, size: 44.496 } },
  sufi:   { date: { x: 576.96, y: 850.71 }, lesson: { x: 1376.96, y: 850.71, size: 52.512 } },
  nahw:   { date: { x: 576.96, y: 850.71 }, lesson: { x: 1376.96, y: 850.71, size: 52.512 } },
};

// Exact plate geometry for rebuilt/custom book titles.
export const PLATE = {
  tafsir: {
    pill: { x: 431, y: 517, w: 306, h: 110, r: 32, size: 64.368, baseline: 596.16 },
    label: { right: 1528, baseline: 609.38, size: 73.5 },
    title: { right: 1528, center: 717.5, size: 114.66, maxWidth: 1128 },
    topLine: { x1: 766, x2: 1248, y: 588 },
    bottomLine: { x1: 766, x2: 1189, y: 867 },
    datePill: { x: 431, y: 820, w: 292, h: 90, r: 32 },
    lessonPill: { x: 1188, y: 820, w: 396, h: 90, r: 32 },
    date: { x: 576.96, y: 880.71 },
    lesson: { x: 1384.84, y: 878.84, size: 48.72 },
  },
  term: {
    pill: { x: 431, y: 514, w: 470, h: 116, r: 32, size: 67.104, baseline: 597.2 },
    label: { right: 1574, baseline: 610.97, size: 76.86 },
    title: { right: 1574, center: 709, size: 78.54, maxWidth: 1160 },
    topLine: { x1: 913, x2: 1282, y: 589 },
    bottomLine: { x1: 766, x2: 1189, y: 821 },
    datePill: { x: 431, y: 774, w: 292, h: 90, r: 32 },
    lessonPill: { x: 1188, y: 774, w: 396, h: 90, r: 32 },
    date: { x: 576.96, y: 836.31 },
    lesson: { x: 1392.39, y: 833.56, size: 47.472 },
  },
  fikh: {
    pill: { x: 431, y: 517, w: 267, h: 110, r: 32, size: 64.368, baseline: 596.16 },
    label: { right: 1528, baseline: 609.38, size: 73.5 },
    title: { right: 1528, center: 695.5, size: 83.52, maxWidth: 1128 },
    topLine: { x1: 727, x2: 1248, y: 588 },
    bottomLine: { x1: 766, x2: 1189, y: 816 },
    datePill: { x: 431, y: 769, w: 292, h: 90, r: 32 },
    lessonPill: { x: 1188, y: 769, w: 396, h: 90, r: 32 },
    date: { x: 576.96, y: 829.71 },
    lesson: { x: 1376.96, y: 829.71, size: 52.512 },
  },
  hadith: {
    pill: { x: 431, y: 517, w: 267, h: 110, r: 32, size: 64.368, baseline: 596.16 },
    label: { right: 1528, baseline: 609.38, size: 73.5 },
    title: { right: 1527, center: 710, size: 80.112, maxWidth: 1128 },
    topLine: { x1: 727, x2: 1248, y: 588 },
    bottomLine: { x1: 766, x2: 1189, y: 827 },
    datePill: { x: 431, y: 780, w: 292, h: 90, r: 32 },
    lessonPill: { x: 1188, y: 780, w: 396, h: 90, r: 32 },
    date: { x: 576.96, y: 840.71 },
    lesson: { x: 1401.04, y: 838.88, size: 44.496 },
  },
  sufi: {
    pill: { x: 431, y: 517, w: 267, h: 110, r: 32, size: 64.368, baseline: 596.16 },
    label: { right: 1528, baseline: 609.38, size: 73.5 },
    title: { right: 1527, center: 706.5, size: 83.136, maxWidth: 1128 },
    topLine: { x1: 727, x2: 1248, y: 588 },
    bottomLine: { x1: 766, x2: 1189, y: 837 },
    datePill: { x: 431, y: 790, w: 292, h: 90, r: 32 },
    lessonPill: { x: 1188, y: 790, w: 396, h: 90, r: 32 },
    date: { x: 576.96, y: 850.71 },
    lesson: { x: 1376.96, y: 850.71, size: 52.512 },
  },
  nahw: {
    pill: { x: 431, y: 508, w: 267, h: 110, r: 32, size: 64.368, baseline: 587.16 },
    label: { right: 1528, baseline: 600.38, size: 73.5 },
    title: { right: 1522, center: 703, size: 90.384, maxWidth: 1128 },
    topLine: { x1: 727, x2: 1248, y: 589 },
    bottomLine: { x1: 766, x2: 1189, y: 837 },
    datePill: { x: 431, y: 789, w: 292, h: 90, r: 32 },
    lessonPill: { x: 1188, y: 789, w: 396, h: 90, r: 32 },
    date: { x: 576.96, y: 850.71 },
    lesson: { x: 1376.96, y: 850.71, size: 52.512 },
  },
};

const DATE_FONT_SIZE = 52.512;
const FONT_FAMILY = '"Hacen Algeria HD"';
const HAIRLINE_GAP = 30;
const HAIRLINE_MIN = 56;
const CREAM = '#efe7d5';
const GOLD = '#BFA35A';
const GOLD_PILL = '#C9AC5F';
const GREEN_TEXT = '#0F7C5A';

const ASSET_BASE = new URL('../../assets/', import.meta.url);

const plates = {};
let baseImage = null;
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

function formatDate(iso) {
  const p = isoParts(iso);
  return p ? `${p.d}-${p.m}-${p.y}` : '—';
}

function normalizeHeader(value) {
  return String(value ?? '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeBook(value) {
  return normalizeHeader(value)
    .replace(/^كتاب\s+/i, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function bookMatches(subject, book) {
  if (!subject || !subject.book || !book) return false;
  return normalizeBook(subject.book) === normalizeBook(book);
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

// A short gold hairline that never touches the elements it separates.
function drawHairline(ctx, x1, x2, y) {
  const width = x2 - x1;
  if (!(width >= 8)) return;
  ctx.fillStyle = 'rgba(191,163,90,.60)';
  ctx.fillRect(x1, y, width, 4);
}

function sanitizeFileName(name) {
  return String(name).replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim();
}

/* ------------------------------------------------------------------ */
/* Assets                                                             */
/* ------------------------------------------------------------------ */

function assetURL(relative) {
  return new URL(relative, ASSET_BASE).href;
}

function injectFonts() {
  if (fontsInjected || !document.head) return;
  fontsInjected = true;
  const faces = [
    ['"Hacen Algeria HD"', 400, 'HacenAlgeriaHD.ttf'],
    ['"Hacen Algeria"', 400, 'HacenAlgeria.ttf'],
    ['"Hacen Algeria Bd"', 700, 'HacenAlgeria-Bold.ttf'],
  ];
  const style = document.createElement('style');
  style.id = 'fajr-thumb-fonts';
  style.textContent = faces
    .map(([family, weight, file]) => '@font-face{font-family:' + family
      + `;font-style:normal;font-weight:${weight};font-display:block;src:url("`
      + assetURL(`fonts/${file}`) + '") format("truetype")}')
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
        document.fonts.load(`400 52px ${FONT_FAMILY}`),
        document.fonts.load('400 16px "Hacen Algeria"'),
        document.fonts.load('700 16px "Hacen Algeria Bd"'),
      ]);
    }
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  } catch { /* fonts are best-effort */ }

  const jobs = SUBJECTS
    .filter((s) => s.hasPlate)
    .map((s) => loadImage(assetURL(`thumbs/${s.key}.webp`))
      .then((img) => { plates[s.key] = img; })
      .catch(() => {}));
  jobs.push(loadImage(assetURL('img/bg.webp'))
    .then((img) => { baseImage = img; })
    .catch(() => {}));
  await Promise.allSettled(jobs);
}

export function preload() {
  if (!preloadPromise) preloadPromise = doPreload();
  return preloadPromise;
}

/* ------------------------------------------------------------------ */
/* Canvas rendering                                                   */
/* ------------------------------------------------------------------ */

function prepareCanvas(canvas, scale) {
  canvas.width = Math.round(CANVAS_W * scale);
  canvas.height = Math.round(CANVAS_H * scale);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  return ctx;
}

export function renderThumb(canvas, { subjectKey, lessonNo, dateISO, bookTitle, scale = 0.5 } = {}) {
  const subject = subjectByKey(subjectKey);
  if (!subject) throw new Error(`مادة غير معروفة: ${subjectKey}`);
  if (!canvas || typeof canvas.getContext !== 'function') throw new Error('عنصر canvas غير صالح');

  const shownBook = (bookTitle && String(bookTitle).trim()) || subject.book;
  const img = plates[subject.key];
  const layout = LAYOUT[subject.key];

  if (subject.hasPlate && img && layout && bookMatches(subject, shownBook)) {
    const ctx = prepareCanvas(canvas, scale);
    ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `400 ${DATE_FONT_SIZE}px ${FONT_FAMILY}`;
    ctx.fillText(formatDate(dateISO), layout.date.x, layout.date.y);
    ctx.font = `400 ${layout.lesson.size}px ${FONT_FAMILY}`;
    ctx.fillText(`الدرس : (${lessonNo})`, layout.lesson.x, layout.lesson.y);
    return;
  }

  drawGenericPlate(canvas, subject, lessonNo, dateISO, shownBook, scale);
}

function drawGenericPlate(canvas, subject, lessonNumber, dateISO, bookTitle, scale) {
  const base = PLATE[subject.key] || PLATE.tafsir;
  const plate = {
    pill: { ...base.pill },
    label: { ...base.label },
    title: { ...base.title },
    topLine: { ...base.topLine },
    bottomLine: { ...base.bottomLine },
    datePill: { ...base.datePill },
    lessonPill: { ...base.lessonPill },
    date: { ...base.date },
    lesson: { ...base.lesson },
  };

  const ctx = prepareCanvas(canvas, scale);

  if (baseImage) {
    ctx.drawImage(baseImage, 0, 0, CANVAS_W, CANVAS_H);
  } else {
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // Measure where the "درس مادّة" label starts so the hairline can stop
  // before it with a real safety gap (never under the text).
  ctx.font = `400 ${plate.label.size}px ${FONT_FAMILY}`;
  const labelText = 'درس مادّة';
  const labelLeft = plate.label.right - ctx.measureText(labelText).width;

  if (!PLATE[subject.key]) {
    ctx.font = `400 ${plate.pill.size}px ${FONT_FAMILY}`;
    const textWidth = ctx.measureText(subject.name).width;
    const maxPillW = Math.min(
      720,
      labelLeft - plate.pill.x - HAIRLINE_GAP * 2 - HAIRLINE_MIN
    );
    plate.pill.w = Math.max(267, textWidth + 110);
    if (plate.pill.w > maxPillW) {
      plate.pill.size *= Math.max(0.42, maxPillW / plate.pill.w);
      plate.pill.w = Math.max(220, maxPillW);
      // Keep the name vertically centred after the font shrink.
      plate.pill.baseline = plate.pill.y + plate.pill.h / 2 + plate.pill.size * 0.373;
    }
  }

  // Subject pill
  roundRectPath(ctx, plate.pill.x, plate.pill.y, plate.pill.w, plate.pill.h, plate.pill.r);
  ctx.fillStyle = GOLD;
  ctx.fill();

  // Top hairline: pill edge → before the label, with an equal safety gap.
  drawHairline(
    ctx,
    plate.pill.x + plate.pill.w + HAIRLINE_GAP,
    labelLeft - HAIRLINE_GAP,
    plate.topLine.y
  );

  // Subject name
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 ${plate.pill.size}px ${FONT_FAMILY}`;
  ctx.fillText(
    subject.name,
    plate.pill.x + plate.pill.w / 2,
    plate.pill.baseline,
    Math.max(80, plate.pill.w - 34)
  );

  // "درس مادّة"
  ctx.textAlign = 'right';
  ctx.fillStyle = GREEN_TEXT;
  ctx.font = `400 ${plate.label.size}px ${FONT_FAMILY}`;
  ctx.fillText(labelText, plate.label.right, plate.label.baseline);

  // Book title, centred on the plate and fitted to the safe width.
  ctx.font = `400 100px ${FONT_FAMILY}`;
  const measured100 = ctx.measureText(bookTitle || '').width || 1;
  let titleSize = Math.min(plate.title.size, (plate.title.maxWidth * 100) / measured100);
  titleSize = Math.max(36, titleSize);
  ctx.font = `400 ${titleSize}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN_TEXT;
  const titleBaseline = plate.title.center + titleSize * 0.336;
  ctx.fillText(bookTitle || '', CANVAS_W / 2, titleBaseline, plate.title.maxWidth);

  // Gold date / lesson pills
  roundRectPath(ctx, plate.datePill.x, plate.datePill.y, plate.datePill.w, plate.datePill.h, plate.datePill.r);
  ctx.fillStyle = GOLD_PILL;
  ctx.fill();
  roundRectPath(ctx, plate.lessonPill.x, plate.lessonPill.y, plate.lessonPill.w, plate.lessonPill.h, plate.lessonPill.r);
  ctx.fill();

  // Hairline between the date and lesson pills, inset from both pills.
  drawHairline(
    ctx,
    plate.datePill.x + plate.datePill.w + HAIRLINE_GAP,
    plate.lessonPill.x - HAIRLINE_GAP,
    plate.bottomLine.y
  );

  // Date
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 ${DATE_FONT_SIZE}px ${FONT_FAMILY}`;
  ctx.fillText(formatDate(dateISO), plate.date.x, plate.date.y);

  // Lesson
  ctx.font = `400 ${plate.lesson.size}px ${FONT_FAMILY}`;
  ctx.fillText(`الدرس : (${lessonNumber})`, plate.lesson.x, plate.lesson.y);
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

/* ------------------------------------------------------------------ */
/* Export                                                             */
/* ------------------------------------------------------------------ */

export function filenameFor({ subjectKey, dateISO } = {}) {
  const subject = subjectByKey(subjectKey);
  const name = subject ? subject.name : 'ثمبنيل';
  return sanitizeFileName(`${name}_${formatDate(dateISO)}.png`);
}

export async function renderToBlob(opts = {}) {
  await preload();
  const canvas = document.createElement('canvas');
  renderThumb(canvas, { ...opts, scale: 1 });
  return canvasToBlob(canvas);
}

export async function downloadOne(opts = {}, filename) {
  const blob = await renderToBlob({ ...opts, scale: 1 });
  const name = sanitizeFileName(filename || filenameFor(opts));
  downloadBlob(blob, name);
  return name;
}

export async function downloadZip(items, zipName) {
  const list = (items || []).filter(Boolean);
  if (!list.length) throw new Error('لا توجد ثمبنيلات للتصدير');
  await preload();

  const canvas = document.createElement('canvas');
  const files = [];
  const usedNames = new Set();
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    renderThumb(canvas, { ...item, scale: 1 });
    const blob = await canvasToBlob(canvas);
    const data = new Uint8Array(await blob.arrayBuffer());
    let name = sanitizeFileName(item.filename || filenameFor(item));
    if (usedNames.has(name)) {
      name = sanitizeFileName(name.replace(/(\.png)$/i, `_${i + 1}$1`));
    }
    usedNames.add(name);
    files.push({ name, data });
  }

  const zip = makeZip(files);
  downloadBlob(zip, sanitizeFileName(zipName || 'ثمبنيلات-دروس-الفجر.zip'));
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
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // store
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
