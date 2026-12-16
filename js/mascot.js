/* Lingo Brain v9.0 mascot (start / error / win / tired / focus / vip) + 1-step onboarding.
   Loaded after js/shell.js and js/mascot-img.js. Styles live in css/app.css. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var V3 = function () { return window.__v3 || {}; };
  var V5 = function () { return window.__v5 || {}; };
  function hap(t) { try { if (t === "success") Telegram.WebApp.HapticFeedback.notificationOccurred("success"); else Telegram.WebApp.HapticFeedback.impactOccurred(t || "light"); } catch (e) {} }
  function trk(ev, p) { try { if (window.lbTrack) window.lbTrack(ev, p || {}); } catch (e) {} }
  function E(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  // ---------- 1. Маскот (6 поз: start / error / win / tired / focus / vip) ----------
  var HV = "3", HI = {};
  var POSE = {
    start: { fb: "🧠", cls: "st", lines: ["Поехали! Пара минут — и готово.", "Одна карточка за раз. Я рядом.", "Начинаем с лёгкого, не спеши."] },
    error: { fb: "🧠", cls: "err", lines: ["Почти! Давай закрепим эти карточки.", "Ошибки — это и есть учёба. Ещё разок!", "Ничего, сейчас запомнится 🌱"] },
    win:   { fb: "🏆", cls: "win", lines: ["Красава! Мозг прокачан.", "Вот это да! XP засчитаны.", "Супер! Так и запоминается."] },
    tired: { fb: "☕", cls: "tired", lines: ["Нет сил? Норм. 3 лёгкие карточки — и серия цела.", "Медленно и с кофе. Минута — и свободен.", "Сегодня без подвигов. Просто тапай."] },
    focus: { fb: "⚡", cls: "focus", lines: ["Гиперфокус включён! Все карточки и XP ×1.5.", "Наушники на месте — разбираем всю тему целиком!", "Полный заряд! Прокачаем мозг на максимум."] },
    vip:   { fb: "👑", cls: "vip", lines: ["Lingo Plus активен — все 94 темы открыты!", "Щит серии готов, мозг в потоке ✨", "С тобой проект растёт. Поехали!"] }
  };
  var okImg = {};
  function hiUrl(pose) { return "assets/mascot/hd/" + pose + ".webp?v=" + HV; }
  function preloadHi(pose, cb) {
    if (HI[pose] === true || HI[pose] === false) { if (cb) cb(HI[pose]); return; }
    var i = new Image();
    i.onload = function () { HI[pose] = true; if (cb) cb(true); };
    i.onerror = function () { HI[pose] = false; if (cb) cb(false); };
    i.src = hiUrl(pose);
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function mascot(pose, text) {
    var p = POSE[pose] || POSE.start;
    var w = E("div", "lbm " + p.cls);
    w.setAttribute("data-pose", pose);
    var pic = E("div", "pic"); pic.setAttribute("aria-hidden", "true");
    if (okImg[pose] !== false) {
      var img = new Image(); img.alt = ""; img.decoding = "async"; img.width = 120; img.height = 120;
      img.src = HI[pose] === true ? hiUrl(pose) : ((window.LB_MASCOT || {})[pose] || hiUrl(pose));
      if (HI[pose] !== true) preloadHi(pose, function (ok) { if (ok && img.getAttribute("src") !== hiUrl(pose)) img.src = hiUrl(pose); });
      img.onload = function () { okImg[pose] = true; };
      img.onerror = function () { okImg[pose] = false; pic.innerHTML = '<span class="fb">' + p.fb + "</span>"; };
      pic.appendChild(img);
    } else pic.innerHTML = '<span class="fb">' + p.fb + "</span>";
    var say = E("div", "say"); say.setAttribute("role", "status"); say.textContent = text || pick(p.lines);
    w.appendChild(pic); w.appendChild(say);
    return w;
  }
  ["start", "error", "win", "tired", "focus", "vip"].forEach(function (k) {
    var i = new Image();
    i.onload = function () { okImg[k] = true; };
    i.onerror = function () { okImg[k] = false; };
    i.src = (window.LB_MASCOT || {})[k] || hiUrl(k);
  });
  function warmHi() { ["start", "error", "win", "tired", "focus", "vip"].forEach(function (k) { preloadHi(k); }); }
  if (document.readyState === "complete") setTimeout(warmHi, 1200); else window.addEventListener("load", function () { setTimeout(warmHi, 1200); });

  function plural(n, a, b, c) { n = Math.abs(n) % 100; var m = n % 10; if (n > 10 && n < 20) return c; if (m > 1 && m < 5) return b; if (m === 1) return a; return c; }

  // 1a. Начало урока и начало работы над ошибками
  function onPlay() {
    var body = $("v3body"), r = (V3().V || {}).run; if (!body || !r) return;
    if (body.querySelector(".lbm")) return;
    var pose = null;
    if (r.review && r.pos === 0) pose = "error";
    else if (!r.review && r.pos === 0 && !body.querySelector(".v3fb")) {
      var mode = r.mode || ((V3().V || {}).lastRun || {}).mode;
      var key = ((V3().V || {}).lastRun || {}).key;
      pose = (mode === "low" || key === "low") ? "tired" : (mode === "boost" ? "focus" : "start");
    }
    if (!pose) return;
    var n = (r.cards || []).length;
    body.insertBefore(mascot(pose, pose === "error" ? "Почти! Исправим " + n + " " + plural(n, "карточку", "карточки", "карточек") + " — и будет идеально." : null), body.firstChild);
    if (pose !== "start") trk("mascot_shown", { pose: pose });
  }

  // 1b. Шпаргалка перед уроком
  function onCheat() {
    var c = $("v3cheat"); if (!c || c.querySelector(".lbm")) return;
    c.insertBefore(mascot("start", "Сначала посмотри фразы. Учить не надо — просто прочитай."), c.firstChild);
  }

  // 1c. Финальный экран
  function onResult() {
    var scr = $("scr_result"), t = $("resTitle"), em = $("resEmoji"); if (!scr || !t) return;
    var old = scr.querySelector(".lbm"); if (old) old.parentNode.removeChild(old);
    if (em) em.style.display = "";
    var tt = t.textContent || "", good = /Идеально|Мозг прокачан/.test(tt);
    if (!good) {
      var me = mascot("error", pick(["Давай переделаем — второй раз всегда легче 😼", "Ошибки — это и есть учёба. Ещё раунд?"]));
      t.parentNode.insertBefore(me, t);
      trk("mascot_shown", { pose: "error_result" });
      return;
    }
    var m = mascot("win");
    if (em) { em.style.display = "none"; em.parentNode.insertBefore(m, em); } else t.parentNode.insertBefore(m, t);
    hap("success"); trk("mascot_shown", { pose: "win" });
  }

  function watch(id, fn) {
    var tries = 0;
    (function hook() {
      var el = $(id);
      if (!el) { if (tries++ < 80) setTimeout(hook, 250); return; }
      new MutationObserver(function () { try { fn(); } catch (e) { LB.report(e, "mascot:" + id); } }).observe(el, { childList: true });
    })();
  }
  watch("v3body", onPlay);
  watch("v3cheat", onCheat);
  LB.on("show", function (name) {
    if (name === "result") setTimeout(onResult, 0);
    if (name === "cheat") setTimeout(onCheat, 0);
    if (name === "play") setTimeout(onPlay, 0);
  });

  // ---------- 2. Онбординг в 1 шаг ----------
  var MAP = {
    es: { a0: { lvl: 1, ord: ["es.survive", "es.life"] }, a1: { lvl: 2, ord: ["es.life", "es.social", "es.survive"] } },
    en: { a0: { lvl: 0, ord: ["en.barriers", "en.social"] }, a1: { lvl: 4, ord: ["en.interview", "en.barriers"] } }
  };
  function saveP(P) {
    try { if (V5().saveP) return V5().saveP(); } catch (e) {}
    try { localStorage.setItem("lingo_p", JSON.stringify(P)); } catch (e) {}
  }
  function openOnb() {
    if ($("lbonb")) return;
    var lang = "es";
    var o = E("div", "lbonb"); o.id = "lbonb"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "lbonbH");
    var inner = E("div", "lbonb-in");
    inner.appendChild(mascot("start", "Привет! Я Lingo Brain. Один вопрос — и начинаем."));
    var h = E("h1"); h.id = "lbonbH"; h.textContent = "С чего начнём?"; inner.appendChild(h);
    var lg = E("div", "lang"); lg.setAttribute("role", "group"); lg.setAttribute("aria-label", "Язык");
    [["es", "🇪🇸 Испанский"], ["en", "🇬🇧 Английский"]].forEach(function (x) {
      var b = E("button"); b.type = "button"; b.textContent = x[1]; b.setAttribute("aria-pressed", x[0] === lang ? "true" : "false");
      b.onclick = function () { lang = x[0]; hap("light"); [].forEach.call(lg.children, function (c) { c.setAttribute("aria-pressed", c === b ? "true" : "false"); }); subs(); };
      lg.appendChild(b);
    });
    inner.appendChild(lg);
    function big(icName, t, id) {
      var ico = window.lbIcon || function () { return ""; };
      var b = E("button", "big", '<span class="e" aria-hidden="true">' + ico(icName) + '</span><span class="big-txt"><b></b><small></small></span><span class="go" aria-hidden="true">' + ico("chevron") + "</span>");
      b.type = "button"; b.querySelector("b").textContent = t; b.setAttribute("data-lv", id); b.onclick = function () { done(id); }; inner.appendChild(b); return b;
    }
    var bA0 = big("seed", "Я с нуля (A0)", "a0"), bA1 = big("rocket", "Уже знаю базу (A1+)", "a1");
    function subs() {
      bA0.querySelector("small").textContent = lang === "es" ? "Hola, числа, супермаркет — по шагам" : "Самые простые фразы, без стресса";
      bA1.querySelector("small").textContent = lang === "es" ? "Документы, аренда, общение — от A1" : "Собеседования и работа — от B1";
    }
    subs();
    var p = E("p", "lbonb-note"); p.textContent = "Первый урок каждого блока открыт сразу. Язык и уровень можно поменять в «Прогрессе»."; inner.appendChild(p);
    o.appendChild(inner);
    document.body.appendChild(o);
    setTimeout(function () { try { bA0.focus(); } catch (e) {} }, 50);

    function done(id) {
      var P = V5().P || {}, m = MAP[lang][id];
      P.lang = lang; P.lvl = P.lvl || {}; P.lvl[lang] = m.lvl; P.ord = P.ord || {}; P.ord[lang] = m.ord; P.goal = id === "a0" ? "start" : "base"; P.onb = 1; P.onb1 = 1;
      saveP(P); hap("success");
      trk("onboarding_done", { track: lang, level: id, variant: "1step" });
      if (o.parentNode) o.parentNode.removeChild(o);
      try { if (V5().setTr) V5().setTr(lang); else if (V3().setTrack) V3().setTrack(lang); } catch (e) {}
      try { window.renderHome(); } catch (e) {}
      var go = V5().go, wr = V5().whenReady, started = false;
      function once() { if (started) return; started = true; try { go(); } catch (e) { LB.report(e, "onb:go"); } }
      if (!go) return;
      if (wr) wr(once);
      var tries = 0;
      (function fast() {
        if (started) return;
        try {
          var nt = V5().nextTopic && V5().nextTopic(lang), tp = V3().V && V3().V.topics;
          if (nt && tp && tp[nt.tp.id]) return once();
        } catch (e) {}
        if (tries++ < 40) setTimeout(fast, 200);
      })();
    }
  }

  LB.on("need_onb", openOnb);
  window.__v52 = { mascot: mascot, openOnb: openOnb };
  if (V5().isNeedOnb && V5().isNeedOnb()) openOnb();
})();
