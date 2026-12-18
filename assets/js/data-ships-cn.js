/* 补充飞船中文名（data-ships.js / data-ships-extra.js 中缺失 cn 的条目）。 */
window.SC_SHIP_CN_EXTRA = {
  'a1-spirit': '星灵 A1',
  'aurora-cl': '极光 CL',
  'aurora-es': '极光 ES',
  'aurora-lx': '极光 LX',
  'c8r-pisces-rescue': 'C8R 双鱼座 救援',
  'carrack-expedition': '克拉克 远征版',
  'constellation-mk-v-centaurus': '星座 Mk V 半人马座',
  'defender': '防卫者',
  'fury-lx': '狂怒 LX',
  'fury-mx': '狂怒 MX',
  'l-22-alpha-wolf': 'L-22 头狼',
  'm80': 'M80',
  'mdc': 'MDC',
  'mpuv-tractor': 'MPUV 牵引型',
  'paladin': '圣骑士',
  'pitbull': '斗牛犬',
  'railen': '拉伊伦',
  'san-tok-y-i': '圣托克·亚伊',
  'ursa-medivac': '大熊座 医疗',
  'starlancer-max': '星际枪骑兵 MAX',
  'starlancer-tac': '星际枪骑兵 TAC'
};

/* 官网生产状态更新：由概念转为可飞 */
window.SC_SHIP_STATUS_OVERRIDES = {
  'perseus': '可飞',
  'apollo-triage': '可飞',
  'idris-p': '可飞',
  'starlancer-tac': '可飞',
  'galaxy': '可飞',
  /* 4.10.3：Star Citizen Wiki vehicles API 显示 Liberator 生产状态已为 flight-ready */
  'liberator': '可飞'
};

/* 4.10.3：官网价格与展示名覆盖（不改 data-ships.js 原值） */
window.SC_SHIP_USD_OVERRIDES = {
  'galaxy': 400,
  'skylark': 45
};

window.SC_SHIP_NAME_OVERRIDES = {
  'ballista': 'HM6 Ballista',
  'centurion': 'HM6 Centurion',
  'spartan': 'HM6 Spartan'
};

window.SC_SHIP_BUY_OVERRIDES = {
  'galaxy': '官网限时售卖；游戏内暂无常规售卖',
  'skylark': '官网在售；游戏内暂无常规售卖',
  'tyilui': 'Astro Armada · Area 18（官方确认在售，价格待更新）'
};
