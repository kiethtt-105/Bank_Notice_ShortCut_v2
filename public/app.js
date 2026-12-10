'use strict';
const logC = (tag, e) => console.error('[BN] ' + tag, e?.message || e, e?.stack || '');
window.addEventListener('error', (e) => console.error('[BN] lỗi JS:', e.message, e.filename + ':' + e.lineno + ':' + e.colno, e.error?.stack || ''));
window.addEventListener('unhandledrejection', (e) => console.error('[BN] promise lỗi không bắt:', e.reason?.message || e.reason, e.reason?.stack || ''));

const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f = (n) => Number(n || 0).toLocaleString('vi-VN');
const short = (n) => { n = Number(n || 0); const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + ' tỷ' : a >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '').replace('.', ',') + ' tr' : f(n); };
const VN = 'Asia/Ho_Chi_Minh';
const iso = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: VN }).format(d);
const csvList = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const ini = (b) => { const w = String(b).trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : String(b).trim().slice(0, 2)).toUpperCase(); };
const timeOf = (d) => d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: VN });
const money = (n) => f(n);
const clone = (o) => JSON.parse(JSON.stringify(o));
const setHtml = (el, h) => { if (el._h === h) return; el._h = h; el.innerHTML = h; };
let vtBusy = false, vtNext = false;
function swap(fn, kind) {
  if (vtBusy || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return fn();
  const root = document.documentElement, cls = 'vt-' + kind;
  vtBusy = true; root.classList.add(cls);
  let t;
  try { t = document.startViewTransition(() => { fn(); }); } catch { root.classList.remove(cls); vtBusy = false; return fn(); }
  t.finished.catch(() => {}).finally(() => { root.classList.remove(cls); vtBusy = false; });
}
const paintSwap = (fn) => { vtNext = false; fn(); };

const IC = {
  in: '<path d="M17 7 7 17M17 17H7V7"/>', out: '<path d="M7 17 17 7M7 7h10v10"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M17.9 17.9A10 10 0 0 1 12 19C5.5 19 2 12 2 12a18 18 0 0 1 5.1-5.9M9.9 5.1A9 9 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22M14.1 14.1a3 3 0 1 1-4.2-4.2"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  vol: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
  'bell-off': '<path d="M8.7 3A6 6 0 0 1 18 8c0 2.7.4 4.6.9 6M17 17H3s3-2 3-9c0-.8.1-1.5.4-2.2M10.3 21a1.9 1.9 0 0 0 3.4 0M2 2l20 20"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  alert: '<path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  'chev-l': '<path d="m15 18-6-6 6-6"/>',
  'chev-r': '<path d="m9 18 6-6-6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M3 21v-5h5"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  layers: '<path d="M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  radio: '<path d="M4.9 19.1a10 10 0 0 1 0-14.2M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M19.1 4.9a10 10 0 0 1 0 14.2"/><circle cx="12" cy="12" r="2"/>',
  'c-ok': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  'c-err': '<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>',
  bank: '<path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2.5 10 12 3.5 21.5 10z"/>',
  trend: '<path d="M3 3v18h18M7 15l4-4 3 3 5-6"/>',
  hourglass: '<path d="M6 2h12M6 22h12M7 2v4.5a5 5 0 0 0 2 4l1.5 1.5L9 13.5a5 5 0 0 0-2 4V22M17 2v4.5a5 5 0 0 1-2 4L13.5 12l1.5 1.5a5 5 0 0 1 2 4V22"/>',
  circle: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  kbd: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M7 15h10"/>',
  palette: '<circle cx="7.5" cy="10.5" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="10.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2H18a4 4 0 0 0 4-4c0-5-4.5-9.4-10-9.4z"/>',
  wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4zM3 5v14a2 2 0 0 0 2 2h15V7"/><circle cx="16" cy="14" r="1"/>',
};
const ic = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
document.querySelectorAll('[data-ic]').forEach((e) => e.insertAdjacentHTML('afterbegin', ic(e.dataset.ic)));

const P = { priv: false, sound: false, notif: false, range: 0, sset: 'tg', cspan: 7, theme: 'dark' };
try { Object.assign(P, JSON.parse(localStorage.getItem('bn_prefs3') || '{}')); } catch {}
P.priv = true;
const savePrefs = () => { try { localStorage.setItem('bn_prefs3', JSON.stringify({ ...P, priv: true })); } catch {} };

const BANK_HUES = [210, 270, 30, 185, 310, 48, 240, 15];
const bcol = (s) => { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return `hsl(${BANK_HUES[h % BANK_HUES.length]} 62% 52%)`; };

let BANKS = [], LMAP = {}, logosNet = false;
const logoPending = (bank) => !logosNet && !!lk(bank) && !(bank in LMAP) && !logoOf(bank);
const logoCache = new Map(), badLogos = new Set();
const lk = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
function logoOf(bank) {
  const k = lk(bank);
  if (!k) return '';
  if (logoCache.has(k)) return logoCache.get(k);
  let url = '';
  if (bank in LMAP) url = LMAP[bank] || '';
  else if (BANKS.length) {
    let hit = BANKS.find((b) => b.keys.includes(k)), best = 0;
    if (!hit) {
      for (const b of BANKS) for (const x of b.keys) {
        if (x.length >= 3 && x.length > best && (k.startsWith(x) || (k.length >= 4 && x.startsWith(k)))) { hit = b; best = x.length; }
      }
    }
    url = hit ? hit.l : '';
  }
  if (badLogos.has(url)) url = '';
  logoCache.set(k, url);
  return url;
}
function useLogos(list, map) {
  BANKS = list.map((b) => ({ l: b.l, keys: [lk(b.s), lk(b.c), lk(b.n)].filter(Boolean) }));
  LMAP = map || {};
  logoCache.clear();
  if (BANKS.length || Object.keys(LMAP).length) { drawNav(); if (rows.length) draw(); if (tabNow == 'fail') drawFails(); }
}
async function loadBanks() {
  const c = cache.get('logos2');
  if (c?.map) { useLogos(c.list, c.map); if (Object.keys(c.map).length && Date.now() - c.at < 6e5) return; }
  try {
    const j = await api('/api/banks'), list = j.banks || [];
    logosNet = true;
    if (list.length) { cache.set('logos2', { at: Date.now(), list, map: j.map || {} }); useLogos(list, j.map); }
    else { drawNav(); if (rows.length) draw(); }
  } catch (e) { logosNet = true; drawNav(); if (rows.length) draw(); if (e.message != '401') logC('logo ngân hàng', e); }
}
document.addEventListener('error', (e) => {
  const im = e.target;
  if (!im || im.tagName != 'IMG') return;
  badLogos.add(im.getAttribute('src')); logoCache.clear();
  const p = im.parentNode; if (p?.classList.contains('bl2')) p.remove(); else im.remove();
  clearTimeout(window.__nvt); window.__nvt = setTimeout(() => { if (typeof drawNav == 'function') drawNav(); }, 60);
}, true);
const miniLogo = (bank) => { const lg = logoOf(bank); return lg ? `<span class="bl2"><img src="${esc(lg)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span>` : logoPending(bank) ? '<span class="bl2 ld"></span>' : ''; };
const chk = (t) => `<button type="button" class="chk${t.logged ? ' on' : ''}" data-lg="${t.id}" role="checkbox" aria-checked="${!!t.logged}" aria-label="Đã ghi thu chi">${ic('check')}</button>`;
function syncLogged(t) {
  document.querySelectorAll(`.chk[data-lg="${t.id}"]`).forEach((b) => { b.classList.toggle('on', !!t.logged); b.setAttribute('aria-checked', !!t.logged); });
  const s = $('lgtx');
  if (s && s.dataset.id == t.id) { s.classList.toggle('on', !!t.logged); s.setAttribute('aria-checked', !!t.logged); }
}
async function setLogged(id, on, fb) {
  const t = rows.find((x) => Number(x.id) == id) || fb;
  if (!t) return;
  const was = !!t.logged;
  t.logged = on ?? !was; if (fb && fb !== t) fb.logged = t.logged;
  syncLogged(t);
  try { await api('/api/mark', { method: 'POST', body: JSON.stringify({ id, logged: t.logged }) }); cache.mark(id, t.logged); localMark([id], t.logged); if (t.logged != was) setUnl(UNL + (t.logged ? -1 : 1)); }
  catch (e) { t.logged = was; if (fb && fb !== t) fb.logged = was; syncLogged(t); if (e.message != '401') toast('Không lưu được: ' + e.message, 'err'); }
}

async function copyText(s) {
  try { await navigator.clipboard.writeText(s); toast('Đã sao chép'); } catch { toast('Không sao chép được', 'err'); }
}
const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
function wrapText(c, text, max, font, maxLines) {
  c.font = font; const out = []; let line = '';
  const push = (w) => { while (c.measureText(w).width > max) { let k = w.length; while (k > 1 && c.measureText(w.slice(0, k)).width > max) k--; out.push(w.slice(0, k)); w = w.slice(k); } return w; };
  for (const w0 of String(text || '').split(/\s+/).filter(Boolean)) {
    const tst = line ? line + ' ' + w0 : w0;
    if (c.measureText(tst).width <= max) { line = tst; continue; }
    if (line) out.push(line);
    line = push(w0);
  }
  if (line) out.push(line);
  if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].replace(/.{0,2}$/, '') + '…'; }
  return out;
}
const vnTime = (d) => { const p = {}; for (const x of new Intl.DateTimeFormat('en-GB', { timeZone: VN, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(d))) p[x.type] = x.value; return `${p.hour == '24' ? '00' : p.hour}:${p.minute}:${p.second} ${p.day}/${p.month}/${p.year}`; };
const OWNER = 'Huynh Tran Tuan Kiet';
async function txCard(t) {
  const inn = t.dir == 'in', W = 720, S = 2, FF = '"Be Vietnam Pro", system-ui, "Segoe UI", sans-serif', L = 64, IW = 592, CX = 24, CW = W - 48;
  try { await Promise.race([Promise.all([document.fonts.load('800 60px "Be Vietnam Pro"'), document.fonts.load('700 28px "Be Vietnam Pro"'), document.fonts.load('500 18px "Be Vietnam Pro"')]), new Promise((r) => setTimeout(r, 1500))]); } catch {}
  const lg = logoOf(t.bank);
  const img = lg ? await new Promise((res) => { const i = new Image(), to = setTimeout(() => res(null), 2500); i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer'; i.onload = () => { clearTimeout(to); res(i); }; i.onerror = () => { clearTimeout(to); res(null); }; i.src = lg; }) : null;
  const m = document.createElement('canvas').getContext('2d');
  const now = new Date(), yr = now.getFullYear();
  const rows = [['Thời gian giao dịch', [vnTime(t.created_at)]]];
  if (t.account) rows.push(['Tài khoản', [String(t.account)]]);
  rows.push(['Nội dung', wrapText(m, t.content || '—', IW, '600 24px ' + FF, 4)]);
  const rowsH = rows.reduce((a, r) => a + 44 + r[1].length * 34 + 6, 0);
  const CUT = 262, cardB = CUT + 8 + rowsH + 34 + 44 + 30, H = cardB + 62;
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
  const c = cv.getContext('2d'); c.scale(S, S); c.textBaseline = 'alphabetic';
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#7466f8'); g.addColorStop(1, '#4148d6'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.arc(W - 40, 30, 170, 0, 7); c.fill(); c.beginPath(); c.arc(30, H - 20, 120, 0, 7); c.fill();
  c.save(); c.shadowColor = 'rgba(10,12,40,.28)'; c.shadowBlur = 30; c.shadowOffsetY = 10; rrect(c, CX, 24, CW, cardB - 24, 28); c.fillStyle = '#fff'; c.fill(); c.restore();
  const acc = inn ? '#0f9f63' : '#dc3c55', accBg = inn ? '#e4f6ee' : '#fce8eb';
  c.save(); rrect(c, CX, 24, CW, 8, 0); c.clip(); c.fillStyle = acc; rrect(c, CX, 24, CW, 40, 28); c.fill(); c.restore();
  let y = 64;
  rrect(c, L, y, 72, 72, 18); c.fillStyle = '#f1f3f9'; c.fill();
  if (img) { c.save(); rrect(c, L, y, 72, 72, 18); c.clip(); const r = Math.min(60 / img.width, 60 / img.height); c.drawImage(img, L + 36 - img.width * r / 2, y + 36 - img.height * r / 2, img.width * r, img.height * r); c.restore(); }
  else { c.fillStyle = '#5b63f0'; c.font = '700 32px ' + FF; c.textAlign = 'center'; c.fillText((t.bank || '?').trim().charAt(0).toUpperCase(), L + 36, y + 47); c.textAlign = 'left'; }
  c.font = '700 15px ' + FF; const tag = inn ? 'TIỀN VÀO' : 'TIỀN RA', tw = c.measureText(tag).width + 28;
  rrect(c, L + IW - tw, y + 6, tw, 30, 15); c.fillStyle = accBg; c.fill(); c.fillStyle = acc; c.textAlign = 'center'; c.fillText(tag, L + IW - tw / 2, y + 26); c.textAlign = 'left';
  c.fillStyle = '#12151f'; c.font = '700 28px ' + FF; c.fillText(wrapText(m, t.bank || '', IW - 96 - tw - 12, '700 28px ' + FF, 1)[0] || '', L + 92, y + 34);
  c.fillStyle = '#8891a7'; c.font = '500 17px ' + FF; c.fillText('Mã giao dịch #' + t.id, L + 92, y + 62);
  y = 64 + 72 + 34;
  c.fillStyle = '#8891a7'; c.font = '600 17px ' + FF; c.fillText('Số tiền', L, y);
  y += 58; c.fillStyle = acc; c.font = '800 58px ' + FF;
  const amt = (inn ? '+' : '−') + f(t.amount); c.fillText(amt, L, y);
  const aw = c.measureText(amt).width; c.fillStyle = '#8891a7'; c.font = '700 24px ' + FF; c.fillText('VND', L + aw + 12, y);
  c.fillStyle = g; c.beginPath(); c.arc(CX, CUT, 16, 0, 7); c.fill(); c.beginPath(); c.arc(CX + CW, CUT, 16, 0, 7); c.fill();
  c.save(); c.setLineDash([9, 9]); c.strokeStyle = '#d6dae6'; c.lineWidth = 2; c.beginPath(); c.moveTo(CX + 28, CUT); c.lineTo(CX + CW - 28, CUT); c.stroke(); c.restore();
  y = CUT + 8;
  for (const [lab, lines] of rows) {
    y += 44; c.fillStyle = '#8891a7'; c.font = '500 17px ' + FF; c.fillText(lab, L, y);
    c.fillStyle = '#12151f'; c.font = '600 24px ' + FF;
    lines.forEach((ln, i) => c.fillText(ln, L, y + 34 * (i + 1)));
    y += lines.length * 34 + 6;
  }
  y += 34; c.fillStyle = '#eceef4'; c.fillRect(L, y, IW, 1.5);
  y += 44; c.font = '500 16px ' + FF; c.fillStyle = '#8891a7'; c.fillText('Xuất lúc ' + vnTime(now), L, y);
  c.textAlign = 'right'; c.font = '700 16px ' + FF; c.fillStyle = '#5a5cf2'; c.fillText('Bank Notice', L + IW, y); c.textAlign = 'left';
  c.save(); rrect(c, CX, 24, CW, cardB - 24, 28); c.clip();
  c.translate(W / 2, (24 + cardB) / 2); c.rotate(-Math.PI / 7);
  const wm = 'BANK NOTICE  ·  © ' + yr + ' ' + OWNER.toUpperCase();
  c.font = '700 20px ' + FF; c.fillStyle = 'rgba(90,92,242,.07)'; c.textAlign = 'center';
  const ww = c.measureText(wm).width + 70;
  for (let i = 0, yy = -H; yy <= H; i++, yy += 78) for (let xx = -W * 1.4 + (i % 2 ? ww / 2 : 0); xx <= W * 1.4; xx += ww) c.fillText(wm, xx, yy);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '600 15px ' + FF; c.textAlign = 'center'; c.fillText('© ' + yr + ' Bank Notice · ' + OWNER + ' · Bảo lưu mọi quyền', W / 2, H - 24);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('Không tạo được ảnh'))), 'image/png'));
}
async function copyTxImage(t, btn) {
  btn.disabled = true;
  const blobP = txCard(t);
  try {
    if (!(navigator.clipboard?.write && window.ClipboardItem)) throw new Error('noclip');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobP })]);
    toast('Đã sao chép ảnh. Dán vào Zalo, Telegram… để chia sẻ');
  } catch (e) {
    try {
      const b = await blobP, a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'giao-dich-' + t.id + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(e.message == 'noclip' ? 'Trình duyệt không cho sao chép ảnh, đã tải ảnh về máy' : 'Không sao chép được, đã tải ảnh về máy', 'info');
    } catch (e2) { toast('Không tạo được ảnh: ' + e2.message, 'err'); }
  } finally { btn.disabled = false; }
}
function pushToast(el, ms) {
  const box = $('toasts');
  while (box.children.length >= 4) box.firstElementChild.remove();
  const close = () => { if (!el.isConnected) return; el.classList.add('out-anim'); setTimeout(() => el.remove(), 240); };
  el.querySelector('.tc').onclick = close;
  box.appendChild(el);
  setTimeout(close, ms);
}
function toast(m, k) {
  const kind = k === 1 || k === true ? 'err' : k || 'ok';
  if (kind == 'err') console.error('[BN] ' + m);
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.innerHTML = `<span class="ti">${ic(kind == 'err' ? 'c-err' : kind == 'info' ? 'info' : 'c-ok')}</span><div class="tm"></div><button class="tc" aria-label="Đóng">${ic('x')}</button>`;
  el.querySelector('.tm').textContent = m;
  pushToast(el, kind == 'err' ? 8000 : 3600);
}
function toastTx(t, more) {
  const el = document.createElement('div');
  el.className = 'toast txn ' + t.dir;
  el.innerHTML = `<span class="ti">${ic(t.dir)}</span><div class="tm"><b class="amt ${t.dir} sens">${t.dir == 'in' ? '+' : '−'}${f(t.amount)} ₫</b><small>${esc(t.bank)}${more ? ` · +${more} giao dịch khác` : ''}</small></div><button class="tc" aria-label="Đóng">${ic('x')}</button>`;
  pushToast(el, 6000);
}

let dlgRes = null;
function closeDlg(v) {
  const w = $('dlg'); w.classList.remove('on'); w.innerHTML = '';
  const r = dlgRes; dlgRes = null; if (r) r(v);
}
function ask(o) {
  if (dlgRes) closeDlg(false);
  return new Promise((res) => {
    dlgRes = res;
    const w = $('dlg');
    w.innerHTML = `<div class="dlg-card" role="alertdialog" aria-modal="true"><div class="dlg-ic ${o.danger ? 'err' : 'info'}">${ic(o.danger ? 'alert' : 'info')}</div><h3>${esc(o.title)}</h3>${o.body ? `<p>${esc(o.body)}</p>` : ''}${o.phrase ? `<input id="dlg_in" type="text" autocomplete="off" placeholder="Gõ ${esc(o.phrase)}">` : ''}<div class="row end"><button class="btn" id="dlg_no">${esc(o.cancel || 'Hủy')}</button><button class="btn ${o.danger ? 'danger solid' : 'pri'}" id="dlg_ok"${o.phrase ? ' disabled' : ''}>${esc(o.ok || 'Đồng ý')}</button></div></div>`;
    w.classList.add('on');
    const ok = $('dlg_ok'), inp = $('dlg_in');
    $('dlg_no').onclick = () => closeDlg(false);
    ok.onclick = () => closeDlg(true);
    if (inp) { inp.oninput = () => { ok.disabled = inp.value.trim().toUpperCase() != o.phrase; }; inp.focus(); }
    else (o.danger ? $('dlg_no') : ok).focus();
  });
}
$('dlg').onclick = (e) => { if (e.target.id == 'dlg') closeDlg(false); };

const Dds = [];
function Dd(el, o) {
  let items = o.items || [], value = o.value ?? '';
  el.classList.add('dd');
  el.innerHTML = `<button type="button" class="dd-b" aria-haspopup="listbox" aria-expanded="false"><span class="dd-v"></span>${ic('chev')}</button><div class="dd-m" role="listbox"></div>`;
  const b = el.firstElementChild, m = el.lastElementChild, vEl = b.firstElementChild;
  const dot = (x) => (x.c ? `<i class="dot" style="--bd:${x.c}"></i>` : '');
  const paint = () => {
    const c = items.find((x) => x.v == value) || items[0];
    vEl.innerHTML = c ? dot(c) + esc(c.t) : '';
    m.innerHTML = items.map((x) => `<button type="button" role="option" class="dd-o${x.v == value ? ' on' : ''}" data-v="${esc(x.v)}">${dot(x)}<span>${esc(x.t)}</span>${x.v == value ? ic('check') : ''}</button>`).join('');
  };
  const close = () => { el.classList.remove('open', 'up'); b.setAttribute('aria-expanded', 'false'); };
  const open = () => {
    Dds.forEach((d) => d.close());
    el.classList.add('open'); b.setAttribute('aria-expanded', 'true');
    const r = m.getBoundingClientRect();
    if (r.bottom > innerHeight - 12 && b.getBoundingClientRect().top > r.height + 20) el.classList.add('up');
    (m.querySelector('.on') || m.firstElementChild)?.focus();
  };
  b.onclick = () => (el.classList.contains('open') ? close() : open());
  m.onclick = (e) => {
    const x = e.target.closest('.dd-o'); if (!x) return;
    const v = x.dataset.v; close(); b.focus();
    if (v != value) { value = v; paint(); o.onChange && o.onChange(v); }
  };
  el.onkeydown = (e) => {
    const opened = el.classList.contains('open');
    if (e.key == 'Escape' && opened) { e.stopPropagation(); close(); b.focus(); }
    else if (e.key == 'ArrowDown' || e.key == 'ArrowUp') {
      e.preventDefault(); if (!opened) return open();
      const os = [...m.children], i = os.indexOf(document.activeElement);
      os[(i + (e.key == 'ArrowDown' ? 1 : -1) + os.length) % os.length]?.focus();
    }
  };
  const api = { el, close, get: () => value, set(v) { value = v; paint(); }, setItems(a) { items = a; paint(); } };
  Dds.push(api); paint(); return api;
}
document.addEventListener('pointerdown', (e) => Dds.forEach((d) => { if (!d.el.contains(e.target)) d.close(); }));

function DatePick(el, o) {
  let value = '', view = '';
  const pad = (x) => String(x).padStart(2, '0');
  el.classList.add('dd', 'dp');
  el.innerHTML = `<button type="button" class="dd-b" aria-haspopup="dialog" aria-expanded="false"><span class="dd-v"></span>${ic('cal')}</button><div class="dp-m" role="dialog" aria-label="Chọn ngày"></div>`;
  const b = el.firstElementChild, m = el.lastElementChild, vEl = b.firstElementChild;
  const paintBtn = () => { vEl.innerHTML = value ? esc(value.split('-').reverse().join('/')) : `<span class="dp-ph">${esc(o.ph || 'Chọn ngày')}</span>`; };
  const paint = () => {
    const mx = o.max(), [y, mo] = view.split('-').map(Number);
    const lead = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const nextOk = `${mo == 12 ? y + 1 : y}-${pad(mo == 12 ? 1 : mo + 1)}` <= mx.slice(0, 7);
    let cells = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => `<span class="dp-w">${w}</span>`).join('') + '<span></span>'.repeat(lead);
    for (let d = 1; d <= n; d++) {
      const k = `${y}-${pad(mo)}-${pad(d)}`;
      cells += `<button type="button" class="dp-d${k == value ? ' on' : ''}${k == mx ? ' today' : ''}" data-d="${k}"${k > mx ? ' disabled' : ''}>${d}</button>`;
    }
    m.innerHTML = `<div class="dp-h"><button type="button" class="dp-n" data-n="-1" aria-label="Tháng trước">${ic('chev-l')}</button><b>Tháng ${mo}/${y}</b><button type="button" class="dp-n" data-n="1" aria-label="Tháng sau"${nextOk ? '' : ' disabled'}>${ic('chev-r')}</button></div><div class="dp-g">${cells}</div>`;
  };
  const shift = (n) => {
    let [y, mo] = view.split('-').map(Number); mo += n;
    if (mo < 1) { mo = 12; y--; } else if (mo > 12) { mo = 1; y++; }
    view = `${y}-${pad(mo)}`; paint();
  };
  const close = () => { el.classList.remove('open', 'up'); b.setAttribute('aria-expanded', 'false'); };
  const open = () => {
    Dds.forEach((d) => d.close());
    view = (value || o.max()).slice(0, 7); paint();
    el.classList.add('open'); b.setAttribute('aria-expanded', 'true');
    const r = m.getBoundingClientRect();
    if (r.bottom > innerHeight - 90 && b.getBoundingClientRect().top > r.height + 20) el.classList.add('up');
    else m.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  b.onclick = () => (el.classList.contains('open') ? close() : open());
  m.onclick = (e) => {
    const nv = e.target.closest('.dp-n');
    if (nv) { if (!nv.disabled) shift(+nv.dataset.n); return; }
    const d = e.target.closest('.dp-d');
    if (!d || d.disabled) return;
    value = d.dataset.d; paintBtn(); close(); b.focus(); o.onChange && o.onChange(value);
  };
  el.onkeydown = (e) => { if (e.key == 'Escape' && el.classList.contains('open')) { e.stopPropagation(); close(); b.focus(); } };
  const api = { el, close, get: () => value, set(v) { value = v || ''; paintBtn(); } };
  Dds.push(api); paintBtn(); return api;
}

function Tags(el, o) {
  let list = [];
  el.classList.add('tags');
  el.innerHTML = `<input type="text" placeholder="${esc(o.ph || '')}" autocomplete="off" spellcheck="false">`;
  const inp = el.firstElementChild;
  const paint = () => {
    el.querySelectorAll('.tag').forEach((x) => x.remove());
    inp.insertAdjacentHTML('beforebegin', list.map((t, i) => `<span class="tag"><span>${esc(t)}</span><button type="button" data-i="${i}" aria-label="Xóa">${ic('x')}</button></span>`).join(''));
  };
  const add = (s) => {
    const n = String(s).split(/[\n,;]+/).map((x) => x.trim()).filter((x) => x && !list.includes(x));
    if (!n.length) return;
    list = list.concat(n); paint(); o.onChange && o.onChange(list.slice());
  };
  el.onclick = (e) => {
    const b = e.target.closest('button[data-i]');
    if (b) { list.splice(+b.dataset.i, 1); paint(); o.onChange && o.onChange(list.slice()); } else inp.focus();
  };
  inp.onkeydown = (e) => {
    if (e.key == 'Enter' || e.key == ',') { e.preventDefault(); add(inp.value); inp.value = ''; }
    else if (e.key == 'Backspace' && !inp.value && list.length) { list.pop(); paint(); o.onChange && o.onChange(list.slice()); }
  };
  inp.onblur = () => { if (inp.value.trim()) { add(inp.value); inp.value = ''; } };
  inp.onpaste = (e) => { e.preventDefault(); add(e.clipboardData.getData('text')); };
  paint();
  return { set(a) { list = (a || []).slice(); paint(); }, get: () => list.slice() };
}


const LDB = { ready: false, all: [], byId: new Map(), banks: [], env: null, db: null, busy: null };
const vnDay = new Intl.DateTimeFormat('sv-SE', { timeZone: VN });
const CHAT_BANK = /^(telegram|telegram x|telegram web|zalo|messenger|facebook|whatsapp|signal|discord|slack|viber|line|skype|teams|microsoft teams|messages|tin nhắn|imessage|mail|gmail|outlook|bank notice)$/i;
const normTx = (t) => ({ ...t, id: Number(t.id), amount: Number(t.amount), balance: t.balance == null ? null : Number(t.balance), logged: !!t.logged, _d: vnDay.format(new Date(t.created_at)) });
const plainTx = (t) => { const { _d, ...o } = t; return o; };
const idbReq = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const idbDone = (tx) => new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); });
async function idbOpen() {
  return idbReq(Object.assign(indexedDB.open('bn_local', 1), { onupgradeneeded() { this.result.createObjectStore('tx', { keyPath: 'id' }); } }));
}
async function idbPut(rs) { if (!LDB.db || !rs.length) return; const tx = LDB.db.transaction('tx', 'readwrite'), st = tx.objectStore('tx'); rs.forEach((t) => st.put(plainTx(t))); await idbDone(tx); }
async function idbDel(ids) { if (!LDB.db || !ids.length) return; const tx = LDB.db.transaction('tx', 'readwrite'), st = tx.objectStore('tx'); ids.forEach((id) => st.delete(id)); await idbDone(tx); }
async function idbClear() { if (!LDB.db) return; const tx = LDB.db.transaction('tx', 'readwrite'); tx.objectStore('tx').clear(); await idbDone(tx); }
function localIndex() {
  LDB.all.sort((a, b) => b.id - a.id);
  LDB.byId = new Map(LDB.all.map((t) => [t.id, t]));
  LDB.banks = [...new Set(LDB.all.map((t) => t.bank).filter((b) => b && !CHAT_BANK.test(String(b).trim())))].sort((a, b) => a.localeCompare(b));
}
async function pullTx(after, onPage) {
  let total = 0;
  for (let i = 0; i < 400; i++) {
    const d = await api('/api/transactions?sync=1&limit=2000&after=' + after);
    if (d.env) LDB.env = d.env;
    total = d.n; onPage(d.rows.map(normTx));
    if (!d.more || !d.rows.length) break;
    after = Number(d.rows[d.rows.length - 1].id);
  }
  return total;
}
async function doSync(full) {
  if (full) {
    const fresh = [], big = !LDB.ready || !LDB.all.length;
    if (big) toast('Đang tải dữ liệu về máy…', 'info');
    const total = await pullTx(0, (rs) => fresh.push(...rs));
    LDB.all = fresh; localIndex(); await idbClear(); await idbPut(LDB.all); LDB.ready = true;
    if (big) toast(`Đã lưu ${f(LDB.all.length)} giao dịch vào máy`);
    return total == LDB.all.length;
  }
  const after = LDB.all.length ? Math.max(0, LDB.all[0].id - 100) : 0, touched = [];
  const total = await pullTx(after, (rs) => rs.forEach((n) => { const o = LDB.byId.get(n.id); if (o) Object.assign(o, n); else { LDB.all.push(n); LDB.byId.set(n.id, n); } touched.push(n.id); }));
  localIndex(); await idbPut(touched.map((id) => LDB.byId.get(id)));
  return total == LDB.all.length;
}
function syncLocal() {
  if (!window.indexedDB) return Promise.resolve();
  return (LDB.busy ??= (async () => {
    try { if (!LDB.all.length || !(await doSync(false))) await doSync(true); }
    finally { LDB.busy = null; }
  })());
}
async function localInit() {
  if (!window.indexedDB) return;
  try {
    LDB.db ||= await idbOpen();
    if (!LDB.all.length) {
      const rs = (await idbReq(LDB.db.transaction('tx').objectStore('tx').getAll())).map(normTx);
      if (rs.length) { LDB.all = rs; localIndex(); LDB.ready = true; }
    }
    await syncLocal(); LDB.ready = true;
  } catch (e) { logC('lưu về máy', e); }
}
function localMark(ids, on) { const hit = []; ids.forEach((id) => { const t = LDB.byId.get(Number(id)); if (t) { t.logged = on; hit.push(t); } }); idbPut(hit).catch(() => {}); }
function localDrop(ids) { const s = new Set(ids.map(Number)); LDB.all = LDB.all.filter((t) => !s.has(t.id)); localIndex(); idbDel([...s]).catch(() => {}); }
function localQuery(p) {
  const dir = p.get('dir') || '', bank = p.get('bank') || '', from = p.get('from') || '', to = p.get('to') || '', lg = p.get('logged') == 'no';
  const limit = Math.min(Math.max(+p.get('limit') || 50, 1), 500), off = Math.max(+p.get('offset') || 0, 0);
  let n = 0, ni = 0, no = 0, i = 0, o = 0, unl = 0; const out = [];
  for (const t of LDB.all) {
    if (!t.logged) unl++;
    if ((dir && t.dir != dir) || (bank && t.bank != bank) || (from && t._d < from) || (to && t._d > to) || (lg && t.logged)) continue;
    n++; if (t.dir == 'in') { ni++; i += t.amount; } else { no++; o += t.amount; }
    if (n > off && out.length <= limit) out.push(t);
  }
  const has_more = out.length > limit; if (has_more) out.pop();
  return { rows: out, has_more, stats: { n_unlogged: unl }, banks: LDB.banks, found: { n, n_in: ni, n_out: no, i, o }, understood: [], env: LDB.env || undefined, local: true };
}
async function txApi(q) {
  const p = new URLSearchParams(q);
  if (LDB.ready && !p.get('q')) return localQuery(p);
  const d = await api('/api/transactions?' + q);
  if (d.env) LDB.env = d.env;
  return d;
}

const PAGE = 50;
let authed = false, tabNow = 'tx', rows = [], gen = 0, hasMore = false, maxId = 0, cfgLoaded = false, newSet = new Set(), seq = 0, banksSeen = '', seen = null, failKind = '', aggRows = [];
const S = { range: 0, bank: '', dir: '', from: '', to: '', logged: '' };
const SEL = new Set();
let selLast = -1, UNL = 0;
const setUnl = (n) => { UNL = Math.max(0, Number(n) || 0); const b = $('unln'); if (!b) return; b.textContent = UNL > 99 ? '99+' : UNL; b.classList.toggle('hide', !UNL); };
try { localStorage.removeItem('pw'); } catch {}

const CKEY = 'bn_cache1', CTTL = 12 * 3600e3, OKK = 'bn_ok', SESS = 11.5 * 3600e3;
let authAt = 0;
const lastAuth = () => { try { return +localStorage.getItem(OKK) || 0; } catch { return 0; } };
const markAuth = (force) => { if (!force && Date.now() - authAt < 30000) return; authAt = Date.now(); try { localStorage.setItem(OKK, String(authAt)); } catch {} };
let CA = {}, caTimer;
try { CA = JSON.parse(localStorage.getItem(CKEY) || '{}'); } catch {}
const caWrite = () => { clearTimeout(caTimer); caTimer = setTimeout(() => { try { localStorage.setItem(CKEY, JSON.stringify(CA)); } catch {} }, 200); };
const cache = {
  get: (k) => CA.d?.[k],
  set(k, v) {
    if (!authed) return;
    CA.d = CA.d || {}; delete CA.d[k]; CA.d[k] = v; CA.at = Date.now();
    Object.keys(CA.d).filter((x) => x.startsWith('tx:')).slice(0, -14).forEach((x) => delete CA.d[x]);
    caWrite();
  },
  touch() { if (authed) markAuth(); if (authed && CA.d) { CA.at = Date.now(); caWrite(); } },
  mark(id, logged) { Object.entries(CA.d || {}).forEach(([k, v]) => { if (k.startsWith('tx:')) v.rows.forEach((t) => { if (Number(t.id) == id) t.logged = logged; }); }); caWrite(); },
  drop() { if (CA.d) { CA.d = {}; caWrite(); } },
  clear() { clearTimeout(caTimer); CA = {}; authAt = 0; try { localStorage.removeItem(CKEY); localStorage.removeItem(OKK); } catch {} },
  fresh: () => !!CA.d && Date.now() - (CA.at || 0) < CTTL,
};

const httpMsg = (s) => (s == 404 ? 'HTTP 404 — máy chủ không có API này' : s >= 500 ? 'HTTP ' + s + ' — máy chủ lỗi, xem Vercel > Logs' : 'HTTP ' + s);
async function api(p, o = {}) {
  const tag = (o.method || 'GET') + ' ' + p;
  let r;
  try { r = await fetch(p, { ...o, headers: { 'content-type': 'application/json' } }); }
  catch (e) { console.error('[BN] lỗi mạng', tag, '→', e.message || e); throw e; }
  if (r.status == 401) { cache.clear(); showLogin('Phiên đã hết hạn, vui lòng đăng nhập lại.'); throw new Error('401'); }
  const j = await r.json().catch((e) => { console.error('[BN] phản hồi không phải JSON', tag, 'HTTP', r.status, e.message); return {}; });
  if (!r.ok) { console.error('[BN] ' + tag + ' → HTTP ' + r.status, j); throw new Error(j.error || httpMsg(r.status)); }
  cache.touch();
  return j;
}
const unveil = () => { document.getElementById('bootcss')?.remove(); document.getElementById('splash')?.remove(); };
function showLogin(why) {
  unveil();
  if (!authed) return;
  authed = false; disconnect(); rtCfg = null; cfgLoaded = false; maxId = 0; seen = null; rows = []; aggRows = []; aggOk = false; C = null; C0 = null; closeTx(); closeDlg(false);
  $('savebar').classList.remove('on');
  $('pw').value = ''; $('lgerr').textContent = why || ''; $('app').classList.add('hide'); $('login').classList.remove('hide');
}
async function logout() {
  if (!(await ask({ title: 'Đăng xuất?', body: 'Lần sau bạn cần nhập lại mật khẩu.', ok: 'Đăng xuất', danger: true }))) return;
  await fetch('/api/logout', { method: 'POST' }).catch((e) => logC('đăng xuất', e));
  cache.clear(); showLogin('');
}
async function login() {
  const btn = $('lg'); btn.disabled = true; let r;
  try { r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: $('pw').value }) }); }
  catch (e) { logC('đăng nhập: không kết nối được', e); $('lgerr').textContent = 'Không kết nối được máy chủ'; btn.disabled = false; return; }
  btn.disabled = false;
  const j = await r.json().catch(() => ({}));
  if (r.status == 401) { $('lgerr').textContent = 'Sai mật khẩu'; $('pw').select(); return; }
  if (!r.ok) { console.error('[BN] đăng nhập → HTTP ' + r.status, j); $('lgerr').textContent = j.error || httpMsg(r.status); return; }
  $('lgerr').textContent = ''; $('pw').value = '';
  try { localStorage.setItem('bn_user', $('un').value.trim()); } catch {}
  enter();
}
function enter() { unveil(); authed = true; markAuth(true); $('login').classList.add('hide'); $('app').classList.remove('hide'); start(); }

function setAct(id, icon, label, on) {
  const b = $(id); b.classList.toggle('on', !!on);
  b.firstElementChild.innerHTML = ic(icon); b.lastElementChild.textContent = label;
  b.setAttribute('aria-label', label); b.title = label;
}
function applyPrefs() {
  document.body.classList.toggle('priv', !!P.priv);
  setAct('snd', P.click === false ? 'mute' : 'vol', P.click === false ? 'Âm thanh nút: tắt (V)' : 'Âm thanh nút: bật (V)', P.click !== false);
  setAct('bell', P.sound ? 'bell' : 'bell-off', P.sound ? 'Chuông bật' : 'Chuông tắt', P.sound);
  const np = canNotif ? Notification.permission : 'denied';
  setAct('notif', 'radio', np == 'denied' ? 'Thông báo bị chặn' : notifOn() ? 'Thông báo bật' : 'Thông báo tắt', notifOn());
  setAct('install', 'download', 'Cài ứng dụng', false);
  setAct('theme', P.theme == 'light' ? 'moon' : 'sun', P.theme == 'light' ? 'Giao diện tối' : 'Giao diện sáng', false);
  setAct('logout', 'logout', 'Đăng xuất', false);
}
const canNotif = 'Notification' in window;
const notifOn = () => canNotif && P.notif && Notification.permission == 'granted';
const bgOff = () => document.hidden && !notifOn();
let SWR = null, deferredInstall = null;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').then((r) => { SWR = r; }).catch((e) => logC('service worker', e));
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; $('install').classList.remove('hide'); });
window.addEventListener('appinstalled', () => { deferredInstall = null; $('install').classList.add('hide'); toast('Đã cài ứng dụng'); });
async function installApp() {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice.catch(() => {});
  deferredInstall = null; $('install').classList.add('hide');
}
async function showNotif(title, body, tag) {
  const o = { body, tag, renotify: true, icon: '/icons/apple-touch-icon.png', badge: '/icons/apple-touch-icon.png', data: { url: '/' } };
  try {
    const reg = SWR || (await navigator.serviceWorker?.getRegistration());
    if (reg) return await reg.showNotification(title, o);
    new Notification(title, o);
  } catch (e) { logC('thông báo', e); }
}
function notifyTx(t, more) {
  const inn = t.dir == 'in';
  showNotif(`${inn ? '+' : '−'}${f(t.amount)} ₫ · ${t.bank}`, (t.content || '') + (more ? ` (+${more} giao dịch khác)` : ''), 'bn-' + t.id);
}
async function toggleNotif() {
  if (!canNotif) return toast('Trình duyệt này không hỗ trợ thông báo', 'err');
  if (Notification.permission == 'denied') return toast('Thông báo đang bị chặn, hãy cho phép ở biểu tượng bên trái thanh địa chỉ', 'err');
  const turnOn = !notifOn();
  if (!(await ask({ title: turnOn ? 'Bật thông báo?' : 'Tắt thông báo?', body: turnOn ? 'Trình duyệt sẽ báo khi có giao dịch mới.' : 'Bạn sẽ không còn nhận thông báo trên trình duyệt này.', ok: turnOn ? 'Bật' : 'Tắt' }))) return;
  if (Notification.permission != 'granted') {
    const r = await Notification.requestPermission();
    if (r != 'granted') { P.notif = false; savePrefs(); applyPrefs(); return toast('Chưa được cấp quyền thông báo', 'info'); }
    P.notif = true;
  } else P.notif = turnOn;
  savePrefs(); applyPrefs();
  toast(P.notif ? 'Đã bật thông báo trình duyệt' : 'Đã tắt thông báo trình duyệt', 'info');
  if (P.notif) showNotif('Bank Notice', 'Thông báo đã sẵn sàng', 'bn-test');
}

function tab(n) {
  const changed = n != tabNow;
  tabNow = n;
  const go = () => {
    ['tx', 'fail', 'set'].forEach((k) => $(k).classList.toggle('hide', n != k));
    drawNav();
    if (n == 'fail') loadFails();
    if (n == 'set') { if (!cfgLoaded) loadCfg(); showPane(P.sset); }
    window.scrollTo({ top: 0 });
  };
  if (changed) swap(go, 'page'); else go();
}

const ago = (n) => iso(new Date(Date.now() - n * 864e5));
const RANGES = [() => ['', ''], () => [ago(0), ago(0)], () => [ago(1), ago(1)], () => [ago(6), ago(0)], () => [ago(29), ago(0)], () => [ago(0).slice(0, 8) + '01', ago(0)]];
const RKEY = { a: 0, d: 1, y: 2, w: 3, l: 4, m: 5 }, RK = ['A', 'D', 'Y', 'W', 'L', 'M'];
const RLAB = ['Tất cả', 'Hôm nay', 'Hôm qua', '7 ngày', '30 ngày', 'Tháng này'];
const RDESC = ['Tất cả thời gian', 'Hôm nay', 'Hôm qua', '7 ngày qua', '30 ngày qua', 'Tháng này'];
const DIRS = [['', 'Tất cả', 'list'], ['in', 'Tiền vào', 'in'], ['out', 'Tiền ra', 'out']];
const rangeNow = () => { if (S.range >= 0) return RANGES[S.range](); let a = S.from || '', b = S.to || (S.from ? iso(new Date()) : ''); if (a && b && a > b) [a, b] = [b, a]; return [a, b]; };
const qs = (o, lim) => { const [from, to] = rangeNow(); return new URLSearchParams({ q: $('q').value, dir: S.dir, bank: S.bank, logged: S.logged, from, to, limit: lim || PAGE, offset: o }); };
const pending = (t) => !t.tg && Date.now() - new Date(t.created_at) < 120000;
function tgState(t) {
  const g = t.tg;
  if (!g) return pending(t) ? ['', 'hourglass', 'chờ gửi', 'Telegram: đang chờ gửi'] : ['warn', 'alert', 'chưa rõ', 'Telegram: chưa rõ kết quả'];
  if (g.skipped) return ['', 'circle', 'Telegram: bỏ qua', 'Telegram: bỏ qua (' + g.skipped + ')'];
  if (g.error) return ['err', 'alert', 'Telegram lỗi', 'Telegram lỗi: ' + g.error];
  if (g.failed?.length) return ['warn', 'alert', `Telegram ${g.sent || 0}/${g.total || 0}`, 'Gửi lỗi một phần'];
  return ['ok', 'check', 'Telegram', 'Telegram: đã gửi'];
}
function dayLabel(d) {
  const k = iso(d), dm = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', timeZone: VN }).replace('/', '-');
  return k == iso(new Date()) ? 'Hôm nay, ' + dm : k == iso(new Date(Date.now() - 864e5)) ? 'Hôm qua, ' + dm : d.toLocaleDateString('vi-VN', { weekday: 'long', timeZone: VN }) + ', ' + dm;
}
const vd = (s) => s.split('-').reverse().join('/');
let BL = [];
function drawNav() {
  const onTx = tabNow == 'tx';
  document.querySelectorAll('.nv[data-dir]').forEach((b) => b.classList.toggle('on', onTx && !S.bank && !S.logged && b.dataset.dir == S.dir));
  document.querySelectorAll('.nv[data-logged]').forEach((b) => b.classList.toggle('on', onTx && !!S.logged));
  document.querySelectorAll('.nv[data-tab]').forEach((b) => b.classList.toggle('on', tabNow == b.dataset.tab));
  document.querySelectorAll('.nv[data-set]').forEach((b) => b.classList.toggle('on', tabNow == 'set' && P.sset == b.dataset.set));
  const nb = $('nv_banks'); if (!nb) return;
  setHtml(nb, BL.map((n) => `<button class="nv" data-b="${esc(n)}"><span class="nl">${miniLogo(n) || ic('bank')}</span><span>${esc(n)}</span></button>`).join('') || '<div class="nv-empty">Chưa có ngân hàng</div>');
  nb.querySelectorAll('.nv[data-b]').forEach((b) => b.classList.toggle('on', onTx && S.bank == b.dataset.b));
}
function drawSub() {
  const parts = [];
  if (S.dir) parts.push(S.dir == 'in' ? 'Tiền vào' : 'Tiền ra');
  if (S.bank) parts.push(S.bank);
  if (S.logged) parts.push('Chưa ghi thu chi');
  const [a, b] = rangeNow();
  parts.push(S.range >= 0 ? RDESC[S.range] : (a ? vd(a) : '…') + ' → ' + (b ? vd(b) : '…'));
  $('txsub').textContent = parts.join(' · ');
}
function drawFilters() {
  const tr = $('t_range'), td = $('t_dir');
  if (tr.children.length != RLAB.length) tr.innerHTML = RLAB.map((l, i) => `<button class="tile" data-v="${i}">${l}<kbd class="tk">${RK[i]}</kbd></button>`).join('');
  [...tr.children].forEach((b, i) => b.classList.toggle('on', S.range == i));
  if (td.children.length != DIRS.length) td.innerHTML = DIRS.map(([v, l, c]) => `<button class="tile ${v}" data-v="${v}">${ic(c)}${l}${v ? `<kbd class="tk">${v == 'in' ? 'I' : 'O'}</kbd>` : ''}</button>`).join('');
  [...td.children].forEach((b, i) => b.classList.toggle('on', S.dir == DIRS[i][0]));
}
const syncUI = () => { drawFilters(); drawNav(); drawSub(); };
function drawFound(d) {
  const u = d.understood || [], box = $('found');
  if (!u.length) { box.classList.add('hide'); return; }
  box.classList.remove('hide');
  box.innerHTML = `<span class="chip q">Hiểu là: ${u.map((l) => `<b>${esc(l)}</b>`).join(' · ')}</span>`;
}
const BRIEF_W = { cashin: 'Nạp', cashout: 'Rút', momo: 'MoMo', zalopay: 'ZaloPay', viettelpay: 'ViettelPay', shopeepay: 'ShopeePay', vnpay: 'VNPay' };
const isId = (x) => x.length >= 9 && /^[A-Za-z0-9]+$/.test(x) && /\d/.test(x) && !/^0\d{9,10}$/.test(x);
function brief(c) {
  const raw = String(c || '').replace(/\s+/g, ' ').trim();
  if (!raw) return '';
  const out = [];
  for (const tok of raw.replace(/^ref[:\s]+/i, '').split(' ')) {
    const segs = tok.split('.');
    if (segs.length < 3 || !segs.some(isId)) { out.push(tok); continue; }
    const parts = segs.filter((x) => x && !/^ecom$/i.test(x) && !isId(x));
    const low = parts.map((x) => x.toLowerCase());
    const phone = parts.filter((x) => /^0\d{9,10}$/.test(x));
    out.push(low.includes('cashin') && low.includes('momo') ? ['Nạp MoMo', ...phone].join(' · ') : parts.map((x) => BRIEF_W[x.toLowerCase()] || x).join(' · '));
  }
  return out.filter(Boolean).join(' ') || raw;
}
function draw() {
  if (!rows.length) { setHtml($('list'), '<div class="empty">Chưa có giao dịch nào khớp bộ lọc</div>'); return; }
  const agg = {}; rows.forEach((t) => { const k = iso(new Date(t.created_at)); (agg[k] = agg[k] || { in: 0, out: 0 })[t.dir] += Number(t.amount); });
  let html = '', cur = '';
  rows.forEach((t, i) => {
    const d = new Date(t.created_at), k = iso(d), inn = t.dir == 'in', [cls, icn, lab, tip] = tgState(t);
    if (k != cur) {
      if (cur) html += '</div></div>';
      cur = k; const a = agg[k];
      html += `<div class="grp"><div class="day"><span>${dayLabel(d)}</span><span class="sens">${[a.in ? 'vào ' + f(a.in) : '', a.out ? 'ra ' + f(a.out) : ''].filter(Boolean).join(' · ')}</span></div><div class="rows">`;
    }
    const lg = logoOf(t.bank), bad = cls == 'warn' || cls == 'err';
    html += `<div class="tx${newSet.has(t.id) ? ' new' : ''}${SEL.has(Number(t.id)) ? ' sel' : ''}" data-i="${i}" tabindex="0" role="group" aria-label="${esc(t.bank)}, ${inn ? 'tiền vào' : 'tiền ra'}, nhấn Enter để xem chi tiết"><span class="av${!lg && logoPending(t.bank) ? ' ld' : ''}"><span class="avf">${ic('bank')}</span>${lg ? `<span class="bl2 avl"><img src="${esc(lg)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span>` : ''}<i class="avb ${t.dir}">${ic(t.dir)}</i></span>
      <div><div class="t"><span class="bn">${esc(t.bank)}</span>${bad ? `<span class="st ${cls}" title="${esc(tip)}">${ic(icn)}${esc(lab)}</span>` : ''}</div><div class="s" title="${esc(t.content || '')}">${esc(brief(t.content) || '—')}</div></div>
      <div class="amt ${t.dir}"><span class="sens">${inn ? '+' : '−'}${f(t.amount)}</span><small>${timeOf(d)}${t.balance != null ? '<span class="bal"> · Dư ' + f(t.balance) + '</span>' : ''}</small></div>${chk(t)}</div>`;
  });
  setHtml($('list'), html + '</div></div>');
  drawSel();
}

function drawSel() {
  const have = new Set(rows.map((t) => Number(t.id)));
  [...SEL].forEach((id) => { if (!have.has(id)) SEL.delete(id); });
  const n = SEL.size;
  document.body.classList.toggle('selm', n > 0);
  $('selbar').classList.toggle('on', n > 0);
  $('selcount').textContent = n + ' đã chọn';
  document.querySelectorAll('#list .tx').forEach((el) => { const t = rows[+el.dataset.i]; el.classList.toggle('sel', !!t && SEL.has(Number(t.id))); });
}
function clearSel() { SEL.clear(); selLast = -1; drawSel(); }
function toggleSel(i, range) {
  const t = rows[i]; if (!t) return;
  if (range && selLast >= 0 && selLast != i) { const [a, b] = selLast < i ? [selLast, i] : [i, selLast]; for (let k = a; k <= b; k++) SEL.add(Number(rows[k].id)); }
  else { const id = Number(t.id); SEL.has(id) ? SEL.delete(id) : SEL.add(id); }
  selLast = i; drawSel();
}
const selRows = () => rows.filter((t) => SEL.has(Number(t.id)));
async function bulkLog(on) {
  const ids = selRows().map((t) => Number(t.id)); if (!ids.length) return;
  try {
    await api('/api/mark', { method: 'POST', body: JSON.stringify({ ids, logged: on }) });
    ids.forEach((id) => cache.mark(id, on)); localMark(ids, on);
    toast(on ? `Đã ghi ${ids.length} giao dịch` : `Đã bỏ ghi ${ids.length} giao dịch`);
    clearSel(); cache.drop(); await refreshTop();
  } catch (e) { if (e.message != '401') toast('Không lưu được: ' + e.message, 'err'); }
}
async function bulkDel() {
  const list = selRows(), ids = list.map((t) => Number(t.id)); if (!ids.length) return;
  const sum = list.reduce((a, t) => a + (t.dir == 'in' ? 1 : -1) * Number(t.amount), 0);
  if (!(await ask({ title: `Xóa ${ids.length} giao dịch đã chọn?`, body: `Tổng chênh lệch ${sum < 0 ? '−' : '+'}${money(Math.abs(sum))}. Không hoàn tác được.`, ok: 'Xóa', danger: true }))) return;
  try {
    const r = await api('/api/purge', { method: 'POST', body: JSON.stringify({ what: 'tx', ids, confirm: true }) });
    localDrop(ids); cache.drop(); clearSel(); toast(`Đã xóa ${f(r.deleted)} giao dịch`); reload(); loadAgg();
  } catch (e) { if (e.message != '401') toast('Xóa thất bại: ' + e.message, 'err'); }
}
let lastStats = null, lastFound = null;
const period = () => { const [a, b] = rangeNow(); return S.range >= 0 ? RDESC[S.range] : a && b && a == b ? vd(a) : (a ? vd(a) : '…') + ' → ' + (b ? vd(b) : '…'); };
function setFound(d) { lastFound = d.found || null; drawHero(); }
function stats(s) {
  lastStats = s;
  if (s.n_fail != null) setFailBadge(s.n_fail);
  if (s.n_unlogged != null) setUnl(s.n_unlogged);
}
function drawHero() {
  const hl = document.querySelector('.stat.hero > .sl');
  if (hl) hl.textContent = ['Chênh lệch', period(), S.dir == 'in' ? 'Tiền vào' : S.dir == 'out' ? 'Tiền ra' : '', S.bank, S.logged ? 'Chưa ghi' : ''].filter(Boolean).join(' · ');
  const x = lastFound;
  document.querySelector('.mchip.in')?.classList.toggle('dim', S.dir == 'out');
  document.querySelector('.mchip.out')?.classList.toggle('dim', S.dir == 'in');
  if (!x) { ['net', 'si', 'so'].forEach((k) => ($(k).textContent = '–')); $('net').className = 'sv sens'; $('net2').textContent = $('si2').textContent = $('so2').textContent = ''; $('spark').innerHTML = ''; return; }
  const i = Number(x.i || 0), o = Number(x.o || 0), d = i - o, sg = (n) => (n < 0 ? '−' : '+');
  $('net').textContent = sg(d) + f(Math.abs(d)); $('net').className = 'sv sens ' + (d < 0 ? 'neg' : d > 0 ? 'pos' : '');
  $('si').textContent = '+' + f(i); $('si2').textContent = f(x.n_in ?? (S.dir == 'out' ? 0 : x.n)) + ' giao dịch';
  $('so').textContent = '−' + f(o); $('so2').textContent = f(x.n_out ?? (S.dir == 'in' ? 0 : x.n)) + ' giao dịch';
  let [a, b] = rangeNow(); const today = ago(0);
  b = b || today; if (!a) a = ago(29);
  if (a == b) { const t = new Date(b + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - 6); a = t.toISOString().slice(0, 10); }
  const days = []; for (let t = new Date(a + 'T00:00:00Z'), e = new Date(b + 'T00:00:00Z'); t <= e && days.length < 62; t.setUTCDate(t.getUTCDate() + 1)) days.push(t.toISOString().slice(0, 10));
  let note = `${f(x.n)} giao dịch`;
  if (aggOk && S.range == 1) {
    let y = 0; aggRows.forEach((r) => { if (r.d == ago(1) && (!S.bank || r.bank == S.bank) && (!S.dir || r.dir == S.dir)) y += (r.dir == 'in' ? 1 : -1) * Number(r.amt); });
    const dl = d - y;
    note += dl == 0 ? ' · bằng hôm qua' : ` · <span class="dl ${dl > 0 ? 'up' : 'down'} sens">${dl > 0 ? '▲' : '▼'} ${short(Math.abs(dl))}</span> so với hôm qua`;
  }
  $('net2').innerHTML = note;
  if (!aggOk || days.length < 2 || days[0] < ago(31)) { $('spark').innerHTML = ''; return; }
  const net = Object.fromEntries(days.map((k) => [k, 0]));
  aggRows.forEach((r) => { if (r.d in net && (!S.bank || r.bank == S.bank) && (!S.dir || r.dir == S.dir)) net[r.d] += (r.dir == 'in' ? 1 : -1) * Number(r.amt); });
  const v = days.map((k) => net[k]), n = v.length - 1, lo = Math.min(...v, 0), hi = Math.max(...v, 0), rg = hi - lo || 1, Y = (q) => 27 - (q - lo) / rg * 24;
  const pts = v.map((q, k) => [(k * 100 / n).toFixed(1), Y(q).toFixed(1)]), line = pts.map((p, k) => (k ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
  $('spark').innerHTML = `<line x1="0" x2="100" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="z"/><path d="${line} L100 30 L0 30 Z" class="a"/><path d="${line}" class="l"/>`;
}
let ddBank, dpFrom, dpTo;
function drawBanks(list) {
  const k = list.join('|'); if (k == banksSeen) return; banksSeen = k; BL = list.slice(); drawNav();
  ddBank.setItems([{ v: '', t: 'Mọi ngân hàng' }, ...list.map((b) => ({ v: b, t: b, c: bcol(b) }))]);
  ddBank.set(S.bank);
}
function paintTx(d) {
  paintSwap(() => {
    hasMore = d.has_more; if (d.day == iso(new Date())) { stats(d.stats); setFound(d); } drawBanks(d.banks); setEnv(d);
    $('more').classList.toggle('hide', !hasMore); drawFound(d); draw();
  });
}
const keepTx = (key, d) => cache.set(key, { ...d, day: iso(new Date()) });
async function reload() {
  gen++; vtNext = true; $('more').classList.add('hide');
  const qk = qs(0).toString(), changed = qk != reload.k; if (changed) { reload.k = qk; lastFound = null; clearSel(); }
  syncUI(); renderChart(); drawMonth();
  const c = LDB.ready ? null : cache.get('tx:' + qs(0));
  if (c) { rows = c.rows.slice(); paintTx(c); }
  else if (changed && !LDB.ready) { rows = []; hasMore = false; }
  await fetchPage(false);
  warm();
}

let aggOk = false;
async function loadAgg() {
  try { aggRows = (await api('/api/transactions?agg=1&from=' + ago(31))).rows || []; aggOk = true; cache.set('agg', aggRows); renderChart(); drawMonth(); }
  catch (e) { if (e.message != '401') logC('loadAgg', e); }
}
function drawMonth() {
  const m0 = ago(0).slice(0, 8) + '01'; let n = 0, i = 0, o = 0;
  aggRows.forEach((r) => { if (r.d >= m0 && (!S.bank || r.bank == S.bank) && (!S.dir || r.dir == S.dir)) { n += Number(r.n); if (r.dir == 'in') i += Number(r.amt); else o += Number(r.amt); } });
  $('mo').textContent = aggOk ? f(n) + ' giao dịch' : '–';
  $('mo2').textContent = aggOk ? `Vào ${short(i)} · Ra ${short(o)}` : '';
  const ml = document.querySelector('.stat:not(.hero) > .sl'); if (ml) ml.textContent = ['Tháng này', S.dir == 'in' ? 'Tiền vào' : S.dir == 'out' ? 'Tiền ra' : '', S.bank].filter(Boolean).join(' · ');
  drawHero();
}
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
function renderChart() {
  const span = P.cspan == 30 ? 30 : 7, days = [];
  for (let i = span - 1; i >= 0; i--) days.push(ago(i));
  document.querySelectorAll('#cspan button').forEach((b) => b.classList.toggle('on', +b.dataset.n == span));
  const by = Object.fromEntries(days.map((d) => [d, { in: 0, out: 0, n: 0 }])), bk = {};
  let ti = 0, to = 0, cnt = 0;
  aggRows.forEach((r) => {
    if (!by[r.d] || (S.bank && r.bank != S.bank) || (S.dir && r.dir != S.dir)) return;
    const a = Number(r.amt); by[r.d][r.dir] += a; by[r.d].n += Number(r.n); cnt += Number(r.n);
    (bk[r.bank] = bk[r.bank] || { in: 0, out: 0 })[r.dir] += a;
    if (r.dir == 'in') ti += a; else to += a;
  });
  $('cs').textContent = cnt ? `${span} ngày: vào ${short(ti)} · ra ${short(to)}` : '';
  const bars = $('bars'); bars.style.setProperty('--n', span); bars.classList.toggle('d30', span == 30);
  if (!cnt) {
    setHtml(bars, `<div class="empty sm" style="grid-column:1/-1;align-self:center">${aggOk ? 'Chưa có giao dịch trong ' + span + ' ngày' : 'Đang tải…'}</div>`);
    setHtml($('bk'), ''); return;
  }
  const max = Math.max(1, ...days.map((d) => Math.max(by[d].in, by[d].out))), h = (v) => (v ? Math.max(v / max * 100, 3) : 0);
  setHtml(bars, days.map((d, i) => {
    const x = by[d], [, m, dd] = d.split('-'), lb = span == 7 ? WD[new Date(d + 'T00:00:00Z').getUTCDay()] : (i % 5 == 0 || i == span - 1 ? dd : '');
    return `<div class="col${i == span - 1 ? ' now' : ''}" title="${dd}/${m} · vào +${money(x.in)} · ra −${money(x.out)} · ${x.n} giao dịch"><div class="pair"><i class="in" style="height:${h(x.in)}%"></i><i class="out" style="height:${h(x.out)}%"></i></div><span>${lb}</span></div>`;
  }).join('') + `<em class="gl" style="top:0">${short(max)}</em><em class="gl" style="top:calc((100% - 19px) / 2)">${short(max / 2)}</em>`);
  const list = Object.entries(bk).sort((p, q) => (q[1].in + q[1].out) - (p[1].in + p[1].out)), top = Math.max(1, ...list.map(([, v]) => v.in + v.out));
  setHtml($('bk'), list.map(([n, v]) => { const t = v.in + v.out; return `<button type="button" class="bkr" data-b="${esc(n)}"><b>${esc(n)}</b><span class="tr"><span class="fill" style="width:${t / top * 100}%"><i class="g" style="flex:${v.in} 1 0"></i><i class="r" style="flex:${v.out} 1 0"></i></span></span><em class="sens">${short(t)}</em></button>`; }).join(''));
}
function setEnv(d) {
  if (!d.env) return;
  const ok = !!d.env?.telegram, p = $('tgenv');
  p.textContent = ok ? 'Bot sẵn sàng' : 'Thiếu bot token'; p.className = 'pill ' + (ok ? 'ok' : 'warn');
}
async function fetchPage(append) {
  if (!rows.length && !append) setHtml($('list'), '<div class="skel"></div><div class="skel"></div><div class="skel"></div>');
  try {
    const g = gen, my = append ? seq : ++seq, q = qs(append ? rows.length : 0), d = await txApi(String(q)); if (append ? g !== gen : my !== seq) return;
    if (!append && !d.local) keepTx('tx:' + q, d);
    if (append) { const have = new Set(rows.map((x) => x.id)); rows = rows.concat(d.rows.filter((x) => !have.has(x.id))); } else rows = d.rows;
    const paint = () => { hasMore = d.has_more; stats(d.stats); setFound(d); drawBanks(d.banks); setEnv(d); $('more').classList.toggle('hide', !hasMore); drawFound(d); draw(); };
    if (append) paint(); else paintSwap(paint);
  } catch (e) {
    if (e.message != '401') {
      toast('Không tải được dữ liệu: ' + e.message, 'err');
      if (!rows.length) { setHtml($('list'), `<div class="empty">Không tải được dữ liệu<br><small>${esc(e.message)}</small><br><button class="btn sm" id="retry">Thử lại</button></div>`); $('retry').onclick = reload; }
    }
  }
}
async function refreshTop() {
  const my = ++seq, q = qs(0); if (LDB.ready) await syncLocal().catch((e) => logC('đồng bộ', e));
  const d = await txApi(String(q)); if (my !== seq) return;
  if (!d.local) keepTx('tx:' + q, d);
  const minId = d.rows.length ? Number(d.rows[d.rows.length - 1].id) : Infinity;
  rows = d.rows.concat(d.has_more ? rows.filter((x) => Number(x.id) < minId) : []);
  hasMore = d.has_more; stats(d.stats); setFound(d); drawBanks(d.banks); $('more').classList.toggle('hide', !hasMore); drawFound(d); draw();
}

let AC;
const unlockAudio = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state == 'suspended') AC.resume(); } catch {} };
['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, unlockAudio, { passive: true }));
function beep() {
  try {
    unlockAudio(); const t = AC.currentTime;
    [[880, 0], [1318, .13]].forEach(([fr, d]) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = fr; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.18, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .4); o.connect(g); g.connect(AC.destination); o.start(t + d); o.stop(t + d + .45); });
  } catch {}
}
let lastTick = 0;
function tick() {
  if (P.click === false) return;
  const n = performance.now(); if (n - lastTick < 40) return; lastTick = n;
  try {
    unlockAudio(); if (!AC) return;
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(1100, t); o.frequency.exponentialRampToValueAtTime(600, t + .07);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + .1);
  } catch {}
}
document.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  if (e.target.closest?.('button:not(:disabled),.tile,.nv,.dk,.tx,a.btn,.dd-o,.chk,.sug-i')) tick();
}, { passive: true });
function toggleClick() { P.click = P.click === false; savePrefs(); applyPrefs(); toast(P.click === false ? 'Đã tắt âm thanh nút' : 'Đã bật âm thanh nút', 'info'); tick(); }

let warmT;
const qsWith = (patch) => { const o = { range: S.range, dir: S.dir, from: S.from, to: S.to }; Object.assign(S, patch); try { return qs(0); } finally { Object.assign(S, o); } };
function warm() {
  clearTimeout(warmT);
  if (LDB.ready) return;
  if (navigator.connection?.saveData || document.hidden) return;
  warmT = setTimeout(async () => {
    const g = gen, day = iso(new Date()), jobs = [];
    if (S.range >= 0) {
      RLAB.forEach((_, i) => { if (i != S.range) jobs.push({ range: i }); });
      DIRS.forEach(([v]) => { if (v != S.dir) jobs.push({ dir: v }); });
    }
    for (const j of jobs) {
      if (g !== gen || document.hidden) return;
      const q = qsWith(j), key = 'tx:' + q;
      if (cache.get(key)?.day == day) continue;
      try { const d = await api('/api/transactions?' + q); if (g !== gen) return; keepTx(key, d); } catch { return; }
      await new Promise((r) => setTimeout(r, 250));
    }
  }, 2500);
}

async function onNew(tid) {
  const old = maxId;
  await refreshTop(); loadAgg();
  const fresh = rows.filter((t) => Number(t.id) > old);
  const top = fresh[0] || (await api('/api/transactions?limit=1')).rows[0];
  maxId = tid;
  if (!top) return;
  newSet = new Set(fresh.map((t) => t.id)); setTimeout(() => { newSet = new Set(); }, 3000); draw();
  const more = fresh.length > 1 ? fresh.length - 1 : 0;
  toastTx(top, more);
  if (P.sound) beep();
  if (notifOn() && (document.hidden || !document.hasFocus())) notifyTx(top, more);
}

let timer, ws = null, rtCfg = null, rtUp = false, rtWait = 5000, rtTimer, beat, activeAt = Date.now(), checkedAt = 0, running = false, again = false, day = '';
const delay = () => { const idle = Date.now() - activeAt; return rtUp ? 300000 : document.hidden ? 60000 : idle < 60000 ? 10000 : idle < 600000 ? 30000 : 60000; };
let lastOk = 0, liveOk = true;
const ageTxt = (ms) => { const x = Math.max(0, Math.round(ms / 1000)); return x < 60 ? x + 's' : x < 3600 ? Math.floor(x / 60) + 'ph' : Math.floor(x / 3600) + 'h'; };
function liveTxt() {
  const l = $('live'); if (!l) return;
  l.classList.toggle('on', liveOk); l.classList.toggle('bad', !liveOk);
  $('livetxt').textContent = !liveOk ? 'Mất kết nối' : rtUp ? 'Trực tiếp' : 'Tự cập nhật' + (lastOk ? ' ' + ageTxt(Date.now() - lastOk) : '');
}
function setLive(ok = true) { liveOk = ok; if (ok) lastOk = Date.now(); liveTxt(); }
setInterval(() => { if (authed && !document.hidden) liveTxt(); }, 1000);
function schedule() { clearTimeout(timer); if (authed && !bgOff()) timer = setTimeout(check, delay()); }
async function onState(s) {
  const prev = seen;
  setFailBadge(s.fail);
  if (!prev) { maxId = s.tx; seen = s; return; }
  if (s.tx > prev.tx) { activeAt = Date.now(); await onNew(s.tx); }
  else if (s.sent != prev.sent || s.tx != prev.tx) await refreshTop();
  if ((s.msg != prev.msg || s.fail != prev.fail) && tabNow == 'fail') await loadFails();
  seen = s;
}
async function check() {
  if (!authed || bgOff()) return;
  if (running) { again = true; return; }
  running = true; clearTimeout(timer); checkedAt = Date.now();
  try {
    const s = await api('/api/state' + (rtCfg ? '' : '?rt=1'));
    if ('rt' in s) { rtCfg = s.rt || false; delete s.rt; rtOpen(); }
    const today = iso(new Date());
    if (day && day != today) { await reload(); loadAgg(); }
    day = today;
    await onState(s); setLive();
  } catch (e) { if (e.message != '401') { logC('cập nhật', e); setLive(false); } }
  running = false;
  if (again) { again = false; return check(); }
  schedule();
}
function rtClose() { clearTimeout(rtTimer); clearInterval(beat); rtUp = false; if (ws) { ws.onclose = ws.onmessage = ws.onopen = null; ws.close(); ws = null; } }
function rtOpen() {
  rtClose();
  if (!rtCfg || !authed || bgOff()) return;
  const topic = 'realtime:' + rtCfg.topic;
  ws = new WebSocket(rtCfg.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?vsn=1.0.0&apikey=' + encodeURIComponent(rtCfg.key));
  const send = (m) => ws?.readyState == 1 && ws.send(JSON.stringify(m));
  ws.onopen = () => {
    send({ topic, event: 'phx_join', payload: { config: { broadcast: { ack: false, self: false } } }, ref: '1', join_ref: '1' });
    beat = setInterval(() => send({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(Date.now()) }), 25000);
  };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.topic != topic) return;
    if (m.event == 'phx_reply' && m.ref == '1') {
      rtUp = m.payload?.status == 'ok';
      if (rtUp) { rtWait = 5000; check(); } else console.warn('[BN] Realtime từ chối, dùng cách hỏi định kỳ', m.payload);
    }
    if (m.event == 'broadcast') check();
    if (m.event == 'phx_error' || m.event == 'phx_close') ws.close();
  };
  ws.onclose = () => {
    clearInterval(beat); rtUp = false; schedule(); setLive();
    rtTimer = setTimeout(rtOpen, rtWait); rtWait = Math.min(rtWait * 2, 300000);
  };
}
function disconnect() { clearTimeout(timer); rtClose(); }
function connect() { activeAt = Date.now(); rtOpen(); check(); }
const touch = () => { const slow = Date.now() - activeAt >= 60000; activeAt = Date.now(); if (slow && !rtUp && Date.now() - checkedAt > 5000) check(); };
['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, touch, { passive: true }));
document.addEventListener('visibilitychange', () => { if (bgOff()) disconnect(); else if (authed) connect(); });

let backTo = null;
function openTx(t) {
  backTo = document.activeElement;
  const inn = t.dir == 'in';
  const res = (x) => (!x ? 'Đang chờ…' : x.skipped ? 'Bỏ qua: ' + x.skipped : x.error ? 'Lỗi: ' + x.error : `Thành công ${x.sent || 0}/${x.total || 0}` + (x.failed?.length ? ' — ' + x.failed.map((z) => z.error || z.http).join('; ') : ''));
  const lg = logoOf(t.bank), st = tgState(t), dev = t.device && t.device !== t.bank;
  $('dr').innerHTML = `<div class="dh"><span class="lgo">${lg ? `<img src="${esc(lg)}" alt="" referrerpolicy="no-referrer">` : esc(ini(t.bank || '?'))}</span><div><b>${esc(t.bank)}</b><small>Mã giao dịch #${t.id}</small></div><button class="ib" id="x" aria-label="Đóng">${ic('x')}</button></div>
  <div class="hero ${t.dir}"><span class="tagd">${ic(inn ? 'in' : 'out')}${inn ? 'Tiền vào' : 'Tiền ra'}</span><div class="amt2 sens">${inn ? '+' : '−'}${f(t.amount)}<small>VND</small></div><time>${vnTime(t.created_at)}</time></div>
  <div class="info">
    ${t.account ? `<div><span>Tài khoản</span><b>${esc(t.account)}</b></div>` : ''}
    ${t.balance != null ? `<div><span class="bal">Số dư sau GD</span><b class="bal sens">${f(t.balance)} VND</b></div>` : ''}
    ${dev ? `<div><span>Thiết bị</span><b>${esc(t.device)}</b></div>` : ''}
    <div><span>Telegram</span><b><span class="pill ${st[0]}">${ic(st[1])}${esc(res(t.tg))}</span></b></div>
    <div class="ct"><span>Nội dung</span><b class="sens">${esc(t.content || '—')}</b></div>
  </div>
  <button type="button" class="swrow${t.logged ? ' on' : ''}" id="lgtx" data-id="${t.id}" role="switch" aria-checked="${!!t.logged}"><span>Đã ghi thu chi</span><i class="sw"></i></button>
  <details class="raw"><summary>Thông báo gốc${ic('chev')}</summary><pre class="sens">${esc(t.raw)}</pre></details>
  <button class="btn pri cpi" id="img">${ic('copy')}Sao chép ảnh</button>
  <div class="acts"><button id="rs">${ic('send')}<span>Gửi lại</span></button><button id="rp">${ic('refresh')}<span>Đọc lại</span></button><button id="cp">${ic('doc')}<span>Sao chép gốc</span></button><button class="dl" id="del">${ic('trash')}<span>Xóa</span></button></div>`;
  $('dr').classList.add('on'); $('ov').classList.add('on'); document.body.classList.add('lock');
  $('x').onclick = closeTx; $('x').focus({ preventScroll: true });
  $('lgtx').onclick = () => setLogged(Number(t.id), undefined, t);
  $('cp').onclick = () => copyText(t.raw);
  $('img').onclick = () => copyTxImage(t, $('img'));
  $('del').onclick = async () => {
    if (!(await ask({ title: `Xóa giao dịch #${t.id}?`, body: `${inn ? '+' : '−'}${money(t.amount)} · ${t.bank}. Không hoàn tác được.`, ok: 'Xóa', danger: true }))) return;
    $('del').disabled = true;
    try { await api('/api/purge', { method: 'POST', body: JSON.stringify({ what: 'tx', id: t.id, confirm: true }) }); localDrop([t.id]); cache.drop(); toast('Đã xóa giao dịch #' + t.id); closeTx(); reload(); loadAgg(); }
    catch (e) { toast('Xóa thất bại: ' + e.message, 'err'); $('del').disabled = false; }
  };
  $('rp').onclick = async () => {
    const btn = $('rp');
    btn.disabled = $('rs').disabled = true;
    try {
      const r = await api('/api/notify-test', { method: 'POST', body: JSON.stringify({ id: t.id, reparse: true }) });
      if (!r.tx) throw new Error('server chưa cập nhật handler.js');
      toast('Đã đọc lại');
      cache.drop(); reload(); loadAgg();
      if (btn.isConnected && $('dr').classList.contains('on')) { const back = backTo; openTx(r.tx); backTo = back; }
    } catch (e) { toast('Đọc lại thất bại: ' + e.message, 'err'); btn.disabled = $('rs').disabled = false; }
  };
  $('rs').onclick = async () => {
    $('rs').disabled = true;
    try { const r = await api('/api/notify-test', { method: 'POST', body: JSON.stringify({ id: t.id }) }); toast(r.tg?.sent ? 'Đã gửi lại' : r.tg?.skipped || 'Gửi thất bại', r.tg?.sent ? 'ok' : 'err'); refreshTop(); }
    catch (e) { toast('Gửi thất bại: ' + e.message, 'err'); } finally { $('rs').disabled = false; }
  };
}
function closeTx() { if ($('dr').classList.contains('on') && backTo?.isConnected) backTo.focus({ preventScroll: true }); $('dr').classList.remove('on'); $('ov').classList.remove('on'); document.body.classList.remove('lock'); }

const SHOW = ['amount', 'balance', 'account', 'content'];
const SHOW_L = { amount: 'Số tiền', balance: 'Số dư', account: 'Số tài khoản', content: 'Nội dung' };
const VARS = ['icon', 'title', 'sign', 'amount', 'balance', 'bank', 'account', 'bank_acc', 'content', 'time', 'date', 'id', 'badge', 'bank_tag', 'dir_tag'];
const DEF_TPL = '{icon} <b>{sign}{amount} ₫</b>  ·  {title}  {badge}\n🏦 {bank_acc}\n💳 Số dư: <b>{balance}</b>\n<blockquote>{content}</blockquote>\n🕒 {time}  ·  #{id}\n{bank_tag}  {dir_tag}';
const SETTABS = [['tg', 'Telegram'], ['tpl', 'Mẫu tin nhắn'], ['store', 'Lưu trữ']];
const SEC = {
  tg: ['tg_enabled', 'show'],
  tpl: ['template'],
};
const SEC_L = Object.fromEntries(SETTABS.map(([k, l]) => [k, l]));
let C = null, C0 = null;

const norm = (c) => ({
  tg_enabled: c.tg_enabled !== false,
  show: Object.fromEntries(SHOW.map((k) => [k, c.show?.[k] !== false])),
  template: c.template || DEF_TPL,
});
const secDirty = (s) => SEC[s].some((k) => JSON.stringify(C[k]) !== JSON.stringify(C0[k]));
function drawSetTabs() {
  const ds = C ? Object.keys(SEC).filter(secDirty) : [];
  document.querySelectorAll('.nv[data-set]').forEach((b) => b.classList.toggle('dirty', ds.includes(b.dataset.set)));
  $('savebar').classList.toggle('on', ds.length > 0);
  $('savecount').textContent = ds.length ? 'Chưa lưu: ' + ds.map((k) => SEC_L[k]).join(', ') : '';
}
function showPane(s) {
  if (!SETTABS.some(([k]) => k == s)) s = 'tg';
  P.sset = s; savePrefs();
  document.querySelectorAll('.pane').forEach((p) => p.classList.toggle('hide', p.dataset.s != s));
  drawSetTabs(); drawNav();
  const [, title] = SETTABS.find(([k]) => k == s);
  $('settitle').textContent = title;
  if (s == 'store') loadStore();
  if (s == 'tpl') preview();
}

function setC(k, v) { if (!C) return; C[k] = v; drawSetTabs(); }
function drawShow() {
  $('t_show').innerHTML = SHOW.map((k) => `<button class="tile${C?.show[k] ? ' on' : ''}" data-k="${k}">${C?.show[k] ? ic('check') : ''}${SHOW_L[k]}</button>`).join('');
}
function paint() {
  $('tpl').value = C.template;
  document.querySelectorAll('#set .swrow').forEach((el) => { const on = !!C[el.dataset.k]; el.classList.toggle('on', on); el.setAttribute('aria-checked', on); });
  drawShow(); drawSetTabs(); preview();
}
async function preview() {
  if (!C || P.sset != 'tpl') return;
  try { const r = await api('/api/notify-test', { method: 'POST', body: JSON.stringify({ template: C.template, show: C.show }) }); $('prev').innerHTML = r.preview.replace(/<\/blockquote>\n/g, '</blockquote>'); } catch (e) { if (e.message != '401') logC('xem trước mẫu tin', e); }
}
function fillCfg(c) { C0 = norm(c); C = clone(C0); paint(); }
async function loadCfg() { try { fillCfg(await api('/api/settings')); cfgLoaded = true; } catch (e) { if (e.message != '401') toast('Không tải được cài đặt: ' + e.message, 'err'); } }
const cfgBody = () => clone(C);
async function saveCfg() {
  $('save').disabled = true;
  try {
    const c = await api('/api/settings', { method: 'PUT', body: JSON.stringify(cfgBody()) });
    fillCfg(c); toast('Đã lưu cài đặt');
  } catch (e) { if (e.message != '401') toast('Lưu thất bại: ' + e.message, 'err'); } finally { $('save').disabled = false; }
}
async function testTg(b) {
  b.disabled = true;
  try {
    if (!cfgLoaded) await loadCfg();
    const g = (await api('/api/notify-test', { method: 'POST', body: JSON.stringify({ override: { tg_enabled: C.tg_enabled, template: C.template, show: C.show } }) })).tg || {};
    if (g.skipped) toast(g.skipped, 'info');
    else if (g.failed?.length) toast(g.failed.map((x) => `${x.chat_id}: ${x.error}`).join('; '), 'err');
    else toast(`Đã gửi tới ${g.sent} chat`);
  } catch (e) { if (e.message != '401') toast(e.message, 'err'); } finally { b.disabled = false; }
}
async function tgBusy(btn, fn) {
  btn.disabled = true;
  try { const [m, k] = await fn(); toast(m, k); } catch (e) { if (e.message != '401') toast(e.message, 'err'); } finally { btn.disabled = false; }
}

const fmtB = (n) => { n = Number(n || 0); return n >= 1048576 ? (n / 1048576).toFixed(n >= 1e8 ? 0 : 1).replace('.', ',') + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'; };
const TBL = { bn_tpl: 'Mẫu đã học', bn_tx: 'Giao dịch', bn_fail: 'Tin chưa thành giao dịch', bn_login: 'Bộ đếm đăng nhập', bn_settings: 'Cài đặt' };
async function loadStore() {
  const c = cache.get('store'); if (c) drawStore(c);
  try { const d = await api('/api/storage'); cache.set('store', d); drawStore(d); }
  catch (e) { if (e.message != '401' && !c) $('store').innerHTML = `<div class="empty sm">Không tải được dung lượng: ${esc(e.message)}</div>`; }
}
function drawStore(d) {
    const pct = d.limit_bytes ? Math.min(100, (d.db_bytes / d.limit_bytes) * 100) : 0;
    const range = d.tx.n ? `${new Date(d.tx.oldest).toLocaleDateString('vi-VN', { timeZone: VN })} → ${new Date(d.tx.newest).toLocaleDateString('vi-VN', { timeZone: VN })}` : 'chưa có';
    $('store').innerHTML = `<div class="big2">${fmtB(d.db_bytes)}${d.limit_bytes ? ` <small>/ ${fmtB(d.limit_bytes)} · ${pct.toFixed(1).replace('.', ',')}%</small>` : ''}</div>
      ${d.limit_bytes ? `<div class="bar${pct > 80 ? ' hot' : ''}"><i style="width:${pct}%"></i></div>` : ''}
      ${d.tables.map((x) => `<div class="trow"><span>${TBL[x.name] || x.name}</span><span>${x.rows != null ? f(x.rows) + ' dòng · ' : ''}${fmtB(x.bytes)}</span></div>`).join('')}
      <div class="trow"><span>Khoảng thời gian giao dịch</span><span>${range}</span></div>
      <div class="trow"><span>Tự động xóa giao dịch quá hạn</span><span>${d.retention_days ? 'tối đa ' + d.retention_days + ' ngày' : 'tắt'}</span></div>`;
}
async function doPurge(body, mk, label) {
  try {
    const { count } = await api('/api/purge', { method: 'POST', body: JSON.stringify({ ...body, dry: true }) });
    if (!count) return toast('Không có gì để xóa', 'info');
    if (!(await ask(mk(count)))) return;
    const r = await api('/api/purge', { method: 'POST', body: JSON.stringify({ ...body, confirm: true }) });
    cache.drop(); toast(`Đã xóa ${f(r.deleted)} ${label}`); loadStore(); if (body.what == 'fail') loadFails(); if (body.what == 'tx') { syncLocal().catch(() => {}).then(() => { reload(); loadAgg(); }); }
  } catch (e) { if (e.message != '401') toast('Thất bại: ' + e.message, 'err'); }
}
const PURGE_TILES = [[1, 'Hôm qua'], [3, '3 ngày trước'], [7, '7 ngày trước'], [30, '30 ngày trước']];
let dpPurge;
function drawPurgeTiles() {
  const v = dpPurge ? dpPurge.get() : '';
  $('t_purge').innerHTML = PURGE_TILES.map(([d, l]) => `<button type="button" class="tile${v == ago(d) ? ' on' : ''}" data-d="${d}">${l}</button>`).join('');
}
function wireStore() {
  dpPurge = DatePick($('dp_purge'), { max: () => iso(new Date()), onChange: drawPurgeTiles });
  drawPurgeTiles();
  $('t_purge').onclick = (e) => { const t = e.target.closest('.tile'); if (t) { dpPurge.set(ago(+t.dataset.d)); drawPurgeTiles(); } };
  $('store_refresh').onclick = loadStore;
  $('purge_go').onclick = () => {
    const before = dpPurge.get();
    if (!before) return toast('Chọn ngày trước đã', 'info');
    doPurge({ what: 'tx', scope: 'before', before }, (n) => ({ title: `Xóa ${f(n)} giao dịch?`, body: `Tất cả giao dịch trước ngày ${before.split('-').reverse().join('/')}. Không hoàn tác được.`, ok: 'Xóa', danger: true }), 'giao dịch');
  };
  $('purge_all').onclick = () => doPurge({ what: 'tx', scope: 'all' }, (n) => ({ title: `Xóa toàn bộ ${f(n)} giao dịch?`, body: 'Không hoàn tác được.', ok: 'Xóa toàn bộ', danger: true, phrase: 'XOA' }), 'giao dịch');
  $('clean_login').onclick = () => doPurge({ what: 'login' }, (n) => ({ title: `Xóa ${f(n)} bộ đếm đăng nhập đã hết hạn?`, ok: 'Xóa', danger: true }), 'bộ đếm');
  $('vac').onclick = async () => { $('vac').disabled = true; try { await api('/api/purge', { method: 'POST', body: JSON.stringify({ what: 'vacuum' }) }); toast('Đã thu hồi dung lượng'); loadStore(); } catch (e) { if (e.message != '401') toast(e.message, 'err'); } finally { $('vac').disabled = false; } };
}

let failRows = [], failTotal = 0, failBank = '', failBanks = [];
const FKINDS = [['', 'Tất cả'], ['fail', 'Cần xử lý'], ['skip', 'Đã bỏ qua']];
function drawFailTiles() {
  $('t_fail').innerHTML = FKINDS.map(([k, l]) => `<button class="tile${failKind == k ? ' on' : ''}" data-k="${k}">${l}</button>`).join('');
  const all = failBanks.reduce((a, x) => a + x.n, 0);
  $('t_failb').innerHTML = failBanks.length > 1 || failBank ? [{ bank: '', n: all }, ...failBanks].map((x) => `<button class="tile${failBank == x.bank ? ' on' : ''}" data-b="${esc(x.bank)}">${x.bank ? `<i class="dot" style="--bd:${bcol(x.bank)}"></i>${esc(x.bank)}` : 'Mọi ứng dụng'}<span class="cn">${x.n}</span></button>`).join('') : '';
}
function setFailBadge(n) { n = Number(n || 0); const b = $('failn'); b.textContent = n > 99 ? '99+' : n; b.classList.toggle('hide', !n); }
const when = (d) => new Date(d).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: VN });
function drawFails() {
  $('fail_all').disabled = $('fail_clear').disabled = !failTotal;
  if (!failRows.length) { $('faillist').innerHTML = '<div class="empty" style="grid-column:1/-1">Không có tin nào ở mục này</div>'; return; }
  $('faillist').innerHTML = failRows.map((x) => `<article class="fail" data-id="${x.id}" tabindex="0" role="button" aria-label="Xem chi tiết thông báo">
    <div class="fh"><b><i class="dot" style="--bd:${bcol(x.bank)}"></i>${esc(x.bank)}</b><span>${esc(x.device || 'Không rõ thiết bị')} · ${when(x.created_at)}</span></div>
    <pre class="sens">${esc(x.raw)}</pre><div class="why${x.kind == 'fail' ? ' bad' : ''}">${x.kind == 'fail' ? 'Cần xử lý' : 'Không phải giao dịch'}${x.why ? ' · ' + esc(x.why) : ''}</div><div class="fnote"></div>
    <div class="btns"><button class="btn pri sm" data-a="retry">Thử đọc lại</button><button class="btn sm" data-a="copy">Sao chép</button><button class="btn danger sm" data-a="del">Xóa</button></div></article>`).join('')
    + (failTotal > failRows.length ? `<div class="fmsg" style="grid-column:1/-1">Hiển thị ${failRows.length}/${failTotal} tin mới nhất</div>` : '');
}
async function loadFails() {
  drawFailTiles();
  const kind = failKind, bank = failBank, key = 'fail:' + kind + ':' + bank;
  const show = (d) => { failRows = d.rows; failTotal = d.total; failBanks = d.banks || []; setFailBadge(d.counts.fail); if (failBank && !failBanks.some((x) => x.bank == failBank)) { failBank = ''; return loadFails(); } drawFailTiles(); drawFails(); };
  const c = cache.get(key); if (c) show(c);
  try { const d = await api('/api/fails?kind=' + kind + '&bank=' + encodeURIComponent(bank)); cache.set(key, d); if (kind == failKind && bank == failBank) show(d); }
  catch (e) { if (e.message != '401' && !c) $('faillist').innerHTML = `<div class="empty" style="grid-column:1/-1">Không tải được danh sách<br><small>${esc(e.message)}</small></div>`; }
}
function dropFail(id) {
  const x = failRows.find((r) => Number(r.id) == id);
  failRows = failRows.filter((r) => r !== x); failTotal = Math.max(0, failTotal - 1);
  if (x?.kind == 'fail') setFailBadge((parseInt($('failn').textContent) || 1) - 1);
  drawFails();
}
function openFail(x) {
  backTo = document.activeElement;
  const bad = x.kind == 'fail', lg = logoOf(x.bank);
  $('dr').innerHTML = `<div class="head"><b>${bad ? 'Cần xử lý' : 'Không phải giao dịch'} · #${x.id}</b><button class="ib" id="x" aria-label="Đóng">${ic('x')}</button></div>
  <div class="kv"><span>Ứng dụng</span><b class="bnk">${lg ? `<img class="bl" src="${esc(lg)}" alt="" referrerpolicy="no-referrer">` : ''}${esc(x.bank)}</b><span>Thiết bị</span><b>${esc(x.device || 'Không rõ')}</b><span>Thời gian</span><b>${new Date(x.created_at).toLocaleString('vi-VN', { timeZone: VN })}</b><span>Lý do</span><b>${esc(x.why || (bad ? 'Chưa đọc được' : 'Không phải giao dịch'))}</b></div>
  <small class="lab">Thông báo gốc</small><pre class="sens">${esc(x.raw)}</pre><div class="fnote" id="fdn"></div>
  <div class="btns"><button class="btn pri" id="frt">${ic('refresh')}Thử đọc lại</button><button class="btn" id="fcp">${ic('copy')}Sao chép</button><button class="btn danger" id="fdl">${ic('trash')}Xóa</button></div>`;
  $('dr').classList.add('on'); $('ov').classList.add('on'); document.body.classList.add('lock');
  $('x').onclick = closeTx; $('x').focus({ preventScroll: true });
  $('fcp').onclick = () => copyText(x.raw);
  $('fdl').onclick = async () => {
    if (!(await ask({ title: 'Xóa tin này?', body: 'Không hoàn tác được.', ok: 'Xóa', danger: true }))) return;
    $('fdl').disabled = true;
    try { await post({ action: 'delete', id: x.id }); cache.drop(); closeTx(); dropFail(x.id); toast('Đã xóa'); } catch (err) { if (err.message != '401') toast('Xóa thất bại: ' + err.message, 'err'); $('fdl').disabled = false; }
  };
  $('frt').onclick = async () => {
    if (retryAllBusy) return toast('Đang đọc lại tất cả, vui lòng chờ', 'info');
    const btn = $('frt'); btn.disabled = true; btn.textContent = 'Đang đọc…';
    try {
      const r = await post({ action: 'retry', id: x.id }), z = r.results[0] || {};
      cache.drop();
      if (z.ok) { toast(`Đã đọc: ${z.dir == 'in' ? '+' : '−'}${money(z.amount)} · ${z.bank}`); closeTx(); dropFail(x.id); reload(); loadAgg(); return; }
      $('fdn').textContent = z.error ? 'Lỗi: ' + z.error : z.skip ? 'Không phải giao dịch' + (z.why ? ' (' + z.why + ')' : '') : 'Vẫn chưa đọc được' + (r.ai ? '' : ' — máy chủ chưa có AI_API_KEY');
    } catch (err) {
      if (/không còn trong danh sách/.test(err.message)) { toast('Tin này đã được xử lý xong', 'info'); closeTx(); dropFail(x.id); loadFails(); reload(); loadAgg(); return; }
      if (err.message != '401') $('fdn').textContent = 'Thử lại thất bại: ' + err.message;
    }
    btn.disabled = false; btn.innerHTML = ic('refresh') + 'Thử đọc lại';
  };
}
const post = (body) => api('/api/fails', { method: 'POST', body: JSON.stringify(body) });
let retryAllBusy = false;
function wireFails() {
  $('t_fail').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; failKind = b.dataset.k; $('fail_msg').textContent = ''; loadFails(); };
  $('t_failb').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; failBank = b.dataset.b || ''; $('fail_msg').textContent = ''; drawFailTiles(); loadFails(); };
  $('faillist').onkeydown = (e) => { if ((e.key == 'Enter' || e.key == ' ') && e.target.classList?.contains('fail')) { e.preventDefault(); e.target.click(); } };
  $('faillist').onclick = async (e) => {
    const btn = e.target.closest('button[data-a]');
    if (!btn) { const c = e.target.closest('.fail'); const x = c && failRows.find((r) => Number(r.id) == Number(c.dataset.id)); if (x) openFail(x); return; }
    const card = btn.closest('.fail'), id = Number(card.dataset.id), a = btn.dataset.a, x = failRows.find((r) => Number(r.id) == id);
    if (a == 'copy') return copyText(x.raw);
    if (a == 'del') {
      if (!(await ask({ title: 'Xóa tin này?', body: 'Không hoàn tác được.', ok: 'Xóa', danger: true }))) return;
      btn.disabled = true;
      try { await post({ action: 'delete', id }); cache.drop(); dropFail(id); toast('Đã xóa'); } catch (err) { if (err.message != '401') toast('Xóa thất bại: ' + err.message, 'err'); btn.disabled = false; }
      return;
    }
    if (retryAllBusy) return toast('Đang đọc lại tất cả, vui lòng chờ', 'info');
    btn.disabled = true; btn.textContent = 'Đang đọc…';
    try {
      const r = await post({ action: 'retry', id }), z = r.results[0] || {};
      cache.drop();
      if (z.ok) { toast(`Đã đọc: ${z.dir == 'in' ? '+' : '−'}${money(z.amount)} · ${z.bank}`); dropFail(id); reload(); loadAgg(); }
      else { card.querySelector('.fnote').textContent = z.error ? 'Lỗi: ' + z.error : z.skip ? 'Không phải giao dịch' + (z.why ? ' (' + z.why + ')' : '') : 'Vẫn chưa đọc được' + (r.ai ? '' : ' — máy chủ chưa có AI_API_KEY'); btn.disabled = false; btn.textContent = 'Thử đọc lại'; }
    } catch (err) {
      if (/không còn trong danh sách/.test(err.message)) { toast('Tin này đã được xử lý xong', 'info'); dropFail(id); loadFails(); reload(); loadAgg(); return; }
      if (err.message != '401') toast('Thử lại thất bại: ' + err.message, 'err'); btn.disabled = false; btn.textContent = 'Thử đọc lại';
    }
  };
  $('fail_all').onclick = async () => {
    if (retryAllBusy) return; retryAllBusy = true;
    $('fail_all').disabled = $('fail_clear').disabled = true; let after = 0, ok = 0, bad = 0;
    try {
      for (let i = 0; i < 100; i++) {
        $('fail_msg').textContent = `Đang đọc lại… đã được ${ok}`;
        const prev = after, r = await post({ action: 'retry', all: true, after, kind: failKind, bank: failBank }); ok += r.saved; bad += r.failed; after = r.next; if (!r.more || !r.results?.length || after <= prev) break;
      }
      $('fail_msg').textContent = `Đọc lại được ${ok} tin, vẫn lỗi ${bad} tin`;
    } catch (err) { if (err.message != '401') toast(err.message, 'err'); }
    finally { retryAllBusy = false; cache.drop(); }
    await loadFails(); if (ok) { reload(); loadAgg(); }
  };
  $('fail_clear').onclick = () => doPurge({ what: 'fail', kind: failKind, bank: failBank }, (n) => ({ title: `Xóa ${f(n)} thông báo${failBank ? ' của ' + failBank : ''}?`, body: 'Không hoàn tác được.', ok: 'Xóa', danger: true }), 'thông báo');
}

const CSV_H = ['ID', 'Thời gian', 'Ngân hàng', 'Chiều', 'Số tiền', 'Số dư', 'Tài khoản', 'Nội dung'];
const csvCell = (v) => { const x = String(v ?? ''); return /[",\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
function downloadCsv(all) {
  if (!all.length) return toast('Không có giao dịch để xuất', 'info');
  const lines = [CSV_H.join(',')].concat(all.map((t) => [t.id, new Date(t.created_at).toLocaleString('sv-SE', { timeZone: VN }), t.bank, t.dir == 'in' ? 'Thu' : 'Chi', t.amount, t.balance, t.account, t.content].map(csvCell).join(',')));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `giao-dich-${iso(new Date())}.csv`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(`Đã xuất ${f(all.length)} giao dịch`);
}
async function exportCsv() {
  const b = $('csv'); b.disabled = true;
  try {
    const all = []; let off = 0;
    for (let i = 0; i < 100; i++) {
      const d = await txApi(String(qs(off, 500)));
      all.push(...d.rows); off += d.rows.length;
      if (!d.has_more || !d.rows.length) break;
    }
    downloadCsv(all);
  } catch (e) { if (e.message != '401') toast('Xuất CSV thất bại: ' + e.message, 'err'); }
  finally { b.disabled = false; }
}
function applyTheme() {
  const dark = P.theme != 'light';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=color-scheme]')?.setAttribute('content', dark ? 'dark' : 'light');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#121a2e' : '#f2f4fb');
}
function toggleTheme() { P.theme = P.theme == 'light' ? 'dark' : 'light'; savePrefs(); applyTheme(); applyPrefs(); toast(P.theme == 'light' ? 'Đã chuyển sang giao diện sáng' : 'Đã chuyển sang giao diện tối', 'info'); }
function togglePriv() {
  P.priv = !P.priv; applyPrefs();
  toast(P.priv ? 'Đã ẩn số dư' : 'Đã hiện số dư', 'info');
}
function showKeys() {
  const w = $('dlg');
  w.innerHTML = `<div class="dlg-card" role="dialog" aria-modal="true"><h3>Phím tắt</h3><dl class="keys"><dt><kbd>/</kbd></dt><dd>Tìm giao dịch</dd><dt><kbd>S</kbd></dt><dd>Hiện / ẩn số dư</dd><dt><kbd>R</kbd></dt><dd>Tải lại dữ liệu</dd><dt><kbd>1–7</kbd></dt><dd>Mở mục trong menu</dd><dt><kbd>A</kbd> <kbd>D</kbd> <kbd>Y</kbd> <kbd>W</kbd> <kbd>L</kbd> <kbd>M</kbd></dt><dd>Tất cả · Hôm nay · Hôm qua · 7 ngày · 30 ngày · Tháng này</dd><dt><kbd>[</kbd> <kbd>]</kbd></dt><dd>Khoảng thời gian trước / sau</dd><dt><kbd>I</kbd> <kbd>O</kbd></dt><dd>Lọc tiền vào / tiền ra (bấm lại để bỏ)</dd><dt><kbd>B</kbd></dt><dd>Chọn ngân hàng</dd><dt><kbd>V</kbd></dt><dd>Bật / tắt âm thanh nút</dd><dt><kbd>U</kbd></dt><dd>Chỉ hiện giao dịch chưa ghi thu chi</dd><dt><kbd>T</kbd></dt><dd>Đổi giao diện sáng / tối</dd><dt>Shift + nhấp · giữ</dt><dd>Chọn nhiều giao dịch</dd><dt><kbd>Ctrl</kbd> + <kbd>?</kbd></dt><dd>Mở danh sách phím tắt</dd><dt><kbd>Esc</kbd></dt><dd>Đóng cửa sổ</dd></dl><div class="row end"><button class="btn pri" id="dlg_ok">Đã hiểu</button></div></div>`;
  w.classList.add('on'); $('dlg_ok').onclick = () => closeDlg(false); $('dlg_ok').focus();
}
function refreshAll() {
  const b = $('refresh'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
  (LDB.ready ? syncLocal().catch(() => {}) : Promise.resolve()).then(reload); loadAgg(); if (tabNow == 'fail') loadFails();
}

function wireSettings() {
  $('set').addEventListener('input', (e) => {
    const el = e.target;
    if (!C) return;
    if (el.id == 'tpl') { setC('template', el.value); clearTimeout(wireSettings.pt); wireSettings.pt = setTimeout(preview, 300); }
  });
  $('set').addEventListener('click', (e) => {
    if (!C) return;
    const sw = e.target.closest('.swrow');
    if (sw) { const k = sw.dataset.k; C[k] = !C[k]; sw.classList.toggle('on', C[k]); sw.setAttribute('aria-checked', C[k]); drawSetTabs(); return; }
    const t = e.target.closest('#t_show .tile');
    if (t) { C.show[t.dataset.k] = !C.show[t.dataset.k]; drawShow(); drawSetTabs(); preview(); return; }
  });
  $('vars').innerHTML = VARS.map((v) => `<button data-v="${v}">{${v}}</button>`).join('');
  $('vars').onclick = (e) => {
    const v = e.target.dataset.v; if (!v || !C) return;
    const t = $('tpl'), a = t.selectionStart;
    t.value = t.value.slice(0, a) + '{' + v + '}' + t.value.slice(t.selectionEnd); t.focus(); t.selectionStart = t.selectionEnd = a + v.length + 2;
    setC('template', t.value); preview();
  };
  $('tplreset').onclick = () => { if (!C) return; $('tpl').value = DEF_TPL; setC('template', DEF_TPL); preview(); };
  $('save').onclick = saveCfg;
  $('revert').onclick = () => { if (!C0) return; C = clone(C0); paint(); toast('Đã hoàn tác thay đổi', 'info'); };
  $('test').onclick = () => testTg($('test'));
  $('test_s').onclick = () => testTg($('test_s'));
  $('tg_check').onclick = () => tgBusy($('tg_check'), async () => {
    const d = await api('/api/notify-test', { method: 'POST', body: JSON.stringify({ debug: true }) });
    if (!d.has_token) return ['Máy chủ chưa có TELEGRAM_BOT_TOKEN', 'err'];
    if (d.bot?.error) return ['Bot lỗi: ' + d.bot.error, 'err'];
    return [`Bot @${d.bot?.username} · sẽ gửi tới ${(d.will_send_to || []).length} chat`, 'ok'];
  });
  $('tg_setup').onclick = () => tgBusy($('tg_setup'), async () => {
    const r = await api('/api/tg-setup', { method: 'POST' });
    return r.ok ? ['Đã cài menu bot (/menu /homnay /tuan)', 'ok'] : [r.error || r.webhook?.description || r.commands?.description || 'Cài menu thất bại', 'err'];
  });
}

function wire() {
  wireStore(); wireFails(); wireSettings();
  ddBank = Dd($('dd_bank'), { items: [{ v: '', t: 'Mọi ngân hàng' }], value: '', onChange: (v) => { S.bank = v; reload(); } });
  const today = () => iso(new Date());
  dpFrom = DatePick($('dp_from'), { max: today, ph: 'Từ ngày', onChange: (v) => { S.range = -1; S.from = v; S.to = dpTo.get(); reload(); } });
  dpTo = DatePick($('dp_to'), { max: today, ph: 'Đến ngày', onChange: (v) => { S.range = -1; S.to = v; S.from = dpFrom.get(); reload(); } });
  $('csv').onclick = exportCsv;
  $('menu').onclick = () => document.body.classList.toggle('navopen');
  $('nvmask').onclick = () => document.body.classList.remove('navopen');
  $('refresh').onclick = refreshAll;
  $('kbd').onclick = showKeys;
  $('nav').onclick = (e) => {
    const b = e.target.closest('.nv'); if (!b) return;
    if (b.dataset.b !== undefined) { document.body.classList.remove('navopen'); S.bank = b.dataset.b; ddBank.set(S.bank); tab('tx'); return void reload(); }
    if (b.dataset.logged !== undefined) { document.body.classList.remove('navopen'); S.logged = S.logged ? '' : 'no'; S.dir = ''; S.bank = ''; ddBank.set(''); tab('tx'); return void reload(); }
    if (b.dataset.dir !== undefined) { document.body.classList.remove('navopen'); S.logged = ''; S.dir = b.dataset.dir; if (!S.dir) { S.bank = ''; ddBank.set(''); } tab('tx'); return void reload(); }
    if (b.dataset.tab) { document.body.classList.remove('navopen'); return tab(b.dataset.tab); }
    if (b.dataset.set) { document.body.classList.remove('navopen'); P.sset = b.dataset.set; tab('set'); }
  };
  $('cspan').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; P.cspan = +b.dataset.n; savePrefs(); renderChart(); };
  $('bk').onclick = (e) => { const b = e.target.closest('.bkr'); if (!b) return; S.bank = b.dataset.b; ddBank.set(S.bank); reload(); };
  $('lg').onclick = login;
  $('un').onkeydown = (e) => { if (e.key == 'Enter') $('pw').focus(); };
  $('pw').onkeydown = (e) => { if (e.key == 'Enter') login(); };
  $('logout').onclick = logout;
  $('notif').onclick = toggleNotif;
  $('install').onclick = installApp;
  $('snd').onclick = toggleClick;
  $('theme').onclick = toggleTheme;
  $('bell').onclick = async () => {
    if (!(await ask({ title: P.sound ? 'Tắt chuông?' : 'Bật chuông?', body: P.sound ? 'Giao dịch mới sẽ không phát tiếng.' : 'Phát tiếng chuông khi có giao dịch mới.', ok: P.sound ? 'Tắt' : 'Bật' }))) return;
    P.sound = !P.sound; savePrefs(); applyPrefs(); toast(P.sound ? 'Đã bật chuông khi có giao dịch mới' : 'Đã tắt chuông', 'info'); if (P.sound) beep(); };
  $('t_range').onclick = (e) => { const b = e.target.closest('.tile'); if (!b) return; S.range = +b.dataset.v; S.from = S.to = ''; dpFrom.set(''); dpTo.set(''); P.range = S.range; savePrefs(); reload(); };
  $('t_dir').onclick = (e) => { const b = e.target.closest('.tile'); if (!b) return; S.dir = b.dataset.v; reload(); };
  let qt; $('q').oninput = () => { clearTimeout(qt); qt = setTimeout(reload, 300); };
  let lp = 0, lpFired = false, lpX = 0, lpY = 0;
  const lpStop = () => { clearTimeout(lp); lp = 0; };
  $('list').addEventListener('pointerdown', (e) => {
    if (e.button > 0 || e.target.closest('.chk')) return;
    const el = e.target.closest('.tx'); if (!el) return;
    lpFired = false; lpX = e.clientX; lpY = e.clientY; lpStop();
    lp = setTimeout(() => { lp = 0; lpFired = true; toggleSel(+el.dataset.i); navigator.vibrate?.(15); }, 480);
  });
  $('list').addEventListener('pointermove', (e) => { if (lp && Math.hypot(e.clientX - lpX, e.clientY - lpY) > 10) lpStop(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => $('list').addEventListener(ev, lpStop));
  $('list').addEventListener('contextmenu', (e) => { if (lpFired || SEL.size) e.preventDefault(); });
  $('list').onclick = (e) => {
    if (lpFired) { lpFired = false; return; }
    const c = e.target.closest('.chk');
    if (c) return void setLogged(Number(c.dataset.lg));
    const el = e.target.closest('.tx'); if (!el) return;
    const i = +el.dataset.i;
    if (e.shiftKey || e.ctrlKey || e.metaKey || SEL.size) { e.preventDefault(); return void toggleSel(i, e.shiftKey); }
    openTx(rows[i]);
  };
  $('list').onkeydown = (e) => {
    if (!e.target.classList.contains('tx')) return;
    if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); if (SEL.size || e.shiftKey) toggleSel(+e.target.dataset.i); else openTx(rows[+e.target.dataset.i]); }
  };
  $('sel_x').onclick = clearSel;
  $('sel_all').onclick = () => { rows.forEach((t) => SEL.add(Number(t.id))); drawSel(); };
  $('sel_on').onclick = () => bulkLog(true);
  $('sel_off').onclick = () => bulkLog(false);
  $('sel_csv').onclick = () => downloadCsv(selRows());
  $('sel_del').onclick = bulkDel;
  $('more').onclick = async () => { $('more').disabled = true; try { await fetchPage(true); } finally { $('more').disabled = false; } };
  $('ov').onclick = closeTx;
  document.addEventListener('keydown', (e) => {
    if (e.key == 'Escape') { if ($('dlg').classList.contains('on')) closeDlg(false); else if (document.body.classList.contains('navopen')) document.body.classList.remove('navopen'); else if ($('dr').classList.contains('on')) closeTx(); else if (SEL.size) clearSel(); }
    if (e.key == 'Enter' && dlgRes) { const ok = $('dlg_ok'); if (ok && !ok.disabled && document.activeElement?.id == 'dlg_in') ok.click(); }
  });
}

document.addEventListener('keydown', (e) => {
  if (authed && (e.ctrlKey || e.metaKey) && !e.altKey && (e.key == '?' || (e.key == '/' && e.shiftKey)) && !$('dlg').classList.contains('on')) { e.preventDefault(); showKeys(); return; }
  if (!authed || e.ctrlKey || e.metaKey || e.altKey || $('dlg').classList.contains('on')) return;
  if (e.target.matches?.('input,textarea,select,[contenteditable]')) return;
  if (e.key == '/') { e.preventDefault(); tab('tx'); setTimeout(() => $('q').focus(), 80); }
  else if (e.key == 's' || e.key == 'S') togglePriv();
  else if (e.key.toLowerCase() == 'u') { if (tabNow != 'tx') tab('tx'); S.logged = S.logged ? '' : 'no'; S.dir = ''; S.bank = ''; ddBank.set(''); reload(); }
  else if (e.key.toLowerCase() == 't') toggleTheme();
  else if (e.key.toLowerCase() == 'v') toggleClick();
  else if (e.key.toLowerCase() in RKEY) { const i = RKEY[e.key.toLowerCase()]; if (tabNow != 'tx') tab('tx'); S.range = i; S.from = S.to = ''; dpFrom.set(''); dpTo.set(''); P.range = i; savePrefs(); reload(); }
  else if (e.key == ']' || e.key == '[') { if (tabNow != 'tx') tab('tx'); const n = RLAB.length, i = ((S.range < 0 ? 0 : S.range) + (e.key == ']' ? 1 : n - 1)) % n; S.range = i; S.from = S.to = ''; dpFrom.set(''); dpTo.set(''); P.range = i; savePrefs(); reload(); }
  else if (e.key.toLowerCase() == 'i' || e.key.toLowerCase() == 'o') { const d = e.key.toLowerCase() == 'i' ? 'in' : 'out'; if (tabNow != 'tx') tab('tx'); S.dir = S.dir == d ? '' : d; reload(); }
  else if (e.key.toLowerCase() == 'b') { if (tabNow != 'tx') tab('tx'); e.preventDefault(); $('dd_bank').querySelector('.dd-b')?.click(); }
  else if (e.key == 'r' || e.key == 'R') refreshAll();
  else if (/^[1-7]$/.test(e.key)) [...document.querySelectorAll('#nav .nv')].find((b) => b.querySelector('kbd')?.textContent == e.key.toUpperCase())?.click();
  else if (e.key == '?') showKeys();
});

function start() {
  S.range = RANGES[P.range] ? P.range : 0; S.bank = ''; S.dir = ''; S.logged = ''; ddBank.set('');
  S.from = S.to = ''; dpFrom.set(''); dpTo.set(''); syncUI();
  seen = null; day = '';
  const a = cache.get('agg'); if (a) { aggRows = a; aggOk = true; drawMonth(); }
  loadBanks(); reload().then(connect); loadAgg(); localInit();
}

applyTheme(); applyPrefs(); wire();
try { $('un').value = localStorage.getItem('bn_user') || ''; } catch {}
const showLoginScreen = () => { unveil(); $('app').classList.add('hide'); $('login').classList.remove('hide'); };
async function boot(n = 0) {
  if (!n) {
    const last = lastAuth(), idle = Date.now() - last;
    if (cache.fresh() || (last && idle < SESS)) return enter();
    if (last) { cache.clear(); $('lgerr').textContent = ''; return showLoginScreen(); }
  }
  if (!n) { $('login').classList.add('hide'); $('app').classList.add('hide'); }
  try {
    const r = await fetch('/api/state');
    if (r.status == 401) { cache.clear(); $('lgerr').textContent = ''; return showLoginScreen(); }
    if (r.ok) { $('lgerr').textContent = ''; return enter(); }
    const j = await r.json().catch(() => ({})); console.error('[BN] /api/state → HTTP ' + r.status, j);
    throw new Error(j.error || httpMsg(r.status));
  } catch (e) {
    if (n < 5) { if (n >= 1) { showLoginScreen(); $('lgerr').textContent = 'Máy chủ đang bận, đang thử lại… (' + n + '/5)'; } return void setTimeout(() => boot(n + 1), 1200 * (n + 1)); }
    logC('khởi động: không kết nối được máy chủ', e); showLoginScreen();
    $('lgerr').textContent = 'Lỗi máy chủ: ' + (e.message || 'không kết nối được') + ' — tải lại trang để thử lại.';
  }
}
boot();
