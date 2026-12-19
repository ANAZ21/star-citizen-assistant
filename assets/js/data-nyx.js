/* =========================================================
   MOBIGLAS · 尼克斯星系补充数据
   ---------------------------------------------------------
   游戏已开放尼克斯（Delamar / Levski）；Alpha 5.0.0（2026-12-18）开放 Nyx I。
   该文件作为数据层补充，不修改 data-locations.js / data-ships.js 原文件。
   Nyx I 资料依据：Star Citizen Wiki「Nyx I」页面与「Update:Star Citizen Alpha 5.0.0」。
   ========================================================= */

window.SC = window.SC || {};

SC.systems.push({
  id: 'nyx',
  name: '尼克斯',
  en: 'NYX',
  star: '暗弱恒星',
  security: '无 · 无法地带',
  planets: 2,
  moons: 0,
  desc: '尼克斯是斯坦顿与派罗之外的边境星系，长期处于 UEE 管辖之外。Alpha 5.0.0 开放最内侧行星 Nyx I；德拉玛与列夫斯基仍是主要活动区域，冰川环带和基格带提供采矿与打捞机会。',
  orbits: [120],
  starPos: { x: 600, y: 350 },
  mapNote: 'NYX // DELAMAR',
  jump: '斯坦顿（已开放）'
});

SC.locations.push(
  {
    id: 'nyx-i',
    system: 'nyx',
    name: 'Nyx I',
    cn: '尼克斯 I',
    type: 'planet',
    parent: 'Nyx',
    mapX: 600,
    mapY: 350,
    danger: 4,
    services: [],
    desc: '尼克斯最内侧的行星。曾因高温与特殊大气被视为无法地球化；Genesis Terraforming 于 2954 年展开实验性改造，至 2955 年已降低地表温度并形成早期海洋。Alpha 5.0.0 中 Nyx I 正式开放，地表已形成可支持多样生命的生态圈，并分布 Starchitect 程序生成聚居点。',
    tips: '尼克斯星系不受 UEE 直接管辖；5.0 新增的 Starchitect 地点由程序组合生成，进入前确认燃料、撤离路线与地面装备。',
    howTo: '经斯坦顿或派罗星门进入尼克斯星系，飞往最内侧行星 Nyx I；地表任务与 Starchitect 聚居点可在行星轨道及地表探索发现。'
  },
  {
    id: 'delamar',
    system: 'nyx',
    name: 'Delamar',
    cn: '德拉玛',
    type: 'planet',
    parent: 'Nyx',
    mapX: 600,
    mapY: 350,
    danger: 4,
    services: [],
    desc: '德拉玛是尼克斯星系中的岩质天体，表面荒凉，长期被采矿与非法活动占据。列夫斯基位于其地表。',
    tips: '没有统一执法，降落前确认舰船状态与撤离路线。',
    howTo: '从尼克斯星门进入星系，定位德拉玛后前往列夫斯基。'
  },
  {
    id: 'levski',
    system: 'nyx',
    name: 'Levski',
    cn: '列夫斯基',
    type: 'landing',
    parent: 'Delamar',
    mapX: 610,
    mapY: 360,
    danger: 4,
    services: ['飞船商店', '装备商店', '医疗', '任务', '黑市'],
    desc: '列夫斯基是德拉玛地表的主要着陆区，由旧采矿设施扩建而成。这里提供舰船、装备、医疗和任务服务，也是尼克斯主要的补给与维修节点。',
    tips: '区域不受 UEE 直接管辖，交易与人员构成复杂。',
    howTo: '降落在列夫斯基太空港，步行进入综合体。'
  },
  {
    id: 'nyx-stanton-jump',
    system: 'nyx',
    name: 'Nyx - Stanton Jump Point',
    cn: '尼克斯 - 斯坦顿跳跃点',
    type: 'jump',
    parent: 'Nyx',
    mapX: 470,
    mapY: 250,
    danger: 4,
    services: [],
    desc: '尼克斯连接斯坦顿星系的跳跃点，是进入尼克斯的主要通道之一。',
    tips: '跳跃点附近可能有敌对船只活动，进入前确认舰船状态。',
    howTo: '在尼克斯星图中定位斯坦顿跳跃点，沿量子航行标记进入跳跃。'
  },
  {
    id: 'nyx-pyro-jump',
    system: 'nyx',
    name: 'Nyx - Pyro Jump Point',
    cn: '尼克斯 - 派罗跳跃点',
    type: 'jump',
    parent: 'Nyx',
    mapX: 700,
    mapY: 493,
    danger: 4,
    services: [],
    desc: '尼克斯连接派罗星系的跳跃点，是边境航线的重要节点。',
    tips: '派罗侧不受 UEE 管辖，跳跃前确认燃料与撤离路线。',
    howTo: '在尼克斯星图中定位派罗跳跃点，沿量子航行标记进入跳跃。'
  },
  {
    id: 'glaciem-ring',
    system: 'nyx',
    name: 'Glaciem Ring',
    cn: '冰川环带',
    type: 'poi',
    parent: 'Nyx',
    mapX: 440,
    mapY: 300,
    danger: 4,
    services: [],
    desc: '冰川环带是尼克斯外缘的小行星带，分布着矿点、残骸和非法前哨。',
    tips: '适合采矿与打捞，需注意敌对船只。',
    howTo: '从列夫斯基起飞后按星图标记进入环带。'
  },
  {
    id: 'keeger-belt',
    system: 'nyx',
    name: 'Keeger Belt',
    cn: '基格带',
    type: 'poi',
    parent: 'Nyx',
    mapX: 760,
    mapY: 300,
    danger: 3,
    services: [],
    desc: '基格带是尼克斯的另一处小行星带，矿点分布较散，常有独立矿工和拾荒者活动。',
    tips: '区域信号较弱，建议组队进入。',
    howTo: '从列夫斯基起飞后沿星图标记前往。'
  }
);

if (window.SC_I18N && SC_I18N.locations) {
  SC_I18N.locations['nyx-i'] = '尼克斯 I';
  SC_I18N.locations.delamar = '德拉玛';
  SC_I18N.locations.levski = '列夫斯基';
  SC_I18N.locations['glaciem-ring'] = '冰川环带';
  SC_I18N.locations['keeger-belt'] = '基格带';
  SC_I18N.locations['nyx-stanton-jump'] = '尼克斯 - 斯坦顿跳跃点';
  SC_I18N.locations['nyx-pyro-jump'] = '尼克斯 - 派罗跳跃点';
}

if (window.SC_SYSTEM_COPY) {
  SC_SYSTEM_COPY.nyx = '斯坦顿与派罗之外的边境星系，长期处于 UEE 管辖之外。Alpha 5.0.0 开放 Nyx I，德拉玛与列夫斯基仍是主要活动区域。';
}

if (window.SC_STORIES) {
  SC_STORIES['nyx-i'] = {
    tagline: '尼克斯最内侧的行星，Alpha 5.0.0 新开放的地表区域。',
    story: [
      'Nyx I 曾因高温与特殊大气被认为无法地球化；Genesis Terraforming 的实验性改造让它重新拥有可呼吸的大气与早期海洋。',
      '5.0 中 Nyx I 正式开放，地表出现由程序生成、分属不同阵营的 Starchitect 聚居点与任务区域。'
    ]
  };
  SC_STORIES.delamar = {
    tagline: '尼克斯的荒凉岩质天体，列夫斯基所在地。',
    story: [
      '德拉玛是尼克斯星系中的岩质天体，表面缺乏稳定大气，长期被采矿与非法活动占据。',
      '列夫斯基位于其地表，是尼克斯少数具备完整补给与维修能力的节点。'
    ]
  };
  SC_STORIES.levski = {
    tagline: '德拉玛地表的旧采矿城，尼克斯主要着陆区。',
    story: [
      '列夫斯基由旧采矿设施扩建而成，是尼克斯最重要的着陆区。综合体提供舰船、装备、医疗和任务服务。',
      '区域不受 UEE 直接管辖，人员构成复杂，交易与冲突都在同一片区域内发生。'
    ]
  };
  SC_STORIES['glaciem-ring'] = {
    tagline: '尼克斯外缘的小行星带。',
    story: [
      '冰川环带分布着矿点、残骸和非法前哨，是采矿与打捞的常用区域。',
      '环带内缺乏巡逻，进入前应确认舰船状态和撤离路线。'
    ]
  };
  SC_STORIES['nyx-stanton-jump'] = {
    tagline: '尼克斯连接斯坦顿的跳跃点。',
    story: ['该跳跃点是尼克斯与斯坦顿之间的主要通道，附近常有边境航线和巡逻活动。']
  };
  SC_STORIES['nyx-pyro-jump'] = {
    tagline: '尼克斯连接派罗的跳跃点。',
    story: ['该跳跃点连接尼克斯与派罗，是边境走私和独立航线的重要节点。']
  };
  SC_STORIES['keeger-belt'] = {
    tagline: '尼克斯的小行星采矿带。',
    story: [
      '基格带矿点分布较散，常有独立矿工和拾荒者活动。区域信号较弱，适合组队进入。'
    ]
  };
}

if (window.SC_LOCATION_MEDIA) {
  SC_LOCATION_MEDIA.delamar = { card: 'assets/img/locations/delamar.webp', source: 'Star Citizen Wiki', page: 'Delamar', fallback: false };
  SC_LOCATION_MEDIA.levski = { card: 'assets/img/locations/levski.webp', source: 'Star Citizen Wiki', page: 'Levski', fallback: false };
  SC_LOCATION_MEDIA['glaciem-ring'] = { card: 'assets/img/locations/glaciem-ring.webp', source: 'Star Citizen Wiki', page: 'Glaciem Ring', fallback: false };
  SC_LOCATION_MEDIA['keeger-belt'] = { card: 'assets/img/locations/keeger-belt.webp', source: 'Star Citizen Wiki', page: 'Keeger Belt', fallback: false };
}

if (window.SC_PLANET_DETAIL) {
  SC_PLANET_DETAIL.delamar = 'assets/img/planets/delamar-2k.webp';
}

if (window.SC_MEDIA && SC_MEDIA.systems) {
  SC_MEDIA.systems.nyx = { preview: 'assets/img/locations/delamar.webp', map: 'assets/img/locations/delamar.webp' };
}
