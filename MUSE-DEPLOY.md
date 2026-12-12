# 给部署助手（Muse 或运维）的部署说明

目标：把这个 Node.js 站点部署到一台**免费云服务器**上，跑起来、能登录后台、数据不丢。

项目是一个单进程 Node 应用，SQLite 单文件存储，不依赖外部数据库。**关键约束：`data/` 目录必须是持久磁盘**，无盘 PaaS 会丢数据。

---

## 一、先确认目标环境

| 环境 | 是否可行 | 说明 |
|---|---|---|
| Oracle Cloud Always Free（ARM/x86 实例） | ✅ 推荐 | 永久免费额度，能装 systemd + Nginx + SQLite |
| 其他免费 VPS（阿里云/腾讯云试用、Fly.io 等） | ✅ | 只要能 `ssh` + 持久磁盘即可 |
| Docker 平台 | ✅ | 用 `docker compose up -d --build`，挂卷 `./data:/app/data` |
| Render / Railway / Zeabur 免费档 | ⚠️ 需持久盘 | 必须挂 volume 到 `/app/data`，否则重启丢库 |
| Vercel / Netlify / GitHub Pages | ❌ | 静态托管，跑不了这个 Node 服务 |

拿到：服务器 IP、SSH 用户名/密钥（或密码）、操作系统（Ubuntu 22.04/24.04 或 Debian 12）。

---

## 二、路线 A：VPS + systemd + Nginx（推荐）

### 1. 上传代码

```bash
# 本地/助手侧：把 zip 传到服务器
scp netforge-*.zip root@<服务器IP>:/root/
ssh root@<服务器IP>
apt-get update && apt-get install -y unzip
cd /root && unzip netforge-*.zip -d netforge && cd netforge
```

### 2. 一键安装

```bash
sudo bash deploy/install.sh
```

脚本会做：装 Node 22（NodeSource）→ 建 `netforge` 用户 → 复制到 `/opt/netforge` → `npm ci --omit=dev` → 生成 `.env`（随机 `ADMIN_PASS` 与 `SESSION_SECRET`）→ 装 systemd 服务 → 启动。

记下脚本最后打印的**后台地址、管理员账号、随机密码**。如果没打印，执行：

```bash
cat /opt/netforge/.env
systemctl status netforge --no-pager
```

### 3. 验证

```bash
curl -fsS http://127.0.0.1:3000/healthz            # 期望输出 ok
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3000/   # 期望 200
systemctl is-active netforge                        # 期望 active
```

### 4. 域名 + HTTPS（可选但建议）

```bash
sudo bash deploy/install.sh --nginx
# 编辑 /etc/nginx/sites-available/netforge，把 server_name 改成你的域名
sudo ln -sf /etc/nginx/sites-available/netforge /etc/nginx/sites-enabled/netforge
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d your-domain.com            # 免费证书
```

HTTPS 配好后，把 `/opt/netforge/.env` 里的 `COOKIE_SECURE` 改成 `1`，然后 `systemctl restart netforge`。

### 5. 防火墙

```bash
ufw allow 80/tcp && ufw allow 443/tcp && ufw enable
# Oracle Cloud 还需在控制台安全列表放行 80/443
```

---

## 三、路线 B：Docker

```bash
cd netforge
cp .env.example .env
# 编辑 .env：ADMIN_PASS、SESSION_SECRET、TZ
docker compose up -d --build
docker compose logs -f --tail=50
curl -fsS http://127.0.0.1:3000/healthz
```

数据在 `./data`，上传图片在 `./public/uploads`，两个目录都已在 compose 里挂载。

---

## 四、跑起来之后必须做的 5 件事

1. 打开 `http://<IP 或域名>/admin`，用 `.env` 里的管理员账号登录，**立刻改密码**（站点设置 → 修改密码）。
2. 站点设置：站名、英文副标、联系方式、备案号、页脚换成真实信息。
3. 服务项目 / 价格套餐 / 线路状态 / FAQ：把示例数据改成真实业务与价格。
4. 线路探活：给每条线路填探测目标（`host:port` 或 `https://...`）并启用；或保持手动维护。
5. 通知：填 Telegram Bot / SMTP / Webhook，点「发一条测试通知」确认收到。

---

## 五、验收清单（逐条打勾）

- [ ] `curl -fsS http://<地址>/healthz` 返回 `ok`
- [ ] 首页 `200`，样式正常（有深色 Hero 和终端卡）
- [ ] `/en` 英文页正常，导航与标题为英文
- [ ] `/admin` 能登录，概览有数据
- [ ] 后台新增一条服务项目，前台首页立刻出现
- [ ] 提交一条测试工单，后台能看到并回复
- [ ] 前台套餐「立即下单」，后台订单列表能看到
- [ ] 上传一张封面图，文章页能显示
- [ ] 重启服务后数据还在：`systemctl restart netforge`（或 `docker compose restart`）
- [ ] `bash scripts/backup.sh` 能生成备份文件
- [ ] 域名 + HTTPS 生效（若配置）

---

## 六、常见坑

- **`node:sqlite` 不存在**：Node 版本 < 22.5。`node -v` 检查，升级到 22.5+。
- **端口被占**：改 `.env` 的 `PORT`，同步改 Nginx 反代端口。
- **502**：`systemctl status netforge` 看日志；多为 `.env` 权限/缺失或 Node 路径不对。
- **数据丢失**：PaaS 没挂持久盘。必须把 `DATA_DIR` 指到持久卷（默认 `./data`）。
- **中文乱码**：系统装 `fonts-noto-cjk` 不影响网页，但截图/PDF 需要。
- **内存很小的免费实例（512MB）**：`npm ci` 可能 OOM，加 swap：
  `fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile`
- **备份**：上线后加个 cron：`0 4 * * * cd /opt/netforge && bash scripts/backup.sh`

---

## 七、部署完成后回报

请回报：站点地址、后台地址、管理员用户名（**不要贴密码**）、服务是否 active、`/healthz` 结果、以及验收清单里未通过的项目。
