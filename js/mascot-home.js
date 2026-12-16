/* Lingo Brain v9.0: interactive mascot greeting on the home screen (with VIP pose & comeback tracking). Loaded after js/mascot-fx.js. */
(function () {
  "use strict";
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function name() {
    var u = document.getElementById("uname"), t = u ? (u.textContent || "").trim() : "";
    if (!t || t === "друг") { try { t = Telegram.WebApp.initDataUnsafe.user.first_name || ""; } catch (e) { t = ""; } }
    return t && t !== "друг" ? t : "";
  }
  function streak() { try { return window.currentStreak ? currentStreak() : ((window.S || {}).streak || 0); } catch (e) { return 0; } }
  function text(gap) {
    var n = name(), c = n ? ", " + n : "", s = streak(), h = new Date().getHours();
    if (gap >= 2) return pick(["С возвращением" + c + "! Соскучилась 😺 Начнём с лёгкой разминки?", "О, ты вернулся" + c + "! Без стресса: одна карточка, и уже молодец."]);
    if (s >= 2 && Math.random() < 0.5) return pick(["Серия " + s + " 🔥 Пара карточек, и она цела.", "Уже " + s + " дн. подряд 🔥 Держим темп, я рядом."]);
    if (h >= 5 && h < 12) return pick(["Доброе утро" + c + "! ☀️ Пара минут, и мозг проснётся.", "Утро" + c + "! Одна тема за кофе?"]);
    if (h >= 12 && h < 18) return pick(["Привет" + c + "! Готов к паре карточек?", "Хей" + c + "! Две минуты на язык, и свободен."]);
    if (h >= 18 && h < 23) return pick(["Добрый вечер" + c + "! Одна тема перед отдыхом?", "Вечер" + c + "! Лёгкая разминка, без подвигов."]);
    return pick(["Ночной заход" + c + "? 🌙 Давай что-нибудь лёгкое.", "Не спится" + c + "? Пара карточек, и спать 😴"]);
  }
  var TAP_LINES = [
    "Одна карточка за раз — и мозг сам втянется 🧠",
    "Не идеально, но регулярно — это суперсила ⚡",
    "Если устал, жми «Нет сил» — 45 секунд и серия жива 🪫",
    "Произноси вслух — память схватывает в 2 раза быстрее 🎙",
    "Ты уже молодец, что заглянул сегодня 💛"
  ];
  var tries = 0, lastGap = 0;
  function desiredPose() {
    return (window.LB && LB.isPremium && LB.isPremium()) ? "vip" : "start";
  }
  function buildHome(M, pose, msg) {
    var m = M(pose, msg);
    m.classList.add("home");
    m.addEventListener("click", function () {
      try { if (window.haptic) window.haptic("soft"); } catch (e) {}
      try { if (window.__v53 && window.__v53.pulse) window.__v53.pulse(m); } catch (e) {}
      var s = m.querySelector(".say");
      if (s) s.textContent = pick(TAP_LINES);
    });
    return m;
  }
  function syncPose() {
    var scr = document.getElementById("scr_home"), M = window.__v52 && window.__v52.mascot;
    if (!scr || !M) return;
    var cur = scr.querySelector(".lbm.home");
    if (!cur) return;
    var want = desiredPose();
    if (cur.getAttribute("data-pose") === want) return;
    var say = cur.querySelector(".say");
    var msg = (say && say.textContent) || text(lastGap);
    var next = buildHome(M, want, msg);
    if (cur.parentNode) cur.parentNode.replaceChild(next, cur);
  }
  function go() {
    var scr = document.getElementById("scr_home"), top = scr && scr.querySelector(".top"), M = window.__v52 && window.__v52.mascot;
    if (!scr || !top || !M) { if (tries++ < 40) setTimeout(go, 250); return; }
    if (scr.querySelector(".lbm.home")) { syncPose(); return; }
    var now = Date.now(), last = 0;
    try { last = +localStorage.getItem("lb_seen") || 0; localStorage.setItem("lb_seen", String(now)); } catch (e) {}
    var gap = last ? Math.floor((now - last) / 86400000) : 0;
    lastGap = gap;
    if (gap >= 2) {
      try {
        if (window.S) {
          S.feats = S.feats || {};
          S.feats.comeback = (S.feats.comeback || 0) + 1;
          if (window.save) save();
        }
      } catch (e) {}
    }
    var pose = desiredPose();
    var m = buildHome(M, pose, text(gap));
    top.parentNode.insertBefore(m, top.nextSibling);
    try { if (window.lbTrack) window.lbTrack("mascot_shown", { pose: pose === "vip" ? "home_vip" : "home", gap: gap }); } catch (e) {}
  }
  if (window.LB && LB.on) LB.on("premium", syncPose);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(go, 320); });
  else setTimeout(go, 320);
  window.__v54 = { go: go, syncPose: syncPose };
})();
