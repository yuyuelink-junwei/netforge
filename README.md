# 网造工坊 · 业务展示站

软路由系统编译 / LuCI 插件定制 / 跨境线路 / 单机单IP / 远程运维 的展示站，带后台内容管理与工单、订单、双语。

- 前台：`/`（中文）、`/en`（英文）
- 后台：`/admin`
- 技术栈：Node.js 22.5+ / Express 4 / EJS / SQLite（`node:sqlite`，零外部数据库）
- 存储：`data/site.db` 单文件；上传图片在 `public/uploads/`

## 快速开始

```bash
cp .env.example .env      # 修改 ADMIN_PASS 等
npm ci                    # 或 npm install
npm start                 # 默认 http://127.0.0.1:3000
```

首次启动会自动建库并写入示例内容；默认管理员 `admin / admin12345`（或 `.env` 里的 `ADMIN_USER`/`ADMIN_PASS`）。
**登录后请立刻在「站点设置 → 修改密码」改掉。**

## 后台能改什么

| 菜单 | 内容 |
|---|---|
| 概览 | 工单 / 订单 / 文章 / 线路数量与最新动态 |
| 工单 | 查看、回复、改状态、删除；可复制客户专用链接 |
| 订单 | 套餐下单记录，改状态（待付款/已付款/已交付/已取消）、写客户可见备注 |
| 服务项目 | 首页与服务页的能力卡片（中英） |
| 价格套餐 | 价格页三栏卡片；标「推荐」会高亮；前台可下单 |
| 线路状态 | 线路、地区、带宽、延迟、状态；可配置自动探活 |
| 常见问题 | FAQ 折叠块（中英） |
| 技术日志 | 文章（Markdown 正文，中英） |
| 站点设置 | 站名、首屏文案、联系方式、功能开关、通知、探活、页脚备案 |

所有保存即时生效（设置项有内存缓存，保存时会刷新），不用重启。

## 功能说明

- **工单**：无需注册即可提交，得到工单号 + 专属链接；注册用户可在「我的」看到历史工单。后台回复会推送通知（若配置）。
- **订单**：套餐页「立即下单」→ 填写联系方式 → 生成订单号；后台改状态并写客户可见备注。支付走线下对账，不接支付网关。
- **通知**：支持 Telegram Bot / SMTP 邮件 / 通用 Webhook（企业微信机器人可用 Webhook）。后台设置页有「发一条测试通知」。
- **线路探活**：给线路填 `TCP 端口`（如 `example.com:443`）或 `HTTP(S) URL` 并启用，服务按间隔探测，把延迟与状态写回；连续 3 次失败标为停用，「维护中」的线路跳过探测。
- **中英双语**：`/en` 前缀；内容表带 `_en` 字段，后台中英双栏，英文留空自动回退中文；有 hreflang 与 sitemap 双语条目。

## 环境变量

```ini
PORT=3000
HOST=0.0.0.0
ADMIN_USER=admin
ADMIN_PASS=改成强密码        # 仅首次建库生效
SESSION_SECRET=              # 留空自动生成到 data/secret
DATA_DIR=                    # 默认 ./data
UPLOAD_DIR=                  # 默认 ./public/uploads
COOKIE_SECURE=0              # HTTPS 站点设为 1
TZ=Asia/Shanghai
```

## 备份与恢复

```bash
bash scripts/backup.sh              # data + uploads 打包到 backups/，保留 7 份
# 恢复：解压后覆盖 data/ 与 public/uploads/，重启服务
```

也可以只备份 `data/site.db`（先 `sqlite3 data/site.db ".backup /tmp/b.db"` 更稳）。

## 部署

三种方式，选一种即可：

1. **VPS + systemd + Nginx**（推荐，最稳）
   ```bash
   sudo bash deploy/install.sh          # 会把项目装到 /opt/netforge 并配好 systemd
   sudo bash deploy/install.sh --nginx  # 额外生成 Nginx 站点配置（需先改域名）
   ```
2. **Docker**
   ```bash
   cp .env.example .env && vim .env
   docker compose up -d --build         # 数据挂载到 ./data
   ```
3. **PaaS（Render / Railway / Zeabur 等）**：必须挂持久盘到 `/app/data`，否则重启即丢数据。

给 AI 助手或运维看的逐项部署指令见 [MUSE-DEPLOY.md](MUSE-DEPLOY.md)。

### 上线前必做

- 改 `ADMIN_PASS`、`SESSION_SECRET`
- 配好域名 + HTTPS（`COOKIE_SECURE=1`）
- 后台「站点设置」换成真实站名、联系方式、价格、线路与备案号
- 线路页的延迟/状态改成真实数据（或配置探活）
- 配通知渠道并点「发一条测试通知」

## 项目结构

```
server.js            入口（.env、路由、静态资源、上传、模板变量）
lib/                 db 建表与种子、鉴权、i18n、通知、探活、Markdown
routes/site.js       前台路由 + 账号 + 下单 + 工单
routes/admin.js      后台路由（通用 CRUD、设置、工单、订单、测试）
views/               EJS 模板（site/ 页面 + admin/ 后台）
public/              css、js、favicon、uploads
deploy/              systemd、nginx、install.sh
scripts/             backup.sh、reset.js
data/                运行后生成（数据库 + secret），不要提交
```

## 常见问题

- **`node:sqlite` 报错 / 启动失败**：Node 版本低于 22.5。升级 Node 到 22.5+ 或 24。
- **后台登录后一会儿就掉线**：`data/secret` 被删或 `SESSION_SECRET` 变了。
- **改密码后旧会话失效**：这是设计如此，用新密码重新登录即可。
- **图片上传 4MB 上限**：`server.js` 里 multer 的 `limits.fileSize` 可改。
- **工单/订单通知没收到**：后台设置页点「发测试通知」看具体报错；邮件需 SMTP 授权码。
- **PaaS 上重启后数据没了**：没挂持久盘。SQLite 必须落在持久卷（`DATA_DIR=/app/data`）。

## 合规

站点文案已内置合规声明（页脚、FAQ、工单页）。仅面向合法合规的商业用途，请按所在地法律法规与服务条款运营。
