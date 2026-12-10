import { createHmac } from 'crypto';
import { sql, getCfg, chatIds, bankTag, esc, fmt } from './core.js';
import { TZ, parseQuery, range, whereTx, bankList } from './filter.js';

const LIMIT = 8;
const token = () => process.env.TELEGRAM_BOT_TOKEN;

export const tgSecret = () => createHmac('sha256', 'bn-tg|' + (token() || '')).update('webhook').digest('hex').slice(0, 48);

async function api(method, body) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
    });
    const j = await r.json();
    if (!j.ok && !/not modified/i.test(j.description || '')) console.error(`[tg:${method}]`, j.error_code, j.description);
    return j;
  } catch (e) { console.error(`[tg:${method}] mạng/timeout:`, e?.message || e); return { ok: false, description: String(e.message || e) }; }
}

const TIMES = [['d', 'Hôm nay'], ['y', 'Hôm qua'], ['w', '7 ngày'], ['m', 'Tháng này']];
const slug = (b) => bankTag(b).slice(1, 31);
const parseF = (s) => {
  const [, r, d, b, p, l] = String(s).split(':');
  return { r: TIMES.some(([k]) => k === r) ? r : 'd', d: d === 'i' || d === 'o' ? d : 'a', b: b || '_', p: Math.max(0, parseInt(p) || 0), l: l === 'n' ? 'n' : '' };
};
const enc = (f) => `f:${f.r}:${f.d}:${f.b}:${f.p || 0}:${f.l || ''}`;
const F = (r, d = 'a', b = '_') => ({ r, d, b, p: 0, l: '' });
const hm = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(d)).replace(',', '').replace(/ 24:/, ' 00:');

const BTN = { today: '📅 Hôm nay', yesterday: '⏪ Hôm qua', week: '🗓 7 ngày', month: '📆 Tháng này', in: '🟢 Vào tháng này', out: '🔴 Ra tháng này' };
const OLD_IN = '🟢 Tiền vào', OLD_OUT = '🔴 Tiền ra';
async function replyKb(banks) {
  banks ??= await bankList();
  const kb = [[{ text: BTN.today }, { text: BTN.yesterday }], [{ text: BTN.week }, { text: BTN.month }], [{ text: BTN.in }, { text: BTN.out }]];
  for (let i = 0; i < banks.length; i += 2) kb.push(banks.slice(i, i + 2).map((b) => ({ text: '🏦 ' + bankTag(b) })));
  return { keyboard: kb, resize_keyboard: true, is_persistent: true, input_field_placeholder: 'vd: vào hôm qua trên 500k' };
}

async function report(q, title, page = 0) {
  const where = () => whereTx(q);
  const [sum, rows, per] = await Promise.all([
    sql`select coalesce(sum(amount) filter(where dir='in'),0)::bigint as i, coalesce(sum(amount) filter(where dir='out'),0)::bigint as o, count(*)::int as n from bn_tx where ${where()}`,
    sql`select id, created_at, bank, dir, amount, content from bn_tx where ${where()} order by id desc limit ${LIMIT} offset ${page * LIMIT}`,
    q.bank ? [] : sql`select bank, coalesce(sum(amount) filter(where dir='in'),0)::bigint as i, coalesce(sum(amount) filter(where dir='out'),0)::bigint as o from bn_tx where ${where()} group by bank order by sum(amount) desc limit 10`,
  ]);
  const s = sum[0], sep = '━━━━━━━━━━━━━━━';
  let text = `📊 <b>${esc(title)}</b>\n${sep}\n🟢 Tiền vào   <b>+${fmt(s.i)} ₫</b>\n🔴 Tiền ra     <b>−${fmt(s.o)} ₫</b>\n🧾 <b>${s.n}</b> giao dịch\n${sep}`;
  if (per.length > 1) text += '\n' + per.map((x) => `🏦 ${esc(x.bank)}:  +${fmt(x.i)}  ·  −${fmt(x.o)}`).join('\n') + `\n${sep}`;
  if (!rows.length) text += '\n\n<i>Không có giao dịch nào.</i>';
  else {
    text += '\n\n' + rows.map((t) => {
      const inn = t.dir === 'in', c = String(t.content || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      return `${inn ? '🟢' : '🔴'} <b>${inn ? '+' : '−'}${fmt(t.amount)} ₫</b>   <i>#${t.id}</i>\n🏦 ${esc(t.bank)}   🕒 ${hm(t.created_at)}` + (c ? `\n💬 ${esc(c)}` : '');
    }).join('\n\n');
    if (s.n > rows.length) text += `\n\n<i>Giao dịch ${page * LIMIT + 1}–${page * LIMIT + rows.length} / ${s.n}</i>`;
  }
  return { text, n: s.n };
}

async function screen(f) {
  const banks = await bankList();
  const bank = f.b === '_' ? '' : banks.find((x) => slug(x).toLowerCase() === f.b.toLowerCase()) || '';
  if (f.b !== '_' && !bank) return { text: '⚠️ Không có ngân hàng này trong dữ liệu.' };
  const r = range(f.r), dir = f.d === 'i' ? 'in' : f.d === 'o' ? 'out' : '';
  const title = [r.label, dir === 'in' ? 'Tiền vào' : dir === 'out' ? 'Tiền ra' : 'Tất cả', bank || 'Mọi ngân hàng', f.l == 'n' ? 'Chưa ghi' : ''].filter(Boolean).join('  ·  ');
  const { text, n } = await report({ from: r.from, to: r.to, dir, bank, logged: f.l == 'n' ? 'no' : '' }, title, f.p);

  const tick = (on, t) => (on ? '✓ ' : '') + t;
  const to = (patch) => enc({ ...f, p: 0, ...patch });
  const kb = [
    TIMES.map(([k, l]) => ({ text: tick(f.r === k, l), callback_data: to({ r: k }) })),
    [['a', 'Tất cả'], ['i', '🟢 Vào'], ['o', '🔴 Ra']].map(([k, l]) => ({ text: tick(f.d === k, l), callback_data: to({ d: k }) })),
    [{ text: tick(f.l == 'n', '🧾 Chưa ghi thu chi'), callback_data: to({ l: f.l == 'n' ? '' : 'n' }) }],
    [{ text: tick(!bank, 'Mọi ngân hàng'), callback_data: to({ b: '_' }) }],
  ];
  for (let i = 0; i < banks.length; i += 2) kb.push(banks.slice(i, i + 2).map((b) => ({ text: tick(bank === b, b), callback_data: to({ b: slug(b) }) })));
  const nav = [];
  if (f.p > 0) nav.push({ text: '◀️ Mới hơn', callback_data: enc({ ...f, p: f.p - 1 }) });
  nav.push({ text: '🔄 Làm mới', callback_data: enc(f) });
  if ((f.p + 1) * LIMIT < n) nav.push({ text: 'Cũ hơn ▶️', callback_data: enc({ ...f, p: f.p + 1 }) });
  kb.push(nav);
  return { text, reply_markup: { inline_keyboard: kb } };
}

const HELP = `<b>Cách dùng</b>
Bấm nút, hoặc gõ tự nhiên:
• <code>vào hôm qua</code>
• <code>ra tháng này trên 500k</code>
• <code>techcombank 30 ngày</code>
• <code>từ 1/12 đến 5/12 tiền nhà</code>
• <code>"nguyen van a"</code> (tìm nguyên văn)

• <code>chưa ghi hôm nay</code>

Lệnh: /menu /homnay /homqua /tuan /thang /help`;
const COMMANDS = { '/homnay': 'd', '/menu': 'd', '/homqua': 'y', '/tuan': 'w', '/thang': 'm' };

export async function handleUpdate(u) {
  const cb = u?.callback_query, msg = u?.message;
  const chat = cb?.message?.chat || msg?.chat;
  if (!chat) return;
  const cfg = await getCfg();
  if (!chatIds(cfg).map(String).includes(String(chat.id))) {
    if (cb) await api('answerCallbackQuery', { callback_query_id: cb.id });
    else if (msg) await api('sendMessage', { chat_id: chat.id, text: `Chat này chưa được cấp quyền. Chat ID: ${chat.id}` });
    return;
  }
  const html = { chat_id: chat.id, parse_mode: 'HTML', disable_web_page_preview: true };

  if (cb) {
    if (String(cb.data || '').startsWith('f:')) await api('editMessageText', { ...html, message_id: cb.message.message_id, ...(await screen(parseF(cb.data))) });
    await api('answerCallbackQuery', { callback_query_id: cb.id });
    return;
  }

  const text = String(msg.text || '').trim();
  if (!text) return;
  const banks = await bankList();
  const cmd = text.startsWith('/') ? text.split(/[\s@]/)[0].toLowerCase() : '';
  if (cmd === '/help' || cmd === '/start') return void (await api('sendMessage', { ...html, text: HELP, reply_markup: await replyKb(banks) }));

  if (cmd && !(cmd in COMMANDS)) return void (await api('sendMessage', { ...html, text: HELP, reply_markup: await replyKb(banks) }));

  let f = null;
  if (cmd) f = F(COMMANDS[cmd]);
  else if (text === BTN.today) f = F('d');
  else if (text === BTN.yesterday) f = F('y');
  else if (text === BTN.week) f = F('w');
  else if (text === BTN.month) f = F('m');
  else if (text === BTN.in || text === OLD_IN) f = F('m', 'i');
  else if (text === BTN.out || text === OLD_OUT) f = F('m', 'o');
  else if (text.startsWith('🏦')) f = F('m', 'a', text.replace(/^🏦\s*#?/, '').slice(0, 30));

  if (f) {
    if (cmd === '/menu') await api('sendMessage', { ...html, text: '⌨️ Đã cập nhật bàn phím.', reply_markup: await replyKb(banks) });
    return void (await api('sendMessage', { ...html, ...(await screen(f)) }));
  }

  const q = parseQuery(text, banks);
  if (!q.labels.length && chat.type !== 'private') return;
  const title = q.labels.length ? q.labels.join('  ·  ') : `Tìm “${q.text}”`;
  const { text: body } = await report(q, title);
  await api('sendMessage', { ...html, text: body, reply_markup: await replyKb(banks) });
}

export async function announceBank(cfg, bank) {
  if (!token() || cfg.tg_enabled === false) return;
  const reply_markup = await replyKb();
  await Promise.all(chatIds(cfg).map((chat_id) => api('sendMessage', {
    chat_id, parse_mode: 'HTML', reply_markup,
    text: `🆕 Đã thêm <b>${esc(bank)}</b> vào bộ lọc.`,
  })));
}

export async function setupBot(host) {
  if (!token()) return { ok: false, error: 'thiếu TELEGRAM_BOT_TOKEN' };
  const url = `https://${host}/api/telegram`;
  const [webhook, commands, menu_button] = await Promise.all([
    api('setWebhook', { url, secret_token: tgSecret(), allowed_updates: ['message', 'callback_query'] }),
    api('setMyCommands', { commands: [
      { command: 'menu', description: 'Menu lọc giao dịch' },
      { command: 'homnay', description: 'Giao dịch hôm nay' },
      { command: 'homqua', description: 'Giao dịch hôm qua' },
      { command: 'tuan', description: 'Giao dịch 7 ngày' },
      { command: 'thang', description: 'Giao dịch tháng này' },
      { command: 'help', description: 'Cách gõ để lọc' },
    ] }),
    api('setChatMenuButton', { menu_button: { type: 'commands' } }),
  ]);
  return { ok: !!(webhook.ok && commands.ok), url, webhook, commands, menu_button };
}
