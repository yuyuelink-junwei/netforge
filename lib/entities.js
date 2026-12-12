'use strict';

/**
 * 后台内容模型定义：列表页与编辑表单都由这里自动生成。
 * type: text | textarea | number | checkbox | select | image
 * 带 _en 的字段供 /en 页面使用，留空时前台回退中文。
 */
const ENTITIES = {
  services: {
    label: '服务项目',
    desc: '首页与「服务」页展示的能力卡片，按排序从小到大。英文留空时 /en 页面显示中文。',
    table: 'services',
    order: 'sort ASC, id ASC',
    list: [
      { name: 'title', label: '标题' },
      { name: 'price_from', label: '起价' },
      { name: 'sort', label: '排序' },
      { name: 'visible', label: '显示', type: 'bool' },
    ],
    fields: [
      { name: 'title', label: '标题', type: 'text', required: true, placeholder: '软路由系统编译' },
      { name: 'title_en', label: '英文标题', type: 'text', placeholder: 'Router firmware builds' },
      { name: 'icon', label: '标记', type: 'text', placeholder: 'sys / 01 / ⚙️', hint: '卡片左上角小标记，可留空自动编号' },
      { name: 'summary', label: '简介', type: 'textarea', rows: 3 },
      { name: 'summary_en', label: '英文简介', type: 'textarea', rows: 3 },
      { name: 'features', label: '卖点（每行一条）', type: 'textarea', rows: 5 },
      { name: 'features_en', label: '英文卖点（每行一条）', type: 'textarea', rows: 5 },
      { name: 'price_from', label: '起价文案', type: 'text', placeholder: '¥480 起' },
      { name: 'price_from_en', label: '英文起价', type: 'text', placeholder: 'from ¥480' },
      { name: 'sort', label: '排序（小在前）', type: 'number' },
      { name: 'visible', label: '前台显示', type: 'checkbox', def: '1' },
    ],
  },

  plans: {
    label: '价格套餐',
    desc: '价格页的三栏卡片；「推荐」会高亮显示。下单页直接引用这里的套餐。',
    table: 'plans',
    order: 'sort ASC, id ASC',
    list: [
      { name: 'name', label: '名称' },
      { name: 'price', label: '价格' },
      { name: 'unit', label: '单位' },
      { name: 'popular', label: '推荐', type: 'bool' },
      { name: 'visible', label: '显示', type: 'bool' },
    ],
    fields: [
      { name: 'name', label: '套餐名', type: 'text', required: true },
      { name: 'name_en', label: '英文套餐名', type: 'text' },
      { name: 'price', label: '价格', type: 'text', placeholder: '¥480' },
      { name: 'unit', label: '单位', type: 'text', placeholder: '起/次' },
      { name: 'unit_en', label: '英文单位', type: 'text', placeholder: 'from / build' },
      { name: 'badge', label: '角标', type: 'text', placeholder: '热门' },
      { name: 'badge_en', label: '英文角标', type: 'text', placeholder: 'Popular' },
      { name: 'features', label: '包含内容（每行一条）', type: 'textarea', rows: 6 },
      { name: 'features_en', label: '英文内容（每行一条）', type: 'textarea', rows: 6 },
      { name: 'note', label: '底部备注', type: 'text' },
      { name: 'note_en', label: '英文备注', type: 'text' },
      { name: 'popular', label: '标记为推荐', type: 'checkbox' },
      { name: 'sort', label: '排序（小在前）', type: 'number' },
      { name: 'visible', label: '前台显示', type: 'checkbox', def: '1' },
    ],
  },

  nodes: {
    label: '线路状态',
    desc: '填了探测目标的线路会由服务定时探活，自动写回延迟与状态；「维护中」不参与探测。',
    table: 'nodes',
    order: 'sort ASC, id ASC',
    list: [
      { name: 'name', label: '线路' },
      { name: 'region', label: '地区' },
      { name: 'latency', label: '延迟' },
      { name: 'status', label: '状态' },
      { name: 'visible', label: '显示', type: 'bool' },
    ],
    fields: [
      { name: 'name', label: '线路名', type: 'text', required: true, placeholder: 'HK-01' },
      { name: 'region', label: '地区', type: 'text', placeholder: '香港' },
      { name: 'region_en', label: '地区（英文）', type: 'text', placeholder: 'Hong Kong' },
      { name: 'bandwidth', label: '带宽', type: 'text', placeholder: '1Gbps' },
      { name: 'latency', label: '延迟 (ms)', type: 'number' },
      { name: 'status', label: '状态', type: 'select', options: [['online', '正常'], ['maintenance', '维护中'], ['offline', '停用']], def: 'online' },
      { name: 'note', label: '备注', type: 'text', placeholder: '中转 / 直连' },
      { name: 'probe_type', label: '探测类型', type: 'select', options: [['', '不探测（手动维护）'], ['tcp', 'TCP 端口'], ['http', 'HTTP(S) URL']], def: '' },
      { name: 'probe_target', label: '探测目标', type: 'text', placeholder: 'example.com:443 或 https://example.com/ping' },
      { name: 'probe_enabled', label: '启用自动探活', type: 'checkbox', def: '0' },
      { name: 'sort', label: '排序（小在前）', type: 'number' },
      { name: 'visible', label: '前台显示', type: 'checkbox', def: '1' },
    ],
  },

  faqs: {
    label: '常见问题',
    desc: '首页、价格页与工单页底部的问答折叠块。',
    table: 'faqs',
    order: 'sort ASC, id ASC',
    list: [
      { name: 'q', label: '问题' },
      { name: 'sort', label: '排序' },
      { name: 'visible', label: '显示', type: 'bool' },
    ],
    fields: [
      { name: 'q', label: '问题', type: 'text', required: true },
      { name: 'q_en', label: '英文问题', type: 'text' },
      { name: 'a', label: '回答', type: 'textarea', rows: 5 },
      { name: 'a_en', label: '英文回答', type: 'textarea', rows: 5 },
      { name: 'sort', label: '排序（小在前）', type: 'number' },
      { name: 'visible', label: '前台显示', type: 'checkbox', def: '1' },
    ],
  },

  posts: {
    label: '技术日志',
    desc: '文章/公告，正文支持简单 Markdown（标题、列表、代码块、粗体、链接）。',
    table: 'posts',
    order: 'published DESC, created_at DESC, id DESC',
    list: [
      { name: 'title', label: '标题' },
      { name: 'published', label: '发布', type: 'bool' },
      { name: 'created_at', label: '时间' },
    ],
    fields: [
      { name: 'title', label: '标题', type: 'text', required: true },
      { name: 'title_en', label: '英文标题', type: 'text' },
      { name: 'slug', label: 'URL 片段', type: 'text', hint: '留空自动生成；建议用英文短词' },
      { name: 'cover', label: '封面图', type: 'image', hint: '可填图片地址或直接上传' },
      { name: 'summary', label: '摘要', type: 'textarea', rows: 2 },
      { name: 'summary_en', label: '英文摘要', type: 'textarea', rows: 2 },
      { name: 'body', label: '正文（Markdown）', type: 'textarea', rows: 16 },
      { name: 'body_en', label: '英文正文（Markdown，留空回退中文）', type: 'textarea', rows: 16 },
      { name: 'tags', label: '标签（逗号分隔）', type: 'text' },
      { name: 'published', label: '已发布', type: 'checkbox', def: '1' },
    ],
  },
};

const STATUS_TEXT = { online: '正常', maintenance: '维护中', offline: '停用' };
const TICKET_STATUS = { open: '待处理', pending: '处理中', closed: '已关闭' };
const ORDER_STATUS = {
  pending: '待付款', paid: '已付款', delivered: '已交付', cancelled: '已取消',
};

module.exports = { ENTITIES, STATUS_TEXT, TICKET_STATUS, ORDER_STATUS };
