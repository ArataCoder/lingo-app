/* Lingo Brain v9.2: друзья + рейтинг, 16 достижений, 7 рамок Nano Banana, 4 темы UI и 12 титулов, карточка игрока с маскотом, Lingo Plus (75/150/350 ★) */
(function () {
  "use strict";
  var BOT = "LingoBrainBOT", API = "https://lingo-brain-bot.lingobrain.workers.dev";
  var tg = window.Telegram && Telegram.WebApp && Telegram.WebApp.initData ? Telegram.WebApp : null;
  var me = tg && tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user : null;
  var COL = { es: "#F7A046", en: "#9D7CD8" }, OK = "#10B981";
  var FKEY = "lingo_friends", MODE = "week", LAST_SYNC = 0, BUSY = false, FR_ERR = false, FR_EC = "";
  var FR = null; try { FR = JSON.parse(localStorage.getItem(FKEY) || "null"); } catch (e) { FR = null; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hap(t) { try { if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred(t || "light"); } catch (e) {} }
  function ver(v) { try { return !!(tg && tg.isVersionAtLeast && tg.isVersionAtLeast(v)); } catch (e) { return false; } }
  function base() { try { var u = window.__v3.V.cfg.analytics.statsUrl; if (u) return u.replace("/api/event", ""); } catch (e) {} return API; }
  function refLink() { return "https://t.me/" + BOT + (me ? "?start=ref_" + me.id : ""); }
  function avaUrl(p) { return base() + "/ava/" + p.id + ".jpg"; }
  var AVA = null;
  function loadAva() {
    if (!me) return;
    var im = new Image(); im.crossOrigin = "anonymous";
    im.onload = function () { AVA = im; };
    im.onerror = function () {
      if (me.photo_url && im.src !== me.photo_url) im.src = me.photo_url;
    };
    im.src = base() + "/ava/" + me.id + ".jpg";
  }
  setTimeout(loadAva, 900);
  function trk(n, p) { try { if (window.lbTrack) window.lbTrack(n, p || {}); } catch (e) {} }
  function note(t) { try { if (window.toast) return window.toast(t); } catch (e) {} try { if (tg && tg.showAlert) tg.showAlert(t); } catch (e) {} }
  function post(path, body) {
    var ac = window.AbortController ? new AbortController() : null; if (ac) setTimeout(function () { ac.abort(); }, 12000);
    return fetch(base() + path, { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify(body), signal: ac ? ac.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return { ok: false, status: r.status }; }); });
  }
  function passedByTrack() {
    var total = 0, es = 0, en = 0, seen = {};
    try {
      var V = window.__v3 && window.__v3.V;
      if (V && V.topics && window.__v3.isPassed) {
        Object.keys(V.topics).forEach(function (id) {
          if (window.__v3.isPassed(id)) {
            seen[id] = 1;
            total++;
            var tr = (V.topics[id] && V.topics[id].track) || String(id).slice(0, 2);
            if (tr === "es") es++;
            else if (tr === "en") en++;
          }
        });
      }
    } catch (e) {}
    try {
      var ps = (window.S && Array.isArray(window.S.passed)) ? window.S.passed : [];
      ps.forEach(function (id) {
        if (!id || seen[id]) return;
        seen[id] = 1;
        total++;
        if (String(id).indexOf("es.") === 0) es++;
        else if (String(id).indexOf("en.") === 0) en++;
      });
    } catch (e) {}
    if (total === 0) {
      try {
        var b = (window.S && window.S.best) || {};
        Object.keys(b).forEach(function (k) {
          if (b[k] >= 3) {
            total++;
            if (k.indexOf("es_") === 0 || k.indexOf("es.") === 0) es++;
            else if (k.indexOf("en_") === 0 || k.indexOf("en.") === 0) en++;
          }
        });
      } catch (e) {}
    }
    return { total: total, es: es, en: en };
  }
  function passedCount() { return passedByTrack().total; }
  function myStats() {
    var S = window.S || {}, learned = 0, streak = 0;
    try { learned = window.__v3.wCounts().learned || 0; } catch (e) {}
    try { streak = window.currentStreak ? currentStreak() : (S.streak || 0); } catch (e) {}
    var bestStreak = Math.max(S.bestStreak || 0, streak);
    var eq = equippedCos();
    return {
      xp: S.xp || 0,
      streak: streak,
      bestStreak: bestStreak,
      learned: learned,
      rounds: S.rounds || 0,
      topics: passedCount(),
      frame: eq.frame,
      title: eq.title
    };
  }
  function findById(arr, id) {
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  // ---------- Рамки (7), Титулы (12), Достижения (16) ----------
  var FRAME_ART = {
    gold: "assets/frames/gold.webp?v=1",
    aurora: "assets/frames/aurora.webp?v=1",
    founder: "assets/frames/founder.webp?v=1"
  };
  var VALID_FRAME_IDS = ["default", "fire", "emerald", "neon", "gold", "aurora", "founder"];
  var FRAMES = [
    { id: "default", name: "Стандарт",   icon: "⚪", desc: "Базовая рамка",         col: "#7AA2F7", c2: "#3B4261", check: function () { return true; } },
    { id: "fire",    name: "Огненная",   icon: "🔥", desc: "Серия 3+ дня",          col: "#F7A046", c2: "#F7768E", check: function (st) { return st.bestStreak >= 3; } },
    { id: "emerald", name: "Изумрудная", icon: "🎓", desc: "10+ выученных слов",    col: "#10B981", c2: "#2DD4BF", check: function (st) { return st.learned >= 10; } },
    { id: "neon",    name: "Неоновая",   icon: "⚡", desc: "10+ раундов или 300 XP", col: "#9D7CD8", c2: "#38BDF8", check: function (st) { return st.rounds >= 10 || st.xp >= 300; } },
    { id: "gold",    name: "Золотая",    icon: "👑", desc: "Кофе 75★ / Plus",       col: "#FFD166", c2: "#F7A046", vip: true, art: FRAME_ART.gold, check: function () { return LB.isPremium(); } },
    { id: "aurora",  name: "Аврора",     icon: "✨", desc: "Lingo Plus 150★",       col: "#2DD4BF", c2: "#A78BFA", vip: true, reqTier: "plus", art: FRAME_ART.aurora, check: function () { return LB.hasPerk("unlockAll"); } },
    { id: "founder", name: "Основатель", icon: "👑", desc: "Основатель 350★",       col: "#F4C44E", c2: "#38BDF8", vip: true, reqTier: "founder", art: FRAME_ART.founder, check: function () { return LB.hasPerk("founder"); } }
  ];
  var TITLES = [
    { id: "newbie",    label: "🌱 Новичок",           desc: "Доступен со старта",                  check: function () { return true; } },
    { id: "streak",    label: "🔥 Машина серии",      desc: "Серия 3+ дня подряд",                 check: function (st) { return st.bestStreak >= 3; } },
    { id: "words",     label: "🎓 Полиглот",          desc: "Выучить 10+ слов",                    check: function (st) { return st.learned >= 10; } },
    { id: "cyber",     label: "⚡ Кибермозг",         desc: "10+ раундов или 300 XP",              check: function (st) { return st.rounds >= 10 || st.xp >= 300; } },
    { id: "actor",     label: "🎭 Актёр диалогов",    desc: "Пройти живой сценарий",               check: function (st) { return st.scen >= 1; } },
    { id: "focus",     label: "🚀 Мастер гиперфокуса", desc: "Пройти раунд «Гиперфокус»",          check: function (st) { return st.boost >= 1; } },
    { id: "owl",       label: "🌙 Ночная сова",       desc: "Заняться ночью (23:00–05:00)",        check: function (st) { return st.night >= 1; } },
    { id: "bilingual", label: "🌍 Билингв",           desc: "Пройти темы в Испанском и Английском", check: function (st) { return st.esPassed >= 1 && st.enPassed >= 1; } },
    { id: "spain",     label: "🇪🇸 Знаток Испании",    desc: "Пройти 10+ тем по Испанскому",        check: function (st) { return st.esPassed >= 10; } },
    { id: "legend",    label: "🏆 Легенда Lingo",     desc: "1000+ XP или 7 дней серии",           check: function (st) { return st.xp >= 1000 || st.bestStreak >= 7; } },
    { id: "vip",       label: "⭐ Меценат",           desc: "Кофе 75★ или Lingo Plus",             vip: true, check: function () { return LB.isPremium(); } },
    { id: "founder",   label: "👑 Основатель",        desc: "Уровень «Основатель» 350★",           vip: true, reqTier: "founder", check: function () { return LB.hasPerk("founder"); } }
  ];
  var ACHS = [
    { id: "r1",     icon: "🚀", title: "Первый шаг",           desc: "Пройти первый раунд до конца",                          max: 1,    val: function (s) { return s.rounds; } },
    { id: "r10",    icon: "⚡", title: "Разгон мозга",         desc: "Пройти 10 раундов",                                     max: 10,   val: function (s) { return s.rounds; }, reward: "Рамка «Неоновая» + титул «Кибермозг»" },
    { id: "s3",     icon: "🔥", title: "Огонь в глазах",       desc: "Держать серию 3 дня подряд",                            max: 3,    val: function (s) { return s.bestStreak; }, reward: "Рамка «Огненная» + титул «Машина серии»" },
    { id: "s7",     icon: "🗓", title: "Неделя без пропусков", desc: "Держать серию 7 дней подряд",                           max: 7,    val: function (s) { return s.bestStreak; }, reward: "Титул «Легенда Lingo»" },
    { id: "w10",    icon: "📗", title: "Первая десятка",       desc: "Выучить 10 слов в карточках",                           max: 10,   val: function (s) { return s.learned; }, reward: "Рамка «Изумрудная» + титул «Полиглот»" },
    { id: "w50",    icon: "🎓", title: "Словарь в голове",     desc: "Выучить 50 слов",                                       max: 50,   val: function (s) { return s.learned; } },
    { id: "x300",   icon: "💎", title: "300 XP",               desc: "Набрать 300 очков опыта",                               max: 300,  val: function (s) { return s.xp; }, reward: "Рамка «Неоновая» + титул «Кибермозг»" },
    { id: "x1k",    icon: "🏆", title: "Тысячник",             desc: "Набрать 1000 очков опыта",                              max: 1000, val: function (s) { return s.xp; }, reward: "Титул «Легенда Lingo»" },
    { id: "t5",     icon: "🗺", title: "Первооткрыватель",     desc: "Пройти 5 тем на 60% и выше",                            max: 5,    val: function (s) { return s.topics; } },
    { id: "low1",   icon: "🪫", title: "Режим выживания",      desc: "Пройти мини-раунд «Нет сил» за 45 сек",                 max: 1,    val: function (s) { return s.low >= 1 ? 1 : 0; } },
    { id: "come1",  icon: "🌱", title: "Возвращение героя",    desc: "Вернуться к занятиям после перерыва",                   max: 1,    val: function (s) { return s.comeback >= 1 ? 1 : 0; } },
    { id: "scen1",  icon: "🎭", title: "Актёр диалогов",       desc: "Пройти живой сценарий до конца",                        max: 1,    val: function (s) { return s.scen >= 1 ? 1 : 0; }, reward: "Титул «Актёр диалогов»" },
    { id: "boost1", icon: "🚀", title: "В потоке",             desc: "Пройти раунд «Гиперфокус»",                             max: 1,    val: function (s) { return s.boost >= 1 ? 1 : 0; }, reward: "Титул «Мастер гиперфокуса»" },
    { id: "bi1",    icon: "🌍", title: "Два языка",            desc: "Пройти хотя бы по 1 теме в Испанском и Английском",     max: 2,    val: function (s) { return (s.esPassed >= 1 ? 1 : 0) + (s.enPassed >= 1 ? 1 : 0); }, reward: "Титул «Билингв»" },
    { id: "sup",    icon: "💛", title: "Меценат Lingo Brain",  desc: "Поддержать проект звёздами Telegram",                   max: 1,    val: function () { return LB.isPremium() ? 1 : 0; }, reward: "Золотая 3D-рамка + титул «Меценат» + 4 стиля карточки" },
    { id: "fnd1",   icon: "👑", title: "Основатель Lingo",     desc: "Поддержать проект на уровне «Основатель»",              max: 1,    val: function () { return LB.hasPerk("founder") ? 1 : 0; }, reward: "Рамка и титул «Основатель»" }
  ];

  // ---------- Стили перенесены в css/app.css ----------

  // ---------- Косметика, Рамки, Титулы, Темы интерфейса и Premium (v9.2) ----------
  var MOODS = [
    { id: "sunset",  name: "Закат",   c1: "#FF9F3F", c2: "#FF5E7E" },
    { id: "neon",    name: "Неон",    c1: "#38BDF8", c2: "#C084FC" },
    { id: "emerald", name: "Изумруд", c1: "#12E09F", c2: "#38BDF8" },
    { id: "gold",    name: "Золото",  c1: "#FFD15C", c2: "#FF8A3D" }
  ];
  var VALID_MOODS = ["sunset", "neon", "emerald", "gold"];
  var PKEY = "lingo_premium", CKEY = "lingo_cosmetic";
  var PREM = {
    enabled: false,
    active: false,
    until: 0,
    stars: 150,
    tiers: [75, 150, 350],
    tier: "free",
    perks: { unlockAll: false, freeFreezes: false, xpBoost: false, customMoods: false, allCosmetics: false, founder: false }
  };
  var COS = { theme: "classic", frame: "", title: "", mood: "auto", badge: true, demo: false };
  try {
    var savedPrem = JSON.parse(localStorage.getItem(PKEY) || "null");
    if (savedPrem && typeof savedPrem === "object") {
      var sAct = !!(savedPrem.active && Number(savedPrem.until) * 1000 > Date.now());
      var sTier = sAct ? (savedPrem.tier && savedPrem.tier !== "free" ? String(savedPrem.tier) : "plus") : "free";
      var sPlus = sAct && (sTier === "plus" || sTier === "founder");
      PREM = {
        enabled: !!savedPrem.enabled,
        active: !!savedPrem.active,
        until: Number(savedPrem.until) || 0,
        stars: Number(savedPrem.stars) || 150,
        tiers: Array.isArray(savedPrem.tiers) && savedPrem.tiers.length ? savedPrem.tiers.slice() : [75, 150, 350],
        tier: sTier,
        perks: (savedPrem.perks && typeof savedPrem.perks === "object") ? {
          unlockAll: !!savedPrem.perks.unlockAll,
          freeFreezes: !!savedPrem.perks.freeFreezes,
          xpBoost: savedPrem.perks.xpBoost != null ? !!savedPrem.perks.xpBoost : (!!savedPrem.perks.unlockAll || sPlus),
          customMoods: savedPrem.perks.customMoods != null ? !!savedPrem.perks.customMoods : (!!savedPrem.perks.unlockAll || sPlus),
          allCosmetics: !!savedPrem.perks.allCosmetics,
          founder: !!savedPrem.perks.founder
        } : {
          unlockAll: sPlus,
          freeFreezes: sPlus,
          xpBoost: sPlus,
          customMoods: sPlus,
          allCosmetics: sAct,
          founder: sAct && sTier === "founder"
        }
      };
    }
  } catch (e) {}
  try { COS = Object.assign(COS, JSON.parse(localStorage.getItem(CKEY) || "null") || {}); } catch (e) {}
  function saveCos() { try { localStorage.setItem(CKEY, JSON.stringify(COS)); } catch (e) {} }
  function applyMood() {
    var has = LB.hasPerk && LB.hasPerk("customMoods");
    var m = (has && VALID_MOODS.indexOf(COS.mood) >= 0) ? COS.mood : "auto";
    if (m !== "auto") document.body.setAttribute("data-mood", m);
    else document.body.removeAttribute("data-mood");
  }

  LB.premium = function () {
    var real = !!(PREM.active && PREM.until * 1000 > Date.now());
    var active = real || !!COS.demo;
    var tier = real ? (PREM.tier && PREM.tier !== "free" ? PREM.tier : "plus") : (COS.demo ? "founder" : "free");
    var perks;
    if (real) {
      var hasPlus = tier === "plus" || tier === "founder";
      if (PREM.perks && typeof PREM.perks === "object" && (PREM.perks.allCosmetics || PREM.perks.unlockAll || PREM.perks.freeFreezes || PREM.perks.xpBoost || PREM.perks.customMoods || PREM.perks.founder)) {
        perks = {
          unlockAll: !!PREM.perks.unlockAll,
          freeFreezes: !!PREM.perks.freeFreezes,
          xpBoost: PREM.perks.xpBoost != null ? !!PREM.perks.xpBoost : (!!PREM.perks.unlockAll || hasPlus),
          customMoods: PREM.perks.customMoods != null ? !!PREM.perks.customMoods : (!!PREM.perks.unlockAll || hasPlus),
          allCosmetics: !!PREM.perks.allCosmetics,
          founder: !!PREM.perks.founder
        };
      } else {
        perks = { unlockAll: hasPlus, freeFreezes: hasPlus, xpBoost: hasPlus, customMoods: hasPlus, allCosmetics: true, founder: tier === "founder" };
      }
    } else if (COS.demo) {
      perks = { unlockAll: true, freeFreezes: true, xpBoost: true, customMoods: true, allCosmetics: true, founder: true };
    } else {
      perks = { unlockAll: false, freeFreezes: false, xpBoost: false, customMoods: false, allCosmetics: false, founder: false };
    }
    return {
      enabled: !!PREM.enabled,
      active: active,
      real: real,
      demo: !!COS.demo,
      until: Number(PREM.until) || 0,
      stars: Number(PREM.stars) || 150,
      tiers: Array.isArray(PREM.tiers) && PREM.tiers.length ? PREM.tiers.slice() : [75, 150, 350],
      tier: tier,
      perks: perks
    };
  };
  LB.isPremium = function () { return LB.premium().active; };
  LB.hasPerk = function (k) { var p = LB.premium().perks; return !!(p && p[k]); };

  function rawStats() {
    var S = window.S || {}, learned = 0, streak = 0, meRow = null;
    try { learned = window.__v3.wCounts().learned || 0; } catch (e) {}
    try { streak = window.currentStreak ? currentStreak() : (S.streak || 0); } catch (e) {}
    try { if (FR && FR.list) meRow = FR.list.filter(function (x) { return x && x.me; })[0] || null; } catch (e) {}
    var xp = Math.max(Number(S.xp) || 0, (meRow && Number(meRow.xp)) || 0);
    var rds = Math.max(Number(S.rounds) || 0, (meRow && Number(meRow.rounds)) || 0);
    var lrn = Math.max(learned, (meRow && Number(meRow.learned)) || 0);
    var str = Math.max(streak, (meRow && Number(meRow.streak)) || 0);
    var bst = Math.max(Number(S.bestStreak) || 0, str);
    var pt = passedByTrack();
    var feats = (S && S.feats) || {};
    return {
      xp: xp,
      streak: str,
      bestStreak: bst,
      learned: lrn,
      rounds: rds,
      topics: pt.total,
      esPassed: pt.es,
      enPassed: pt.en,
      low: Number(feats.low) || 0,
      boost: Number(feats.boost) || 0,
      scen: Number(feats.scen) || 0,
      night: Number(feats.night) || 0,
      comeback: Number(feats.comeback) || 0
    };
  }
  function equippedCos() {
    var st = rawStats();
    var fr = FRAMES.filter(function (f) { return f.id === COS.frame && f.check(st); })[0];
    if (!fr) {
      if (LB.hasPerk("founder")) fr = findById(FRAMES, "founder");
      else if (LB.hasPerk("unlockAll")) fr = findById(FRAMES, "aurora");
      else if (LB.isPremium()) fr = findById(FRAMES, "gold");
      else if (st.rounds >= 10 || st.xp >= 300) fr = findById(FRAMES, "neon");
      else if (st.learned >= 10) fr = findById(FRAMES, "emerald");
      else if (st.bestStreak >= 3) fr = findById(FRAMES, "fire");
      else fr = FRAMES[0];
    }
    var tl = TITLES.filter(function (t) { return t.id === COS.title && t.check(st); })[0];
    if (!tl) {
      if (LB.hasPerk("founder")) tl = findById(TITLES, "founder");
      else if (LB.isPremium()) tl = findById(TITLES, "vip");
      else if (st.xp >= 1000 || st.bestStreak >= 7) tl = findById(TITLES, "legend");
      else if (st.esPassed >= 10) tl = findById(TITLES, "spain");
      else if (st.esPassed >= 1 && st.enPassed >= 1) tl = findById(TITLES, "bilingual");
      else if (st.rounds >= 10 || st.xp >= 300) tl = findById(TITLES, "cyber");
      else if (st.learned >= 10) tl = findById(TITLES, "words");
      else if (st.bestStreak >= 3) tl = findById(TITLES, "streak");
      else if (st.boost >= 1) tl = findById(TITLES, "focus");
      else if (st.scen >= 1) tl = findById(TITLES, "actor");
      else if (st.night >= 1) tl = findById(TITLES, "owl");
      else tl = TITLES[0];
    }
    return { frame: fr.id, frameObj: fr, title: tl.label, titleId: tl.id, titleObj: tl };
  }
  function achCount() {
    var st = rawStats(), done = 0;
    ACHS.forEach(function (a) { if (a.val(st) >= a.max) done++; });
    return { done: done, total: ACHS.length };
  }
  LB.cosmetics = function () {
    var eq = equippedCos();
    return { theme: LB.isPremium() ? (COS.theme || "gold") : "classic", frame: eq.frame, title: eq.title, mood: LB.hasPerk("customMoods") ? (COS.mood || "auto") : "auto", badge: LB.isPremium() && COS.badge !== false };
  };

  function setPremium(p) {
    if (!p || typeof p !== "object") return;
    var was = LB.isPremium(), wasTier = LB.premium().tier;
    var active = !!p.active, until = Number(p.until) || 0;
    var tier = active ? (p.tier && p.tier !== "free" ? String(p.tier) : "plus") : "free";
    var hasPlus = active && (tier === "plus" || tier === "founder");
    var perks = (p.perks && typeof p.perks === "object") ? {
      unlockAll: !!p.perks.unlockAll,
      freeFreezes: !!p.perks.freeFreezes,
      xpBoost: p.perks.xpBoost != null ? !!p.perks.xpBoost : (!!p.perks.unlockAll || hasPlus),
      customMoods: p.perks.customMoods != null ? !!p.perks.customMoods : (!!p.perks.unlockAll || hasPlus),
      allCosmetics: !!p.perks.allCosmetics,
      founder: !!p.perks.founder
    } : {
      unlockAll: hasPlus,
      freeFreezes: hasPlus,
      xpBoost: hasPlus,
      customMoods: hasPlus,
      allCosmetics: active,
      founder: active && tier === "founder"
    };
    PREM = {
      enabled: !!p.enabled,
      active: active,
      until: until,
      stars: Number(p.stars) || 150,
      tiers: Array.isArray(p.tiers) && p.tiers.length ? p.tiers.slice() : [75, 150, 350],
      tier: tier,
      perks: perks
    };
    try { localStorage.setItem(PKEY, JSON.stringify(PREM)); } catch (e) {}
    var now = LB.isPremium(), nowTier = LB.premium().tier;
    if (now && COS.theme === "classic") {
      COS.theme = nowTier === "founder" ? "cyber" : (nowTier === "plus" ? "aurora" : "gold");
      saveCos();
    }
    applyCosmetics();
    if (now !== was || nowTier !== wasTier) LB.emit("premium", now);
  }

  window.lbToggleDemo = function () {
    COS.demo = !COS.demo;
    if (COS.demo) {
      if (COS.theme === "classic") COS.theme = "aurora";
      if (!COS.frame || COS.frame === "default") COS.frame = "founder";
      if (!COS.title || COS.title === "newbie") COS.title = "founder";
    }
    saveCos(); hap("medium");
    closePlusModal();
    applyCosmetics();
    if (window.current === "friends") render();
    if (window.current === "ach") renderAchScreen();
    LB.emit("premium", LB.isPremium());
    note(COS.demo
      ? "🎁 Тест Lingo Plus включён! 94 темы сразу, щит 0 XP, +25% XP, 4 темы UI и 3D-рамки"
      : "🔕 Тест-режим Lingo Plus выключен");
  };

  LB.buyPremium = function (tier) {
    var stars = [75, 150, 350].indexOf(Number(tier)) >= 0 ? Number(tier) : 150;
    if (!tg || !tg.openInvoice || !ver("6.1")) {
      note("⭐ Оплата звёздами работает в Telegram. Попробуй «Примерить бесплатно» 🎁");
      return Promise.resolve(false);
    }
    trk("premium_checkout", { tier: stars });
    return post("/api/invoice", { initData: tg.initData, tier: stars }).then(function (j) {
      if (!j || !j.ok || !j.url) {
        note("Не удалось открыть оплату 😕 Попробуй чуть позже");
        return false;
      }
      return new Promise(function (res) {
        tg.openInvoice(j.url, function (status) {
          trk("premium_" + status, { tier: stars });
          if (status === "paid") {
            hap("medium");
            COS.demo = false;
            COS.frame = stars >= 350 ? "founder" : (stars >= 150 ? "aurora" : "gold");
            COS.title = stars >= 350 ? "founder" : "vip";
            COS.theme = stars >= 350 ? "cyber" : (stars >= 150 ? "aurora" : "gold");
            saveCos();
            closePlusModal();
            note(stars >= 350
              ? "👑 Добро пожаловать в клуб Основателей! Все 94 темы, щит 0 XP, +25% XP, 4 темы UI и легендарная 3D-рамка открыты навсегда!"
              : (stars >= 150
                ? "⭐ Lingo Plus активирован навсегда! Все 94 темы, щит 0 XP, +25% XP, 4 темы интерфейса и рамка «Аврора» твои!"
                : "☕ Спасибо за кофе! Золотая 3D-рамка, титул «Меценат» и 4 стиля карточки открыты навсегда 💛"));
            sync(true).then(function () {
              if (!LB.premium().real) setTimeout(function () { sync(true); }, 1200);
            });
          }
          res(status === "paid");
        });
      });
    }).catch(function () { note("Нет связи, попробуй ещё раз"); return false; });
  };

  function hydrateFromServer(st) {
    if (!st || typeof st !== "object" || !window.S) return;
    var dirty = false;
    if (Number(st.xp) > (window.S.xp || 0)) { window.S.xp = Number(st.xp); dirty = true; }
    if (Number(st.rounds) > (window.S.rounds || 0)) { window.S.rounds = Number(st.rounds); dirty = true; }
    if (Number(st.streak) > (window.S.bestStreak || 0)) { window.S.bestStreak = Number(st.streak); dirty = true; }
    if (dirty) {
      try { if (window.save) window.save(); } catch (e) {}
      if (window.current === "home" && window.renderHome) window.renderHome();
      if (window.current === "profile" && window.renderProfile) window.renderProfile();
    }
  }

  // ---------- синхронизация / рейтинг ----------
  function sync(force) {
    if (!tg || BUSY) return Promise.resolve(FR);
    if (!force && Date.now() - LAST_SYNC < 15000) return Promise.resolve(FR);
    BUSY = true; LAST_SYNC = Date.now();
    var sp = (tg.initDataUnsafe && tg.initDataUnsafe.start_param) || "";
    var tz = -new Date().getTimezoneOffset();
    return post("/api/sync", { initData: tg.initData, stats: myStats(), ref: sp, tz: tz }).then(function (j) {
      BUSY = false; FR_ERR = !(j && j.ok); FR_EC = FR_ERR ? String((j && (j.error || (j.status ? "http " + j.status : ""))) || "empty") : ""; if (FR_ERR && window.current === "friends") render();
      if (j && j.ok) {
        FR = { list: j.friends || [], ts: Date.now() };
        try { localStorage.setItem(FKEY, JSON.stringify(FR)); } catch (e) {}
        if (j.serverStats) hydrateFromServer(j.serverStats);
        if (j.remind && window.__v5 && window.__v5.syncRemind) window.__v5.syncRemind(j.remind);
        applyCosmetics();
        if (window.current === "friends") render();
        if (window.current === "ach") renderAchScreen();
      }
      if (j && j.ok && j.premium) setPremium(j.premium);
      return FR;
    }).catch(function (e) { BUSY = false; FR_ERR = true; FR_EC = String((e && e.name) || "network"); if (window.current === "friends") render(); return FR; });
  }
  window.lbSync = sync;
  window.lbFrRetry = function () { FR_ERR = false; render(); sync(true); };

  // ---------- Отображение рамки и титула на самом пользователе (Header + Прогресс + Достижения) ----------
  function findChildArt(el) {
    for (var i = 0; i < el.children.length; i++) {
      var c = el.children[i];
      if (c.tagName === "IMG" && c.classList.contains("fr-art")) return c;
    }
    return null;
  }
  function frameArtImg(frId) {
    var u = FRAME_ART[frId];
    return u ? '<img class="fr-art" src="' + esc(u) + '" alt="" aria-hidden="true" onerror="this.remove()">' : "";
  }
  function setFrameClass(el, frameId) {
    if (!el) return;
    var fid = VALID_FRAME_IDS.indexOf(frameId) >= 0 ? frameId : "default";
    VALID_FRAME_IDS.forEach(function (k) { el.classList.remove("fr-" + k); });
    el.classList.add("fr-" + fid);
    var artSrc = FRAME_ART[fid] || "";
    var oldArt = findChildArt(el);
    if (artSrc) {
      if (!oldArt) {
        oldArt = document.createElement("img");
        oldArt.className = "fr-art";
        oldArt.alt = "";
        oldArt.setAttribute("aria-hidden", "true");
        oldArt.onerror = function () { if (this.parentNode) this.parentNode.removeChild(this); };
        el.appendChild(oldArt);
      }
      if (oldArt.getAttribute("src") !== artSrc) oldArt.setAttribute("src", artSrc);
    } else if (oldArt) {
      oldArt.remove();
    }
  }
  function applyCosmetics() {
    applyMood();
    var eq = equippedCos(), ico = window.lbIcon || function () { return ""; };
    var av = $("avatar"), un = $("uname");
    var userBox = document.querySelector("#scr_home .user");
    if (av) setFrameClass(av, eq.frame);
    if (userBox) {
      userBox.style.cursor = "pointer";
      userBox.setAttribute("role", "button");
      userBox.tabIndex = 0;
      userBox.setAttribute("aria-label", "Профиль, достижения и стиль");
      userBox.onclick = function () { hap("light"); window.show("ach"); };
    } else if (av) {
      av.style.cursor = "pointer";
      av.onclick = function () { hap("light"); window.show("ach"); };
    }
    if (un && un.parentNode) {
      var oldSt = un.querySelector(".fstar"); if (oldSt) oldSt.remove();
      var pill = $("uTitlePill");
      if (!pill) {
        pill = document.createElement("span");
        pill.id = "uTitlePill";
        un.parentNode.appendChild(pill);
      }
      pill.className = "utitle" + (eq.titleObj && eq.titleObj.vip ? " vip" : "");
      pill.innerHTML = "<span>" + esc(eq.title.replace(/^[^\s]+\s+/, "")) + "</span>" + ico("chevron");
    }
    renderProfileAchLink();
    renderSupportBox();
  }

  // ---------- Экран «Достижения и стиль» (scr_ach) ----------
  function ensureAchScreen() {
    var s = $("scr_ach"); if (s) return s;
    var ico = window.lbIcon || function () { return ""; };
    s = document.createElement("section");
    s.id = "scr_ach";
    s.className = "screen";
    s.innerHTML =
      '<div class="header"><button type="button" class="iconbtn" onclick="show(\'profile\')" aria-label="Назад">' + ico("back") + '</button><h1>Достижения и стиль</h1></div>' +
      '<div id="achBody"></div>';
    var sh = $("sheet");
    if (sh && sh.parentNode) sh.parentNode.insertBefore(s, sh);
    else document.body.appendChild(s);
    return s;
  }

  function renderProfileAchLink() {
    var prof = $("scr_profile"); if (!prof) return;
    ensureAchScreen();
    var ico = window.lbIcon || function () { return ""; };
    var navGroup = $("profNavGroup") || prof;
    var btn = $("lbAchBtn");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "lbAchBtn";
      btn.className = "v5lnk";
      btn.innerHTML = '<span class="e">' + ico("trophy") + '</span><span class="x">Достижения и стиль<small id="lbAchSub"></small></span><span class="go">' + ico("chevron") + "</span>";
      btn.onclick = function () { hap("light"); window.show("ach"); };
      navGroup.insertBefore(btn, navGroup.firstChild);
    }
    var ac = achCount(), eq = equippedCos(), sub = $("lbAchSub");
    if (sub) sub.textContent = "Открыто " + ac.done + " из " + ac.total + " · " + eq.frameObj.name;
  }

  function renderAchScreen() {
    ensureAchScreen();
    var body = $("achBody"); if (!body) return;
    var ico = window.lbIcon || function () { return ""; };
    var st = rawStats(), eq = equippedCos(), ac = achCount(), S = window.S || {};
    var lvl = Math.floor((S.xp || 0) / 200) + 1;
    var name = (me && me.first_name) || window.nm || "Игрок";
    var ch = Array.from(String(name).trim())[0] || "A";
    var avaSrc = me ? ((me.photo_url) || (base() + "/ava/" + me.id + ".jpg")) : "";

    var h =
      '<div class="panel ach-hero">' +
        '<div class="ach-av fr-' + esc(eq.frame) + '">' +
          '<span class="av-clip">' + esc(ch.toUpperCase()) +
            (avaSrc ? '<img alt="" src="' + esc(avaSrc) + '" onerror="this.remove()">' : "") +
          "</span>" +
          frameArtImg(eq.frame) +
        "</div>" +
        '<div class="ach-info">' +
          "<h3>" + esc(name) + "</h3>" +
          '<p>Уровень ' + lvl + " · " + (S.xp || 0) + " XP · " + esc(eq.frameObj.name) + "</p>" +
        "</div>" +
        '<button type="button" class="lbsup-preview" onclick="lbCard()">' + ico("image") + "<span>Карточка</span></button>" +
      "</div>";

    h += '<div class="ach-sec"><b>Рамка аватара</b><span>Видна в шапке и у друзей</span></div><div class="ach-frames">';
    var icMap = { default: "spark", fire: "flame", emerald: "book", neon: "bolt", gold: "crown", aurora: "spark", founder: "crown" };
    FRAMES.forEach(function (f) {
      var ok = f.check(st), on = eq.frame === f.id;
      h += '<button type="button" class="ach-fr' + (on ? " on" : "") + (ok ? "" : " lk") + (f.art ? " has-art" : "") + '" data-fr="' + f.id + '">' +
        '<div class="ach-fr-ring fr-' + f.id + '"><span class="av-clip">' + ico(icMap[f.id] || "spark") + "</span>" + frameArtImg(f.id) + "</div>" +
        '<strong class="ach-fr-nm"><span>' + esc(f.name) + "</span>" + (on ? ico("check", "ic-xs") : (ok ? "" : ico("lock", "ic-xs"))) + "</strong>" +
        "<small>" + esc(f.desc) + "</small>" +
      "</button>";
    });
    h += "</div>";

    var hasMoods = LB.hasPerk("customMoods");
    var curMood = (hasMoods && VALID_MOODS.indexOf(COS.mood) >= 0) ? COS.mood : "auto";
    h += '<div class="ach-sec"><b>Цветовая тема интерфейса (Lingo Plus)</b><span>' + (hasMoods ? (curMood === "auto" ? "Выбери настроение" : "Тап ещё раз — авто") : "Lingo Plus") + '</span></div><div class="ach-moods">';
    MOODS.forEach(function (md) {
      var on = curMood === md.id;
      h += '<button type="button" class="ach-mood' + (on ? " on" : "") + (hasMoods ? "" : " lk") + '" data-mood="' + md.id + '">' +
        '<span class="mood-dot" style="background:linear-gradient(135deg,' + md.c1 + "," + md.c2 + ')" aria-hidden="true"></span>' +
        '<span style="display:inline-flex;align-items:center;gap:2px">' + esc(md.name) + (on ? ico("check", "ic-xs") : (hasMoods ? "" : ico("lock", "ic-xs"))) + "</span>" +
      "</button>";
    });
    h += "</div>";

    h += '<div class="ach-sec"><b>Титул игрока</b><span>Под именем и в рейтинге</span></div><div class="ach-titles">';
    TITLES.forEach(function (t) {
      var ok = t.check(st), on = eq.titleId === t.id;
      var cleanLbl = t.label.replace(/^[^\s]+\s+/, "");
      h += '<button type="button" class="ach-tl' + (on ? " on" : "") + (ok ? "" : " lk") + '" data-tl="' + t.id + '">' +
        "<span>" + esc(cleanLbl) + "</span>" + (on ? ico("check", "ic-xs") : (ok ? "" : ico("lock", "ic-xs"))) +
      "</button>";
    });
    h += "</div>";

    h += '<div class="ach-sec"><b>Достижения</b><span>Открыто ' + ac.done + " из " + ac.total + '</span></div><div class="ach-list panel">';
    ACHS.forEach(function (a) {
      var cur = Math.min(a.max, Math.max(0, a.val(st))), done = cur >= a.max, pct = Math.round((cur / a.max) * 100);
      h += '<div class="ach-item' + (done ? " done" : "") + '">' +
        '<div class="ach-ic">' + (done ? ico("check") : ico("trophy")) + "</div>" +
        '<div class="ach-bd">' +
          '<div class="ach-top"><strong>' + esc(a.title) + "</strong><span>" + (done ? "Открыто" : (cur + " / " + a.max)) + "</span></div>" +
          "<p>" + esc(a.desc) + "</p>" +
          (a.reward ? '<span class="ach-rw">' + esc(a.reward) + "</span>" : "") +
          '<div class="ach-bar"><i style="width:' + pct + '%"></i></div>' +
        "</div>" +
      "</div>";
    });
    h += "</div>";
    body.innerHTML = h;
    var activeFr = body.querySelector(".ach-fr.on");
    if (activeFr && activeFr.scrollIntoView) { try { activeFr.scrollIntoView({ inline: "center", block: "nearest" }); } catch (e) {} }

    Array.prototype.forEach.call(body.querySelectorAll(".ach-fr"), function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-fr"), f = findById(FRAMES, id);
        if (!f) return;
        if (!f.check(st)) {
          hap("light");
          if (f.vip) window.lbOpenPlus("Открой коллекционную рамку и все 94 темы сразу");
          else note("Чтобы открыть рамку «" + f.name + "»: " + f.desc);
          return;
        }
        COS.frame = f.id; saveCos(); hap("medium");
        applyCosmetics(); renderAchScreen(); sync(true);
        note("Выбрана рамка: " + f.name);
      };
    });
    Array.prototype.forEach.call(body.querySelectorAll(".ach-mood"), function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-mood"), md = findById(MOODS, id);
        if (!md) return;
        if (!LB.hasPerk("customMoods")) {
          hap("light");
          window.lbOpenPlus("Открой 4 сочные цветовые темы интерфейса с Lingo Plus");
          return;
        }
        COS.mood = (COS.mood === md.id) ? "auto" : md.id;
        saveCos(); hap("medium");
        applyMood();
        if (window.lbSpark && COS.mood !== "auto") window.lbSpark(b);
        renderAchScreen();
        note(COS.mood === "auto" ? "Цветовая тема: Стандарт (по языку)" : ("Цветовая тема: " + md.name + " ✨"));
      };
    });
    Array.prototype.forEach.call(body.querySelectorAll(".ach-tl"), function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-tl"), t = findById(TITLES, id);
        if (!t) return;
        if (!t.check(st)) {
          hap("light");
          if (t.vip) window.lbOpenPlus("Открой коллекционную рамку и все 94 темы сразу");
          else note("Чтобы открыть титул «" + t.label + "»: " + t.desc);
          return;
        }
        COS.title = t.id; saveCos(); hap("medium");
        applyCosmetics(); renderAchScreen(); sync(true);
        note("Выбран титул: " + t.label);
      };
    });
  }

  LB.handle("back", function () {
    var pm = $("lbPlusModal");
    if (pm && pm.classList.contains("on")) { closePlusModal(); return true; }
    var co = $("cardOv");
    if (co && co.classList.contains("on")) { co.classList.remove("on"); return true; }
    if (window.current === "ach") { window.show("profile"); return true; }
    return false;
  });

  // ---------- Рейтинг друзей ----------
  function friendFrame(p) {
    if (p.me) return equippedCos().frame;
    if (p.frame && VALID_FRAME_IDS.indexOf(p.frame) >= 0) return p.frame;
    if (p.tier === "founder") return "founder";
    if (p.tier === "plus") return "aurora";
    if (p.plus) return "gold";
    if ((p.streak || 0) >= 3) return "fire";
    if ((p.learned || 0) >= 10) return "emerald";
    if ((p.rounds || 0) >= 10 || (p.xp || 0) >= 300) return "neon";
    return "default";
  }
  function friendTitle(p) {
    if (p.me) return equippedCos().title;
    if (p.title) return p.title;
    if (p.tier === "founder") return "👑 Основатель";
    if (p.plus) return "⭐ Меценат";
    if ((p.xp || 0) >= 1000) return "🏆 Легенда Lingo";
    if ((p.learned || 0) >= 10) return "🎓 Полиглот";
    if ((p.streak || 0) >= 3) return "🔥 Машина серии";
    return "";
  }

  function render() {
    var box = $("frList"); if (!box) return;
    if (!tg) { box.innerHTML = '<div class="frempty panel">Рейтинг друзей работает внутри Telegram.<br>Открой приложение через @' + BOT + "</div>"; return; }
    var list = (FR && FR.list ? FR.list : []).slice();
    if (!list.length) { box.innerHTML = FR_ERR ? '<div class="frempty panel" role="status"><b>Рейтинг не загрузился</b><br>' + (FR_ERR && FR_EC === "auth" ? "Telegram не подтвердил вход. Закрой приложение и открой заново через @" + BOT + "." : "Проверь интернет и попробуй ещё раз.") + '<br><button type="button" class="frretry" onclick="lbFrRetry()">Повторить</button><small class="frec">код: ' + esc(FR_EC) + "</small></div>" : '<div class="frempty panel" role="status"><span class="frspin" aria-hidden="true"></span>Загружаю рейтинг…</div>'; if (!FR_ERR && !BUSY) sync(true); return; }
    var key = MODE === "week" ? "week" : "xp";
    list.sort(function (a, b) { return (b[key] - a[key]) || (b.xp - a.xp); });
    var pal = ["#F59E3F", "#8E90F5", "#12B886", "#60A5FA", "#F26D85", "#F4C44E"];
    var h = '<div class="fr-board panel">';
    list.forEach(function (p, i) {
      var nm = p.me ? "Ты" : (p.name || "Игрок"), letter = String(p.name || "?").charAt(0).toUpperCase();
      var isPlus = !!(p.plus || (p.me && LB.isPremium()));
      var frId = friendFrame(p), tlTxt = friendTitle(p).replace(/^[^\s]+\s+/, "");
      var tlBadge = tlTxt ? '<span class="ftitle' + (isPlus || /Меценат|Основатель/.test(tlTxt) ? " vip" : "") + '">' + esc(tlTxt) + "</span>" : "";
      var rkCls = (i < 3 && p[key] > 0) ? (" r" + (i + 1)) : "";
      h += '<div class="frow' + (p.me ? " me" : "") + (isPlus ? " plus" : "") + '"><div class="frk' + rkCls + '">' + (i + 1) + "</div>" +
        '<div class="fav fr-' + esc(frId) + '"><span class="av-clip" style="background:' + pal[Math.abs(p.id) % pal.length] + '">' + esc(letter) + '<img alt="" src="' + esc(avaUrl(p)) + '" onerror="this.remove()"></span>' + frameArtImg(frId) + "</div>" +
        '<div class="fnm"><b>' + esc(nm) + tlBadge + "</b><span>" + (p.streak || 0) + " дн. · " + (p.learned || 0) + " слов · LVL " + (Math.floor((p.xp || 0) / 200) + 1) + "</span></div>" +
        '<div class="fxp">' + (p[key] || 0) + "<span>" + (MODE === "week" ? "XP / нед" : "XP всего") + "</span></div></div>";
    });
    h += "</div>";
    if (list.length === 1) h += '<div class="frempty">Пока тут только ты. Пригласи друга — соревноваться вдвоём веселее.</div>';
    box.innerHTML = h;
  }
  window.lbFriendsMode = function (m) {
    MODE = m; hap("light");
    var b = document.querySelectorAll("#frSeg button");
    for (var i = 0; i < b.length; i++) b[i].classList.toggle("on", b[i].getAttribute("data-m") === m);
    render();
  };
  window.lbInvite = function () {
    hap("medium"); trk("invite_clicked", {});
    var text = "Учу испанский и английский в Lingo Brain 🧠 Давай соревноваться — кто больше XP за неделю?";
    var url = "https://t.me/share/url?url=" + encodeURIComponent(refLink()) + "&text=" + encodeURIComponent(text);
    try { if (tg && tg.openTelegramLink) { tg.openTelegramLink(url); return; } } catch (e) {}
    try { window.open(url, "_blank"); } catch (e) {}
  };

  LB.handle("share", function () {
    if (!me || !tg) return false;
    var xp = window.LB_LAST_XP || 0;
    var text = "Мой раунд в Lingo Brain: " + xp + " XP! Попробуй обогнать меня 🧠";
    hap("medium"); trk("share_clicked", { xp: xp, track: (window.LAST && LAST.lang) || null, ref: true });
    try { tg.openTelegramLink("https://t.me/share/url?url=" + encodeURIComponent(refLink()) + "&text=" + encodeURIComponent(text)); return true; } catch (e) { return false; }
  });

  // ---------- Блок Lingo Plus (#lbSupBox) + Витрина (#lbPlusModal) ----------
  function plusIco(name) {
    var fn = (window.LB && LB.icon) || window.lbIcon || function () { return ""; };
    var s = fn(name);
    if (name === "shield" && s.indexOf("<path") < 0 && s.indexOf("<circle") < 0 && s.indexOf("<rect") < 0) return fn("snow");
    return s;
  }

  function buildSupportBox() {
    var prof = $("scr_profile"); if (!prof || $("lbSupBox")) return;
    var box = document.createElement("div");
    box.id = "lbSupBox";
    box.className = "panel lbsup";
    var noteEl = prof.querySelector(".prof-note");
    if (noteEl) prof.insertBefore(box, noteEl);
    else prof.appendChild(box);
  }
  function renderSupportBox() {
    buildSupportBox();
    var box = $("lbSupBox"); if (!box) return;
    var ico = window.lbIcon || function () { return ""; };
    var pr = LB.premium(), active = pr.active;
    box.classList.toggle("on", active);
    if (active) {
      var badge = pr.demo
        ? "Тест-режим"
        : (pr.tier === "founder" ? "Основатель" : (pr.tier === "plus" ? "Lingo Plus" : "Кофе · Меценат"));
      var headline = pr.demo
        ? "Тест-режим Lingo Plus активен"
        : (pr.tier === "founder" ? "Клуб Основателей Lingo Brain" : (pr.tier === "plus" ? "Lingo Plus активен навсегда!" : "Спасибо за поддержку Lingo Brain!"));
      var summary = pr.perks.founder
        ? "Все 94 темы сразу, щит серии 0 XP, +25% XP, 4 цветовые темы UI, легендарная 3D-рамка и титул «Основатель»."
        : (pr.perks.unlockAll
          ? "Все 94 темы сразу, щит серии 0 XP, +25% XP, 4 цветовые темы UI, 3D-рамки Золото и Аврора + VIP-маскот."
          : "Золотая 3D-рамка Nano Banana, титул «Меценат» и все 4 стиля карточки открыты навсегда.");
      box.innerHTML =
        '<div class="lbsup-h"><span class="lbsup-e">' + ico("crown") + '</span><div><span class="lbsup-t">' + esc(headline) + "</span>" +
        "<p>" + esc(summary) + "</p></div></div>" +
        '<div class="lbsup-act"><span class="lbsup-badge">' + esc(badge) + "</span>" +
        '<div class="lbsup-btns"><button type="button" class="lbsup-preview" onclick="show(\'ach\')">Стиль</button>' +
        '<button type="button" class="lbsup-preview" onclick="lbCard()">Карточка</button>' +
        (pr.demo
          ? '<button type="button" class="lbsup-preview" onclick="lbToggleDemo()">Выкл тест</button>'
          : '<button type="button" class="lbsup-preview" onclick="lbOpenPlus()">Плюсы</button>') +
        "</div></div>";
    } else {
      box.innerHTML =
        '<div class="lbsup-h"><span class="lbsup-e">' + ico("crown") + '</span><div><span class="lbsup-t">Lingo Plus — учись в своём темпе</span>' +
        "<p>Разовая покупка навсегда в звёздах Telegram — без подписок:</p></div></div>" +
        '<div class="lbsup-pills" style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px">' +
          '<span style="font-size:11.5px;font-weight:600;padding:4px 8px;border-radius:999px;background:var(--surface-2);border:1px solid var(--line);color:var(--text)">94 темы сразу · Щит 0 XP</span>' +
          '<span style="font-size:11.5px;font-weight:600;padding:4px 8px;border-radius:999px;background:var(--surface-2);border:1px solid var(--line);color:var(--text)">+25% XP</span>' +
          '<span style="font-size:11.5px;font-weight:600;padding:4px 8px;border-radius:999px;background:var(--surface-2);border:1px solid var(--line);color:var(--text)">4 темы UI · 3D-рамки</span>' +
        "</div>" +
        '<div class="lbsup-tiers">' +
          '<button type="button" class="lbsup-tier" data-tier="75"><strong>75 ★</strong><small>Кофе</small></button>' +
          '<button type="button" class="lbsup-tier hit" id="lbSupBtn" data-tier="150"><strong>150 ★</strong><small>Plus · Хит</small></button>' +
          '<button type="button" class="lbsup-tier" data-tier="350"><strong>350 ★</strong><small>Основатель</small></button>' +
        "</div>" +
        '<div class="lbsup-subrow">' +
          '<button type="button" style="white-space:normal;line-height:1.2" onclick="lbOpenPlus()">Подробнее о Lingo Plus</button>' +
          '<button type="button" style="white-space:normal;line-height:1.2" onclick="lbToggleDemo()">Примерить бесплатно</button>' +
        "</div>";
      Array.prototype.forEach.call(box.querySelectorAll(".lbsup-tier"), function (b) {
        b.onclick = function () { hap("light"); LB.buyPremium(Number(b.getAttribute("data-tier")) || 150); };
      });
    }
  }

  var selectedTier = 150;
  var PLUS_CTA_TEXT = {
    75:  "Поддержать «Кофе» · 75 ★",
    150: "Открыть Lingo Plus навсегда · 150 ★",
    350: "Стать Основателем · 350 ★"
  };
  function applyPlusSelection(tier) {
    selectedTier = [75, 150, 350].indexOf(Number(tier)) >= 0 ? Number(tier) : 150;
    var m = $("lbPlusModal"); if (!m) return;
    Array.prototype.forEach.call(m.querySelectorAll(".plus-tier"), function (b) {
      var on = Number(b.getAttribute("data-tier")) === selectedTier;
      b.classList.toggle("selected", on);
      b.classList.toggle("sel", on);
      b.classList.toggle("on", on);
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    Array.prototype.forEach.call(m.querySelectorAll(".plus-perk"), function (row) {
      var min = Number(row.getAttribute("data-min")) || 150;
      var inc = min <= selectedTier;
      row.classList.toggle("active", inc);
      row.classList.toggle("dimmed", !inc);
    });
    var cta = $("plusBuyBtn");
    if (cta) cta.textContent = PLUS_CTA_TEXT[selectedTier] || PLUS_CTA_TEXT[150];
  }
  function closePlusModal() {
    var m = $("lbPlusModal");
    if (m) m.classList.remove("on");
  }
  function syncPlusModalState() {
    var m = $("lbPlusModal"); if (!m) return;
    var demoBtn = $("plusDemoBtn");
    if (demoBtn) {
      var pr = LB.premium();
      if (pr.real) {
        demoBtn.style.display = "none";
      } else {
        demoBtn.style.display = "";
        demoBtn.textContent = pr.demo ? "Выключить тест-режим" : "Примерить все функции бесплатно";
      }
    }
    applyPlusSelection(selectedTier);
  }
  function ensurePlusModal() {
    var m = $("lbPlusModal"); if (m) return m;
    m = document.createElement("div");
    m.id = "lbPlusModal";
    m.className = "plus-modal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-labelledby", "plusTitle");
    m.innerHTML =
      '<div class="plus-box">' +
        '<div class="plus-hero">' +
          '<button type="button" class="plus-close" id="plusClose" aria-label="Закрыть">' + plusIco("close") + "</button>" +
          '<img class="plus-pic" src="assets/mascot/hd/vip.webp?v=4" alt="" aria-hidden="true">' +
          '<div class="plus-hero-bd">' +
            '<h2 id="plusTitle">Lingo Plus Навсегда</h2>' +
            "<p>Выбери уровень — сразу видно, что в него входит</p>" +
            '<div class="plus-reason" id="plusReason" style="display:none"></div>' +
          "</div>" +
        "</div>" +
        '<div class="plus-tiers" role="group" aria-label="Выбор тарифа">' +
          '<button type="button" class="plus-tier" data-tier="75" aria-pressed="false"><strong>75 ★</strong><small>Кофе</small></button>' +
          '<button type="button" class="plus-tier selected sel on active" data-tier="150" aria-pressed="true"><span class="plus-hit">ХИТ</span><strong>150 ★</strong><small>Lingo Plus</small></button>' +
          '<button type="button" class="plus-tier" data-tier="350" aria-pressed="false"><strong>350 ★</strong><small>Основатель</small></button>' +
        "</div>" +
        '<div class="plus-perks">' +
          '<div class="plus-perk active" data-min="150"><span class="plus-perk-ic">' + plusIco("bolt") + '</span><div class="plus-perk-bd"><b>Все 94 темы открыты сразу</b><small>Прыгай в любую тему без ожидания цепочки</small></div></div>' +
          '<div class="plus-perk active" data-min="150"><span class="plus-perk-ic">' + plusIco("shield") + '</span><div class="plus-perk-bd"><b>Бесплатный щит серии (0 XP)</b><small>Запас до 3 заморозок, ноль вины за пропуски</small></div></div>' +
          '<div class="plus-perk active" data-min="150"><span class="plus-perk-ic">' + plusIco("spark") + '</span><div class="plus-perk-bd"><b>+25% XP ко всем раундам</b><small>Быстрее уровни и лидерство среди друзей</small></div></div>' +
          '<div class="plus-perk active" data-min="150"><span class="plus-perk-ic">' + plusIco("diamond") + '</span><div class="plus-perk-bd"><b>4 цветовые темы интерфейса</b><small>Закат, Неон, Изумруд и Золото под настроение</small></div></div>' +
          '<div class="plus-perk active" data-min="75"><span class="plus-perk-ic">' + plusIco("crown") + '</span><div class="plus-perk-bd"><b>3D-рамки Nano Banana + VIP-маскот + Карточки</b><small>Золото, Аврора, титул «Меценат» и 4 стиля карточки</small></div></div>' +
          '<div class="plus-perk dimmed" data-min="350"><span class="plus-perk-ic">' + plusIco("star") + '</span><div class="plus-perk-bd"><b>Легендарный статус «Основатель»</b><small>3D-рамка с короной и особый титул в рейтинге</small></div></div>' +
        "</div>" +
        '<button type="button" class="plus-cta" id="plusBuyBtn">Открыть Lingo Plus навсегда · 150 ★</button>' +
        '<button type="button" class="plus-demo" id="plusDemoBtn" onclick="lbToggleDemo()">Примерить все функции бесплатно</button>' +
        '<p class="plus-trust">Разовый платёж навсегда · Без скрытых подписок · Базовый курс всегда бесплатен</p>' +
      "</div>";
    document.body.appendChild(m);
    var img = m.querySelector(".plus-pic");
    if (img) {
      img.onerror = function () {
        var fb = (window.LB_MASCOT && (window.LB_MASCOT.vip || window.LB_MASCOT.win)) || "";
        if (fb && img.src !== fb) img.src = fb;
        else img.style.display = "none";
      };
    }
    m.addEventListener("click", function (e) { if (e.target === m) closePlusModal(); });
    $("plusClose").onclick = closePlusModal;
    Array.prototype.forEach.call(m.querySelectorAll(".plus-tier"), function (b) {
      b.onclick = function () {
        hap("light");
        applyPlusSelection(Number(b.getAttribute("data-tier")) || 150);
      };
    });
    $("plusBuyBtn").onclick = function () {
      hap("medium");
      LB.buyPremium(selectedTier);
    };
    return m;
  }
  window.lbOpenPlus = function (reason, tier) {
    hap("light");
    var m = ensurePlusModal();
    var r = $("plusReason");
    if (r) {
      if (reason) { r.textContent = String(reason); r.style.display = ""; }
      else { r.textContent = ""; r.style.display = "none"; }
    }
    var pr = LB.premium();
    selectedTier = tier ? Number(tier) : (pr.real && pr.tier === "plus" ? 350 : 150);
    syncPlusModalState();
    m.classList.add("on");
    trk("plus_modal_opened", { reason: reason ? String(reason).slice(0, 60) : "profile" });
  };
  LB.openPlus = window.lbOpenPlus;
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      var pm = $("lbPlusModal");
      if (pm && pm.classList.contains("on")) closePlusModal();
    }
  });

  LB.on("home", applyCosmetics);
  LB.on("premium", function () {
    applyCosmetics();
    syncPlusModalState();
    if (window.current === "friends") render();
    if (window.current === "ach") renderAchScreen();
    if ($("cardThemes")) renderThemeBar();
  });
  LB.on("show", function (name) {
    if (name === "friends") { render(); sync(true); }
    if (name === "profile") { renderProfileAchLink(); renderSupportBox(); }
    if (name === "ach") renderAchScreen();
    if (name === "result") setTimeout(function () { sync(true); }, 300);
    if (name === "words") setTimeout(neuralBox, 0);
  });

  // ---------- тумблер нейроголоса (mp3) ----------
  function neuralBox() {
    var old = $("neuralBox"); if (old) old.remove(); return;
  }
  window.lbNeuralBox = neuralBox;

  // ---------- Карточка игрока (Canvas) + кастомные темы + арт Nano Banana 3 ----------
  var CARD_THEMES = {
    classic: { id: "classic", label: "Классика", free: true,  bg0: "#14161F", bg1: "#0E0F14", card: "rgba(24,27,38,0.86)", badge: "" },
    gold:    { id: "gold",    label: "Золото",   free: false, bg0: "#241C14", bg1: "#121018", card: "rgba(44,35,26,0.82)", c1: "#FFD166", c2: "#F59E3F", badge: "VIP SUPPORTER" },
    aurora:  { id: "aurora",  label: "Аврора",   free: false, bg0: "#112233", bg1: "#0E1324", card: "rgba(22,38,58,0.80)", c1: "#2DD4BF", c2: "#A78BFA", badge: "AURORA" },
    cyber:   { id: "cyber",   label: "Неон",     free: false, bg0: "#1F1135", bg1: "#110B22", card: "rgba(38,20,66,0.80)", c1: "#F472B6", c2: "#38BDF8", badge: "CYBER" }
  };
  var CARD_IMGS = {};
  var CARD_IMG_SRCS = {
    vip: "assets/mascot/hd/vip.webp?v=4",
    win: "assets/mascot/hd/win.webp?v=4",
    gold: FRAME_ART.gold,
    aurora: FRAME_ART.aurora,
    founder: FRAME_ART.founder
  };
  var CARD_CUR_THEME = null;
  function preloadCardImgs() {
    Object.keys(CARD_IMG_SRCS).forEach(function (k) {
      if (CARD_IMGS[k]) return;
      var im = new Image();
      im.onload = function () {
        CARD_IMGS[k] = im;
        var o = $("cardOv");
        if (o && o.classList.contains("on")) {
          try {
            CARD = drawCard(CARD_CUR_THEME || undefined);
            CARD_URL = null;
            if ($("cardImg")) $("cardImg").src = CARD;
          } catch (e) {}
        }
      };
      im.onerror = function () {
        var fb = window.LB_MASCOT && window.LB_MASCOT[k];
        if (fb && im.src !== fb) im.src = fb;
      };
      im.src = CARD_IMG_SRCS[k];
    });
  }
  setTimeout(preloadCardImgs, 1400);

  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fit(c, text, max, size, weight) { var s = size; do { c.font = weight + " " + s + "px " + FONT; s -= 2; } while (c.measureText(text).width > max && s > 18); return s + 2; }
  var FONT = "-apple-system, 'Segoe UI', Roboto, 'Noto Sans', Arial, sans-serif";
  function txt(id) { var e = $(id); return e ? (e.textContent || "").trim() : ""; }
  function topicTitle() {
    try { var L = window.LAST || {}, T = window.__v3.V.topics; var t = T[L.topic] || T[L.lang + "." + L.topic]; if (t && t.title) return t.title; } catch (e) {}
    return "";
  }
  function drawStar(c, cx, cy, r, col) {
    c.save(); c.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = (i * Math.PI) / 5 - Math.PI / 2, rad = i % 2 === 0 ? r : r * 0.44;
      c[i === 0 ? "moveTo" : "lineTo"](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    c.closePath(); c.fillStyle = col; c.fill(); c.restore();
  }
  function readyImg(im) { return !!(im && im.complete && im.naturalWidth > 0); }
  function drawCard(themeKey) {
    var W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var c = cv.getContext("2d"), S = window.S || {}, L = (window.LAST && LAST.lang) === "en" ? "en" : "es";
    var tk = themeKey || (LB.isPremium() ? (COS.theme || "gold") : "classic");
    var th = CARD_THEMES[tk] || CARD_THEMES.classic;
    var eq = equippedCos(), ac = achCount();
    var A = th.c1 || eq.frameObj.col || COL[L], B = th.c2 || eq.frameObj.c2 || OK;
    var st = myStats(), lvl = Math.floor((S.xp || 0) / 200) + 1, name = (me && me.first_name) || window.nm || "Игрок";
    var fromRound = window.current === "result" && (window.LB_LAST_XP > 0 || txt("resXp"));
    var roundXp = txt("resXp").replace(/[^0-9]/g, "") || String(window.LB_LAST_XP || 0);

    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.bg0); g.addColorStop(1, th.bg1); c.fillStyle = g; c.fillRect(0, 0, W, H);
    function glow(x, y, r, col, a) { var rg = c.createRadialGradient(x, y, 0, x, y, r); c.globalAlpha = a; rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = rg; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    glow(900, 170, 620, A, 0.38); glow(140, 1240, 520, B, 0.24);
    if (th.id !== "classic") {
      glow(540, 580, 480, A, 0.14);
      [[150, 190, 10], [930, 460, 12], [170, 780, 9], [910, 820, 11], [860, 1180, 9]].forEach(function (s) { drawStar(c, s[0], s[1], s[2], A); });
    }
    rr(c, 60, 60, 960, 1230, 56); c.fillStyle = th.card; c.fill();
    var sg = c.createLinearGradient(60, 60, 1020, 1290); sg.addColorStop(0, A); sg.addColorStop(1, B); c.lineWidth = th.id === "classic" ? 4 : 6; c.strokeStyle = sg; c.stroke();
    c.textBaseline = "middle"; c.textAlign = "left"; c.fillStyle = "#EEEEFF"; c.font = "900 42px " + FONT; c.fillText("LINGO BRAIN 🧠", 120, 160);
    var pill = th.badge ? (th.badge + " · " + (L === "en" ? "EN" : "ES")) : (L === "en" ? "EN · Английский" : "ES · Испанский");
    c.font = "800 28px " + FONT; var pw = c.measureText(pill).width + 48;
    rr(c, 960 - pw, 128, pw, 64, 32); c.globalAlpha = 0.2; c.fillStyle = A; c.fill(); c.globalAlpha = 1; c.lineWidth = 2.5; c.strokeStyle = A; c.stroke(); c.fillStyle = A; c.fillText(pill, 984 - pw, 161);

    // Avatar + equipped frame ring (Nano Banana 3 WebP ring when available)
    var frImg = readyImg(CARD_IMGS[eq.frame]) ? CARD_IMGS[eq.frame] : null;
    if (!frImg) {
      var ag = c.createLinearGradient(112, 242, 288, 418); ag.addColorStop(0, eq.frameObj.col || A); ag.addColorStop(1, eq.frameObj.c2 || B);
      c.beginPath(); c.arc(200, 330, 86, 0, Math.PI * 2); c.fillStyle = ag; c.fill();
    }
    c.beginPath(); c.arc(200, 330, 76, 0, Math.PI * 2); c.fillStyle = "#1A1B26"; c.fill();
    c.textAlign = "center"; c.fillStyle = "#EEEEFF"; c.font = "900 74px " + FONT; c.fillText(String(name).charAt(0).toUpperCase(), 200, 334);
    if (AVA) { try { c.save(); c.beginPath(); c.arc(200, 330, 76, 0, Math.PI * 2); c.clip(); c.drawImage(AVA, 124, 254, 152, 152); c.restore(); } catch (e) {} }
    if (frImg) { try { c.drawImage(frImg, 97, 227, 206, 206); } catch (e) {} }
    rr(c, 145, 394, 110, 46, 23); c.fillStyle = "#12131C"; c.fill(); c.strokeStyle = eq.frameObj.col || A; c.lineWidth = 3; c.stroke(); c.fillStyle = "#EEEEFF"; c.font = "900 24px " + FONT; c.fillText("LVL " + lvl, 200, 418);

    // Nano Banana 3 Mascot in top-right badge area (non-overlapping with name/title & XP)
    var useVip = th.id !== "classic" || LB.isPremium();
    var mCand = useVip ? (CARD_IMGS.vip || CARD_IMGS.win) : CARD_IMGS.win;
    var mImg = readyImg(mCand) ? mCand : null;
    if (mImg) {
      glow(870, 325, 165, A, 0.2);
      try { c.drawImage(mImg, 760, 215, 220, 220); } catch (e) {}
    }

    var nameMaxW = mImg ? 420 : 640;
    c.textAlign = "left"; c.fillStyle = "#EEEEFF"; fit(c, name, nameMaxW, 60, "900"); c.fillText(name, 320, 300);
    var dupLabel = eq.title && eq.frameObj && eq.frameObj.name && eq.title.toLowerCase().indexOf(eq.frameObj.name.toLowerCase()) >= 0;
    var subLine = dupLabel ? (eq.title + " · Lingo Plus") : (eq.title + " · " + eq.frameObj.icon + " " + eq.frameObj.name);
    c.fillStyle = eq.frameObj.col || A; fit(c, subLine, nameMaxW, 30, "800"); c.fillText(subLine, 320, 362);

    c.textAlign = "center";
    var big = fromRound ? ("+" + roundXp + " XP") : ("⚡ " + (S.xp || 0) + " XP");
    fit(c, big, 860, 175, "900");
    var bg = c.createLinearGradient(160, 0, 920, 0); bg.addColorStop(0, A); bg.addColorStop(1, B); c.fillStyle = bg; c.fillText(big, 540, 595);

    var title = fromRound ? (txt("resTitle") || "Раунд пройден!") : ("🏅 Достижений открыто: " + ac.done + " из " + ac.total);
    c.fillStyle = "#EEEEFF"; fit(c, title, 860, 46, "900"); c.fillText(title, 540, 725);
    var sc = fromRound ? txt("resScore") : "";
    c.fillStyle = "#8A91B4"; c.font = "700 33px " + FONT;
    c.fillText(sc ? ("Сделано: " + sc) : ("Выучено тем: " + st.topics + " · Раундов: " + st.rounds), 540, 785);

    var tiles = [["🔥", st.streak, "дн. серия"], ["🎓", st.learned, "слов выучено"], ["⚡", S.xp || 0, "XP всего"]];
    tiles.forEach(function (t, i) {
      var x = 120 + i * 290; rr(c, x, 870, 260, 230, 32); c.fillStyle = "rgba(255,255,255,0.05)"; c.fill(); c.strokeStyle = th.id === "classic" ? "rgba(255,255,255,0.09)" : A; c.globalAlpha = th.id === "classic" ? 1 : 0.35; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
      c.font = "56px " + FONT; c.fillStyle = "#EEEEFF"; c.fillText(t[0], x + 130, 935);
      fit(c, String(t[1]), 230, 64, "900"); c.fillText(String(t[1]), x + 130, 1012);
      c.fillStyle = "#8A91B4"; c.font = "700 26px " + FONT; c.fillText(t[2], x + 130, 1066);
    });
    var tt = fromRound ? topicTitle() : ""; if (tt) { c.fillStyle = "#8A91B4"; fit(c, "Тема: " + tt, 860, 32, "700"); c.fillText("Тема: " + tt, 540, 1160); }
    c.fillStyle = A; c.font = "900 36px " + FONT; c.fillText("Обгони меня → t.me/" + BOT, 540, 1222);
    var d = new Date(); c.fillStyle = "#565F89"; c.font = "700 24px " + FONT; c.fillText(d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }), 540, 1262);
    return cv.toDataURL("image/jpeg", 0.88);
  }
  window.lbDrawCard = drawCard;

  var CARD = null, CARD_URL = null;
  function renderThemeBar() {
    var bar = $("cardThemes"); if (!bar) return;
    var ico = window.lbIcon || function () { return ""; };
    var cur = LB.isPremium() ? (COS.theme || "gold") : "classic";
    var h = "";
    Object.keys(CARD_THEMES).forEach(function (k) {
      var t = CARD_THEMES[k], locked = !t.free && !LB.isPremium();
      h += '<button type="button" class="cthm' + (cur === k ? " on" : "") + (locked ? " lk" : "") + '" data-th="' + k + '"><span>' + t.label + "</span>" + (locked ? ico("lock", "ic-xs") : "") + "</button>";
    });
    bar.innerHTML = h;
    Array.prototype.forEach.call(bar.querySelectorAll("button"), function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-th"), t = CARD_THEMES[k];
        if (!t.free && !LB.isPremium()) {
          hap("light");
          var pm = $("lbPlusModal");
          if (pm && pm.classList.contains("on")) {
            LB.buyPremium(150).then(function (paid) { if (paid) selectCardTheme(k); });
          } else {
            var o = $("cardOv");
            if (o) o.classList.remove("on");
            window.lbOpenPlus("Открой все 4 стиля карточки с VIP-маскотом");
          }
          return;
        }
        selectCardTheme(k);
      };
    });
  }
  function selectCardTheme(k) {
    COS.theme = k; CARD_CUR_THEME = k; saveCos(); hap("light");
    try { CARD = drawCard(k); CARD_URL = null; if ($("cardImg")) $("cardImg").src = CARD; } catch (e) {}
    renderThemeBar();
  }
  function ov() {
    var o = $("cardOv"); if (o) return o;
    var ico = window.lbIcon || function () { return ""; };
    o = document.createElement("div"); o.id = "cardOv";
    o.innerHTML =
      '<img id="cardImg" alt="Карточка игрока">' +
      '<div class="cthemes" id="cardThemes" role="group" aria-label="Стиль карточки"></div>' +
      '<div class="cacts">' +
        '<button type="button" class="btn full" id="cardSend">' + ico("share") + '<span>Прислать в чат Telegram</span></button>' +
        '<button type="button" class="btn ghost" id="cardStory">В сторис</button>' +
        '<button type="button" class="btn ghost" id="cardSave">Скачать</button>' +
        '<button type="button" class="btn subtle full" id="cardClose">Закрыть</button>' +
      "</div>";
    document.body.appendChild(o);
    o.addEventListener("click", function (e) { if (e.target === o) o.classList.remove("on"); });
    $("cardClose").onclick = function () { o.classList.remove("on"); };
    $("cardSend").onclick = function () { upload(true); };
    $("cardStory").onclick = story;
    $("cardSave").onclick = save;
    return o;
  }
  function upload(send) {
    if (!tg) { note("Открой в Telegram, чтобы отправить карточку"); return Promise.resolve(null); }
    if (CARD_URL && !send) return Promise.resolve(CARD_URL);
    var b = $(send ? "cardSend" : "cardStory"), old = b ? b.textContent : ""; if (b) { if (b.disabled) return Promise.resolve(null); b.disabled = true; b.textContent = "⏳ Секунду…"; }
    return post("/api/card", { initData: tg.initData, image: CARD, send: !!send }).then(function (j) {
      if (b) { b.textContent = old; b.disabled = false; }
      if (!j || !j.ok) { note("Не получилось — попробуй ещё раз"); return null; }
      CARD_URL = j.url; trk("card_" + (send ? "sent" : "uploaded"), {});
      if (send) { if (j.sent) { hap("medium"); note("✅ Карточка в чате с ботом — перешли друзьям!"); } else note("Бот не смог прислать — нажми «Старт» в чате с @" + BOT); }
      return j.url;
    }).catch(function () { if (b) { b.textContent = old; b.disabled = false; } note("Нет связи — попробуй позже"); return null; });
  }
  function story() {
    if (!ver("7.8") || !tg.shareToStory) { note("Сторис доступны в свежем Telegram на телефоне. Сохрани картинку или пришли в чат 😉"); return; }
    upload(false).then(function (u) { if (!u) return; try { tg.shareToStory(u, { text: "Обгони меня в Lingo Brain 🧠 " + refLink() }); } catch (e) { note("Не вышло открыть сторис"); } });
  }
  function save() {
    if (ver("8.0") && tg.downloadFile) { upload(false).then(function (u) { if (u) try { tg.downloadFile({ url: u, file_name: "lingo-brain.jpg" }); } catch (e) { note("Не вышло — зажми картинку и сохрани"); } }); return; }
    try { var a = document.createElement("a"); a.href = CARD; a.download = "lingo-brain.jpg"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
    if (tg) note("Если не скачалось — зажми картинку и сохрани, или пришли в чат");
  }
  window.lbCard = function () {
    hap("medium"); trk("card_opened", {});
    preloadCardImgs();
    CARD_CUR_THEME = LB.isPremium() ? (COS.theme || "gold") : "classic";
    try { CARD = drawCard(CARD_CUR_THEME); CARD_URL = null; } catch (e) { note("Не вышло нарисовать карточку"); return; }
    var o = ov(); renderThemeBar(); $("cardImg").src = CARD; o.classList.add("on");
  };

  setTimeout(function () { ensureAchScreen(); applyCosmetics(); }, 0);
  setTimeout(function () { sync(true); }, 2200);
})();
