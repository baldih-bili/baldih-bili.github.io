/**
 * terminal.js — 首页那块「终端」做成真的能打字的模拟终端。
 *
 * 它不是界面装饰：背后跑着一个小型 RBMK 模型 —— 14×14 共 196 根柱子、
 * 额定 3200 MW、带控制棒 / 氙毒化 / 蒸汽 / 给水 / 熔毁判定，
 * 指令集照抄模组里的终端（help / status / rods / scram / watch / siren /
 * page / where / history / grid / clear ...）。
 *
 * 零依赖、单文件、1 秒一跳。低配机器上也只跑一个 setInterval。
 */
(function () {
  'use strict';

  if (!document.getElementById('rbmkTerminal')) return;

  var zh = (document.documentElement.lang || 'zh').toLowerCase().indexOf('zh') === 0;

  /* ---------------- 文案 ---------------- */
  var T = zh ? {
    banner: [
      'RBMK-1 虚拟堆 · 14×14 柱阵 · 额定 3200 MW',
      '模拟器已就绪。输入 help 查看指令，status 看实时状态。'
    ],
    prompt: 'rbmk@factory:~$',
    unknown: '未知指令：{0}。输入 help 查看可用指令。',
    help: [
      '可用指令：',
      '  status                 实时状态（温度 / 通量 / 蒸汽 / 氙 / 功率）',
      '  grid                   打印 14×14 柱阵热图',
      '  rods <0-100>           设置控制棒插入深度（100 = 全插）',
      '  scram [原因]           紧急停堆（全插控制棒 + 写审计）',
      '  watch <指标> <op> <值> do scram|alarm|audit',
      '  watch list | watch clear',
      '  page <1-4>             切换大屏页（总览 / 热图 / 自定义 / 曲线）',
      '  siren on|off|test      警报器',
      '  where                  绑定状态',
      '  history                本次会话输入过的命令',
      '  clear                  清屏',
      '',
      '指标：heat（平均柱温 ℃）、max（最高柱温）、flux（中子通量）、',
      '      steam（蒸汽 %）、water（给水 %）、xenon（氙毒化 %）、power（MW）'
    ].join('\n'),
    status: function (s) {
      return [
        'RBMK-1  heat ' + s.heat.toFixed(1) + '°C  max ' + s.max.toFixed(1) + '°C  ' +
          (s.max > 900 ? '[HOT]' : s.max > 700 ? '[WARN]' : '[OK]'),
        '        flux ' + (s.flux * 100).toFixed(1) + '%  power ' + s.power.toFixed(0) + ' MW  rods ' + s.rods.toFixed(0) + '%',
        '        steam ' + s.steam.toFixed(1) + '%  water ' + s.water.toFixed(1) + '%  xenon ' + s.xenon.toFixed(1) + '%',
        s.alarm ? '        ALARM · ' + s.alarm : '        no active alarm'
      ].join('\n');
    },
    rodsSet: '控制棒插入深度 → {0}%（当前功率 {1} MW）',
    scramDone: 'SCRAM 已执行：控制棒全插，功率下降中。已写入审计日志。',
    scramReason: 'SCRAM 已执行（{0}）。已写入审计日志。',
    watchAdd: '监视规则已登记：{0} {1} {2} → {3}',
    watchList: function (list) {
      if (!list.length) return '当前没有监视规则。';
      return '监视规则：\n' + list.map(function (w, i) {
        return '  [' + (i + 1) + '] ' + w.metric + ' ' + w.op + ' ' + w.value + ' → ' + w.action;
      }).join('\n');
    },
    watchClear: '已清空监视规则。',
    watchBad: '格式：watch <指标> <op> <值> do scram|alarm|audit',
    watchFire: '⚠ 触发监视规则：{0} {1} {2} → {3}',
    pageSet: '大屏已切到第 {0} 页（{1}）',
    sirenOn: '警报器：已拉响（AMBIENT 声道）',
    sirenOff: '警报器：已关闭',
    sirenTest: '警报器：试鸣 —— 两声短笛',
    where: '终端：rbmk@factory  ·  绑定 RBMK-1（虚拟）  ·  距离 3 格  ·  版本 18.3',
    historyEmpty: '本次会话还没有输入过命令。',
    historyList: '本次会话命令：',
    cleared: '已清屏。',
    meltdown: '☢ 熔毁：最高柱温越过 1200°C，堆芯解体。模拟已重置。',
    meltedBlocked: '堆芯已熔毁，请输入 reset 重置。',
    resetDone: '反应堆已重置：控制棒 35%，给水 100%，氙 12%，温度回到冷态。',
    bindOk: '已绑定数据源 RBMK-1（虚拟）。',
    unbindOk: '已解绑数据源。',
    exportOk: '已生成 CSV：rbmk_export/RBMK-1_60s.csv（虚拟，不会真的落盘）',
    noBind: '没有绑定数据源，先 bind。',
    gridTitle: 'RBMK-1 柱阵热图（14×14，颜色=离熔毁阈值的余量）'
  } : {
    banner: [
      'RBMK-1 virtual core · 14×14 lattice · 3200 MW nominal',
      'Simulator ready. Type help for commands, status for live state.'
    ],
    prompt: 'rbmk@factory:~$',
    unknown: 'Unknown command: {0}. Type help.',
    help: [
      'Commands:',
      '  status                 live state (heat / flux / steam / xenon / power)',
      '  grid                   14×14 lattice heat map',
      '  rods <0-100>           control rod insertion',
      '  scram [reason]         emergency shutdown (rods in + audit entry)',
      '  watch <metric> <op> <value> do scram|alarm|audit',
      '  watch list | watch clear',
      '  page <1-4>             switch screen page',
      '  siren on|off|test      alarm siren',
      '  where                  binding status',
      '  history                commands in this session',
      '  clear                  clear screen',
      '',
      'Metrics: heat, max, flux, steam, water, xenon, power'
    ].join('\n'),
    status: function (s) {
      return [
        'RBMK-1  heat ' + s.heat.toFixed(1) + '°C  max ' + s.max.toFixed(1) + '°C  ' +
          (s.max > 900 ? '[HOT]' : s.max > 700 ? '[WARN]' : '[OK]'),
        '        flux ' + (s.flux * 100).toFixed(1) + '%  power ' + s.power.toFixed(0) + ' MW  rods ' + s.rods.toFixed(0) + '%',
        '        steam ' + s.steam.toFixed(1) + '%  water ' + s.water.toFixed(1) + '%  xenon ' + s.xenon.toFixed(1) + '%',
        s.alarm ? '        ALARM · ' + s.alarm : '        no active alarm'
      ].join('\n');
    },
    rodsSet: 'Rod insertion → {0}% (power {1} MW)',
    scramDone: 'SCRAM executed: rods fully inserted, power falling. Audit entry written.',
    scramReason: 'SCRAM executed ({0}). Audit entry written.',
    watchAdd: 'Watch rule registered: {0} {1} {2} → {3}',
    watchList: function (list) {
      if (!list.length) return 'No watch rules.';
      return 'Watch rules:\n' + list.map(function (w, i) {
        return '  [' + (i + 1) + '] ' + w.metric + ' ' + w.op + ' ' + w.value + ' → ' + w.action;
      }).join('\n');
    },
    watchClear: 'Watch rules cleared.',
    watchBad: 'Usage: watch <metric> <op> <value> do scram|alarm|audit',
    watchFire: '⚠ watch rule fired: {0} {1} {2} → {3}',
    pageSet: 'Screen page → {0} ({1})',
    sirenOn: 'Siren: ON (AMBIENT channel)',
    sirenOff: 'Siren: OFF',
    sirenTest: 'Siren: test — two short blasts',
    where: 'Terminal: rbmk@factory · bound to RBMK-1 (virtual) · distance 3 · version 18.3',
    historyEmpty: 'No commands yet in this session.',
    historyList: 'Session commands:',
    cleared: 'Screen cleared.',
    meltdown: '☢ MELTDOWN: peak temperature passed 1200°C, core destroyed. Simulator reset.',
    meltedBlocked: 'Core melted down. Type reset.',
    resetDone: 'Reactor reset: rods 35%, feedwater 100%, xenon 12%, cold shutdown.',
    bindOk: 'Data source bound: RBMK-1 (virtual).',
    unbindOk: 'Data source unbound.',
    exportOk: 'CSV written: rbmk_export/RBMK-1_60s.csv (virtual, nothing hits disk)',
    noBind: 'No data source bound — run bind first.',
    gridTitle: 'RBMK-1 lattice heat map (14×14, colour = margin to meltdown)'
  };

  /* ---------------- 反应堆模型 ---------------- */
  var N = 14, COLS = N * N;
  var MELT = 1200, NOMINAL = 3200;

  var sim = {
    rods: 32, water: 88, steam: 41, xenon: 18,
    heat: 585, flux: 0.62, power: 1984, max: 714,
    alarm: '', melted: false, bound: true
  };
  var rules = [];
  var history = [];
  var session = [];
  var page = 1;
  var PAGE_NAMES = ['overview', 'heatmap', 'custom', 'curve'];

  // 每根柱子的固定偏差，让热图不是一片均匀
  var bias = [];
  (function () {
    var seed = 20261128;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    for (var i = 0; i < COLS; i++) bias.push(0.86 + rnd() * 0.28);
  })();

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function tick() {
    if (sim.melted) return;
    var react = (1 - sim.rods / 100) * 1.30 - (sim.xenon / 100) * 0.55;
    var fluxTarget = clamp(react, 0, 1.15);
    sim.flux += (fluxTarget - sim.flux) * 0.18;
    sim.power = sim.flux * NOMINAL;

    var cooling = (sim.water / 100) * (sim.heat - 35) * 0.030;
    var heatGen = sim.power * 0.00042;
    sim.heat = clamp(sim.heat + (heatGen - cooling) * 1.0, 25, 2000);

    sim.steam = clamp(sim.steam + (sim.heat - 120) * 0.0016 - sim.steam * 0.012, 0, 100);
    sim.water = clamp(sim.water - sim.steam * 0.0009 + (100 - sim.water) * 0.006, 0, 100);
    sim.xenon = clamp(sim.xenon + sim.flux * 0.06 - sim.xenon * 0.004, 0, 100);

    sim.max = sim.heat * 1.22;
    if (sim.max > 700 && sim.max <= 900) sim.alarm = 'WARN (peak > 700°C)';
    else if (sim.max > 900) sim.alarm = 'HOT (peak > 900°C)';
    else sim.alarm = '';

    if (sim.max >= MELT) {
      sim.melted = true;
      write(T.meltdown, 'err');
      return;
    }
    checkRules();
  }

  function metric(name) {
    switch (name) {
      case 'heat': return sim.heat;
      case 'max': return sim.max;
      case 'flux': return sim.flux * 100;
      case 'steam': return sim.steam;
      case 'water': return sim.water;
      case 'xenon': return sim.xenon;
      case 'power': return sim.power;
      case 'rods': return sim.rods;
      default: return null;
    }
  }

  function checkRules() {
    rules.forEach(function (r) {
      var v = metric(r.metric);
      if (v == null) return;
      var hit = r.op === '>' ? v > r.value : r.op === '<' ? v < r.value : v === r.value;
      if (!hit) return;
      var now = Date.now();
      if (r.last && now - r.last < 20000) return;
      r.last = now;
      write(fmt(T.watchFire, r.metric, r.op, r.value, r.action), 'warn');
      if (r.action === 'scram') { doScram('watch ' + r.metric + ' ' + r.op + ' ' + r.value); }
      else if (r.action === 'alarm') { sim.alarm = 'WATCH (' + r.metric + ' ' + r.op + ' ' + r.value + ')'; }
      else { write('  audit: ' + r.metric + '=' + v.toFixed(1) + ' rule fired', 'dim'); }
    });
  }

  function doScram(reason) {
    sim.rods = 100;
    if (reason) write(fmt(T.scramReason, reason), 'ok');
    else write(T.scramDone, 'ok');
  }

  /* ---------------- 输出 ---------------- */
  var out = document.getElementById('termOutput');
  var form = document.getElementById('termForm');
  var input = document.getElementById('termInput');

  function fmt() {
    var s = arguments[0];
    for (var i = 1; i < arguments.length; i++) s = s.replace('{' + (i - 1) + '}', arguments[i]);
    return s;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function write(text, cls) {
    var div = document.createElement('div');
    div.className = 'term-line' + (cls ? ' ' + cls : '');
    div.textContent = text;
    out.appendChild(div);
    while (out.childElementCount > 240) out.removeChild(out.firstChild);
    out.scrollTop = out.scrollHeight;
  }

  function writeHtml(html, cls) {
    var div = document.createElement('div');
    div.className = 'term-line' + (cls ? ' ' + cls : '');
    div.innerHTML = html;
    out.appendChild(div);
    out.scrollTop = out.scrollHeight;
  }

  /* ---------------- 指令 ---------------- */
  function run(raw) {
    var line = String(raw || '').trim();
    if (!line) return;
    session.push(line);
    writeHtml('<span class="term-prompt">' + esc(T.prompt) + '</span> ' + esc(line), 'echo');

    var parts = line.split(/\s+/);
    var cmd = parts[0].toLowerCase();
    var args = parts.slice(1);

    if (sim.melted && cmd !== 'reset' && cmd !== 'clear' && cmd !== 'help') {
      write(T.meltedBlocked, 'err');
      return;
    }

    switch (cmd) {
      case 'help':
        write(T.help);
        break;
      case 'status':
        write(T.status(currentState()), sim.max > 900 ? 'err' : sim.max > 700 ? 'warn' : 'ok');
        break;
      case 'grid':
        writeGrid();
        break;
      case 'rods': {
        var v = Number(args[0]);
        if (isNaN(v)) { write('rods <0-100>', 'err'); break; }
        sim.rods = clamp(v, 0, 100);
        write(fmt(T.rodsSet, sim.rods.toFixed(0), sim.power.toFixed(0)), 'ok');
        break;
      }
      case 'scram':
        doScram(args.length ? args.join(' ') : '');
        break;
      case 'watch': {
        if (args[0] === 'list') { write(T.watchList(rules)); break; }
        if (args[0] === 'clear') { rules = []; write(T.watchClear, 'ok'); break; }
        var m = /^(\w+)\s*(>=|<=|>|<|=)\s*([\d.]+)\s+do\s+(scram|alarm|audit)$/i.exec(args.join(' '));
        if (!m || metric(m[1].toLowerCase()) == null) { write(T.watchBad, 'err'); break; }
        rules.push({ metric: m[1].toLowerCase(), op: m[2], value: Number(m[3]), action: m[4].toLowerCase(), last: 0 });
        write(fmt(T.watchAdd, m[1], m[2], m[3], m[4]), 'ok');
        break;
      }
      case 'page': {
        var p = Number(args[0]);
        if (!(p >= 1 && p <= 4)) { write('page <1-4>', 'err'); break; }
        page = p;
        write(fmt(T.pageSet, p, PAGE_NAMES[p - 1]), 'ok');
        break;
      }
      case 'siren':
        if (args[0] === 'on') write(T.sirenOn, 'warn');
        else if (args[0] === 'off') write(T.sirenOff, 'dim');
        else write(T.sirenTest, 'warn');
        break;
      case 'where':
        write(T.where);
        break;
      case 'bind':
        sim.bound = true; write(T.bindOk, 'ok');
        break;
      case 'unbind':
        sim.bound = false; write(T.unbindOk, 'dim');
        break;
      case 'export':
        write(T.exportOk, 'ok');
        break;
      case 'history':
        if (!session.length) { write(T.historyEmpty, 'dim'); break; }
        write(T.historyList);
        write(session.map(function (s2, i) { return '  ' + String(i + 1).padStart(3, ' ') + '  ' + s2; }).join('\n'));
        break;
      case 'clear':
        out.innerHTML = '';
        break;
      case 'reset':
        resetSim(); write(T.resetDone, 'ok');
        break;
      default:
        write(fmt(T.unknown, cmd), 'err');
    }
    if (cmd !== 'clear') out.scrollTop = out.scrollHeight;
  }

  function currentState() {
    return {
      heat: sim.heat, max: sim.max, flux: sim.flux, power: sim.power,
      steam: sim.steam, water: sim.water, xenon: sim.xenon,
      rods: sim.rods, alarm: sim.alarm
    };
  }

  function writeGrid() {
    write(T.gridTitle, 'dim');
    var rows = [];
    for (var r = 0; r < N; r++) {
      var cells = [];
      for (var c = 0; c < N; c++) {
        var i = r * N + c;
        var t = sim.heat * bias[i];
        var ratio = t / MELT;
        var ch = ratio > 0.9 ? '█' : ratio > 0.7 ? '▓' : ratio > 0.45 ? '▒' : '░';
        cells.push('<span class="hg h' + (ratio > 0.9 ? 4 : ratio > 0.7 ? 3 : ratio > 0.45 ? 2 : 1) + '">' + ch + '</span>');
      }
      rows.push(cells.join(''));
    }
    writeHtml('<div class="term-grid">' + rows.join('<br>') + '</div>');
    var hot = 0;
    for (var k = 0; k < COLS; k++) if (sim.heat * bias[k] / MELT > 0.9) hot++;
    write('  ' + COLS + ' 根柱子 · ' + hot + ' 根处于 >90% 余量区间 · 峰值 ' + sim.max.toFixed(0) + '°C', 'dim');
  }

  function resetSim() {
    sim.rods = 32; sim.water = 88; sim.steam = 41; sim.xenon = 18;
    sim.heat = 585; sim.flux = 0.62; sim.power = 1984; sim.max = 714;
    sim.alarm = ''; sim.melted = false;
    rules = []; page = 1;
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    T.banner.forEach(function (l) { write(l, 'dim'); });
    write('');
    writeHtml('<span class="term-prompt">' + esc(T.prompt) + '</span> <span class="cursor"></span>', 'echo');
    input.focus({ preventScroll: true });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value;
    input.value = '';
    if (v.trim()) history.push(v);
    run(v);
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!history.length) return;
      var i = (input.dataset.hist || history.length);
      i = Math.max(0, Number(i) - 1);
      input.dataset.hist = String(i);
      input.value = history[i] || '';
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!history.length) return;
      var j = Math.min(history.length, Number(input.dataset.hist || history.length) + 1);
      input.dataset.hist = String(j);
      input.value = history[j] || '';
    } else if (e.key === 'Tab') {
      var words = ['status', 'grid', 'rods', 'scram', 'watch', 'page', 'siren', 'where', 'history', 'help', 'clear', 'bind', 'unbind', 'export', 'reset'];
      var cur = input.value.trim();
      if (!cur) return;
      e.preventDefault();
      var hit = words.filter(function (w) { return w.indexOf(cur) === 0; });
      if (hit.length) input.value = hit[0] + ' ';
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      out.innerHTML = '';
    }
  });

  // 点终端任意位置聚焦输入框（但不打断选中文字）
  document.getElementById('rbmkTerminal').addEventListener('click', function (e) {
    if (window.getSelection && String(window.getSelection()).length) return;
    if (e.target.tagName !== 'A') input.focus({ preventScroll: true });
  });

  boot();

  // ?cmd=status;grid 可以自动跑几条指令（方便分享/截图，也方便自动化测试）
  try {
    var preset = new URLSearchParams(location.search).get('cmd');
    if (preset) {
      preset.split(';').forEach(function (c) {
        if (c.trim()) setTimeout(function () { run(c); }, 60);
      });
    }
  } catch (e) { /* 忽略 */ }

  setInterval(tick, 1000);

  window.RBMKTerminal = { run: run, sim: sim };
})();
