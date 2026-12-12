'use strict';

const fs = require('node:fs');
const path = require('node:path');

/** 极简 .env 读取（避免额外依赖） */
(function loadEnv() {
  const file = path.join(__dirname, '.env');
  let raw = '';
  try { raw = fs.readFileSync(file, 'utf8'); } catch { return; }
  for (const line of raw.split('\n')) {
    const s = line.trim();
    if (!s || s.startsWith('#')) continue;
    const i = s.indexOf('=');
    if (i < 0) continue;
    const k = s.slice(0, i).trim();
    let v = s.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!(k in process.env)) process.env[k] = v;
  }
})();

const express = require('express');
const multer = require('multer');

const db = require('./lib/db');
const auth = require('./lib/auth');
const util = require('./lib/util');
const md = require('./lib/md');
const i18n = require('./lib/i18n');
const probe = require('./lib/probe');
const { STATUS_TEXT, TICKET_STATUS, ORDER_STATUS } = require('./lib/entities');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');

app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(express.json({ limit: '1mb' }));

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, db.UPLOAD_DIR),
    filename: (req, file, cb) => {
      const ext = (path.extname(file.originalname) || '').toLowerCase();
      const ok = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico'].includes(ext);
      cb(null, 'img-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + (ok ? ext : '.png'));
    },
  }),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(png|jpe?g|webp|gif|svg\+xml|x-icon)$/.test(file.mimetype || '');
    cb(ok ? null : new Error('只支持图片文件'), ok);
  },
});

app.use(express.static(path.join(__dirname, 'public'), { maxAge: '2d', index: false }));
app.use('/uploads', express.static(db.UPLOAD_DIR, { maxAge: '7d' }));

// /en 前缀：去掉前缀后照常路由，locale 交给模板
app.use((req, res, next) => {
  const p = req.path;
  if (p === i18n.PREFIX || p.startsWith(i18n.PREFIX + '/')) {
    res.locals.locale = 'en';
    req.url = (p === i18n.PREFIX ? '/' : p.slice(i18n.PREFIX.length)) + req.url.slice(p.length);
  }
  next();
});

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use((req, res, next) => {
  if (req.method === 'POST' && !auth.sameOrigin(req)) {
    return res.status(403).type('text/plain').send('跨站请求被拒绝');
  }
  next();
});

app.use((req, res, next) => {
  const locale = res.locals.locale === 'en' ? 'en' : i18n.ZH_SITE;
  const tr = i18n.make(locale);
  const base = locale === 'en' ? i18n.PREFIX : '';
  const cleanPath = req.path;

  res.locals.s = db.getSettings();
  res.locals.user = auth.currentUser(req, db);
  res.locals.csrf = auth.csrfToken(req);
  res.locals.currentPath = cleanPath;
  res.locals.locale = locale;
  res.locals.t = tr.t;
  res.locals.L = tr.pick;
  res.locals.lines = tr.lines;
  res.locals.base = base;
  res.locals.u = (p) => {
    if (typeof p !== 'string' || !p.startsWith('/')) return p;
    if (locale !== 'en') return p;
    return i18n.PREFIX + (p === '/' ? '' : p);
  };
  res.locals.altUrl = locale === 'en' ? (cleanPath === '/' ? '/' : cleanPath) : (cleanPath === '/' ? i18n.PREFIX : i18n.PREFIX + cleanPath);
  res.locals.md = md.render;
  res.locals.splitLines = util.splitLines;
  res.locals.fmtDate = util.fmtDate;
  res.locals.fmtDateTime = util.fmtDateTime;
  res.locals.truncate = util.truncate;
  res.locals.STATUS_TEXT = STATUS_TEXT;
  res.locals.TICKET_STATUS = TICKET_STATUS;
  res.locals.ORDER_STATUS = ORDER_STATUS;
  res.locals.year = new Date().getFullYear();
  res.locals.siteUrl = (req.protocol + '://' + req.get('host')).replace(/\/$/, '');
  next();
});

app.get('/healthz', (req, res) => res.type('text/plain').send('ok'));

app.use('/', require('./routes/site'));
app.use('/admin', require('./routes/admin')({ upload }));

app.use((req, res) => {
  res.status(404).render('error', { title: res.locals.t('页面不存在'), code: 404, message: res.locals.t('这个地址没有内容，可能已经删掉了。') });
});

app.use((err, req, res, next) => {
  console.error('[error]', err && err.message ? err.message : err);
  const code = err && err.status === 413 ? 413 : 500;
  res.status(code).render('error', {
    title: code === 413 ? '文件过大' : '服务端错误',
    code,
    message: code === 413 ? '上传的文件超过了 4MB。' : '出了点问题，已经记录到服务端日志。',
  });
});

const server = app.listen(PORT, HOST, () => {
  const shown = HOST === '0.0.0.0' ? '127.0.0.1' : HOST;
  const s = db.getSettings();
  console.log('');
  console.log('  ' + s.site_name + ' 已启动');
  console.log('  前台  http://' + shown + ':' + PORT + '/');
  console.log('  英文  http://' + shown + ':' + PORT + '/en');
  console.log('  后台  http://' + shown + ':' + PORT + '/admin');
  console.log('  数据  ' + db.DB_FILE);
  console.log('');
  probe.start();
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    probe.stop();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000);
  });
}

module.exports = app;
