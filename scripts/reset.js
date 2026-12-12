'use strict';

/**
 * 清空数据库并重新初始化示例内容。
 *   node scripts/reset.js --yes
 * 会删除 data/site.db* 与 public/uploads/* 下的文件，然后重启服务即可重新建库。
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const UPLOAD_DIR = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.join(ROOT, 'public', 'uploads');

if (!process.argv.includes('--yes')) {
  console.log('这会删除数据库和所有上传文件，无法恢复。');
  console.log('确认后执行：node scripts/reset.js --yes');
  process.exit(1);
}

if (!fs.existsSync(DATA_DIR) && !fs.existsSync(UPLOAD_DIR)) {
  console.log('没有可删除的数据目录，直接启动服务即可重新建库。');
  process.exit(0);
}

for (const dir of [DATA_DIR, UPLOAD_DIR]) {
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    fs.rmSync(p, { recursive: true, force: true });
    console.log('已删除', path.relative(ROOT, p));
  }
}

console.log('完成。请重启服务（systemctl restart netforge 或 npm start）以写入默认内容。');
