# 公民导航 CITIZEN NAV

面向中文玩家的《星际公民》非官方资料站：飞船价格与参数、飞船配件、星系航图与地点商店库存。

- 线上地址：<https://anaz21.github.io/star-citizen-assistant/>
- 数据版本：Alpha 5.0.0 "New Horizons"（2026-12-18 LIVE；2026-12-19 核对）。护盾发生器与飞船护盾 HP 按 5.0 DataCore 数据更新，aUEC 价格与商店购买点按 UEX 2026-12-19 快照核对，舰级与外形尺寸按 RSI 官方 Ship Matrix 与 CIG 官方舰级定义核对；飞船 DPS、默认武装、船体/速度等其余性能与多数配件仍为 Alpha 4.10.3 快照（官方 Star Citizen Wiki API 与 scunpacked-data 截至 2026-12-19 尚未更新到 5.0）
- 技术形态：纯静态站点（HTML + CSS + 原生 JavaScript，无构建步骤、无后端），部署在 GitHub Pages

## 页面

| 页面 | 文件 | 说明 |
|---|---|---|
| 总览 | `index.html` | 精选飞船轮播、数据概览、商店网络、入门套装、星系入口，以及全站采购清单入口 |
| 飞船数据库 | `ships.html` | 219 艘飞船：筛选、排序、收藏、三船对比（URL 可分享）、单船档案、购买/租赁点、概念船借船、核心组件配装参考 |
| 飞船配件 | `components.html` | 759 件配件、17 个类别：参数、价格、购买点、获取方式、默认装配飞船反查 |
| 星系航图 | `systems.html` | 斯坦顿 / 派罗 / 尼克斯三维星图、行星档案、61 个可查询地点与商店库存（含 Alpha 5.0.0 开放的 Nyx I） |
| 采购清单 | 顶部导航入口（`shopping.js`） | 把飞船与配件加入清单，给出“一次买齐”或“分站购买”方案（每站买什么、合计多少），或按条目查看最低价与数量；保存在浏览器本地 |
| 关于与数据来源 | `about.html` | 数据版本、数据来源、素材版权、隐私说明、免责声明、更新记录 |
| 404 | `404.html` | GitHub Pages 自定义未找到页面 |

## 本地预览

站点使用 ES Module 与本地数据脚本，请通过 HTTP 服务访问（不要直接双击 HTML 文件）：

```powershell
python -m http.server 8123 --bind 127.0.0.1
# 打开 http://127.0.0.1:8123/index.html
```

修改 `assets/` 下的 CSS/JS 后，如浏览器仍使用旧缓存，访问时临时加 `?v=新版本号`，或同步更新 HTML 中的 `?v=` 查询参数。

## 目录结构

```text
.
├─ index.html / ships.html / components.html / systems.html / about.html / 404.html
├─ assets/
│  ├─ css/
│  │  ├─ site.css            基础设计系统（iOS 深色风格、导航、首页、弹窗等）
│  │  ├─ scale.css           桌面端字号与飞船档案 HUD 放大层
│  │  ├─ components.css      配件页专属样式
│  │  ├─ systems.css         星系页 / 星图 / 地点抽屉样式
│  │  ├─ responsive.css      响应式布局、移动端标签栏、新组件与内容页样式
│  │  └─ premium.css         沉浸式视觉精修：飞船卡片、飞船档案、对比弹窗、光效与页面转场
│  ├─ js/
│  │  ├─ common.js           导航、页脚、全站搜索、收藏、按需加载（配件库 / 飞船配装数据）、错误兜底
│  │  ├─ home.js             首页数据概览、Hero 双缓冲轮播、精选飞船、商店、系统卡片
│  │  ├─ ships.js            飞船筛选/排序/收藏/对比/详情、URL 状态同步、核心组件配装参考
│  │  ├─ components.js       配件筛选/分页/详情、默认装配飞船反查
│  │  ├─ shopping.js         采购清单：顶部导航入口、购买方案与分站步骤、按条目视图、数量与合计、本地保存
│  │  ├─ systems.js          三维星图、地点档案、商店库存抽屉
│  │  └─ data-*.js           静态数据文件（飞船、概念船补充、配件、商店、地点、i18n、媒体映射等）
│  ├─ img/                   飞船、配件、地点、行星贴图等本地 WebP 图片
│  ├─ fonts/                 字体与 SIL OFL 许可文本
│  └─ vendor/                Three.js（MIT）与许可
├─ CREDITS.md                素材与数据来源记录
├─ robots.txt / sitemap.xml
└─ .nojekyll
```

## 数据更新指引

| 想修改的内容 | 对应文件 |
|---|---|
| 飞船基础资料（价格、用途、状态、文案） | `assets/js/data-ships.js`、`data-ships-extra.js` |
| 飞船性能覆盖层（乘员、货舱、速度、护盾、船体） | `assets/js/data-ship-stats.js` |
| 飞船舰级 / 外形尺寸 / 详细参数 / 默认武装 / 飞行员 DPS | `data-ship-sizes.js`（舰级：RSI 官方 Ship Matrix `size`）、`data-ship-details.js`（外形尺寸按 RSI Ship Matrix `length/beam/height`）、`data-ship-loadouts.js`、`data-ship-pilot-dps.js` |
| 飞船中文名、状态与价格覆盖 | `assets/js/data-ships-cn.js` |
| 概念船外形尺寸、乘员与当前借船（loaner） | `assets/js/data-ship-concepts.js`（来源与快照见文件头，只补 API 已有字段） |
| 商店飞船购买与租赁价格 | `assets/js/data-shops.js`、`data-shops-levski.js`、`data-shops-uex.js` |
| 配件、价格与商店库存 | `data-components.js`、`data-components-extra.js`、`data-component-search.js` |
| 地点、星系与背景故事 | `data-locations.js`、`data-nyx.js`、`data-stations-*.js`、`data-stories.js`、`data-i18n.js` |
| 星系内天体与站点的星图坐标 | `assets/js/data-starmap-positions.js`（来源 StarcitizenWiki/scunpacked-data 的 `starmap_positions.json`；x/y 为星图平面、z 为高度，AU；Alpha 5.0.0 开放 Nyx I，沿用同一坐标） |
| 图片映射 | `data-media.js`、`data-ships-extra-media.js`、`data-location-media.js`、`data-planet-media.js`、`data-component-media.js` |

注意：

1. **脚本顺序不能随意调整**：`data-components.js` 依赖先加载的 `data-component-shop-resolver.js`；`data-components-extra.js` 依赖 `data-component-search.js` 与 `data-components.js`；`data-nyx.js` 依赖 `data-locations.js`；`data-ship-concepts.js` 须在 `ships.js` 之前加载；`shopping.js` 须在 `common.js` 之后、各页面业务脚本之前加载（依赖 `data-shops.js`）。
2. **首页与关于页中的汇总数字**：首页 Hero 的“配件条目 759”在 `index.html` 中作为无脚本回退值；关于页的 219 / 759 / 61 为静态数字（与 `data-*` 一致）。更新飞船、配件或地点数量后请同步修改这两处。飞船、地点和商店节点数由 `home.js` 在运行时按数据统计自动更新。
3. **缓存版本号**：HTML 中所有本地 CSS/JS 引用都带 `?v=YYYYMMDD`，发布新版本时统一替换即可让旧缓存失效。当前为 `20261226`；`common.js` 会读取自身 URL 的 `v` 参数，供按需加载的脚本复用同一版本号。
4. **行星近景贴图**：`SC_PLANET_DETAIL` 指向 `assets/img/planets/*-2k.webp`（2048×1024）。原始 4K 图保留在目录中，替换贴图时按同样尺寸生成新的 2K WebP 即可。

## 性能与体验设计

- **首屏按需加载**：首页与内页 Hero 只立即加载当前图片，其余在切换前载入；精选飞船只渲染当前一组（8 张）卡片，使用 `card` 尺寸图片；首页与飞船页的配件搜索索引在首次打开全站搜索时才载入。
- **星图**：Three.js、行星贴图与卫星贴图在星图进入视口后按当前星系逐张加载；恒星先用暖色占位球显示，贴图到达后替换，不阻塞首帧。星系内位置以游戏 `starmap_positions.json`（StarcitizenWiki/scunpacked-data，4.10.3；5.0 尚未发布新的星图位置数据）为唯一依据：行星、星门与远离母体的站点使用真实 (x, y, z) 坐标按比例映射；与母体几乎重合的卫星、同步轨道站沿真实相对方位贴母体外缘展开（详见 `data-starmap-positions.js` 与 `systems.js` 的 `layoutSystem` / `STARMAP_*` 常量）。全景距离按画布宽高比自适应（手机竖屏也能看到完整星系）；默认只显示行星与星门标签，放大后逐级显示站点、卫星与跳跃点。标签在渲染循环中每帧与相机投影同步并避让重叠。
- **字体**：Rajdhani 与 JetBrains Mono 子集化为 WOFF2（约 13 KB + 48 KB），并保留 TTF 回退。
- **视觉与动效**：`premium.css` 在原有样式之上提供深空渐变背景、玻璃层级、飞船卡片（大图 + 4 项关键数据 + 悬停光斑）、飞船档案（沉浸式头图、简介、关键数据与详细参数）、对比弹窗、首页 Hero 入场与滚动提示；页面切换使用柔和淡入与轻微上移的入场动画，并尊重 `prefers-reduced-motion`。
- **配装与清单按需加载**：飞船页只额外加载约 2 KB 的 `data-ship-concepts.js`；核心组件在首次点击时才载入配件库，并兼容全站搜索已提前载入 `data-components-extra.js` 的状态（补做合并、避免重复注入）；配件页只在打开详情时载入飞船详情与默认武装数据，载入一次后复用。采购清单在只含飞船时无需载入配件库。
- **可分享状态**：飞船页的搜索、用途、尺寸、制造商、状态、排序、有货筛选与对比船列表会同步到 URL；打开带 `?compare=` 的链接会自动弹出对比。采购清单、收藏与对比同时保存在浏览器本地存储。
- **响应式**：≥761 px 使用顶部导航；≤760 px 切换为底部标签栏，筛选栏改为两列布局，弹窗与地点抽屉全屏显示；星图在手机/平板支持横向拖动旋转、上下滑动滚动页面（画布 `touch-action: pan-y`）与双指捏合缩放，默认关闭自动旋转；小屏行星档案为可整体滚动的面板，底部工具条避开底部标签栏；手机端两船对比自动两列并排；采购清单在手机为全屏弹窗，入口位于固定顶栏（搜索按钮旁），不遮挡页面内容。
- **可访问性**：跳过导航链接、键盘可达的筛选与弹窗、`aria-current` / `aria-pressed` / `aria-live`、图标按钮的 `aria-label`、`prefers-reduced-motion` 降级、图片失败占位。
- **鲁棒性**：数据脚本加载失败或核心数据缺失时显示可重试提示；WebGL 不可用、脚本加载失败或图形上下文丢失时星图显示降级说明，地点列表仍然可用；按需载入配件库失败时，配装面板与采购清单提供重新加载按钮；收藏、对比与采购清单保存在本地存储，读取失败会自动回退。

## 素材、许可与免责声明

- 本站为非官方粉丝站点，与 Cloud Imperium Games 无隶属、合作或背书关系。
- 《星际公民》游戏画面、飞船设计、行星纹理等版权归 Cloud Imperium Games 所有；数据与素材的具体来源见 [`CREDITS.md`](CREDITS.md) 与站内 `about.html`。
- 字体 Rajdhani、JetBrains Mono 采用 SIL Open Font License 1.1；Three.js 采用 MIT 许可（见 `assets/vendor/THREE-LICENSE.txt`）。
- 站点代码与原创文案的权利归仓库作者所有；转载或引用整理后的数据请注明来源。
- **商用提示**：仓库内多数游戏素材来自游戏客户端、RSI 官网或 Star Citizen Wiki 的粉丝资料用途，并未附带商业使用授权。将本站用于广告、付费服务、赞助等商业用途前，需要先获得相应权利人的授权，或替换为自有 / 已授权素材。

## 反馈

问题与建议请提交到 GitHub Issues：<https://github.com/ANAZ21/star-citizen-assistant/issues>
