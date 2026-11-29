/* site.js — 全站公共交互：导航折叠、滚动揭示、视频门面、版本号回填。 */
(function () {
  'use strict';
  var RBMK = window.RBMK = window.RBMK || {};

  function navToggle() {
    var btn = document.querySelector('.nav-toggle');
    var links = document.querySelector('.nav-links');
    if (!btn || !links) return;
    btn.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') links.classList.remove('open');
    });
  }

  function reveal() {
    var els = document.querySelectorAll('[data-reveal]');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    els.forEach(function (el) { io.observe(el); });
  }

  function videoFacade() {
    document.querySelectorAll('.video-facade').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-bvid');
        if (!id) return;
        var frame = document.createElement('iframe');
        frame.src = 'https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(id) +
          '&page=1&high_quality=1&danmaku=0&autoplay=1';
        frame.allow = 'autoplay; fullscreen; picture-in-picture';
        frame.setAttribute('allowfullscreen', 'true');
        frame.setAttribute('scrolling', 'no');
        var host = btn.parentNode;
        host.innerHTML = '';
        host.appendChild(frame);
      });
    });
  }

  function year() {
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* 顶部 ticker 的"最新正式版"：从已同步数据里取第一个正式版 Tag。 */
  function latestVersion() {
    var data = window.__RBMK_DATA__;
    var cfg = RBMK.config;
    var mods = (cfg && cfg.mods) || [];
    var primary = mods[0];
    var label = '—';
    if (data && primary) {
      var rows = [];
      (primary.sources || []).forEach(function (s) {
        var key = s.platform + ':' + s.repo;
        var arr = (data.repos && data.repos[key]) || [];
        rows = rows.concat(arr);
      });
      var stable = rows.filter(function (r) { return !r.prerelease; });
      stable.sort(function (a, b) { return Date.parse(b.date || 0) - Date.parse(a.date || 0); });
      if (stable[0]) label = 'v' + stable[0].tag;
    }
    document.querySelectorAll('[data-latest-version]').forEach(function (el) {
      el.textContent = label;
    });
  }

  /* ---------- 双版本卡片 / 安装步骤：从配置渲染，语言包可整体替换 ---------- */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderEditions(cfg) {
    var host = document.getElementById('editionsGrid');
    if (!host) return;
    var items = (cfg.editions && cfg.editions.items) || [];
    host.innerHTML = items.map(function (it, i) {
      var points = (it.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
      return '<article class="edition' + (i % 2 ? ' alt' : '') + '">' +
        '<span class="badge ' + (i % 2 ? 'blue' : 'amber') + '">' + esc(it.pill) + '</span>' +
        '<h3 style="margin-top:12px">' + esc(it.name) + '</h3>' +
        '<div class="ver-line">' + esc(it.tagline) + '</div>' +
        '<ul>' + points + '</ul>' +
        '<div class="ed-actions">' +
          '<a class="btn btn-sm btn-primary" href="' + esc(it.download) + '">' +
            (i === 0 ? 'Download' : 'Download') + '</a>' +
          '<a class="btn btn-sm btn-ghost" href="' + esc(it.wiki) + '">' +
            (document.documentElement.lang && document.documentElement.lang.indexOf('zh') === 0 ? '看百科' : 'Wiki') +
          '</a>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function renderInstall(cfg) {
    var host = document.getElementById('installSteps');
    if (!host) return;
    var steps = (cfg.downloads && cfg.downloads.installSteps) || [];
    host.innerHTML = steps.map(function (s) {
      return '<div class="step"><h4>' + esc(s.title) + '</h4><p>' + esc(s.text) + '</p></div>';
    }).join('');
  }

  function renderMediaDeps(cfg) {
    var host = document.getElementById('mediaDepsGrid');
    if (!host) return;
    var d = cfg.mediaDeps || {};
    var items = d.items || [];
    if (!items.length) { host.innerHTML = ''; return; }
    host.innerHTML = items.map(function (it) {
      var size = it.size ? (it.size / 1048576).toFixed(1) + ' MB' : '';
      return '<div class="card">' +
        '<h3 style="font-size:15px;margin-bottom:8px">' + esc(it.label) + '</h3>' +
        '<div class="muted" style="font:12px/1.7 var(--mono);word-break:break-all">' + esc(it.file) + '</div>' +
        '<div class="muted" style="font:12px/1.7 var(--mono)">' + esc(size) + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">' +
          '<a class="btn btn-sm btn-primary" href="' + esc(it.url) + '" target="_blank" rel="noopener">下载</a>' +
          (it.alt ? '<a class="btn btn-sm btn-ghost" href="' + esc(it.alt) + '" target="_blank" rel="noopener">Gitee</a>' : '') +
        '</div>' +
      '</div>';
    }).join('');
  }

  window.RBMKSite = {
    boot: function (cfg) {
      navToggle();
      reveal();
      videoFacade();
      year();
      latestVersion();
      if (cfg) { renderEditions(cfg); renderInstall(cfg); renderMediaDeps(cfg); }
    }
  };
})();
