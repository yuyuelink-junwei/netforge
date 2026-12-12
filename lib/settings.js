'use strict';

/**
 * 站点可配置项定义：后台「站点设置」按这里的定义自动生成表单。
 * type: text | textarea | switch | number
 */
const GROUPS = [
  {
    group: '基础信息',
    items: [
      { k: 'site_name', label: '站点名称', type: 'text', def: '网造工坊', hint: '显示在页头与浏览器标题' },
      { k: 'site_name_en', label: '英文副标', type: 'text', def: 'NETFORGE' },
      { k: 'tagline', label: '一句话定位', type: 'text', def: '软路由编译 · 插件定制 · 跨境线路 · 单机单IP' },
      { k: 'tagline_en', label: '英文定位', type: 'text', def: 'Router firmware · LuCI plugins · Cross-border links · Dedicated IP' },
      { k: 'description', label: 'SEO 描述', type: 'textarea', rows: 3, def: '提供 OpenWrt / ImmortalWrt 软路由系统定制编译、LuCI 插件开发、跨境网络线路与单机单IP 出口方案，附远程运维与性能调优。' },
      { k: 'description_en', label: '英文 SEO 描述', type: 'textarea', rows: 3, def: 'Custom OpenWrt / ImmortalWrt router firmware builds, LuCI plugin development, cross-border links and dedicated exit IPs, with remote ops and tuning.' },
      { k: 'keywords', label: 'SEO 关键词', type: 'text', def: '软路由编译,OpenWrt定制,LuCI插件,跨境线路,单机单IP,软路由优化' },
    ],
  },
  {
    group: '首屏文案',
    items: [
      { k: 'notice', label: '顶部公告', type: 'text', def: '', hint: '留空则不显示' },
      { k: 'notice_en', label: '顶部公告（英文）', type: 'text', def: '' },
      { k: 'hero_badge', label: '首屏角标', type: 'text', def: 'x86_64 / ARM64 · 固件按需编译' },
      { k: 'hero_badge_en', label: '首屏角标（英文）', type: 'text', def: 'x86_64 / ARM64 · built to order' },
      { k: 'hero_title', label: '首屏主标题', type: 'text', def: '把网络做成你想要的样子' },
      { k: 'hero_title_en', label: '首屏主标题（英文）', type: 'text', def: 'Your network, built the way you want' },
      { k: 'hero_sub', label: '首屏副标题', type: 'textarea', rows: 3, def: '软路由系统定制编译、插件开发、跨境线路与单机单IP 出口。从固件到线路到运维，一处交付，长期可维护。' },
      { k: 'hero_sub_en', label: '首屏副标题（英文）', type: 'textarea', rows: 3, def: 'Custom router firmware, plugin development, cross-border links and dedicated exit IPs — from build to routing to long-term maintenance in one place.' },
      { k: 'hero_cta1', label: '主按钮文字', type: 'text', def: '提交需求工单' },
      { k: 'hero_cta1_en', label: '主按钮文字（英文）', type: 'text', def: 'Open a ticket' },
      { k: 'hero_cta1_url', label: '主按钮链接', type: 'text', def: '/support' },
      { k: 'hero_cta2', label: '次按钮文字', type: 'text', def: '看看能做什么' },
      { k: 'hero_cta2_en', label: '次按钮文字（英文）', type: 'text', def: 'What I can do' },
      { k: 'hero_cta2_url', label: '次按钮链接', type: 'text', def: '/services' },
      { k: 'stat1', label: '数据一', type: 'text', def: '7+' },
      { k: 'stat1_label', label: '数据一说明', type: 'text', def: '年固件编译经验' },
      { k: 'stat1_label_en', label: '数据一说明（英文）', type: 'text', def: 'years building firmware' },
      { k: 'stat2', label: '数据二', type: 'text', def: '40+' },
      { k: 'stat2_label', label: '数据二说明', type: 'text', def: '定制插件交付' },
      { k: 'stat2_label_en', label: '数据二说明（英文）', type: 'text', def: 'custom plugins shipped' },
      { k: 'stat3', label: '数据三', type: 'text', def: '6' },
      { k: 'stat3_label', label: '数据三说明', type: 'text', def: '地区出口线路' },
      { k: 'stat3_label_en', label: '数据三说明（英文）', type: 'text', def: 'regions of egress' },
    ],
  },
  {
    group: '功能开关',
    items: [
      { k: 'show_pricing', label: '显示价格页', type: 'switch', def: '1' },
      { k: 'show_nodes', label: '显示线路状态', type: 'switch', def: '1' },
      { k: 'show_news', label: '显示技术日志', type: 'switch', def: '1' },
      { k: 'show_faq', label: '显示常见问题', type: 'switch', def: '1' },
      { k: 'tickets_enabled', label: '开放工单提交', type: 'switch', def: '1', hint: '关闭后前台只能查已有工单，不能新建' },
      { k: 'orders_enabled', label: '开放套餐下单', type: 'switch', def: '1', hint: '关闭后套餐卡只能咨询' },
      { k: 'register_enabled', label: '开放客户注册', type: 'switch', def: '1' },
    ],
  },
  {
    group: '联系方式',
    items: [
      { k: 'contact_email', label: '邮箱', type: 'text', def: 'hi@example.com' },
      { k: 'contact_wechat', label: '微信 / 企业微信', type: 'text', def: 'netforge' },
      { k: 'contact_tg', label: 'Telegram', type: 'text', def: '@netforge' },
      { k: 'contact_qq', label: 'QQ', type: 'text', def: '' },
      { k: 'contact_hours', label: '服务时间', type: 'text', def: '工作日 10:00–22:00，故障工单 7×24 受理' },
      { k: 'contact_hours_en', label: '服务时间（英文）', type: 'text', def: 'Weekdays 10:00–22:00 CST; urgent tickets accepted 24/7' },
    ],
  },
  {
    group: '工单与订单通知',
    items: [
      { k: 'notify_on_ticket', label: '新工单通知', type: 'switch', def: '1' },
      { k: 'notify_on_ticket_reply', label: '客户回复通知', type: 'switch', def: '1' },
      { k: 'notify_on_order', label: '新订单通知', type: 'switch', def: '1' },
      { k: 'notify_tg_token', label: 'Telegram Bot Token', type: 'text', def: '', hint: '找 @BotFather 拿；留空则不启用' },
      { k: 'notify_tg_chat', label: 'Telegram Chat ID', type: 'text', def: '', hint: '你自己的 id 或群 id' },
      { k: 'notify_mail_to', label: '收件邮箱', type: 'text', def: '', hint: '留空则不启用邮件通知' },
      { k: 'notify_smtp_host', label: 'SMTP 主机', type: 'text', def: '', hint: '如 smtp.qq.com' },
      { k: 'notify_smtp_port', label: 'SMTP 端口', type: 'text', def: '465' },
      { k: 'notify_smtp_secure', label: 'SMTP 使用 TLS', type: 'switch', def: '1' },
      { k: 'notify_smtp_user', label: 'SMTP 账号', type: 'text', def: '' },
      { k: 'notify_smtp_pass', label: 'SMTP 密码 / 授权码', type: 'text', def: '' },
      { k: 'notify_webhook', label: 'Webhook 地址', type: 'text', def: '', hint: 'POST JSON，可用于企业微信机器人等' },
    ],
  },
  {
    group: '线路自动探活',
    items: [
      { k: 'probe_enabled', label: '启用定时探活', type: 'switch', def: '1', hint: '关闭后线路状态完全由后台手动维护' },
      { k: 'probe_interval', label: '探测间隔（秒）', type: 'number', def: '60', hint: '建议 60–300' },
      { k: 'probe_timeout', label: '单次超时（毫秒）', type: 'number', def: '3000' },
    ],
  },
  {
    group: '页脚与合规',
    items: [
      { k: 'footer_text', label: '页脚说明', type: 'textarea', rows: 2, def: '本站提供的网络技术服务仅面向合法合规的商业场景，请自行遵守所在地法律法规与服务条款。' },
      { k: 'footer_text_en', label: '页脚说明（英文）', type: 'textarea', rows: 2, def: 'All services here are provided for lawful business use only. You are responsible for complying with the laws and terms that apply to you.' },
      { k: 'icp', label: 'ICP 备案号', type: 'text', def: '' },
      { k: 'police_icp', label: '公安备案号', type: 'text', def: '' },
      { k: 'analytics_head', label: '统计代码', type: 'textarea', rows: 3, def: '', hint: '原样插入 <head>，可放 Umami / 百度统计等片段' },
    ],
  },
];

const DEFAULTS = {};
for (const g of GROUPS) for (const it of g.items) DEFAULTS[it.k] = it.def;

module.exports = { GROUPS, DEFAULTS };
