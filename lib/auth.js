'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { now, toBool } = require('./util');

const COOKIE = 'nf_sid';
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;

function loadSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) return process.env.SESSION_SECRET;
  const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, '..', 'data');
  const file = path.join(dataDir, 'secret');
  try {
    const s = fs.readFileSync(file, 'utf8').trim();
    if (s.length >= 16) return s;
  } catch { /* 首次运行 */ }
  fs.mkdirSync(dataDir, { recursive: true });
  const s = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(file, s, { mode: 0o600 });
  return s;
}

const SECRET = loadSecret();

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return body + '.' + sig;
}

function unsign(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const want = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(want);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || typeof payload.e !== 'number' || payload.e < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie;
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sidOf(req) {
  const tok = parseCookies(req)[COOKIE];
  const p = tok ? unsign(tok) : null;
  return p && p.id ? String(p.id) : null;
}

/** 每次请求解析当前管理员；密码改动后旧会话自动失效 */
function currentUser(req, db) {
  const raw = parseCookies(req)[COOKIE];
  const p = raw ? unsign(raw) : null;
  if (!p || !p.id) return null;
  if (p.e < Date.now()) return null;
  const user = db.get('SELECT id, username, email, pass_hash, role FROM users WHERE id = ?', p.id);
  if (!user) return null;
  if (p.p !== user.pass_hash.slice(0, 12)) return null;
  return { id: user.id, username: user.username, email: user.email || '', role: user.role || 'customer' };
}

function login(res, user) {
  const token = sign({ id: user.id, p: user.pass_hash.slice(0, 12), e: Date.now() + MAX_AGE_MS });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_MS,
    secure: process.env.COOKIE_SECURE === '1',
  });
}

function logout(res) {
  res.clearCookie(COOKIE, { path: '/' });
}

/** 每个会话一个 CSRF 令牌（未登录时按 IP 区分） */
function csrfToken(req) {
  const base = sidOf(req) || 'anon';
  return crypto.createHmac('sha256', SECRET).update('csrf|' + base).digest('hex').slice(0, 32);
}

function checkCsrf(req) {
  const sent = (req.body && req.body._csrf) || req.get('x-csrf-token') || '';
  const want = csrfToken(req);
  if (sent.length !== want.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(want));
}

/** 同源校验：带 Origin/Referer 的写请求必须与本站一致 */
function sameOrigin(req) {
  const hosts = [req.get('host'), req.get('x-forwarded-host')].filter(Boolean);
  const src = req.get('origin') || req.get('referer');
  if (!src) return true;
  try {
    return hosts.includes(new URL(src).host);
  } catch {
    return false;
  }
}

/** 登录失败限流（内存计数，按 IP） */
const attempts = new Map();
function tooManyAttempts(ip) {
  const rec = attempts.get(ip);
  if (!rec) return false;
  if (rec.until > Date.now()) return rec.count >= 8;
  attempts.delete(ip);
  return false;
}
function noteAttempt(ip, ok) {
  if (ok) { attempts.delete(ip); return; }
  const rec = attempts.get(ip) || { count: 0, until: 0 };
  rec.count += 1;
  rec.until = Date.now() + 10 * 60 * 1000;
  attempts.set(ip, rec);
  if (attempts.size > 5000) attempts.clear();
}

module.exports = {
  COOKIE, SECRET, sign, unsign, parseCookies, currentUser, login, logout, csrfToken, checkCsrf,
  sameOrigin, tooManyAttempts, noteAttempt, toBool, now,
};
