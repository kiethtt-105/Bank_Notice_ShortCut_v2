import { sql, bankTag, fmt } from './core.js';

export const TZ = 'Asia/Ho_Chi_Minh';
export const strip = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const key = (s) => strip(s).replace(/[^a-z0-9]/g, '');

export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date());
const utc = (iso) => new Date(iso + 'T00:00:00Z');
const out = (d) => d.toISOString().slice(0, 10);
export const addDays = (iso, n) => { const d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return out(d); };
const dm = (iso) => iso.slice(8) + '/' + iso.slice(5, 7);

export function range(code) {
  const t = today(), y = +t.slice(0, 4), m = +t.slice(5, 7), dow = (utc(t).getUTCDay() + 6) % 7;
  const month = (yy, mm) => [out(new Date(Date.UTC(yy, mm - 1, 1))), out(new Date(Date.UTC(yy, mm, 0)))];
  switch (code) {
    case 'd': return { from: t, to: t, label: 'Hôm nay' };
    case 'y': return { from: addDays(t, -1), to: addDays(t, -1), label: 'Hôm qua' };
    case 'w': return { from: addDays(t, -6), to: t, label: '7 ngày' };
    case 'tw': return { from: addDays(t, -dow), to: t, label: 'Tuần này' };
    case 'lw': return { from: addDays(t, -dow - 7), to: addDays(t, -dow - 1), label: 'Tuần trước' };
    case 'm': { const [from, to] = month(y, m); return { from, to, label: 'Tháng này' }; }
    case 'lm': { const [from, to] = month(y, m - 1); return { from, to, label: 'Tháng trước' }; }
    default: return { from: '', to: '', label: 'Mọi lúc' };
  }
}

const date = (d, m, y) => {
  const yy = y ? (+y < 100 ? 2000 + +y : +y) : +today().slice(0, 4);
  const x = new Date(Date.UTC(yy, +m - 1, +d));
  return x.getUTCMonth() === +m - 1 && x.getUTCDate() === +d ? out(x) : null;
};

const UNIT = { k: 1e3, 'nghìn': 1e3, nghin: 1e3, 'ngàn': 1e3, ngan: 1e3, tr: 1e6, 'triệu': 1e6, trieu: 1e6, 'tỷ': 1e9, 'tỉ': 1e9, ty: 1e9, 'đ': 1, vnd: 1 };
const NUM = String.raw`(\d+(?:[.,]\d+)*)\s*(nghìn|nghin|ngàn|ngan|triệu|trieu|tỷ|tỉ|ty|tr|k|đ|vnd)?(\d)?`;
function money(n, unit, tail) {
  const u = UNIT[unit] || 1;
  if (u === 1) return Number(n.replace(/[.,]/g, ''));
  const grouped = /^\d{1,3}(\.\d{3})+$/.test(n) || (u === 1e3 && /^\d{1,3}(,\d{3})+$/.test(n));
  const v = parseFloat(grouped ? n.replace(/[.,]/g, '') : n.replace(',', '.')) + (tail ? Number('0.' + tail) : 0);
  return Math.round(v * u);
}

const L = String.raw`(?<![\p{L}\p{N}#])`, R = String.raw`(?![\p{L}\p{N}])`;
const rx = (body) => new RegExp(L + '(?:' + body + ')' + R, 'iu');

export function parseQuery(input, banks = []) {
  let s = ' ' + String(input ?? '').normalize('NFC').slice(0, 200) + ' ';
  const f = { dir: '', bank: '', from: '', to: '', min: 0, max: 0, text: '', logged: '', labels: [] };
  const literal = [];
  s = s.replace(/["“”]([^"“”]+)["“”]/g, (_, x) => { literal.push(x.trim()); return ' '; });
  const take = (body, fn) => {
    const m = rx(body).exec(s);
    if (!m || fn(m) === false) return false;
    s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
    return true;
  };
  const setRange = (r) => { f.from = r.from; f.to = r.to; f.labels.push(r.label); };

  const D = String.raw`(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?`;
  take(String.raw`(?:từ |tu )?(?:ngày |ngay )?${D}\s*(?:đến|den|tới|toi|-)\s*(?:ngày |ngay )?${D}`, (m) => {
    let a = date(m[1], m[2], m[3]), b = date(m[4], m[5], m[6]);
    if (!a || !b) return false;
    if (a > b) {
      if (!m[3]) a = date(m[1], m[2], +b.slice(0, 4) - 1) || a;
      else if (!m[6]) b = date(m[4], m[5], +a.slice(0, 4) + 1) || b;
      if (a > b) [a, b] = [b, a];
    }
    setRange({ from: a, to: b, label: `${dm(a)} → ${dm(b)}` });
  }) ||
  take('hôm nay|hom nay', () => setRange(range('d'))) ||
  take('hôm qua|hom qua', () => setRange(range('y'))) ||
  take('tuần này|tuan nay', () => setRange(range('tw'))) ||
  take('tuần trước|tuan truoc', () => setRange(range('lw'))) ||
  take('tháng này|thang nay', () => setRange(range('m'))) ||
  take('tháng trước|thang truoc', () => setRange(range('lm'))) ||
  take(String.raw`(\d{1,3}) ?(?:ngày|ngay)(?: qua| gần đây| gan day)?`, (m) => setRange({ from: addDays(today(), -(Math.max(1, +m[1]) - 1)), to: today(), label: m[1] + ' ngày' })) ||
  take(String.raw`(?:tháng|thang) (\d{1,2})(?:[/-](\d{4}))?`, (m) => {
    const mm = +m[1], yy = +(m[2] || today().slice(0, 4));
    if (mm < 1 || mm > 12) return false;
    setRange({ from: out(new Date(Date.UTC(yy, mm - 1, 1))), to: out(new Date(Date.UTC(yy, mm, 0))), label: `Tháng ${mm}/${yy}` });
  }) ||
  take(String.raw`(?:ngày |ngay )?${D}`, (m) => {
    const a = date(m[1], m[2], m[3]);
    if (!a) return false;
    setRange({ from: a, to: a, label: 'Ngày ' + dm(a) });
  });

  take(String.raw`(?:từ |tu )${NUM}\s*(?:đến|den|tới|toi|-)\s*${NUM}`, (m) => { f.min = money(m[1], m[2] || m[5], m[3]); f.max = money(m[4], m[5], m[6]); }) ||
  (() => {
    take(String.raw`(?:>=?|trên|tren|hơn|hon|từ|tu) ?${NUM}`, (m) => { f.min = money(m[1], m[2], m[3]); });
    take(String.raw`(?:<=?|dưới|duoi) ?${NUM}`, (m) => { f.max = money(m[1], m[2], m[3]); });
  })();
  if (f.min) f.labels.push('≥ ' + fmt(f.min));
  if (f.max) f.labels.push('≤ ' + fmt(f.max));

  take('chưa ghi(?: thu chi)?|chua ghi(?: thu chi)?|chưa vào sổ|chua vao so', () => { f.logged = 'no'; f.labels.push('Chưa ghi thu chi'); });

  take('#?tiền vào|#?tien ?vao|#tienvao|vào|vao', () => { f.dir = 'in'; f.labels.push('Tiền vào'); }) ||
  take('#?tiền ra|#?tien ?ra|#tienra|ra', () => { f.dir = 'out'; f.labels.push('Tiền ra'); });

  const byLen = [...banks].sort((a, b) => b.length - a.length);
  for (const b of byLen) {
    const full = b.normalize('NFC').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (take('#?' + full + '|' + bankTag(b), () => { f.bank = b; })) break;
  }
  if (!f.bank) {
    for (const w of s.split(/\s+/).filter(Boolean)) {
      const tag = w.startsWith('#'), k = key(w);
      if (!k || (!tag && (w.toLowerCase() !== strip(w) || k.length < 5))) continue;
      const hit = byLen.find((b) => key(b) === k) || byLen.find((b) => key(b).startsWith(k));
      if (hit) { f.bank = hit; s = s.replace(w, ' '); break; }
    }
  }
  if (f.bank) f.labels.push(f.bank);

  if (f.labels.length) s = s.replace(new RegExp(L + '(?:giao dịch|giao dich|gd|xem|tìm|tim)' + R, 'giu'), ' ');
  f.text = [s.replace(/\s+/g, ' ').trim(), ...literal].filter(Boolean).join(' ');
  if (f.text && f.labels.length) f.labels.push(`“${f.text}”`);
  return f;
}

const ACC = 'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ';
const BASE = [...ACC].map(strip).join('');

export function whereTx({ dir = '', bank = '', from = '', to = '', min = 0, max = 0, text = '', logged = '' }) {
  const like = '%' + strip(text).replace(/[\\%_]/g, '\\$&') + '%';
  const qd = /^[\d.,\s]+$/.test(text) ? text.replace(/\D/g, '') : '';
  return sql`(${dir}='' or dir=${dir}) and (${bank}='' or bank=${bank}) and (${logged}<>'no' or not logged)
    and (${from}='' or created_at >= (nullif(${from},'')::date)::timestamp at time zone ${TZ})
    and (${to}='' or created_at < ((nullif(${to},'')::date) + 1)::timestamp at time zone ${TZ})
    and (${min}::bigint = 0 or amount >= ${min}::bigint) and (${max}::bigint = 0 or amount <= ${max}::bigint)
    and (${text}='' or translate(lower(coalesce(content,'') || ' ' || coalesce(raw,'')), ${ACC}, ${BASE}) like ${like} or (${qd}<>'' and amount::text like ${'%' + qd + '%'}))`;
}

export const CHAT_BANK = /^(telegram|telegram x|telegram web|zalo|messenger|facebook|whatsapp|signal|discord|slack|viber|line|skype|teams|microsoft teams|messages|tin nhắn|imessage|mail|gmail|outlook|bank notice)$/i;
let _bl = { at: 0, v: null, p: null };
export const dropBanks = () => { _bl = { at: 0, v: null, p: null }; };
export async function bankList() {
  if (_bl.v && Date.now() - _bl.at < 60000) return _bl.v;
  _bl.p ??= sql`select distinct bank from bn_tx where bank is not null and bank <> '' order by bank`
    .then((r) => { const v = r.map((x) => x.bank).filter((b) => !CHAT_BANK.test(b.trim())); _bl = { at: Date.now(), v, p: null }; return v; })
    .catch((e) => { _bl.p = null; throw e; });
  return _bl.p;
}
