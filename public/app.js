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
const paintSwap = (fn) => { if (vtNext) { vtNext = false; swap(fn, 'list'); } else fn(); };

const IC = {
  in: '<path d="M17 7 7 17M17 17H7V7"/>', out: '<path d="M7 17 17 7M7 7h10v10"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M17.9 17.9A10 10 0 0 1 12 19C5.5 19 2 12 2 12a18 18 0 0 1 5.1-5.9M9.9 5.1A9 9 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22M14.1 14.1a3 3 0 1 1-4.2-4.2"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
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

const P = { priv: false, sound: false, notif: false, range: 0, sset: 'tg', cspan: 7 };
try { Object.assign(P, JSON.parse(localStorage.getItem('bn_prefs3') || '{}')); } catch {}
P.priv = true;
const savePrefs = () => { try { localStorage.setItem('bn_prefs3', JSON.stringify({ ...P, priv: true })); } catch {} };

const BANK_HUES = [210, 270, 30, 185, 310, 48, 240, 15];
const bcol = (s) => { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return `hsl(${BANK_HUES[h % BANK_HUES.length]} 62% 52%)`; };

let BANKS = [], LMAP = {};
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
    if (list.length) { cache.set('logos2', { at: Date.now(), list, map: j.map || {} }); useLogos(list, j.map); }
  } catch (e) { if (e.message != '401') logC('logo ngân hàng', e); }
}
document.addEventListener('error', (e) => {
  const im = e.target;
  if (!im || im.tagName != 'IMG') return;
  badLogos.add(im.getAttribute('src')); logoCache.clear();
  const p = im.parentNode; if (p?.classList.contains('bl2')) p.remove(); else im.remove();
  clearTimeout(window.__nvt); window.__nvt = setTimeout(() => { if (typeof drawNav == 'function') drawNav(); }, 60);
}, true);
const miniLogo = (bank) => { const lg = logoOf(bank); return lg ? `<span class="bl2"><img src="${esc(lg)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span>` : ''; };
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
  try { await api('/api/mark', { method: 'POST', body: JSON.stringify({ id, logged: t.logged }) }); cache.mark(id, t.logged); }
  catch (e) { t.logged = was; if (fb && fb !== t) fb.logged = was; syncLogged(t); if (e.message != '401') toast('Không lưu được: ' + e.message, 'err'); }
}

async function copyText(s) {
  try { await navigator.clipboard.writeText(s); toast('Đã sao chép'); } catch { toast('Không sao chép được', 'err'); }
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

const PAGE = 50;
let authed = false, tabNow = 'tx', rows = [], gen = 0, hasMore = false, maxId = 0, cfgLoaded = false, newSet = new Set(), seq = 0, banksSeen = '', seen = null, failKind = '', aggRows = [];
const S = { range: 0, bank: '', dir: '', from: '', to: '' };
try { localStorage.removeItem('pw'); } catch {}

const CKEY = 'bn_cache1', CTTL = 12 * 3600e3;
let CA = {}, caTimer;
try { CA = JSON.parse(localStorage.getItem(CKEY) || '{}'); } catch {}
const caWrite = () => { clearTimeout(caTimer); caTimer = setTimeout(() => { try { localStorage.setItem(CKEY, JSON.stringify(CA)); } catch {} }, 200); };
const cache = {
  get: (k) => CA.d?.[k],
  set(k, v) {
    if (!authed) return;
    CA.d = CA.d || {}; delete CA.d[k]; CA.d[k] = v; CA.at = Date.now();
    Object.keys(CA.d).filter((x) => x.startsWith('tx:')).slice(0, -8).forEach((x) => delete CA.d[x]);
    caWrite();
  },
  touch() { if (authed && CA.d) { CA.at = Date.now(); caWrite(); } },
  mark(id, logged) { Object.entries(CA.d || {}).forEach(([k, v]) => { if (k.startsWith('tx:')) v.rows.forEach((t) => { if (Number(t.id) == id) t.logged = logged; }); }); caWrite(); },
  drop() { if (CA.d) { CA.d = {}; caWrite(); } },
  clear() { clearTimeout(caTimer); CA = {}; try { localStorage.removeItem(CKEY); } catch {} },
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
const unveil = () => document.getElementById('bootcss')?.remove();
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
function enter() { unveil(); authed = true; $('login').classList.add('hide'); $('app').classList.remove('hide'); start(); }

function setAct(id, icon, label, on) {
  const b = $(id); b.classList.toggle('on', !!on);
  b.firstElementChild.innerHTML = ic(icon); b.lastElementChild.textContent = label;
  b.setAttribute('aria-label', label); b.title = label;
}
function applyPrefs() {
  document.body.classList.toggle('priv', !!P.priv);
  setAct('bell', P.sound ? 'bell' : 'bell-off', P.sound ? 'Chuông bật' : 'Chuông tắt', P.sound);
  const np = canNotif ? Notification.permission : 'denied';
  setAct('notif', 'radio', np == 'denied' ? 'Thông báo bị chặn' : notifOn() ? 'Thông báo bật' : 'Thông báo tắt', notifOn());
  setAct('install', 'download', 'Cài ứng dụng', false);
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
const RLAB = ['Tất cả', 'Hôm nay', 'Hôm qua', '7 ngày', '30 ngày', 'Tháng này'];
const RDESC = ['Tất cả thời gian', 'Hôm nay', 'Hôm qua', '7 ngày qua', '30 ngày qua', 'Tháng này'];
const DIRS = [['', 'Tất cả', 'list'], ['in', 'Tiền vào', 'in'], ['out', 'Tiền ra', 'out']];
const rangeNow = () => { if (S.range >= 0) return RANGES[S.range](); let a = S.from || '', b = S.to || (S.from ? iso(new Date()) : ''); if (a && b && a > b) [a, b] = [b, a]; return [a, b]; };
const qs = (o, lim) => { const [from, to] = rangeNow(); return new URLSearchParams({ q: $('q').value, dir: S.dir, bank: S.bank, from, to, limit: lim || PAGE, offset: o }); };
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
  document.querySelectorAll('.nv[data-dir]').forEach((b) => b.classList.toggle('on', onTx && !S.bank && b.dataset.dir == S.dir));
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
  const [a, b] = rangeNow();
  parts.push(S.range >= 0 ? RDESC[S.range] : (a ? vd(a) : '…') + ' → ' + (b ? vd(b) : '…'));
  $('txsub').textContent = parts.join(' · ');
}
function drawFilters() {
  const tr = $('t_range'), td = $('t_dir');
  if (tr.children.length != RLAB.length) tr.innerHTML = RLAB.map((l, i) => `<button class="tile" data-v="${i}">${l}</button>`).join('');
  [...tr.children].forEach((b, i) => b.classList.toggle('on', S.range == i));
  if (td.children.length != DIRS.length) td.innerHTML = DIRS.map(([v, l, c]) => `<button class="tile ${v}" data-v="${v}">${ic(c)}${l}</button>`).join('');
  [...td.children].forEach((b, i) => b.classList.toggle('on', S.dir == DIRS[i][0]));
}
const syncUI = () => { drawFilters(); drawNav(); drawSub(); };
function drawFound(d) {
  const x = d.found, box = $('found');
  if (!x) { box.classList.add('hide'); return; }
  const net = Number(x.i) - Number(x.o), u = d.understood || [];
  box.classList.remove('hide');
  box.innerHTML = `<span class="chip">${f(x.n)} giao dịch</span><span class="chip in sens">Vào ${f(x.i)}đ</span><span class="chip out sens">Ra ${f(x.o)}đ</span><span class="chip sens">Chênh lệch ${net < 0 ? '−' : '+'}${f(Math.abs(net))}đ</span>` +
    (u.length ? `<span class="chip q">Hiểu là: ${u.map((l) => `<b>${esc(l)}</b>`).join(' · ')}</span>` : '');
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
    html += `<div class="tx${newSet.has(t.id) ? ' new' : ''}" data-i="${i}" tabindex="0" role="group" aria-label="${esc(t.bank)}, ${inn ? 'tiền vào' : 'tiền ra'}, nhấn Enter để xem chi tiết"><span class="av"><span class="avf">${ic('bank')}</span>${lg ? `<span class="bl2 avl"><img src="${esc(lg)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span>` : ''}<i class="avb ${t.dir}">${ic(t.dir)}</i></span>
      <div><div class="t"><span class="bn">${esc(t.bank)}</span>${bad ? `<span class="st ${cls}" title="${esc(tip)}">${ic(icn)}${esc(lab)}</span>` : ''}</div><div class="s">${esc(t.content || '—')}</div></div>
      <div class="amt ${t.dir}"><span class="sens">${inn ? '+' : '−'}${f(t.amount)}</span><small>${timeOf(d)}${t.balance != null ? '<span class="bal"> · Dư ' + f(t.balance) + '</span>' : ''}</small></div>${chk(t)}</div>`;
  });
  setHtml($('list'), html + '</div></div>');
}
let lastStats = null;
function stats(s) {
  lastStats = s;
  $('si').textContent = '+' + f(s.in_today); $('si2').textContent = (s.n_in_today ?? 0) + ' giao dịch';
  $('so').textContent = '−' + f(s.out_today); $('so2').textContent = (s.n_out_today ?? 0) + ' giao dịch';
  setFailBadge(s.n_fail);
  drawHero();
}
function drawHero() {
  const s = lastStats; if (!s) return;
  const d = Number(s.in_today) - Number(s.out_today), sg = (n) => (n < 0 ? '−' : '+');
  $('net').textContent = sg(d) + f(Math.abs(d)); $('net').className = 'sv sens ' + (d < 0 ? 'neg' : d > 0 ? 'pos' : '');
  if (!aggOk) { $('net2').textContent = 'Vào − Ra'; $('spark').innerHTML = ''; return; }
  const days = []; for (let i = 6; i >= 0; i--) days.push(ago(i));
  const net = Object.fromEntries(days.map((x) => [x, 0]));
  aggRows.forEach((r) => { if (r.d in net) net[r.d] += (r.dir == 'in' ? 1 : -1) * Number(r.amt); });
  net[days[6]] = d;
  const y = net[days[5]], dl = d - y;
  $('net2').innerHTML = dl == 0 ? 'Bằng hôm qua' : `<span class="dl ${dl > 0 ? 'up' : 'down'} sens">${dl > 0 ? '▲' : '▼'} ${short(Math.abs(dl))}</span> so với hôm qua`;
  const v = days.map((x) => net[x]), lo = Math.min(...v, 0), hi = Math.max(...v, 0), rg = hi - lo || 1, Y = (n) => 27 - (n - lo) / rg * 24;
  const pts = v.map((n, i) => [(i * 100 / 6).toFixed(1), Y(n).toFixed(1)]), line = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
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
    hasMore = d.has_more; if (d.day == iso(new Date())) stats(d.stats); drawBanks(d.banks); setEnv(d);
    $('more').classList.toggle('hide', !hasMore); drawFound(d); draw();
  });
}
const keepTx = (key, d) => cache.set(key, { ...d, day: iso(new Date()) });
async function reload() {
  gen++; vtNext = true; $('more').classList.add('hide'); syncUI(); renderChart();
  const c = cache.get('tx:' + qs(0));
  if (c) { rows = c.rows.slice(); paintTx(c); }
  await fetchPage(false);
}

let aggOk = false;
async function loadAgg() {
  try { aggRows = (await api('/api/transactions?agg=1&from=' + ago(31))).rows || []; aggOk = true; cache.set('agg', aggRows); renderChart(); drawMonth(); }
  catch (e) { if (e.message != '401') logC('loadAgg', e); }
}
function drawMonth() {
  const m0 = ago(0).slice(0, 8) + '01'; let n = 0, i = 0, o = 0;
  aggRows.forEach((r) => { if (r.d >= m0) { n += Number(r.n); if (r.dir == 'in') i += Number(r.amt); else o += Number(r.amt); } });
  $('mo').textContent = aggOk ? f(n) + ' giao dịch' : '–';
  $('mo2').textContent = aggOk ? `Vào ${short(i)} · Ra ${short(o)}` : '';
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
  const ok = !!d.env?.telegram, p = $('tgenv');
  p.textContent = ok ? 'Bot sẵn sàng' : 'Thiếu bot token'; p.className = 'pill ' + (ok ? 'ok' : 'warn');
}
async function fetchPage(append) {
  if (!rows.length && !append) setHtml($('list'), '<div class="skel"></div><div class="skel"></div><div class="skel"></div>');
  try {
    const g = gen, my = append ? seq : ++seq, q = qs(append ? rows.length : 0), d = await api('/api/transactions?' + q); if (append ? g !== gen : my !== seq) return;
    if (!append) keepTx('tx:' + q, d);
    if (append) { const have = new Set(rows.map((x) => x.id)); rows = rows.concat(d.rows.filter((x) => !have.has(x.id))); } else rows = d.rows;
    const paint = () => { hasMore = d.has_more; stats(d.stats); drawBanks(d.banks); setEnv(d); $('more').classList.toggle('hide', !hasMore); drawFound(d); draw(); };
    if (append) paint(); else paintSwap(paint);
  } catch (e) {
    if (e.message != '401') {
      toast('Không tải được dữ liệu: ' + e.message, 'err');
      if (!rows.length) { setHtml($('list'), `<div class="empty">Không tải được dữ liệu<br><small>${esc(e.message)}</small><br><button class="btn sm" id="retry">Thử lại</button></div>`); $('retry').onclick = reload; }
    }
  }
}
async function refreshTop() {
  const my = ++seq, q = qs(0), d = await api('/api/transactions?' + q); if (my !== seq) return;
  keepTx('tx:' + q, d);
  const minId = d.rows.length ? Number(d.rows[d.rows.length - 1].id) : Infinity;
  rows = d.rows.concat(d.has_more ? rows.filter((x) => Number(x.id) < minId) : []);
  hasMore = d.has_more; stats(d.stats); drawBanks(d.banks); $('more').classList.toggle('hide', !hasMore); drawFound(d); draw();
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
  $('dr').innerHTML = `<div class="head"><b>${inn ? 'Tiền vào' : 'Tiền ra'} · #${t.id}</b><button class="ib" id="x" aria-label="Đóng">${ic('x')}</button></div>
  <div class="big amt ${t.dir}"><span class="sens">${inn ? '+' : '−'}${f(t.amount)}</span> <small>VND</small></div>
  <div class="kv"><span>Ngân hàng</span><b class="bnk">${logoOf(t.bank) ? `<img class="bl" src="${esc(logoOf(t.bank))}" alt="" referrerpolicy="no-referrer">` : ''}${esc(t.bank)}</b><span>Thời gian</span><b>${new Date(t.created_at).toLocaleString('vi-VN', { timeZone: VN })}</b>
  <span class="${t.balance == null ? '' : 'bal'}">Số dư sau GD</span><b class="${t.balance == null ? '' : 'bal'}">${t.balance == null ? '—' : f(t.balance) + ' VND'}</b><span>Tài khoản</span><b>${esc(t.account || '—')}</b><span>Thiết bị</span><b>${esc(t.device || '—')}</b>
  <span>Nội dung</span><b class="sens">${esc(t.content || '—')}</b><span>Telegram</span><b>${esc(res(t.tg))}</b></div>
  <button type="button" class="swrow${t.logged ? ' on' : ''}" id="lgtx" data-id="${t.id}" role="switch" aria-checked="${!!t.logged}"><span>Đã ghi thu chi</span><i class="sw"></i></button>
  <small class="lab">Thông báo gốc</small><pre class="sens">${esc(t.raw)}</pre>
  <div class="btns"><button class="btn pri" id="rs">${ic('send')}Gửi lại</button><button class="btn" id="cp">${ic('copy')}Sao chép gốc</button><button class="btn danger" id="del">${ic('trash')}Xóa</button></div>`;
  $('dr').classList.add('on'); $('ov').classList.add('on'); document.body.classList.add('lock');
  $('x').onclick = closeTx; $('x').focus({ preventScroll: true });
  $('lgtx').onclick = () => setLogged(Number(t.id), undefined, t);
  $('cp').onclick = () => copyText(t.raw);
  $('del').onclick = async () => {
    if (!(await ask({ title: `Xóa giao dịch #${t.id}?`, body: `${inn ? '+' : '−'}${money(t.amount)} · ${t.bank}. Không hoàn tác được.`, ok: 'Xóa', danger: true }))) return;
    $('del').disabled = true;
    try { await api('/api/purge', { method: 'POST', body: JSON.stringify({ what: 'tx', id: t.id, confirm: true }) }); cache.drop(); toast('Đã xóa giao dịch #' + t.id); closeTx(); reload(); loadAgg(); }
    catch (e) { toast('Xóa thất bại: ' + e.message, 'err'); $('del').disabled = false; }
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
  tg: ['tg_enabled', 'chat_ids', 'show'],
  tpl: ['template'],
};
const SEC_L = Object.fromEntries(SETTABS.map(([k, l]) => [k, l]));
let C = null, C0 = null;

const norm = (c) => ({
  tg_enabled: c.tg_enabled !== false, chat_ids: (c.chat_ids || []).map(String),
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

const TG = {};
function setC(k, v) { if (!C) return; C[k] = v; drawSetTabs(); }
function drawShow() {
  $('t_show').innerHTML = SHOW.map((k) => `<button class="tile${C?.show[k] ? ' on' : ''}" data-k="${k}">${C?.show[k] ? ic('check') : ''}${SHOW_L[k]}</button>`).join('');
}
function paint() {
  $('tpl').value = C.template;
  document.querySelectorAll('#set .swrow').forEach((el) => { const on = !!C[el.dataset.k]; el.classList.toggle('on', on); el.setAttribute('aria-checked', on); });
  TG.chat_ids.set(C.chat_ids);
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
    const body = cfgBody(), c = await api('/api/settings', { method: 'PUT', body: JSON.stringify(body) });
    const bad = body.chat_ids.length - c.chat_ids.length;
    fillCfg(c); bad > 0 ? toast(`Đã lưu — bỏ ${bad} Chat ID sai định dạng`, 'err') : toast('Đã lưu cài đặt');
  } catch (e) { if (e.message != '401') toast('Lưu thất bại: ' + e.message, 'err'); } finally { $('save').disabled = false; }
}
async function testTg(b) {
  b.disabled = true;
  try {
    if (!cfgLoaded) await loadCfg();
    const g = (await api('/api/notify-test', { method: 'POST', body: JSON.stringify({ override: { chat_ids: C.chat_ids, tg_enabled: C.tg_enabled, template: C.template, show: C.show } }) })).tg || {};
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
    cache.drop(); toast(`Đã xóa ${f(r.deleted)} ${label}`); loadStore(); if (body.what == 'fail') loadFails(); if (body.what == 'tx') { reload(); loadAgg(); }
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

let failRows = [], failTotal = 0;
const FKINDS = [['', 'Tất cả'], ['fail', 'Cần xử lý'], ['skip', 'Không phải GD']];
function drawFailTiles() { $('t_fail').innerHTML = FKINDS.map(([k, l]) => `<button class="tile${failKind == k ? ' on' : ''}" data-k="${k}">${l}</button>`).join(''); }
function setFailBadge(n) { n = Number(n || 0); const b = $('failn'); b.textContent = n > 99 ? '99+' : n; b.classList.toggle('hide', !n); }
const when = (d) => new Date(d).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: VN });
function drawFails() {
  $('fail_all').disabled = $('fail_clear').disabled = !failTotal;
  if (!failRows.length) { $('faillist').innerHTML = '<div class="empty" style="grid-column:1/-1">Không có tin nào ở mục này</div>'; return; }
  $('faillist').innerHTML = failRows.map((x) => `<article class="fail" data-id="${x.id}">
    <div class="fh"><b><i class="dot" style="--bd:${bcol(x.bank)}"></i>${esc(x.bank)}</b><span>${esc(x.device || 'Không rõ thiết bị')} · ${when(x.created_at)}</span></div>
    <pre class="sens">${esc(x.raw)}</pre><div class="why${x.kind == 'fail' ? ' bad' : ''}">${x.kind == 'fail' ? 'Cần xử lý' : 'Không phải giao dịch'}${x.why ? ' · ' + esc(x.why) : ''}</div><div class="fnote"></div>
    <div class="btns"><button class="btn pri sm" data-a="retry">Thử đọc lại</button><button class="btn sm" data-a="copy">Sao chép</button><button class="btn danger sm" data-a="del">Xóa</button></div></article>`).join('')
    + (failTotal > failRows.length ? `<div class="fmsg" style="grid-column:1/-1">Hiển thị ${failRows.length}/${failTotal} tin mới nhất</div>` : '');
}
async function loadFails() {
  drawFailTiles();
  const kind = failKind, key = 'fail:' + kind;
  const show = (d) => { failRows = d.rows; failTotal = d.total; setFailBadge(d.counts.fail); drawFails(); };
  const c = cache.get(key); if (c) show(c);
  try { const d = await api('/api/fails?kind=' + kind); cache.set(key, d); if (kind == failKind) show(d); }
  catch (e) { if (e.message != '401' && !c) $('faillist').innerHTML = `<div class="empty" style="grid-column:1/-1">Không tải được danh sách<br><small>${esc(e.message)}</small></div>`; }
}
function dropFail(id) {
  const x = failRows.find((r) => Number(r.id) == id);
  failRows = failRows.filter((r) => r !== x); failTotal = Math.max(0, failTotal - 1);
  if (x?.kind == 'fail') setFailBadge((parseInt($('failn').textContent) || 1) - 1);
  drawFails();
}
const post = (body) => api('/api/fails', { method: 'POST', body: JSON.stringify(body) });
let retryAllBusy = false;
function wireFails() {
  $('t_fail').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; failKind = b.dataset.k; $('fail_msg').textContent = ''; loadFails(); };
  $('faillist').onclick = async (e) => {
    const btn = e.target.closest('button[data-a]'); if (!btn) return;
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
        const prev = after, r = await post({ action: 'retry', all: true, after, kind: failKind }); ok += r.saved; bad += r.failed; after = r.next; if (!r.more || !r.results?.length || after <= prev) break;
      }
      $('fail_msg').textContent = `Đọc lại được ${ok} tin, vẫn lỗi ${bad} tin`;
    } catch (err) { if (err.message != '401') toast(err.message, 'err'); }
    finally { retryAllBusy = false; cache.drop(); }
    await loadFails(); if (ok) { reload(); loadAgg(); }
  };
  $('fail_clear').onclick = () => doPurge({ what: 'fail', kind: failKind }, (n) => ({ title: `Xóa ${f(n)} tin chưa đọc được?`, body: 'Không hoàn tác được.', ok: 'Xóa', danger: true }), 'tin');
}

const CSV_H = ['ID', 'Thời gian', 'Ngân hàng', 'Chiều', 'Số tiền', 'Số dư', 'Tài khoản', 'Nội dung'];
const csvCell = (v) => { const x = String(v ?? ''); return /[",\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
async function exportCsv() {
  const b = $('csv'); b.disabled = true;
  try {
    const all = []; let off = 0;
    for (let i = 0; i < 100; i++) {
      const d = await api('/api/transactions?' + qs(off, 500));
      all.push(...d.rows); off += d.rows.length;
      if (!d.has_more || !d.rows.length) break;
    }
    if (!all.length) return toast('Không có giao dịch để xuất', 'info');
    const lines = [CSV_H.join(',')].concat(all.map((t) => [t.id, new Date(t.created_at).toLocaleString('sv-SE', { timeZone: VN }), t.bank, t.dir == 'in' ? 'Thu' : 'Chi', t.amount, t.balance, t.account, t.content].map(csvCell).join(',')));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `giao-dich-${iso(new Date())}.csv`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(`Đã xuất ${f(all.length)} giao dịch`);
  } catch (e) { if (e.message != '401') toast('Xuất CSV thất bại: ' + e.message, 'err'); }
  finally { b.disabled = false; }
}
function togglePriv() {
  P.priv = !P.priv; applyPrefs();
  toast(P.priv ? 'Đã ẩn số dư' : 'Đã hiện số dư', 'info');
}
function showKeys() {
  const w = $('dlg');
  w.innerHTML = `<div class="dlg-card" role="dialog" aria-modal="true"><h3>Phím tắt</h3><dl class="keys"><dt><kbd>/</kbd></dt><dd>Tìm giao dịch</dd><dt><kbd>S</kbd></dt><dd>Hiện / ẩn số dư</dd><dt><kbd>R</kbd></dt><dd>Tải lại dữ liệu</dd><dt><kbd>1–7</kbd></dt><dd>Mở mục trong menu</dd><dt><kbd>Ctrl</kbd> + <kbd>?</kbd></dt><dd>Mở danh sách phím tắt</dd><dt><kbd>Esc</kbd></dt><dd>Đóng cửa sổ</dd></dl><div class="row end"><button class="btn pri" id="dlg_ok">Đã hiểu</button></div></div>`;
  w.classList.add('on'); $('dlg_ok').onclick = () => closeDlg(false); $('dlg_ok').focus();
}
function refreshAll() {
  const b = $('refresh'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
  reload(); loadAgg(); if (tabNow == 'fail') loadFails();
}

function wireSettings() {
  TG.chat_ids = Tags($('tg_chat'), { ph: 'Chat ID hoặc @kênh', onChange: (v) => setC('chat_ids', v) });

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
    if (b.dataset.dir !== undefined) { document.body.classList.remove('navopen'); S.dir = b.dataset.dir; if (!S.dir) { S.bank = ''; ddBank.set(''); } tab('tx'); return void reload(); }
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
  $('bell').onclick = async () => {
    if (!(await ask({ title: P.sound ? 'Tắt chuông?' : 'Bật chuông?', body: P.sound ? 'Giao dịch mới sẽ không phát tiếng.' : 'Phát tiếng chuông khi có giao dịch mới.', ok: P.sound ? 'Tắt' : 'Bật' }))) return;
    P.sound = !P.sound; savePrefs(); applyPrefs(); toast(P.sound ? 'Đã bật chuông khi có giao dịch mới' : 'Đã tắt chuông', 'info'); if (P.sound) beep(); };
  $('t_range').onclick = (e) => { const b = e.target.closest('.tile'); if (!b) return; S.range = +b.dataset.v; S.from = S.to = ''; dpFrom.set(''); dpTo.set(''); P.range = S.range; savePrefs(); reload(); };
  $('t_dir').onclick = (e) => { const b = e.target.closest('.tile'); if (!b) return; S.dir = b.dataset.v; reload(); };
  let qt; $('q').oninput = () => { clearTimeout(qt); qt = setTimeout(reload, 300); };
  $('list').onclick = (e) => {
    const c = e.target.closest('.chk');
    if (c) return void setLogged(Number(c.dataset.lg));
    const el = e.target.closest('.tx'); if (el) openTx(rows[+el.dataset.i]);
  };
  $('list').onkeydown = (e) => {
    if ((e.key != 'Enter' && e.key != ' ') || !e.target.classList.contains('tx')) return;
    e.preventDefault(); openTx(rows[+e.target.dataset.i]);
  };
  $('more').onclick = async () => { $('more').disabled = true; try { await fetchPage(true); } finally { $('more').disabled = false; } };
  $('ov').onclick = closeTx;
  document.addEventListener('keydown', (e) => {
    if (e.key == 'Escape') { if ($('dlg').classList.contains('on')) closeDlg(false); else if (document.body.classList.contains('navopen')) document.body.classList.remove('navopen'); else closeTx(); }
    if (e.key == 'Enter' && dlgRes) { const ok = $('dlg_ok'); if (ok && !ok.disabled && document.activeElement?.id == 'dlg_in') ok.click(); }
  });
}

document.addEventListener('keydown', (e) => {
  if (authed && (e.ctrlKey || e.metaKey) && !e.altKey && (e.key == '?' || (e.key == '/' && e.shiftKey)) && !$('dlg').classList.contains('on')) { e.preventDefault(); showKeys(); return; }
  if (!authed || e.ctrlKey || e.metaKey || e.altKey || $('dlg').classList.contains('on')) return;
  if (e.target.matches?.('input,textarea,select,[contenteditable]')) return;
  if (e.key == '/') { e.preventDefault(); tab('tx'); setTimeout(() => $('q').focus(), 80); }
  else if (e.key == 's' || e.key == 'S') togglePriv();
  else if (e.key == 'r' || e.key == 'R') refreshAll();
  else if (/^[1-7]$/.test(e.key)) [...document.querySelectorAll('#nav .nv')].find((b) => b.querySelector('kbd')?.textContent == e.key.toUpperCase())?.click();
  else if (e.key == '?') showKeys();
});

function start() {
  S.range = RANGES[P.range] ? P.range : 0; S.bank = ''; S.dir = ''; ddBank.set('');
  S.from = S.to = ''; dpFrom.set(''); dpTo.set(''); syncUI();
  seen = null; day = '';
  const a = cache.get('agg'); if (a) { aggRows = a; aggOk = true; drawMonth(); }
  loadBanks(); reload().then(connect); loadAgg();
}

applyPrefs(); wire();
try { $('un').value = localStorage.getItem('bn_user') || ''; } catch {}
const showLoginScreen = () => { unveil(); $('app').classList.add('hide'); $('login').classList.remove('hide'); };
async function boot(n = 0) {
  if (!n && cache.fresh()) return enter();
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
