/* =========================================================
   MOBIGLAS · 飞船页（商店价格版）
   ========================================================= */

(function () {
  'use strict';

  if (document.body.getAttribute('data-page') !== 'ships') return;

  var PAGE_SIZE = 36;
  var COMPARE_KEY = 'mobiglas_compare_v1';

  function loadCompare() {
    try {
      var raw = localStorage.getItem(COMPARE_KEY);
      var ids = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(ids)) return [];
      return ids.filter(function (id, index, list) { return SC.shipById(id) && list.indexOf(id) === index; }).slice(0, 3);
    } catch (e) { return []; }
  }
  function saveCompare() {
    try { localStorage.setItem(COMPARE_KEY, JSON.stringify(state.compare)); } catch (e) { /* 隐私模式 */ }
  }

  var state = {
    q: '', role: '全部', size: '全部', maker: '', status: '', sort: 'default',
    favOnly: false, shopOnly: false, compare: loadCompare(), limit: PAGE_SIZE, rendered: false
  };
  var els = {};

  function initShipHeroSlides() {
    var host = document.getElementById('ships-hero-slides');
    var caption = document.getElementById('ships-hero-caption');
    if (!host) return;
    var ids = ['carrack', 'polaris', '890-jump', 'reclaimer', 'constellation-phoenix', 'f8c-lightning'];
    var slides = ids.map(function (id) {
      var ship = SC.shipById(id);
      var media = SC.shipMedia(id);
      return ship && media && (media.hero || media.card) ? { ship: ship, src: media.hero || media.card } : null;
    }).filter(Boolean);
    if (!slides.length) return;
    /* 仅首图立即加载，其余在轮播切换前再按需载入，避免首屏同时下载多张大图。 */
    host.innerHTML = slides.map(function (slide, i) {
      return '<img ' + (i === 0 ? 'src="' + SC.escapeHtml(slide.src) + '"' : 'data-src="' + SC.escapeHtml(slide.src) + '"') +
        ' width="1600" height="900" alt="' + SC.escapeHtml(slide.ship.name) + ' 飞船展示" class="' + (i === 0 ? 'active' : '') + '"' +
        (i === 0 ? ' fetchpriority="high"' : '') + ' decoding="async">';
    }).join('');
    var imgs = Array.prototype.slice.call(host.querySelectorAll('img'));
    function label(slide) {
      if (caption) caption.textContent = slide.ship.name.toUpperCase() + ' / ' + slide.ship.role;
    }
    label(slides[0]);
    var hero = document.getElementById('ships-hero');
    if (hero) {
      hero.addEventListener('mousemove', function (event) {
        if (event.pointerType === 'touch') return;
        var r = hero.getBoundingClientRect();
        var x = (event.clientX - r.left) / r.width - 0.5;
        var y = (event.clientY - r.top) / r.height - 0.5;
        hero.style.setProperty('--px', (x * 34).toFixed(2));
        hero.style.setProperty('--py', (y * 22).toFixed(2));
      });
      hero.addEventListener('mouseleave', function () {
        hero.style.setProperty('--px', '0');
        hero.style.setProperty('--py', '0');
      });
    }
    if (imgs.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var index = 0;
    function go(nextIndex) {
      var next = imgs[nextIndex];
      if (!next) return;
      var reveal = function () {
        imgs[index].classList.remove('active');
        next.classList.add('active');
        index = nextIndex;
        label(slides[index]);
      };
      if (next.getAttribute('src')) { reveal(); return; }
      var done = false;
      var finish = function () { if (done) return; done = true; reveal(); };
      next.onload = finish;
      next.onerror = finish;
      next.src = next.getAttribute('data-src');
      if (next.complete && next.naturalWidth) finish();
    }
    setInterval(function () {
      if (document.hidden) return;
      go((index + 1) % imgs.length);
    }, 7000);
  }

  function init() {
    initShipHeroSlides();
    var heroCount = document.getElementById('hero-ship-count');
    if (heroCount) heroCount.textContent = SC.ships.length;

    els.grid = document.getElementById('ship-grid');
    els.count = document.getElementById('result-count');
    els.search = document.getElementById('ship-search');
    els.maker = document.getElementById('maker-filter');
    els.status = document.getElementById('status-filter');
    els.sort = document.getElementById('sort-select');
    els.roleChips = document.getElementById('role-chips');
    els.sizeChips = document.getElementById('size-chips');
    els.favFilter = document.getElementById('fav-filter');
    els.shopFilter = document.getElementById('shop-filter');
    els.reset = document.getElementById('reset-filters');
    els.tray = document.getElementById('compare-tray');
    els.trayChips = document.getElementById('tray-chips');
    els.trayCount = document.getElementById('tray-count');
    els.compareOpen = document.getElementById('compare-open');
    els.compareClear = document.getElementById('compare-clear');
    els.shipDialog = document.getElementById('ship-modal');
    els.shipInner = document.getElementById('ship-modal-inner');
    els.compareDialog = document.getElementById('compare-dialog');
    els.compareInner = document.getElementById('compare-modal-inner');

    buildFilterOptions();
    applyUrlState();
    bindEvents();
    render();

    var params = new URLSearchParams(window.location.search);
    var shipId = params.get('ship');
    if (shipId && SC.shipById(shipId)) setTimeout(function () { openShip(shipId, false); }, 80);
    else if (state.compareAutoOpen) setTimeout(openCompare, 160);
  }

  function shop(id) { return SC.shipShop(id); }

  /* ---------- 筛选器 ---------- */
  function countByRole(role) {
    return SC.ships.filter(function (s) { return role === '全部' || (s.tags || []).indexOf(role) !== -1; }).length;
  }
  function countBySize(size) {
    return SC.ships.filter(function (s) { return size === '全部' || s.size === size; }).length;
  }
  function countAvailable() {
    return SC.ships.filter(function (s) { var x = shop(s.id); return x.buy.length || x.rent.length || s.auec; }).length;
  }

  /* 搜索归一化：去掉大小写与音标的差异，使 "hyun" 能匹配 "Hyūn"。 */
  function flatText(value) {
    return String(value == null ? '' : value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function matchesExcept(exclude, s) {
    if (exclude !== 'role' && state.role !== '全部' && (s.tags || []).indexOf(state.role) === -1) return false;
    if (exclude !== 'size' && state.size !== '全部' && s.size !== state.size) return false;
    if (state.maker && SC.manuName(s.maker) !== state.maker) return false;
    if (state.status && s.status !== state.status) return false;
    if (state.favOnly && !SC.isFav('ship', s.id)) return false;
    if (state.shopOnly) { var sh = shop(s.id); if (!sh.buy.length && !sh.rent.length && !s.auec) return false; }
    if (state.q) {
      var hay = flatText([s.name, s.cn, s.maker, SC.manuName(s.maker), s.role, (s.tags || []).join(' '), SC.shipBlurb(s), SC.shipFit(s), s.buy].join(' '));
      if (hay.indexOf(state.q) === -1) return false;
    }
    return true;
  }

  function updateFilterCounts() {
    if (!els.roleChips || !els.sizeChips) return;
    var roleBase = SC.ships.filter(function (s) { return matchesExcept('role', s); });
    var sizeBase = SC.ships.filter(function (s) { return matchesExcept('size', s); });
    Array.prototype.forEach.call(els.roleChips.querySelectorAll('[data-role]'), function (btn) {
      var role = btn.getAttribute('data-role');
      var n = role === '全部' ? roleBase.length : roleBase.filter(function (s) { return (s.tags || []).indexOf(role) !== -1; }).length;
      var small = btn.querySelector('small');
      if (small) small.textContent = n;
    });
    Array.prototype.forEach.call(els.sizeChips.querySelectorAll('[data-size]'), function (btn) {
      var size = btn.getAttribute('data-size');
      var n = size === '全部' ? sizeBase.length : sizeBase.filter(function (s) { return s.size === size; }).length;
      var small = btn.querySelector('small');
      if (small) small.textContent = n;
    });
  }

  function buildFilterOptions() {
    var roles = ['全部'].concat(SC.roles);
    els.roleChips.innerHTML = roles.map(function (r) {
      return '<button class="chip' + (r === '全部' ? ' active' : '') + '" type="button" data-role="' + r + '">' + SC.escapeHtml(r) + ' <small>' + countByRole(r) + '</small></button>';
    }).join('');

    var sizes = ['全部', 'SNUB', 'S', 'M', 'L', 'CAP', 'GND'];
    els.sizeChips.innerHTML = sizes.map(function (sz) {
      return '<button class="chip' + (sz === '全部' ? ' active' : '') + '" type="button" data-size="' + sz + '">' + SC.escapeHtml(sz === '全部' ? '全部舰级' : SC.sizes[sz]) + ' <small>' + countBySize(sz) + '</small></button>';
    }).join('');

    var makerLabels = {};
    SC.ships.forEach(function (s) { makerLabels[SC.manuName(s.maker)] = 1; });
    var makers = Object.keys(makerLabels).sort();
    els.maker.innerHTML = '<option value="">全部制造商</option>' + makers.map(function (m) {
      return '<option value="' + SC.escapeHtml(m) + '">' + SC.escapeHtml(m) + '</option>';
    }).join('');

    els.status.innerHTML = '<option value="">全部状态</option>' + SC.statuses.map(function (s) {
      return '<option value="' + s + '">' + s + '</option>';
    }).join('');

    els.favFilter.querySelector('small').textContent = SC.favs.ships.length;
    els.shopFilter.querySelector('small').textContent = countAvailable();
  }

  /* ---------- URL 状态：筛选、对比可刷新保留或整段分享 ---------- */
  var SORT_VALUES = ['default', 'auec-asc', 'auec-desc', 'usd-asc', 'usd-desc', 'cargo-desc', 'speed-desc'];
  var SIZE_VALUES = ['全部', 'SNUB', 'S', 'M', 'L', 'CAP', 'GND'];

  function applyUrlState() {
    var params = new URLSearchParams(window.location.search);
    var q = params.get('q');
    if (q) { state.q = flatText(q.trim()); els.search.value = q; }
    var role = params.get('role');
    if (role && (role === '全部' || SC.roles.indexOf(role) !== -1)) {
      state.role = role;
      SC.$$('.chip', els.roleChips).forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-role') === role); });
    }
    var size = params.get('size');
    if (size && SIZE_VALUES.indexOf(size) !== -1) {
      state.size = size;
      SC.$$('.chip', els.sizeChips).forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-size') === size); });
    }
    var maker = params.get('maker');
    if (maker && Array.prototype.some.call(els.maker.options, function (opt) { return opt.value === maker; })) {
      state.maker = maker;
      els.maker.value = maker;
    }
    var status = params.get('status');
    if (status && SC.statuses.indexOf(status) !== -1) {
      state.status = status;
      els.status.value = status;
    }
    var sort = params.get('sort');
    if (sort && SORT_VALUES.indexOf(sort) !== -1) {
      state.sort = sort;
      els.sort.value = sort;
    }
    if (params.get('fav') === '1') { state.favOnly = true; els.favFilter.classList.add('active'); }
    if (params.get('shop') === '1') { state.shopOnly = true; els.shopFilter.classList.add('active'); }
    var compare = params.get('compare');
    state.compareAutoOpen = false;
    if (compare) {
      var localBefore = state.compare.slice();
      var ids = compare.split(',').map(function (x) { return x.trim(); }).filter(function (id, index, list) {
        return id && SC.shipById(id) && list.indexOf(id) === index;
      }).slice(0, 3);
      if (ids.length) {
        state.compare = ids;
        saveCompare();
        /* 从别人分享的链接首次打开（本地尚无同一组对比）时自动展开对比弹窗；本机刷新不反复打扰。 */
        state.compareAutoOpen = ids.length >= 2 && localBefore.join(',') !== ids.join(',');
      }
    }
    if (SC.syncSelects) SC.syncSelects();
  }

  function syncUrlState() {
    var url;
    try { url = new URL(window.location.href); } catch (e) { return; }
    var p = url.searchParams;
    function setOrDelete(key, value) { if (value) p.set(key, value); else p.delete(key); }
    setOrDelete('q', els.search ? els.search.value.trim() : '');
    setOrDelete('role', state.role !== '全部' ? state.role : '');
    setOrDelete('size', state.size !== '全部' ? state.size : '');
    setOrDelete('maker', state.maker || '');
    setOrDelete('status', state.status || '');
    setOrDelete('sort', state.sort !== 'default' ? state.sort : '');
    setOrDelete('fav', state.favOnly ? '1' : '');
    setOrDelete('shop', state.shopOnly ? '1' : '');
    setOrDelete('compare', state.compare.length ? state.compare.join(',') : '');
    /* 逗号在查询串中合法；保留 compare=id1,id2,id3 的可读形式，方便分享 */
    var query = p.toString().replace(/%2C/gi, ',');
    var next = url.pathname + (query ? '?' + query : '') + url.hash;
    var current = window.location.pathname + window.location.search + window.location.hash;
    if (next === current) return;
    try { window.history.replaceState({}, '', next); } catch (e) {}
  }

  /* ---------- 事件 ---------- */
  function bindEvents() {
    els.search.addEventListener('input', SC.debounce(function () {
      state.q = flatText(els.search.value);
      state.limit = PAGE_SIZE;
      render();
    }, 120));

    els.roleChips.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-role]'); if (!btn) return;
      state.role = btn.getAttribute('data-role');
      SC.$$('.chip', els.roleChips).forEach(function (b) { b.classList.toggle('active', b === btn); });
      state.limit = PAGE_SIZE;
      render();
    });
    els.sizeChips.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-size]'); if (!btn) return;
      state.size = btn.getAttribute('data-size');
      SC.$$('.chip', els.sizeChips).forEach(function (b) { b.classList.toggle('active', b === btn); });
      state.limit = PAGE_SIZE;
      render();
    });

    els.maker.addEventListener('change', function () { state.maker = els.maker.value; state.limit = PAGE_SIZE; render(); });
    els.status.addEventListener('change', function () { state.status = els.status.value; state.limit = PAGE_SIZE; render(); });
    els.sort.addEventListener('change', function () { state.sort = els.sort.value; state.limit = PAGE_SIZE; render(); });

    els.favFilter.addEventListener('click', function () {
      state.favOnly = !state.favOnly;
      els.favFilter.classList.toggle('active', state.favOnly);
      state.limit = PAGE_SIZE;
      render();
    });
    els.shopFilter.addEventListener('click', function () {
      state.shopOnly = !state.shopOnly;
      els.shopFilter.classList.toggle('active', state.shopOnly);
      state.limit = PAGE_SIZE;
      render();
    });

    els.reset.addEventListener('click', resetFilters);

    els.grid.addEventListener('click', function (e) {
      if (e.target.closest('[data-shoplist-toggle]')) return;
      var card = e.target.closest('.ship-card'); if (!card) return;
      var id = card.getAttribute('data-id');
      var action = e.target.closest('[data-action]');
      var kind = action ? action.getAttribute('data-action') : 'open';
      if (kind === 'fav') { toggleFavorite(id, action); return; }
      if (kind === 'compare') { toggleCompare(id); return; }
      openShip(id, true);
    });

    els.trayChips.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-remove]');
      if (btn) toggleCompare(btn.getAttribute('data-remove'));
    });
    els.compareOpen.addEventListener('click', openCompare);
    els.compareClear.addEventListener('click', function () {
      state.compare = [];
      saveCompare();
      render();
    });

    [els.shipDialog, els.compareDialog].forEach(function (dlg) {
      var close = SC.$('.modal-close', dlg);
      if (close) close.addEventListener('click', function () {
        if (dlg === els.shipDialog) closeShipModal(); else closeCompareModal();
      });
      dlg.addEventListener('click', function (e) {
        if (e.target !== dlg) return;
        if (dlg === els.shipDialog) closeShipModal(); else closeCompareModal();
      });
      dlg.addEventListener('close', function () {
        document.body.classList.remove('modal-open');
        if (dlg === els.shipDialog) clearShipParam();
      });
      dlg.addEventListener('cancel', function () {
        document.body.classList.remove('modal-open');
        if (dlg === els.shipDialog) clearShipParam();
      });
    });
  }

  function clearShipParam() {
    var url = new URL(window.location.href);
    if (!url.searchParams.has('ship')) return;
    url.searchParams.delete('ship');
    try { window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash); } catch (e) {}
  }
  function closeShipModal() {
    if (els.shipDialog && els.shipDialog.open) els.shipDialog.close();
    document.body.classList.remove('modal-open');
    clearShipParam();
  }
  function closeCompareModal() {
    if (els.compareDialog && els.compareDialog.open) els.compareDialog.close();
    document.body.classList.remove('modal-open');
  }

  function resetFilters() {
    state.q = ''; state.role = '全部'; state.size = '全部'; state.maker = ''; state.status = ''; state.sort = 'default'; state.favOnly = false; state.shopOnly = false; state.limit = PAGE_SIZE;
    els.search.value = ''; els.maker.value = ''; els.status.value = ''; els.sort.value = 'default';
    els.favFilter.classList.remove('active'); els.shopFilter.classList.remove('active');
    if (SC.syncSelects) SC.syncSelects();
    SC.$$('.chip', els.roleChips).forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-role') === '全部'); });
    SC.$$('.chip', els.sizeChips).forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-size') === '全部'); });
    render();
  }

  /* ---------- 过滤 / 排序 ---------- */
  function filteredShips() {
    var list = SC.ships.filter(function (s) {
      if (state.role !== '全部' && (s.tags || []).indexOf(state.role) === -1) return false;
      if (state.size !== '全部' && s.size !== state.size) return false;
      if (state.maker && SC.manuName(s.maker) !== state.maker) return false;
      if (state.status && s.status !== state.status) return false;
      if (state.favOnly && !SC.isFav('ship', s.id)) return false;
      if (state.shopOnly) { var sh = shop(s.id); if (!sh.buy.length && !sh.rent.length && !s.auec) return false; }
      if (state.q) {
        var hay = flatText([s.name, s.cn, s.maker, SC.manuName(s.maker), s.role, (s.tags || []).join(' '), SC.shipBlurb(s), SC.shipFit(s), s.buy].join(' '));
        if (hay.indexOf(state.q) === -1) return false;
      }
      return true;
    });

    if (state.sort !== 'default') {
      list = list.slice().sort(function (a, b) {
        var av, bv;
        var sa = shop(a.id).buy[0] || (a.auec ? { price: a.auec } : null);
        var sb = shop(b.id).buy[0] || (b.auec ? { price: b.auec } : null);
        switch (state.sort) {
          case 'auec-asc': av = sa ? sa.price : Infinity; bv = sb ? sb.price : Infinity; break;
          case 'auec-desc': av = sa ? sa.price : -1; bv = sb ? sb.price : -1; break;
          case 'usd-asc': av = a.usd == null ? Infinity : a.usd; bv = b.usd == null ? Infinity : b.usd; break;
          case 'usd-desc': av = a.usd == null ? -1 : a.usd; bv = b.usd == null ? -1 : b.usd; break;
          case 'cargo-desc': av = a.cargo || 0; bv = b.cargo || 0; break;
          case 'speed-desc': av = a.max || 0; bv = b.max || 0; break;
          default: av = 0; bv = 0;
        }
        if (av === bv) return a.name.localeCompare(b.name);
        return av < bv ? 1 : -1;
      });
      if (state.sort.indexOf('asc') !== -1) list.reverse();
    }
    return list;
  }

  function statusClass(status) { return status === '限时' ? 'limited' : (status === '概念' ? 'concept' : 'live'); }
  function sizeLabel(size) { return SC.sizes[size] || size; }

  function fallbackMarkup(name) {
    return '<div class="media-fallback">' + SC.icon.ship + '<strong>' + SC.escapeHtml(name) + '</strong></div>';
  }
  function shipImage(s, variant) {
    var media = SC.shipMedia(s.id) || {};
    var src = variant === 'hero' ? (media.hero || media.card) : (media.card || media.hero);
    if (!src) return fallbackMarkup(s.name);
    return '<img src="' + SC.escapeHtml(src) + '" width="' + (variant === 'hero' ? 1600 : 800) + '" height="' + (variant === 'hero' ? 900 : 450) + '" alt="' + SC.escapeHtml(s.name) + ' 飞船外观" ' +
      (variant === 'hero' ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"') + ' decoding="async">';
  }

  function loadoutData(ship) {
    var data = window.SC_SHIP_LOADOUTS && SC_SHIP_LOADOUTS[ship.id];
    if (!data || (!data.guns.length && !data.missiles.length)) return null;
    return data;
  }

  function weaponLabel(name) {
    return SC.weaponName ? SC.weaponName(name) : name;
  }

  function dossierWeapons(ship) {
    var data = loadoutData(ship);
    if (data) {
      var chips = data.guns.map(function (gun) {
        return '<span class="ds-chip"><small>' + gun.count + '×</small><b>S' + gun.size + '</b><em>' + SC.escapeHtml(weaponLabel(gun.name)) + '</em>' + (gun.mount ? '<i>' + SC.escapeHtml(gun.mount) + '</i>' : '') + '</span>';
      });
      chips = chips.concat(data.missiles.map(function (missile) {
        return '<span class="ds-chip missile"><small>' + missile.count + '×</small><b>S' + missile.size + '</b><em>' + SC.escapeHtml(weaponLabel(missile.name)) + '</em><i>导弹</i></span>';
      }));
      if (chips.length) return chips.join('');
    }
    var segments = String(ship.weapons || '').split('·').map(function (part) { return part.trim(); }).filter(Boolean);
    var fallback = segments.map(function (segment) {
      var match = segment.match(/^(\d+)×\s*(S\d+)\s*(.*)$/i);
      if (!match) return '<span class="ds-chip"><em>' + SC.escapeHtml(segment) + '</em></span>';
      return '<span class="ds-chip"><small>' + match[1] + '×</small><b>' + match[2].toUpperCase() + '</b><em>' + SC.escapeHtml(match[3] ? weaponLabel(match[3]) : '固定') + '</em></span>';
    });
    if (ship.missiles && ship.missiles !== '—') {
      fallback.push('<span class="ds-chip missile"><small>导弹</small><em>' + SC.escapeHtml(ship.missiles) + '</em></span>');
    }
    return fallback.length ? fallback.join('') : '<span class="ds-muted">暂无武装记录</span>';
  }

  function loadoutSummary(ship) {
    var data = loadoutData(ship);
    if (!data) return ship.weapons || '—';
    var parts = data.guns.slice(0, 3).map(function (gun) {
      return gun.count + '× S' + gun.size + ' ' + weaponLabel(gun.name);
    });
    if (data.missiles.length) {
      parts.push(data.missiles[0].count + '× S' + data.missiles[0].size + ' ' + weaponLabel(data.missiles[0].name));
    }
    return parts.join(' · ') || ship.weapons || '—';
  }

  /* 详情层：有 SC_SHIP_DETAILS 时以它为准；概念船再用 SC_SHIP_CONCEPTS 补入 API 已有的尺寸与乘员。 */
  function shipConcept(ship) {
    return (window.SC_SHIP_CONCEPTS && SC_SHIP_CONCEPTS[ship.id]) || null;
  }

  function shipDetails(ship) {
    var base = (window.SC_SHIP_DETAILS && SC_SHIP_DETAILS[ship.id]) || null;
    var concept = shipConcept(ship);
    if (!concept) return base || {};
    var detail = { __concept: concept };
    if (base) Object.keys(base).forEach(function (key) { detail[key] = base[key]; });
    ['dim', 'mass', 'crew'].forEach(function (key) {
      if (detail[key] == null && concept[key] != null) detail[key] = concept[key];
    });
    return detail;
  }

  function oneDecimal(value) {
    if (value == null || isNaN(Number(value))) return '—';
    var number = Number(value);
    return Math.abs(number - Math.round(number)) < 0.05
      ? String(Math.round(number))
      : number.toFixed(1);
  }

  function dimensionText(detail) {
    var dim = detail.dim || {};
    if (!dim.length || !dim.width || !dim.height) return '—';
    return oneDecimal(dim.length) + '×' + oneDecimal(dim.width) + '×' + oneDecimal(dim.height) + ' m';
  }

  function massText(value) {
    return value ? oneDecimal(Number(value) / 1000) + ' t' : '—';
  }

  function rangeText(value) {
    return value ? oneDecimal(Number(value) / 1e9) + ' Gm' : '—';
  }

  function dpsText(value) {
    if (!value) return '—';
    return Number(value).toLocaleString('en-US', { maximumFractionDigits: 1 });
  }

  function pilotDps(ship, detail) {
    var map = window.SC_SHIP_PILOT_DPS || {};
    if (map[ship.id] != null) return map[ship.id];
    if (detail.pilotDps != null) return detail.pilotDps;
    return detail.dps;
  }

  function shipWeaponHtml(ship) {
    var data = loadoutData(ship);
    if (!data) return SC.escapeHtml(ship.weapons || '—');
    var guns = data.guns.map(function (gun) {
      return gun.count + '× S' + gun.size + ' ' + SC.escapeHtml(weaponLabel(gun.name));
    }).join(' · ');
    var missiles = data.missiles.map(function (missile) {
      return missile.count + '× S' + missile.size + ' ' + SC.escapeHtml(weaponLabel(missile.name));
    }).join(' · ');
    return guns + (missiles ? (guns ? '<br>' : '') + '<i>导弹</i> ' + missiles : '');
  }

  function crewText(ship, detail) {
    var crew = detail.crew;
    if (crew && typeof crew === 'object') {
      var min = Number(crew.min) || 0;
      var max = Number(crew.max) || 0;
      if (min && max && min !== max) return min + '–' + max;
      if (min || max) return String(min || max);
    }
    return ship.crew || '—';
  }

  function shipSpecRows(ship) {
    var detail = shipDetails(ship);
    var agility = detail.agility || {};
    var cargo = detail.cargo != null ? detail.cargo : ship.cargo;
    var scm = detail.scm || ship.scm;
    var topSpeed = detail.max || ship.max;
    return [
      ['外形尺寸', dimensionText(detail)],
      ['质量', massText(detail.mass)],
      ['乘员', SC.escapeHtml(crewText(ship, detail))],
      ['货舱', cargo ? SC.fmtNumber(cargo) + ' SCU' : '—'],
      ['SCM', scm ? SC.fmtNumber(scm) + ' m/s' : '—'],
      ['极速', topSpeed ? SC.fmtNumber(topSpeed) + ' m/s' : '—'],
      ['护盾', detail.shieldHp ? SC.fmtNumber(detail.shieldHp) + ' HP' : SC.escapeHtml(ship.shield || '—')],
      ['船体', detail.hull ? SC.fmtNumber(detail.hull) + ' HP' : (ship.hull ? SC.fmtNumber(ship.hull) + ' HP' : '—')],
      ['量子燃料', detail.qFuel ? oneDecimal(detail.qFuel) + ' SCU' : '—'],
      ['量子航程', rangeText(detail.qRange)],
      ['机动', (agility.pitch || agility.yaw || agility.roll) ? oneDecimal(agility.pitch) + '/' + oneDecimal(agility.yaw) + '/' + oneDecimal(agility.roll) : '—'],
      ['飞行员可控制 DPS', dpsText(pilotDps(ship, detail))],
      ['武器配置', shipWeaponHtml(ship), true]
    ];
  }

  function shipCardMarkup(ship, index, noReveal) {
    var selected = state.compare.indexOf(ship.id) !== -1;
    var fav = SC.isFav('ship', ship.id);
    var listed = !!(window.SC.shopping && SC.shopping.has('ship', ship.id));
    var status = statusClass(ship.status);
    var sh = shop(ship.id);
    var minBuy = sh.buy[0] ? sh.buy[0].price : ship.auec;
    var detail = shipDetails(ship);
    var cargo = detail.cargo != null ? detail.cargo : ship.cargo;
    var topSpeed = detail.max || ship.max;
    var shieldHp = detail.shieldHp || ship.shieldHp;
    var dps = pilotDps(ship, detail);
    function figure(label, value, unit) {
      var missing = value == null || value === '' || value === 0;
      return '<div class="sc-fig"><dt>' + label + '</dt><dd>' + (missing ? '<span class="sc-na">—</span>' : SC.fmtNumber(value) + '<small>' + (unit || '') + '</small>') + '</dd></div>';
    }
    var shieldFig = shieldHp
      ? figure('护盾', shieldHp, 'HP')
      : '<div class="sc-fig"><dt>护盾</dt><dd><span class="sc-na">' + SC.escapeHtml(ship.shield || '—') + '</span></dd></div>';
    return '<article class="ship-card' + (noReveal ? '' : ' reveal') + (selected ? ' selected' : '') + '" data-id="' + ship.id + '" style="--i:' + (index % 6) + '">' +
      '<div class="sc-media">' +
        shipImage(ship, 'card') +
        '<div class="sc-shade"></div>' +
        '<span class="sc-status ' + status + '">' + SC.escapeHtml(ship.status) + '</span>' +
        '<div class="sc-actions">' +
          '<button class="sc-action fav' + (fav ? ' on' : '') + '" type="button" data-action="fav" data-id="' + ship.id + '" aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="' + (fav ? '取消收藏 ' : '收藏 ') + SC.escapeHtml(ship.name) + '">' + SC.favIcon(fav) + '</button>' +
          '<button class="sc-action compare' + (selected ? ' on' : '') + '" type="button" data-action="compare" data-id="' + ship.id + '" aria-pressed="' + (selected ? 'true' : 'false') + '" aria-label="' + (selected ? '移出对比 ' : '加入对比 ') + SC.escapeHtml(ship.name) + '">' + (selected ? SC.icon.check : SC.icon.plus) + '</button>' +
          '<button class="sc-action list' + (listed ? ' on' : '') + '" type="button" data-shoplist-toggle data-kind="ship" data-id="' + ship.id + '" data-shoplist-name="' + SC.escapeHtml(ship.name) + '" aria-pressed="' + (listed ? 'true' : 'false') + '" aria-label="' + (listed ? '从采购清单移除 ' : '加入采购清单 ') + SC.escapeHtml(ship.name) + '">' + SC.shoplistIcon() + '</button>' +
        '</div>' +
        '<div class="sc-heading">' +
          '<span class="sc-maker">' + SC.escapeHtml(SC.manuName(ship.maker)) + '</span>' +
          '<h3 class="sc-name">' + SC.escapeHtml(ship.name) + (ship.cn && ship.cn !== ship.name ? '<em>' + SC.escapeHtml(ship.cn) + '</em>' : '') + '</h3>' +
        '</div>' +
        '<span class="sc-usd">' + (ship.usd != null ? SC.fmtUSD(ship.usd) : '—') + '</span>' +
      '</div>' +
      '<div class="sc-body">' +
        '<div class="sc-meta"><span>' + SC.escapeHtml(ship.role) + '</span><i></i><span>' + sizeLabel(ship.size) + '</span><i></i><span>乘员 ' + SC.escapeHtml(crewText(ship, detail)) + '</span></div>' +
        '<dl class="sc-figs">' + figure('货舱', cargo, 'SCU') + figure('极速', topSpeed, 'm/s') + shieldFig + figure('飞行员 DPS', dps, '') + '</dl>' +
        '<div class="sc-foot">' +
          '<div class="sc-auec"><small>aUEC 参考价</small><b>' + (minBuy ? SC.fmtNumber(minBuy) : '<span class="is-empty">—</span>') + '</b></div>' +
          '<button class="sc-open" type="button" data-action="open" aria-label="查看 ' + SC.escapeHtml(ship.name) + ' 档案">查看档案 ' + SC.icon.arrow + '</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  var COMPONENT_LABELS = {
    radar: '雷达', power_plants: '动力装置', coolers: '冷却器', shield_generators: '护盾发生器',
    quantum_drives: '量子引擎', fuel_tanks: '燃料箱', quantum_fuel_tanks: '量子燃料箱',
    jump_modules: '跳跃模块', life_support: '生命维持'
  };

  var INTERNAL_COMPONENT_ZH = {
    'Internal Tank': '内置燃料箱',
    'Fuel Tank': '燃料箱',
    'Quantum Fuel Tank': '量子燃料箱',
    'Manned Turret': '载人炮塔',
    'Remote Turret': '遥控炮塔',
    'Turret': '炮塔',
    'Maneuver Thrusters': '机动推进器',
    'Main Thrusters': '主推进器',
    'Retro Thrusters': '反推推进器',
    'VTOL Thrusters': '垂直起降推进器',
    'Shield Generator': '护盾发生器',
    'Power Plant': '动力装置',
    'Cooler': '冷却器',
    'Quantum Drive': '量子引擎',
    'Radar': '雷达',
    'Life Support': '生命维持',
    'Jump Module': '跳跃模块',
    'Fuel Intake': '燃料进气口',
    'Salvage Head': '打捞头',
    'Tractor Beam': '牵引光束'
  };
  function componentName(name) {
    return INTERNAL_COMPONENT_ZH[name] || (SC.weaponName ? SC.weaponName(name) : name);
  }

  function partSizeText(size) {
    if (size == null || size === '') return '—';
    var text = String(size);
    return /^[0-9]+$/.test(text) ? 'S' + text : text;
  }

  function dossierComponents(ship) {
    var components = shipDetails(ship).components || [];
    var seen = {};
    var rows = components.filter(function (component) {
      if (!COMPONENT_LABELS[component.type]) return false;
      var key = component.type + '|' + component.name + '|' + component.size;
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    }).map(function (component) {
      var size = partSizeText(component.size);
      var count = component.mounts > 1 ? '×' + component.mounts : '';
      var inner = '<span>' + COMPONENT_LABELS[component.type] + '</span><b>' + SC.escapeHtml(componentName(component.name)) + '</b><small>' + size + (count ? ' ' + count : '') + '</small>';
      /* 只有能映射到配件库的 5 类核心组件可点开“同尺寸配件参考”；其余类型保持只读。 */
      if (SC.COMPONENT_TYPE_MAP && SC.COMPONENT_TYPE_MAP[component.type] && component.name) {
        return '<button class="ds-comp ds-comp-btn" type="button" data-part-type="' + SC.escapeHtml(component.type) + '" data-part-name="' + SC.escapeHtml(component.name) + '" data-part-size="' + SC.escapeHtml(component.size == null ? '' : component.size) + '" aria-label="查看 ' + SC.escapeHtml(COMPONENT_LABELS[component.type] + ' ' + componentName(component.name)) + ' 的同尺寸在售配件">' + inner + '</button>';
      }
      return '<div class="ds-comp">' + inner + '</div>';
    });
    return rows.length ? rows.join('') : '';
  }

  /* ---------- 配件参考面板：飞船核心组件 ↔ 配件库 ---------- */
  var partDialogEl = null;
  var partPanelToken = 0;

  function gradeRank(grade) {
    var order = { A: 0, B: 1, C: 2, D: 3 };
    return order[grade] == null ? 9 : order[grade];
  }

  function ensurePartDialog() {
    if (partDialogEl) return partDialogEl;
    var dlg = document.createElement('dialog');
    dlg.className = 'modal part-dialog';
    dlg.id = 'part-dialog';
    dlg.setAttribute('aria-label', '配件参考');
    dlg.innerHTML = '<div class="modal-inner part-panel" id="part-dialog-inner"></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (event) { if (event.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () {
      var shipDialog = document.getElementById('ship-modal');
      if (!shipDialog || !shipDialog.open) document.body.classList.remove('modal-open');
    });
    partDialogEl = dlg;
    return dlg;
  }

  function partRowMarkup(item, isDefault) {
    var locs = {};
    (item.shops || []).forEach(function (s) { if (s.locId) locs[s.locId] = 1; });
    var points = Object.keys(locs).length || (item.shops || []).length;
    return '<a class="part-row' + (isDefault ? ' is-default' : '') + '" href="components.html?component=' + encodeURIComponent(item.id) + '">' +
      '<span class="part-row-main"><b>' + SC.escapeHtml(item.name || item.en || '') + '</b>' +
        (item.en && item.en !== item.name ? '<small>' + SC.escapeHtml(item.en) + '</small>' : '') +
        '<em>' + SC.escapeHtml(SC.manuName(item.manu)) + (item.grade ? ' · ' + SC.escapeHtml(item.grade) + ' 级' : '') + (isDefault ? ' · <u>默认装配件</u>' : '') + '</em>' +
      '</span>' +
      '<span class="part-row-price"><b>' + (item.minPrice != null ? SC.fmtNumber(item.minPrice) : '—') + '</b><small>' + (item.minPrice != null ? 'aUEC 起 · ' + points + ' 个地点' : '商店无售') + '</small></span>' +
    '</a>';
  }

  function renderPartPanelBody(part, ok, retry) {
    var body = document.getElementById('part-panel-body');
    if (!body) return;
    if (!ok) {
      body.innerHTML = '<div class="part-empty"><b>配件库加载失败</b><span>请检查网络连接后重试。</span><button class="btn-small" type="button" data-part-retry>重新加载</button></div>';
      var retryBtn = body.querySelector('[data-part-retry]');
      if (retryBtn) retryBtn.addEventListener('click', retry);
      return;
    }
    var lib = window.SC_COMPONENTS || [];
    var libType = SC.COMPONENT_TYPE_MAP[part.type];
    var sizeText = String(part.size == null ? '' : part.size);
    var hasSize = sizeText !== '';
    var norm = SC.normPartName(part.name);
    var matching = [];
    if (norm) {
      matching = lib.filter(function (item) {
        if (item.type !== libType) return false;
        if (hasSize && String(item.size) !== sizeText) return false;
        var en = SC.normPartName(item.en);
        var nm = SC.normPartName(item.name);
        return (en && en === norm) || (nm && nm === norm);
      });
    }
    var onSale = hasSize ? lib.filter(function (item) {
      return item.type === libType && String(item.size) === sizeText && (item.shops || []).length;
    }).sort(function (a, b) {
      var da = gradeRank(a.grade), db = gradeRank(b.grade);
      if (da !== db) return da - db;
      var pa = a.minPrice == null ? Infinity : a.minPrice;
      var pb = b.minPrice == null ? Infinity : b.minPrice;
      if (pa !== pb) return pa - pb;
      return String(a.name || a.en || '').localeCompare(String(b.name || b.en || ''));
    }) : [];
    var matchIds = {};
    matching.forEach(function (item) { matchIds[item.id] = 1; });
    var baseHtml = matching.length
      ? '<div class="part-section"><h3 class="part-section-title">默认装配件 <small>DEFAULT</small></h3><div class="part-list">' + matching.map(function (item) { return partRowMarkup(item, true); }).join('') + '</div></div>'
      : '';
    var listHtml = onSale.length
      ? '<div class="part-list">' + onSale.map(function (item) { return partRowMarkup(item, !!matchIds[item.id]); }).join('') + '</div>'
      : '<div class="part-empty"><b>' + (hasSize ? '该尺寸暂无可查在售配件' : '该组件未标注标准尺寸') + '</b><span>可以到配件库查看同类别其他尺寸的配件。</span></div>';
    body.innerHTML = baseHtml +
      '<div class="part-section"><h3 class="part-section-title">同尺寸在售替代件 <small>' + SC.escapeHtml(partSizeText(part.size)) + ' · ' + onSale.length + ' 件</small></h3>' + listHtml + '</div>' +
      '<p class="part-note">替代件只按配件类型与尺寸筛选，不代表游戏内一定兼容所有飞船；最低价与购买点数量来自当前数据快照。</p>' +
      '<div class="part-foot"><a class="part-more" href="components.html?type=' + encodeURIComponent(libType) + '">在配件库查看全部' + SC.escapeHtml(COMPONENT_LABELS[part.type] || '') + ' ' + SC.icon.arrow + '</a></div>';
  }

  function openPartPanel(ship, part) {
    var dlg = ensurePartDialog();
    var inner = document.getElementById('part-dialog-inner');
    var token = ++partPanelToken;
    inner.innerHTML =
      '<button class="modal-close" type="button" data-part-close aria-label="关闭配件参考">' + SC.icon.close + '</button>' +
      '<div class="part-kicker">飞船核心组件 · ' + SC.escapeHtml(ship.name) + '</div>' +
      '<h2 class="part-title">' + SC.escapeHtml(COMPONENT_LABELS[part.type] || part.type) + ' <span>' + SC.escapeHtml(componentName(part.name)) + ' · ' + SC.escapeHtml(partSizeText(part.size)) + '</span></h2>' +
      '<p class="part-lead">按同类型、同尺寸查找配件库中的在售替代件，供配装参考；实际兼容性以游戏内为准。</p>' +
      '<div class="part-body" id="part-panel-body"><div class="part-loading">正在载入配件库并匹配同尺寸配件…</div></div>';
    inner.querySelector('[data-part-close]').addEventListener('click', function () { dlg.close(); });
    if (!dlg.open) {
      dlg.showModal();
      document.body.classList.add('modal-open');
    }
    inner.scrollTop = 0;
    SC.ensureComponentLibrary(function (ok) {
      if (token !== partPanelToken || !dlg.open) return;
      renderPartPanelBody(part, ok, function () { openPartPanel(ship, part); });
    });
  }

  function dossierCombat(ship) {
    var detail = shipDetails(ship);
    var pilot = Number(pilotDps(ship, detail)) || 0;
    var total = Number(detail.dps) || 0;
    var other = Math.max(0, total - pilot);
    var cells = [['飞行员可控制 DPS', dpsText(pilot)]];
    if (other > 0.5) {
      cells.push(['炮塔 / 遥控 DPS', dpsText(other)]);
      cells.push(['合计 DPS', dpsText(total)]);
    }
    if (detail.sustainedDps != null) cells.push(['持续 DPS（全武器）', dpsText(detail.sustainedDps)]);
    if (detail.missileDamage != null) cells.push(['导弹齐射伤害', dpsText(detail.missileDamage)]);
    return '<div class="ds-combat-grid">' + cells.map(function (cell) {
      return '<div><span>' + cell[0] + '</span><b>' + cell[1] + '</b></div>';
    }).join('') + '</div>' +
      '<p class="ds-note">固定武器和可联动炮塔由飞行员直接控制；需要炮手的炮塔、点防与舱门武器不计入飞行员可控制 DPS。合计 DPS 假设所有武器都有人使用。</p>';
  }

  /* 概念船提示：当前借船（loaner）。只对站内状态为“概念”且 SC_SHIP_CONCEPTS 收录的船显示。 */
  function conceptMarkup(ship) {
    if (ship.status !== '概念') return '';
    var concept = shipConcept(ship);
    if (!concept) return '';
    var loaners = concept.loaner || [];
    var chips = loaners.length
      ? loaners.map(function (loaner) {
          if (loaner.id && SC.shipById(loaner.id)) {
            return '<a class="ds-loaner-chip" href="ships.html?ship=' + encodeURIComponent(loaner.id) + '" data-loaner-ship="' + SC.escapeHtml(loaner.id) + '">' + SC.escapeHtml(loaner.name || loaner.id) + '</a>';
          }
          return '<span class="ds-loaner-chip is-text">' + SC.escapeHtml(loaner.name || '') + '</span>';
        }).join('')
      : '<span class="ds-loaner-empty">暂无公开借船记录</span>';
    return '<section class="ds-concept" aria-label="概念船说明">' +
      '<div class="ds-concept-copy"><span class="ds-concept-tag">概念阶段</span><b>当前借船 <em>LOANER</em></b><small>船体尚未实装期间，官网购买可借用的飞船；数据快照 Alpha 4.10.3。</small></div>' +
      '<div class="ds-loaners">' + chips + '</div>' +
    '</section>';
  }

  function dossierFigures(ship) {
    var detail = shipDetails(ship);
    var cargo = detail.cargo != null ? detail.cargo : ship.cargo;
    var topSpeed = detail.max || ship.max;
    var shieldHp = detail.shieldHp || ship.shieldHp;
    var dps = pilotDps(ship, detail);
    function cell(label, en, value, unit) {
      var missing = value == null || value === '' || value === 0;
      return '<div class="ds-fig"><dt>' + label + '<small>' + en + '</small></dt><dd>' + (missing ? '—' : SC.fmtNumber(value) + (unit ? '<em>' + unit + '</em>' : '')) + '</dd></div>';
    }
    var shieldCell = shieldHp
      ? cell('护盾', 'SHIELD', shieldHp, 'HP')
      : '<div class="ds-fig"><dt>护盾<small>SHIELD</small></dt><dd class="ds-fig-text">' + SC.escapeHtml(ship.shield || '—') + '</dd></div>';
    return '<dl class="ds-figures">' + cell('货舱', 'CARGO', cargo, 'SCU') + cell('极速', 'TOP SPEED', topSpeed, 'm/s') + shieldCell + cell('飞行员 DPS', 'PILOT DPS', dps, '') + '</dl>';
  }

  function dossierSpecs(ship) {
    var skip = { '货舱': 1, '极速': 1, '护盾': 1, '飞行员可控制 DPS': 1 };
    var rows = shipSpecRows(ship).filter(function (row) { return !skip[row[0]]; }).map(function (row) {
      var wide = row[2] ? ' is-wide' : '';
      var label = row[0] === '机动' ? '机动性（俯仰 / 偏航 / 滚转）' : row[0];
      var value = row[0] === '机动' && row[1] !== '—' ? row[1] + ' °/s' : row[1];
      return '<div class="ds-spec' + wide + '"><dt>' + label + '</dt><dd>' + value + '</dd></div>';
    }).join('');
    return '<dl class="ds-specs">' + rows + '</dl>';
  }

  /* ---------- 卡片 ---------- */
  function render() {
    var list = filteredShips();
    var firstPaint = !state.rendered;
    state.rendered = true;
    updateFilterCounts();
    els.count.textContent = '共 ' + SC.ships.length + ' 艘 · 当前 ' + list.length + ' 艘';
    updateTray();
    syncUrlState();

    var oldMore = document.getElementById('ship-load-more');
    if (oldMore) oldMore.remove();

    if (!list.length) {
      els.grid.innerHTML = '<div class="empty-state"><b>没有匹配的飞船</b>调整筛选条件。<button class="btn-small" type="button" id="empty-reset" style="margin-top:14px">清空筛选</button></div>';
      var er = document.getElementById('empty-reset');
      if (er) er.addEventListener('click', resetFilters);
      return;
    }

    var shown = list.slice(0, state.limit);
    /* 仅首次进入列表时播放逐张揭示；之后的筛选、搜索、排序、加载更多即时呈现，不再迟滞 */
    els.grid.innerHTML = shown.map(function (s, i) { return shipCardMarkup(s, i, !firstPaint); }).join('');

    if (list.length > shown.length) {
      var more = document.createElement('button');
      more.id = 'ship-load-more';
      more.type = 'button';
      more.className = 'ship-load-more';
      more.innerHTML = '加载更多飞船 <small>还有 ' + (list.length - shown.length) + ' 艘</small>';
      more.addEventListener('click', function () {
        state.limit += PAGE_SIZE;
        render();
      });
      els.grid.insertAdjacentElement('afterend', more);
    }

    if (typeof SC.refreshReveal === 'function') SC.refreshReveal();
    if (SC.bindTilt) SC.bindTilt('.ship-card');
  }

  /* ---------- 收藏 / 对比 ---------- */
  function toggleFavorite(id, btn) {
    var fav = SC.toggleFav('ship', id);
    var ship = SC.shipById(id);
    if (btn) {
      btn.classList.toggle('on', fav);
      btn.innerHTML = SC.favIcon(fav);
      btn.setAttribute('aria-pressed', fav ? 'true' : 'false');
      btn.setAttribute('aria-label', (fav ? '取消收藏 ' : '收藏 ') + (ship ? ship.name : ''));
    }
    els.favFilter.querySelector('small').textContent = SC.favs.ships.length;
    if (SC.toast) SC.toast(fav ? '已收藏 ' + (ship ? ship.name : '') : '已取消收藏');
    if (state.favOnly && !fav) render();
  }
  function toggleCompare(id) {
    var idx = state.compare.indexOf(id);
    if (idx === -1) {
      if (state.compare.length >= 3) { toast('最多对比 3 艘飞船'); return; }
      state.compare.push(id);
      saveCompare();
      render();
      if (SC.toast) SC.toast('已加入对比，可选择 2–3 艘飞船进行比较');
      return;
    }
    state.compare.splice(idx, 1);
    saveCompare();
    render();
  }
  function updateTray() {
    els.tray.classList.toggle('show', state.compare.length > 0);
    els.trayCount.textContent = state.compare.length + ' / 3';
    els.trayChips.innerHTML = state.compare.map(function (id) {
      var s = SC.shipById(id);
      return '<span class="tray-chip">' + SC.escapeHtml(s.name) + '<button type="button" data-remove="' + id + '" aria-label="移除">×</button></span>';
    }).join('');
    els.compareOpen.disabled = state.compare.length < 2;
    els.compareClear.disabled = state.compare.length === 0;
  }
  function toast(msg) {
    if (SC.toast) SC.toast(msg);
  }

  /* ---------- 详情 ---------- */
  function openShip(id, updateUrl) {
    var s = SC.shipById(id); if (!s) return;
    var sh = shop(id);
    var fav = SC.isFav('ship', id);
    var status = statusClass(s.status);
    var media = SC.shipMedia(id) || {};
    var minBuy = sh.buy[0] ? sh.buy[0].price : s.auec;
    var hero = shipImage(s, 'hero');
    var credit = media.credit || 'CIG / RSI';
    var source = media.source
      ? '<a class="ds-credit" href="' + SC.escapeHtml(media.source) + '" target="_blank" rel="noopener">图片 © ' + SC.escapeHtml(credit) + '</a>'
      : '<span class="ds-credit">图片 © ' + SC.escapeHtml(credit) + '</span>';
    var blurb = SC.shipBlurb(s) || '';
    var fit = SC.shipFit(s) || '';
    var intro = (blurb ? '<p class="ds-blurb">' + SC.escapeHtml(blurb) + '</p>' : '') +
      (fit ? '<p class="ds-fit">' + SC.escapeHtml(fit) + '</p>' : '');
    var compHtml = dossierComponents(s);
    var inList = !!(window.SC.shopping && SC.shopping.has('ship', id));

    var buyRows = sh.buy.map(function (b) {
      var l = SC.locationById(b.locId) || {};
      return '<a class="ds-market-row" href="systems.html?loc=' + encodeURIComponent(b.locId) + '">' +
        '<span class="ds-market-place"><b>' + SC.escapeHtml(SC.zhName(l) || l.name || b.locId) + '</b><small>' + SC.escapeHtml(SC.shopName(b.shop)) + '</small></span>' +
        '<span class="ds-market-price"><b>' + SC.fmtNumber(b.price) + '</b><small>aUEC</small></span>' +
        '<span class="ds-market-go" aria-hidden="true">' + SC.icon.arrow + '</span>' +
      '</a>';
    }).join('');
    var buyFallback = (!sh.buy.length && s.buy) ? '<p class="ds-muted">购买参考：' + SC.escapeHtml(SC.localizeShopText(s.buy)) + (s.auec ? ' · 最低 ' + SC.fmtNumber(s.auec) + ' aUEC' : '') + '</p>' : '';
    var rentFallback = (!sh.rent.length && s.rent) ? '<p class="ds-muted">历史参考租赁点（当前快照无租赁记录）：' + SC.escapeHtml(SC.localizeShopText(s.rent)) + '</p>' : '';
    var rentRows = sh.rent.map(function (r) {
      var l = SC.locationById(r.locId) || {};
      return '<a class="ds-market-row rent" href="systems.html?loc=' + encodeURIComponent(r.locId) + '">' +
        '<span class="ds-market-place"><b>' + SC.escapeHtml(SC.zhName(l) || l.name || r.locId) + '</b><small>' + SC.escapeHtml(SC.shopName(r.shop)) + '</small></span>' +
        '<span class="ds-rent"><span>1日<b>' + SC.fmtNumber(r.days[0]) + '</b></span><span>7日<b>' + SC.fmtNumber(r.days[2]) + '</b></span><span>30日<b>' + SC.fmtNumber(r.days[3]) + '</b></span></span>' +
      '</a>';
    }).join('');

    els.shipInner.innerHTML =
      '<button class="modal-close ds-close" type="button" aria-label="关闭飞船档案">' + SC.icon.close + '</button>' +
      '<article class="ds">' +
        '<header class="ds-hero">' +
          hero + source +
          '<div class="ds-hero-copy">' +
            '<div class="ds-kicker">' + SC.escapeHtml(SC.manuName(s.maker)) + '<i></i>舰船档案</div>' +
            '<h2>' + SC.escapeHtml(s.name) + (s.cn && s.cn !== s.name ? '<span>' + SC.escapeHtml(s.cn) + '</span>' : '') + '</h2>' +
            '<div class="ds-badges"><span class="ds-badge role">' + SC.escapeHtml(s.role) + '</span><span class="ds-badge">' + SC.escapeHtml(sizeLabel(s.size)) + '</span><span class="ds-badge ' + status + '">' + SC.escapeHtml(s.status) + '</span>' + (fav ? '<span class="ds-badge fav">已收藏</span>' : '') + '<button class="ds-badge ds-list-toggle' + (inList ? ' on' : '') + '" type="button" data-shoplist-toggle data-kind="ship" data-id="' + s.id + '" data-shoplist-name="' + SC.escapeHtml(s.name) + '" aria-pressed="' + (inList ? 'true' : 'false') + '">' + SC.shoplistIcon() + '<span data-shoplist-label>' + (inList ? '已在采购清单' : '加入采购清单') + '</span></button></div>' +
          '</div>' +
        '</header>' +
        '<div class="ds-body">' +
          '<section class="ds-overview">' +
            '<div class="ds-intro">' + (intro || '<p class="ds-blurb">该舰船暂未收录详细介绍。</p>') + '</div>' +
            '<div class="ds-price">' +
              '<div class="ds-price-row"><div><small>USD</small><b>' + SC.fmtUSD(s.usd) + '</b></div><div class="auec"><small>aUEC 参考价</small><b>' + (minBuy ? SC.fmtNumber(minBuy) : '<span class="ds-na">—</span>') + '</b></div></div>' +
              '<p>官网 standalone 未税参考价 · 快照 2026-11</p>' +
            '</div>' +
          '</section>' +
          conceptMarkup(s) +
          dossierFigures(s) +
          '<section class="ds-block">' +
            '<header class="ds-block-head"><h3>详细参数</h3><small>SPECIFICATIONS</small></header>' +
            dossierSpecs(s) +
          '</section>' +
          '<div class="ds-columns">' +
            '<section class="ds-block">' +
              '<header class="ds-block-head"><h3>默认武装</h3><small>DEFAULT LOADOUT</small></header>' +
              '<div class="ds-chips">' + dossierWeapons(s) + '</div>' +
              '<header class="ds-block-head ds-subhead"><h3>核心组件</h3><small>CORE COMPONENTS</small></header>' +
              (compHtml ? '<div class="ds-comps">' + compHtml + '</div>' : '<p class="ds-muted">暂无组件记录</p>') +
            '</section>' +
            '<section class="ds-block">' +
              '<header class="ds-block-head"><h3>战术数据</h3><small>COMBAT TELEMETRY</small></header>' +
              dossierCombat(s) +
            '</section>' +
          '</div>' +
          '<div class="ds-columns">' +
            '<section class="ds-block">' +
              '<header class="ds-block-head"><h3>购买' + (sh.buy.length ? '<span>' + sh.buy.length + ' 个地点</span>' : '') + '</h3><small>PURCHASE</small></header>' +
              (buyRows ? '<div class="ds-market">' + buyRows + '</div>' : (buyFallback || '<p class="ds-muted">暂无游戏内购买记录</p>')) +
            '</section>' +
            '<section class="ds-block">' +
              '<header class="ds-block-head"><h3>租赁' + (sh.rent.length ? '<span>' + sh.rent.length + ' 个地点</span>' : '') + '</h3><small>RENTAL</small></header>' +
              (rentRows ? '<div class="ds-market">' + rentRows + '</div>' : (rentFallback || '<p class="ds-muted">暂无可租赁地点</p>')) +
            '</section>' +
          '</div>' +
          '<p class="ds-footnote">船体耐久为结构 HP，不含护盾与装甲减伤；实际承受伤害还会受武器伤害类型影响。</p>' +
        '</div>' +
      '</article>';

    els.shipInner.querySelector('.modal-close').addEventListener('click', closeShipModal);
    SC.$$('.ds-comp-btn', els.shipInner).forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPartPanel(s, {
          type: btn.getAttribute('data-part-type'),
          name: btn.getAttribute('data-part-name'),
          size: btn.getAttribute('data-part-size')
        });
      });
    });
    SC.$$('[data-loaner-ship]', els.shipInner).forEach(function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        openShip(link.getAttribute('data-loaner-ship'), true);
      });
    });
    if (!els.shipDialog.open) { els.shipDialog.showModal(); document.body.classList.add('modal-open'); }
    els.shipInner.scrollTop = 0;
    if (updateUrl) {
      var url = new URL(window.location.href);
      url.searchParams.set('ship', id);
      try { window.history.replaceState({}, '', url.pathname + '?' + url.searchParams.toString() + url.hash); } catch (e) {}
    }
  }
  SC.openShip = openShip;

  /* ---------- 对比 ---------- */
  function bar(value, max) {
    if (value == null || !max) return '';
    return '<div class="bar"><i style="width:' + Math.max(3, Math.min(100, value / max * 100)) + '%"></i></div>';
  }
  function openCompare() {
    var ships = state.compare.map(SC.shipById).filter(Boolean);
    if (ships.length < 2) return;
    function minBuy(s) { var b = shop(s.id).buy[0]; return b ? b.price : (s.auec || null); }
    /* 对比表与卡片同源：详情层优先，列表层兜底。 */
    function cargoOf(s) { var d = shipDetails(s); return d.cargo != null ? d.cargo : (s.cargo || 0); }
    function maxOf(s) { var d = shipDetails(s); return d.max || s.max || 0; }
    var maxCargo = Math.max.apply(null, ships.map(cargoOf));
    var maxSpeed = Math.max.apply(null, ships.map(maxOf));
    var maxUsd = Math.max.apply(null, ships.map(function (s) { return s.usd || 0; }));
    var maxAuec = Math.max.apply(null, ships.map(function (s) { return minBuy(s) || 0; }));
    var maxMass = Math.max.apply(null, ships.map(function (s) { return shipDetails(s).mass || 0; }));
    var maxQFuel = Math.max.apply(null, ships.map(function (s) { return shipDetails(s).qFuel || 0; }));
    var head = '<tr><th class="cmp-corner"><span>对比项</span></th>' + ships.map(function (s) { return '<th class="cmp-ship"><span class="cmp-ship-name">' + SC.escapeHtml(s.name) + '</span><small>' + SC.escapeHtml(SC.manuName(s.maker)) + '</small></th>'; }).join('') + '</tr>';
    function row(label, cells) { return '<tr><th>' + label + '</th>' + cells.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }
    var rows = '';
    rows += row('用途', ships.map(function (s) { return SC.escapeHtml(s.role); }));
    rows += row('舰级 / 状态', ships.map(function (s) { return sizeLabel(s.size) + ' · ' + s.status; }));
    rows += row('外形尺寸', ships.map(function (s) { return SC.escapeHtml(dimensionText(shipDetails(s))); }));
    rows += row('质量', ships.map(function (s) { var m = shipDetails(s).mass; return (m ? massText(m) : '—') + bar(m || 0, maxMass); }));
    rows += row('机动性（俯仰/偏航/滚转）', ships.map(function (s) {
      var a = shipDetails(s).agility || {};
      return (a.pitch || a.yaw || a.roll) ? oneDecimal(a.pitch) + '/' + oneDecimal(a.yaw) + '/' + oneDecimal(a.roll) + ' °/s' : '—';
    }));
    rows += row('量子燃料', ships.map(function (s) { var q = shipDetails(s).qFuel; return q ? oneDecimal(q) + ' SCU' + bar(q, maxQFuel) : '—'; }));
    rows += row('货舱', ships.map(function (s) { var v = cargoOf(s); return (v ? SC.fmtNumber(v) + ' SCU' : '—') + bar(v, maxCargo); }));
    rows += row('最高速度', ships.map(function (s) { var v = maxOf(s); return (v ? SC.fmtNumber(v) + ' m/s' : '—') + bar(v, maxSpeed); }));
    rows += row('USD', ships.map(function (s) { return SC.fmtUSD(s.usd) + bar(s.usd, maxUsd); }));
    rows += row('aUEC 参考价', ships.map(function (s) { var v = minBuy(s); return (v ? SC.fmtNumber(v) : '—') + bar(v, maxAuec); }));
    rows += row('护盾 / 船体', ships.map(function (s) {
      var detail = shipDetails(s);
      var shieldHp = detail.shieldHp || s.shieldHp;
      var hull = detail.hull || s.hull;
      var shield = shieldHp ? SC.fmtNumber(shieldHp) + ' HP' : (/HP/.test(String(s.shield || '')) ? SC.escapeHtml(s.shield) : '—');
      return shield + ' · ' + (hull ? '≈ ' + SC.fmtNumber(hull) : '—');
    }));
    rows += row('飞行员可控制 DPS', ships.map(function (s) {
      var detail = shipDetails(s);
      var v = pilotDps(s, detail);
      return v ? dpsText(v) : '—';
    }));
    rows += row('量子航程', ships.map(function (s) { return rangeText(shipDetails(s).qRange); }));
    rows += row('乘员', ships.map(function (s) { return SC.escapeHtml(crewText(s, shipDetails(s))); }));
    rows += row('单位美元货舱', ships.map(function (s) {
      var c = cargoOf(s);
      return (c && s.usd) ? oneDecimal(c / s.usd) + ' SCU/$' : '—';
    }));
    rows += row('默认武装', ships.map(function (s) { return SC.escapeHtml(s.weapons); }));
    els.compareInner.innerHTML =
      '<button class="modal-close" type="button" aria-label="关闭">' + SC.icon.close + '</button>' +
      '<div class="compare-head"><div class="cmp-kicker">SHIP COMPARISON · ' + ships.length + ' 艘</div><h2>飞船对比</h2><p>条形长度按本次对比范围缩放，所有数值来自同一份数据快照。</p></div>' +
      '<div class="compare-wrap"><table class="compare-table cmp-' + ships.length + '"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
    els.compareInner.querySelector('.modal-close').addEventListener('click', closeCompareModal);
    if (!els.compareDialog.open) { els.compareDialog.showModal(); document.body.classList.add('modal-open'); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
