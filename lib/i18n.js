'use strict';

/**
 * 轻量双语：字典以中文原文为键，英文为值。
 * 模板里写 <%= t('服务') %>；中文站原样返回，英文站返回译文。
 * 内容字段用 pick(row, 'title')，英文为空时回退中文。
 */
const EN = {
  // 导航与通用
  '跳到正文': 'Skip to content',
  '展开菜单': 'Toggle menu',
  '服务': 'Services',
  '价格': 'Pricing',
  '线路': 'Links',
  '技术日志': 'Journal',
  '工单': 'Support',
  '后台': 'Admin',
  '管理员': 'Admin',
  '提交需求': 'Get a quote',
  '提交需求工单': 'Open a ticket',
  '看看能做什么': 'What I can do',
  '查看前台': 'View site',
  '联系': 'Contact',
  '支持': 'Support',
  '微信': 'WeChat',
  '服务时间': 'Hours',
  '保留所有权利。': 'All rights reserved.',
  '后台管理': 'Admin',
  '提交工单': 'Open a ticket',
  '查询工单进度': 'Check a ticket',
  '软路由系统编译': 'Router firmware builds',
  '插件定制开发': 'Custom plugins',
  '线路与出口 IP': 'Links & exit IPs',
  '价格与交付': 'Pricing & delivery',
  '上一页': 'Previous',
  '下一页': 'Next',
  '保存': 'Save',
  '取消': 'Cancel',
  '发送': 'Send',
  '回首页': 'Back home',
  '全部线路 →': 'All links →',
  '全部日志 →': 'All posts →',
  '看详细对比 →': 'Compare plans →',
  '咨询这一档': 'Ask about this plan',
  '立即下单': 'Order now',
  '就这个，提需求': 'Talk to me about this',
  '发邮件': 'Email',
  '看价格': 'Pricing',
  '← 技术日志': '← Journal',
  '延迟': 'Latency',
  '状态': 'Status',
  '地区': 'Region',
  '带宽': 'Bandwidth',

  // 首页
  '服务能力': 'Capabilities',
  '从固件到线路，一次说清楚': 'From firmware to links, in one place',
  '不是卖模板，是按你的硬件和使用方式来配。每一项都能单独做，也能打包一起交付。':
    'No off-the-shelf templates: everything is configured around your hardware and workflow. Take one service or the whole stack.',
  '交付流程': 'How it works',
  '四步，不来回扯皮': 'Four steps, no back-and-forth',
  '线路状态': 'Link status',
  '出口都在哪，延迟多少': 'Where the exits are',
  '明码标价，改需求再算': 'Clear pricing, re-quoted when scope changes',
  '踩过的坑，写下来': 'Bugs we hit, written down',
  '常见问题': 'FAQ',
  '先看这几条': 'Start here',
  '有具体需求？直接开个工单': 'Have something specific? Open a ticket',
  '写清硬件和使用场景，我会先判断可行性再报价，不合适会直接说。':
    'Describe your hardware and use case. I check feasibility first, then quote — and say so if it will not work.',
  '延迟为参考值，实际取决于你所在地区与运营商；维护中的线路当天不接新单。':
    'Latency is indicative and depends on your location and ISP. Links under maintenance are not sold that day.',
  '说需求和环境': 'Tell me the setup',
  '型号、平台、网口、现在卡在哪。不清楚也没关系，可以先聊。':
    'Model, platform, ports, and where it hurts. Not sure? We can start with a chat.',
  '出方案和报价': 'Plan and quote',
  '说清楚能做什么、做不到什么、多少钱、多久交付。':
    'What I can and cannot do, the price, and the lead time — stated up front.',
  '编译与交付': 'Build and deliver',
  '交付镜像/插件/线路，附刷机、回滚与验证步骤。':
    'Image / plugin / link delivered with flashing, rollback and verification steps.',
  '验收与运维': 'Accept and maintain',
  '按步骤自查，有问题在 SLA 内修；长期可挂运维。':
    'Check against the guide; fixes within SLA; long-term ops available.',

  // 服务页
  '服务与交付': 'Services & delivery',
  '这几件事，可以交给我': 'Things you can hand over',
  '交付内容': 'What you get',
  '说明': 'Notes',
  '我能做 / 不做的边界': 'Scope: what I do and do not do',
  '可以做': 'I can help with',
  '不接的事': 'I will not take on',
  '交付相关': 'Delivery questions',
  '先说需求，再谈价格': 'Scope first, price second',
  '把硬件型号和要解决的问题写进工单，我按实际情况给方案。':
    'Put your hardware and the problem into a ticket; I will propose a concrete plan.',
  '固件定制编译、精简、驱动适配、预置脚本': 'Firmware builds, trimming, driver support, preset scripts',
  'LuCI 插件与自动化脚本开发，交付源码': 'LuCI plugins and automation scripts, source included',
  '合法合规业务的多地区跨境出口与独立 IP': 'Multi-region egress and dedicated IPs for lawful business',
  '分流、DNS、转发性能与稳定性调优': 'Routing, DNS, forwarding performance and stability tuning',
  '远程运维、故障排查、按次或包月': 'Remote ops and troubleshooting, per case or monthly',
  '违法违规用途、绕过实名与内容审查': 'Illegal use, evading identity checks or censorship',
  '攻击、扫描、批量注册等对抗性用途': 'Attacking, scanning, bulk registration or other adversarial use',
  '盗版固件、闭源商业固件的破解与二次分发': 'Pirated firmware, cracking or redistributing closed-source firmware',
  '承诺「百分百不被检测」这类无法验证的效果': 'Unverifiable promises such as "never detected"',
  '低于成本的无理压价与无限次改需求': 'Below-cost pricing or unlimited scope changes',

  // 价格页
  '先看能拿到什么，再谈多少钱': 'What you get, then what it costs',
  '下面是常见档位；需求不一样时，按工作量折算，会先说清楚再开工。':
    'Common tiers below. Different scope is quoted by effort — always agreed before work starts.',
  '费用说明': 'How pricing works',
  '钱花在哪，写明白': 'Where the money goes',
  '项目': 'Item',
  '计费方式': 'Billing',
  '固件定制编译': 'Firmware build',
  '插件定制': 'Plugin development',
  '线路 / 出口 IP': 'Links / exit IP',
  '远程运维': 'Remote ops',
  '加急': 'Rush',
  '按次': 'Per case',
  '按工作量': 'By effort',
  '按月': 'Monthly',
  '按次 / 包月': 'Per case / monthly',
  '另计': 'Extra',
  '含 3 轮调整；超出按轮次加收，改硬件平台另算': '3 rounds included; extra rounds or a platform change cost more',
  '简单页面半天起，涉及后端与联调按天折算': 'Simple page from half a day; backend and integration billed per day',
  '独享 IP，按带宽与地区计价，年付有折扣': 'Dedicated IP, priced by bandwidth and region; annual discount',
  '包月含固定巡检与优先响应': 'Monthly includes scheduled checks and priority response',
  '48 小时内交付加收 30%，是否接单看当时排期': '+30% for 48-hour delivery, subject to schedule',
  '下单前常问': 'Before you order',
  '不确定选哪一档？': 'Not sure which tier?',
  '把需求写进工单，我回你一个具体数字，而不是「看情况」。':
    'Send the requirement as a ticket and you get a number, not "it depends".',

  // 线路页
  '延迟是参考值，会随你所在地区、运营商与时段变化；需要实测可以提工单，我给你临时测试入口。':
    'Latency is indicative and varies by location, ISP and time. Ask for a test entry via ticket.',
  '线路状态由后台人工维护，非实时探测。维护中的线路当天不受理新开通。':
    'Status is maintained by hand unless probing is on. Links under maintenance are not sold that day.',
  '选择建议': 'How to choose',
  '怎么挑': 'Picking a link',
  '看延迟': 'Latency',
  '看 IP 属性': 'IP type',
  '看冗余': 'Redundancy',
  '交互类业务（后台、店铺、客服）优先选离你近的出口，50ms 以内体验差别明显。':
    'Interactive work (admin panels, stores, support) benefits most from a nearby exit under 50ms.',
  '平台风控敏感的业务，用机房里的小段 IP 容易被盯上，住宅段更稳但更贵。':
    'For risk-sensitive platforms, small datacenter blocks attract attention; residential egress is steadier but pricier.',
  '一条线路跑全部业务，出事就全停。关键业务配两条，掉线时手动或自动切换。':
    'One link for everything means a single point of failure. Give critical work two links with manual or automatic failover.',
  '要测试入口或独立 IP？': 'Need a test entry or a dedicated IP?',
  '说清地区、用途和大概流量，我给你配一条合适的。':
    'Tell me the region, purpose and rough traffic volume, and I will match a link.',

  // 日志
  '编译、分流、线路，踩坑记录': 'Builds, routing, links: notes from the field',
  '还没有发布文章。': 'Nothing published yet.',
  '这篇有帮助？': 'Useful?',
  '提个工单': 'Open a ticket',
  '继续读': 'Keep reading',
  '其他日志': 'More posts',
  '共': 'Total',
  '篇。都是实际遇到的问题和解决过程，不放广告。': 'posts — real problems and how they were solved, no ads.',

  // 工单与表单
  '把事情写清楚，回复更快': 'Clear details get faster answers',
  '提交后会得到一个工单号，凭工单号和联系方式随时回来看进度。':
    'You get a ticket number after submitting; use it with your contact to check progress anytime.',
  '怎么称呼你': 'Your name',
  '联系方式': 'Contact',
  '需求类型': 'Category',
  '一句话说需求': 'One-line summary',
  '详细说明': 'Details',
  '提交即表示你已阅读并同意右侧的说明。': 'Submitting means you accept the notes on the right.',
  '直接联系': 'Direct contact',
  '邮箱': 'Email',
  '查已有工单': 'Check an existing ticket',
  '工单号': 'Ticket number',
  '提交时留的联系方式': 'Contact you used',
  '查询进度': 'Check status',
  '提交成功后请保存页面地址，或记住工单号。':
    'Save this page URL or keep the ticket number after submitting.',
  '提交前请确认': 'Before you submit',
  '需求仅用于合法合规的商业场景': 'Lawful business use only',
  '不涉及破解、攻击、批量注册等用途': 'No cracking, attacks or bulk registration',
  '报价前我会先判断可行性，做不了会直说': 'I check feasibility before quoting and say no when it will not work',
  '提交之前先看': 'Read before submitting',
  '老王 / 技术负责人': 'Alex / tech lead',
  '微信 / 邮箱 / Telegram': 'WeChat / email / Telegram',
  '硬件型号 / CPU 平台 / 网口数量 / 现在用的固件 / 具体卡在哪 / 期望交付时间':
    'Hardware / CPU platform / ports / current firmware / what fails / expected date',
  'N100 四网口，想要精简固件 + 分流规则': 'N100 four-port box, slim firmware plus routing rules',
  '提交人': 'Submitted by',
  '类型': 'Category',
  '创建时间': 'Created',
  '最近更新': 'Updated',
  '补充说明': 'Add a message',
  '问题已解决，关闭工单': 'Resolved — close this ticket',
  '再提一个': 'Open another',
  '这个工单已关闭。有新问题可以继续回复，会自动重新打开。':
    'This ticket is closed. Reply with a new issue and it reopens automatically.',
  '这个页面地址就是你的凭证，别弄丢也别外传。':
    'This URL is your access key — keep it private.',
  '补充信息、发测试地址、或回复处理结果': 'Add info, send a test address, or report a result',
  '工单已提交，编号': 'Ticket submitted, number',
  '请收藏当前页面地址，或记住工单号 + 联系方式，之后随时查询进度。':
    'Bookmark this page, or keep the ticket number and contact to check later.',

  // 账号 / 订单
  '登录': 'Log in',
  '注册': 'Sign up',
  '退出': 'Log out',
  '密码': 'Password',
  '邮箱地址': 'Email address',
  '没有账号？': 'No account?',
  '已有账号？': 'Already registered?',
  '我的': 'My account',
  '我的工单': 'My tickets',
  '我的订单': 'My orders',
  '下单': 'Place order',
  '订单': 'Order',
  '套餐': 'Plan',
  '数量': 'Quantity',
  '备注': 'Note',
  '提交订单': 'Submit order',
  '账号或密码不对': 'Wrong account or password',
  '邮箱格式不对': 'Invalid email address',
  '密码至少 8 位': 'Password must be at least 8 characters',
  '这个邮箱已经注册过了': 'This email is already registered',
  '订单已提交': 'Order submitted',
  '暂无记录': 'Nothing here yet',
  '订单号': 'Order no.',
  '金额': 'Amount',
  '状态': 'Status',
  '时间': 'Date',

  // 状态与分类
  '正常': 'Operational',
  '维护中': 'Maintenance',
  '停用': 'Offline',
  '待处理': 'Open',
  '处理中': 'In progress',
  '已关闭': 'Closed',
  '待付款': 'Awaiting payment',
  '已付款': 'Paid',
  '已交付': 'Delivered',
  '已取消': 'Cancelled',
  '固件定制': 'Firmware build',
  '插件需求': 'Plugin request',
  '线路咨询': 'Link enquiry',
  '单机单IP': 'Dedicated IP',
  '售后故障': 'Support issue',
  '其他': 'Other',

  // 错误页与提示
  '页面不存在': 'Page not found',
  '这个地址没有内容，可能已经删掉了。': 'Nothing here — it may have been removed.',
  '服务端错误': 'Server error',
  '文件过大': 'File too large',
  '上传的文件超过了 4MB。': 'Uploads are limited to 4MB.',
  '出了点问题，已经记录到服务端日志。': 'Something broke; it has been logged.',
  '没有权限': 'Forbidden',
  '这个账号不是管理员。': 'This account is not an administrator.',
  '未开放注册': 'Registration closed',
  '管理员暂未开放注册。': 'Registration is currently closed.',
  '未开放下单': 'Ordering closed',
  '当前只接受工单咨询，请通过工单联系。': 'Please use a support ticket instead.',
  '这个邮箱已经注册过了': 'This email is already registered.',
  '尝试次数过多，请稍后再试': 'Too many attempts, try again later.',

  // 订单与账号页
  '订单信息': 'Order details',
  '提交后可以在「我的」查看进度。': 'Track progress under My account after submitting.',
  '目前支持线下对账：提交后我会联系你确认付款与交付方式。':
    'Payment is arranged offline: I will contact you after the order to confirm payment and delivery.',
  '姓名 / 昵称': 'Name',
  '周期（月）': 'Months',
  '备注（可选）': 'Note (optional)',
  '提交订单': 'Submit order',
  '订单已提交，编号': 'Order submitted, number',
  '下单后我会联系你确认付款与交付。': 'I will contact you to confirm payment and delivery.',
  '查看我的订单': 'View my orders',
  '登录后可随时查看': 'Log in to track anytime',
  '注册即表示同意仅将服务用于合法合规用途。': 'By registering you agree to use the service for lawful purposes only.',
  '邮箱地址': 'Email address',
  '密码（至少 8 位）': 'Password (min 8 characters)',
  '填写邮箱和密码即可注册，用于查看自己的工单与订单。':
    'Register with an email and password to view your own tickets and orders.',
  '登录后可查看历史工单与订单。': 'Log in to see your tickets and orders.',
  '退出登录': 'Log out',
  '用于接收工单与订单通知': 'Used for ticket and order updates',
  '暂无记录': 'Nothing here yet',
};

const ZH_SITE = 'zh';
const LOCALES = ['zh', 'en'];
const PREFIX = '/en';

function make(locale) {
  const isEn = locale === 'en';
  const t = (cn) => (isEn && EN[cn]) || cn;
  const pick = (row, field) => {
    if (!row) return '';
    if (!isEn) return row[field] == null ? '' : row[field];
    const en = row[field + '_en'];
    return en && String(en).trim() ? en : (row[field] == null ? '' : row[field]);
  };
  const lines = (row, field) => {
    const v = pick(row, field);
    return String(v || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  };
  return { locale, isEn, t, pick, lines };
}

module.exports = { EN, LOCALES, PREFIX, ZH_SITE, make };
