/* =========================================================
   MOBIGLAS · 首页（电影感 hero + 商店网络）
   ========================================================= */

(function () {
  'use strict';

  if (document.body.getAttribute('data-page') !== 'home') return;

  var HERO_SLIDES = [
    { type: 'ship', id: 'carrack' },
    { type: 'scene', loc: 'aberdeen', src: 'assets/img/scenery/aberdeen-sunset.webp' },
    { type: 'ship', id: 'polaris' },
    { type: 'scene', loc: 'microtech', src: 'assets/img/scenery/microtech-mountains.webp' },
    { type: 'ship', id: '890-jump' },
    { type: 'scene', loc: 'daymar', src: 'assets/img/scenery/daymar-javelin.webp' },
    { type: 'ship', id: 'constellation-phoenix' },
    { type: 'scene', loc: 'ita', src: 'assets/img/scenery/hurston-ita-valley.webp' },
    { type: 'ship', id: 'f8c-lightning' },
    { type: 'scene', loc: 'wala', src: 'assets/img/scenery/arccorp-wala.webp' }
  ];
  var FEATURED = [
    'cutlass-black', 'gladius', 'andromeda', 'polaris',
    'carrack', 'constellation-phoenix', 'guardian', 'asgard',
    'f8c-lightning', 'corsair', 'vulture', 'zeus-cl',
    'retaliator-bomber', 'hurricane', 'sabre', 'starlancer-max',
    'railen', 'ironclad', 'starfarer', 'prowler',
    '600i-touring', 'a1-spirit', 'scorpius', '890-jump'
  ];
  var FEATURED_PAGE_SIZE = 8;
  var HERO_INTERVAL = 7000;
  var FEATURED_INTERVAL = 12000;
  var featuredPage = 0;
  var featuredTimer = null;
  var featuredPaused = false;
  var currentHero = 0;
  var heroImgs = [];
  var activeHeroLayer = 0;
  var heroPaused = false;
  var SHOP_MEDIA = {
    lorville: 'assets/img/locations/lorville.webp',
    area18: 'assets/img/locations/area18.webp',
    orison: 'assets/img/locations/orison.webp',
    checkmate: 'assets/img/locations/checkmate.webp',
    ruin: 'assets/img/locations/ruin.webp',
    orbituary: 'assets/img/locations/orbituary.webp'
  };
  var heroTimer = null;
  var heroPreloadTimer = null;

  function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function isSlowConnection() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return !!(c && (c.saveData || /(^|-)(slow-)?2g$/.test(c.effectiveType || '')));
  }

  function init() {
    renderStats();
    initHero();
    initFeatured();
    renderShops();
    renderPackage();
    renderSystems();
    if (typeof SC.refreshReveal === 'function') SC.refreshReveal();
  }

  /* ---------- 数据概览 ---------- */
  function setStat(id, value) {
    var el = document.getElementById(id);
    if (!el || value == null) return;
    el.textContent = value;
  }

  function renderStats() {
    var shops = (window.SC_SHOPS && SC_SHOPS.locations) ? Object.keys(SC_SHOPS.locations).length : 0;
    setStat('stat-ships', SC.ships.length || '—');
    if (Array.isArray(window.SC_COMPONENTS)) setStat('stat-components', SC_COMPONENTS.length);
    setStat('stat-locations', SC.visibleLocations ? SC.visibleLocations().length : SC.locations.length);
    setStat('stat-shops', shops || '—');
  }

  /* ---------- Hero ---------- */
  function heroSlideTitle(slide) {
    if (slide.type === 'ship') {
      var ship = SC.shipById(slide.id);
      return ship ? ship.name : '';
    }
    var loc = SC.locationById(slide.loc);
    return loc ? SC.zhName(loc) : '';
  }

  function heroSrc(slide) {
    if (slide.type === 'scene') return slide.src;
    var media = SC.shipMedia(slide.id) || {};
    return media.hero || media.card || '';
  }

  function initHero() {
    var media = document.querySelector('.cinema-media');
    if (!media) return;
    var layerA = document.getElementById('hero-img-a');
    var layerB = document.getElementById('hero-img-b');
    if (!layerA) return;
    if (!layerB) {
      layerB = document.createElement('img');
      layerB.id = 'hero-img-b';
      layerB.className = 'hero-layer';
      layerB.alt = '';
      layerB.decoding = 'async';
      media.insertBefore(layerB, layerA.nextSibling);
    }
    heroImgs = [layerA, layerB];
    activeHeroLayer = 0;
    currentHero = 0;
    var firstSrc = heroSrc(HERO_SLIDES[0]);
    if (firstSrc && layerA.getAttribute('src') !== firstSrc) layerA.src = firstSrc;
    layerA.classList.add('active');
    layerB.classList.remove('active');
    layerB.removeAttribute('src');

    var dots = document.getElementById('hero-dots');
    if (dots) {
      dots.innerHTML = HERO_SLIDES.map(function (slide, i) {
        return '<button class="cinema-dot' + (i === 0 ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (i === 0 ? 'true' : 'false') + '" data-hero="' + i + '" aria-label="' + SC.escapeHtml(heroSlideTitle(slide)) + '"></button>';
      }).join('');
      dots.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-hero]');
        if (btn) switchHero(parseInt(btn.getAttribute('data-hero'), 10), true);
      });
    }

    var hero = document.getElementById('cinema-hero');
    if (hero) {
      hero.addEventListener('mousemove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = hero.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        hero.style.setProperty('--px', (x * 38).toFixed(2));
        hero.style.setProperty('--py', (y * 26).toFixed(2));
      });
      hero.addEventListener('mouseleave', function () {
        hero.style.setProperty('--px', '0');
        hero.style.setProperty('--py', '0');
      });
      hero.addEventListener('mouseenter', function () { heroPaused = true; pauseHero(); });
      hero.addEventListener('mouseleave', function () {
        heroPaused = false;
        if (!hero.contains(document.activeElement)) resumeHero();
      });
      hero.addEventListener('focusin', function () { heroPaused = true; pauseHero(); });
      hero.addEventListener('focusout', function (e) {
        if (e.relatedTarget && hero.contains(e.relatedTarget)) return;
        heroPaused = false;
        resumeHero();
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pauseHero();
      else if (!heroPaused) resumeHero();
    });

    updateHeroText(0);
    resumeHero();
  }

  function applyHeroImage(index) {
    var slide = HERO_SLIDES[index];
    if (!slide) return;
    var src = heroSrc(slide);
    if (!src) { currentHero = index; updateHeroText(index); return; }
    var next = heroImgs[1 - activeHeroLayer];
    var prev = heroImgs[activeHeroLayer];
    if (!next) return;
    next.src = src;
    next.alt = heroSlideTitle(slide) + (slide.type === 'ship' ? ' 飞船外观' : ' 行星地表');
    next.classList.add('active');
    prev.classList.remove('active');
    activeHeroLayer = 1 - activeHeroLayer;
    currentHero = index;
    updateHeroText(index);
    window.setTimeout(function () {
      if (!prev.classList.contains('active')) prev.removeAttribute('src');
    }, 1400);
    scheduleHeroPreload();
  }

  function switchHero(index, manual) {
    if (index === currentHero || !HERO_SLIDES[index]) return;
    applyHeroImage(index);
    if (manual) resumeHero();
  }

  function updateHeroText(index) {
    var slide = HERO_SLIDES[index];
    var label = document.getElementById('hero-slide-label');
    var role = document.getElementById('hero-ship-role');
    var price = document.getElementById('hero-ship-price');
    var link = document.getElementById('hero-ship-link');
    var card = document.querySelector('.cinema-ship-card');
    if (slide.type === 'ship') {
      var ship = SC.shipById(slide.id);
      if (!ship) return;
      if (label) label.textContent = '精选飞船';
      if (link) { link.textContent = ship.name; link.href = 'ships.html?ship=' + ship.id; }
      if (role) role.textContent = ship.cn || ship.role;
      if (price) price.textContent = ship.usd != null ? SC.fmtUSD(ship.usd) : '详情';
      if (card) card.classList.remove('is-scene');
    } else {
      var loc = SC.locationById(slide.loc);
      var system = loc && SC.systemById(loc.system);
      if (!loc) return;
      if (label) label.textContent = '行星地表';
      if (link) { link.textContent = SC.zhName(loc); link.href = 'systems.html?loc=' + loc.id; }
      if (role) role.textContent = SC.typeLabels[loc.type];
      if (price) price.textContent = system ? system.name : '';
      if (card) card.classList.add('is-scene');
    }
    Array.prototype.forEach.call(document.querySelectorAll('.cinema-dot'), function (d, i) {
      var active = i === index;
      d.classList.toggle('active', active);
      d.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function pauseHero() {
    if (heroTimer) clearInterval(heroTimer);
    heroTimer = null;
    clearTimeout(heroPreloadTimer);
    heroPreloadTimer = null;
  }

  function scheduleHeroPreload() {
    clearTimeout(heroPreloadTimer);
    if (prefersReduced() || isSlowConnection()) return;
    heroPreloadTimer = setTimeout(function () {
      if (document.hidden) return;
      var next = HERO_SLIDES[(currentHero + 1) % HERO_SLIDES.length];
      var src = heroSrc(next);
      if (src) { var img = new Image(); img.src = src; }
    }, 1500);
  }

  function resumeHero() {
    pauseHero();
    if (prefersReduced() || isSlowConnection() || HERO_SLIDES.length < 2) return;
    heroTimer = setInterval(function () {
      if (document.hidden || heroPaused) return;
      switchHero((currentHero + 1) % HERO_SLIDES.length, false);
    }, HERO_INTERVAL);
    scheduleHeroPreload();
  }

  /* ---------- 精选飞船 ---------- */
  function featuredPages() {
    return Math.max(1, Math.ceil(FEATURED.length / FEATURED_PAGE_SIZE));
  }

  function featuredCardMarkup(id, index) {
    var s = SC.shipById(id);
    if (!s) return '';
    var media = SC.shipMedia(id) || {};
    var src = media.card || media.hero || '';
    var img = src
      ? '<img src="' + SC.escapeHtml(src) + '" width="800" height="450" alt="' + SC.escapeHtml(s.name) + ' 飞船外观" loading="lazy" decoding="async">'
      : '<div class="media-fallback"><strong>' + SC.escapeHtml(s.name) + '</strong></div>';
    return '<a class="featured-card featured-enter" href="ships.html?ship=' + encodeURIComponent(id) + '" style="--i:' + (index % FEATURED_PAGE_SIZE) + '">' +
      img +
      '<span class="featured-price">' + (s.usd != null ? SC.fmtUSD(s.usd) : '—') + '</span>' +
      '<span class="featured-copy"><small>' + SC.escapeHtml(SC.manuName(s.maker)) + '</small><b>' + SC.escapeHtml(s.name) + '</b><em>' + SC.escapeHtml(s.role) + '</em></span>' +
    '</a>';
  }

  function renderFeaturedPager() {
    var host = document.getElementById('featured-pager');
    if (!host) return;
    var pages = featuredPages();
    if (pages <= 1) { host.hidden = true; return; }
    if (host.querySelector('.featured-pager-dots')) { updateFeaturedPager(); return; }
    var dots = '';
    for (var i = 0; i < pages; i++) {
      dots += '<button type="button" class="featured-pager-dot' + (i === featuredPage ? ' active' : '') + '" data-featured-page="' + i + '" aria-label="第 ' + (i + 1) + ' 组精选飞船" aria-current="' + (i === featuredPage ? 'true' : 'false') + '"></button>';
    }
    host.hidden = false;
    host.innerHTML =
      '<button type="button" class="featured-pager-btn" data-featured-nav="prev" aria-label="上一组精选飞船">' + SC.icon.arrow + '</button>' +
      '<div class="featured-pager-dots">' + dots + '</div>' +
      '<button type="button" class="featured-pager-btn" data-featured-nav="next" aria-label="下一组精选飞船">' + SC.icon.arrow + '</button>' +
      '<span class="featured-pager-count" aria-live="polite">' + (featuredPage + 1) + ' / ' + pages + '</span>';
    if (!host.__bound) {
      host.__bound = true;
      host.addEventListener('click', function (e) {
        var nav = e.target.closest('[data-featured-nav]');
        var dot = e.target.closest('[data-featured-page]');
        if (!nav && !dot) return;
        var pagesCount = featuredPages();
        var target = dot ? parseInt(dot.getAttribute('data-featured-page'), 10)
          : (featuredPage + (nav.getAttribute('data-featured-nav') === 'next' ? 1 : -1) + pagesCount) % pagesCount;
        showFeaturedPage(target, true);
        if (!prefersReduced() && !isSlowConnection()) startFeaturedRotation();
      });
    }
  }

  function updateFeaturedPager() {
    var host = document.getElementById('featured-pager');
    if (!host) return;
    Array.prototype.forEach.call(host.querySelectorAll('[data-featured-page]'), function (dot) {
      var active = parseInt(dot.getAttribute('data-featured-page'), 10) === featuredPage;
      dot.classList.toggle('active', active);
      dot.setAttribute('aria-current', active ? 'true' : 'false');
    });
    var count = host.querySelector('.featured-pager-count');
    if (count) count.textContent = (featuredPage + 1) + ' / ' + featuredPages();
    var prev = host.querySelector('[data-featured-nav="prev"]');
    if (prev) prev.querySelector('svg').style.transform = 'rotate(180deg)';
  }

  function showFeaturedPage(page, animate) {
    var host = document.getElementById('home-featured');
    if (!host) return;
    var pages = featuredPages();
    featuredPage = ((page % pages) + pages) % pages;
    var start = featuredPage * FEATURED_PAGE_SIZE;
    var html = FEATURED.slice(start, start + FEATURED_PAGE_SIZE).map(function (id, i) {
      return featuredCardMarkup(id, i);
    }).join('');
    host.innerHTML = html || '<div class="empty-state"><b>暂无精选飞船</b></div>';
    if (!animate) {
      Array.prototype.forEach.call(host.querySelectorAll('.featured-enter'), function (card) { card.classList.remove('featured-enter'); });
    }
    renderFeaturedPager();
    updateFeaturedPager();
  }

  function startFeaturedRotation() {
    pauseFeatured();
    if (prefersReduced() || isSlowConnection() || featuredPaused) return;
    if (featuredPages() <= 1) return;
    featuredTimer = setInterval(function () {
      if (document.hidden || featuredPaused) return;
      showFeaturedPage(featuredPage + 1, true);
    }, FEATURED_INTERVAL);
  }

  function pauseFeatured() {
    if (featuredTimer) clearInterval(featuredTimer);
    featuredTimer = null;
  }

  function initFeatured() {
    var host = document.getElementById('home-featured');
    if (!host) return;
    showFeaturedPage(0, false);
    var section = host.closest('.section') || host;
    section.addEventListener('mouseenter', function () { featuredPaused = true; pauseFeatured(); });
    section.addEventListener('mouseleave', function () { featuredPaused = false; startFeaturedRotation(); });
    section.addEventListener('focusin', function () { featuredPaused = true; pauseFeatured(); });
    section.addEventListener('focusout', function (e) {
      if (e.relatedTarget && section.contains(e.relatedTarget)) return;
      featuredPaused = false;
      startFeaturedRotation();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pauseFeatured();
      else startFeaturedRotation();
    });
    startFeaturedRotation();
  }

  /* ---------- 商店网络 ---------- */
  function renderShops() {
    var host = document.getElementById('home-shops');
    if (!host || !window.SC_SHOPS) return;
    var locs = SC_SHOPS.locations;
    var ids = ['lorville', 'area18', 'orison', 'checkmate', 'ruin', 'orbituary'];
    host.innerHTML = ids.map(function (id, i) {
      var d = locs[id];
      var l = SC.locationById(id);
      if (!d || !l) return '';
      var allShops = (d.shops || []).map(function (name) {
        return SC.shopName ? SC.shopName(name) : name;
      }).filter(function (name, index, list) { return list.indexOf(name) === index; });
      var names = allShops.slice(0, 3).join(' · ') + (allShops.length > 3 ? ' +' + (allShops.length - 3) : '');
      var media = SHOP_MEDIA[id];
      var mediaUrl = media ? new URL(media, window.location.href).href : '';
      var style = '--i:' + i + (mediaUrl ? ';--shop-img:url(' + mediaUrl + ')' : '');
      return '<a class="shop-card reveal" href="systems.html?loc=' + id + '" style="' + style + '">' +
        '<div class="shop-card-top"><span class="shop-kicker">' + SC.escapeHtml((SC.systemById(l.system) || {}).name) + ' · ' + SC.typeLabels[l.type] + '</span><span class="shop-index">0' + (i + 1) + '</span></div>' +
        '<h3>' + SC.escapeHtml(SC.zhName(l)) + '</h3>' +
        '<p class="shop-names">' + SC.escapeHtml(names) + '</p>' +
        '<div class="shop-counts">' +
          '<span><b>' + d.counts.buy + '</b> 飞船</span>' +
          '<span><b>' + d.counts.rent + '</b> 租赁</span>' +
          '<span><b>' + d.counts.weapons + '</b> 飞船武器</span>' +
        '</div>' +
        '<span class="shop-open">查看商品 <span class="arrow">→</span></span>' +
      '</a>';
    }).join('');
  }

  /* ---------- 船包 ---------- */
  function renderPackage() {
    var host = document.getElementById('home-package');
    var p = window.SC_SHOPS && SC_SHOPS.package;
    if (!host || !p) return;
    host.innerHTML = '<article class="package-card reveal">' +
      '<div class="package-media"><img src="' + SC.escapeHtml(p.image) + '" width="1600" height="900" alt="' + SC.escapeHtml(p.name) + '" loading="lazy" decoding="async"><span class="package-badge">RSI 官网</span></div>' +
      '<div class="package-body">' +
        '<div class="kicker">Starter Package</div>' +
        '<h3>' + SC.escapeHtml(p.name) + '</h3>' +
        '<div class="package-price"><b>$' + p.priceUSD + '</b><span>$' + p.warbondUSD + ' Warbond</span></div>' +
        '<ul class="package-list">' + p.includes.map(function (x) { return '<li>' + SC.escapeHtml(x) + '</li>'; }).join('') + '</ul>' +
        '<a class="btn btn-primary" href="' + SC.escapeHtml(p.source) + '" target="_blank" rel="noopener">在 RSI 查看</a>' +
      '</div>' +
    '</article>';
  }

  /* ---------- 星系 ---------- */
  function renderSystems() {
    var host = document.getElementById('home-systems');
    if (!host) return;
    host.innerHTML = SC.systems.map(function (system, idx) {
      var locs = SC.locationsBySystem(system.id).filter(function (l) { return !(SC.isHiddenLocation && SC.isHiddenLocation(l.id)); });
      var art = 'assets/img/systems/' + system.id + '-card.webp';
      var planets = locs.filter(function (l) { return l.type === 'planet'; }).length;
      var stations = locs.filter(function (l) { return l.type === 'station'; }).length;
      var jurisdiction = system.id === 'pyro' ? '无政府' : (system.id === 'nyx' ? '无法地带' : 'UEE 管辖');
      var tags = [planets + ' 行星'];
      if (stations) tags.push(stations + ' 空间站');
      tags.push(jurisdiction);
      return '<a class="system-card reveal" href="systems.html?system=' + system.id + '" style="--i:' + idx + '">' +
        '<div class="system-card-map"><img src="' + art + '" width="1600" height="1120" alt="' + SC.escapeHtml(system.name) + ' 星系图" loading="lazy" decoding="async"></div>' +
        '<div class="system-card-body">' +
          '<h3>' + SC.escapeHtml(system.name) + '<small>' + SC.escapeHtml(system.en) + '</small></h3>' +
          '<p>' + SC.escapeHtml((window.SC_SYSTEM_COPY && SC_SYSTEM_COPY[system.id]) || system.desc) + '</p>' +
          '<div class="system-tags">' + tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
          '<span class="system-card-link">打开航图 <span class="arrow">→</span></span>' +
        '</div>' +
      '</a>';
    }).join('');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
