/* Lingo Brain v8.0: Hero «Следующая тема», повторение ошибок (SRS), напоминания,
   выбор языка/уровня в «Прогрессе», подсказки. */
(function () {
  "use strict";
  var PK = "lingo_p", RK = "lingo_rv", FK = "lingo_friends";
  var STEPS = [1, 3, 7], HOURS = [9, 13, 19, 21];
  var ico = function (n, c) { return window.lbIcon ? window.lbIcon(n, c) : ""; };
  function $(id) { return document.getElementById(id); }
  function E(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rd(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function hap(t) { try { var h = window.tg && window.tg.HapticFeedback; if (!h) return; if (t === "success" || t === "error" || t === "warning") h.notificationOccurred(t); else h.impactOccurred(t || "light"); } catch (e) {} }
  function msg(t) { try { window.toast(t); } catch (e) {} }
  function trk(ev, p) { try { if (window.lbTrack) window.lbTrack(ev, p || {}); } catch (e) {} }
  function V3() { return window.__v3 || {}; }
  function V() { return V3().V || {}; }
  function pad(h) { return (h < 10 ? "0" : "") + h; }
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : (m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); }
  function rank(lv) { var m = String(lv || "").toUpperCase().match(/[ABC][0-2]/); return m ? (({ A0: 1, A1: 2, A2: 3, B1: 4, B2: 5, C1: 6, C2: 7 })[m[0]] || 0) : 0; }
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }

  var P = rd(PK, {}); if (!P || typeof P !== "object") P = {};
  if (!P.tips) P.tips = {}; if (!P.seen) P.seen = {}; if (!P.rem) P.rem = { on: false, hour: 19 };
  function saveP() { wr(PK, P); }
  var RV = rd(RK, {}); if (!RV || typeof RV !== "object") RV = {};
  function saveRV() { wr(RK, RV); }

  function lang() { return P.lang === "en" || P.lang === "es" ? P.lang : null; }
  window.lbLang = lang;
  function setTr(l) { try { V().track = l; if (V3().setTrack) V3().setTrack(l); } catch (e) {} }

  // ---------- Каталог: язык -> блок -> тема ----------
  function track(l) { var v = V(); if (!v.cat || !v.cat.tracks) return null; return v.cat.tracks.filter(function (t) { return t.id === l; })[0] || null; }
  function blocks(l) { var t = track(l); return t ? t.blocks.slice().sort(function (a, b) { return a.order - b.order; }) : []; }
  function ready(tp) { var v = V(); return tp.status === "ready" && !!(v.topics && v.topics[tp.id]); }
  function passed(id) { try { return !!V3().isPassed(id); } catch (e) { return false; } }
  function opened(id) { try { return V3().isOpen ? !!V3().isOpen(id) : true; } catch (e) { return true; } }
  function order(l) {
    var bs = blocks(l), pref = (P.ord && P.ord[l]) || [], out = [];
    pref.forEach(function (id) { bs.forEach(function (b) { if (b.id === id && out.indexOf(b) < 0) out.push(b); }); });
    bs.forEach(function (b) { if (out.indexOf(b) < 0) out.push(b); });
    return out;
  }
  function nextTopic(l) {
    var bs = order(l), min = (P.lvl && P.lvl[l]) || 0;
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i], cand = [];
      b.topics.forEach(function (tp, j) { if (ready(tp) && !passed(tp.id) && opened(tp.id)) cand.push({ tp: tp, block: b, n: j + 1, total: b.topics.length }); });
      if (cand.length) return cand.filter(function (c) { return rank(c.tp.level) >= min; })[0] || cand[0];
    }
    return null;
  }
  function anyProgress(l) {
    var s = window.S || {}, hit = false;
    Object.keys(s.best || {}).forEach(function (k) { if (k.split(":")[0] === l) hit = true; });
    Object.keys(P.seen).forEach(function (k) { if (k.split(".")[0] === l) hit = true; });
    if (!hit) blocks(l).forEach(function (b) { b.topics.forEach(function (tp) { if (passed(tp.id)) hit = true; }); });
    return hit;
  }
  function cardsN(t) { var v = V(), m = v.cfg && v.cfg.energyModes && v.cfg.energyModes.normal; return Math.min((m && m.cards) || 5, t.cards.length); }

  // ---------- Ожидание загрузки тем ----------
  var readyQ = [], isReady = false, ticks = 0;
  function hasUsableTopics() {
    var v = V(); if (!v.cat || !v.cat.tracks || !v.topics) return false;
    var nt = nextTopic(lang() || "es");
    if (nt && v.topics[nt.tp.id]) return true;
    return Object.keys(v.topics).length >= 6;
  }
  function allLoaded() {
    var v = V(), ok = true; if (!v.cat || !v.cat.tracks || !v.topics) return false;
    v.cat.tracks.forEach(function (t) { t.blocks.forEach(function (b) { b.topics.forEach(function (tp) { if (tp.status === "ready" && tp.file && !v.topics[tp.id]) ok = false; }); }); });
    return ok;
  }
  function whenReady(fn) { if (isReady) fn(); else readyQ.push(fn); }
  function poll() {
    if (allLoaded() || hasUsableTopics() || (V().cat && ticks >= 30) || ticks >= 100) {
      isReady = true; var q = readyQ; readyQ = [];
      q.forEach(function (f) { try { f(); } catch (e) { LB.report(e, "learn:ready"); } });
      if (window.current === "home") home();
      return;
    }
    ticks++; setTimeout(poll, 180);
  }

  // ---------- Запуск следующей темы ----------
  function go() {
    var l = lang() || "es", nt = nextTopic(l);
    if (!nt) { window.show("catalog"); return; }
    var id = nt.tp.id, t = V().topics[id], first = !P.seen[id];
    P.seen[id] = 1; saveP(); hap("medium"); setTr(t.track);
    window.LAST = { lang: t.track, topic: id };
    trk("topic_selected", { topic_id: id, track: t.track, level: t.level || null, via: "hero" });
    try { if (first && t.cheatsheet && t.cheatsheet.length) V3().openCheat(id); else V3().runTopicCards(id, "normal"); }
    catch (e) { try { V3().openTopic(id); } catch (e2) { window.show("catalog"); } }
  }

  // ---------- Повторение ошибок (SRS: 1 -> 3 -> 7 дней) ----------
  window.lbOnGrade = function (card, ok, run) {
    if (!card || !card.topicId || !(card.idx >= 0)) return;
    var k = card.topicId + "#" + card.idx, d = today();
    if (run && !run.__v5bad) run.__v5bad = {};
    if (!ok) { RV[k] = [0, d]; if (run) run.__v5bad[k] = 1; saveRV(); return; }
    if (run && run.__v5bad[k]) return;
    var e = RV[k]; if (!e || e[1] > d) return;
    var box = e[0] + 1;
    if (box > STEPS.length) delete RV[k]; else RV[k] = [box, d + STEPS[box - 1]];
    saveRV();
  };
  function dueCards(l) {
    var v = V(), d = today(), out = []; if (!v.topics) return out;
    Object.keys(RV).forEach(function (k) {
      var e = RV[k], i = k.lastIndexOf("#"); if (!e || e[1] > d || i < 0) return;
      var t = v.topics[k.slice(0, i)], idx = +k.slice(i + 1); if (!t || !t.cards || !t.cards[idx]) return;
      if (l && t.track !== l) return;
      out.push({ t: t, c: t.cards[idx], due: e[1] });
    });
    out.sort(function (a, b) { return a.due - b.due; });
    return out.slice(0, 8);
  }
  function runReview() {
    var list = dueCards(lang());
    if (!list.length) { msg("Ошибок для повторения нет"); home(); return; }
    var cards = list.map(function (x) { return V3().prep(x.t, x.c); });
    window.LAST = { lang: list[0].t.track, topic: "review" };
    try { V().lastRun = { key: "review", fn: runReview }; } catch (e) {}
    hap("medium");
    V3().startRun({ cards: cards, topicId: null, mult: 1, seconds: 0, title: "Повторение" });
  }

  // ---------- Подсказка на каталоге при первом входе ----------
  var TIPS = {
    catalog: "Нажми на любую доступную тему, чтобы начать. Следующая открывается после 60% верных ответов."
  };
  function tip(name) {
    var old = $("v5tip"); if (old && old.getAttribute("data-n") !== name) old.parentNode.removeChild(old);
    if (!TIPS[name] || P.tips[name] || $("lbonb") || $("v5tip")) return;
    var anchor = $("v3cat"); if (!anchor) return;
    var t = E("div", "v5tip", "<span>" + esc(TIPS[name]) + "</span>" + ico("close", "tip-x"));
    t.id = "v5tip"; t.setAttribute("data-n", name);
    t.onclick = function () { P.tips[name] = 1; saveP(); hap("light"); if (t.parentNode) t.parentNode.removeChild(t); };
    anchor.parentNode.insertBefore(t, anchor);
  }

  // ---------- Главная (дистиллированная архитектура: 1 экран = 1 задача) ----------
  function buildHome() {
    var hm = $("scr_home"); if (!hm || $("v5hero")) return;
    var goal = hm.querySelector(".goal"), quick = hm.querySelector(".quick"), row = hm.querySelector(".v3row");
    var anchor = goal || quick || hm.querySelector(".home-course");
    if (!anchor) return;
    var hero = E("button", "v5hero"); hero.id = "v5hero"; hero.type = "button";
    var rv = E("button", "v5rev"); rv.id = "v5rev"; rv.type = "button"; rv.style.display = "none"; rv.onclick = runReview;
    var mini = E("div", "v5mini",
      '<button type="button" id="v5low"><span class="mi">' + ico("battery") + '</span><span>Нет сил</span></button>' +
      '<button type="button" id="v5sur"><span class="mi">' + ico("gift") + '</span><span>Сюрприз</span></button>' +
      '<button type="button" id="v5warm"><span class="mi">' + ico("bolt") + '</span><span>Разминка</span></button>');
    mini.id = "v5mini";
    // Hero sits above compact Goal strip -> Mistake review -> Quick rail -> Course bar
    anchor.parentNode.insertBefore(hero, anchor);
    var afterGoal = goal ? goal.nextSibling : anchor;
    anchor.parentNode.insertBefore(rv, afterGoal);
    anchor.parentNode.insertBefore(mini, afterGoal);
    if (quick) quick.style.display = "none";
    if (row) row.style.display = "none";
    $("v5low").onclick = function () { try { V3().lowEnergy(); } catch (e) {} };
    $("v5sur").onclick = function () { try { V3().surprise(); } catch (e) {} };
    $("v5warm").onclick = function () { try { window.quickRound(); } catch (e) {} };
    var hc = $("homeCourse");
    var sw = E("button", "v5sw"); sw.id = "v5sw"; sw.type = "button"; sw.onclick = switchLang;
    if (hc) hc.appendChild(sw); else hm.appendChild(sw);
  }
  function switchLang() {
    var l = lang() === "es" ? "en" : "es"; P.lang = l; saveP(); setTr(l); hap("medium");
    msg(l === "en" ? "🇬🇧 Активный язык: английский" : "🇪🇸 Активный язык: испанский");
    if (P.rem.on) setRem(true, P.rem.hour, true);
    window.renderHome();
  }
  function home() {
    var hero = $("v5hero"); if (!hero) return;
    var l = lang(), v = V();
    ["es", "en"].forEach(function (x) { var c = document.querySelector("#scr_home .track." + x); if (c) c.style.display = !l || l === x ? "" : "none"; });
    var sw = $("v5sw");
    if (sw) {
      sw.style.display = l ? "" : "none";
      sw.innerHTML = l === "es"
        ? '<span>🇬🇧 Английский</span>' + ico("swap")
        : '<span>🇪🇸 Испанский</span>' + ico("swap");
      sw.setAttribute("aria-label", l === "es" ? "Переключиться на английский" : "Переключиться на испанский");
    }
    var rv = $("v5rev");
    if (!isReady || !v.cat) {
      hero.className = "v5hero wait";
      hero.innerHTML = isReady
        ? '<span class="t">Темы не загрузились</span><span class="s">Проверь интернет и нажми, чтобы открыть каталог</span>'
        : '<span class="t">Загружаю темы…</span><span class="s">Пара секунд</span>';
      hero.onclick = isReady ? function () { window.show("catalog"); } : null;
      rv.style.display = "none"; return;
    }
    var nt = nextTopic(l || "es");
    hero.className = "v5hero";
    if (!nt) {
      hero.innerHTML = '<span class="k">ГОТОВО</span><span class="t">Весь курс пройден</span><span class="s">Повторяй ошибки и заглядывай в «Темы»</span>';
      hero.onclick = function () { window.show("catalog"); };
    } else {
      var t = v.topics[nt.tp.id], cheat = !P.seen[nt.tp.id] && t.cheatsheet && t.cheatsheet.length, n = cardsN(t);
      hero.innerHTML = '<span class="k">' + (anyProgress(l || "es") ? "ПРОДОЛЖИТЬ" : "НАЧАТЬ") + '</span><span class="t">' + esc(nt.tp.title) + '</span><span class="s">' + esc(nt.block.title) + " · тема " + nt.n + " из " + nt.total + " · " + (cheat ? "шпаргалка + " : "") + n + " " + plural(n, "карточка", "карточки", "карточек") + "</span>";
      hero.onclick = go;
      var b = nt.block, d = b.topics.filter(function (x) { return passed(x.id); }).length, el = $("dots_" + nt.tp.id.split(".")[0]);
      if (el && window.dots) {
        el.innerHTML = window.dots(d, b.topics.length);
        var bl = el.parentNode.querySelector(".v5bl"); if (!bl) { bl = E("small", "v5bl"); el.parentNode.insertBefore(bl, el.nextSibling); }
        bl.textContent = b.title + ": " + d + " из " + b.topics.length;
      }
    }
    var due = dueCards(l).length;
    rv.style.display = due ? "" : "none";
    rv.innerHTML =
      '<span class="rev-ic" aria-hidden="true">' + ico("refresh") + "</span>" +
      '<span class="x">Повторить ошибки<small>' + due + " " + plural(due, "карточка ждёт", "карточки ждут", "карточек ждут") + " повторения</small></span>" +
      '<span class="n">' + due + "</span>";
  }

  // ---------- Прогресс: группировка в единые блоки ----------
  var LVL_PRESETS = {
    es: [
      { id: "a0", label: "С нуля (A0)", lvl: 1, ord: ["es.survive", "es.life"] },
      { id: "a1", label: "Знаю базу (A1+)", lvl: 2, ord: ["es.life", "es.social", "es.survive"] }
    ],
    en: [
      { id: "a0", label: "Базовый (B1)", lvl: 0, ord: ["en.barriers", "en.social"] },
      { id: "a1", label: "Собесы и IT (B2+)", lvl: 4, ord: ["en.interview", "en.barriers"] }
    ]
  };
  function friendsN() { var f = rd(FK, null); return f && f.list && f.list.length ? f.list.length : 0; }
  function buildProfile() {
    var prof = $("scr_profile"); if (!prof || $("v5prof")) return;
    var navGroup = $("profNavGroup") || prof;
    var setGroup = $("profSettingsGroup") || prof;

    var w = E("button", "v5lnk", '<span class="e">' + ico("book") + '</span><span class="x">Мои слова<small id="v5pWS">Все слова из карточек</small></span><span class="go">' + ico("chevron") + "</span>");
    w.id = "v5pWords"; w.type = "button";
    var f = E("button", "v5lnk", '<span class="e">' + ico("users") + '</span><span class="x">Друзья<small id="v5pFrS"></small></span><span class="go">' + ico("chevron") + "</span>");
    f.id = "v5pFr"; f.type = "button";
    w.onclick = function () { hap("light"); window.show("words"); };
    f.onclick = function () { hap("light"); window.show("friends"); };
    navGroup.appendChild(w);
    navGroup.appendChild(f);

    var lvlBox = E("div", "v5prof-item",
      '<div class="v5ph"><span class="e">' + ico("globe") + '</span><div><b>Язык и уровень старта</b><p>Активный трек и стартовая точка на главной</p></div></div>' +
      '<div class="v5seg-grid" id="v5langChips"></div><div class="v5seg-grid" id="v5lvlChips"></div>');
    lvlBox.id = "v5lvlBox";
    var box = E("div", "v5prof-item",
      '<div class="v5ph"><span class="e">' + ico("bell") + '</span><div><b>Напоминание в Telegram</b><p>Раз в день, только если не было раунда</p></div></div>' +
      '<div class="v5rem-grid" id="v5remChips"></div><p class="v5st" id="v5remSt"></p>');
    box.id = "v5prof";
    var homeRow = E("div", "v5prof-item v3fz",
      '<span class="e" aria-hidden="true">' + ico("phone") + '</span>' +
      '<div class="v3fz-txt"><b>Ярлык на экран телефона</b><p>Запуск Lingo Brain в 1 тап, как приложение</p></div>' +
      '<button type="button" class="v3fz-btn" id="v5homeBtn">Добавить</button>');
    homeRow.id = "v5homeRow";
    homeRow.style.display = "none";
    setGroup.insertBefore(lvlBox, setGroup.firstChild);
    setGroup.insertBefore(box, lvlBox.nextSibling);
    setGroup.appendChild(homeRow);
  }
  var homeChecked = false, homeEvBound = false;
  function checkHomeScreen() {
    var row = $("v5homeRow"), btn = $("v5homeBtn");
    if (!row || !btn) return;
    var tw = window.tg || (window.Telegram && window.Telegram.WebApp);
    if (!tw || typeof tw.addToHomeScreen !== "function" || !(window.ver && window.ver("8.0"))) {
      row.style.display = "none";
      return;
    }
    if (!homeEvBound) {
      homeEvBound = true;
      btn.onclick = function () {
        hap("medium");
        trk("home_screen_prompt", {});
        try { tw.addToHomeScreen(); } catch (e) {}
      };
      try {
        if (tw.onEvent) {
          tw.onEvent("homeScreenAdded", function () {
            row.style.display = "none";
            hap("success");
            trk("home_screen_added", {});
            msg("Ярлык добавлен на экран телефона");
          });
        }
      } catch (e) {}
    }
    if (homeChecked) return;
    homeChecked = true;
    if (typeof tw.checkHomeScreenStatus === "function") {
      try {
        tw.checkHomeScreenStatus(function (st) {
          row.style.display = (st === "missed" || st === "unknown") ? "" : "none";
        });
      } catch (e) {
        row.style.display = "none";
      }
    } else {
      row.style.display = "";
    }
  }
  function renderLvlBox() {
    var lc = $("v5langChips"), vc = $("v5lvlChips");
    if (!lc || !vc) return;
    var curL = lang() || "es";
    var curLvl = (P.lvl && P.lvl[curL] != null) ? P.lvl[curL] : (curL === "es" ? 1 : 0);
    lc.innerHTML = "";
    [["es", "🇪🇸 Испанский"], ["en", "🇬🇧 Английский"]].forEach(function (x) {
      var b = E("button", "v5chip" + (curL === x[0] ? " on" : ""), x[1]); b.type = "button";
      b.onclick = function () {
        if (curL === x[0]) return;
        P.lang = x[0]; saveP(); setTr(x[0]); hap("light");
        renderLvlBox(); window.renderHome();
        msg(x[0] === "en" ? "🇬🇧 Активный язык: английский" : "🇪🇸 Активный язык: испанский");
      };
      lc.appendChild(b);
    });
    vc.innerHTML = "";
    LVL_PRESETS[curL].forEach(function (pr) {
      var active = (pr.id === "a1") ? (curLvl >= pr.lvl) : (curLvl < LVL_PRESETS[curL][1].lvl);
      var b = E("button", "v5chip" + (active ? " on" : ""), pr.label); b.type = "button";
      b.onclick = function () {
        P.lvl = P.lvl || {}; P.lvl[curL] = pr.lvl;
        P.ord = P.ord || {}; P.ord[curL] = pr.ord;
        saveP(); hap("success"); renderLvlBox(); window.renderHome();
        msg("Уровень обновлён: " + pr.label);
      };
      vc.appendChild(b);
    });
  }
  function renderProf() {
    renderLvlBox();
    renderRem();
    checkHomeScreen();
    var n = friendsN(), s = $("v5pFrS"); if (s) s.textContent = n ? n + " " + plural(n, "друг", "друга", "друзей") + " · рейтинг недели" : "Позови друзей и соревнуйтесь по XP";
    try { var wc = V3().wCounts(); if (wc && wc.learned != null) $("v5pWS").textContent = "Учу: " + (wc.learning || 0) + " · выучено: " + wc.learned; } catch (e) {}
  }
  function renderRem() {
    var ch = $("v5remChips"); if (!ch) return; ch.innerHTML = "";
    HOURS.forEach(function (h) {
      var b = E("button", "v5chip" + (P.rem.on && P.rem.hour === h ? " on" : ""), pad(h) + ":00");
      b.type = "button"; b.onclick = function () { setRem(true, h); }; ch.appendChild(b);
    });
    var off = E("button", "v5chip" + (P.rem.on ? "" : " on"), "Выкл");
    off.type = "button"; off.onclick = function () { if (P.rem.on) setRem(false, P.rem.hour); }; ch.appendChild(off);
    $("v5remSt").textContent = P.rem.on ? "Включено: каждый день в " + pad(P.rem.hour) + ":00" : "Выключено. Выбери удобное время";
  }
  function syncRemind(rem) {
    if (!rem || typeof rem !== "object") return;
    P.rem = { on: !!rem.enabled, hour: Number.isFinite(Number(rem.hour)) ? Number(rem.hour) : 19 };
    saveP();
    if (window.current === "profile") renderRem();
  }
  function api() { try { var u = V().cfg.analytics.statsUrl; if (u) return u.replace(/\/api\/event$/, ""); } catch (e) {} return "https://lingo-brain-bot.lingobrain.workers.dev"; }
  var remBusy = false;
  function setRem(on, hour, quiet) {
    if (remBusy) return;
    var tg = window.tg, init = tg && tg.initData;
    if (!init) { if (!quiet) msg("Напоминания работают только внутри Telegram"); return; }
    remBusy = true; if ($("v5remSt")) $("v5remSt").textContent = "Сохраняю…";
    function done(ok, j) {
      remBusy = false;
      if (ok) { P.rem = { on: !!j.enabled, hour: j.hour }; saveP(); if (!quiet) { hap("success"); msg(j.enabled ? "Напомню в " + pad(j.hour) + ":00" : "Напоминание выключено"); } }
      else if (!quiet) { hap("error"); msg("Не получилось сохранить, попробуй ещё раз"); }
      renderRem();
    }
    function send() {
      fetch(api() + "/api/remind", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ initData: init, on: !!on, hour: hour, tz: -new Date().getTimezoneOffset(), lang: lang() || "es" }) })
        .then(function (r) { return r.json().catch(function () { return null; }); })
        .then(function (j) { done(!!(j && j.ok), j); })
        .catch(function () { done(false); });
    }
    if (on && !quiet && tg.requestWriteAccess && window.ver && window.ver("6.9")) { try { tg.requestWriteAccess(function () { send(); }); return; } catch (e) {} }
    send();
  }

  // ---------- Вкладки и кнопка «Назад» ----------
  function navBtn(g) { return document.querySelector('.nav [data-go="' + g + '"]'); }
  function buildNav() {
    var nav = document.querySelector(".nav"); if (!nav) return;
    var w = navBtn("words"); if (w) w.style.display = "none";
    var c = navBtn("catalog"), h = navBtn("home"); if (c && h && h.nextSibling !== c) nav.insertBefore(c, h.nextSibling);
    navFriends();
  }
  function navFriends() { var f = navBtn("friends"); if (f) f.style.display = friendsN() > 0 ? "" : "none"; }
  function navOn(g) { var nb = document.querySelectorAll(".nav button"); for (var i = 0; i < nb.length; i++) nb[i].classList.toggle("on", nb[i].getAttribute("data-go") === g); }
  function buildBack() {
    ["scr_words", "scr_friends"].forEach(function (id) {
      var h = document.querySelector("#" + id + " .header"); if (!h || h.querySelector(".v5bk")) return;
      var b = E("button", "iconbtn v5bk", ico("back")); b.type = "button"; b.setAttribute("aria-label", "Назад"); b.onclick = function () { window.goBack(); }; h.insertBefore(b, h.firstChild);
    });
  }

  // ---------- Онбординг (делегируется в mascot.js #lbonb) ----------
  function isFresh() { var s = window.S || {}; return !(s.rounds > 0) && !(s.xp > 0); }
  function onbOpen() {
    if (window.__v52 && window.__v52.openOnb) { window.__v52.openOnb(); return; }
    LB.emit("need_onb");
  }
  function inferLang() {
    if (lang()) return;
    var s = window.S || {}, c = { es: 0, en: 0 };
    Object.keys(s.best || {}).forEach(function (k) { var p = k.split(":")[0]; if (c[p] != null) c[p]++; });
    ["es", "en"].forEach(function (l) { blocks(l).forEach(function (b) { b.topics.forEach(function (tp) { if (passed(tp.id)) c[l] += 2; }); }); });
    P.lang = c.en > c.es ? "en" : "es"; saveP(); setTr(P.lang);
  }

  // ---------- Хуки навигации ----------
  LB.on("home", home);
  LB.on("show", function (name) {
    if (name !== "quiz" && name !== "play" && window.hideSheet) window.hideSheet();
    if (name === "words" || name === "friends") navOn("profile");
    if (name === "topic" || name === "cheat") navOn("catalog");
    if (name === "profile") renderProf();
    if (name === "catalog") whenReady(function () { if (window.current === "catalog") tip("catalog"); });
    if (name !== "home" && name !== "catalog") { var t = $("v5tip"); if (t && t.parentNode) t.parentNode.removeChild(t); }
    navFriends();
  });
  LB.handle("back", function () { if (window.current === "words" || window.current === "friends") { window.show("profile"); return true; } return false; });

  // ---------- Старт ----------
  var needOnb = false;
  function init() {
    buildHome(); buildProfile(); buildNav(); buildBack();
    if (!P.onb) {
      if (isFresh()) { needOnb = true; setTimeout(onbOpen, 0); }
      else { P.onb = 1; saveP(); whenReady(inferLang); }
    } else if (!lang()) whenReady(inferLang);
    whenReady(function () { if (lang()) setTr(lang()); });
    poll();
    if (window.current === "home") window.renderHome();
  }
  window.__v5 = { P: P, RV: RV, nextTopic: nextTopic, dueCards: dueCards, runReview: runReview, onbOpen: onbOpen, home: home, today: today, saveP: saveP, setTr: setTr, go: go, whenReady: whenReady, syncRemind: syncRemind, renderLvlBox: renderLvlBox, isNeedOnb: function () { return needOnb && !P.onb; } };
  init();
})();
