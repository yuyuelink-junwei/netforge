'use strict';

const { now, slugify } = require('./util');
const { DEFAULTS } = require('./settings');
const { hashPassword } = require('./password');

/** 首次启动写入默认设置、管理员与示例内容。已存在的行不会重复写入。 */
module.exports = function seed(h) {
  const { get, all, run } = h;

  for (const [k, v] of Object.entries(DEFAULTS)) {
    run('INSERT INTO settings(k, v) VALUES(?, ?) ON CONFLICT(k) DO NOTHING', k, String(v));
  }

  if (!get('SELECT COUNT(*) AS c FROM users').c) {
    const username = process.env.ADMIN_USER || 'admin';
    const pass = process.env.ADMIN_PASS || 'admin12345';
    run(
      "INSERT INTO users(username, email, pass_hash, role, created_at) VALUES(?, '', ?, 'admin', ?)",
      username,
      hashPassword(pass),
      now()
    );
    if (!process.env.ADMIN_PASS) {
      console.log('[seed] 已创建默认管理员 admin / admin12345，请登录后立刻改密码');
    }
  }

  if (!get('SELECT COUNT(*) AS c FROM services').c) {
    const rows = [
      {
        title: '软路由系统编译', title_en: 'Router firmware builds', icon: 'sys',
        summary: '按硬件与场景定制固件：精简内核、补齐网卡驱动、预置服务与开机自启，交付可直接刷写的镜像与升级包。',
        summary_en: 'Firmware built around your hardware: trimmed kernel, proper NIC drivers, preset services and boot scripts, delivered as flashable images.',
        features: ['OpenWrt / ImmortalWrt / LEDE / iStoreOS 源码级编译', 'x86_64 与 ARM64 平台，N100 / J4125 / 各类盒子', '按需勾选组件，去掉用不上的包，镜像更小更稳', '附带刷机说明、恢复方式与升级脚本'],
        features_en: ['Source-level builds of OpenWrt / ImmortalWrt / LEDE / iStoreOS', 'x86_64 and ARM64: N100 / J4125 and small boxes', 'Only the packages you need, smaller and steadier image', 'Flashing guide, recovery path and upgrade script included'],
        price_from: '¥480 起', price_from_en: 'from ¥480', sort: 1,
      },
      {
        title: 'LuCI 插件定制', title_en: 'Custom LuCI plugins', icon: 'mod',
        summary: '现有插件不好用、缺功能、界面不顺手，都可以改成你需要的样子；交付源码与安装包。',
        summary_en: 'Unusable or incomplete plugin? We rebuild it to fit your workflow; source code and installable package included.',
        features: ['自定义配置页面与状态面板', '订阅解析、分流规则、定时任务等自动化脚本', '与现有面板 / 监控 / 通知渠道对接', '兼容性回归与升级路径说明'],
        features_en: ['Custom config pages and status panels', 'Subscription parsing, routing rules, scheduled tasks', 'Integration with panels, monitoring and alerts', 'Compatibility checks and upgrade notes'],
        price_from: '按需求评估', price_from_en: 'quoted per scope', sort: 2,
      },
      {
        title: '跨境网络线路', title_en: 'Cross-border links', icon: 'route',
        summary: '面向跨境业务的多地区出口与中转线路，配合固件侧分流策略，做到业务流量走对路径。',
        summary_en: 'Multi-region egress and relay links for cross-border business, paired with router-side routing policies.',
        features: ['香港 / 东京 / 新加坡 / 美西 / 欧洲等出口', '中转与直连组合，兼顾延迟与稳定', '按业务拆分策略，避免一条线路全站受影响', '线路异常自动切换，附可用性巡检'],
        features_en: ['Hong Kong / Tokyo / Singapore / US West / Europe egress', 'Relay and direct paths balanced for latency and stability', 'Per-service policies, so one bad link does not sink everything', 'Failover and availability checks'],
        price_from: '按月计费', price_from_en: 'monthly', sort: 3,
      },
      {
        title: '单机单 IP 出口', title_en: 'Dedicated exit IPs', icon: 'ip',
        summary: '为需要独立出口的业务准备单独的 IP，账号之间互不牵连，适合店铺、广告投放与风控测试。',
        summary_en: 'A dedicated IP per machine, so accounts never share an exit; suited to stores, ad accounts and risk testing.',
        features: ['一机一出口 IP，独享不与他人共用', '多地区可选，固定 IP 长期稳定', '支持多设备分发与按需扩容', '提供 IP 归属与连通性自查方式'],
        features_en: ['One exit IP per machine, never shared', 'Multiple regions, stable long-term IP', 'Scale to more devices on demand', 'Self-check for IP ownership and reachability'],
        price_from: '¥1,280 / 月起', price_from_en: 'from ¥1,280/mo', sort: 4,
      },
      {
        title: '调优与远程运维', title_en: 'Tuning & remote ops', icon: 'ops',
        summary: '网速跑不满、频繁掉线、DNS 污染、NAT 性能差——先诊断，再动手，改完给你能复现的验证方式。',
        summary_en: 'Slow throughput, drops, DNS pollution, weak NAT — diagnose first, then fix, with a repeatable way to verify.',
        features: ['分流与 DNS 策略梳理，减少绕路与泄漏', '转发性能、队列与 QoS 调优', '稳定性巡检与固件安全更新', '故障时远程接入，按次或包月'],
        features_en: ['Routing and DNS policy cleanup, less detour and leakage', 'Forwarding performance, queues and QoS tuning', 'Stability checks and security updates', 'Remote access on incident, per case or monthly'],
        price_from: '¥200 / 次起', price_from_en: 'from ¥200 per case', sort: 5,
      },
    ];
    for (const r of rows) {
      run(
        'INSERT INTO services(title, title_en, icon, summary, summary_en, features, features_en, price_from, price_from_en, sort, visible) VALUES(?,?,?,?,?,?,?,?,?,?,1)',
        r.title, r.title_en, r.icon, r.summary, r.summary_en,
        r.features.join('\n'), r.features_en.join('\n'), r.price_from, r.price_from_en, r.sort
      );
    }
  }

  if (!get('SELECT COUNT(*) AS c FROM plans').c) {
    const rows = [
      {
        name: '固件定制', name_en: 'Firmware build', price: '¥480', unit: '起 / 次', unit_en: 'from / build', badge: '', badge_en: '',
        features: ['指定固件版本与目标硬件', '按清单增删组件', '网卡 / 无线驱动适配', '3 轮功能调整', '7 天内问题修复'],
        features_en: ['Chosen firmware version and target hardware', 'Add or remove packages to your list', 'NIC / wireless driver support', '3 rounds of adjustments', '7-day bug fixing'],
        note: '含镜像、升级包与刷机说明', note_en: 'Image, upgrade package and flashing guide', popular: 0, sort: 1,
      },
      {
        name: '单机单 IP', name_en: 'Dedicated IP', price: '¥1,280', unit: '/ 月', unit_en: '/ mo', badge: '常用', badge_en: 'Popular',
        features: ['独享出口 IP，不与他人共用', '多地区可选，固定不变', '流量与连通性监控', '故障 30 分钟内响应', '可按月续费或改地区'],
        features_en: ['Dedicated exit IP, never shared', 'Multiple regions, stable over time', 'Traffic and reachability monitoring', '30-minute incident response', 'Renew monthly or switch region'],
        note: '适合店铺 / 广告 / 风控测试场景', note_en: 'For stores, ad accounts and risk testing', popular: 1, sort: 2,
      },
      {
        name: '企业定制', name_en: 'Enterprise', price: '面议', unit: '', unit_en: '', badge: '', badge_en: '',
        features: ['多节点组网与专线方案', '固件 + 线路 + 运维一起交付', '专属对接群与变更记录', 'SLA 与月度巡检报告'],
        features_en: ['Multi-node networking and dedicated lines', 'Firmware + links + ops delivered together', 'Dedicated channel and change log', 'SLA and monthly inspection reports'],
        note: '按规模与线路资源报价', note_en: 'Quoted by scale and link resources', popular: 0, sort: 3,
      },
    ];
    for (const r of rows) {
      run(
        'INSERT INTO plans(name, name_en, price, unit, unit_en, badge, badge_en, features, features_en, note, note_en, popular, sort, visible) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,1)',
        r.name, r.name_en, r.price, r.unit, r.unit_en, r.badge, r.badge_en,
        r.features.join('\n'), r.features_en.join('\n'), r.note, r.note_en, r.popular, r.sort
      );
    }
  }

  if (!get('SELECT COUNT(*) AS c FROM nodes').c) {
    const t = now();
    const rows = [
      ['HK-01', '香港', 'Hong Kong', '1Gbps', 28, 'online', '中转 · 低延迟', 1],
      ['JP-02', '东京', 'Tokyo', '1Gbps', 46, 'online', '直连', 2],
      ['SG-01', '新加坡', 'Singapore', '500Mbps', 61, 'online', '东南亚业务', 3],
      ['US-03', '洛杉矶', 'Los Angeles', '1Gbps', 152, 'online', '美区账号 / 广告', 4],
      ['DE-01', '法兰克福', 'Frankfurt', '500Mbps', 186, 'online', '欧洲区', 5],
      ['TW-01', '台北', 'Taipei', '300Mbps', 38, 'maintenance', '设备升级中', 6],
    ];
    for (const r of rows) {
      run(
        'INSERT INTO nodes(name, region, region_en, bandwidth, latency, status, note, sort, visible, updated_at) VALUES(?,?,?,?,?,?,?,?,1,?)',
        r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], t
      );
    }
  }

  if (!get('SELECT COUNT(*) AS c FROM faqs').c) {
    const rows = [
      ['固件能刷在我手上这台机器上吗？', 'Can the firmware run on my device?',
        '把具体型号、CPU 平台、网口数量发给我，我先确认有没有对应的驱动与引导方式，再报价。常见平台（N100 / J4125 / J1900 / RK3399 等）都有现成模板，非常规硬件会先做一次试编译验证。',
        'Send the model, CPU platform and port count first. I check driver and boot support before quoting. Common platforms (N100 / J4125 / J1900 / RK3399) have templates; unusual hardware gets a trial build first.'],
      ['交付的固件包含什么？', 'What is included in a firmware delivery?',
        '可刷写镜像（img / 工厂固件）、已勾选的组件清单、升级用的 sysupgrade 包、刷机与回滚说明。需要源码与构建脚本的，下单时说一声，一起交付。',
        'Flashable image, package list, sysupgrade bundle, and flashing/rollback notes. Source and build scripts on request.'],
      ['单机单 IP 是独享的吗？', 'Is the exit IP dedicated?',
        '是。一个出口 IP 只分配给一位客户，不做多人共用；IP 归属地与连通性在交付前会先验一遍，交付后 24 小时内有异常免费换。',
        'Yes — one IP per customer, never shared. Ownership and reachability are verified before delivery, and an abnormal IP is replaced free within 24 hours.'],
      ['定制插件会给我源码吗？', 'Do I get the plugin source?',
        '会。订制的 LuCI 插件与脚本交付源码、编译说明和安装包，后续可以自己维护，也可以继续找我改。',
        'Yes. Custom LuCI plugins come with source, build notes and the package, so you can maintain them yourself or come back for changes.'],
      ['哪些事情不做？', 'What do you not take on?',
        '只接合法合规的商业用途。涉及违法违规、绕过实名与内容审查、攻击他人系统的需求一律不接；线路与固件均按所在地法律法规与服务条款使用，风险由使用者自行承担。',
        'Lawful business use only. Anything illegal, evading identity checks or censorship, or attacking third-party systems is out of scope. Use of links and firmware must follow applicable law and terms.'],
    ];
    rows.forEach((r, i) => {
      run('INSERT INTO faqs(q, q_en, a, a_en, sort, visible) VALUES(?,?,?,?,?,1)', r[0], r[1], r[2], r[3], i + 1);
    });
  }

  if (!get('SELECT COUNT(*) AS c FROM posts').c) {
    const t = now();
    const rows = [
      {
        title: '固件精简：把 800MB 的镜像压到 120MB', slug: 'trim-firmware-image',
        title_en: 'Trimming a firmware image from 800MB to 120MB',
        summary: '默认编译出来的镜像一半体积是没人用的包。这篇记录我在定制编译里固定做的几步裁剪，以及哪几个包千万不能删。',
        summary_en: 'Half of a default image is packages nobody needs. Here are the cuts I always make — and the few packages you must keep.',
        tags: 'OpenWrt,编译,精简',
        body: [
          '## 先看体积构成', '在镜像目录里跑一遍 `du -sh`，大头通常是：', '',
          '- 语言包（`luci-i18n-*`）：只留中文和英文，其余全删', '- 多份证书与 CA 包：`ca-bundle` + `ca-certificates` 留一份就够',
          '- 用不上的无线驱动：没有无线硬件的机器，`kmod-ath*`、`kmod-mt76*` 全部去掉', '- 冗余的 LuCI 应用：只留实际会用到的页面', '',
          '## 改动清单', '在 `.config` 里逐一确认，再跑 `make menuconfig` 复核：', '',
          '```bash', 'CONFIG_TARGET_x86_64=y', 'CONFIG_PACKAGE_luci-app-firewall=y', 'CONFIG_PACKAGE_luci-i18n-base-zh-cn=y',
          '# CONFIG_PACKAGE_wpad-basic-mbedtls is not set', 'CONFIG_PACKAGE_wpad-openssl=y', '```', '',
          '## 三个不能删的包', '1. `kmod-tun`：各类隧道与容器网络都依赖它', '2. `libustream-openssl`：删了以后 https 更新直接失败',
          '3. `dnsmasq-full`：换掉精简版，否则分流与 DNS 策略会缺功能', '',
          '改完重编，镜像从 812MB 降到 121MB，启动时间少了两秒多，重启后内存占用也降了一截。',
        ].join('\n'),
        published: 1,
      },
      {
        title: '单机单 IP 的三条实现路线，怎么选', slug: 'single-ip-options',
        title_en: 'Three ways to get a dedicated exit IP',
        summary: '固定出口 IP 不等于「随便找个代理」：独享程度、稳定性和成本差别很大。三种常见做法对比。',
        summary_en: 'A fixed exit IP is not just "some proxy": exclusivity, stability and cost differ a lot. Three common approaches compared.',
        tags: '单机单IP,线路,选型',
        body: [
          '## 路线一：独立云主机直接出网', '一台小规格 VPS 挂在业务机前面做 NAT 出口。优点是便宜、可控；缺点是 IP 段通常是机房段，部分业务的平台风控会重点关注。', '',
          '## 路线二：住宅 / 商宽出口', '出口 IP 落在真实宽带段，识别成本低，适合店铺与广告投放。价格高，且要确认是否「一机一 IP」独享，以及掉线后的换 IP 政策。', '',
          '## 路线三：混合', '关键业务走稳定出口，测试流量走临时出口；用软路由统一做策略，按设备或域名分流。前期配置成本高，但后面扩设备最省事。', '',
          '> 选型时先问三件事：IP 是否独享、归属地是否可查、掉线多久能换。',
        ].join('\n'),
        published: 1,
      },
      {
        title: '分流做不对，通常是 DNS 顺序的问题', slug: 'dns-order-matters',
        title_en: 'Wrong DNS order breaks routing',
        summary: '规则写得没错但流量还是走错，多数是域名在解析阶段就已经被解析到了不该去的地方。',
        summary_en: 'Rules look right but traffic still goes the wrong way — usually the domain was resolved through the wrong path.',
        tags: '分流,DNS,调优',
        body: [
          '## 现象', '规则里把某域名标成直连，实际仍走代理；或者反过来，标了代理却解析到本地地址。', '',
          '## 原因', '基于域名的分流依赖「先拿到域名再决定走向」。如果 DNS 查询本身走错了出口，返回的地址就可能把后续连接带到预期之外的地方。', '',
          '## 我的处理顺序', '1. 先确保 DNS 查询本身按域名分流（国内域名走本地 DNS，其余走远端）', '2. 再让连接按解析结果或域名规则走', '3. 最后才是兜底规则', '',
          '改动之后用几次固定的连通性测试验证，别只看日志里「规则命中」那一行。',
        ].join('\n'),
        published: 0,
      },
    ];
    for (const r of rows) {
      run(
        'INSERT INTO posts(title, title_en, slug, cover, summary, summary_en, body, tags, published, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        r.title, r.title_en || '', r.slug || slugify(r.title), '', r.summary, r.summary_en || '', r.body, r.tags, r.published, t, t
      );
    }
  }
};
