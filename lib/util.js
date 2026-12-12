'use strict';

function pad(n) {
  return String(n).padStart(2, '0');
}

/** 本地时间戳，格式 2026-12-13 09:30:00 */
function now() {
  const d = new Date();
  return (
    d.getFullYear() +
    '-' + pad(d.getMonth() + 1) +
    '-' + pad(d.getDate()) +
    ' ' + pad(d.getHours()) +
    ':' + pad(d.getMinutes()) +
    ':' + pad(d.getSeconds())
  );
}

/** 多行文本 -> 数组（用于「卖点」这类字段） */
function splitLines(s) {
  return String(s || '')
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/** 生成 URL 片段；中文标题退回 p+时间戳 */
function slugify(s) {
  const cleaned = String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (cleaned || 'p' + Date.now().toString(36)).slice(0, 64);
}

function fmtDate(s) {
  return String(s || '').slice(0, 10);
}

function fmtDateTime(s) {
  return String(s || '').slice(0, 16).replace('T', ' ');
}

function truncate(s, n = 90) {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n) + '…' : t;
}

function toInt(v, def = 0) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : def;
}

function toBool(v) {
  return v === true || v === '1' || v === 'on' || v === 'true' ? 1 : 0;
}

/** 站内安全跳转：只接受 / 开头的相对路径 */
function safePath(v, fallback = '/') {
  const s = String(v || '');
  return /^\/(?!\/)/.test(s) ? s : fallback;
}

module.exports = { now, pad, splitLines, slugify, fmtDate, fmtDateTime, truncate, toInt, toBool, safePath };
