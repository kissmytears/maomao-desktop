// 咱们家的夜航船：不连作者的服务器，也不放示范文章。
// 文章、批注、想听的都存在这台手机里（localStorage），猫猫用你自己填的 DeepSeek key 来写、来回批注。
// 接口和原版一样（api/night-ferry…），所以 nf-reader.js / nf-article.js 不用改。
// 改自 night-ferry（MIT © 2026 Miya）的 nf-demo.js 的思路，重写。
(function () {
  const BG = ((window.NF_DEMO && window.NF_DEMO.backgrounds) || []).slice(); // 只借它的壁纸清单，文章不用
  const KEY = "nf_mine_v1", CFG = "nf_mine_cfg";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (_) { return null; } };
  const st = load() || { theme: "", wishes: [], logs: [], entries: [] };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (_) {} };
  const cfg = () => { let c = {}; try { c = JSON.parse(localStorage.getItem(CFG)) || {}; } catch (_) {} return Object.assign({ key: "", model: "deepseek-flash", writer: "猫猫", reader: "小宝", length: 900 }, c, (/^deepseek-(chat|reasoner)$/.test(c.model||"") ? { model: "deepseek-flash" } : {})); };
  const setCfg = (patch) => { const c = Object.assign(cfg(), patch); try { localStorage.setItem(CFG, JSON.stringify(c)); } catch (_) {} return c; };
  const p2 = (n) => String(n).padStart(2, "0");
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); };
  let seq = Date.now();
  const id = (p) => p + "_" + (seq++).toString(36);
  const sorted = () => st.entries.slice().sort((a, b) => (a.night > b.night ? -1 : a.night < b.night ? 1 : (a.ts > b.ts ? -1 : 1)));
  const pub = (e) => Object.assign({}, e, { images: [], log: st.logs.filter((l) => l.entry_id === e.id).sort((a, b) => (a.ts < b.ts ? -1 : 1)), image_status: "done" });
  const reply = (obj, status) => new Response(JSON.stringify(obj), { status: status || 200, headers: { "Content-Type": "application/json" } });

  async function deepseek(messages, json) {
    const c = cfg();
    if (!c.key) throw new Error("先在设置里填上 DeepSeek 的 key");
    const r = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + c.key },
      body: JSON.stringify(Object.assign({ model: c.model || "deepseek-flash", messages, temperature: 1.1 }, json ? { response_format: { type: "json_object" } } : {})),
    });
    let j = null; try { j = await r.json(); } catch (_) {}
    if (r.status === 401) throw new Error("key 不对，去设置里看看");
    if (r.status === 402) throw new Error("DeepSeek 余额不够了");
    if (!r.ok) throw new Error((j && j.error && j.error.message) || "DeepSeek 没回应（" + r.status + "）");
    return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "";
  }

  async function write() {
    const c = cfg(), night = today();
    const recent = sorted().slice(0, 30).map((e) => "《" + e.title + "》" + (e.topic ? "（" + e.topic + "）" : "")).join("、");
    const wishes = st.wishes.filter((w) => !w.done_at).map((w) => w.name);
    const sys = "你是「" + c.writer + "」，每天晚上给「" + c.reader + "」写一篇睡前小文章，栏目叫夜航船。" +
      "像在床边轻声讲给她听：讲一个真实、有趣、可以查证的知识或故事（科学、历史、民俗、自然、天文、语言都行），" +
      "口语、温柔、具体，有画面，不说教，不堆术语，不编造事实。结尾自然收住，可以留一句轻轻的晚安，但不要肉麻。" +
      "不要用 markdown，不要小标题，段落之间空一行。";
    const ask = "今天是 " + night + "。" +
      (wishes.length ? "她点过想听的：" + wishes.join("、") + "。挑一个来讲。" : "她没点题，你自由发挥。") +
      (st.theme ? "这段时间她想多听：" + st.theme + "。" : "") +
      (recent ? "最近讲过：" + recent + "，别重复。" : "") +
      "正文大约 " + (c.length || 900) + " 字。" +
      "只回一个 JSON：{\"title\": 标题（像一句话，吸引人，不超过 20 字）, \"topic\": 两到四个字的类别, \"body\": 正文, " +
      "\"background\": 从 [" + BG.map((b) => b.name).join("、") + "] 里挑一个最配的壁纸名, \"wish\": 如果讲的是她点的题就原样写那个题，否则空字符串}";
    const raw = await deepseek([{ role: "system", content: sys }, { role: "user", content: ask }], true);
    let o; try { o = JSON.parse(raw); } catch (_) { throw new Error("猫猫写乱了，再试一次"); }
    if (!o.title || !o.body) throw new Error("猫猫写乱了，再试一次");
    const e = { id: id("nf"), night, ts: new Date().toISOString(), title: String(o.title).slice(0, 40), topic: String(o.topic || "").slice(0, 8), body: String(o.body).replace(/\r/g, "").trim() };
    if (BG.some((b) => b.name === o.background)) e.background = o.background;
    st.entries = st.entries.filter((x) => x.night !== night); // 一晚一篇：重写就换掉今晚这篇
    st.entries.push(e);
    const w = st.wishes.find((x) => !x.done_at && x.name === o.wish);
    if (w) w.done_at = new Date().toISOString();
    save();
    return e;
  }

  async function answerNote(log) {
    const c = cfg(), e = st.entries.find((x) => x.id === log.entry_id);
    if (!c.key || !e) return;
    const thread = st.logs.filter((l) => l.entry_id === e.id).sort((a, b) => (a.ts < b.ts ? -1 : 1)).slice(-8)
      .map((l) => ({ role: l.who === "writer" ? "assistant" : "user", content: l.text }));
    const sys = "你是「" + c.writer + "」。你给「" + c.reader + "」写过这篇睡前文章《" + e.title + "》：\n" + e.body.slice(0, 2500) +
      "\n\n她在文章后面留了批注。像在船舷边轻声回她一句：短（一到三句），接住她说的，温柔、具体，可以顺手多讲一个小知识，别客套，不用 markdown。";
    try {
      const text = (await deepseek([{ role: "system", content: sys }].concat(thread))).trim().slice(0, 300);
      if (!text) return;
      st.logs.push({ id: id("nfl"), ts: new Date().toISOString(), entry_id: e.id, who: "writer", text });
      save();
      window.dispatchEvent(new CustomEvent("nf-mine-reply", { detail: { entry_id: e.id } }));
    } catch (_) {}
  }

  async function handle(method, url, body) {
    const u = new URL(url, location.href);
    const rest = u.pathname.replace(/^.*\/api\/night-ferry/, "");
    if (method === "GET" && (rest === "" || rest === "/")) {
      const all = sorted(), before = u.searchParams.get("before") || "";
      const pool = before ? all.filter((e) => e.night < before) : all;
      const limit = Math.min(60, Number(u.searchParams.get("limit")) || 20);
      return reply({ tonight: today(), theme: st.theme, wishes: st.wishes, entries: pool.slice(0, limit).map(pub), has_more: pool.length > limit, total: all.length, backgrounds: BG });
    }
    if (method === "POST" && rest === "/write") {
      try { return reply({ ok: true, entry: pub(await write()) }); } catch (err) { return reply({ ok: false, error: err.message }, 400); }
    }
    if (method === "POST" && rest === "/wishes") {
      const name = String((body || {}).name || "").trim().slice(0, 40);
      if (!name) return reply({ ok: false, error: "不能空" }, 400);
      const entry = { kind: "wish", id: id("nfw"), ts: new Date().toISOString(), name, done_at: null };
      st.wishes.unshift(entry); save();
      return reply({ ok: true, entry });
    }
    if (method === "DELETE" && rest.indexOf("/wishes/") === 0) {
      st.wishes = st.wishes.filter((w) => w.id !== decodeURIComponent(rest.slice(8))); save();
      return reply({ ok: true });
    }
    if (method === "POST" && rest === "/log") {
      const text = String((body || {}).text || "").trim().slice(0, 300);
      if (!text) return reply({ ok: false, error: "不能空" }, 400);
      const log = { id: id("nfl"), ts: new Date().toISOString(), entry_id: String(body.entry_id || ""), who: "reader", text };
      st.logs.push(log); save();
      answerNote(log); // 猫猫在后台回，回好了刷新这篇的批注
      return reply({ ok: true, log: { id: log.id, ts: log.ts, who: log.who, text: log.text } });
    }
    if (method === "DELETE" && rest.indexOf("/log/") === 0) {
      const lid = decodeURIComponent(rest.slice(5)), l = st.logs.find((x) => x.id === lid);
      if (!l) return reply({ ok: false, error: "没有这条" }, 404);
      if (l.who !== "reader") return reply({ ok: false, error: "不是你写的，不能删" }, 403);
      st.logs = st.logs.filter((x) => x.id !== lid); save();
      return reply({ ok: true });
    }
    if (method === "POST" && rest === "/theme") {
      st.theme = String((body || {}).text || "").trim().slice(0, 60); save();
      return reply({ ok: true, theme: st.theme });
    }
    return reply({ ok: false, error: "没有这个" }, 404);
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : input && input.url;
    if (!url || !/(^|\/)api\/night-ferry(\/|\?|$)/.test(url)) return realFetch(input, init);
    let body = null;
    try { body = init && init.body ? JSON.parse(init.body) : null; } catch (_) {}
    return handle(((init && init.method) || "GET").toUpperCase(), url, body);
  };
  window.nfMine = {
    cfg, setCfg,
    count: () => st.entries.length,
    hasTonight: () => st.entries.some((e) => e.night === today()),
    write: () => fetch("api/night-ferry/write", { method: "POST" }).then((r) => r.json()).then((j) => { if (!j.ok) throw new Error(j.error); return j.entry; }),
    clearAll: () => { st.entries = []; st.logs = []; st.wishes = []; st.theme = ""; save(); },
  };
})();
