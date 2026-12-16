/* Lingo Brain v7.0 engine: каталог тем, «Нет сил», Surprise Box, заморозка серии,
   тренажёр уха, конструктор фраз, шпаргалки, сценарии, нейроозвучка и трекер слов. */
(function () {
  var VER = "17";
  var V = { cat: null, cfg: null, sur: null, topics: {}, failed: false, track: "es", run: null, lastRun: null };
  var DEF_LANG = { es: "es-ES", en: "en-US" };
  var ACCENT = { "es-ES": "🇪🇸 Кастилья", "es-MX": "🇲🇽 Латино", "es-US": "🌎 Латино", "en-GB": "🇬🇧 Британский", "en-US": "🇺🇸 Американский" };
  var LETTERS = "ABCD";
  var CAT_FILTER = "all";

  // Сохраняем S.feats через merge() из base.js и при перезагрузке страницы
  (function () {
    var _origMerge = window.merge;
    if (typeof _origMerge === "function") {
      window.merge = function (src) {
        var b = _origMerge(src);
        b.feats = (src && src.feats && typeof src.feats === "object") ? Object.assign({}, src.feats) : {};
        return b;
      };
    }
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && raw.feats && typeof raw.feats === "object") S.feats = Object.assign({}, raw.feats, S.feats || {});
    } catch (e) {}
    if (!S.feats || typeof S.feats !== "object") S.feats = {};
  })();
  function markFeat(k) {
    S.feats = S.feats || {};
    S.feats[k] = (S.feats[k] || 0) + 1;
  }
  function checkNightFeat() {
    var h = new Date().getHours();
    if (h >= 22 || h < 5) markFeat("night");
  }

  // ---------- Эмодзи через Twemoji SVG (с откатом на системные) ----------
  var TW = { base: "https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/", ok: 0, bad: 0, off: false };
  function isRI(c) { return c >= 0x1F1E6 && c <= 0x1F1FF; }
  function isMod(c) { return c >= 0x1F3FB && c <= 0x1F3FF; }
  var PICT_EXTRA = [0x231A, 0x231B, 0x2328, 0x23CF, 0x23E9, 0x23EA, 0x23EB, 0x23EC, 0x23ED, 0x23EE, 0x23EF, 0x23F0, 0x23F1, 0x23F2, 0x23F3, 0x23F8, 0x23F9, 0x23FA, 0x2B50, 0x2B55, 0x2B1B, 0x2B1C, 0x2B05, 0x2B06, 0x2B07, 0x2934, 0x2935, 0x25B6, 0x25C0, 0x25FB, 0x25FC, 0x25FD, 0x25FE, 0x2139, 0x3030, 0x303D, 0x3297, 0x3299];
  function isPict(c) {
    if (c >= 0x1F000 && c <= 0x1FAFF) return !isMod(c) && !isRI(c);
    if (c >= 0x2600 && c <= 0x27BF) return true;
    return PICT_EXTRA.indexOf(c) >= 0;
  }
  function emojiRuns(s) {
    var cps = Array.from(s), out = [], txt = "", i = 0, found = false;
    function cp(k) { return k < cps.length ? cps[k].codePointAt(0) : -1; }
    while (i < cps.length) {
      var c = cp(i), j = i;
      if (isRI(c) && isRI(cp(i + 1))) j = i + 2;
      else if (isPict(c)) {
        j = i + 1;
        if (cp(j) === 0xFE0F) j++;
        if (isMod(cp(j))) j++;
        while (cp(j) >= 0xE0020 && cp(j) <= 0xE007F) j++;
        while (cp(j) === 0x200D && isPict(cp(j + 1))) { j += 2; if (cp(j) === 0xFE0F) j++; if (isMod(cp(j))) j++; }
      }
      if (j > i) {
        var seq = cps.slice(i, j), codes = seq.map(function (x) { return x.codePointAt(0); });
        var zwj = codes.indexOf(0x200D) >= 0;
        var code = codes.filter(function (x) { return zwj || x !== 0xFE0F; }).map(function (x) { return x.toString(16); }).join("-");
        if (txt) { out.push({ t: txt }); txt = ""; }
        out.push({ e: seq.join(""), code: code }); found = true; i = j;
      } else { txt += cps[i]; i++; }
    }
    if (txt) out.push({ t: txt });
    return found ? out : null;
  }
  function twFallback(im) { var sp = document.createElement("span"); sp.className = "emjf"; sp.textContent = im.alt; if (im.parentNode) im.parentNode.replaceChild(sp, im); }
  function twOff() { TW.off = true; Array.prototype.forEach.call(document.querySelectorAll("img.emj"), twFallback); }
  function twImg(e, code) {
    var im = document.createElement("img"); im.className = "emj"; im.alt = e; im.draggable = false; im.setAttribute("aria-hidden", "true");
    im.onload = function () { TW.ok++; };
    im.onerror = function () { TW.bad++; twFallback(im); if (!TW.ok && TW.bad >= 3) twOff(); };
    im.src = TW.base + code + ".svg"; return im;
  }
  function twText(n) {
    if (TW.off) return;
    var p = n.parentNode; if (!p || !n.nodeValue || p.nodeType !== 1) return;
    var tag = p.nodeName; if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "INPUT" || tag === "TITLE") return;
    if (p.closest && p.closest(".emjf,.noemj")) return;
    var runs; try { runs = emojiRuns(n.nodeValue); } catch (e) { return; }
    if (!runs) return;
    var f = document.createDocumentFragment();
    runs.forEach(function (r) { f.appendChild(r.e ? twImg(r.e, r.code) : document.createTextNode(r.t)); });
    p.replaceChild(f, n);
  }
  function twParse(root) {
    if (TW.off || !root) return;
    if (root.nodeType === 3) { twText(root); return; }
    if (root.nodeType !== 1 || root.nodeName === "SCRIPT" || root.nodeName === "STYLE") return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(twText);
  }
  function twStart() {
    try {
      twParse(document.body);
      new MutationObserver(function (ms) { if (TW.off) return; ms.forEach(function (m) { if (m.type === "characterData") twText(m.target); else Array.prototype.forEach.call(m.addedNodes, twParse); }); })
        .observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) { TW.off = true; }
  }
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest(".track,.iconbtn,nav button,.v3b,.pill,.chip,.v3act") : null;
    if (el) haptic("light");
  }, true);

  // ---------- Офлайн-кэш контента ----------
  var CKEY = "lingo_content_cache_v1";
  function cacheContent() {
    var old = null; try { old = JSON.parse(localStorage.getItem(CKEY) || "null"); } catch (e) {}
    if (old && old.topics) readyRefs().forEach(function (tp) { if (!V.topics[tp.id] && old.topics[tp.id]) V.topics[tp.id] = old.topics[tp.id]; });
    try { localStorage.setItem(CKEY, JSON.stringify({ ver: VER, cat: V.cat, cfg: V.cfg, sur: V.sur, topics: V.topics, at: Date.now() })); } catch (e) {}
  }
  function hydrateSameVerCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CKEY) || "null");
      if (c && c.ver === VER && c.cat && c.cat.tracks) {
        V.cat = c.cat; V.cfg = c.cfg; V.sur = c.sur; V.topics = c.topics || {};
        return true;
      }
    } catch (e) {}
    return false;
  }
  function fromCache() {
    var c = null; try { c = JSON.parse(localStorage.getItem(CKEY) || "null"); } catch (e) {}
    if (c && c.cat && c.cat.tracks) { V.cat = c.cat; V.cfg = c.cfg; V.sur = c.sur; V.topics = c.topics || {}; V.offline = true; V.failed = false; }
    else V.failed = true;
  }

  // ---------- Разблокировка тем ----------
  var PASS = 0.6;
  function readyOrder(tr) {
    var out = []; if (!V.cat) return out;
    var t = V.cat.tracks.filter(function (x) { return x.id === tr; })[0]; if (!t) return out;
    t.blocks.slice().sort(function (a, b) { return a.order - b.order; }).forEach(function (b) { b.topics.forEach(function (tp) { if (tp.status === "ready" && V.topics[tp.id]) out.push(tp); }); });
    return out;
  }
  function blockOrder(id) {
    var out = []; if (!V.cat) return out;
    V.cat.tracks.forEach(function (t) { t.blocks.forEach(function (b) {
      if (b.topics.some(function (tp) { return tp.id === id; })) b.topics.forEach(function (tp) { if (tp.status === "ready" && V.topics[tp.id]) out.push(tp); });
    }); });
    return out;
  }
  function trk(ev, p) { try { if (window.lbTrack) window.lbTrack(ev, p || {}); } catch (e) {} }
  function arr(k) { if (!Array.isArray(S[k])) S[k] = []; return S[k]; }
  function isPassed(id) { return arr("passed").indexOf(id) >= 0; }
  function prevOf(id) { var o = blockOrder(id), i = o.map(function (x) { return x.id; }).indexOf(id); return i > 0 ? o[i - 1] : null; }
  function nextOf(id) { var o = blockOrder(id), i = o.map(function (x) { return x.id; }).indexOf(id); return i >= 0 && i + 1 < o.length ? o[i + 1] : null; }
  function isOpen(id) {
    if (window.LB && LB.hasPerk && LB.hasPerk("unlockAll")) return true;
    var o = blockOrder(id).map(function (x) { return x.id; }), i = o.indexOf(id);
    if (i < 0) return false; if (i === 0) return true;
    if (!(V.cfg && V.cfg.unlock && V.cfg.unlock.mode === "chain")) return true;
    if (V.cfg && V.cfg.unlock && (V.cfg.unlock.alwaysOpen || []).indexOf(id) >= 0) return true;
    return arr("unlocked").indexOf(id) >= 0 || isPassed(id) || isPassed(o[i - 1]);
  }
  function checkUnlock(id, ratio) {
    V.nextHint = null; var nx = nextOf(id), wasOpen = nx ? isOpen(nx.id) : true;
    if (!(ratio >= PASS)) {
      if (nx && !wasOpen) setTimeout(function () { toast("Ещё раунд от 60% — и откроется «" + nx.title + "» 💪"); }, 1600);
      return null;
    }
    if (!isPassed(id)) arr("passed").push(id);
    var res = null;
    if (nx && !wasOpen) { if (arr("unlocked").indexOf(nx.id) < 0) arr("unlocked").push(nx.id); V.fresh = nx.id; res = nx; } else if (nx && !isPassed(nx.id)) { V.fresh = nx.id; V.nextHint = nx; }
    save();
    return res;
  }
  window.__v3 = { V: V, isOpen: isOpen, emojiRuns: emojiRuns, TW: TW };

  function E(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; }
  function getJ(p) { return fetch("content/" + p + "?v=" + VER).then(function (r) { if (!r.ok) throw new Error(p); return r.json(); }); }
  function readyRefs() { var out = []; if (!V.cat) return out; V.cat.tracks.forEach(function (t) { t.blocks.forEach(function (b) { b.topics.forEach(function (tp) { if (tp.status === "ready" && tp.file) out.push(tp); }); }); }); return out; }
  function trackOf(id) { return id.split(".")[0]; }
  function cfgXp(k, d) { return (V.cfg && V.cfg.xp && V.cfg.xp[k] != null) ? V.cfg.xp[k] : d; }

  // Приоритетная пакетная загрузка: сначала текущие темы активного языка, затем остальные батчами по 8
  function fetchBatched(list, size) {
    var i = 0;
    function next() {
      var chunk = list.slice(i, i + size);
      if (!chunk.length) return Promise.resolve();
      i += size;
      return Promise.all(chunk.map(function (tp) {
        return getJ(tp.file).then(function (t) { V.topics[tp.id] = t; }).catch(function () {});
      })).then(next);
    }
    return next();
  }

  function loadAll() {
    var prefLang = "es";
    try { var p = JSON.parse(localStorage.getItem("lingo_p") || "{}"); if (p.lang === "en" || p.lang === "es") prefLang = p.lang; } catch (e) {}
    return Promise.all([getJ("catalog.json"), getJ("config.json"), getJ("surprise.json")]).then(function (r) {
      V.cat = r[0]; V.cfg = r[1]; V.sur = r[2]; V.failed = false; V.offline = false;
      var refs = readyRefs();
      // Приоритет: первые темы каждого блока предпочтительного языка, чтобы hero и онбординг не ждали 80 файлов
      var prio = [], rest = [];
      refs.forEach(function (tp) {
        if (tp.id.indexOf(prefLang + ".") === 0 && !isPassed(tp.id) && prio.length < 6) prio.push(tp);
        else rest.push(tp);
      });
      return fetchBatched(prio, 6).then(function () {
        if (current === "home") renderHome();
        return fetchBatched(rest, 8);
      }).then(cacheContent);
    }).catch(function () { fromCache(); });
  }

  // ---------- Озвучка (нейро MP3 + умный фоллбэк Web Speech API) ----------
  var SAY_OK = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  var VOICES = [], sayUnlocked = false;
  function loadVoices() { try { VOICES = speechSynthesis.getVoices() || []; } catch (e) { VOICES = []; } }
  if (SAY_OK) {
    loadVoices();
    try { if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", loadVoices); else speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {}
    var unlockSay = function () {
      if (sayUnlocked) return; sayUnlocked = true;
      try { var u0 = new SpeechSynthesisUtterance(" "); u0.volume = 0; speechSynthesis.speak(u0); } catch (e) {}
    };
    ["pointerdown", "touchstart", "click"].forEach(function (ev) { document.addEventListener(ev, unlockSay, { capture: true, once: true, passive: true }); });
  } else {
    document.documentElement.classList.add("nosay");
  }
  var VSKEY = "lingo_voice", VS = {};
  try { VS = JSON.parse(localStorage.getItem(VSKEY) || "{}") || {}; } catch (e) { VS = {}; }
  if (VS.neural === false) { delete VS.neural; try { localStorage.setItem(VSKEY, JSON.stringify(VS)); } catch (e) {} }
  function vsSave() { try { localStorage.setItem(VSKEY, JSON.stringify(VS)); } catch (e) {} }
  function vNorm(x) { return String(x.lang || "").split("_").join("-").toLowerCase(); }
  var BADV = /compact|espeak|novelty|whisper|bad news|bells|bubbles|cellos|jester|organ|trinoids|zarvox|superstar|wobble|boing|albert|bahh|fred|junior|ralph|kathy|grandpa|grandma|rocko|shelley|flo|eddy|reed|sandy/i;
  function vScore(v, low) {
    var n = String(v.name || ""), s = 0, l = vNorm(v);
    if (l === low) s += 20; else if (low === "es-es" && l === "es-us") s += 5;
    if (/natural|neural|online/i.test(n)) s += 60;
    if (/premium|enhanced/i.test(n)) s += 50;
    if (/google/i.test(n)) s += 35;
    if (BADV.test(n)) s -= 80;
    if (v.localService === false) s += 3;
    return s;
  }
  function voicesFor(lang) {
    if (!VOICES.length) loadVoices();
    var low = String(lang || "").toLowerCase(), base = low.slice(0, 2);
    return VOICES.filter(function (x) { return vNorm(x).indexOf(base) === 0; })
      .sort(function (a, b) { return vScore(b, low) - vScore(a, low); });
  }
  function pickVoice(lang) {
    var list = voicesFor(lang), want = VS[String(lang || "").slice(0, 2).toLowerCase()];
    if (want) { var w = list.filter(function (x) { return x.voiceURI === want || x.name === want; })[0]; if (w) return w; }
    return list[0] || null;
  }
  function speakNow(text, lang, rate) {
    var u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = Math.max(0.5, Math.min(1.5, (rate || 1) * (VS.rate || 1)));
    var v = pickVoice(lang); if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  var AUD = {}, AUD_N = 0, AUD_TOPICS = -1, CUR_AUDIO = null, BS = String.fromCharCode(92), WRX = null;
  try { WRX = new RegExp("[" + BS + "p{L}" + BS + "p{N}]+", "gu"); } catch (e) { WRX = /[a-z0-9À-ɏЀ-ӿ]+/gi; }
  function aKey(lang, text) {
    var t = String(text || "").replace(/<[^>]*>/g, " ");
    try { t = t.normalize("NFC"); } catch (e) {}
    var w = t.toLowerCase().match(WRX) || [];
    return String(lang || "es").slice(0, 2).toLowerCase() + "|" + w.join(" ");
  }
  function regTopicUrls() {
    var ids = Object.keys(V.topics || {}); if (ids.length === AUD_TOPICS) return; AUD_TOPICS = ids.length;
    ids.forEach(function (id) {
      (function walk(o, lang) {
        if (!o || typeof o !== "object") return;
        if (Array.isArray(o)) { o.forEach(function (x) { walk(x, lang); }); return; }
        var lg = o.lang || lang;
        if (o.audio_url) { var tx = o.text || o.term || o.front || o.say; if (tx) AUD[aKey(lg, tx)] = o.audio_url; }
        if (o.ex_audio_url && o.ex) AUD[aKey(lg, o.ex)] = o.ex_audio_url;
        Object.keys(o).forEach(function (k) { var x = o[k]; if (x && typeof x === "object") walk(x, lg); });
      })(V.topics[id], String(id).slice(0, 2));
    });
  }
  var AUDB = (/github\.io$/.test(location.hostname) ? "" : "https://aratacoder.github.io/lingo-app/") + "assets/audio/";
  function audioFor(text, lang) { if (!text) return null; regTopicUrls(); return AUD[aKey(lang, text)] || null; }
  function loadAudioMap(tries) {
    tries = tries || 0;
    try {
      fetch(AUDB + "manifest.json?v=" + VER + "." + Math.floor(Date.now() / 600000), { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j || !j.items) { if (tries < 2) setTimeout(function () { loadAudioMap(tries + 1); }, 4000); return; }
        var n = 0;
        Object.keys(j.items).forEach(function (k) { if (!AUD[k]) AUD[k] = AUDB + j.items[k]; n++; });
        AUD_N = n; document.body.classList.add("hasmp3");
        if (window.current === "words" && window.lbNeuralBox) window.lbNeuralBox();
      }).catch(function () { if (tries < 2) setTimeout(function () { loadAudioMap(tries + 1); }, 4000); });
    } catch (e) {}
  }
  function playUrl(url, text, lang, rate) {
    var done = false; function fb() { if (done) return; done = true; ttsSay(text, lang, rate); }
    try {
      if (CUR_AUDIO) { try { CUR_AUDIO.pause(); } catch (e) {} }
      if (SAY_OK) { try { speechSynthesis.cancel(); } catch (e) {} }
      var a = new Audio(url); CUR_AUDIO = a;
      a.playbackRate = Math.max(0.5, Math.min(1.5, (rate || 1) * (VS.rate || 1)));
      a.onerror = fb;
      var p = a.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === "NotAllowedError") return; fb(); });
    } catch (e) { fb(); }
  }
  function ttsSay(text, lang, rate) {
    if (!SAY_OK || !text) return;
    lang = lang || "es-ES";
    try {
      if (speechSynthesis.paused) speechSynthesis.resume();
      if (speechSynthesis.speaking || speechSynthesis.pending) {
        speechSynthesis.cancel();
        setTimeout(function () { try { speakNow(text, lang, rate); } catch (e) {} }, 60);
      } else speakNow(text, lang, rate);
    } catch (e) {}
  }
  function say(text, lang, rate, url) {
    if (!text) return;
    lang = lang || "es-ES";
    var u = url || audioFor(text, lang); if (u) { playUrl(u, text, lang, rate); return; }
    try { if (SAY_OK && speechSynthesis.getVoices().length && !voicesFor(lang).length) { if (window.toast) toast("🔇 " + text); return; } } catch (e) {}
    ttsSay(text, lang, rate);
  }
  window.speak = function (t, l) { say(t, l, 0.85); };
  function sayBusy() { try { if (CUR_AUDIO && !CUR_AUDIO.paused && !CUR_AUDIO.ended) return true; if (SAY_OK && (speechSynthesis.speaking || speechSynthesis.pending)) return true; } catch (e) {} return false; }
  function sayAfter(text, lang, rate) { var t0 = Date.now(), was = false; setTimeout(function tick() { var b = sayBusy(); if (b) was = true; if (b && Date.now() - t0 < 9000) { setTimeout(tick, 120); return; } setTimeout(function () { say(text, lang, rate); }, was ? 300 : 0); }, 150); }

  // ---------- Словарный трекер (Учу / Выучено) ----------
  var WKEY = "lingo_w", WMAX = 5, WD = {};
  function wv(ch) { if (!ch || ch === "-") return -1; var n = parseInt(ch, 10); return isNaN(n) ? 0 : Math.max(0, Math.min(WMAX, n)); }
  function wParse(s) { try { var o = JSON.parse(s || "{}"); return (o && typeof o === "object" && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; } }
  function wMerge(a, b) {
    var out = {};
    [a, b].forEach(function (o) {
      Object.keys(o).forEach(function (k) {
        if (typeof o[k] !== "string") return;
        var x = out[k] || "", y = o[k], n = Math.max(x.length, y.length), s = "";
        for (var i = 0; i < n; i++) { var v = Math.max(wv(x.charAt(i)), wv(y.charAt(i))); s += v < 0 ? "-" : String(v); }
        out[k] = s;
      });
    });
    return out;
  }
  function wCloudOk() { try { var tg = window.Telegram && Telegram.WebApp; return !!(tg && tg.CloudStorage && tg.isVersionAtLeast && tg.isVersionAtLeast("6.9")); } catch (e) { return false; } }
  function wSaveLocal() { try { localStorage.setItem(WKEY, JSON.stringify(WD)); } catch (e) {} }
  function wSaveCloud() {
    if (!wCloudOk()) return;
    var j = JSON.stringify(WD); if (j.length >= 4000) return;
    try { Telegram.WebApp.CloudStorage.setItem(WKEY, j, function () {}); } catch (e) {}
  }
  function wLoad() {
    try { WD = wMerge({}, wParse(localStorage.getItem(WKEY))); } catch (e) { WD = {}; }
    if (!wCloudOk()) return;
    try {
      Telegram.WebApp.CloudStorage.getItem(WKEY, function (err, val) {
        if (err || !val) return;
        WD = wMerge(WD, wParse(val)); wSaveLocal(); if (window.lbWords) window.lbWords();
      });
    } catch (e) {}
  }
  function wName(c) {
    var s = c.front || c.text || (c.tokens && c.tokens.join(" ")) || (c.audio && c.audio.text) || (c.options && c.options[c.answer]) || "";
    return s.length > 42 ? s.slice(0, 40) + "…" : s;
  }
  function wordMark(c, ok) {
    if (!c || !c.topicId || !(c.idx >= 0) || c.type === "speak") return;
    var s = WD[c.topicId] || "";
    while (s.length <= c.idx) s += "-";
    var v = wv(s.charAt(c.idx));
    if (ok) { if (v >= WMAX) return; v = v < 0 ? 1 : v + 1; }
    else { if (v >= 0) return; v = 0; }
    WD[c.topicId] = s.slice(0, c.idx) + String(v) + s.slice(c.idx + 1);
    wSaveLocal();
    if (ok && v === WMAX) {
      var nm = wName(c);
      setTimeout(function () { toast("🎓 Выучено: " + nm); }, 900);
      trk("word_learned", { topic_id: c.topicId, idx: c.idx });
    }
  }
  function wCounts() {
    var learning = 0, learned = 0;
    Object.keys(WD).forEach(function (k) { var s = WD[k] || ""; for (var i = 0; i < s.length; i++) { var v = wv(s.charAt(i)); if (v >= WMAX) learned++; else if (v >= 0) learning++; } });
    return { learning: learning, learned: learned };
  }
  window.lbWords = function () {
    var c = wCounts(), a = document.getElementById("pWLearn"), b = document.getElementById("pWDone");
    if (a) a.textContent = c.learning; if (b) b.textContent = c.learned;
  };

  // ---------- Экран «Мои слова» + темп речи ----------
  var WF = "learning";
  function hasCyr(s) { return /[а-яё]/i.test(s || ""); }
  function strip(s) { var d = document.createElement("div"); d.innerHTML = s == null ? "" : String(s); return (d.textContent || "").trim(); }
  function choiceSayText(c) {
    if (!c) return "";
    if (c.sayText) return strip(c.sayText);
    var ans = c.options ? strip(c.options[c.answer]) : "";
    if (ans && !hasCyr(ans)) return ans;
    var m = /«([^»]+)»/.exec(strip(c.q));
    if (m && m[1] && !hasCyr(m[1])) return m[1];
    return "";
  }
  function wEntry(c) {
    var t = "", r = "";
    if (c.type === "flash") { t = c.front; r = c.back; }
    else if (c.type === "listen") { t = c.audio && c.audio.text; r = "🎧 " + (c.q || ""); }
    else if (c.type === "build") { t = (c.tokens || []).join(" "); r = c.prompt; }
    else if (c.type === "speak") { t = c.text; r = c.tr; }
    else {
      var ans = c.options ? c.options[c.answer] : "", m = /«([^»]+)»/.exec(strip(c.q));
      if (ans && !hasCyr(strip(ans))) { t = ans; r = c.q; }
      else if (m && !hasCyr(m[1])) { t = m[1]; r = ans; }
      else { t = ans; r = c.q; }
    }
    return { t: strip(t), r: strip(r) };
  }
  window.lbWordFilter = function (f) { WF = f; haptic("light"); window.lbRenderWords(); };
  window.lbRenderWords = function () {
    var box = document.getElementById("wList"); if (!box) return;
    var c = wCounts(), a = document.getElementById("wcL"), b = document.getElementById("wcD");
    if (a) a.textContent = c.learning; if (b) b.textContent = c.learned;
    var tabs = document.querySelectorAll("[data-wf]");
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle("on", tabs[i].getAttribute("data-wf") === WF);
    box.innerHTML = ""; var shown = 0;
    Object.keys(WD).forEach(function (tid) {
      var tp = V.topics[tid]; if (!tp || !tp.cards) return;
      var s = WD[tid] || "", items = [];
      for (var k = 0; k < s.length; k++) {
        var v = wv(s.charAt(k)), cd = tp.cards[k];
        if (v < 0 || !cd || cd.type === "speak") continue;
        if (WF === "learning" && v >= WMAX) continue;
        if (WF === "learned" && v < WMAX) continue;
        items.push({ v: v, c: cd });
      }
      if (!items.length) return;
      var ico = window.lbIcon || function () { return ""; };
      var g = E("div", "wgrp panel");
      g.appendChild(E("div", "wgh", esc((tp.emoji || "") + " " + (tp.title || tid)) + " <span>" + (tp.track === "es" ? "испанский" : "английский") + "</span>"));
      items.sort(function (x, y) { return y.v - x.v; }).forEach(function (it) {
        var en = wEntry(it.c), done = it.v >= WMAX, row = E("div", "wrow" + (done ? " done" : ""));
        var dotsHtml = ""; for (var d = 0; d < WMAX; d++) dotsHtml += '<i class="' + (d < it.v ? "on" : "") + '"></i>';
        row.innerHTML = '<div class="wtx"><b>' + esc(en.t) + "</b><small>" + esc(en.r) + '</small></div><div class="wdots">' + (done ? '<span class="wdone-ic">' + ico("check") + "</span>" : dotsHtml) + "</div>";
        if (en.t && !hasCyr(en.t)) {
          var sb = E("button", "v3sb sayb", ico("volume")), lang = DEF_LANG[tp.track];
          sb.type = "button"; sb.setAttribute("aria-label", "Озвучить");
          sb.onclick = function () { haptic("light"); say(en.t, lang, 0.9); };
          row.appendChild(sb);
        }
        g.appendChild(row); shown++;
      });
      box.appendChild(g);
    });
    if (!shown) box.appendChild(E("div", "wempty panel", WF === "learned" ? "Пока пусто. Ответь верно 5 раз на слово — и оно переедет сюда." : "Пройди любой раунд — слова из него появятся здесь."));
    renderVoiceBox();
  };
  var SAMPLE = { es: "Hola, ¿qué tal? Me alegro mucho de verte.", en: "Hi! Nice to meet you. How's your day going?" };
  function renderVoiceBox() {
    var vb = document.getElementById("voiceBox"); if (!vb) return;
    var r0 = VS.rate || 1, ico = window.lbIcon || function () { return ""; };
    var activeLang = (window.lbLang && window.lbLang()) || V.track || "es";
    vb.innerHTML = '<div class="vrow"><span class="vrow-lbl">' + ico("slow") + '<span>Темп речи</span></span><div class="vrate">' +
      [[0.8, "медленно"], [1, "норм"], [1.15, "быстро"]].map(function (x) {
        return '<button type="button" data-vr="' + x[0] + '" class="' + (Math.abs(r0 - x[0]) < 0.01 ? "on" : "") + '">' + x[1] + "</button>";
      }).join("") + "</div></div>";
    Array.prototype.forEach.call(vb.querySelectorAll("[data-vr]"), function (b) {
      b.onclick = function () {
        VS.rate = parseFloat(b.getAttribute("data-vr")); vsSave(); renderVoiceBox();
        say(SAMPLE[activeLang] || SAMPLE.es, DEF_LANG[activeLang] || "es-ES", 1);
      };
    });
  }

  // ---------- Поделиться с другом ----------
  function shareDefault() {
    var xp = window.LB_LAST_XP || 0, app = "https://t.me/LingoBrainBOT";
    var text = "Мой раунд в Lingo Brain: " + xp + " XP! Попробуй обогнать меня 🧠";
    var url = "https://t.me/share/url?url=" + encodeURIComponent(app) + "&text=" + encodeURIComponent(text);
    haptic("medium"); trk("share_clicked", { xp: xp, track: (window.LAST && LAST.lang) || null });
    var tg = window.Telegram && Telegram.WebApp;
    try { if (tg && tg.initData && tg.openTelegramLink) { tg.openTelegramLink(url); return; } } catch (e) {}
    try { if (navigator.share) { navigator.share({ text: text, url: app }).catch(function () {}); return; } } catch (e) {}
    try { if (navigator.clipboard) navigator.clipboard.writeText(text + " " + app); toast("Текст скопирован"); } catch (e) {}
    try { window.open(url, "_blank"); } catch (e) {}
  }
  window.shareResult = function () { LB.run("share", shareDefault); };

  window.__v3.say = say; window.__v3.wordMark = wordMark; window.__v3.wCounts = wCounts; window.__v3.WD = function () { return WD; }; window.__v3.wMerge = wMerge; window.__v3.startRun = startRun; window.__v3.aKey = aKey; window.__v3.audioFor = audioFor; window.__v3.audioInfo = function () { return { count: AUD_N }; }; window.__v3.setNeural = function (on) { VS.neural = !!on; vsSave(); }; loadAudioMap(); window.__v3.wEntry = wEntry; window.__v3.voicesFor = voicesFor; window.__v3.pickVoice = pickVoice; window.__v3.VS = function () { return VS; };

  // ---------- Разметка экранов v8.0 ----------
  var ICO = window.lbIcon || function () { return ""; };
  function section(id, html) { var s = E("section", "screen", html); s.id = "scr_" + id; $("sheet").parentNode.insertBefore(s, $("sheet")); return s; }
  section("catalog", '<div class="header"><button type="button" class="iconbtn" onclick="show(\'home\')" aria-label="Назад">' + ICO("back") + '</button><h1>Все темы</h1></div><div class="v3seg"><button type="button" data-t="es">🇪🇸 Испанский</button><button type="button" data-t="en">🇬🇧 Английский</button></div><div class="v3flt" id="v3flt"><button type="button" data-f="all" class="on">Все</button><button type="button" data-f="open">Доступные</button><button type="button" data-f="done">Пройдены</button></div><div id="v3cat"></div>');
  section("topic", '<div class="header"><button type="button" class="iconbtn" onclick="show(\'catalog\')" aria-label="Назад">' + ICO("back") + '</button><h1 id="v3tTitle"></h1></div><div id="v3topic"></div>');
  section("cheat", '<div class="header"><button type="button" class="iconbtn" id="v3cBack" aria-label="Назад">' + ICO("back") + '</button><h1>Шпаргалка · 30 сек</h1></div><div class="v3bar"><i id="v3cBar"></i></div><div id="v3cheat"></div>');
  section("play", '<div class="qtop"><button type="button" class="iconbtn" onclick="goBack()" aria-label="Закрыть">' + ICO("close") + '</button><div class="dots center big" id="v3dots"></div><div class="v3timer" id="v3timer">' + ICO("bolt") + '</div></div><div id="v3body"></div>');
  section("scen", '<div class="qtop"><button type="button" class="iconbtn" onclick="goBack()" aria-label="Закрыть">' + ICO("close") + '</button><div class="v3stitle" id="v3sTitle"></div><div class="v3timer" id="v3sPts">0</div></div><div class="v3chat" id="v3chat"></div><div id="v3choices"></div>');
  var modal = E("div", "v3modal", '<div class="v3box" id="v3box" role="dialog" aria-modal="true"></div>'); modal.id = "v3modal"; document.body.appendChild(modal);
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("show"); });

  var quick = document.querySelector(".quick");
  var row = E("div", "v3row", '<button type="button" class="v3b low" id="v3low">Нет сил<small>45 сек</small></button><button type="button" class="v3b sur" id="v3sur">Сюрприз<small>+5 XP</small></button><button type="button" class="v3b cat" id="v3catBtn">Все темы<small id="v3catN">94</small></button>');
  quick.parentNode.insertBefore(row, quick.nextSibling);
  var chips = document.querySelector("#scr_home .chips");
  var fz = E("div", "chip", '<span id="v3fzN">0</span>'); fz.onclick = function () { show("profile"); }; chips.insertBefore(fz, chips.firstChild);
  var nav = document.querySelector(".nav");
  var nb = E("button", null, '<span class="i"></span><span>Темы</span>'); nb.type = "button"; nb.setAttribute("data-go", "catalog"); nb.onclick = function () { show("catalog"); };
  nav.insertBefore(nb, nav.lastElementChild);
  var setGroup = $("profSettingsGroup") || $("scr_profile");
  var fzCard = E("div", "v5prof-item v3fz-row", '<div class="v3fz"><span class="e">' + ICO("snow") + '</span><div class="v3fz-txt"><b>Заморозка серии · <span id="v3fzP">0</span>/2</b><p id="v3fzSub">Автоматически спасает серию при пропуске дня</p></div><button type="button" class="v3fz-btn" id="v3fzBuy">50 XP</button></div>');
  setGroup.appendChild(fzCard);

  $("v3low").onclick = function () { lowEnergy(); };
  $("v3sur").onclick = function () { surprise(); };
  $("v3catBtn").onclick = function () { show("catalog"); };
  $("v3fzBuy").onclick = function () { buyFreeze(); };
  Array.prototype.forEach.call(document.querySelectorAll(".v3seg button"), function (b) { b.onclick = function () { V.track = b.getAttribute("data-t"); haptic("select"); renderCatalog(); }; });
  Array.prototype.forEach.call(document.querySelectorAll("#v3flt button"), function (b) { b.onclick = function () { CAT_FILTER = b.getAttribute("data-f"); haptic("light"); renderCatalog(); }; });

  // ---------- Заморозка серии ----------
  function hasFreeFreezes() { return !!(window.LB && LB.hasPerk && LB.hasPerk("freeFreezes")); }
  function fzCost() { return hasFreeFreezes() ? 0 : ((V.cfg && V.cfg.streakFreeze && V.cfg.streakFreeze.costXp) || 50); }
  function fzMax() { var baseMax = (V.cfg && V.cfg.streakFreeze && V.cfg.streakFreeze.maxStored) || 2; return hasFreeFreezes() ? Math.max(3, baseMax) : baseMax; }
  function daysBetween(a, b) { var x = new Date(a + "T12:00:00"), y = new Date(b + "T12:00:00"); return Math.round((y - x) / 86400000); }
  function applyFreeze() {
    if (!S.lastDay || !S.streak) return;
    var gap = daysBetween(S.lastDay, dayStr()), missed = gap - 1;
    if (missed < 1 || (S.freezes || 0) < missed) return;
    S.freezes -= missed; S.lastDay = yesterday(); save();
    setTimeout(function () { toast((V.cfg && V.cfg.streakFreeze && V.cfg.streakFreeze.message) || "Серия заморожена"); }, 400);
  }
  function buyFreeze() {
    var c = fzCost();
    if ((S.freezes || 0) >= fzMax()) { toast("Уже максимум заморозок"); return; }
    if (c > 0 && S.xp < c) { toast("Нужно ещё " + (c - S.xp) + " XP"); haptic("warning"); return; }
    if (c > 0) S.xp -= c;
    S.freezes = (S.freezes || 0) + 1; save(); haptic("success");
    toast(c === 0 ? "Щит серии пополнен бесплатно (Lingo Plus)" : "Заморозка добавлена в запас");
    if (c > 0 && $("pXp")) $("pXp").textContent = S.xp;
    renderFreeze();
  }
  function renderFreeze() {
    var n = S.freezes || 0, c = fzCost(), mx = fzMax(), plus = hasFreeFreezes();
    if ($("v3fzN")) $("v3fzN").textContent = n;
    if ($("v3fzP")) {
      $("v3fzP").textContent = n;
      $("v3fzP").parentNode.lastChild.textContent = "/" + mx;
    }
    var sub = $("v3fzSub");
    if (sub) sub.textContent = plus ? "Щит серии Lingo Plus: до " + mx + " шт., бесплатное пополнение" : "Автоматически спасает серию при пропуске дня";
    var b = $("v3fzBuy");
    if (b) {
      b.textContent = n >= mx ? "Полный" : (c === 0 ? "Пополнить · 0 XP" : "Купить · " + c + " XP");
      b.disabled = (n >= mx || (c > 0 && S.xp < c));
    }
  }

  // ---------- Хуки поверх базовых экранов ----------
  var _again = window.again, _start = window.start;
  LB.on("show", function (n) {
    if (n === "play" || n === "scen" || n === "cheat") document.body.classList.add("focus");
    if (n === "catalog") renderCatalog();
    if (n === "profile") renderFreeze();
    if (n !== "play") stopTimer();
    if (n !== "cheat") stopCheat();
  });
  LB.on("premium", function () {
    renderFreeze();
    if (current === "catalog") renderCatalog();
  });
  LB.handle("back", function () {
    if (current === "play" || current === "scen") { if (window.speechSynthesis) speechSynthesis.cancel(); toast("Пауза — это ок 💛"); if (V.run && V.run.topicId) openTopic(V.run.topicId); else show("home"); return true; }
    if (current === "cheat") { openTopic(V.cheatId); return true; }
    if (current === "topic") { show("catalog"); return true; }
    if (current === "catalog") { show("home"); return true; }
    return false;
  });
  LB.on("home", function () { applyFreeze(); $("streak").textContent = currentStreak(); $("xp").textContent = S.xp; renderFreeze(); });
  window.again = function () { if (V.lastRun && LAST.topic === V.lastRun.key) V.lastRun.fn(); else _again(); };
  window.start = function (l, k) { if (k && String(k).indexOf(".") > 0) return openTopic(k); return _start(l, k); };

  window.__v3.openTopic = openTopic; window.__v3.renderCatalog = renderCatalog; window.__v3.lowEnergy = lowEnergy; window.__v3.surprise = surprise; window.__v3.openCheat = openCheat; window.__v3.runTopicCards = runTopicCards; window.__v3.prep = prep; window.__v3.isPassed = isPassed; window.__v3.setTrack = setTrack; window.__v3.markFeat = markFeat; window.__v3.shareTopic = shareTopic; window.__v3.handleTopicDeepLink = handleTopicDeepLink;

  // ---------- Каталог ----------
  function renderCatalog() {
    Array.prototype.forEach.call(document.querySelectorAll(".v3seg button"), function (b) { b.classList.toggle("on", b.getAttribute("data-t") === V.track); });
    Array.prototype.forEach.call(document.querySelectorAll("#v3flt button"), function (b) { b.classList.toggle("on", b.getAttribute("data-f") === CAT_FILTER); });
    setTrack(V.track);
    var box = $("v3cat"); box.innerHTML = "";
    if (!V.cat) {
      box.appendChild(E("div", "panel v3center", V.failed ? '<p style="margin-bottom:12px">Не получилось загрузить темы. Проверь интернет.</p><button type="button" class="btn" id="v3retry">Ещё раз</button>' : "<p>Загружаю темы…</p>"));
      if ($("v3retry")) $("v3retry").onclick = function () { V.failed = false; renderCatalog(); loadAll().then(function () { if (current === "catalog") renderCatalog(); }); };
      return;
    }
    var t = V.cat.tracks.filter(function (x) { return x.id === V.track; })[0];
    if (V.offline) box.appendChild(E("div", "v3off", ICO("wifiOff") + "<span>Нет интернета — показываю сохранённые темы. Прогресс сохраняется на телефоне.</span>"));
    var all = 0, rd = 0, passedAll = 0;
    t.blocks.forEach(function (b) { b.topics.forEach(function (tp) { all++; if (tp.status === "ready") rd++; if (isPassed(tp.id)) passedAll++; }); });
    var pct = Math.round((passedAll / Math.max(1, rd)) * 100);
    box.appendChild(E("div", "v3csum",
      '<div class="v3csum-t"><span>' + esc(t.subtitle) + "</span><b>" + passedAll + " / " + rd + "</b></div>" +
      '<div class="v3csum-bar"><i style="width:' + pct + '%"></i></div>'
    ));
    var shownAny = 0;
    t.blocks.slice().sort(function (a, b) { return a.order - b.order; }).forEach(function (b) {
      var nextId = null, bDone = 0;
      b.topics.forEach(function (x) {
        if (isPassed(x.id)) bDone++;
        if (!nextId && x.status === "ready" && V.topics[x.id] && !isPassed(x.id)) nextId = x.id;
      });
      var rows = [];
      b.topics.forEach(function (tp) {
        var has = !!(tp.status === "ready" && V.topics[tp.id]), open = has && isOpen(tp.id), done = has && isPassed(tp.id), pv = has && !open ? prevOf(tp.id) : null;
        if (CAT_FILTER === "open" && (!open || done)) return;
        if (CAT_FILTER === "done" && !done) return;
        var cls = open ? (done ? "done" : "ready") : (has ? "locked" : "planned");
        if (open && V.fresh === tp.id) cls += " fresh";
        if (open && tp.id === nextId) cls += " next";
        var st = open ? (done ? ICO("check") : ICO("play")) : (has ? ICO("lock") : ICO("slow"));
        var subLine = pv ? "<small>Откроется после «" + esc(pv.title) + "» от 60%</small>" : (open && tp.id === nextId ? '<small class="next-lbl">Следующая по порядку</small>' : "");
        var lvCls = "lv lv-" + String(tp.level || "a0").toLowerCase().replace(/[^a-z0-9]+/g, "");
        var r = E("div", "v3t " + cls, '<span class="em">' + tp.emoji + '</span><span class="tt">' + esc(tp.title) + subLine + '</span><span class="' + lvCls + '">' + esc(tp.level) + '</span><span class="st" aria-hidden="true">' + st + "</span>");
        r.onclick = function () { if (open) { haptic("medium"); V.fresh = null; openTopic(tp.id); } else if (has) { haptic("warning"); toast("Откроется после «" + (pv ? pv.title : "предыдущей темы") + "» от 60% · или сразу с Lingo Plus"); } else { haptic("soft"); toast("Тема в работе"); } };
        rows.push(r);
      });
      if (!rows.length) return;
      shownAny += rows.length;
      var bl = E("div", "v3block", '<div class="v3bh"><b>' + esc(b.title) + "</b><span>" + bDone + "/" + b.topics.length + " · " + esc(b.levelRange) + "</span></div>");
      var list = E("div", "v3blist panel");
      rows.forEach(function (r) { list.appendChild(r); });
      bl.appendChild(list);
      box.appendChild(bl);
    });
    if (!shownAny) {
      box.appendChild(E("div", "wempty panel", CAT_FILTER === "done" ? "Пока нет пройденных тем в этом языке — выбери первую во вкладке «Доступные»." : "Все открытые темы в этом треке пройдены."));
    }
    if (!(window.LB && LB.hasPerk && LB.hasPerk("unlockAll")) && CAT_FILTER !== "done") {
      var hint = E("button", "v3plus-hint",
        '<span class="e" aria-hidden="true">' + ICO("crown") + '</span>' +
        '<span class="tx"><b>Нужна конкретная тема прямо сейчас? </b><small>Lingo Plus открывает все ' + rd + ' тем без ожидания</small></span>' +
        '<span class="go" aria-hidden="true">' + ICO("chevron") + "</span>");
      hint.type = "button";
      hint.onclick = function () {
        haptic("light");
        if (window.lbOpenPlus) window.lbOpenPlus("Открой все 94 темы сразу — без ожидания цепочки");
        else show("profile");
      };
      box.appendChild(hint);
    }
  }

  // ---------- Поделиться темой и диплинк ----------
  function shareTopic(id) {
    var t = V.topics[id], title = (t && t.title) || id;
    var link = "https://t.me/LingoBrainBOT?start=topic_" + encodeURIComponent(id);
    var text = "Зацени тему «" + title + "» в Lingo Brain — 2 минуты и готово 🧠";
    var url = "https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent(text);
    haptic("medium");
    trk("topic_shared", { topic_id: id, track: (t && t.track) || null });
    var tw = window.Telegram && Telegram.WebApp;
    try { if (tw && tw.initData && tw.openTelegramLink) { tw.openTelegramLink(url); return; } } catch (e) {}
    try { if (navigator.share) { navigator.share({ text: text, url: link }).catch(function () {}); return; } } catch (e) {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () { toast("Ссылка на тему скопирована"); }).catch(function () { toast("Ссылка скопирована"); });
        return;
      }
    } catch (e) {}
    try { window.open(url, "_blank"); } catch (e) {}
    toast("Ссылка на тему готова");
  }

  var deepLinkHandled = false;
  function handleTopicDeepLink() {
    if (deepLinkHandled || $("lbonb")) return;
    var tid = null;
    try {
      var qp = new URLSearchParams(location.search).get("topic");
      var qm = qp ? /^(?:topic_)?([a-z]{2}\.[a-z0-9_]+\.[a-z0-9_]+)$/.exec(String(qp).trim()) : null;
      if (qm) tid = qm[1];
    } catch (e) {}
    if (!tid) {
      try {
        var sp = (window.Telegram && Telegram.WebApp && Telegram.WebApp.initDataUnsafe && Telegram.WebApp.initDataUnsafe.start_param) || "";
        var sm = /^topic_([a-z]{2}\.[a-z0-9_]+\.[a-z0-9_]+)$/.exec(String(sp).trim());
        if (sm) tid = sm[1];
      } catch (e) {}
    }
    if (!tid || !V.topics[tid]) return;
    deepLinkHandled = true;
    var tp = V.topics[tid];
    if (isOpen(tid)) {
      openTopic(tid);
    } else {
      V.track = tp.track || V.track;
      setTrack(V.track);
      show("catalog");
      toast("Тема «" + tp.title + "» — открой по цепочке или сразу с Lingo Plus");
    }
  }

  // ---------- Экран темы ----------
  function openTopic(id) {
    if (V.cat && V.topics[id] && !isOpen(id)) { haptic("warning"); toast("Тема закрыта — пройди предыдущую от 60%"); return; }
    var t = V.topics[id]; if (!t) { toast("Скоро!"); return; }
    V.track = t.track; setTrack(t.track); LAST = { lang: t.track, topic: id }; trk("topic_selected", { topic_id: id, track: t.track, level: t.level || null });
    $("v3tTitle").textContent = t.title;
    var box = $("v3topic"); box.innerHTML = "";
    var doneBadge = isPassed(id) ? '<span class="v3done-pill">' + ICO("check") + "<span>Пройдено</span></span>" : "";
    box.appendChild(E("div", "v3hero panel", '<div class="em">' + t.emoji + "</div>" + doneBadge + "<h2>" + esc(t.title) + "</h2><p>Уровень " + esc(t.level) + " · " + t.cards.length + " карточек · " + (t.scenarios || []).length + " сценарий</p>"));
    var acts = E("div", "v3acts panel");
    function act(icName, title, sub, fn, primary) {
      var b = E("button", "v3act" + (primary ? " primary" : ""), '<span class="e">' + ICO(icName) + '</span><span class="act-bd"><b>' + title + "</b><small>" + sub + '</small></span><span class="go">' + ICO("chevron") + "</span>");
      b.type = "button"; b.onclick = fn; acts.appendChild(b);
    }
    act("cards", "Раунд · 2 мин", "5 карточек: выбор, слух, конструктор, речь", function () { runTopicCards(id, "normal"); }, true);
    if (t.cheatsheet && t.cheatsheet.length) act("bolt", "Шпаргалка за 30 сек", t.cheatsheet.length + " ключевых слов с озвучкой", function () { openCheat(id); }, false);
    (t.scenarios || []).forEach(function (s) { act("chat", "Сценарий: " + esc(s.title), "Живой диалог с выбором реплик", function () { runScenario(id, s.id); }, false); });
    act("rocket", "Гиперфокус", "Все " + t.cards.length + " карточек · XP ×1.5", function () { runTopicCards(id, "boost"); }, false);
    act("share", "Поделиться темой", "Отправить другу ссылку на эту тему", function () { shareTopic(id); }, false);
    box.appendChild(acts);
    show("topic"); haptic("light");
  }

  // ---------- Шпаргалка ----------
  var cheatT = null;
  function stopCheat() { if (cheatT) { cancelAnimationFrame(cheatT); cheatT = null; } }
  function openCheat(id) {
    var t = V.topics[id]; V.cheatId = id;
    var lang = DEF_LANG[t.track], box = $("v3cheat"); box.innerHTML = "";
    var list = E("div", "v3cslist panel");
    t.cheatsheet.forEach(function (c) {
      var r = E("div", "v3cs", '<div class="w"><b></b><div class="tr"></div>' + (c.ex ? '<div class="ex"><span></span><button type="button" class="v3sb sayb x" aria-label="Озвучить пример">' + ICO("volume") + "</button></div>" : "") + '</div><button type="button" class="v3sb sayb t" aria-label="Озвучить слово">' + ICO("volume") + "</button>");
      r.querySelector("b").textContent = c.term; r.querySelector(".tr").textContent = c.tr; if (c.ex) r.querySelector(".ex span").textContent = c.ex;
      r.querySelector(".v3sb.t").onclick = function (e) { e.stopPropagation(); haptic("light"); say(c.term, lang, 0.9); };
      if (c.ex) r.querySelector(".v3sb.x").onclick = function (e) { e.stopPropagation(); haptic("light"); say(c.ex, lang, 0.9); };
      r.onclick = function () { haptic("light"); say(c.ex && r.classList.contains("heard") ? c.ex : c.term, lang, 0.9); r.classList.add("heard"); };
      list.appendChild(r);
    });
    box.appendChild(list);
    var go = E("button", "btn", "Закрепить карточками"); go.type = "button"; go.style.marginTop = "12px"; go.onclick = function () { runTopicCards(id, "normal"); }; box.appendChild(go);
    $("v3cBack").onclick = function () { openTopic(id); };
    var bar = $("v3cBar"), t0 = 0, DUR = 30000; bar.style.transition = "none"; bar.style.width = "100%"; bar.style.transform = "scaleX(1)";
    show("cheat");
    stopCheat();
    var tick = function (now) { if (!t0) t0 = now; var k = Math.max(0, 1 - (now - t0) / DUR); bar.style.transform = "scaleX(" + k.toFixed(4) + ")"; if (k > 0) cheatT = requestAnimationFrame(tick); else { cheatT = null; haptic("success"); toast("30 сек прошло — закрепим на карточках"); } };
    cheatT = requestAnimationFrame(tick);
  }

  // ---------- Карточки ----------
  function fromLegacy(l, c) { return { type: "choice", q: c.q, options: c.o, answer: c.a, explain: c.tip, sayText: c.say, lang: DATA[l].tts, track: l }; }
  function prep(t, c) { var x = {}; for (var k in c) x[k] = c[k]; x.track = t.track; x.topicId = t.id; x.idx = t.cards.indexOf(c); x.lang = c.lang || (c.audio && c.audio.lang) || DEF_LANG[t.track]; return x; }
  function runTopicCards(id, mode) {
    var t = V.topics[id], m = (V.cfg && V.cfg.energyModes && V.cfg.energyModes[mode]) || { cards: 5, cardEnergy: ["low", "normal"], xpMultiplier: 1 };
    var pool = t.cards.filter(function (c) { return m.cardEnergy.indexOf(c.energy || "normal") >= 0; });
    if (mode === "boost") pool = t.cards.slice();
    var cards = (mode === "boost" ? pool : shuffle(pool.slice()).slice(0, m.cards)).map(function (c) { return prep(t, c); });
    LAST = { lang: t.track, topic: id };
    V.lastRun = { key: id, mode: mode, fn: function () { runTopicCards(id, mode); } };
    startRun({ cards: cards, topicId: id, mode: mode, mult: m.xpMultiplier || 1, seconds: 0, title: t.title });
  }
  function lowEnergy() {
    var m = (V.cfg && V.cfg.energyModes && V.cfg.energyModes.low) || { seconds: 45, cards: 3 };
    var pool = [];
    var LL = window.lbLang ? window.lbLang() : null;
    Object.keys(V.topics).forEach(function (id) { var t = V.topics[id]; if (LL && t.track !== LL) return; t.cards.forEach(function (c) { if (c.energy === "low") pool.push(prep(t, c)); }); });
    ["es", "en"].forEach(function (l) { if (LL && l !== LL) return; Object.keys(DATA[l].topics).forEach(function (k) { var tp = DATA[l].topics[k]; if (!tp.speak) tp.cards.forEach(function (c) { pool.push(fromLegacy(l, c)); }); }); });
    var cards = shuffle(pool).slice(0, m.cards || 3);
    LAST = { lang: cards[0] ? cards[0].track : "es", topic: "low" };
    V.lastRun = { key: "low", mode: "low", fn: lowEnergy }; trk("energy_mode_used", { track: LAST.lang, cards: cards.length });
    toast("Мини-раунд: 3 лёгкие карточки — и серия цела");
    startRun({ cards: cards, topicId: null, mode: "low", mult: 1, seconds: m.seconds || 45, title: "Нет сил" });
  }

  var timerT = null;
  function stopTimer() { if (timerT) { clearInterval(timerT); timerT = null; } }
  window.lbSpark = function (anchorEl) {
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var x = window.innerWidth / 2, y = window.innerHeight * 0.35;
      if (anchorEl && anchorEl.getBoundingClientRect) {
        var rc = anchorEl.getBoundingClientRect();
        if (rc.width > 0 || rc.height > 0) {
          x = rc.left + rc.width / 2;
          y = rc.top + rc.height / 2;
        }
      }
      var wrap = document.createElement("div");
      wrap.className = "spark-wrap";
      wrap.setAttribute("aria-hidden", "true");
      wrap.style.left = Math.round(x) + "px";
      wrap.style.top = Math.round(y) + "px";
      var colors = ["#FF8A2B", "#FF5C93", "#2DD4BF", "#FFD166", "#38BDF8", "#A78BFA", "#12B886", "#FB7185"];
      for (var i = 0; i < 8; i++) {
        var ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.35;
        var dist = 28 + Math.random() * 26;
        var dot = document.createElement("span");
        dot.className = "spark-dot";
        dot.style.setProperty("--dx", Math.round(Math.cos(ang) * dist) + "px");
        dot.style.setProperty("--dy", Math.round(Math.sin(ang) * dist) + "px");
        var col = colors[i % colors.length];
        dot.style.setProperty("--c", col);
        dot.style.setProperty("--sc", col);
        wrap.appendChild(dot);
      }
      document.body.appendChild(wrap);
      setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 600);
    } catch (e) {}
  };
  function popXp(pts, boosted) {
    var n = Number(pts) || 0;
    if (n <= 0) return;
    var qtop = document.querySelector("#scr_play .qtop");
    if (!qtop) return;
    var el = E("span", "xp-pop" + (boosted ? " plus" : ""), "+" + n + " XP" + (boosted ? " ⚡" : ""));
    el.setAttribute("aria-hidden", "true");
    qtop.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 850);
  }
  function setComboBadge(n) {
    var qtop = document.querySelector("#scr_play .qtop");
    if (!qtop) return;
    var old = qtop.querySelector(".v3combo");
    if (old) old.remove();
    if (!(n >= 2)) return;
    var b = E("span", "v3combo", "x" + n);
    b.setAttribute("aria-hidden", "true");
    var tm = $("v3timer");
    if (tm && tm.parentNode === qtop) qtop.insertBefore(b, tm);
    else qtop.appendChild(b);
  }
  function startRun(r) {
    r.pos = 0; r.score = 0; r.xp = 0; r.combo = 0; r.mistakes = []; r.review = false; r.hadReview = false; r.fixed = 0; r.mainN = r.cards.length; V.run = r;
    stopTimer();
    setComboBadge(0);
    var tm = $("v3timer");
    if (r.seconds) {
      r.left = r.seconds; tm.textContent = r.left; tm.style.color = "var(--ok)";
      timerT = setInterval(function () { r.left--; tm.textContent = Math.max(0, r.left); if (r.left <= 10) tm.style.color = "var(--es)"; if (r.left <= 0) { stopTimer(); toast("Время вышло — ты молодец"); endMain(); } }, 1000);
    } else {
      tm.innerHTML = r.mode === "boost" ? ICO("rocket") : ICO("bolt");
      tm.style.color = "var(--acc)";
    }
    show("play"); haptic("medium"); renderStep();
  }
  function finishRun() {
    var r = V.run; stopTimer(); if (window.speechSynthesis) speechSynthesis.cancel(); wSaveCloud();
    if (r.mode === "low") markFeat("low");
    if (r.mode === "boost") markFeat("boost");
    checkNightFeat();
    save();
    var n = Math.max(1, r.mainN || r.cards.length);
    var un = (r.topicId && V.topics[r.topicId]) ? checkUnlock(r.topicId, r.score / n) : null;
    complete(r.score, n, Math.round(r.xp * (r.mult || 1)));
    if (r.hadReview) { try { $("resTitle").textContent = "Идеально!"; $("resEmoji").textContent = "⚡"; $("resSub").textContent = "Сразу верно " + r.score + " из " + n + " · ошибки исправлены: " + r.fixed + "."; } catch (e) {} }
    if (un) {
      if (window.LB && LB.emit) LB.emit("unlock", un);
      setTimeout(function () { haptic("success"); toast("Открыта новая тема: " + un.title); }, 1600);
    } else if (V.nextHint) { var nh = V.nextHint; V.nextHint = null; setTimeout(function () { toast("Дальше по порядку: " + nh.title); }, 1600); }
    renderFreeze();
  }
  function endMain() {
    var r = V.run; if (!r) return;
    stopTimer();
    if (r.mistakes && r.mistakes.length) {
      r.review = true; r.hadReview = true; r.cards = r.mistakes; r.mistakes = []; r.pos = 0;
      var tm = $("v3timer"); if (tm) { tm.innerHTML = ICO("refresh"); tm.style.color = "var(--es)"; }
      haptic("medium"); toast("Работа над ошибками — закрепи результат");
      try { trk("mistake_review", { n: r.cards.length }); } catch (e) {}
      renderStep();
    } else finishRun();
  }
  function nextStep() { var r = V.run; haptic("light"); r.pos++; if (r.pos >= r.cards.length) endMain(); else renderStep(); }
  function stepProgress(done, total, cur) {
    var h = "";
    for (var i = 0; i < total; i++) h += '<span class="seg-step' + (i < done ? " on" : (cur && i === done ? " cur" : "")) + '"></span>';
    return h;
  }
  function feedback(ok, title, tip, sayIt) {
    var r = V.run, body = $("v3body");
    var fb = E("div", "v3fb " + (ok ? "ok" : "bad"), "<h3></h3>" + (tip ? "<p></p>" : "") + '<div class="v3row2">' + (sayIt ? '<button type="button" class="btn ghost sayb" aria-label="Озвучить" style="flex:0 0 56px;margin:0">' + ICO("volume") + "</button>" : "") + '<button type="button" class="btn ' + (ok ? "ok" : "err") + '"></button></div>');
    fb.querySelector("h3").innerHTML = title; if (tip) fb.querySelector("p").innerHTML = tip;
    var btns = fb.querySelectorAll("button"), nx = btns[btns.length - 1];
    nx.textContent = r.pos + 1 >= r.cards.length ? (r.mistakes && r.mistakes.length ? "Работа над ошибками" : "Итог раунда") : "Дальше"; nx.onclick = nextStep;
    if (sayIt) btns[0].onclick = sayIt;
    body.appendChild(fb);
    $("v3dots").innerHTML = stepProgress(r.pos + 1, r.cards.length, false);
    setTimeout(function () { fb.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 50);
  }
  function grade(ok, pts) {
    try { if (window.lbOnGrade) window.lbOnGrade(V.run && V.run.cards && V.run.cards[V.run.pos], ok, V.run); } catch (e) {}
    try { wordMark(V.run && V.run.cards && V.run.cards[V.run.pos], ok); } catch (e) {}
    var r = V.run, cur = r.cards && r.cards[r.pos];
    var hasBoost = !!(window.LB && LB.hasPerk && LB.hasPerk("xpBoost"));
    if (!ok && r.mistakes && cur && r.mistakes.indexOf(cur) < 0) r.mistakes.push(cur);
    if (ok && r.review) {
      var rBase = Math.round(cfgXp("correct", 10) / 2);
      var rGain = hasBoost ? Math.round(rBase * 1.25) : rBase;
      r.fixed++; r.combo++; r.xp += rGain;
      popXp(rGain, hasBoost); setComboBadge(r.combo); haptic("success");
      var rAnchor = document.querySelector("#v3body .opt.ok") || document.querySelector("#v3body .qcard");
      if (window.lbSpark) window.lbSpark(rAnchor);
      if (r.combo >= 2 && window.LB && LB.emit) LB.emit("combo", r.combo);
      if (window.LB && LB.emit) LB.emit("answer", { ok: true, run: r });
      return;
    }
    if (ok) {
      var basePts = pts || cfgXp("correct", 10);
      var awarded = hasBoost ? Math.round(basePts * 1.25) : basePts;
      r.score++; r.combo++; r.xp += awarded;
      popXp(awarded, hasBoost); setComboBadge(r.combo); haptic("success");
      var anchor = document.querySelector("#v3body .opt.ok") || document.querySelector("#v3body .qcard");
      if (window.lbSpark) window.lbSpark(anchor);
      if (r.combo >= 2 && window.LB && LB.emit) LB.emit("combo", r.combo);
      if (r.combo >= 3) toast("Комбо x" + r.combo + "!");
    } else {
      r.combo = 0; r.xp += cfgXp("wrongButTried", 3);
      setComboBadge(0); haptic("error");
    }
    if (window.LB && LB.emit) LB.emit("answer", { ok: !!ok, run: r });
  }
  function options(c, onDone) {
    var wrap = E("div"), locked = false;
    shuffle(c.options.map(function (_, i) { return i; })).forEach(function (i, n) {
      var b = E("button", "opt", '<span class="k">' + LETTERS.charAt(n) + "</span><span></span>"); b.type = "button"; b.lastChild.textContent = c.options[i]; b.setAttribute("data-i", i);
      b.onclick = function () {
        if (locked) return; locked = true;
        var ok = i === c.answer;
        Array.prototype.forEach.call(wrap.children, function (x) { var xi = +x.getAttribute("data-i"); x.classList.add(xi === c.answer ? "ok" : (x === b ? "bad" : "dim")); });
        onDone(ok);
      };
      wrap.appendChild(b);
    });
    return wrap;
  }
  function renderStep() {
    var r = V.run, c = r.cards[r.pos], body = $("v3body");
    if (!c) { finishRun(); return; }
    setTrack(c.track); body.innerHTML = "";
    if (window.LB && LB.emit) LB.emit("step", r);
    $("v3dots").innerHTML = stepProgress(r.pos, r.cards.length, true);
    var card = E("div", "qcard panel" + (r.review ? " is-review" : "")); body.appendChild(card);
    var label = { choice: "Выбор", flash: "Карточка", listen: "На слух", build: "Конструктор", speak: "Вслух" }[c.type] || "";
    card.appendChild(E("div", "qlabel", r.review ? '<span class="qmode rev">Ошибки</span><span class="qtop-t">' + label + "</span>" : '<span class="qmode">' + label + '</span><span class="qtop-t">' + esc(r.title) + "</span>"));

    if (c.type === "choice") {
      card.appendChild(E("div", "qtext", c.q));
      var phraseToSay = choiceSayText(c);
      body.appendChild(options(c, function (ok) {
        grade(ok);
        var right = esc(c.options[c.answer]);
        feedback(ok, ok ? pick(PRAISE) : "Почти! Правильно: <b>" + right + "</b>", c.explain || "", phraseToSay ? function () { say(phraseToSay, c.lang, 0.95); } : null);
      }));
    } else if (c.type === "listen") {
      var a = c.audio, rate = a.rate || 1;
      card.appendChild(E("div", "v3center", '<div class="v3acc-meta">' + (ACCENT[a.lang] || a.lang) + " · темп " + rate + "</div>"));
      var pb = E("button", "v3play sayb", ICO("volume")); pb.type = "button"; pb.setAttribute("aria-label", "Послушать фразу"); pb.onclick = function () { haptic("light"); say(a.text, a.lang, rate); }; card.appendChild(pb);
      if (!SAY_OK && !audioFor(a.text, a.lang)) card.appendChild(E("div", "v3sub", "Озвучка недоступна — прочитай: <b>" + esc(a.text) + "</b>"));
      var sl = E("button", "pill sayb", ICO("slow") + "<span>Медленнее</span>"); sl.type = "button"; sl.onclick = function () { haptic("light"); say(a.text, a.lang, Math.max(0.5, rate * 0.7)); };
      var cw = E("div", "v3center"); cw.appendChild(sl); card.appendChild(cw);
      card.appendChild(E("div", "qtext", esc(c.q))).style.marginTop = "14px";
      setTimeout(function () { say(a.text, a.lang, rate); }, 350);
      body.appendChild(options(c, function (ok) {
        grade(ok);
        var tip = "Звучало: <b>" + esc(a.text) + "</b>" + (c.explain ? '<span class="v3exp">' + c.explain + "</span>" : "");
        feedback(ok, ok ? pick(PRAISE) : "Почти! Правильно: <b>" + esc(c.options[c.answer]) + "</b>", tip, function () { say(a.text, a.lang, rate); });
      }));
    } else if (c.type === "flash") {
      card.appendChild(E("div", "v3big", esc(c.front)));
      var back = E("div", "v3sub", esc(c.back)); back.style.display = "none"; card.appendChild(back);
      var sp = E("div", "v3center"); var pl = E("button", "pill sayb", ICO("volume") + "<span>Послушать</span>"); pl.type = "button"; pl.onclick = function () { say(c.front, c.lang, 0.9); }; sp.appendChild(pl); card.appendChild(sp);
      var showB = E("button", "btn", ICO("eye") + "<span>Показать перевод</span>"); showB.type = "button"; body.appendChild(showB);
      showB.onclick = function () {
        haptic("light"); back.style.display = "block"; showB.remove();
        var row2 = E("div", "v3row2", '<button type="button" class="btn err">Не помню</button><button type="button" class="btn ok">Помню</button>');
        row2.children[0].onclick = function () { row2.remove(); grade(false); feedback(false, "Ничего, запомнится", "<b>" + esc(c.front) + "</b> = " + esc(c.back), function () { say(c.front, c.lang, 0.9); }); };
        row2.children[1].onclick = function () { row2.remove(); grade(true); feedback(true, pick(PRAISE), "", null); };
        body.appendChild(row2);
      };
    } else if (c.type === "build") {
      card.appendChild(E("div", "qtext", esc(c.prompt)));
      var slot = E("div", "v3slot"), pool = E("div", "v3pool"), picked = [];
      body.appendChild(slot); body.appendChild(pool);
      var chk = E("button", "btn", "Проверить"); chk.type = "button"; chk.disabled = true; body.appendChild(chk);
      var words = shuffle(c.tokens.concat(c.distractors || []).map(function (w, i) { return { w: w, i: i }; }));
      function redraw() {
        slot.innerHTML = "";
        picked.forEach(function (p, idx) { var ch = E("button", "v3chip in"); ch.type = "button"; ch.textContent = p.w; ch.onclick = function () { haptic("light"); picked.splice(idx, 1); p.el.classList.remove("used"); redraw(); }; slot.appendChild(ch); });
        if (!picked.length) slot.appendChild(E("span", "v3slot-ph", "Выбирай слова ниже"));
        chk.disabled = !picked.length;
      }
      words.forEach(function (o) { var ch = E("button", "v3chip"); ch.type = "button"; ch.textContent = o.w; o.el = ch; ch.onclick = function () { if (ch.classList.contains("used")) return; haptic("light"); ch.classList.add("used"); picked.push(o); redraw(); }; pool.appendChild(ch); });
      redraw();
      chk.onclick = function () {
        if (!picked.length) return;
        var ok = picked.map(function (p) { return p.w; }).join(" ") === c.tokens.join(" ");
        chk.remove(); pool.style.pointerEvents = "none"; slot.style.pointerEvents = "none";
        grade(ok);
        var sent = c.tokens.join(" ");
        feedback(ok, ok ? pick(PRAISE) : "Почти! Правильно: <b>" + esc(sent) + "</b>", c.pattern ? "Шаблон: <b>" + esc(c.pattern) + "</b>" : "", function () { say(sent, c.lang, 0.95); });
        say(sent, c.lang, 0.95);
      };
    } else if (c.type === "speak") {
      card.appendChild(E("div", "v3big", esc(c.text)));
      card.appendChild(E("div", "v3sub", esc(c.tr || "")));
      var sw = E("div", "v3center"); sw.style.marginTop = "12px"; var lb = E("button", "pill sayb", ICO("volume") + "<span>Послушать</span>"); lb.type = "button"; lb.onclick = function () { say(c.text, c.lang, 0.9); }; sw.appendChild(lb); card.appendChild(sw);
      setTimeout(function () { say(c.text, c.lang, 0.9); }, 350);
      body.appendChild(E("p", "v3sp-hint", "Скажи вслух 2 раза — никто не слышит"));
      var done = E("button", "btn ok", ICO("check") + "<span>Сказал(а) вслух</span>"); done.type = "button"; done.style.marginTop = "12px"; body.appendChild(done);
      done.onclick = function () { done.remove(); grade(true, cfgXp("speak", 10)); feedback(true, "Голос прокачан!", "Каждая фраза вслух — минус один барьер.", null); };
    } else { nextStep(); }
  }

  // ---------- Сценарии (ровная вёрстка пузырей без переноса кнопки звука) ----------
  function runScenario(topicId, sid) {
    var t = V.topics[topicId], s = (t.scenarios || []).filter(function (x) { return x.id === sid; })[0]; if (!s) return;
    setTrack(t.track); LAST = { lang: t.track, topic: sid };
    V.lastRun = { key: sid, fn: function () { runScenario(topicId, sid); } };
    V.run = { topicId: topicId, pts: 0, max: 0, steps: 0 };
    $("v3sTitle").textContent = s.title; $("v3sPts").textContent = "0";
    $("v3chat").innerHTML = ""; $("v3choices").innerHTML = "";
    $("v3chat").appendChild(E("div", "v3note", "Ты: " + esc(s.userRole || "ты") + " · собеседник: " + esc(s.botRole) + ". Ошибаться можно."));
    show("scen"); haptic("medium");
    setTimeout(function () { node(s, s.start); }, 250);
  }
  function node(s, id) {
    var n = s.nodes[id], chat = $("v3chat"), ch = $("v3choices"), lang = s.voice || DEF_LANG[LAST.lang];
    var m = E("div", "v3msg bot",
      '<div class="who"></div>' +
      '<div class="v3msg-row"><div class="v3msg-body"><div class="tx"></div>' + (n.tr ? '<div class="tr"></div>' : "") + '</div><button type="button" class="sp sayb" aria-label="Озвучить">' + ICO("volume") + "</button></div>");
    m.querySelector(".who").textContent = s.botRole; m.querySelector(".tx").textContent = n.say; if (n.tr) m.querySelector(".tr").textContent = n.tr;
    m.querySelector(".sp").onclick = function () { say(n.say, lang, 0.9); };
    chat.appendChild(m); sayAfter(n.say, lang, 0.9);
    ch.innerHTML = "";
    if (n.end || !n.choices || !n.choices.length) {
      var r = V.run, fin = E("button", "btn ok", "Итог диалога"); fin.type = "button"; fin.style.marginTop = "8px";
      fin.onclick = function () {
        if (window.speechSynthesis) speechSynthesis.cancel();
        wSaveCloud();
        markFeat("scen");
        checkNightFeat();
        save();
        var scenBase = r.pts * cfgXp("scenarioChoicePerPoint", 5);
        var scenXp = (window.LB && LB.hasPerk && LB.hasPerk("xpBoost")) ? Math.round(scenBase * 1.25) : scenBase;
        complete(r.pts, Math.max(1, r.max), scenXp);
        renderFreeze();
      };
      ch.appendChild(fin); haptic("success");
      setTimeout(function () { fin.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 80);
      return;
    }
    V.run.max += Math.max.apply(null, n.choices.map(function (c) { return c.score || 0; }));
    shuffle(n.choices.slice()).forEach(function (c, i) {
      var b = E("button", "opt", '<span class="k">' + LETTERS.charAt(i) + "</span><span></span>"); b.type = "button"; b.lastChild.textContent = c.text;
      b.onclick = function () {
        ch.innerHTML = "";
        var me = E("div", "v3msg me", '<div class="v3msg-row"><span class="tx"></span><button type="button" class="sp sayb" aria-label="Озвучить">' + ICO("volume") + "</button></div>");
        me.querySelector(".tx").textContent = c.text; me.querySelector(".sp").onclick = function () { say(c.text, lang, 0.95); }; chat.appendChild(me);
        var sc = c.score || 0; V.run.pts += sc; $("v3sPts").textContent = V.run.pts;
        haptic(sc >= 2 ? "success" : sc === 1 ? "light" : "error");
        if (c.feedback) chat.appendChild(E("div", "v3note", esc(c.feedback)));
        say(c.text, lang, 0.95);
        setTimeout(function () { node(s, c.next); setTimeout(function () { ch.scrollIntoView({ behavior: "smooth", block: "end" }); }, 60); }, 1100);
      };
      ch.appendChild(b);
    });
    setTimeout(function () { ch.scrollIntoView({ behavior: "smooth", block: "end" }); }, 60);
  }

  // ---------- Surprise Box (Nano Banana art + умный выбор без повторов) ----------
  var LAST_SUR = null;
  function surprise() {
    var box = $("v3box");
    if (!V.sur || !V.sur.items || !V.sur.items.length) { toast(V.failed ? "Нет связи" : "Секунду, загружаю…"); return; }
    var activeLang = (window.lbLang && window.lbLang()) || V.track || "es";
    var pool = V.sur.items.filter(function (x) { return x.id !== LAST_SUR; });
    var byLang = pool.filter(function (x) { return x.track === activeLang; });
    var it = pick((byLang.length && Math.random() < 0.72) ? byLang : (pool.length ? pool : V.sur.items));
    LAST_SUR = it.id;
    var xp = (V.cfg && V.cfg.surpriseBox && V.cfg.surpriseBox.xp) || 5, today = dayStr();
    var gift = S.surpriseDay !== today;
    if (gift) { S.surpriseDay = today; S.xp += xp; save(); renderHome(); }
    var head = { fact: "Факт", meme: "Культура", question: "Мини-квиз", challenge: "Челлендж" }[it.type] || "Сюрприз";
    var artSrc = (window.LB_MASCOT && window.LB_MASCOT.surprise) || "assets/brand/surprise-box.webp?v=1";
    box.innerHTML =
      '<div class="v3gift"><img class="v3gift-img" src="' + artSrc + '" alt="" aria-hidden="true" onerror="this.remove()"></div>' +
      '<div class="v3sur-tag">' + (it.track === "es" ? "🇪🇸 Испанский" : "🇬🇧 Английский") + (gift ? " · +" + xp + " XP" : "") + "</div>" +
      "<h3></h3><div class=\"tx\"></div><div id=\"v3sq\"></div>" +
      '<div class="v3row2" style="margin-top:10px"><button type="button" class="btn ghost" style="margin:0">Закрыть</button><button type="button" class="btn">' + ICO("dice") + "<span>Ещё</span></button></div>";
    box.querySelector("h3").textContent = head;
    box.querySelector(".tx").textContent = it.type === "question" ? it.q : it.text;
    var gi = box.querySelector(".v3gift-img");
    if (gi && gi.src.indexOf("data:") === 0) {
      var hd = new Image(); hd.onload = function () { gi.src = hd.src; }; hd.src = "assets/brand/surprise-box.webp?v=1";
    }
    if (it.type === "question") {
      var q = $("v3sq");
      q.appendChild(options({ options: it.options, answer: it.answer }, function (ok) {
        haptic(ok ? "success" : "error");
        var p = E("p", "v3sur-exp"); p.textContent = (ok ? "Верно! " : "Правильно: " + it.options[it.answer] + ". ") + (it.explain || ""); q.appendChild(p);
      }));
    }
    var bs = box.querySelectorAll(".v3row2 .btn");
    bs[0].onclick = function () { modal.classList.remove("show"); };
    bs[1].onclick = function () { haptic("light"); surprise(); };
    modal.classList.add("show"); haptic("success");
  }

  // ---------- Старт ----------
  hydrateSameVerCache();
  wLoad();
  renderHome();
  twStart();
  trk("app_opened", { start_param: (window.Telegram && Telegram.WebApp && Telegram.WebApp.initDataUnsafe && Telegram.WebApp.initDataUnsafe.start_param) || null });
  window.addEventListener("online", function () { if (V.offline || V.failed) loadAll().then(function () { if (current === "catalog") renderCatalog(); }); });
  loadAll().then(function () {
    try { if (window.lbTrackInit) window.lbTrackInit((V.cfg && V.cfg.analytics) || {}); } catch (e) {}
    var n = 0; if (V.cat) V.cat.tracks.forEach(function (t) { t.blocks.forEach(function (b) { n += b.topics.length; }); });
    if (n && $("v3catN")) $("v3catN").textContent = n + " тем";
    renderFreeze();
    if (current === "catalog") renderCatalog();
    handleTopicDeepLink();
  });
})();
