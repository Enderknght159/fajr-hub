# UI NOTES — دروس الفجر shell

Binding source: `docs/CONTRACT.md`. This file only records how the shell implements it.

## Layout
- Desktop `>=980px`: RTL grid `250px sidebar | content` (sidebar on the right), content max `1240px`.
- Mobile `<980px`: sticky topbar (56px) + fixed 6-slot bottom bar (5 primary routes + «المزيد»).
  «المزيد» and the topbar menu open a sheet with all 7 routes. Padding `14px`, 360px-safe.
- `#view` is the only mount target, `tabindex="-1"`, `aria-live="polite"`.
  `#banner-host` shows the data-error card; `#toast-host`, `#modal-host` are global.

## CSS kit (`assets/css/app.css`)
Tokens from CONTRACT. Also: `--line`, `--line-strong`, `--green-tint`, `--gold-tint`,
`--danger-tint`, `--radius-sm/lg`, `--shadow-sm`, `--ring`, `--sidebar-w`, `--content-max`.
Classes: `.card .sheet .btn(.btn-primary/-ghost/-danger/-sm/-xs/-block) .chip(.active) .badge`
`.field .input .select .table(.table-wrap) .kpi .stat .empty .toolbar .grid .row .stack .muted`
`.section-title .divider .segmented .skeleton .icon-btn` plus shell classes (`.app .sidebar .topbar`
`.bottom-nav .brand .nav .banner .problem-card .nav-sheet`). 16px base, line-height 1.7,
tabular numerals. Tables stack into cards `<640px` (use `data-label` on `td` for row labels);
`thead` is sticky inside `.table-wrap`. Reduced motion and print (nav hidden) are handled.

## Router + ctx
Hash routes `#/today #/schedule #/lessons #/production #/media #/thumbs #/data`.
`core.js` self-starts after `store.ready`; each route `import('./views/<id>.js')` and mounts
`default.mount(root, ctx)` after calling the previous `unmount()`. `ctx = { store, el, h, toast,
openModal, confirmDialog, router, fmt, debounce, thumbs }`; `thumbs` is a lazy getter that returns
`import('./thumbnails.js')`. A failed/missing view renders «هذه الشاشة قيد الإنشاء» + route id and
the error (collapsed `<details>`). Unknown hashes render «الصفحة غير موجودة». Non-route hashes
(the skip link `#view`) are ignored so focus is not stolen.

## Store + data
`store.ready` never rejects. Missing/invalid `data/app-data.json` sets `store.error`, keeps empty
arrays, notifies, and `app.js` shows the banner asking to run `python tools/build_data.py`.
Overlay key `fajr.hub.overlay.v1` = `{production, slots, notes, prefs}`; writes persist and notify.
Arabic search normalises diacritics/tatweel, أإآ→ا, ة→ه, ى→ي, ؤ/ئ.

## PWA
`manifest.webmanifest` (standalone, `#006843`, `#f2ecdf`), `sw.js` precaches the shell, network-first
for `data/app-data.json`, versioned `fajr-hub-v1`. Bump `VERSION` in `sw.js` on shell changes.

## Verify
`node --input-type=module --check < assets/js/core.js` (same for store/app), then
`python -m http.server 8799` and open `http://127.0.0.1:8799/`.
