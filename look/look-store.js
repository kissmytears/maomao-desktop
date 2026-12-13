/* 装扮的存取：设置放 localStorage「maomao.look」，图片和字体放 IndexedDB「maomao-look」。
   桌面和装扮房间都用这一份。自己写的，没有搬别家的代码。 */
(function (g) {
  var KEY = 'maomao.look';
  var DEF = {
    v: 1,
    preset: 'maomao',
    palette: null,               // { pink, pinkDeep, rose, lace, ink, inkSoft }
    wall: { id: null, blur: 0, dim: 0 },
    wallLib: [],
    icons: {},                   // 图标名 -> 图片 id
    schemes: [],                 // [{ id, name, icons }]
    dock: { id: null, opacity: 0.85 },
    font: { id: null, name: '' },
    colors: {},                  // 桌面分块颜色：tile/tileBd/label/dot/dock/dockBd/wg/wgBd -> {hex, a}
    theme: null,                 // 正在用的内置主题 id
    labels: true,
    css: ''
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    var c = {};
    try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    var d = clone(DEF);
    Object.keys(c).forEach(function (k) { d[k] = c[k]; });
    d.wall = Object.assign(clone(DEF.wall), c.wall || {});
    d.dock = Object.assign(clone(DEF.dock), c.dock || {});
    d.font = Object.assign(clone(DEF.font), c.font || {});
    return d;
  }
  var bc = null;
  try { bc = new BroadcastChannel('maomao-look'); } catch (e) {}
  function save(cfg) {
    localStorage.setItem(KEY, JSON.stringify(cfg));
    try { bc && bc.postMessage('changed'); } catch (e) {}
  }

  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open('maomao-look', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('assets'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('assets', mode), s = t.objectStore('assets'), out = fn(s);
        t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  function put(id, dataUrl) { return tx('readwrite', function (s) { s.put(dataUrl, id); }).then(function () { return id; }); }
  function get(id) { if (!id) return Promise.resolve(null); return tx('readonly', function (s) { return s.get(id); }); }
  function del(id) { if (!id) return Promise.resolve(); return tx('readwrite', function (s) { s.delete(id); }); }
  function clearAll() { return tx('readwrite', function (s) { s.clear(); }); }
  function newId(p) { return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  g.LookStore = { KEY: KEY, DEF: DEF, load: load, save: save, put: put, get: get, del: del, clearAll: clearAll, newId: newId, channel: bc, clone: clone };
})(window);
