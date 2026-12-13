/* 演示用的假后端：手机里的真后端还没装，先用 demo-data.json 顶着，让界面能逛。
   /music/* 的请求都在这里接住；以后 App 里有了本地后端，删掉这个文件就回到真的。 */
(function () {
  var real = window.fetch.bind(window);
  var DATA = null;
  var ready = real('demo-data.json').then(function (r) { return r.json(); }).then(function (d) { DATA = d; });
  function J(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: { 'Content-Type': 'application/json' } }); }
  function allSongs() {
    var m = {};
    Object.keys(DATA).forEach(function (k) {
      var v = DATA[k]; if (v && Array.isArray(v.songs)) v.songs.forEach(function (s) { if (s && s.songId && s.name) m[s.songId] = s; });
    });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  window.fetch = function (input, opts) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var u; try { u = new URL(url, location.href); } catch (e) { return real(input, opts); }
    var i = u.pathname.indexOf('/music/');
    if (i < 0 || u.pathname.indexOf('demo-data.json') >= 0) return real(input, opts);
    var p = u.pathname.slice(i), key = p + u.search;
    var method = String((opts && opts.method) || 'GET').toUpperCase();
    return ready.then(function () {
      if (method !== 'GET') {
        if (p === '/music/profile') {
          try { var b = JSON.parse(opts.body || '{}'); var pr = DATA['/music/profile'].profile; Object.keys(b).forEach(function (k) { pr[k] = b[k]; }); return J({ ok: true, profile: pr }); } catch (e) {}
        }
        return J({ ok: true });
      }
      if (p === '/music/url') {
        var id = u.searchParams.get('id');
        return J({ ok: true, url: 'https://music.163.com/song/media/outer/url?id=' + id + '.mp3', direct: true });
      }
      if (p === '/music/skin/bg') return new Response('', { status: 404 });
      if (p === '/music/remote') return J({ ok: false, netease_login: true });
      if (p === '/music/now' || p === '/music/remote/peek') return J({ ok: false });
      if (DATA[key]) return J(DATA[key]);
      if (p === '/music/search') {
        var q = (u.searchParams.get('q') || '').toLowerCase().split(/\s+/).filter(Boolean);
        var hit = allSongs().filter(function (s) { var t = (s.name + ' ' + s.artist).toLowerCase(); return q.some(function (w) { return t.indexOf(w) >= 0; }); });
        return J({ ok: true, songs: hit.map(function (s) { return { id: s.songId, name: s.name, artist: s.artist, album: s.album || '', cover: s.cover || '' }; }) });
      }
      if (p === '/music/comments') { var k2 = Object.keys(DATA).find(function (k) { return k.indexOf('/music/comments?id=' + u.searchParams.get('id') + '&') === 0; }); if (k2) return J(DATA[k2]); }
      if (DATA[p]) return J(DATA[p]);
      return J({ ok: false, error: '演示版还没有后端' });
    });
  };
})();
