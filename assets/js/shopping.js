/* =========================================================
   公民导航 · 采购清单（飞船 / 配件）
   ---------------------------------------------------------
   - 数据保存在 localStorage['mobiglas_shopping_v1']：
     { ships: { shipId: 1 }, components: { componentId: 数量 } }
   - 飞船购买点来自 SC.shopIndex（SC_SHOPS.locations[*].buy）
   - 配件购买点来自 SC_COMPONENTS[*].shops（首次需要时按需载入配件库）
   - 所有页面按钮通过 [data-shoplist-toggle][data-kind][data-id] 接入；
     本脚本在捕获阶段处理点击，避免触发卡片自身的打开详情。
   ========================================================= */

(function () {
  'use strict';

  if (!window.SC || !document.body) return;
  var page = document.body.getAttribute('data-page') || '';
  if (['home', 'ships', 'components', 'systems'].indexOf(page) === -1) return;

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
      var best = null;
      entry.offers.forEach(function (offer) {
        if (!best || offer.price < best.price) best = offer;
      });
      entry.best = best;
      entry.subtotal = best ? best.price * entry.qty : null;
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
        aggregate: !!AGGREGATE_LOCS[locId],
        lines: lines,
        covered: lines.length,
        sum: lines.reduce(function (acc, line) { return acc + line.price * line.entry.qty; }, 0)
      };
    });
    groups.sort(function (a, b) {
      return b.covered - a.covered || a.sum - b.sum || a.name.localeCompare(b.name);
    });
    return groups;
  }

  function summarize(entries, groups) {
    var lowestTotal = 0, noOffer = 0;
    entries.forEach(function (entry) {
      if (entry.subtotal != null) lowestTotal += entry.subtotal;
      else noOffer++;
    });
    var full = groups.filter(function (group) { return entries.length > 0 && group.covered === entries.length; });
    return {
      lowestTotal: lowestTotal,
      noOffer: noOffer,
      fullCount: full.length,
      bestFull: full.length ? full[0] : null,
      topGroup: groups.length ? groups[0] : null
    };
  }

  /* ---------- 弹窗与按钮 ---------- */
  var els = {};
  var view = 'places';
  var libStatus = 'idle'; /* idle | loading | error */
  var libLoaded = false;
  var openPlaces = {};

  function ensureShell() {
    if (els.fab) return;
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'shoplist-fab';
    fab.className = 'shoplist-fab';
    fab.setAttribute('aria-haspopup', 'dialog');
    fab.setAttribute('aria-label', '打开采购清单');
    fab.innerHTML = SC.shoplistIcon() + '<span class="shoplist-fab-text">采购清单</span><span class="shoplist-fab-badge" id="shoplist-badge" aria-hidden="true">0</span>';
    document.body.appendChild(fab);

    var dialog = document.createElement('dialog');
    dialog.className = 'modal shoplist-dialog';
    dialog.id = 'shoplist-dialog';
    dialog.setAttribute('aria-label', '采购清单');
    dialog.innerHTML = '<div class="modal-inner shoplist-inner" id="shoplist-inner"></div>';
    document.body.appendChild(dialog);

    els.fab = fab;
    els.badge = fab.querySelector('#shoplist-badge');
    els.dialog = dialog;
    els.inner = dialog.querySelector('#shoplist-inner');

    fab.addEventListener('click', open);
    dialog.addEventListener('click', function (event) { if (event.target === dialog) close(); });
    dialog.addEventListener('close', function () {
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open');
    });
    els.inner.addEventListener('click', onDialogClick);
    /* details 的 toggle 不冒泡，用捕获阶段记住每个地点的展开状态，重绘后保持 */
    els.inner.addEventListener('toggle', function (event) {
      var detail = event.target;
      if (!detail || !detail.matches || !detail.matches('details.sl-place')) return;
      var locId = detail.getAttribute('data-loc');
      if (locId) openPlaces[locId] = !!detail.open;
    }, true);
    syncBadge();
    syncButtons(document);
  }

  function onDialogClick(event) {
    var target = event.target;
    if (target.closest('[data-sl-close]')) { close(); return; }
    var viewBtn = target.closest('[data-sl-view]');
    if (viewBtn) {
      view = viewBtn.getAttribute('data-sl-view') === 'items' ? 'items' : 'places';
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
    if (target.closest('[data-sl-retry]')) {
      libStatus = 'idle';
      renderDialog();
    }
  }

  function needsComponentLib() {
    return Object.keys(state.components).length > 0 && !(window.SC_COMPONENTS && window.SC_COMPONENT_SHOPS_FIXED);
  }

  function syncBadge() {
    if (!els.fab) return;
    var n = count();
    els.badge.textContent = n > 99 ? '99+' : String(n);
    els.fab.classList.toggle('has-items', n > 0);
    els.fab.setAttribute('aria-label', n > 0 ? '打开采购清单（' + n + ' 项）' : '打开采购清单');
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
      toast('已加入采购清单' + (name ? '：' + name : '') + '（共 ' + count() + ' 项）');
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
    save();
    syncBadge();
    syncButtons(document);
    if (announce) toast('已清空采购清单');
    if (els.dialog && els.dialog.open) renderDialog();
  }

  function open() {
    ensureShell();
    if (els.dialog.open) return;
    els.inner.scrollTop = 0;
    els.dialog.showModal();
    document.body.classList.add('modal-open');
    renderDialog();
  }

  function close() {
    if (els.dialog && els.dialog.open) els.dialog.close();
  }

  /* ---------- 渲染 ---------- */
  function headerMarkup() {
    return '<button class="modal-close" type="button" data-sl-close aria-label="关闭采购清单">' + SC.icon.close + '</button>' +
      '<div class="shoplist-head">' +
        '<div class="shoplist-kicker">SHOPPING LIST</div>' +
        '<h2>采购清单 <small>' + count() + ' 项 · ' + totalQuantity() + ' 件</small></h2>' +
        '<p class="shoplist-sub">按地点看哪一站能一次买齐，或按条目逐项比价；价格为 aUEC，来自当前数据快照。</p>' +
      '</div>';
  }

  function emptyMarkup() {
    return '<div class="shoplist-empty">' +
      '<div class="shoplist-empty-icon">' + SC.shoplistIcon() + '</div>' +
      '<b>采购清单还是空的</b>' +
      '<p>在飞船或配件卡片、详情里点击清单图标，就能把想买的东西加进来；这里会按购买地点汇总价格。</p>' +
      '<div class="shoplist-empty-actions"><a class="btn-small" href="ships.html">去飞船库</a><a class="btn-small" href="components.html">去配件库</a></div>' +
    '</div>';
  }

  function loadingMarkup() {
    return '<div class="shoplist-loading"><span class="shoplist-spinner" aria-hidden="true"></span><b>正在载入配件库</b><small>首次打开含配件的清单需要读取配件价格与购买点…</small></div>';
  }

  function tabsMarkup(entries, groups) {
    return '<div class="shoplist-tabs" role="tablist" aria-label="采购清单视图">' +
      '<button class="sl-tab' + (view === 'places' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (view === 'places' ? 'true' : 'false') + '" data-sl-view="places">按地点汇总 <small>' + groups.length + ' 个地点</small></button>' +
      '<button class="sl-tab' + (view === 'items' ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (view === 'items' ? 'true' : 'false') + '" data-sl-view="items">按条目 <small>' + entries.length + ' 项</small></button>' +
      '<button class="sl-clear" type="button" data-sl-clear>清空</button>' +
    '</div>';
  }

  function placesMarkup(entries, groups, summary) {
    if (!groups.length) {
      return '<div class="shoplist-empty"><b>清单中的条目暂无购买点</b><p>它们可能只通过官网售卖、蓝图制造或暂未收录游戏内购买记录。</p></div>';
    }
    var total = entries.length;
    var verdict = '';
    if (summary.bestFull) {
      var diff = summary.bestFull.sum - summary.lowestTotal;
      var note = summary.noOffer ? '（另有 ' + summary.noOffer + ' 项暂无购买点，未计入）' : '';
      var compare = diff > 0 ? '比逐项最低价合计多 ' + fmt(diff) + ' aUEC' : (diff < 0 ? '比逐项最低价合计少 ' + fmt(-diff) + ' aUEC' : '与逐项最低价合计相同');
      verdict = '<div class="sl-verdict is-good"><span class="sl-verdict-tag">一次买齐</span><div><b>' + esc(summary.bestFull.name) + '</b><small>' + total + ' 项合计 ' + fmt(summary.bestFull.sum) + ' aUEC · ' + compare + note + '</small></div></div>';
    } else {
      var top = summary.topGroup;
      var coverNote = summary.noOffer
        ? '有 ' + summary.noOffer + ' 项暂无购买点，无法一次买齐。'
        : '没有单一地点能覆盖全部 ' + total + ' 项，可能需要拆成多站购买。';
      verdict = '<div class="sl-verdict is-warn"><span class="sl-verdict-tag">需分站</span><div><b>' + esc(top.name) + ' 覆盖最多（' + top.covered + ' / ' + total + ' 项）</b><small>' + coverNote + '</small></div></div>';
    }
    var listHtml = groups.map(function (group, index) {
      var open = openPlaces.hasOwnProperty(group.locId) ? openPlaces[group.locId] : index === 0;
      var subParts = [];
      if (group.system) subParts.push(group.system);
      subParts.push(group.covered + ' / ' + total + ' 项');
      if (group.aggregate) subParts.push('区域汇总');
      var lines = group.lines.map(function (line) {
        var entry = line.entry;
        return '<a class="sl-place-line" href="' + esc(entry.url) + '">' +
          '<span class="sl-place-line-name"><b>' + esc(entry.name) + '</b><small>' + entry.qty + ' × ' + fmt(line.price) + ' aUEC' + (line.shop ? ' · ' + esc(shopLabel(line.shop)) : '') + '</small></span>' +
          '<span class="sl-place-line-price">' + fmt(line.price * entry.qty) + ' <small>aUEC</small></span>' +
        '</a>';
      }).join('');
      return '<details class="sl-place' + (group.covered === total ? ' is-full' : '') + '" data-loc="' + esc(group.locId) + '"' + (open ? ' open' : '') + '>' +
        '<summary>' +
          '<span class="sl-place-name"><b>' + esc(group.name) + '</b><small>' + esc(subParts.join(' · ')) + '</small></span>' +
          (group.covered === total ? '<span class="sl-place-badge">可买齐</span>' : '') +
          '<span class="sl-place-sum"><b>' + fmt(group.sum) + '</b><small>aUEC</small></span>' +
        '</summary>' +
        '<div class="sl-place-lines">' + lines + '</div>' +
      '</details>';
    }).join('');
    return verdict +
      '<div class="shoplist-section-head"><h3>按地点购买</h3><span>覆盖条目多的站点排在前面；同一地点多店有售时取最低价</span></div>' +
      '<div class="sl-places">' + listHtml + '</div>';
  }

  function itemsMarkup(entries, summary) {
    var rows = entries.map(function (entry) {
      var qtyControl = entry.kind === 'component'
        ? '<div class="sl-qty" role="group" aria-label="' + esc(entry.name) + ' 数量">' +
            '<button type="button" data-sl-qty="-1" data-kind="component" data-id="' + esc(entry.id) + '" aria-label="减少 ' + esc(entry.name) + ' 数量"' + (entry.qty <= 1 ? ' disabled' : '') + '>−</button>' +
            '<span aria-live="polite">' + entry.qty + '</span>' +
            '<button type="button" data-sl-qty="1" data-kind="component" data-id="' + esc(entry.id) + '" aria-label="增加 ' + esc(entry.name) + ' 数量"' + (entry.qty >= 99 ? ' disabled' : '') + '>+</button>' +
          '</div>'
        : '<span class="sl-qty-fixed">× 1</span>';
      var bestLine = entry.best
        ? '最低 ' + fmt(entry.best.price) + ' aUEC · ' + esc(locLabel(entry.best.locId)) + (entry.best.shop ? ' · ' + esc(shopLabel(entry.best.shop)) : '')
        : '暂无商店购买点' + (entry.kind === 'ship' && entry.fallbackPrice ? ' · aUEC 参考价 ' + fmt(entry.fallbackPrice) : '');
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

  function summaryBar(summary, entries) {
    var bits = ['逐项最低价合计 <b>' + fmt(summary.lowestTotal) + ' aUEC</b>'];
    if (summary.noOffer) bits.push('<span>' + summary.noOffer + ' 项暂无购买点，未计入合计</span>');
    bits.push('<span>' + entries.length + ' 个条目 · ' + totalQuantity() + ' 件</span>');
    return '<div class="shoplist-total">' + bits.map(function (bit) { return '<span>' + bit + '</span>'; }).join('') + '</div>';
  }

  function renderDialog() {
    if (!els.inner) return;
    var keepScroll = els.inner.scrollTop;
    if (needsComponentLib() && libStatus !== 'error') {
      if (libStatus !== 'loading') {
        libStatus = 'loading';
        SC.ensureComponentLibrary(function (ok) {
          libLoaded = ok;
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
    var summary = summarize(entries, groups);
    var body = view === 'places' ? placesMarkup(entries, groups, summary) : itemsMarkup(entries, summary);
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
})();
