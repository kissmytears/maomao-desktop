// 咱们家的夜航船：设置页（简约，照 iOS 设置的样子）、写今晚的、小作文字体。
// 普通页面一律用黑体；只有文章正文用你挑的字体（宋体 / 楷体 / 黑体 / 自己上传的字体）。
(function () {
  const M = window.nfMine; if (!M) return;
  const SANS = '"PingFang SC", "Noto Sans SC", "Noto Sans CJK SC", "Source Han Sans SC", "Microsoft YaHei", "Heiti SC", sans-serif';
  const FONTS = {
    song: { name: "宋体", css: '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "Noto Serif CJK SC", serif' },
    kai: { name: "楷体", css: '"LXGW WenKai", "Kaiti SC", "STKaiti", serif' },
    hei: { name: "黑体", css: SANS },
    mine: { name: "自己的字体", css: '"NFMineFont", ' + SANS },
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- 自己的字体：存在手机的 IndexedDB 里 ---------- */
  function db() { return new Promise((ok, no) => { const r = indexedDB.open("nf-mine", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = no; }); }
  const kvGet = (k) => db().then((d) => new Promise((ok) => { const q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); })).catch(() => null);
  const kvSet = (k, v) => db().then((d) => new Promise((ok) => { const t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = ok; t.onerror = ok; })).catch(() => {});
  let mineLoaded = false;
  async function loadMineFont() {
    if (mineLoaded) return true;
    const f = await kvGet("font");
    if (!f || !f.data) return false;
    try { const ff = new FontFace("NFMineFont", f.data); await ff.load(); document.fonts.add(ff); mineLoaded = true; return true; } catch (_) { return false; }
  }

  /* ---------- 样式 ---------- */
  const css = document.createElement("style");
  css.textContent = `
  html body, html button, html input, html select, html textarea, .nfr, .nfr button, .nfr input { font-family: ${SANS} !important; }
  .nfr-orb.gear { right: max(62px, calc(50vw - 280px + 62px)); }
  .nfm-write-btn { display: block !important; margin: 30px auto 6px !important; padding: 12px 30px !important; height: auto !important; border-radius: 999px; border: 0; background: #1c1c1e; color: #fff !important; font-size: 15px; letter-spacing: 1px; }
  .nfm-sheet { position: fixed; inset: 0; z-index: 300; overflow-y: auto; overscroll-behavior: contain; -webkit-tap-highlight-color: transparent;
    --bg: #f2f2f7; --cell: #fff; --sep: rgba(60,60,67,.18); --l2: rgba(60,60,67,.6); --ink: #000; --tint: #111;
    background: var(--bg); color: var(--ink); padding: calc(env(safe-area-inset-top) + 8px) 16px calc(env(safe-area-inset-bottom) + 40px);
    animation: nfmIn .34s cubic-bezier(.2,.9,.3,1); }
  @media (prefers-color-scheme: dark) { .nfm-sheet { --bg: #000; --cell: #1c1c1e; --sep: rgba(84,84,88,.6); --l2: rgba(235,235,245,.6); --ink: #fff; --tint: #fff; } }
  .nfm-sheet.closing { animation: nfmOut .26s ease-in forwards; }
  @keyframes nfmIn { from { transform: translateX(100%); } } @keyframes nfmOut { to { transform: translateX(100%); } }
  .nfm-sheet * { box-sizing: border-box; }
  .nfm-nav { display: flex; justify-content: flex-end; height: 44px; align-items: center; }
  .nfm-nav button { background: none; border: 0; font-size: 17px; font-weight: 600; color: var(--tint); padding: 8px 4px; }
  .nfm-sheet h1 { font-size: 34px; font-weight: 700; letter-spacing: -.02em; margin: 2px 4px 6px; }
  .nfm-gh { margin: 22px 16px 7px; font-size: 13px; color: var(--l2); }
  .nfm-foot { margin: 7px 16px 0; font-size: 13px; color: var(--l2); line-height: 1.45; }
  .nfm-group { background: var(--cell); border-radius: 12px; overflow: hidden; }
  .nfm-row { position: relative; display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 11px 16px; font-size: 17px; width: 100%; border: 0; background: none; color: var(--ink); text-align: left; }
  .nfm-row + .nfm-row::before { content: ""; position: absolute; top: 0; left: 16px; right: 0; height: .5px; background: var(--sep); }
  .nfm-row > span:first-child { flex-shrink: 0; }
  .nfm-row input[type=text], .nfm-row input[type=password] { flex: 1; min-width: 0; border: 0; background: none; outline: none; text-align: right; font-size: 17px; color: var(--l2); padding: 0; }
  .nfm-row input:focus { color: var(--ink); }
  .nfm-row .ck { margin-left: auto; width: 20px; height: 20px; flex-shrink: 0; }
  .nfm-row.on .ck::after { content: ""; display: block; width: 6px; height: 12px; margin: 1px auto 0; border: solid var(--tint); border-width: 0 2.4px 2.4px 0; transform: rotate(45deg); }
  .nfm-row .sub { margin-left: auto; color: var(--l2); font-size: 15px; }
  .nfm-row.act { justify-content: center; color: var(--tint); font-weight: 600; }
  .nfm-row.danger { justify-content: center; color: #ff3b30; }
  .nfm-row[disabled] { opacity: .45; }
  .nfm-prev { padding: 16px; font-size: var(--fs, 17px); line-height: 1.9; color: var(--ink); }
  .nfm-range { -webkit-appearance: none; appearance: none; flex: 1; height: 28px; background: transparent; margin: 0; --p: 50%; }
  .nfm-range::-webkit-slider-runnable-track { height: 3px; border-radius: 2px; background: linear-gradient(to right, var(--tint) 0 var(--p), var(--sep) var(--p) 100%); }
  .nfm-range::-moz-range-track { height: 3px; border-radius: 2px; background: linear-gradient(to right, var(--tint) 0 var(--p), var(--sep) var(--p) 100%); }
  .nfm-range::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; margin-top: -10.5px; border-radius: 50%; background: #fff; border: 0; box-shadow: 0 0 0 .5px rgba(0,0,0,.06), 0 3px 8px rgba(0,0,0,.18); }
  .nfm-range::-moz-range-thumb { width: 24px; height: 24px; border-radius: 50%; background: #fff; border: 0; box-shadow: 0 3px 8px rgba(0,0,0,.18); }
  .nfm-busy { position: fixed; inset: 0; z-index: 320; display: grid; place-items: center; background: rgba(0,0,0,.45); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); color: #fff; font-size: 16px; letter-spacing: 1px; text-align: center; }
  .nfm-busy i { display: block; width: 28px; height: 28px; margin: 0 auto 14px; border-radius: 50%; border: 2.5px solid rgba(255,255,255,.25); border-top-color: #fff; animation: nfmSpin .9s linear infinite; }
  @keyframes nfmSpin { to { transform: rotate(360deg); } }
  .nfm-toast { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom) + 28px); transform: translateX(-50%); z-index: 330; padding: 10px 18px; border-radius: 999px; background: rgba(28,28,30,.88); color: #fff; font-size: 14px; white-space: nowrap; }
  `;
  document.head.appendChild(css);

  /* ---------- 文章字体、字号 ---------- */
  const fontStyle = document.createElement("style"); document.head.appendChild(fontStyle);
  async function applyFont() {
    const c = M.cfg(), k = FONTS[c.font] ? c.font : "song";
    if (k === "mine") await loadMineFont();
    fontStyle.textContent = `:root, .nfr, .nf-deck, .nf-page, .nf-cloud { --nf-serif: ${FONTS[k].css} !important; }` +
      (c.size ? ` .nf-page .nf-body { font-size: ${c.size}px !important; }` : "");
  }
  applyFont();

  /* ---------- 写今晚的 ---------- */
  function toast(t, ms) { const d = document.createElement("div"); d.className = "nfm-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), ms || 2600); return d; }
  async function writeTonight() {
    if (!M.cfg().key) { openSettings(); toast("先填上 DeepSeek 的 key"); return; }
    const c = M.cfg();
    const b = document.createElement("div"); b.className = "nfm-busy"; b.innerHTML = "<div><i></i>" + esc(c.writer) + "在写今晚的…<br><small style=\"opacity:.7\">大概半分钟</small></div>";
    document.body.appendChild(b);
    try { await M.write(); location.href = location.pathname.replace(/[^/]*$/, "") + "night-ferry.html"; }
    catch (err) { b.remove(); toast(err.message, 3600); }
  }
  // 空船页面上加一个「写今晚的」
  const A = window.nfArticle;
  if (A && A.emptyHTML) {
    A.emptyHTML = () => '<header class="nf-log"><div class="nf-log-l1">Night Ferry · Log No.<span class="nf-logno">0</span></div></header><h1>船还没开过</h1><div class="nf-body"><p>' +
      esc(M.cfg().writer) + '还没给你写过。</p></div><button type="button" class="nfm-write-btn">写今晚的</button>';
  }
  document.addEventListener("click", (e) => { if (e.target.closest(".nfm-write-btn")) writeTonight(); });
  window.addEventListener("nf-mine-reply", () => { const t = toast(M.cfg().writer + "回你了，点一下看看", 5000); t.style.pointerEvents = "auto"; t.onclick = () => location.reload(); });

  /* ---------- 设置 ---------- */
  function openSettings() {
    if (document.querySelector(".nfm-sheet")) return;
    const c = M.cfg(), fk = FONTS[c.font] ? c.font : "song", size = c.size || 17;
    const el = document.createElement("div"); el.className = "nfm-sheet";
    el.innerHTML = `
      <div class="nfm-nav"><button type="button" data-a="done">完成</button></div>
      <h1>设置</h1>
      <div class="nfm-gh">写的人</div>
      <div class="nfm-group">
        <label class="nfm-row"><span>他叫</span><input type="text" data-k="writer" maxlength="12" value="${esc(c.writer)}"></label>
        <label class="nfm-row"><span>叫你</span><input type="text" data-k="reader" maxlength="12" value="${esc(c.reader)}"></label>
      </div>
      <div class="nfm-gh">DeepSeek</div>
      <div class="nfm-group">
        <label class="nfm-row"><span>Key</span><input type="password" data-k="key" placeholder="sk-…" autocomplete="off" value="${esc(c.key)}"></label>
        <label class="nfm-row"><span>模型</span><input type="text" data-k="model" value="${esc(c.model)}"></label>
      </div>
      <div class="nfm-foot">key 只存在这台手机里，写文章时直接发给 DeepSeek。</div>
      <div class="nfm-gh">小作文的字体</div>
      <div class="nfm-group" data-g="font">
        ${Object.keys(FONTS).map((k) => `<button type="button" class="nfm-row${k === fk ? " on" : ""}" data-font="${k}"><span style="font-family:${FONTS[k].css.replace(/"/g, "'")}">${FONTS[k].name}</span>${k === "mine" ? '<span class="sub" data-a="upname"></span>' : ""}<span class="ck"></span></button>`).join("")}
        <button type="button" class="nfm-row" data-a="upload"><span style="color:var(--tint)">上传字体文件</span><span class="sub">ttf / otf / woff</span></button>
      </div>
      <div class="nfm-gh">字号</div>
      <div class="nfm-group">
        <div class="nfm-row"><span style="font-size:14px">A</span><input type="range" class="nfm-range" min="14" max="22" step="1" value="${size}"><span style="font-size:21px">A</span></div>
        <div class="nfm-prev" data-a="prev" style="--fs:${size}px;font-family:${FONTS[fk].css.replace(/"/g, "'")}">今晚的海很安静，船慢慢开出港口，月亮落在水面上，一路跟着我们。</div>
      </div>
      <div class="nfm-gh"></div>
      <div class="nfm-group"><button type="button" class="nfm-row act" data-a="write">${M.hasTonight() ? "重写今晚的" : "写今晚的"}</button></div>
      <div class="nfm-gh"></div>
      <div class="nfm-group"><button type="button" class="nfm-row danger" data-a="clear">清空船上所有文章</button></div>`;
    document.body.appendChild(el);
    const close = () => { el.classList.add("closing"); setTimeout(() => el.remove(), 260); };
    window.nfmCloseSettings = () => { if (!document.querySelector(".nfm-sheet")) return false; close(); return true; };
    el.querySelectorAll("input[data-k]").forEach((inp) => inp.addEventListener("change", () => M.setCfg({ [inp.dataset.k]: inp.value.trim() })));
    const prev = el.querySelector("[data-a=prev]"), upname = el.querySelector("[data-a=upname]");
    kvGet("font").then((f) => { if (upname) upname.textContent = f && f.name ? f.name : "还没上传"; if (f) loadMineFont(); });
    function pickFont(k) {
      M.setCfg({ font: k });
      el.querySelectorAll("[data-font]").forEach((b) => b.classList.toggle("on", b.dataset.font === k));
      prev.style.fontFamily = FONTS[k].css; applyFont();
    }
    el.querySelectorAll("[data-font]").forEach((b) => b.addEventListener("click", async () => {
      if (b.dataset.font === "mine" && !(await loadMineFont())) { el.querySelector("[data-a=upload]").click(); return; }
      pickFont(b.dataset.font);
    }));
    el.querySelector("[data-a=upload]").addEventListener("click", () => {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".ttf,.otf,.woff,.woff2,font/*";
      inp.onchange = async () => {
        const f = inp.files && inp.files[0]; if (!f) return;
        const data = await f.arrayBuffer();
        try { const ff = new FontFace("NFMineFont", data); await ff.load(); document.fonts.add(ff); } catch (_) { toast("这个字体文件打不开"); return; }
        await kvSet("font", { name: f.name.replace(/\.[^.]+$/, ""), data }); mineLoaded = true;
        if (upname) upname.textContent = f.name.replace(/\.[^.]+$/, "");
        pickFont("mine");
      };
      inp.click();
    });
    const rg = el.querySelector(".nfm-range");
    const paint = () => { rg.style.setProperty("--p", ((rg.value - rg.min) / (rg.max - rg.min) * 100) + "%"); prev.style.setProperty("--fs", rg.value + "px"); };
    paint();
    rg.addEventListener("input", paint);
    rg.addEventListener("change", () => { M.setCfg({ size: Number(rg.value) }); applyFont(); });
    el.querySelector("[data-a=done]").addEventListener("click", close);
    el.querySelector("[data-a=write]").addEventListener("click", () => { el.querySelectorAll("input[data-k]").forEach((i) => M.setCfg({ [i.dataset.k]: i.value.trim() })); writeTonight(); });
    el.querySelector("[data-a=clear]").addEventListener("click", () => { if (confirm("船上的文章、批注、想听的都会删掉，确定吗？")) { M.clearAll(); location.reload(); } });
  }
  window.nfmOpenSettings = openSettings;

  // 阅读页右上角加一个齿轮（跟「一览」并排）
  function addGear() {
    const list = document.querySelector(".nfr-orb.list");
    if (!list) return false;
    if (document.querySelector(".nfr-orb.gear")) return true;
    const g = document.createElement("button"); g.type = "button"; g.className = "nfr-orb gear"; g.setAttribute("aria-label", "设置");
    g.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    g.addEventListener("click", openSettings);
    list.parentNode.insertBefore(g, list);
    return true;
  }
  if (!addGear()) { const mo = new MutationObserver(() => { if (addGear()) mo.disconnect(); }); mo.observe(document.documentElement, { childList: true, subtree: true }); }
})();
