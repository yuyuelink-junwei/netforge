'use strict';

const express = require('express');
const db = require('../lib/db');
const auth = require('../lib/auth');
const util = require('../lib/util');
const { ENTITIES, TICKET_STATUS, ORDER_STATUS } = require('../lib/entities');
const notify = require('../lib/notify');
const probe = require('../lib/probe');
const { GROUPS } = require('../lib/settings');
const { hashPassword, verifyPassword } = require('../lib/password');

module.exports = function adminRoutes({ upload }) {
  const r = express.Router();

  const authOnly = (req, res, next) => {
    if (!res.locals.user) return res.redirect('/admin/login');
    if (res.locals.user.role !== 'admin') {
      return res.status(403).render('error', { title: '没有权限', code: 403, message: '这个账号不是管理员。' });
    }
    next();
  };
  const csrfOnly = (req, res, next) => {
    if (req.method === 'POST' && !auth.checkCsrf(req)) {
      return res.status(403).render('error', { title: '请求已失效', code: 403, message: '页面停留太久或令牌不匹配，请返回后重新提交。' });
    }
    next();
  };
  // 普通路由：先鉴权再校验 CSRF
  const need = (req, res, next) => authOnly(req, res, () => csrfOnly(req, res, next));

  /* ---------- 登录 ---------- */

  r.get('/login', (req, res) => {
    if (res.locals.user && res.locals.user.role === 'admin') return res.redirect('/admin');
    res.render('admin/login', { title: '后台登录', error: null, username: '', changed: req.query.changed === '1' });
  });

  r.post('/login', (req, res) => {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    const back = (msg) =>
      res.status(401).render('admin/login', { title: '后台登录', error: msg, username, changed: false });

    if (!auth.checkCsrf(req)) return back('页面已过期，请重新提交。');
    if (auth.tooManyAttempts(req.ip)) return back('尝试次数过多，请 10 分钟后再试。');

    const user = db.get('SELECT * FROM users WHERE username = ?', username);
    const ok = !!user && user.role === 'admin' && verifyPassword(password, user.pass_hash);
    auth.noteAttempt(req.ip, ok);
    if (!ok) return back('账号或密码不对。');

    auth.login(res, user);
    res.redirect('/admin');
  });

  r.post('/logout', need, (req, res) => {
    auth.logout(res);
    res.redirect('/admin/login');
  });

  /* ---------- 概览 ---------- */

  r.get('/', need, (req, res) => {
    const stats = {
      ticketsOpen: db.get("SELECT COUNT(*) AS c FROM tickets WHERE status != 'closed'").c,
      ticketsAll: db.get('SELECT COUNT(*) AS c FROM tickets').c,
      ordersOpen: db.get("SELECT COUNT(*) AS c FROM orders WHERE status IN ('pending','paid')").c,
      posts: db.get('SELECT COUNT(*) AS c FROM posts').c,
      services: db.get('SELECT COUNT(*) AS c FROM services').c,
      nodesOnline: db.get("SELECT COUNT(*) AS c FROM nodes WHERE status = 'online' AND visible = 1").c,
    };
    const tickets = db.all('SELECT * FROM tickets ORDER BY (status = \'closed\') ASC, id DESC LIMIT 8');
    const posts = db.all('SELECT id, title, published, created_at FROM posts ORDER BY id DESC LIMIT 5');
    res.render('admin/dashboard', { title: '概览', stats, tickets, posts });
  });

  /* ---------- 内容增删改（通用） ---------- */

  const cfgOf = (req) => ENTITIES[req.params.ent] || null;

  r.get('/e/:ent', need, (req, res, next) => {
    const cfg = cfgOf(req);
    if (!cfg) return next();
    const rows = db.all(`SELECT * FROM ${cfg.table} ORDER BY ${cfg.order}`);
    res.render('admin/list', {
      title: cfg.label, ent: req.params.ent, cfg, rows,
      done: req.query.done === '1',
      probeResult: String(req.query.probe || ''),
    });
  });

  r.get('/e/:ent/new', need, (req, res, next) => {
    const cfg = cfgOf(req);
    if (!cfg) return next();
    const row = {};
    for (const f of cfg.fields) row[f.name] = f.def != null ? f.def : '';
    res.render('admin/form', { title: '新增' + cfg.label, ent: req.params.ent, cfg, row, isNew: true, error: null });
  });

  r.get('/e/:ent/:id/edit', need, (req, res, next) => {
    const cfg = cfgOf(req);
    if (!cfg) return next();
    const row = db.get(`SELECT * FROM ${cfg.table} WHERE id = ?`, util.toInt(req.params.id));
    if (!row) return next();
    res.render('admin/form', { title: '编辑' + cfg.label, ent: req.params.ent, cfg, row, isNew: false, error: null });
  });

  r.post('/e/:ent/save', authOnly, upload.any(), csrfOnly, (req, res, next) => {
    const cfg = cfgOf(req);
    if (!cfg) return next();
    const ent = req.params.ent;
    const id = util.toInt(req.body.id, 0);
    const values = {};

    for (const f of cfg.fields) {
      if (f.type === 'checkbox') {
        values[f.name] = req.body[f.name] ? 1 : 0;
      } else if (f.type === 'number') {
        values[f.name] = util.toInt(req.body[f.name], 0);
      } else {
        values[f.name] = String(req.body[f.name] == null ? '' : req.body[f.name]).trim();
      }
    }

    // 图片字段：上传文件优先
    for (const f of cfg.fields) {
      if (f.type !== 'image') continue;
      const file = (req.files || []).find((x) => x.fieldname === f.name + '_file');
      if (file) values[f.name] = '/uploads/' + file.filename;
    }

    // 必填校验
    const missing = cfg.fields.filter((f) => f.required && !String(values[f.name] || '').trim());
    const renderErr = (msg) =>
      res.status(400).render('admin/form', {
        title: (id ? '编辑' : '新增') + cfg.label, ent, cfg, row: { ...values, id }, isNew: !id, error: msg,
      });

    if (missing.length) return renderErr('请填写：' + missing.map((f) => f.label).join('、'));

    if (ent === 'posts') {
      values.slug = util.slugify(values.slug || values.title);
      values.updated_at = util.now();
      const clash = db.get('SELECT id FROM posts WHERE slug = ? AND id != ?', values.slug, id);
      if (clash) values.slug = values.slug + '-' + Date.now().toString(36);
      if (!id) values.created_at = util.now();
    }
    if (ent === 'nodes') values.updated_at = util.now();

    try {
      if (id) {
        const keys = Object.keys(values);
        db.run(
          `UPDATE ${cfg.table} SET ${keys.map((k) => k + ' = ?').join(', ')} WHERE id = ?`,
          ...keys.map((k) => values[k]), id
        );
      } else {
        const keys = Object.keys(values);
        db.run(
          `INSERT INTO ${cfg.table}(${keys.join(', ')}) VALUES(${keys.map(() => '?').join(', ')})`,
          ...keys.map((k) => values[k])
        );
      }
    } catch (err) {
      return renderErr('保存失败：' + (err.message || '未知错误'));
    }

    res.redirect(`/admin/e/${ent}?done=1`);
  });

  r.post('/e/:ent/:id/toggle', need, (req, res, next) => {
    const cfg = cfgOf(req);
    if (!cfg) return next();
    const field = String(req.body.field || '');
    const ok = cfg.fields.find((f) => f.name === field && f.type === 'checkbox');
    if (!ok) return res.status(400).send('字段不支持');
    const id = util.toInt(req.params.id);
    const row = db.get(`SELECT ${field} AS v FROM ${cfg.table} WHERE id = ?`, id);
    if (!row) return next();
    db.run(`UPDATE ${cfg.table} SET ${field} = ? WHERE id = ?`, row.v ? 0 : 1, id);
    res.redirect('back');
  });

  r.post('/e/:ent/:id/delete', need, (req, res, next) => {
    const cfg = cfgOf(req);
    if (!cfg) return next();
    db.run(`DELETE FROM ${cfg.table} WHERE id = ?`, util.toInt(req.params.id));
    res.redirect(`/admin/e/${req.params.ent}?done=1`);
  });

  /* ---------- 站点设置 ---------- */

  r.get('/settings', need, (req, res) => {
    res.render('admin/settings', {
      title: '站点设置',
      groups: GROUPS,
      values: db.getSettings(true),
      done: req.query.done === '1',
      error: req.query.error || null,
      notifyResult: String(req.query.notify || ''),
      account: res.locals.user,
    });
  });

  r.post('/settings', need, (req, res) => {
    for (const g of GROUPS) {
      for (const it of g.items) {
        if (it.type === 'switch') {
          db.setSetting(it.k, req.body[it.k] ? '1' : '0');
          continue;
        }
        // 未提交的文本字段保持原值，避免残缺表单把设置清空
        if (!Object.prototype.hasOwnProperty.call(req.body, it.k)) continue;
        db.setSetting(it.k, String(req.body[it.k] == null ? '' : req.body[it.k]).trim().slice(0, 8000));
      }
    }
    db.getSettings(true);
    probe.start();
    res.redirect('/admin/settings?done=1');
  });

  r.post('/password', need, (req, res) => {
    const user = db.get('SELECT * FROM users WHERE id = ?', res.locals.user.id);
    const oldPass = String(req.body.old || '');
    const next = String(req.body.next || '');
    const again = String(req.body.again || '');
    const back = (msg) => res.redirect('/admin/settings?error=' + encodeURIComponent(msg));

    if (!verifyPassword(oldPass, user.pass_hash)) return back('当前密码不对');
    if (next.length < 8) return back('新密码至少 8 位');
    if (next !== again) return back('两次输入的新密码不一致');

    db.run('UPDATE users SET pass_hash = ? WHERE id = ?', hashPassword(next), user.id);
    auth.logout(res);
    res.redirect('/admin/login?changed=1');
  });

  /* ---------- 上传 ---------- */

  r.post('/upload', authOnly, upload.single('file'), csrfOnly, (req, res) => {
    if (!req.file) return res.status(400).json({ error: '没有收到文件' });
    res.json({ url: '/uploads/' + req.file.filename });
  });

  /* ---------- 工单 ---------- */

  r.get('/tickets', need, (req, res) => {
    const filter = String(req.query.status || '');
    const where = ['open', 'pending', 'closed'].includes(filter) ? 'WHERE status = ?' : '';
    const params = where ? [filter] : [];
    const rows = db.all(`SELECT * FROM tickets ${where} ORDER BY (status = 'closed') ASC, id DESC LIMIT 200`, ...params);
    const counts = {
      all: db.get('SELECT COUNT(*) AS c FROM tickets').c,
      open: db.get("SELECT COUNT(*) AS c FROM tickets WHERE status = 'open'").c,
      pending: db.get("SELECT COUNT(*) AS c FROM tickets WHERE status = 'pending'").c,
      closed: db.get("SELECT COUNT(*) AS c FROM tickets WHERE status = 'closed'").c,
    };
    res.render('admin/tickets', { title: '工单', rows, filter, counts });
  });

  r.get('/tickets/:id', need, (req, res, next) => {
    const t = db.get('SELECT * FROM tickets WHERE id = ?', util.toInt(req.params.id));
    if (!t) return next();
    const messages = db.all('SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY id ASC', t.id);
    res.render('admin/ticket', { title: '工单 ' + t.no, t, messages, done: req.query.done === '1' });
  });

  r.post('/tickets/:id/reply', need, (req, res, next) => {
    const t = db.get('SELECT * FROM tickets WHERE id = ?', util.toInt(req.params.id));
    if (!t) return next();
    const body = String(req.body.body || '').trim().slice(0, 5000);
    if (!body) return res.redirect('/admin/tickets/' + t.id);
    db.run('INSERT INTO ticket_messages(ticket_id, role, body, created_at) VALUES(?,?,?,?)', t.id, 'admin', body, util.now());
    const status = t.status === 'closed' ? 'closed' : 'pending';
    db.run('UPDATE tickets SET status = ?, updated_at = ? WHERE id = ?', status, util.now(), t.id);
    res.redirect('/admin/tickets/' + t.id + '?done=1');
  });

  r.post('/tickets/:id/status', need, (req, res, next) => {
    const t = db.get('SELECT * FROM tickets WHERE id = ?', util.toInt(req.params.id));
    if (!t) return next();
    const status = String(req.body.status || '');
    if (!TICKET_STATUS[status]) return res.status(400).send('状态不支持');
    db.run('UPDATE tickets SET status = ?, updated_at = ? WHERE id = ?', status, util.now(), t.id);
    res.redirect('/admin/tickets/' + t.id);
  });

  r.post('/tickets/:id/delete', need, (req, res, next) => {
    const t = db.get('SELECT * FROM tickets WHERE id = ?', util.toInt(req.params.id));
    if (!t) return next();
    db.run('DELETE FROM ticket_messages WHERE ticket_id = ?', t.id);
    db.run('DELETE FROM tickets WHERE id = ?', t.id);
    res.redirect('/admin/tickets');
  });


  /* ---------- 订单 ---------- */

  r.get('/orders', need, (req, res) => {
    const filter = String(req.query.status || '');
    const where = ORDER_STATUS[filter] ? 'WHERE status = ?' : '';
    const rows = db.all(`SELECT * FROM orders ${where} ORDER BY id DESC LIMIT 200`, ...(where ? [filter] : []));
    const counts = { all: db.get('SELECT COUNT(*) AS c FROM orders').c };
    for (const k of Object.keys(ORDER_STATUS)) counts[k] = db.get('SELECT COUNT(*) AS c FROM orders WHERE status = ?', k).c;
    res.render('admin/orders', { title: '订单', rows, filter, counts });
  });

  r.get('/orders/:id', need, (req, res, next) => {
    const o = db.get('SELECT * FROM orders WHERE id = ?', util.toInt(req.params.id));
    if (!o) return next();
    res.render('admin/order', { title: '订单 ' + o.no, o, done: req.query.done === '1' });
  });

  r.post('/orders/:id', need, (req, res, next) => {
    const o = db.get('SELECT * FROM orders WHERE id = ?', util.toInt(req.params.id));
    if (!o) return next();
    const status = String(req.body.status || o.status);
    if (!ORDER_STATUS[status]) return res.status(400).send('状态不支持');
    const adminNote = String(req.body.admin_note == null ? o.admin_note : req.body.admin_note).slice(0, 2000);
    db.run('UPDATE orders SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?', status, adminNote, util.now(), o.id);
    res.redirect('/admin/orders/' + o.id + '?done=1');
  });

  r.post('/orders/:id/delete', need, (req, res, next) => {
    const o = db.get('SELECT * FROM orders WHERE id = ?', util.toInt(req.params.id));
    if (!o) return next();
    db.run('DELETE FROM orders WHERE id = ?', o.id);
    res.redirect('/admin/orders');
  });

  /* ---------- 通知与探活 ---------- */

  r.post('/notify/test', need, async (req, res) => {
    const s = db.getSettings(true);
    const results = await notify.notify(s, {
      subject: '通知测试 · ' + s.site_name,
      text: '这是一条来自 ' + s.site_name + ' 后台的测试通知。时间：' + util.now(),
      kind: 'test',
    });
    const summary = results
      .map((x) => (x.skipped ? x.channel + ' 未配置' : x.error ? x.channel + ' 失败：' + x.error : x.channel + ' 成功'))
      .join('；');
    res.redirect('/admin/settings?notify=' + encodeURIComponent(summary));
  });

  r.post('/probe/run', need, async (req, res) => {
    const out = await probe.runRound();
    const summary = out.length ? out.map((x) => x.name + (x.ok ? ' ✓ ' + x.rtt + 'ms' : ' ✗')).join('，') : '没有需要探测的线路';
    res.redirect('/admin/e/nodes?done=1&probe=' + encodeURIComponent(summary));
  });

  return r;
};
