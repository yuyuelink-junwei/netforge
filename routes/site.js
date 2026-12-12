'use strict';

const express = require('express');
const db = require('../lib/db');
const util = require('../lib/util');
const auth = require('../lib/auth');
const notify = require('../lib/notify');
const { randomToken, hashPassword, verifyPassword } = require('../lib/password');

const router = express.Router();

const CATEGORIES = ['固件定制', '插件需求', '线路咨询', '单机单IP', '售后故障', '其他'];

// 提交限流：同一 IP 每 10 分钟最多 5 条
const recent = new Map();
function flood(ip) {
  const nowMs = Date.now();
  const arr = (recent.get(ip) || []).filter((t) => nowMs - t < 10 * 60 * 1000);
  arr.push(nowMs);
  recent.set(ip, arr);
  if (recent.size > 5000) recent.clear();
  return arr.length > 5;
}

function genNo(prefix) {
  const d = new Date();
  const stamp = String(d.getFullYear()).slice(2) + util.pad(d.getMonth() + 1) + util.pad(d.getDate()) + util.pad(d.getHours()) + util.pad(d.getMinutes());
  return prefix + stamp + Math.random().toString(36).slice(2, 5).toUpperCase();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ---------------- 前台页 ---------------- */

router.get('/', (req, res) => {
  const s = res.locals.s;
  const services = db.all('SELECT * FROM services WHERE visible = 1 ORDER BY sort ASC, id ASC');
  const plans = db.all('SELECT * FROM plans WHERE visible = 1 ORDER BY sort ASC, id ASC');
  const nodes = db.all('SELECT * FROM nodes WHERE visible = 1 ORDER BY sort ASC, id ASC');
  const posts = db.all('SELECT * FROM posts WHERE published = 1 ORDER BY created_at DESC, id DESC LIMIT 3');
  const faqs = db.all('SELECT * FROM faqs WHERE visible = 1 ORDER BY sort ASC, id ASC');
  res.render('index', { title: null, description: null, services, plans, nodes, posts, faqs });
});

router.get('/services', (req, res) => {
  const services = db.all('SELECT * FROM services WHERE visible = 1 ORDER BY sort ASC, id ASC');
  const faqs = db.all('SELECT * FROM faqs WHERE visible = 1 ORDER BY sort ASC, id ASC LIMIT 4');
  res.render('services', { title: res.locals.t('服务与交付'), services, faqs });
});

router.get('/pricing', (req, res) => {
  const plans = db.all('SELECT * FROM plans WHERE visible = 1 ORDER BY sort ASC, id ASC');
  const faqs = db.all('SELECT * FROM faqs WHERE visible = 1 ORDER BY sort ASC, id ASC');
  res.render('pricing', { title: res.locals.t('价格'), plans, faqs });
});

router.get('/nodes', (req, res) => {
  const nodes = db.all('SELECT * FROM nodes WHERE visible = 1 ORDER BY sort ASC, id ASC');
  const online = nodes.filter((n) => n.status === 'online').length;
  res.render('nodes', { title: res.locals.t('线路状态'), nodes, online });
});

router.get('/news', (req, res) => {
  const page = Math.max(1, util.toInt(req.query.page, 1));
  const per = 8;
  const total = db.get('SELECT COUNT(*) AS c FROM posts WHERE published = 1').c;
  const posts = db.all(
    'SELECT * FROM posts WHERE published = 1 ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?',
    per, (page - 1) * per
  );
  res.render('news', { title: res.locals.t('技术日志'), posts, page, pages: Math.max(1, Math.ceil(total / per)), total });
});

router.get('/news/:slug', (req, res, next) => {
  const post = db.get('SELECT * FROM posts WHERE slug = ? AND published = 1', String(req.params.slug));
  if (!post) return next();
  const more = db.all(
    'SELECT id, title, title_en, slug, created_at FROM posts WHERE published = 1 AND id != ? ORDER BY created_at DESC, id DESC LIMIT 4',
    post.id
  );
  res.render('post', { title: res.locals.L(post, 'title'), description: res.locals.L(post, 'summary'), post, more });
});

/* ---------------- 客户账号 ---------------- */

router.get('/login', (req, res) => {
  if (res.locals.user) return res.redirect(res.locals.u('/me'));
  res.render('login', { title: res.locals.t('登录'), error: null, next: util.safePath(req.query.next, '') });
});

router.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const next = util.safePath(req.body.next, '');
  const back = (msg) => res.status(401).render('login', { title: res.locals.t('登录'), error: msg, next });

  if (auth.tooManyAttempts(req.ip)) return back(res.locals.t('尝试次数过多，请稍后再试'));
  const user = db.get('SELECT * FROM users WHERE lower(username) = ? OR lower(email) = ?', email, email);
  const ok = !!user && verifyPassword(password, user.pass_hash);
  auth.noteAttempt(req.ip, ok);
  if (!ok) return back(res.locals.t('账号或密码不对'));

  auth.login(res, user);
  if (user.role === 'admin') return res.redirect('/admin');
  res.redirect(next || res.locals.u('/me'));
});

router.get('/register', (req, res) => {
  if (res.locals.user) return res.redirect(res.locals.u('/me'));
  if (res.locals.s.register_enabled !== '1') return res.status(403).render('error', { title: '未开放注册', code: 403, message: '管理员暂未开放注册。' });
  res.render('register', { title: res.locals.t('注册'), error: null, form: {} });
});

router.post('/register', (req, res) => {
  const s = res.locals.s;
  const form = { email: String(req.body.email || '').trim().toLowerCase(), name: String(req.body.name || '').trim().slice(0, 40) };
  const password = String(req.body.password || '');
  const fail = (msg) => res.status(400).render('register', { title: res.locals.t('注册'), error: msg, form });

  if (s.register_enabled !== '1') return res.status(403).render('error', { title: '未开放注册', code: 403, message: '管理员暂未开放注册。' });
  if (!EMAIL_RE.test(form.email)) return fail(res.locals.t('邮箱格式不对'));
  if (password.length < 8) return fail(res.locals.t('密码至少 8 位'));
  if (db.get('SELECT id FROM users WHERE lower(username) = ? OR lower(email) = ?', form.email, form.email)) {
    return fail(res.locals.t('这个邮箱已经注册过了'));
  }

  const r = db.run(
    "INSERT INTO users(username, email, pass_hash, role, created_at) VALUES(?,?,?,'customer',?)",
    form.email, form.email, hashPassword(password), util.now()
  );
  const user = db.get('SELECT * FROM users WHERE id = ?', Number(r.lastInsertRowid));
  auth.login(res, user);
  res.redirect(res.locals.u('/me'));
});

router.post('/logout', (req, res) => {
  auth.logout(res);
  res.redirect(res.locals.u('/'));
});

router.get('/me', (req, res) => {
  const user = res.locals.user;
  if (!user) return res.redirect(res.locals.u('/login') + '?next=' + encodeURIComponent(res.locals.u('/me')));
  const tickets = db.all('SELECT * FROM tickets WHERE user_id = ? ORDER BY id DESC LIMIT 20', user.id);
  const orders = db.all('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 20', user.id);
  res.render('me', { title: res.locals.t('我的'), tickets, orders, email: user.email || user.username });
});

/* ---------------- 下单 ---------------- */

router.get('/order/:id', (req, res, next) => {
  const plan = db.get('SELECT * FROM plans WHERE id = ? AND visible = 1', util.toInt(req.params.id));
  if (!plan) return next();
  if (res.locals.s.orders_enabled !== '1') {
    return res.status(403).render('error', { title: '未开放下单', code: 403, message: '当前只接受工单咨询，请通过工单联系。' });
  }
  const user = res.locals.user;
  res.render('order', {
    title: res.locals.t('下单') + ' · ' + res.locals.L(plan, 'name'),
    plan,
    form: { name: user ? (user.email || '') : '', contact: user ? (user.email || '') : '', note: '' },
    error: null,
  });
});

router.post('/order', (req, res, next) => {
  const s = res.locals.s;
  const plan = db.get('SELECT * FROM plans WHERE id = ? AND visible = 1', util.toInt(req.body.plan_id));
  if (!plan) return next();
  const months = Math.min(36, Math.max(1, util.toInt(req.body.months, 1)));
  const name = String(req.body.name || '').trim().slice(0, 40);
  const contact = String(req.body.contact || '').trim().slice(0, 80);
  const note = String(req.body.note || '').trim().slice(0, 1000);
  const fail = (msg) =>
    res.status(400).render('order', {
      title: res.locals.t('下单') + ' · ' + res.locals.L(plan, 'name'),
      plan,
      form: { name, contact, note, months },
      error: msg,
    });

  if (s.orders_enabled !== '1') return res.status(403).render('error', { title: '未开放下单', code: 403, message: '当前只接受工单咨询。' });
  if (flood(req.ip)) return fail('提交过于频繁，请 10 分钟后再试。');
  if (name.length < 1) return fail('请填写称呼。');
  if (contact.length < 3) return fail('请填写联系方式。');

  let no = genNo('OD');
  while (db.get('SELECT id FROM orders WHERE no = ?', no)) no = genNo('OD');
  const token = randomToken(16);
  const t = util.now();
  const user = res.locals.user;
  db.run(
    'INSERT INTO orders(no, token, user_id, name, contact, plan_id, plan_name, price, unit, months, amount, status, note, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    no, token, user ? user.id : null, name, contact, plan.id, res.locals.L(plan, 'name'), plan.price, plan.unit, months,
    plan.price, 'pending', note, t, t
  );

  notify.notify(s, {
    subject: `新订单 ${no} · ${res.locals.L(plan, 'name')}`,
    text: `订单号：${no}\n套餐：${res.locals.L(plan, 'name')}（${plan.price}${plan.unit}）\n周期：${months}\n客户：${name}\n联系：${contact}\n备注：${note || '-'}\n时间：${t}`,
    url: res.locals.siteUrl + res.locals.u('/me'),
    kind: 'order',
  });

  res.redirect(res.locals.u('/order/done/' + no) + '?t=' + token);
});

router.get('/order/done/:no', (req, res, next) => {
  const order = db.get('SELECT * FROM orders WHERE no = ?', String(req.params.no).toUpperCase());
  if (!order) return next();
  const token = String(req.query.t || '');
  const owns = res.locals.user && res.locals.user.id === order.user_id;
  if (!owns && token !== order.token) return next();
  res.render('order-done', { title: res.locals.t('订单已提交'), order });
});

/* ---------------- 工单 ---------------- */

function supportLocals(req) {
  return {
    faqs: db.all('SELECT * FROM faqs WHERE visible = 1 ORDER BY sort ASC, id ASC LIMIT 4'),
    categories: CATEGORIES,
  };
}

router.get('/support', (req, res) => {
  const user = res.locals.user;
  res.render('support', {
    title: res.locals.t('提交需求'),
    ...supportLocals(req),
    error: null,
    form: { name: user ? (user.username || '') : '', contact: user ? (user.email || user.username || '') : '' },
  });
});

router.post('/support', (req, res) => {
  const s = res.locals.s;
  const base = supportLocals(req);
  const fail = (msg) =>
    res.status(400).render('support', { title: res.locals.t('提交需求'), ...base, error: msg, form: req.body || {} });

  if (s.tickets_enabled !== '1') return fail('当前未开放在线工单，请通过页脚的联系方式直接联系。');
  if (String(req.body.website || '').trim()) return fail('提交失败，请稍后再试。');
  if (flood(req.ip)) return fail('提交过于频繁，请 10 分钟后再试，或直接通过联系方式找我。');

  const name = String(req.body.name || '').trim().slice(0, 40);
  const contact = String(req.body.contact || '').trim().slice(0, 80);
  const subject = String(req.body.subject || '').trim().slice(0, 120);
  const body = String(req.body.body || '').trim().slice(0, 5000);
  const category = CATEGORIES.includes(req.body.category) ? req.body.category : '其他';

  if (name.length < 1) return fail('请填写称呼。');
  if (contact.length < 3) return fail('请填写能联系上你的方式（微信 / 邮箱 / Telegram）。');
  if (subject.length < 3) return fail('请用一句话说明需求。');
  if (body.length < 10) return fail('请把需求写得具体一点（至少 10 个字）。');

  let no = genNo('NF');
  while (db.get('SELECT id FROM tickets WHERE no = ?', no)) no = genNo('NF');
  const token = randomToken(16);
  const t = util.now();
  const user = res.locals.user;
  db.run(
    'INSERT INTO tickets(no, token, user_id, name, contact, category, subject, body, status, ip, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
    no, token, user ? user.id : null, name, contact, category, subject, body, 'open', String(req.ip || '').slice(0, 64), t, t
  );

  if (s.notify_on_ticket === '1') {
    notify.notify(s, {
      subject: `新工单 ${no} · ${subject}`,
      text: `工单：${no}\n类型：${category}\n客户：${name}（${contact}）\n主题：${subject}\n\n${body}\n\n后台：${res.locals.siteUrl}/admin/tickets`,
      url: res.locals.siteUrl + res.locals.u('/ticket/' + no) + '?t=' + token,
      kind: 'ticket',
    });
  }

  res.redirect(res.locals.u('/ticket/' + encodeURIComponent(no)) + '?t=' + token + '&new=1');
});

router.post('/ticket/lookup', (req, res) => {
  const no = String(req.body.no || '').trim().toUpperCase();
  const contact = String(req.body.contact || '').trim();
  const row = no ? db.get('SELECT no, token, contact FROM tickets WHERE no = ?', no) : null;
  if (!row || row.contact.toLowerCase() !== contact.toLowerCase()) {
    return res.status(404).render('error', {
      title: '查不到工单',
      code: 404,
      message: '工单号与联系方式对不上。请检查后重试，或直接通过联系方式联系我。',
    });
  }
  res.redirect(res.locals.u('/ticket/' + encodeURIComponent(row.no)) + '?t=' + row.token);
});

router.get('/ticket/:no', (req, res, next) => {
  const row = db.get('SELECT * FROM tickets WHERE no = ?', String(req.params.no).toUpperCase());
  if (!row) return next();
  const owns = res.locals.user && res.locals.user.id === row.user_id;
  if (!owns && String(req.query.t || '') !== row.token) return next();
  const messages = db.all('SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY id ASC', row.id);
  res.render('ticket', {
    title: res.locals.t('工单') + ' ' + row.no,
    ticket: row,
    messages,
    token: row.token,
    isNew: req.query.new === '1',
  });
});

router.post('/ticket/:no/reply', (req, res, next) => {
  const row = db.get('SELECT * FROM tickets WHERE no = ?', String(req.params.no).toUpperCase());
  const token = String(req.body.t || '');
  if (!row) return next();
  const owns = res.locals.user && res.locals.user.id === row.user_id;
  if (!owns && token !== row.token) return next();

  const body = String(req.body.body || '').trim().slice(0, 5000);
  if (body.length < 1) return res.redirect(res.locals.u('/ticket/' + encodeURIComponent(row.no)) + '?t=' + token);

  db.run('INSERT INTO ticket_messages(ticket_id, role, body, created_at) VALUES(?,?,?,?)', row.id, 'user', body, util.now());
  db.run("UPDATE tickets SET status = 'open', updated_at = ? WHERE id = ?", util.now(), row.id);

  const s = res.locals.s;
  if (s.notify_on_ticket_reply === '1') {
    notify.notify(s, {
      subject: `工单回复 ${row.no} · ${row.subject}`,
      text: `工单：${row.no}\n客户：${row.name}（${row.contact}）\n回复：\n${body}\n\n后台：${res.locals.siteUrl}/admin/tickets/${row.id}`,
      url: res.locals.siteUrl + '/admin/tickets/' + row.id,
      kind: 'ticket_reply',
    });
  }
  res.redirect(res.locals.u('/ticket/' + encodeURIComponent(row.no)) + '?t=' + token);
});

router.post('/ticket/:no/close', (req, res, next) => {
  const row = db.get('SELECT * FROM tickets WHERE no = ?', String(req.params.no).toUpperCase());
  if (!row) return next();
  const owns = res.locals.user && res.locals.user.id === row.user_id;
  if (!owns && String(req.body.t || '') !== row.token) return next();
  db.run("UPDATE tickets SET status = 'closed', updated_at = ? WHERE id = ?", util.now(), row.id);
  res.redirect(res.locals.u('/ticket/' + encodeURIComponent(row.no)));
});

/* ---------------- SEO ---------------- */

router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    ['User-agent: *', 'Disallow: /admin', 'Disallow: /ticket/', 'Disallow: /me', 'Allow: /', '', 'Sitemap: ' + res.locals.siteUrl + '/sitemap.xml', ''].join('\n')
  );
});

router.get('/sitemap.xml', (req, res) => {
  const base = res.locals.siteUrl;
  const pages = ['/', '/services', '/pricing', '/nodes', '/news', '/support'];
  const urls = [];
  for (const p of pages) {
    urls.push({ loc: base + p, pri: p === '/' ? '1.0' : '0.7' });
    urls.push({ loc: base + '/en' + (p === '/' ? '' : p), pri: '0.6' });
  }
  for (const post of db.all('SELECT slug, updated_at, created_at FROM posts WHERE published = 1 ORDER BY id DESC LIMIT 500')) {
    const last = (post.updated_at || post.created_at || '').slice(0, 10);
    urls.push({ loc: base + '/news/' + post.slug, lastmod: last, pri: '0.6' });
    urls.push({ loc: base + '/en/news/' + post.slug, lastmod: last, pri: '0.5' });
  }
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + u.loc + '</loc>' + (u.lastmod ? '<lastmod>' + u.lastmod + '</lastmod>' : '') + '<priority>' + u.pri + '</priority></url>').join('\n') +
    '\n</urlset>\n';
  res.type('application/xml').send(body);
});

module.exports = router;
module.exports.CATEGORIES = CATEGORIES;
