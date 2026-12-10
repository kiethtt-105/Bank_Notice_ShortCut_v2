import { sql, init, getCfg, auth, cookieSid, keyOk, keyAny, makeSession, SESSION_SEC, DEFAULT_CFG, smartParse, maskOtp, telegram, render, chatIds, dayTotals, learnTpl, touchTpl, aiKey, warn, realtime, notify, vietqrBanks, resolveLogo, logoMap, reparse } from '../lib/core.js';
import { handleUpdate, setupBot, tgSecret, announceBank } from '../lib/tgmenu.js';
import { parseQuery, whereTx, bankList, dropBanks } from '../lib/filter.js';

const safe = (s) => { try { return JSON.parse(s); } catch { return { text: s }; } };
const bodyOf = (req) => (typeof req.body === 'string' ? safe(req.body) : req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body) ? req.body : {});
const J = (v) => JSON.stringify(v);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TZ = 'Asia/Ho_Chi_Minh';

const keepDays = () => { const n = parseInt(process.env.RETENTION_DAYS ?? '0', 10); return Number.isFinite(n) ? Math.max(0, n) : 0; };
let _lastRetain = 0;
async function retain(force = false) {
  if (!force && Date.now() - _lastRetain < 3600e3) return null;
  const prev = _lastRetain; _lastRetain = Date.now();
  try {
    const days = keepDays(), out = {};
    if (days) {
      out.tx = (await sql`with d as (delete from bn_tx where created_at < now() - make_interval(days => ${days}::int) returning 1) select count(*)::int as n from d`)[0].n;
      out.fail = (await sql`with d as (delete from bn_fail where created_at < now() - make_interval(days => ${days}::int) returning 1) select count(*)::int as n from d`)[0].n;
    }
    return out;
  } catch (e) { _lastRetain = prev; throw e; }
}

async function autoRetry(cfg, limit, budgetMs) {
  const t0 = Date.now();
  const list = await sql`select * from bn_fail where kind='fail' and tries < 3 and created_at < now() - interval '1 minute' order by id desc limit ${limit}`;
  let tried = 0, saved = 0;
  for (const f of list) {
    if (Date.now() - t0 > budgetMs) break;
    tried++;
    const r = await retryOne(cfg, f).catch((e) => { console.error('[autoRetry]', e?.message || e); return { ok: false }; });
    if (r.ok) saved++;
  }
  return { tried, saved };
}

async function cron(req, res) {
  const got = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!keyOk(got, process.env.CRON_SECRET)) return res.status(401).json({ error: 'unauthorized' });
  await init();
  const retried = await autoRetry(await getCfg(), 10, 12000);
  const kept = await retain(true).catch((e) => ({ error: String(e.message || e) }));
  res.json({ retried, retain: kept });
}

async function storeTx({ bank, device, full, p, at = null }) {
  const [tx] = await sql`insert into bn_tx(bank,account,amount,dir,balance,content,raw,device,created_at)
    values(${bank}::text, ${p.account}::text, ${p.amount}::bigint, ${p.dir}::text, ${p.balance}::bigint, ${p.content}::text, ${full}::text, ${device}::text, coalesce(${at}::timestamptz, now()))
    returning *`;
  dropBanks();
  return tx;
}

let _idx;
const ensureIdx = () => (_idx ??= (async () => {
  await sql`create index if not exists bn_tx_unlogged on bn_tx(id) where not logged`;
  await sql`create index if not exists bn_tx_bank_id on bn_tx(bank, id desc)`;
})().catch(warn('index')));

const saveMsg = async (bank, device, full, kind, why) => {
  const raw = maskOtp(full);
  const r = await sql`insert into bn_fail(bank,device,raw,kind,why) select ${bank}::text, ${device}::text, ${raw}::text, ${kind}::text, ${why || null}::text
    where ${kind}::text = 'fail' or not exists (select 1 from bn_fail where md5(raw)=md5(${raw}) and bank=${bank} and created_at > now() - interval '10 minutes') returning id`.catch(warn('msg:insert'));
  if (r?.length) await notify();
};

async function firstOfBank(cfg, tx) {
  const r = await sql`select 1 from bn_tx where bank=${tx.bank} and id < ${tx.id} limit 1`;
  if (!r.length) await announceBank(cfg, tx.bank);
}

async function settle(cfg, tx, tg) {
  const { text, ...tgStore } = tg || {};
  if (tg?.error || tg?.failed?.length) console.error('[telegram:deliver] tx #' + tx.id, JSON.stringify(tg.error || tg.failed));
  await dayTotals(cfg, tx, tg).catch((e) => { console.error('[dayTotals]', e?.message || e); return null; });
  await sql`update bn_tx set tg=${J(tgStore)}::text::jsonb where id=${tx.id}`.catch(warn('settle:save'));
  await notify();
}

async function deliver(cfg, tx) {
  const tg = await telegram(cfg, tx).catch((e) => ({ error: String(e.message || e) }));
  await settle(cfg, tx, tg);
}

let _wu;
const getWaitUntil = () => (_wu ??= import('@vercel/functions').then((m) => m.waitUntil).catch((e) => { console.error('[waitUntil] không nạp được @vercel/functions:', e?.message || e); return null; }));

const CHAT_APPS = /^(telegram|telegram x|telegram web|zalo|messenger|facebook|whatsapp|signal|discord|slack|viber|line|skype|teams|microsoft teams|messages|tin nhắn|imessage|mail|gmail|outlook|bank notice)$/i;
const ECHO = [/#Tien(Vao|Ra)\b/, /📊\s*Trong ngày/, /(TIỀN VÀO|TIỀN RA)[^\n]{0,80}\n?[^\n]{0,120}#\d+/, /🟢\s*\+[\d.]+\s*₫\s*🔴\s*−[\d.]+\s*₫/];
const noParse = (bank, text) => (ECHO.some((r) => r.test(text)) ? 'tin của bot Bank Notice' : CHAT_APPS.test(String(bank || '').trim()) ? 'thông báo ứng dụng' : null);

const joinParts = (...parts) => parts.reduce((acc, s) => {
  if (!s || acc.includes(s)) return acc;
  return s.includes(acc) ? s : (acc + ' ' + s).trim();
}, '');

async function ingest(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (!keyAny(req.headers['x-api-key'] || req.query.key, process.env.INGEST_KEY)) return res.status(401).json({ error: 'unauthorized' });

  const b = bodyOf(req);
  const text = String(b.text ?? b.body ?? '').trim().slice(0, 2000);
  const title = String(b.title || '').trim().slice(0, 300);
  const subtitle = String(b.subtitle || '').trim().slice(0, 300);
  const hint = String(b.bank || req.query.bank || b.app || b.device || '').trim().slice(0, 100);
  const device = String(b.device || req.query.device || '').trim().slice(0, 50) || null;
  if (!text && !title) return res.status(400).json({ error: 'no text' });
  const full = joinParts(title, subtitle, text).slice(0, 2000);

  await init();
  const cfg = await getCfg();
  const bank = hint || 'Khác';
  const background = async (job) => {
    const wu = await getWaitUntil();
    if (wu) wu(job()); else await job();
  };
  const skip = async (why) => { await saveMsg(bank, device, full, 'skip', why); return res.status(200).json({ ok: false, reason: 'not a transaction' }); };

  const np = noParse(bank, full);
  if (np) return skip(np);

  const seen = await sql`select why from bn_fail where md5(raw)=md5(${full}) and bank=${bank} and kind='skip' limit 1`;
  if (seen.length) return skip(seen[0].why);

  const s = await smartParse(full, bank, cfg);
  const p = s.p;

  if (!p || !p.amount) {
    if (s.drop) return skip(s.why);
    await saveMsg(bank, device, full, 'fail', s.why);
    console.warn('[ingest] chưa đọc được → lưu vào "Chưa đọc được". bank=' + bank);
    return res.status(200).json({ ok: false, reason: 'unparsed' });
  }

  const tx = await storeTx({ bank, device, full, p });

  const rest = async () => {
    const [tg] = await Promise.all([telegram(cfg, tx).catch((e) => ({ error: String(e.message || e) })), notify()]);
    const t0 = Date.now();
    await settle(cfg, tx, tg);
    await resolveLogo(bank).catch(warn('logo'));
    await firstOfBank(cfg, tx).catch(warn('announceBank'));
    if (s.tpl) await touchTpl(s.tpl).catch(warn('touchTpl'));
    if (s.learn) await learnTpl(bank, full, s.learn).catch((e) => console.error('[learn]', e));
    await retain().catch((e) => console.error('[retain]', e));
    if (Date.now() - t0 < 5000) await autoRetry(cfg, 2, 1000).catch(warn('autoRetry'));
  };
  await background(rest);
  res.status(200).json({ ok: true, id: tx.id });
}

async function transactions(req, res) {
  if (!(await auth(req))) return res.status(401).json({ error: 'unauthorized' });
  await init();
  res.setHeader('cache-control', 'no-store');
  if (req.query.agg) {
    const f = DATE.test(req.query.from) ? req.query.from : '';
    const rows = await sql`select to_char(created_at at time zone ${TZ},'YYYY-MM-DD') as d, bank, dir, sum(amount)::bigint as amt, count(*)::int as n from bn_tx
      where (${f}='' or created_at >= (nullif(${f},'')::date)::timestamp at time zone ${TZ}) group by 1,2,3`;
    return res.json({ rows });
  }
  ensureIdx();
  if (req.query.sync) {
    const after = Math.max(0, +req.query.after || 0), lim = Math.min(Math.max(+req.query.limit || 2000, 1), 5000);
    const [rows, tot] = await Promise.all([
      sql`select id,created_at,bank,account,amount,dir,balance,content,raw,tg,device,logged from bn_tx where id > ${after}::bigint order by id asc limit ${lim}`,
      sql`select count(*)::int as n from bn_tx`,
    ]);
    return res.json({ rows, n: tot[0].n, more: rows.length === lim, env: { telegram: !!process.env.TELEGRAM_BOT_TOKEN } });
  }
  await retain().catch((e) => console.error('[retain]', e));
  const banks = await bankList();
  const q = parseQuery(req.query.q || '', banks);
  const f = {
    dir: q.dir || (['in', 'out'].includes(req.query.dir) ? req.query.dir : ''),
    bank: q.bank || String(req.query.bank || ''),
    from: q.from || (DATE.test(req.query.from) ? req.query.from : ''),
    to: q.to || (DATE.test(req.query.to) ? req.query.to : ''),
    min: q.min, max: q.max, text: q.text,
    logged: q.logged || (req.query.logged === 'no' ? 'no' : ''),
  };
  const limit = Math.min(Math.max(+req.query.limit || 50, 1), 500);
  const offset = Math.max(+req.query.offset || 0, 0);

  const [rows, found, s] = await Promise.all([
    sql`select id,created_at,bank,account,amount,dir,balance,content,raw,tg,device,logged from bn_tx where ${whereTx(f)} order by id desc limit ${limit + 1} offset ${offset}`,
    sql`select count(*)::int as n, count(*) filter(where dir='in')::int as n_in, count(*) filter(where dir='out')::int as n_out, coalesce(sum(amount) filter(where dir='in'),0)::bigint as i, coalesce(sum(amount) filter(where dir='out'),0)::bigint as o from bn_tx where ${whereTx(f)}`,
    sql`select (select count(*) from bn_fail where kind='fail')::int as n_fail, (select count(*) from bn_tx where not logged)::int as n_unlogged`,
  ]);
  const has_more = rows.length > limit;
  if (has_more) rows.pop();
  res.json({ rows, has_more, stats: s[0], banks, found: found[0], understood: q.labels, env: { telegram: !!process.env.TELEGRAM_BOT_TOKEN } });
}

async function state(req, res) {
  const sid = cookieSid(req);
  if (!sid) return res.status(401).json({ error: 'unauthorized' });
  await init();
  const [s] = await sql`select
    (select coalesce(max(id),0) from bn_tx)::int as tx,
    (select count(*) from (select tg from bn_tx order by id desc limit 20) x where tg is not null)::int as sent,
    (select coalesce(max(id),0) from bn_fail)::int as msg,
    (select count(*) from bn_fail where kind='fail')::int as fail`;
  res.setHeader('cache-control', 'no-store');
  res.json(req.query.rt ? { ...s, rt: realtime() } : s);
}

const strs = (a) => (Array.isArray(a) ? a.map((x) => String(x).trim()).filter(Boolean) : []);

function clean(b) {
  const o = {};
  if ('tg_enabled' in b) o.tg_enabled = !!b.tg_enabled;
  if ('day_total' in b) o.day_total = !!b.day_total;
  if ('chat_ids' in b) o.chat_ids = strs(b.chat_ids).filter((x) => /^(-?\d{5,}|@\w{4,})$/.test(x));
  if ('show' in b) { const sh = b.show && typeof b.show === 'object' ? b.show : {}; o.show = Object.fromEntries(['amount', 'balance', 'account', 'content'].map((k) => [k, sh[k] !== false])); }
  if ('template' in b) o.template = String(b.template || '').trim().slice(0, 2000) || DEFAULT_CFG.template;
  return o;
}

async function settings(req, res) {
  if (!(await auth(req))) return res.status(401).json({ error: 'unauthorized' });
  res.setHeader('cache-control', 'no-store');
  if (req.method === 'PUT') {
    await init();
    const v = { ...(await getCfg()), ...clean(bodyOf(req)) };
    await sql`insert into bn_settings(k,v) values('cfg',${J(v)}::text::jsonb) on conflict(k) do update set v=excluded.v`;
    return res.json(v);
  }
  res.json(await getCfg());
}

async function notifyTest(req, res) {
  if (!(await auth(req))) return res.status(401).json({ error: 'unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  await init();
  let cfg = await getCfg();
  const b = bodyOf(req);
  if (b.override && typeof b.override === 'object') cfg = { ...cfg, ...clean(b.override) };

  if (b.debug) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    let bot = null;
    if (token) bot = await fetch(`https://api.telegram.org/bot${token}/getMe`, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).then((j) => (j.ok ? { id: j.result.id, username: j.result.username } : { error: j.description })).catch((e) => ({ error: String(e.message || e) }));
    return res.json({ has_token: !!token, bot, chat_ids_in_settings: cfg.chat_ids, chat_id_from_env: (process.env.TELEGRAM_CHAT_ID || '').split(',').filter(Boolean), will_send_to: chatIds(cfg) });
  }

  const sample = { id: 1024, bank: 'Ngân hàng mẫu', dir: 'in', amount: 1250000, balance: 8430000, account: '1903xxxx', content: 'NGUYEN VAN A chuyen tien', created_at: new Date().toISOString() };
  if ('template' in b) return res.json({ preview: render(String(b.template), sample, { ...cfg, ...('show' in b ? clean({ show: b.show }) : {}) }) });

  let tx = sample;
  if (b.id) {
    const r = await sql`select * from bn_tx where id=${+b.id}`;
    if (!r.length) return res.status(404).json({ error: 'not found' });
    tx = r[0];
    if (b.reparse) {
      const p = await reparse(tx.raw, tx.bank);
      if (!p) return res.status(422).json({ error: 'AI chưa đọc lại được, giữ nguyên giao dịch cũ' });
      [tx] = await sql`update bn_tx set amount=${p.amount}::bigint, dir=${p.dir}::text, balance=${p.balance}::bigint, account=${p.account}::text, content=${p.content}::text where id=${tx.id} returning *`;
      await notify();
      return res.json({ tx });
    }
  }
  const { text, ...tg } = await telegram(cfg, tx, { force: true });
  if (b.id) await sql`update bn_tx set tg=${J(tg)}::text::jsonb where id=${tx.id}`;
  res.json({ tg });
}

const cookieStr = (v, age, req) => `bn_s=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${String(req.headers['x-forwarded-proto'] || '').includes('https') ? '; Secure' : ''}`;

async function login(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  await init();
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const r = await sql`select until from bn_login where ip=${ip}`;
  if (r[0]?.until && new Date(r[0].until) > new Date()) return res.status(429).json({ error: `Nhập sai quá nhiều lần. Thử lại sau ${Math.ceil((new Date(r[0].until) - Date.now()) / 60000)} phút.` });
  if (!keyOk(String(bodyOf(req).password ?? ''), process.env.ADMIN_PASSWORD)) {
    await sql`insert into bn_login(ip,n,until) values(${ip},1,null)
      on conflict(ip) do update set
        n = case when bn_login.until is not null and bn_login.until <= now() then 1 else bn_login.n + 1 end,
        until = case when (case when bn_login.until is not null and bn_login.until <= now() then 1 else bn_login.n + 1 end) >= 5 then now() + interval '15 minutes' else null end`;
    await new Promise((x) => setTimeout(x, 500));
    return res.status(401).json({ error: 'unauthorized' });
  }
  await sql`delete from bn_login where ip=${ip}`;
  res.setHeader('set-cookie', cookieStr(makeSession(), SESSION_SEC, req));
  res.json({ ok: true });
}
async function logout(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  res.setHeader('set-cookie', cookieStr('', 0, req));
  res.json({ ok: true });
}

async function storage(req, res) {
  if (!(await auth(req))) return res.status(401).json({ error: 'unauthorized' });
  await init();
  const [db, t, fl, lg, tb] = await Promise.all([
    sql`select pg_database_size(current_database())::bigint as bytes`,
    sql`select count(*)::int as n, min(created_at) as oldest, max(created_at) as newest from bn_tx`,
    sql`select count(*)::int as n from bn_fail`,
    sql`select count(*)::int as n from bn_login`,
    sql`select c.relname as name, pg_total_relation_size(c.oid)::bigint as bytes from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and left(c.relname, 3) = 'bn_' order by 2 desc`,
  ]);
  const rowsOf = { bn_tx: t[0].n, bn_fail: fl[0].n, bn_login: lg[0].n };
  const lim = (parseFloat(process.env.DB_LIMIT_MB) || 0) * 1048576;
  res.setHeader('cache-control', 'no-store');
  res.json({
    db_bytes: Number(db[0].bytes), limit_bytes: lim || null,
    tables: tb.map((x) => ({ name: x.name, bytes: Number(x.bytes), rows: rowsOf[x.name] ?? null })),
    tx: { n: t[0].n, oldest: t[0].oldest, newest: t[0].newest },
    retention_days: keepDays(),
  });
}

async function purge(req, res) {
  if (!(await auth(req))) return res.status(401).json({ error: 'unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  await init();
  const b = bodyOf(req), dry = b.dry === true, what = String(b.what || 'tx');
  if (what !== 'vacuum' && !dry && b.confirm !== true) return res.status(400).json({ error: 'cần xác nhận (confirm:true)' });
  const out = (r) => res.json(dry ? { count: r[0].n } : { deleted: r[0].n });

  if (what === 'vacuum') {
    try { await sql`vacuum bn_tx`; await sql`vacuum bn_fail`; await sql`vacuum bn_login`; return res.json({ ok: true }); }
    catch (e) { return res.status(500).json({ error: 'VACUUM thất bại: ' + String(e.message || e) }); }
  }
  if (what === 'fail') {
    const kind = ['fail', 'skip'].includes(b.kind) ? b.kind : '', bank = String(b.bank || '').slice(0, 100);
    return out(dry
      ? await sql`select count(*)::int as n from bn_fail where (${kind}='' or kind=${kind}) and (${bank}='' or bank=${bank})`
      : await sql`with d as (delete from bn_fail where (${kind}='' or kind=${kind}) and (${bank}='' or bank=${bank}) returning 1) select count(*)::int as n from d`);
  }
  if (what === 'login') return out(dry
    ? await sql`select count(*)::int as n from bn_login where until is null or until <= now()`
    : await sql`with d as (delete from bn_login where until is null or until <= now() returning 1) select count(*)::int as n from d`);
  if (what !== 'tx') return res.status(400).json({ error: 'what không hợp lệ' });

  if (b.id != null || Array.isArray(b.ids)) {
    const ids = [].concat(b.ids ?? b.id).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 500);
    if (!ids.length) return res.status(400).json({ error: 'thiếu id' });
    return out(dry
      ? await sql`select count(*)::int as n from bn_tx where id in (select x::bigint from jsonb_array_elements_text(${J(ids)}::text::jsonb) x)`
      : await sql`with d as (delete from bn_tx where id in (select x::bigint from jsonb_array_elements_text(${J(ids)}::text::jsonb) x) returning 1) select count(*)::int as n from d`);
  }
  if (b.scope === 'before') {
    if (!DATE.test(b.before)) return res.status(400).json({ error: 'ngày không hợp lệ' });
    const dt = b.before;
    return out(dry
      ? await sql`select count(*)::int as n from bn_tx where created_at < (${dt}::date)::timestamp at time zone ${TZ}`
      : await sql`with d as (delete from bn_tx where created_at < (${dt}::date)::timestamp at time zone ${TZ} returning 1) select count(*)::int as n from d`);
  }
  if (b.scope === 'all') return out(dry ? await sql`select count(*)::int as n from bn_tx` : await sql`with d as (delete from bn_tx returning 1) select count(*)::int as n from d`);
  return res.status(400).json({ error: 'thiếu phạm vi xóa' });
}

async function telegramHook(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (!process.env.TELEGRAM_BOT_TOKEN || !keyOk(req.headers['x-telegram-bot-api-secret-token'], tgSecret())) return res.status(401).json({ error: 'unauthorized' });
  await init();
  await handleUpdate(bodyOf(req)).catch((e) => console.error('[telegram]', e));
  res.status(200).json({ ok: true });
}

async function tgSetup(req, res) {
  if (!(await auth(req))) return res.status(401).json({ error: 'unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  res.setHeader('cache-control', 'no-store');
  res.json(await setupBot(String(req.headers['x-forwarded-host'] || req.headers.host)));
}

async function retryOne(cfg, f) {
  const np = noParse(f.bank, f.raw);
  if (np) { await sql`update bn_fail set kind='skip', why=${np}, claimed_at=null where id=${f.id}`; return { ok: false, id: f.id, skip: true, why: np }; }
  const claim = await sql`update bn_fail set claimed_at=now(), tries=tries+1 where id=${f.id} and (claimed_at is null or claimed_at < now() - interval '40 seconds') returning id`;
  if (!claim.length) return { ok: false, id: f.id, error: 'đang được đọc' };
  const s = await smartParse(f.raw, f.bank, { ...cfg, ai: true });
  const p = s.p;
  if (!p || !p.amount) {
    await sql`update bn_fail set kind=${s.drop ? 'skip' : 'fail'}, why=${s.why || null}, claimed_at=null, tries = tries - ${s.down ? 1 : 0}::int where id=${f.id}`;
    return { ok: false, id: f.id, skip: !!s.drop, why: s.why };
  }
  const tx = await storeTx({ bank: f.bank, device: f.device, full: f.raw, p, at: f.created_at });
  await sql`delete from bn_fail where id=${f.id}`;
  await deliver(cfg, tx).catch((e) => console.error('[retry deliver]', e));
  await firstOfBank(cfg, tx).catch(warn('announceBank'));
  if (s.learn) await learnTpl(f.bank, f.raw, s.learn).catch(warn('learnTpl'));
  return { ok: true, id: f.id, tx_id: tx.id, amount: Number(p.amount), dir: p.dir, bank: f.bank };
}

async function fails(req, res) {
  if (!(await auth(req))) return res.status(401).json({ error: 'unauthorized' });
  await init();
  res.setHeader('cache-control', 'no-store');
  const ai = !!aiKey();
  const pick = (k) => (['fail', 'skip'].includes(k) ? k : '');
  if (req.method === 'GET') {
    const kind = pick(req.query.kind), bank = String(req.query.bank || '').slice(0, 100);
    const [rows, n, banks, tot] = await Promise.all([
      sql`select id,created_at,bank,device,raw,kind,why from bn_fail where (${kind}='' or kind=${kind}) and (${bank}='' or bank=${bank}) order by id desc limit 100`,
      sql`select count(*)::int as all, count(*) filter (where kind='fail')::int as fail, count(*) filter (where kind='skip')::int as skip from bn_fail`,
      sql`select bank, count(*)::int as n from bn_fail where (${kind}='' or kind=${kind}) group by bank order by n desc, bank`,
      sql`select count(*)::int as n from bn_fail where (${kind}='' or kind=${kind}) and (${bank}='' or bank=${bank})`,
    ]);
    return res.json({ rows, counts: n[0], total: tot[0].n, banks, ai });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const b = bodyOf(req);
  if (b.action === 'delete') {
    const r = await sql`with d as (delete from bn_fail where id=${+b.id || 0} returning 1) select count(*)::int as n from d`;
    return res.json({ deleted: r[0].n });
  }
  if (b.action === 'retry') {
    const cfg = await getCfg(), kind = b.all && !pick(b.kind) ? 'fail' : pick(b.kind), bank = String(b.bank || '').slice(0, 100), after = +b.after || 0, t0 = Date.now();
    const list = b.all
      ? await sql`select * from bn_fail where id > ${after}::bigint and (${kind}='' or kind=${kind}) and (${bank}='' or bank=${bank}) order by id asc limit 5`
      : await sql`select * from bn_fail where id=${+b.id || 0}`;
    if (!list.length && !b.all) return res.status(404).json({ error: 'Tin này không còn trong danh sách' });
    const results = [];
    let next = after;
    for (const f of list) {
      if (results.length && Date.now() - t0 > 10000) break;
      results.push(await retryOne(cfg, f).catch((e) => ({ ok: false, id: f.id, error: String(e.message || e) })));
      next = Number(f.id);
    }
    const more = b.all && list.length ? (await sql`select 1 from bn_fail where id > ${next}::bigint and (${kind}='' or kind=${kind}) and (${bank}='' or bank=${bank}) limit 1`).length > 0 : false;
    return res.json({ results, saved: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length, next, more, ai });
  }
  return res.status(400).json({ error: 'action không hợp lệ' });
}

async function mark(req, res) {
  if (!(await auth(req))) return res.status(401).json({ error: 'unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  await init();
  const b = bodyOf(req), id = Number(b.id);
  if (Array.isArray(b.ids)) {
    const ids = [...new Set(b.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 500);
    if (!ids.length) return res.status(400).json({ error: 'thiếu id' });
    const r = await sql`update bn_tx set logged=${b.logged === true}::boolean where id in (select x::bigint from jsonb_array_elements_text(${J(ids)}::text::jsonb) x) returning id`;
    res.setHeader('cache-control', 'no-store');
    return res.json({ ok: true, n: r.length, logged: b.logged === true });
  }
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'thiếu id' });
  const r = await sql`update bn_tx set logged=${b.logged === true}::boolean where id=${id}::bigint returning id, logged`;
  if (!r.length) return res.status(404).json({ error: 'Giao dịch không còn tồn tại' });
  res.setHeader('cache-control', 'no-store');
  res.json({ ok: true, id: r[0].id, logged: r[0].logged });
}

async function bankLogos(req, res) {
  if (!(await auth(req))) return res.status(401).json({ error: 'unauthorized' });
  const rows = await vietqrBanks();
  const known = new Set((await sql`select bank from bn_logo where logo is not null or created_at > now() - interval '1 day'`).map((x) => x.bank));
  const todo = (await bankList()).filter((b) => !known.has(b)).slice(0, 3);
  await Promise.all(todo.map((b) => resolveLogo(b).catch(warn('logo'))));
  res.setHeader('cache-control', 'private, no-cache');
  res.json({ banks: rows, map: await logoMap() });
}

const routes = { mark, banks: bankLogos, telegram: telegramHook, 'tg-setup': tgSetup, ingest, transactions, state, settings, 'notify-test': notifyTest, login, logout, fails, storage, purge, cron };

export default async function handler(req, res) {
  const fn = String(req.query.fn || '');
  const h = Object.hasOwn(routes, fn) ? routes[fn] : null;
  if (!h) return res.status(404).json({ error: 'not found' });
  if (!['GET', 'HEAD'].includes(req.method) && fn !== 'ingest' && req.headers.origin) {
    let ok = false; try { ok = new URL(req.headers.origin).host === req.headers.host; } catch {}
    if (!ok) { console.warn(`[api/${fn}] 403 origin lạ: ${req.headers.origin} ≠ ${req.headers.host}`); return res.status(403).json({ error: 'forbidden' }); }
  }
  const sid = ['login', 'logout', 'ingest', 'telegram', 'cron'].includes(fn) ? null : cookieSid(req);
  if (sid) res.setHeader('set-cookie', cookieStr(makeSession(sid), SESSION_SEC, req));
  const t0 = Date.now();
  try {
    await h(req, res);
    if (res.statusCode >= 400 && res.statusCode !== 401) console.warn(`[api/${fn}] ${req.method} → ${res.statusCode} (${Date.now() - t0}ms)`);
  } catch (e) {
    console.error(`[api/${fn}] ${req.method} LỖI sau ${Date.now() - t0}ms:`, e?.stack || e);
    if (!res.headersSent) res.status(500).json({ error: String(e.message || e) });
  }
}