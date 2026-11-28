/**
 * i18n.js — 多语言与主题。
 *
 * 语言包放在 data/i18n/<lang>.json，结构是 config.json 的「文案子集」，
 * 加载后用深合并盖到 window.__RBMK_CONFIG__ 上，所以 content.js 的
 * data-cfg 绑定不用改一行 —— 文案换了，绑定照旧。
 *
 * 切换语言采取「重载页面」：静态站点上最省事，也避免半途重渲染的错位。
 * 语言存 localStorage，并优先读 ?lang= 参数（方便分享链接）。
 *
 * 主题：data-theme 挂在 <html> 上，dark / light，存 localStorage。
 * 为了不闪白，每个页面 head 里有一小段内联脚本先套主题。
 */
(function () {
  'use strict';

  var LANGS = [
    { id: 'zh-CN', name: '简体中文', short: 'ZH' },
    { id: 'zh-TW', name: '繁體中文', short: 'TW' },
    { id: 'en', name: 'English', short: 'EN' },
    { id: 'ja', name: '日本語', short: 'JA' },
    { id: 'ko', name: '한국어', short: 'KO' },
    { id: 'ru', name: 'Русский', short: 'RU' },
    { id: 'de', name: 'Deutsch', short: 'DE' },
    { id: 'fr', name: 'Français', short: 'FR' }
  ];
  var DEFAULT = 'zh-CN';
  var THEME_KEY = 'rbmk-theme';
  var LANG_KEY = 'rbmk-lang';
  var SUPPORTED = LANGS.map(function (l) { return l.id; });

  function store(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* 隐私模式 */ } }
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  function detectLang() {
    var q = new URLSearchParams(location.search).get('lang');
    if (q && SUPPORTED.indexOf(q) >= 0) return q;
    var s = read(LANG_KEY);
    if (s && SUPPORTED.indexOf(s) >= 0) return s;
    var nav = (navigator.language || '').toLowerCase();
    if (nav.indexOf('zh-tw') === 0 || nav.indexOf('zh-hk') === 0 || nav.indexOf('zh-hant') === 0) return 'zh-TW';
    if (nav.indexOf('zh') === 0) return 'zh-CN';
    for (var i = 0; i < SUPPORTED.length; i++) {
      var base = SUPPORTED[i].split('-')[0];
      if (nav.indexOf(base) === 0) return SUPPORTED[i];
    }
    return DEFAULT;
  }

  /* ---------- 深合并：语言包只写要覆盖的键 ---------- */
  function merge(base, over) {
    if (!base || typeof base !== 'object') return over;
    if (!over || typeof over !== 'object') return base;
    if (Array.isArray(base)) return Array.isArray(over) ? over : base;
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    Object.keys(over).forEach(function (k) {
      out[k] = (k in base) ? merge(base[k], over[k]) : over[k];
    });
    return out;
  }

  var lang = detectLang();
  var baseConfig = window.__RBMK_CONFIG__ || null;

  /* ---------- 主题 ---------- */
  // ?theme=light / dark 便于分享与测试，会写进 localStorage
  (function themeFromQuery() {
    var q = new URLSearchParams(location.search).get('theme');
    if (q === 'light' || q === 'dark') {
      document.documentElement.setAttribute('data-theme', q);
      store(THEME_KEY, q);
    }
  })();

  function currentTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return 'dark';
  }
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    store(THEME_KEY, t);
    var btn = document.getElementById('themeToggle');
    if (btn) {
      btn.textContent = t === 'dark' ? '☀' : '☾';
      btn.setAttribute('aria-label', t === 'dark' ? '切换到亮色主题' : '切换到暗色主题');
      btn.setAttribute('title', t === 'dark' ? '亮色 / Light' : '暗色 / Dark');
    }
  }

  /* ---------- 导航右侧控件：主题 + 语言 ---------- */
  function injectControls() {
    var inner = document.querySelector('.nav-inner');
    if (!inner || inner.querySelector('.nav-tools')) return;

    var tools = document.createElement('div');
    tools.className = 'nav-tools';

    var themeBtn = document.createElement('button');
    themeBtn.id = 'themeToggle';
    themeBtn.className = 'icon-btn';
    themeBtn.type = 'button';
    themeBtn.addEventListener('click', function () {
      applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
    });
    tools.appendChild(themeBtn);

    var sel = document.createElement('select');
    sel.className = 'lang-select';
    sel.id = 'langSelect';
    sel.setAttribute('aria-label', '语言 / Language');
    LANGS.forEach(function (l) {
      var o = document.createElement('option');
      o.value = l.id;
      o.textContent = l.short + ' · ' + l.name;
      if (l.id === lang) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { switchLang(sel.value); });
    tools.appendChild(sel);

    inner.appendChild(tools);
    applyTheme(currentTheme());
  }

  /* 百科正文目前只有中文：其他语言给一条提示，避免用户以为翻译坏了 */
  var WIKI_NOTICE = {
    'zh-TW': '百科正文目前只有簡體中文，介面文字已切換為繁體。',
    en: 'Wiki articles are currently written in Chinese only. Interface text is translated.',
    ja: 'ウィキ本文は現在中国語のみです。UI の文言は翻訳済みです。',
    ko: '위키 본문은 현재 중국어만 제공됩니다. 인터페이스 문구는 번역되었습니다.',
    ru: 'Тексты вики пока только на китайском. Интерфейс переведён.',
    de: 'Die Wiki-Artikel sind derzeit nur auf Chinesisch. Die Oberfläche ist übersetzt.',
    fr: 'Les articles du wiki sont pour l\'instant en chinois. L\'interface est traduite.'
  };

  function injectWikiNotice() {
    if (lang === DEFAULT || !WIKI_NOTICE[lang]) return;
    if (!/^wiki/.test(document.body.getAttribute('data-page') || '')) return;
    var main = document.querySelector('main');
    if (!main || document.getElementById('i18nNotice')) return;
    var box = document.createElement('div');
    box.id = 'i18nNotice';
    box.style.cssText = 'max-width:1180px;margin:18px auto 0;padding:10px 16px;border:1px solid rgba(255,176,32,.35);' +
      'border-radius:8px;background:rgba(255,176,32,.08);color:#ffd27a;font:13px/1.6 var(--sans)';
    box.textContent = WIKI_NOTICE[lang];
    main.insertBefore(box, main.firstChild);
  }

  function switchLang(next) {
    if (SUPPORTED.indexOf(next) < 0 || next === lang) return;
    store(LANG_KEY, next);
    var url = new URL(location.href);
    url.searchParams.set('lang', next);
    location.replace(url.toString());
  }

  /* ---------- 载入语言包 ---------- */
  function fetchPack(id) {
    return fetch('data/i18n/' + id + '.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  window.RBMK_I18N = {
    lang: lang,
    langs: LANGS,
    set: switchLang,
    theme: currentTheme,
    setTheme: applyTheme
  };

  var ready;
  if (!baseConfig || lang === DEFAULT) {
    ready = Promise.resolve();
  } else {
    ready = fetchPack(lang).then(function (pack) {
      if (pack) {
        window.__RBMK_CONFIG__ = merge(baseConfig, pack);
        var meta = pack.meta || {};
        if (meta.htmlLang) document.documentElement.setAttribute('lang', meta.htmlLang);
        // 页面标题也跟着语言走（原来标题写死在 <title> 里）
        if (pack.site && pack.site.title) document.title = pack.site.title;
      }
    });
  }

  window.RBMK_I18N_READY = ready;

  function bootUi() {
    injectControls();
    injectWikiNotice();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootUi);
  } else {
    bootUi();
  }
})();
