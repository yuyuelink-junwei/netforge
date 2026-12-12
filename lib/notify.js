'use strict';

/** 工单 / 订单通知：Telegram、SMTP 邮件、通用 Webhook。异步发送，失败只记日志。 */

function timeout(ms, promise) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

async function sendTelegram(s, text) {
  const token = (s.notify_tg_token || '').trim();
  const chat = (s.notify_tg_chat || '').trim();
  if (!token || !chat) return { channel: 'telegram', skipped: true };
  const res = await timeout(
    10000,
    fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    })
  );
  if (!res.ok) throw new Error('telegram HTTP ' + res.status);
  return { channel: 'telegram', ok: true };
}

async function sendMail(s, subject, text) {
  const to = (s.notify_mail_to || '').trim();
  const host = (s.notify_smtp_host || '').trim();
  if (!to || !host) return { channel: 'mail', skipped: true };

  let nodemailer;
  try {
    nodemailer = require('nodemailer');
  } catch {
    throw new Error('未安装 nodemailer，邮件通知不可用');
  }
  const transport = nodemailer.createTransport({
    host,
    port: Number(s.notify_smtp_port || 465),
    secure: s.notify_smtp_secure === '1',
    auth: s.notify_smtp_user ? { user: s.notify_smtp_user, pass: s.notify_smtp_pass || '' } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  await timeout(20000, transport.sendMail({
    from: s.notify_smtp_user || s.contact_email || 'noreply@localhost',
    to,
    subject,
    text,
  }));
  return { channel: 'mail', ok: true };
}

async function sendWebhook(s, payload) {
  const url = (s.notify_webhook || '').trim();
  if (!url) return { channel: 'webhook', skipped: true };
  const res = await timeout(
    8000,
    fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
  );
  if (!res.ok) throw new Error('webhook HTTP ' + res.status);
  return { channel: 'webhook', ok: true };
}

/** 发送到所有已配置渠道，返回各渠道结果（不抛错） */
async function notify(s, { subject, text, url = '', kind = 'notify' }) {
  const jobs = [
    sendTelegram(s, text).catch((e) => ({ channel: 'telegram', error: e.message })),
    sendMail(s, subject, text).catch((e) => ({ channel: 'mail', error: e.message })),
    sendWebhook(s, { kind, subject, text, url, at: new Date().toISOString() }).catch((e) => ({ channel: 'webhook', error: e.message })),
  ];
  const results = await Promise.all(jobs);
  for (const r of results) {
    if (r.error) console.warn('[notify]', r.channel, r.error);
  }
  return results;
}

module.exports = { notify, sendTelegram, sendMail, sendWebhook };
