/* =========================================================
   公民导航 · 采购清单（飞船 / 配件）
   ---------------------------------------------------------
   - 数据保存在 localStorage['mobiglas_shopping_v1']：
     { ships: { shipId: 1 }, components: { componentId: 数量 } }
   - 入口：顶部导航右侧的“清单”按钮（由本脚本注入），以及飞船 / 配件
     卡片和详情里的 [data-shoplist-toggle] 按钮。
   - 弹窗包含两个视图：
       购买方案：按普通购买地点给出“一次买齐”或“分站购买”步骤，
                 列出各站买什么与合计，并单独列出暂无购买点的条目；
       按条目：  逐项查看最低价、数量、小计与移除。
   - 飞船购买点来自 SC.shopIndex（SC_SHOPS.locations[*].buy）；
     配件购买点来自 SC_COMPONENTS[*].shops；首次需要时按需载入配件库
     （SC.ensureComponentLibrary，由 common.js 提供）。
   ========================================================= */

(function () {
  'use strict';

  if (!window.SC || !document.body) return;

  var KEY = 'mobiglas_shopping_v1';
  var AGGREGATE_LOCS = { 'pyro-outposts': 1, lagrange: 1 };
  var state = { ships: {}, components: {} };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(value) {
    if (value == null || isNaN(Number(value))) return '—';
    return Number(value).toLocaleString('en-US', { maximumFractionDigits: 0 });
  }
  function clampQty(value) {
    var n = Math.floor(Number(value));
    if (!isFinite(n) || n < 1) return 1;
    return Math.min(99, n);
  }
  function bucket(kind) { return kind === 'ship' ? state.ships : state.components; }
  function storageGet() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function storageSet(value) {
    try { localStorage.setItem(KEY, value); } catch (e) { /* 隐私模式：仅本次会话有效 */ }
  }

  (function load() {
    var raw = storageGet();
    if (!raw) return;
    var parsed;
    try { parsed = JSON.parse(raw); } catch (e) { return; }
    if (!parsed || typeof parsed !== 'object') return;
    if (parsed.ships && typeof parsed.ships === 'object') {
      Object.keys(parsed.ships).forEach(function (id) { if (id) state.ships[id] = 1; });
    }
    if (parsed.components && typeof parsed.components === 'object') {
      Object.keys(parsed.components).forEach(function (id) {
        var q = Math.floor(Number(parsed.components[id]));
        if (id && q > 0) state.components[id] = clampQty(q);
      });
    }
  })();

  function save() { storageSet(JSON.stringify(state)); }
  function count() { return Object.keys(state.ships).length + Object.keys(state.components).length; }
  function totalQuantity() {
    var total = Object.keys(state.ships).length;
    Object.keys(state.components).forEach(function (id) { total += state.components[id] || 0; });
    return total;
  }
  function has(kind, id) { return bucket(kind)[id] != null; }

  /* ---------- 展示辅助 ---------- */
  function typeLabel(type) {
    var types = (window.SC_COMPONENT_META && SC_COMPONENT_META.types) || {};
    return (types[type] && types[type].label) || type;
  }
  function sizeText(size) {
    if (size == null || size === '') return '—';
    var text = String(size);
    return /^[0-9]+$/.test(text) ? 'S' + text : text;
  }
  function compDisplayName(item) {
    if (item.type === 'weapon' && SC.weaponName) return SC.weaponName(item.en || item.name || '');
    return item.name || item.en || '';
  }
  function locLabel(id) {
    var loc = SC.locationById ? SC.locationById(id) : null;
    if (!loc) return id;
    return (SC.zhName ? SC.zhName(loc) : '') || loc.name || id;
  }
  function locSystem(id) {
    var loc = SC.locationById ? SC.locationById(id) : null;
    var sys = loc && SC.systemById ? SC.systemById(loc.system) : null;
    return sys ? (sys.name || '') : '';
  }
  function shopLabel(name) { return SC.shopName ? SC.shopName(name) : (name || ''); }
  function isAggregateLoc(id) { return !!AGGREGATE_LOCS[id]; }

  /* ---------- 条目与购买点 ---------- */
  function buildEntries() {
    var entries = [];
    Object.keys(state.ships).forEach(function (id) {
      var ship = SC.shipById ? SC.shipById(id) : null;
      if (!ship) return;
      var offers = ((SC.shipShop ? SC.shipShop(id).buy : []) || []).map(function (b) {
        return { locId: b.locId, price: b.price, shop: b.shop };
      });
      entries.push({
        kind: 'ship', id: id, qty: 1, name: ship.name, fallbackPrice: ship.auec || null,
        sub: '飞船 · ' + (ship.role || '') + (ship.cn && ship.cn !== ship.name ? ' · ' + ship.cn : ''),
        url: 'ships.html?ship=' + encodeURIComponent(id), offers: offers
      });
    });
    var comps = window.SC_COMPONENTS || [];
    var compIds = Object.keys(state.components);
    if (comps.length && compIds.length) {
      var map = {};
      comps.forEach(function (item) { map[item.id] = item; });
      compIds.forEach(function (id) {
        var item = map[id];
        if (!item) return;
        var offers = (item.shops || []).filter(function (s) { return s.locId; }).map(function (s) {
          return { locId: s.locId, price: s.price, shop: s.shop };
        });
        entries.push({
          kind: 'component', id: id, qty: clampQty(state.components[id]),
          name: compDisplayName(item),
          sub: typeLabel(item.type) + ' · ' + sizeText(item.size) + (item.grade ? ' · ' + item.grade + ' 级' : ''),
          url: 'components.html?component=' + encodeURIComponent(id), offers: offers
        });
      });
    }
    entries.forEach(function (entry) {
      var best = null, bestNormal = null;
      entry.offers.forEach(function (offer) {
        if (!best || offer.price < best.price) best = offer;
        if (!isAggregateLoc(offer.locId) && (!bestNormal || offer.price < bestNormal.price)) bestNormal = offer;
      });
      entry.best = best;
      entry.bestNormal = bestNormal;
      entry.subtotal = best ? best.price * entry.qty : null;
      entry.normalSubtotal = bestNormal ? bestNormal.price * entry.qty : null;
    });
    return entries;
  }

  function placeGroups(entries) {
    var map = {};
    entries.forEach(function (entry) {
      entry.offers.forEach(function (offer) {
        if (!offer.locId) return;
        var group = map[offer.locId] || (map[offer.locId] = { lines: {} });
        var lineKey = entry.kind + '|' + entry.id;
        var prev = group.lines[lineKey];
        if (!prev || offer.price < prev.price) group.lines[lineKey] = { entry: entry, price: offer.price, shop: offer.shop };
      });
    });
    var groups = Object.keys(map).map(function (locId) {
      var lines = Object.keys(map[locId].lines).map(function (key) { return map[locId].lines[key]; });
      lines.sort(function (a, b) { return a.entry.name.localeCompare(b.entry.name); });
      return {
        locId: locId,
        name: locLabel(locId),
        system: locSystem(locId),
        aggregate: isAggregateLoc(locId),
        lines: lines,
        lineMap: (function () { var m = {}; lines.forEach(function (l) { m[l.entry.kind + '|' + l.entry.id] = l; }); return m; })(),
        covered: lines.length,
        sum: lines.reduce(function (acc, line) { return acc + line.price * line.entry.qty; }, 0)
      };
    });
    groups.sort(function (a, b) {
      return (a.aggregate ? 1 : 0) - (b.aggregate ? 1 : 0) || b.covered - a.covered || a.sum - b.sum || a.name.localeCompare(b.name);
    });
    return groups;
  }

  function entryLine(group, entry) {
    return group.lineMap[entry.kind + '|' + entry.id] || null;
  }

  function summarize(entries) {
    var lowestTotal = 0, noOffer = 0, aggregateOnly = 0, normalLowestTotal = 0;
    entries.forEach(function (entry) {
      if (entry.subtotal != null) lowestTotal += entry.subtotal;
      else noOffer++;
      if (entry.offers.length && entry.offers.every(function (o) { return isAggregateLoc(o.locId); })) aggregateOnly++;
      if (entry.normalSubtotal != null) normalLowestTotal += entry.normalSubtotal;
    });
    return { lowestTotal: lowestTotal, noOffer: noOffer, aggregateOnly: aggregateOnly, normalLowestTotal: normalLowestTotal };
  }

  /* ---------- 购买方案：一次买齐优先，否则按覆盖数贪心分站 ---------- */
  function computePlans(entries, groups) {
    var normalGroups = groups.filter(function (g) { return !g.aggregate; });
    var normalBuyable = entries.filter(function (e) { return !!e.bestNormal; });
    var plan = { steps: [], sum: 0, kind: 'none', diff: 0, lowestStops: 0, normalLowestTotal: 0 };
    normalBuyable.forEach(function (e) { plan.normalLowestTotal += e.normalSubtotal; });
    var stopMap = {};
    normalBuyable.forEach(function (e) { if (e.bestNormal && e.bestNormal.locId) stopMap[e.bestNormal.locId] = 1; });
    plan.lowestStops = Object.keys(stopMap).length;
    if (!normalBuyable.length) return plan;

    /* 1) 一次买齐：能覆盖全部普通可购条目的普通地点中，合计最低者 */
    var single = null;
    normalGroups.forEach(function (g) {
      var lines = [];
      var ok = normalBuyable.every(function (e) {
        var line = entryLine(g, e);
        if (!line) return false;
        lines.push(line);
        return true;
      });
      if (!ok) return;
      if (!single || g.sum < single.sum || (g.sum === single.sum && g.name.localeCompare(single.name) < 0)) {
        single = { locId: g.locId, name: g.name, system: g.system, sum: g.sum, lines: lines, coveredEntries: normalBuyable.slice() };
      }
    });

    if (single) {
      plan.steps = [single];
    } else {
      /* 2) 分站：每次选择能覆盖最多剩余条目的普通地点，并列时取花费更低者 */
      var remaining = normalBuyable.slice();
      while (remaining.length) {
        var best = null;
        normalGroups.forEach(function (g) {
          var covered = remaining.filter(function (e) { return !!entryLine(g, e); });
          if (!covered.length) return;
          var cost = covered.reduce(function (acc, e) { return acc + entryLine(g, e).price * e.qty; }, 0);
          if (!best || covered.length > best.covered.length ||
              (covered.length === best.covered.length && cost < best.cost) ||
              (covered.length === best.covered.length && cost === best.cost && g.name.localeCompare(best.group.name) < 0)) {
            best = { group: g, covered: covered, cost: cost };
          }
        });
        if (!best) break;
        plan.steps.push({
          locId: best.group.locId, name: best.group.name, system: best.group.system, sum: best.cost,
          lines: best.covered.map(function (e) { return entryLine(best.group, e); }),
          coveredEntries: best.covered.slice()
        });
        remaining = remaining.filter(function (e) { return best.covered.indexOf(e) === -1; });
      }
    }
    plan.sum = plan.steps.reduce(function (acc, step) { return acc + step.sum; }, 0);
    plan.kind = plan.steps.length === 1 ? 'single' : (plan.steps.length > 1 ? 'split' : 'none');
    plan.diff = plan.sum - plan.normalLowestTotal;
    return plan;
  }

  function diffText(diff) {
    if (!diff) return '与逐项最低价合计相同';
    return diff > 0 ? '比逐项最低价合计多 ' + fmt(diff) + ' aUEC' : '比逐项最低价合计少 ' + fmt(-diff) + ' aUEC';
  }

  /* ---------- 壳：顶部导航入口 + 弹窗 ---------- */
  var els = {};
  var view = 'places';
  var libStatus = 'idle';
  var openPlaces = {};
  var showAllPlaces = false;

  function injectNavButton() {
    if (els.navBtn && document.body.contains(els.navBtn)) return;
    var actions = document.querySelector('#site-header .ios-nav-actions');
    if (!actions) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'shoplist-open-btn';
    btn.className = 'ios-search-btn shoplist-nav-btn';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-label', '打开采购清单');
    btn.innerHTML = SC.shoplistIcon() + '<span class="shoplist-nav-text">清单</span><span class="shoplist-nav-badge" aria-hidden="true">0</span>';
    actions.appendChild(btn);
    els.navBtn = btn;
    els.badge = btn.querySelector('.shoplist-nav-badge');
    btn.addEventListener('click', open);
    syncBadge();
  }

  function ensureShell() {
    if (els.dialog) return;
    var dialog = document.createElement('dialog');
    dialog.className = 'modal shoplist-dialog';
    dialog.id = 'shoplist-dialog';
    dialog.setAttribute('aria-label', '采购清单');
    dialog.innerHTML = '<div class="modal-inner shoplist-inner" id="shoplist-inner"></div>';
    document.body.appendChild(dialog);

    els.dialog = dialog;
    els.inner = dialog.querySelector('#shoplist-inner');

    dialog.addEventListener('click', function (event) { if (event.target === dialog) close(); });
    dialog.addEventListener('close', function () {
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open');
    });
    els.inner.addEventListener('click', onDialogClick);
    /* details 的 toggle 不冒泡，用捕获阶段记住展开状态，重绘后保持 */
    els.inner.addEventListener('toggle', function (event) {
      var detail = event.target;
      if (!detail || !detail.matches || !detail.matches('details.sl-place')) return;
      var locId = detail.getAttribute('data-loc');
      if (locId) openPlaces[locId] = !!detail.open;
    }, true);
    injectNavButton();
    syncBadge();
    syncButtons(document);
  }

  function onDialogClick(event) {
    var target = event.target;
    if (target.closest('[data-sl-close]')) { close(); return; }
    var viewBtn = target.closest('[data-sl-view]');
    if (viewBtn) {
      view = viewBtn.getAttribute('data-sl-view') === 'items' ? 'items' : 'places';
      showAllPlaces = false;
      els.inner.scrollTop = 0;
      renderDialog();
      return;
    }
    var qtyBtn = target.closest('[data-sl-qty]');
    if (qtyBtn) {
      var cid = qtyBtn.getAttribute('data-id');
      var delta = Number(qtyBtn.getAttribute('data-sl-qty')) || 0;
      setQty('component', cid, (state.components[cid] || 1) + delta);
      return;
    }
    var removeBtn = target.closest('[data-sl-remove]');
    if (removeBtn) {
      removeItem(removeBtn.getAttribute('data-kind'), removeBtn.getAttribute('data-id'), true);
      return;
    }
    if (target.closest('[data-sl-clear]')) {
      if (count() > 0) clearAll(true);
      return;
    }
    if (target.closest('[data-sl-show-all]')) {
      showAllPlaces = !showAllPlaces;
      renderDialog();
      return;
    }
    if (target.closest('[data-sl-retry]')) {
      libStatus = 'idle';
      renderDialog();
    }
  }

  function needsComponentLib() {
    return Object.keys(state.components).length > 0 && !(window.SC_COMPONENTS && window.SC_COMPONENT_SHOPS_FIXED);
  }

  function syncBadge() {
    if (!els.navBtn) return;
    var n = count();
    els.badge.textContent = n > 99 ? '99+' : String(n);
    els.navBtn.classList.toggle('has-items', n > 0);
    els.navBtn.setAttribute('aria-label', n > 0 ? '打开采购清单（' + n + ' 个条目）' : '打开采购清单');
  }

  function syncButtons(root) {
    var scope = root || document;
    if (!scope.querySelectorAll) return;
    Array.prototype.forEach.call(scope.querySelectorAll('[data-shoplist-toggle]'), function (btn) {
      var kind = btn.getAttribute('data-kind');
      var id = btn.getAttribute('data-id');
      var on = has(kind, id);
      var name = btn.getAttribute('data-shoplist-name') || '';
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var label = btn.querySelector('[data-shoplist-label]');
      if (label) label.textContent = on ? '已在采购清单' : '加入采购清单';
      btn.setAttribute('aria-label', (on ? '从采购清单移除 ' : '加入采购清单 ') + name);
    });
  }

  function toast(message) { if (typeof SC.toast === 'function') SC.toast(message); }

  function toggleItem(kind, id, name) {
    if (!kind || !id) return;
    var list = bucket(kind);
    if (list[id] != null) {
      delete list[id];
      save();
      syncBadge();
      syncButtons(document);
      toast('已从采购清单移除' + (name ? '：' + name : ''));
    } else {
      list[id] = 1;
      save();
      syncBadge();
      syncButtons(document);
      toast('已加入采购清单' + (name ? '：' + name : '') + '（共 ' + count() + ' 个条目）');
    }
    if (els.dialog && els.dialog.open) renderDialog();
  }

  function setQty(kind, id, qty) {
    if (kind !== 'component' || state.components[id] == null) return;
    state.components[id] = clampQty(qty);
    save();
    syncBadge();
    if (els.dialog && els.dialog.open) renderDialog();
  }

  function removeItem(kind, id, announce) {
    var list = bucket(kind);
    if (list[id] == null) return;
    var name = '';
    if (kind === 'ship') {
      var ship = SC.shipById ? SC.shipById(id) : null;
      name = ship ? ship.name : '';
    }
    delete list[id];
    save();
    syncBadge();
    syncButtons(document);
    if (announce) toast('已从采购清单移除' + (name ? '：' + name : ''));
    if (els.dialog && els.dialog.open) renderDialog();
  }

  function clearAll(announce) {
    state.ships = {};
    state.components = {};
    showAllPlaces = false;
    openPlaces = {};
    save();
    syncBadge();
    syncButtons(document);
    if (announce) toast('已清空采购清单');
    if (els.dialog && els.dialog.open) renderDialog();
  }

  function open() {
    ensureShell();
    injectNavButton();
    if (els.dialog.open) return;
    els.inner.scrollTop = 0;
    els.dialog.showModal();
    document.body.classList.add('modal-open');
    renderDialog();
  }

  function close() {
    if (els.dialog && els.dialog.open) els.dialog.close();
  }

  /* ---------- 渲染：公共部分 ---------- */
  function headerMarkup() {
    return '<button class="modal-close" type="button" data-sl-close aria-label="关闭采购清单">' + SC.icon.close + '</button>' +
      '<div class="shoplist-head">' +
        '<div class="shoplist-kicker">SHOPPING LIST</div>' +
        '<h2>采购清单 <small>' + count() + ' 个条目 · ' + totalQuantity() + ' 件</small></h2>' +
        '<p class="shoplist-sub">选好飞船和配件后，这里按购买地点给出可直接照做的购买方案：去哪买、买什么、一共多少 aUEC。</p>' +
      '</div>';
  }

  function emptyMarkup() {
    return '<div class="shoplist-empty">' +
      '<div class="shoplist-empty-icon">' + SC.shoplistIcon() + '</div>' +
      '<b>采购清单还是空的</b>' +
      '<p>在飞船或配件卡片、详情里点击清单图标，就能把想买的东西加进来；这里会告诉你到哪买、一次能不能买齐、一共要花多少。</p>' +
      '<div class="shoplist-empty-actions"><a class="btn-small" href="ships.html">去飞船库</a><a class="btn-small" href="components.html">去配件库</a></div>' +
    '</div>';
  }

  function loadingMarkup() {
    return '<div class="shoplist-loading"><span class="shoplist-spinner" aria-hidden="true"></span><b>正在载入配件库</b><small>首次打开含配件的清单需要读取配件价格与购买点…</small></div>';
  }

  function tabsMarkup(entries, groups) {
    return '<div class="shoplist-tabs" role="tablist" aria-label="采购清单视图">' +
      '<button class="sl-tab' + (view === 'places' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (view === 'places' ? 'true' : 'false') + '" data-sl-view="places">购买方案 <small>' + groups.length + ' 个地点</small></button>' +
      '<button class="sl-tab' + (view === 'items' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (view === 'items' ? 'true' : 'false') + '" data-sl-view="items">按条目 <small>' + entries.length + ' 项</small></button>' +
      '<button class="sl-clear" type="button" data-sl-clear>清空清单</button>' +
    '</div>';
  }

  function summaryBar(summary, entries) {
    var parts = ['<span class="shoplist-total-main">逐项最低价合计 <b>' + fmt(summary.lowestTotal) + ' aUEC</b></span>'];
    parts.push('<span>' + entries.length + ' 个条目 · ' + totalQuantity() + ' 件</span>');
    if (summary.noOffer) parts.push('<span class="shoplist-total-warn">' + summary.noOffer + ' 项暂无购买点，未计入合计</span>');
    return '<div class="shoplist-total">' + parts.join('') + '</div>';
  }

  /* ---------- 渲染：购买方案 ---------- */
  function stepMarkup(step, index, multi) {
    var linesHtml = step.lines.map(function (line) {
      var entry = line.entry;
      return '<li class="sl-step-line">' +
        '<a class="sl-step-line-name" href="' + esc(entry.url) + '"><b>' + esc(entry.name) + '</b><small>' + esc(entry.sub) + '</small></a>' +
        '<span class="sl-step-line-calc">' + (entry.qty > 1 ? '<small>' + entry.qty + ' × ' + fmt(line.price) + '</small>' : '') + '<b>' + fmt(line.price * entry.qty) + ' <small>aUEC</small></b></span>' +
      '</li>';
    }).join('');
    var headInner = '<span class="sl-step-no" aria-hidden="true">' + (index + 1) + '</span>' +
      '<a class="sl-step-loc" href="systems.html?loc=' + encodeURIComponent(step.locId) + '">' +
        '<b>' + esc(step.name) + '</b><small>' + esc(step.system || '') + ' · 买 ' + step.lines.length + ' 项</small>' +
      '</a>';
    var sumInner = '<span class="sl-step-sum"><b>' + fmt(step.sum) + '</b><small>aUEC</small></span>';
    if (!multi) {
      return '<li class="sl-step is-single">' +
        '<div class="sl-step-head">' + headInner + sumInner + '</div>' +
        '<ul class="sl-step-lines">' + linesHtml + '</ul>' +
      '</li>';
    }
    return '<li class="sl-step">' +
      '<div class="sl-step-head">' + headInner + sumInner + '</div>' +
      '<ul class="sl-step-lines">' + linesHtml + '</ul>' +
    '</li>';
  }

  function planMarkup(entries, groups, summary, plans) {
    var normalBuyableCount = entries.filter(function (e) { return !!e.bestNormal; }).length;
    if (!plans.steps.length) return '';
    var multi = plans.steps.length > 1;
    var title = multi ? '分 ' + plans.steps.length + ' 站购买' : '一次买齐 · ' + plans.steps[0].name;
    var tag = multi ? plans.steps.length + ' 站方案' : '推荐方案';
    var coverageNote = plans.steps.length === 1
      ? '普通购买地点均可一次买到这 ' + normalBuyableCount + ' 项'
      : '没有单一地点能买齐全部 ' + normalBuyableCount + ' 项，按覆盖条目最多、花费较低的顺序分站购买';
    var stepsHtml = plans.steps.map(function (step, index) { return stepMarkup(step, index, multi); }).join('');
    return '<section class="sl-plan" aria-label="推荐购买方案">' +
      '<div class="sl-plan-head">' +
        '<div class="sl-plan-copy">' +
          '<span class="sl-plan-tag">' + esc(tag) + '</span>' +
          '<h3 class="sl-plan-title">' + esc(title) + '</h3>' +
          '<p class="sl-plan-sub">' + esc(coverageNote) + '</p>' +
        '</div>' +
        '<div class="sl-plan-total"><small>方案合计</small><b>' + fmt(plans.sum) + '</b><span>aUEC</span><em>' + esc(diffText(plans.diff)) + '</em></div>' +
      '</div>' +
      '<ol class="sl-steps">' + stepsHtml + '</ol>' +
      '<p class="sl-plan-foot">按各地点最低价估算；同一地点多店有售时取最低价，实际库存与价格以游戏内为准。' +
        (summary.aggregateOnly ? ' 另有 ' + summary.aggregateOnly + ' 项仅在区域汇总点有售，未纳入本方案。' : '') + '</p>' +
    '</section>';
  }

  function unavailableMarkup(entries) {
    var rows = [];
    entries.forEach(function (entry) {
      if (!entry.offers.length) {
        rows.push({ entry: entry, type: 'none', note: entry.kind === 'ship' && entry.fallbackPrice ? '暂无商店购买点 · aUEC 参考价 ' + fmt(entry.fallbackPrice) : '暂无商店购买点' });
      } else if (entry.offers.every(function (o) { return isAggregateLoc(o.locId); })) {
        rows.push({ entry: entry, type: 'aggregate', note: '仅在区域汇总点有售 · 最低 ' + fmt(entry.best.price) + ' aUEC' });
      }
    });
    if (!rows.length) return '';
    var noOffer = rows.filter(function (r) { return r.type === 'none'; }).length;
    var aggregate = rows.length - noOffer;
    var titleBits = [];
    if (noOffer) titleBits.push(noOffer + ' 项暂无购买点');
    if (aggregate) titleBits.push(aggregate + ' 项仅在区域汇总点有售');
    var list = rows.map(function (row) {
      var entry = row.entry;
      return '<a class="sl-unavail-item' + (row.type === 'none' ? ' is-none' : '') + '" href="' + esc(entry.url) + '">' +
        '<span class="sl-unavail-main"><b>' + esc(entry.name) + '</b><small>' + esc(entry.sub) + '</small></span>' +
        '<span class="sl-unavail-status">' + esc(row.note) + '</span>' +
      '</a>';
    }).join('');
    return '<section class="sl-unavail" aria-label="未纳入购买方案的条目">' +
      '<div class="sl-unavail-head"><h3>未纳入方案</h3><span>' + esc(titleBits.join(' · ')) + '</span></div>' +
      '<div class="sl-unavail-list">' + list + '</div>' +
      '<p class="sl-unavail-note">这些条目没有普通购买地点，不计入方案合计；暂无购买点的条目也不计入底部逐项最低价合计。</p>' +
    '</section>';
  }

  function placesDetailMarkup(entries, groups) {
    var total = entries.length;
    var limit = showAllPlaces ? groups.length : Math.min(groups.length, 4);
    var shown = groups.slice(0, limit);
    var list = shown.map(function (group) {
      var open = !!openPlaces[group.locId];
      var subParts = [];
      if (group.system) subParts.push(group.system);
      subParts.push('可买 ' + group.covered + ' / ' + total + ' 项');
      if (group.aggregate) subParts.push('区域汇总');
      var lines = group.lines.map(function (line) {
        var entry = line.entry;
        return '<a class="sl-place-line" href="' + esc(entry.url) + '">' +
          '<span class="sl-place-line-name"><b>' + esc(entry.name) + '</b><small>' + entry.qty + ' × ' + fmt(line.price) + ' aUEC' + (line.shop ? ' · ' + esc(shopLabel(line.shop)) : '') + '</small></span>' +
          '<span class="sl-place-line-price">' + fmt(line.price * entry.qty) + ' <small>aUEC</small></span>' +
        '</a>';
      }).join('');
      return '<details class="sl-place' + (group.aggregate ? ' is-aggregate' : '') + '" data-loc="' + esc(group.locId) + '"' + (open ? ' open' : '') + '>' +
        '<summary>' +
          '<span class="sl-place-name"><b>' + esc(group.name) + '</b><small>' + esc(subParts.join(' · ')) + '</small></span>' +
          '<span class="sl-place-sum"><b>' + fmt(group.sum) + '</b><small>aUEC</small></span>' +
        '</summary>' +
        '<div class="sl-place-lines">' + lines + '</div>' +
      '</details>';
    }).join('');
    var more = groups.length > 4
      ? '<button class="sl-show-all" type="button" data-sl-show-all>' + (showAllPlaces ? '收起，只看前 4 个地点' : '显示全部 ' + groups.length + ' 个购买地点') + '</button>'
      : '';
    return '<section class="sl-places-section" aria-label="全部购买地点">' +
      '<div class="shoplist-section-head"><h3>地点明细</h3><span>按可买条目数与合计金额排序；点击地点展开购买清单</span></div>' +
      '<div class="sl-places">' + list + '</div>' + more +
    '</section>';
  }

  function placesMarkup(entries, groups, summary, plans) {
    var parts = [];
    if (plans.steps.length) {
      parts.push(planMarkup(entries, groups, summary, plans));
    } else {
      parts.push('<div class="sl-no-plan"><b>暂时没有可执行的普通地点购买方案</b><span>清单中的条目暂无普通地点购买记录；可在下方“按条目”查看参考价。</span></div>');
    }
    parts.push(unavailableMarkup(entries));
    if (groups.length) parts.push(placesDetailMarkup(entries, groups));
    return parts.join('');
  }

  /* ---------- 渲染：按条目 ---------- */
  function itemsMarkup(entries) {
    var rows = entries.map(function (entry) {
      var qtyControl = entry.kind === 'component'
        ? '<div class="sl-qty" role="group" aria-label="' + esc(entry.name) + ' 数量">' +
            '<button type="button" data-sl-qty="-1" data-id="' + esc(entry.id) + '" aria-label="减少 ' + esc(entry.name) + ' 数量"' + (entry.qty <= 1 ? ' disabled' : '') + '>−</button>' +
            '<span aria-live="polite">' + entry.qty + '</span>' +
            '<button type="button" data-sl-qty="1" data-id="' + esc(entry.id) + '" aria-label="增加 ' + esc(entry.name) + ' 数量"' + (entry.qty >= 99 ? ' disabled' : '') + '>+</button>' +
          '</div>'
        : '<span class="sl-qty-fixed">× 1</span>';
      var bestLine;
      if (entry.best) {
        bestLine = '最低 <b>' + fmt(entry.best.price) + ' aUEC</b> <span class="sl-best-loc">· ' + esc(locLabel(entry.best.locId)) + (isAggregateLoc(entry.best.locId) ? '（区域汇总）' : '') + (entry.best.shop ? ' · ' + esc(shopLabel(entry.best.shop)) : '') + '</span>';
      } else {
        bestLine = '暂无商店购买点' + (entry.kind === 'ship' && entry.fallbackPrice ? ' · aUEC 参考价 ' + fmt(entry.fallbackPrice) : '');
      }
      var subText = entry.subtotal != null ? fmt(entry.subtotal) + ' <small>aUEC</small>' : '—';
      return '<article class="sl-item">' +
        '<div class="sl-item-main"><span class="sl-item-kind">' + esc(entry.kind === 'ship' ? '飞船' : '配件') + '</span>' +
          '<div class="sl-item-copy">' +
            '<a class="sl-item-name" href="' + esc(entry.url) + '"><b>' + esc(entry.name) + '</b></a>' +
            '<small class="sl-item-subline">' + esc(entry.sub) + '</small>' +
            '<small class="sl-item-bestline' + (entry.best ? '' : ' is-none') + '">' + bestLine + '</small>' +
          '</div>' +
        '</div>' +
        '<div class="sl-item-side">' +
          qtyControl +
          '<span class="sl-item-sub"><b>' + subText + '</b><small>小计</small></span>' +
          '<button class="sl-item-remove" type="button" data-sl-remove data-kind="' + esc(entry.kind) + '" data-id="' + esc(entry.id) + '" aria-label="从清单移除 ' + esc(entry.name) + '">' + SC.icon.close + '</button>' +
        '</div>' +
      '</article>';
    }).join('');
    return '<div class="sl-items">' + rows + '</div>';
  }

  /* ---------- 渲染入口 ---------- */
  function renderDialog() {
    if (!els.inner) return;
    var keepScroll = els.inner.scrollTop;
    if (needsComponentLib() && libStatus !== 'error') {
      if (libStatus !== 'loading') {
        libStatus = 'loading';
        SC.ensureComponentLibrary(function (ok) {
          libStatus = ok ? 'idle' : 'error';
          if (els.dialog && els.dialog.open) renderDialog();
        });
      }
      els.inner.innerHTML = headerMarkup() + loadingMarkup();
      els.inner.scrollTop = 0;
      return;
    }
    var entries = buildEntries();
    if (!entries.length) {
      if (libStatus === 'error' && Object.keys(state.components).length) {
        els.inner.innerHTML = headerMarkup() +
          '<div class="shoplist-warn">配件库加载失败，暂时无法解析清单中的配件价格与购买点。<button class="btn-small" type="button" data-sl-retry>重新加载</button></div>';
      } else {
        els.inner.innerHTML = headerMarkup() + emptyMarkup();
      }
      els.inner.scrollTop = keepScroll;
      return;
    }
    var groups = placeGroups(entries);
    var summary = summarize(entries);
    var plans = computePlans(entries, groups);
    var body = view === 'places' ? placesMarkup(entries, groups, summary, plans) : itemsMarkup(entries);
    var libWarn = libStatus === 'error'
      ? '<div class="shoplist-warn">配件库加载失败，配件条目暂时无法解析价格与购买点。<button class="btn-small" type="button" data-sl-retry>重新加载</button></div>'
      : '';
    els.inner.innerHTML = headerMarkup() + tabsMarkup(entries, groups) + libWarn + '<div class="shoplist-body">' + body + '</div>' + summaryBar(summary, entries);
    els.inner.scrollTop = keepScroll;
  }

  /* ---------- 对外接口 ---------- */
  SC.shopping = {
    has: has,
    count: count,
    totalQuantity: totalQuantity,
    toggle: toggleItem,
    setQty: setQty,
    remove: removeItem,
    clear: clearAll,
    open: open,
    close: close,
    syncButtons: syncButtons,
    syncBadge: syncBadge,
    isOpen: function () { return !!(els.dialog && els.dialog.open); }
  };

  /* 捕获阶段处理所有 [data-shoplist-toggle]，避免卡片/列表的点击事件把详情弹窗打开 */
  document.addEventListener('click', function (event) {
    var toggle = event.target.closest && event.target.closest('[data-shoplist-toggle]');
    if (!toggle) return;
    event.preventDefault();
    event.stopPropagation();
    toggleItem(toggle.getAttribute('data-kind'), toggle.getAttribute('data-id'), toggle.getAttribute('data-shoplist-name') || '');
  }, true);

  ensureShell();
  /* common.js 构建完导航后调用（见 common.js init() 末尾的 SC.afterChromeReady） */
  var prevAfterChrome = SC.afterChromeReady;
  SC.afterChromeReady = function () {
    if (typeof prevAfterChrome === 'function') prevAfterChrome();
    injectNavButton();
    syncBadge();
    syncButtons(document);
  };
  if (document.readyState !== 'loading' && !els.navBtn) injectNavButton();
})();
