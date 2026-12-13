/* 桌面这一侧：把「装扮」里存的主题色、壁纸、图标、Dock、字体、CSS 变量用到桌面上。
   装扮房间一改，桌面立刻跟着变（BroadcastChannel + storage 事件）。 */
(function () {
  var S = window.LookStore; if (!S) return;
  var ORIG_SANS = getComputedStyle(document.documentElement).getPropertyValue('--sans') || 'sans-serif';
  var style = document.createElement('style'); style.id = 'look-style'; document.head.appendChild(style);
  var setVars = [];
  var fontLoaded = {};

  function hexToRgb(h) {
    h = (h || '').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16); if (isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
  }
  function root() { return document.documentElement.style; }

  function apply() {
    var c = S.load(), css = [];
    setVars.forEach(function (k) { root().removeProperty(k); }); setVars = [];
    function v(k, val) { root().setProperty(k, val); setVars.push(k); }

    /* 主题色 */
    if (c.palette) {
      var p = c.palette, rgb = hexToRgb(p.pink) || '232,167,184';
      v('--pink', p.pink); v('--pink-deep', p.pinkDeep); v('--rose2', p.rose); v('--lace', p.lace);
      v('--ink', p.ink); v('--ink-soft', p.inkSoft); v('--look-rgb', rgb);
      css.push(
        '.stage,.backdrop{background:radial-gradient(circle at 18% 12%,rgba(' + rgb + ',.22),transparent 34%),radial-gradient(circle at 86% 78%,rgba(' + rgb + ',.18),transparent 36%),var(--lace)!important}',
        '.backdrop::before,.stage::before{background-image:radial-gradient(circle,rgba(' + rgb + ',.22) 1.2px,transparent 1.7px)!important}',
        '.app .tile{background-image:radial-gradient(circle,rgba(' + rgb + ',.35) 1.1px,transparent 1.6px)!important;box-shadow:0 7px 16px rgba(' + rgb + ',.24),inset 0 2px 8px rgba(255,255,255,.9)!important}',
        '.dock{background:rgba(' + rgb + ',.12)!important;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.75),inset .8px 1px 0 rgba(255,255,255,.85),0 14px 32px rgba(' + rgb + ',.22)!important}',
        '.dots i{background:rgba(' + rgb + ',.35)}.dots button.on i{background:var(--pink-deep)}'
      );
    }

    /* 主题色：桌面上每一块单独调色（Float 那种分块），值是 {hex, a} */
    var K = c.colors || {};
    function rgba(o) { var r = hexToRgb(o.hex); return r ? 'rgba(' + r + ',' + (o.a == null ? 1 : o.a) + ')' : null; }
    var CC = {
      tile: function (x) { return '.app .tile:not(.look-ic){background-color:' + x + '!important;background-image:none!important}'; },
      tileBd: function (x) { return '.app .tile{border-color:' + x + '!important}'; },
      label: function (x) { return '.app .label{color:' + x + '!important;text-shadow:none!important}'; },
      dot: function (x) { return '.dots i{background:' + x + '!important;opacity:.4}.dots button.on i{opacity:1}'; },
      dock: function (x) { return '.dock{background:' + x + '!important}'; },
      dockBd: function (x) { return '.dock{box-shadow:inset 0 0 0 1px ' + x + ',0 12px 28px rgba(0,0,0,.08)!important}'; },
      wg: function (x) { return '.wg{background-color:' + x + '!important;background-image:none!important}'; },
      wgBd: function (x) { return '.wg{border-color:' + x + '!important}'; }
    };
    Object.keys(CC).forEach(function (k) { if (K[k]) { var x = rgba(K[k]); if (x) css.push(CC[k](x)); } });

    /* 图标名字显示与否 */
    if (c.labels === false) css.push('.viewport .app .label{visibility:hidden}');

    /* CSS 变量（主题包带来的，或者自己在「高级」里写的） */
    (c.css || '').split(/[;\n]/).forEach(function (line) {
      var m = line.match(/^\s*(--[\w-]+)\s*:\s*(.+?)\s*$/); if (m) v(m[1], m[2]);
    });

    style.textContent = css.join('\n');
    applyAssets(c);
  }

  function wallLayer() {
    var stage = document.getElementById('stage'); if (!stage) return null;
    var w = document.getElementById('look-wall');
    if (!w) {
      w = document.createElement('div'); w.id = 'look-wall';
      w.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0';
      w.innerHTML = '<i style="position:absolute;inset:-30px;background:center/cover no-repeat;display:block"></i><b style="position:absolute;inset:0;background:#000;display:block"></b>';
      stage.insertBefore(w, stage.firstChild);
    }
    return w;
  }

  function applyAssets(c) {
    var extra = [];
    /* 壁纸 */
    S.get(c.wall.id).then(function (url) {
      var w = wallLayer(); if (!w) return;
      if (url) {
        w.style.display = 'block';
        w.firstChild.style.backgroundImage = 'url("' + url + '")';
        w.firstChild.style.filter = c.wall.blur ? 'blur(' + c.wall.blur + 'px)' : 'none';
        w.lastChild.style.opacity = (c.wall.dim || 0) / 100;
        var op = c.wall.opacity == null ? 1 : c.wall.opacity;   // 壁纸淡一点：底下垫白
        w.firstChild.style.opacity = op; w.style.background = op < 1 ? '#fff' : 'none';
        document.documentElement.classList.add('look-has-wall');
      } else {
        w.style.display = 'none';
        document.documentElement.classList.remove('look-has-wall');
      }
    });
    if (!document.getElementById('look-base')) {
      var b = document.createElement('style'); b.id = 'look-base';
      b.textContent =
        '.look-has-wall .stage::before{display:none}' +
        '.look-has-wall .viewport{z-index:1}' +
        '.app .tile.look-ic{background:none!important;padding:0;border-color:transparent}' +
        '.app .tile.look-ic img.art{width:100%;height:100%;object-fit:cover}' +
        '.dock.look-dock::before{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--look-dock) center/cover no-repeat;opacity:var(--look-dock-op,.85);z-index:-1}';
      document.head.appendChild(b);
    }

    /* 图标 */
    var imgs = document.querySelectorAll('.app[data-icon]');
    Array.prototype.forEach.call(imgs, function (a) {
      var key = a.dataset.icon, img = a.querySelector('img.art'), tile = a.querySelector('.tile');
      if (!img) return;
      if (!img.dataset.orig) img.dataset.orig = img.getAttribute('src');
      var id = c.icons && c.icons[key];
      if (!id) { img.src = img.dataset.orig; tile.classList.remove('look-ic'); return; }
      S.get(id).then(function (url) {
        if (url) { img.src = url; tile.classList.add('look-ic'); }
        else { img.src = img.dataset.orig; tile.classList.remove('look-ic'); }
      });
    });

    /* Dock 背景 */
    var dock = document.getElementById('dock');
    S.get(c.dock.id).then(function (url) {
      if (!dock) return;
      if (url) { dock.classList.add('look-dock'); dock.style.setProperty('--look-dock', 'url("' + url + '")'); dock.style.setProperty('--look-dock-op', c.dock.opacity); }
      else { dock.classList.remove('look-dock'); dock.style.removeProperty('--look-dock'); }
    });

    /* 字体 */
    if (c.font.id) {
      S.get(c.font.id).then(function (url) {
        if (!url) return;
        var fam = 'lookFont-' + c.font.id;
        var go = function () { root().setProperty('--sans', '"' + fam + '", ' + ORIG_SANS); };
        if (fontLoaded[fam]) return go();
        try {
          new FontFace(fam, 'url(' + url + ')').load().then(function (f) { document.fonts.add(f); fontLoaded[fam] = 1; go(); });
        } catch (e) {}
      });
    } else {
      root().setProperty('--sans', ORIG_SANS);
    }
  }

  window.lookApply = apply;
  if (S.channel) S.channel.onmessage = apply;
  window.addEventListener('storage', function (e) { if (e.key === S.KEY) apply(); });
  apply();
})();
