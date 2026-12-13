"""Build clean 'broadcast card' plates from the seven reference JPEGs.

Only the dynamic text is removed (lesson number, title lines, date, lesson pill);
the sheikh photo, background, book cover, subject pill and book title are kept.
The gold shapes are re-filled with their own vertical gradient, so no text ghosts
or row streaks remain.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(r"C:\Users\HADI\Work\Al-Refa3i\telegram data parser\docs\sources")
OUT = ROOT / "assets" / "cards"
PREVIEW = Path(r"C:\Users\HADI\AppData\Local\Temp\card_preview")

LAYOUT = {
    "tafsir": {
        "src": "تفسير",
        "number": (43, 0, 262, 166),
        "bubbles": [(938, 336, 481, 118), (602, 473, 817, 118), (602, 603, 817, 118)],
        "date": (619, 748, 391, 73),
        "lesson": (1168, 748, 246, 72),
    },
    "hadith": {
        "src": "حديث",
        "number": (43, 0, 262, 166),
        "bubbles": [(623, 357, 781, 124), (623, 493, 781, 124)],
        "date": (655, 635, 394, 72),
        "lesson": (1144, 638, 246, 72),
    },
    "fikh": {
        "src": "فقه",
        "number": (43, 0, 262, 166),
        "bubbles": [(605, 490, 831, 118)],
        "date": (611, 639, 394, 73),
        "lesson": (1181, 640, 246, 72),
    },
    "term": {
        "src": "مصطلح",
        "number": (43, 0, 262, 166),
        "bubbles": [(613, 392, 768, 125), (613, 527, 768, 125)],
        "date": (633, 680, 394, 72),
        "lesson": (1122, 683, 246, 72),
    },
    "sufi": {
        "src": "تصوف",
        "number": (43, 0, 262, 166),
        "bubbles": [(657, 376, 726, 127), (657, 530, 726, 127)],
        "date": (655, 686, 394, 72),
        "lesson": (1144, 689, 246, 72),
    },
    "nahw": {
        "src": "نحو",
        "number": (43, 0, 262, 166),
        "bubbles": [(657, 399, 726, 118), (657, 531, 726, 118)],
        "date": (649, 684, 394, 72),
        "lesson": (1138, 687, 246, 72),
    },
}


def rounded(w: int, h: int, radius: int, inset: int) -> np.ndarray:
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle([inset, inset, w - inset - 1, h - inset - 1], radius=radius, fill=255)
    return np.asarray(m) > 0


def sample(reg: np.ndarray, valid: np.ndarray, rows) -> np.ndarray:
    mask = valid[rows] & (reg[rows].max(axis=2) < 250)
    if mask.sum() < 20:
        mask = valid[rows]
    return np.median(reg[rows][mask], axis=0) if mask.any() else np.array([201, 172, 96])


def fill_gradient(a: np.ndarray, box, radius: int, inset: int) -> None:
    x, y, w, h = box
    reg = a[y:y + h, x:x + w].astype(np.float64)
    valid = rounded(w, h, radius, inset)
    # Sample the clean gold at the left/right edges of every row (text is centred),
    # then smooth vertically. This avoids white text contaminating the gradient.
    rows = []
    for yy in range(h):
        xs = np.where(valid[yy])[0]
        if len(xs) < 12:
            rows.append(None)
            continue
        band = np.concatenate([xs[:14], xs[-14:]])
        rows.append(np.median(reg[yy][band], axis=0))
    good = [i for i, v in enumerate(rows) if v is not None]
    for i in range(h):
        if rows[i] is None:
            rows[i] = rows[good[0]] if i < good[0] else rows[good[-1]]
    colors = np.array(rows, dtype=np.float64)
    # moving average, window 13
    k = 6
    smooth = colors.copy()
    for i in range(h):
        lo, hi = max(0, i - k), min(h, i + k + 1)
        smooth[i] = colors[lo:hi].mean(axis=0)
    for yy in range(h):
        reg[yy][valid[yy]] = smooth[yy]
    a[y:y + h, x:x + w] = np.clip(reg, 0, 255).astype(np.uint8)


def fill_solid(a: np.ndarray, box, radius: int, inset: int) -> None:
    x, y, w, h = box
    reg = a[y:y + h, x:x + w].astype(np.float64)
    valid = rounded(w, h, radius, inset)
    # cream of the pill interior: avoid the gold border and any dark glyph
    r, g, b = reg[:, :, 0], reg[:, :, 1], reg[:, :, 2]
    cream = valid & (r > 200) & (g > 190) & (b > 175)
    if cream.sum() < 40:
        cream = valid
    color = np.median(reg[cream], axis=0)
    reg[valid] = color
    a[y:y + h, x:x + w] = np.clip(reg, 0, 255).astype(np.uint8)


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    OUT.mkdir(parents=True, exist_ok=True)
    PREVIEW.mkdir(parents=True, exist_ok=True)
    meta = {}
    for key, spec in LAYOUT.items():
        src = SRC / f"انترو و ثمبنيل {spec['src']}.jpg"
        a = np.asarray(Image.open(src).convert("RGB")).copy()
        for box in spec["bubbles"]:
            fill_gradient(a, box, radius=34, inset=6)
        fill_gradient(a, spec["number"], radius=44, inset=6)
        fill_solid(a, spec["date"], radius=34, inset=8)
        fill_solid(a, spec["lesson"], radius=34, inset=8)
        out = Image.fromarray(a)
        out.save(OUT / f"{key}.webp", "WEBP", quality=92, method=6)
        out.save(PREVIEW / f"{key}.png")
        meta[key] = {
            "plate": f"{key}.webp",
            "number": dict(zip(("x", "y", "w", "h"), spec["number"])),
            "bubbles": [dict(zip(("x", "y", "w", "h"), b)) for b in spec["bubbles"]],
            "date": dict(zip(("x", "y", "w", "h"), spec["date"])),
            "lesson": dict(zip(("x", "y", "w", "h"), spec["lesson"])),
        }
        print(key, (OUT / f"{key}.webp").stat().st_size // 1024, "KB", len(spec["bubbles"]), "bubbles")
    (OUT / "layout.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print("wrote", OUT / "layout.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
