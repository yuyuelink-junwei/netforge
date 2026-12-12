'use strict';

const net = require('node:net');
const http = require('node:http');
const https = require('node:https');
const db = require('./db');
const util = require('./util');

/** 单次探测：返回 { ok, rtt } */
function probeOnce(node, timeoutMs) {
  return new Promise((resolve) => {
    const started = Date.now();
    const done = (ok) => resolve({ ok, rtt: Date.now() - started });
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      done(ok);
    };

    try {
      if (node.probe_type === 'http') {
        const u = new URL(node.probe_target);
        const lib = u.protocol === 'https:' ? https : http;
        const req = lib.request(
          { method: 'GET', hostname: u.hostname, port: u.port || (u.protocol === 'https:' ? 443 : 80), path: u.pathname + u.search, headers: { 'user-agent': 'netforge-probe/1.0' }, rejectUnauthorized: false, timeout: timeoutMs },
          (res) => {
            res.resume();
            finish(res.statusCode > 0 && res.statusCode < 500);
          }
        );
        req.on('timeout', () => { req.destroy(); finish(false); });
        req.on('error', () => finish(false));
        req.end();
        return;
      }

      // 默认 tcp
      const raw = String(node.probe_target || '').trim();
      if (!raw) return finish(false);
      const idx = raw.lastIndexOf(':');
      const host = idx > 0 ? raw.slice(0, idx) : raw;
      const port = idx > 0 ? Number(raw.slice(idx + 1)) : 443;
      const sock = net.connect({ host, port: Number.isFinite(port) ? port : 443 });
      sock.setTimeout(timeoutMs);
      sock.on('connect', () => { sock.destroy(); finish(true); });
      sock.on('timeout', () => { sock.destroy(); finish(false); });
      sock.on('error', () => finish(false));
    } catch {
      finish(false);
    }
  });
}

/** 探测一条线路并把结果写库 */
async function probeNode(node, timeoutMs) {
  const { ok, rtt } = await probeOnce(node, timeoutMs);
  const t = util.now();
  if (ok) {
    db.run(
      "UPDATE nodes SET latency = ?, status = CASE WHEN status = 'maintenance' THEN status ELSE 'online' END, probe_fails = 0, checked_at = ?, updated_at = ? WHERE id = ?",
      Math.max(1, rtt), t, t, node.id
    );
  } else {
    const fails = (node.probe_fails || 0) + 1;
    db.run(
      "UPDATE nodes SET probe_fails = ?, status = CASE WHEN status = 'maintenance' THEN status WHEN ? >= 3 THEN 'offline' ELSE status END, checked_at = ?, updated_at = ? WHERE id = ?",
      fails, fails, t, t, node.id
    );
  }
  return { id: node.id, name: node.name, ok, rtt };
}

let running = false;
let timer = null;

async function runRound() {
  if (running) return [];
  running = true;
  const out = [];
  try {
    const s = db.getSettings(true);
    const timeoutMs = Math.max(500, util.toInt(s.probe_timeout, 3000));
    const nodes = db.all(
      "SELECT * FROM nodes WHERE probe_enabled = 1 AND probe_type IN ('tcp','http') AND probe_target != '' AND status != 'maintenance'"
    );
    for (const node of nodes) {
      out.push(await probeNode(node, timeoutMs));
    }
  } catch (err) {
    console.warn('[probe]', err.message);
  } finally {
    running = false;
  }
  return out;
}

function start() {
  stop();
  const s = db.getSettings(true);
  if (s.probe_enabled !== '1') {
    console.log('[probe] 自动探活未启用');
    return;
  }
  const interval = Math.max(15, util.toInt(s.probe_interval, 60)) * 1000;
  timer = setInterval(runRound, interval);
  timer.unref && timer.unref();
  const kick = setTimeout(runRound, 4000);
  if (kick.unref) kick.unref();
  console.log('[probe] 已启用，每 ' + interval / 1000 + ' 秒探测一次');
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { start, stop, runRound, probeOnce, probeNode };
