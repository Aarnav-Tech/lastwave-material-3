// Material 3 Expressive for LastWave: fonts, adaptive colour from artwork, and a floating 3-island player.
// Runs as a function body inside LastWave (no import/export). Everything is undone in the returned cleanup.
const root = document.documentElement;
const store = LastWave.storage(pluginId);
const offs = [];
const safe = (fn, d) => { try { return fn(); } catch (e) { return d; } };

/* ================= fonts ================= */
const links = [
  'https://fonts.googleapis.com/css2?family=Google+Sans:wght@400..700&display=swap',
  'https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&display=swap',
  'https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wght@100..900&display=swap'
].map((href) => {
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = href; l.setAttribute('data-lw-font', pluginId);
  document.head.appendChild(l); return l;
});

/* low-DPI flag: CSS switches to heavier weights / no fractional spacing for crisp text */
const setDpi = () => root.setAttribute('data-m3-lowdpi', (window.devicePixelRatio || 1) < 1.5 ? 'true' : 'false');
setDpi();
window.addEventListener('resize', setDpi);

/* ================= colour engine (OKLCH tonal palette) ================= */
const cvs = document.createElement('canvas').getContext('2d');
function normHex(str) {
  if (!str) return null;
  cvs.fillStyle = '#000000'; cvs.fillStyle = String(str);
  const v = cvs.fillStyle;
  return /^#[0-9a-f]{6}$/i.test(v) ? v : null;
}
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
function hexToOklch(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = toLin(((n >> 16) & 255) / 255), g = toLin(((n >> 8) & 255) / 255), b = toLin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), h: Math.atan2(B, A) };
}
function oklchToHex(L, C, h) {
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < 40; i++) {
    const A = C * Math.cos(h), B = C * Math.sin(h);
    const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
    const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
    const s = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
    if (r >= -0.001 && r <= 1.001 && g >= -0.001 && g <= 1.001 && b >= -0.001 && b <= 1.001) break;
    C *= 0.93;
  }
  const f = (x) => Math.round(Math.min(1, Math.max(0, toSrgb(Math.min(1, Math.max(0, x))))) * 255).toString(16).padStart(2, '0');
  return '#' + f(r) + f(g) + f(b);
}
// M3 tone (CIE L*) -> OKLab lightness for neutral axis
const toneL = (t) => Math.cbrt(t > 8 ? Math.pow((t + 16) / 116, 3) : t / 903.3);
function scheme(srcHex, light) {
  const s = hexToOklch(srcHex);
  const h = s.h;
  const pc = s.C < 0.04 ? s.C : Math.min(0.16, Math.max(0.07, s.C));
  const P = (t) => oklchToHex(toneL(t), pc, h);
  const S = (t) => oklchToHex(toneL(t), Math.min(0.045, pc * 0.35), h);
  const T = (t) => oklchToHex(toneL(t), Math.min(0.07, pc * 0.6), h + 1.05);
  const N = (t) => oklchToHex(toneL(t), Math.min(0.012, pc * 0.12), h);
  const NV = (t) => oklchToHex(toneL(t), Math.min(0.02, pc * 0.2), h);
  return light ? {
    primary: P(40), onPrimary: P(100), primaryContainer: P(90), onPrimaryContainer: P(10),
    secondary: S(40), secondaryContainer: S(90), onSecondaryContainer: S(10),
    tertiary: T(40), tertiaryContainer: T(90),
    surface: N(98), dim: N(87), bright: N(98), lowest: N(100), low: N(96), c: N(94), high: N(92), highest: N(90),
    onSurface: N(10), onSurfaceVariant: NV(30), outline: NV(50), outlineVariant: NV(80)
  } : {
    primary: P(80), onPrimary: P(20), primaryContainer: P(30), onPrimaryContainer: P(90),
    secondary: S(80), secondaryContainer: S(30), onSecondaryContainer: S(90),
    tertiary: T(80), tertiaryContainer: T(30),
    surface: N(6), dim: N(6), bright: N(24), lowest: N(4), low: N(10), c: N(12), high: N(17), highest: N(22),
    onSurface: N(90), onSurfaceVariant: NV(80), outline: NV(60), outlineVariant: NV(30)
  };
}

const variant = () => safe(() => LastWave.theme.getVariant(), null) || root.getAttribute('data-lw-theme-variant') || 'dark';
const isLight = () => /light$/.test(variant());
const isDynamic = () => /^dynamic/.test(variant());
const DYN = {
  '--md-primary': 'primary', '--md-on-primary': 'onPrimary', '--md-primary-container': 'primaryContainer', '--md-on-primary-container': 'onPrimaryContainer',
  '--md-secondary': 'secondary', '--md-secondary-container': 'secondaryContainer', '--md-on-secondary-container': 'onSecondaryContainer',
  '--md-tertiary': 'tertiary', '--md-surface': 'surface', '--md-surface-dim': 'dim', '--md-surface-bright': 'bright',
  '--md-sc-lowest': 'lowest', '--md-sc-low': 'low', '--md-sc': 'c', '--md-sc-high': 'high', '--md-sc-highest': 'highest',
  '--md-on-surface': 'onSurface', '--md-on-surface-variant': 'onSurfaceVariant', '--md-outline': 'outline', '--md-outline-variant': 'outlineVariant'
};
const clearDynamic = () => Object.keys(DYN).forEach((k) => root.style.removeProperty(k));

/* ================= icons ================= */
const I = {
  play: 'M8 5v14l11-7z', pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z', prev: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
  shuffle: 'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  repeatOne: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
  heart: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
  heartOn: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
  queue: 'M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z',
  eq: 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
  out: 'M17 2H7c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-5 2c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm0 16c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
  mini: 'M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 1.98 2 1.98h18c1.1 0 2-.88 2-1.98V5c0-1.1-.9-2-2-2zm0 16.01H3V4.98h18v14.03z',
  volUp: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  volDown: 'M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z',
  volOff: 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
  pin: 'M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z'
};
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

/* ================= expressive shapes ================= */
function shapePath(n, a, scallop) {
  const R = 1 / (1 + a), pts = [];
  for (let i = 0; i < 120; i++) {
    const th = (i / 120) * Math.PI * 2;
    const k = scallop ? 2 * Math.abs(Math.cos((n * th) / 2)) - 1 : Math.cos(n * th);
    const r = R * (1 + a * k);
    pts.push((r * Math.cos(th)).toFixed(3) + ' ' + (r * Math.sin(th)).toFixed(3));
  }
  return 'M' + pts.join('L') + 'Z';
}
const SHAPES = [
  shapePath(9, 0.06), shapePath(6, 0.11), shapePath(4, 0.15), shapePath(12, 0.05),
  shapePath(8, 0.1, true), shapePath(5, 0.12), shapePath(7, 0.08, true), shapePath(10, 0.07)
];
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

/* ================= UI ================= */
let floating = store.get('float', true);
let saved = store.get('pos3', {});
const ui = document.createElement('div');
ui.className = 'm3p-root'; ui.setAttribute('data-playing', 'false');
const btn = (act, icon, cls, title) => `<button class="m3p-btn ${cls || ''}" data-act="${act}" title="${title || ''}">${svg(icon)}</button>`;
ui.innerHTML = `
<div class="m3p-island m3p-art" data-key="art">
  <div class="m3p-shapes" data-act="np">
    <svg class="m3p-shape1" viewBox="-1.05 -1.05 2.1 2.1"><path d=""/></svg>
    <svg class="m3p-shape2" viewBox="-1.05 -1.05 2.1 2.1"><path d=""/></svg>
    <img class="m3p-cover" alt="">
  </div>
  <div class="m3p-meta" data-act="np"><div class="m3p-title"></div><div class="m3p-artist"></div></div>
  ${btn('like', I.heart, 'm3p-like', 'Like')}
</div>
<div class="m3p-island m3p-tr" data-key="tr">
  <div class="m3p-ctl">
    ${btn('shuffle', I.shuffle, 'm3p-shuffle', 'Shuffle')}${btn('prev', I.prev, '', 'Previous')}
    ${btn('play', I.play, 'm3p-play', 'Play / pause')}${btn('next', I.next, '', 'Next')}${btn('repeat', I.repeat, 'm3p-repeat', 'Repeat')}
  </div>
  <div class="m3p-seek"><span class="m3p-time m3p-cur">0:00</span><input class="m3p-range m3p-pos" type="range" min="0" max="1" step="0.1" value="0" aria-label="Seek"><span class="m3p-time m3p-dur">0:00</span></div>
</div>
<div class="m3p-island m3p-tools" data-key="tools">
  <span class="m3p-badge"></span>
  ${btn('queue', I.queue, '', 'Queue')}${btn('eq', I.eq, '', 'Equalizer')}${btn('out', I.out, '', 'Output')}${btn('mini', I.mini, '', 'Mini player')}
  ${btn('mute', I.volUp, 'm3p-mute', 'Mute')}<input class="m3p-range m3p-vol" type="range" min="0" max="1" step="0.01" value="1" aria-label="Volume">
  ${btn('dock', I.pin, '', 'Dock player')}
</div>`;
document.body.appendChild(ui);
const $ = (s) => ui.querySelector(s);
const islands = { art: $('.m3p-art'), tr: $('.m3p-tr'), tools: $('.m3p-tools') };
const pos = $('.m3p-pos'), vol = $('.m3p-vol');
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const setFill = (el, f) => el.style.setProperty('--p', (Math.min(1, Math.max(0, f)) * 100).toFixed(2) + '%');

/* ----- state ----- */
let lastArt = '', lastTrackKey = '', seeking = false;
function paintTrack(t) {
  t = t || safe(() => LastWave.player.getCurrentTrack(), null);
  $('.m3p-title').textContent = t ? t.title : 'Nothing playing';
  $('.m3p-artist').textContent = t ? (t.artist || (t.artists || []).join(', ')) : '';
  const art = (t && t.artworkUrl) || '';
  if (art !== lastArt) { lastArt = art; const img = $('.m3p-cover'); if (art) img.src = art; else img.removeAttribute('src'); }
  const parts = t ? [t.codec, t.bitDepth ? t.bitDepth + '-bit' : '', t.sampleRateHz ? (t.sampleRateHz / 1000) + 'k' : ''].filter(Boolean) : [];
  $('.m3p-badge').textContent = parts.length ? String(parts[0]).toUpperCase() : '';
  $('.m3p-badge').style.display = parts.length ? '' : 'none';
  const key = t ? String(t.id || t.title) : '';
  if (key !== lastTrackKey) {
    lastTrackKey = key;
    const h = hash(key);
    $('.m3p-shape1 path').setAttribute('d', SHAPES[h % SHAPES.length]);
    $('.m3p-shape2 path').setAttribute('d', SHAPES[(h >> 3) % SHAPES.length]);
    const sh = $('.m3p-shapes'); sh.classList.remove('m3p-pop'); void sh.offsetWidth; sh.classList.add('m3p-pop');
  }
  applyColour(t);
  sync();
}
function applyColour(t) {
  const src = normHex(t && t.accentColor) || '#6750A4';
  const S = scheme(src, isLight());
  const set = (k, v) => ui.style.setProperty(k, v);
  set('--np-surface', S.high); set('--np-on-surface', S.onSurface); set('--np-on-surface-variant', S.onSurfaceVariant);
  set('--np-primary', S.primary); set('--np-on-primary', S.onPrimary);
  set('--np-container', S.primaryContainer); set('--np-on-container', S.onPrimaryContainer);
  set('--np-tertiary-container', S.tertiaryContainer); set('--np-track', S.secondaryContainer);
  if (isDynamic()) Object.keys(DYN).forEach((k) => root.style.setProperty(k, S[DYN[k]])); else clearDynamic();
}
function sync() {
  const P = LastWave.player;
  const playing = safe(() => P.isPlaying(), false);
  ui.setAttribute('data-playing', playing ? 'true' : 'false');
  $('.m3p-play').innerHTML = svg(playing ? I.pause : I.play);
  const sh = safe(() => P.getShuffle(), false), rp = safe(() => P.getRepeat(), 'off');
  $('.m3p-shuffle').setAttribute('data-on', sh ? 'true' : 'false');
  $('.m3p-repeat').setAttribute('data-on', rp !== 'off' ? 'true' : 'false');
  $('.m3p-repeat').innerHTML = svg(rp === 'one' ? I.repeatOne : I.repeat);
  const t = safe(() => P.getCurrentTrack(), null);
  const liked = !!(t && safe(() => LastWave.library.isLiked(t.id), false));
  $('.m3p-like').setAttribute('data-on', liked ? 'true' : 'false');
  $('.m3p-like').innerHTML = svg(liked ? I.heartOn : I.heart);
  const muted = safe(() => P.isMuted(), false), v = safe(() => P.getVolume(), 1);
  $('.m3p-mute').innerHTML = svg(muted || v === 0 ? I.volOff : v < 0.5 ? I.volDown : I.volUp);
  if (document.activeElement !== vol) { vol.value = v; setFill(vol, v); }
}
function tickPos() {
  const P = LastWave.player, d = safe(() => P.getDuration(), 0) || 0, c = safe(() => P.getPosition(), 0) || 0;
  pos.max = d > 0 ? d : 1; pos.disabled = !(d > 0);
  $('.m3p-dur').textContent = fmt(d);
  if (!seeking) { pos.value = c; setFill(pos, d > 0 ? c / d : 0); $('.m3p-cur').textContent = fmt(c); }
}

/* ----- interactions ----- */
const ACT = {
  shuffle: () => LastWave.player.toggleShuffle(), prev: () => LastWave.player.previous(), play: () => LastWave.player.togglePlay(),
  next: () => LastWave.player.next(), repeat: () => LastWave.player.cycleRepeat(), like: () => LastWave.library.toggleLike(),
  queue: () => LastWave.window.toggleRightPanel('queue'), eq: () => LastWave.window.toggleRightPanel('eq'), out: () => LastWave.window.toggleRightPanel('output'),
  mini: () => LastWave.window.toggleMiniPlayer(), mute: () => LastWave.player.toggleMute(), np: () => LastWave.nav.navigate('/now-playing'),
  dock: () => setFloating(false)
};
ui.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.getAttribute('data-act')]; if (fn) { safe(fn); setTimeout(sync, 60); }
});
pos.addEventListener('pointerdown', () => { seeking = true; });
pos.addEventListener('input', () => { seeking = true; setFill(pos, pos.value / (pos.max || 1)); $('.m3p-cur').textContent = fmt(pos.value); });
pos.addEventListener('change', () => { safe(() => LastWave.player.seek(parseFloat(pos.value))); seeking = false; });
const endSeek = () => { setTimeout(() => { seeking = false; }, 0); };
window.addEventListener('pointerup', endSeek);
vol.addEventListener('input', () => { const v = parseFloat(vol.value); setFill(vol, v); safe(() => LastWave.player.setVolume(v)); });

/* ----- drag + layout ----- */
const MARGIN = 16, GAP = 12;
const clampPos = (p, r) => ({
  x: Math.min(Math.max(8, p.x), Math.max(8, window.innerWidth - r.width - 8)),
  y: Math.min(Math.max(8, p.y), Math.max(8, window.innerHeight - r.height - 8))
});
function place() {
  if (!floating) return;
  const vw = window.innerWidth, vh = window.innerHeight;
  const R = {}; for (const k in islands) R[k] = islands[k].getBoundingClientRect();
  if (!R.art.width) return;
  const def = {};
  const total = R.art.width + R.tr.width + R.tools.width + 2 * GAP;
  if (total <= vw - 2 * MARGIN) {
    let x = Math.round((vw - total) / 2);
    const rowH = Math.max(R.art.height, R.tr.height, R.tools.height);
    ['art', 'tr', 'tools'].forEach((k) => { def[k] = { x, y: vh - MARGIN - rowH + Math.round((rowH - R[k].height) / 2) }; x += R[k].width + GAP; });
  } else {
    let y = vh - MARGIN;
    ['tr', 'tools', 'art'].forEach((k) => { y -= R[k].height; def[k] = { x: Math.round((vw - R[k].width) / 2), y }; y -= GAP; });
  }
  for (const k in islands) {
    const p = clampPos(saved[k] || def[k], R[k]);
    islands[k].style.left = Math.round(p.x) + 'px'; islands[k].style.top = Math.round(p.y) + 'px';
    islands[k].classList.add('m3p-ready');
  }
}
let drag = null;
const NO_DRAG = 'button,input,a,select,textarea,[data-act]';
ui.addEventListener('pointerdown', (e) => {
  const isl = e.target.closest('.m3p-island');
  if (!isl || e.button !== 0 || e.target.closest(NO_DRAG)) return;
  const r = isl.getBoundingClientRect();
  drag = { isl, key: isl.getAttribute('data-key'), dx: e.clientX - r.left, dy: e.clientY - r.top, r };
  ui.setAttribute('data-dragging', 'true'); isl.setPointerCapture && isl.setPointerCapture(e.pointerId); e.preventDefault();
});
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const p = clampPos({ x: e.clientX - drag.dx, y: e.clientY - drag.dy }, drag.r);
  drag.isl.style.left = Math.round(p.x) + 'px'; drag.isl.style.top = Math.round(p.y) + 'px'; drag.p = p;
});
window.addEventListener('pointerup', () => {
  if (!drag) return;
  if (drag.p) { saved[drag.key] = { x: Math.round(drag.p.x), y: Math.round(drag.p.y) }; store.set('pos3', saved); }
  drag = null; ui.removeAttribute('data-dragging');
});
ui.addEventListener('dblclick', (e) => {
  const isl = e.target.closest('.m3p-island');
  if (!isl || e.target.closest(NO_DRAG)) return;
  delete saved[isl.getAttribute('data-key')]; store.set('pos3', saved); place();
});
window.addEventListener('resize', place);

function setFloating(on) {
  floating = on; store.set('float', on);
  if (on) { root.setAttribute('data-m3-float', 'true'); requestAnimationFrame(place); } else root.removeAttribute('data-m3-float');
}
if (floating) root.setAttribute('data-m3-float', 'true');

/* ----- wiring ----- */
const on = (ev, fn) => { const off = safe(() => LastWave.events.on(ev, fn)); if (typeof off === 'function') offs.push(off); };
on('trackChange', (t) => paintTrack(t));
on('playState', () => sync());
on('queueUpdate', () => sync());
const offVar = safe(() => LastWave.theme.onVariantChange(() => applyColour(safe(() => LastWave.player.getCurrentTrack(), null))));
if (typeof offVar === 'function') offs.push(offVar);

const offBtn = safe(() => LastWave.ui.registerPlayerBarControl({ id: 'm3-float-toggle', label: 'Float player', icon: 'pin', onClick: () => setFloating(!floating) }, pluginId));
if (typeof offBtn === 'function') offs.push(offBtn);

let raf = 0, last = 0, lastSync = 0;
const perf = () => root.dataset.performance === 'true';
function loop(now) {
  raf = requestAnimationFrame(loop);
  if (!floating) return;
  if (now - last < (perf() ? 250 : 33)) return;
  last = now; tickPos();
  if (now - lastSync > 1000) { lastSync = now; sync(); }
}
paintTrack();
requestAnimationFrame(() => { place(); setTimeout(place, 400); });
raf = requestAnimationFrame(loop);

return () => {
  cancelAnimationFrame(raf);
  offs.forEach((f) => safe(f));
  window.removeEventListener('resize', place); window.removeEventListener('resize', setDpi);
  window.removeEventListener('pointerup', endSeek);
  ui.remove(); clearDynamic();
  root.removeAttribute('data-m3-float'); root.removeAttribute('data-m3-lowdpi');
  links.forEach((l) => l.remove());
};
