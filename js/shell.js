/* Lingo Brain v8.0 shell: crisp SVG 4-tab dock, touch targets >= 44px, a11y,
   offline banner, hero variant A, compact header, strict 1-CTA post-round review. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var V5 = function () { return window.__v5 || {}; };
  var V3 = function () { return window.__v3 || {}; };
  var ico = function (n, c) { return window.lbIcon ? window.lbIcon(n, c) : ""; };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function plural(n, a, b, c) { n = Math.abs(n) % 100; var m = n % 10; if (n > 10 && n < 20) return c; if (m > 1 && m < 5) return b; if (m === 1) return a; return c; }
  function hap(t) { try { Telegram.WebApp.HapticFeedback.impactOccurred(t || "light"); } catch (e) {} }
  function st() { try { return window.S || {}; } catch (e) { return {}; } }

  // Keep #v51css reduced-motion safety override (also asserted by E2E)
  var stEl = document.createElement("style");
  stEl.id = "v51css";
  stEl.textContent = "@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}";
  document.head.appendChild(stEl);

  // ---------- 1. Navigation: always 4 tabs with bespoke SVG icons ----------
  var TABS = [
    ["home", "home", "Главная"],
    ["catalog", "book", "Темы"],
    ["profile", "chart", "Прогресс"],
    ["friends", "users", "Друзья"]
  ];
  var PARENT = { words: "profile", ach: "profile", topic: "catalog", track: "catalog", topics: "catalog" };
  function nav(g) {
    var n = document.querySelector(".nav"); if (!n) return;
    n.setAttribute("aria-label", "Основное меню");
    TABS.forEach(function (t) {
      var b = n.querySelector('button[data-go="' + t[0] + '"]');
      if (!b) { b = document.createElement("button"); b.setAttribute("data-go", t[0]); b.onclick = function () { window.show(t[0]); }; }
      if (b.getAttribute("data-v80") !== "1") {
        b.innerHTML = '<span class="i" aria-hidden="true">' + ico(t[1]) + "</span><span>" + t[2] + "</span>";
        b.setAttribute("data-v80", "1");
        b.type = "button";
      }
      b.style.display = "";
      n.appendChild(b);
    });
    Array.prototype.forEach.call(n.querySelectorAll("button"), function (b) {
      var go = b.getAttribute("data-go");
      if (!TABS.some(function (t) { return t[0] === go; })) { b.style.display = "none"; return; }
      var on = go === (PARENT[g] || g);
      b.classList.toggle("on", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }

  // ---------- 2. Header: only the streak chip next to the name ----------
  function header() {
    var ch = document.querySelector(".top .chips"); if (!ch) return;
    Array.prototype.forEach.call(ch.children, function (c) {
      var keep = !!c.querySelector("#streak");
      c.classList.toggle("v51off", !keep);
      if (keep) { var n = (window.currentStreak ? window.currentStreak() : (st().streak || 0)); c.setAttribute("aria-label", "Серия: " + n + " " + plural(n, "день", "дня", "дней")); }
    });
    var sub = $("goalSub"); if (!sub) return;
    var line = $("v51st");
    if (!line) { line = document.createElement("div"); line.id = "v51st"; sub.parentNode.insertBefore(line, sub.nextSibling); }
    var s = st(), f = s.freezes || 0, xp = s.xp || 0;
    line.innerHTML =
      '<span class="st-it">' + ico("snow") + "<span>" + f + " " + plural(f, "заморозка", "заморозки", "заморозок") + "</span></span>" +
      '<span class="st-sep" aria-hidden="true">·</span>' +
      '<span class="st-it">' + ico("bolt") + "<span>" + xp + " XP</span></span>";
  }

  // ---------- 3. Hero variant A ----------
  function passedId(id) {
    try { if (V3().isPassed) return !!V3().isPassed(id); } catch (e) {}
    var p = st().passed; return !!(p && p.indexOf && p.indexOf(id) >= 0);
  }
  function hero() {
    var h = $("v5hero"); if (!h || /\bwait\b/.test(h.className)) { if (h) h.classList.remove("v51a"); return; }
    var l = (window.LAST && LAST.lang) || "es", nt = null;
    try { var P = V5().P; if (P && P.lang) l = P.lang; } catch (e) {}
    try { nt = V5().nextTopic ? V5().nextTopic(l) : null; } catch (e) { nt = null; }
    if (!nt || !nt.tp || !nt.block) { h.classList.remove("v51a"); return; }
    var k = h.querySelector(".k"), start = k && /НАЧАТЬ/.test(k.textContent);
    var tps = nt.block.topics || [], i = tps.indexOf(nt.tp) + 1, n = tps.length || 1;
    if (i < 1) { for (var j = 0; j < tps.length; j++) if (tps[j].id === nt.tp.id) i = j + 1; }
    var done = tps.filter(function (x) { return passedId(x.id); }).length, pct = Math.round(done / n * 100);
    var label = start ? "Начать" : "Продолжить";
    h.classList.add("v51a");
    h.setAttribute("aria-label", label + ": " + nt.tp.title + ", тема " + Math.max(i, 1) + " из " + n + ", около 2 минут");
    var seg = "";
    if (n <= 12) { seg = '<span class="v51seg">'; for (var q = 0; q < n; q++) { var tq = tps[q] || {}; seg += '<i class="' + (passedId(tq.id) ? "d" : (q === i - 1 ? "c" : "")) + '"></i>'; } seg += "</span>"; }
    else seg = '<span class="v51bar"><i style="width:' + pct + '%"></i></span>';
    h.innerHTML =
      '<span class="v51h" aria-hidden="true">' +
      '<span class="v51m"><span>' + esc(nt.block.title || "") + "</span><b>" + Math.max(i, 1) + " из " + n + "</b></span>" +
      '<span class="v51t">' + esc(nt.tp.title) + "</span>" + seg +
      '<span class="v51f"><span class="v51go">' + label + "<small>≈ 2 минуты</small></span>" +
      '<span class="v51p">' + ico("play") + "</span></span></span>";
  }

  // ---------- 4. Offline banner ----------
  function net(changed) {
    var b = $("v51net");
    if (!b) { b = document.createElement("div"); b.id = "v51net"; b.setAttribute("role", "status"); b.setAttribute("aria-live", "polite"); document.body.appendChild(b); }
    var off = navigator.onLine === false;
    b.className = off ? "on" : "";
    b.innerHTML = off ? ico("wifiOff") + "<span>Нет сети. Открытые темы работают, прогресс сохранится на телефоне.</span>" : "";
    if (changed && !off && window.toast) toast("Сеть вернулась");
  }
  window.addEventListener("offline", function () { net(true); hap("light"); });
  window.addEventListener("online", function () { net(true); });

  // ---------- 5. Review mistakes right after a round (strict 1-primary-CTA hierarchy) ----------
  function resultReview() {
    var acts = $("resActs") || document.querySelector("#scr_result .result"); if (!acts) return;
    var old = $("v51rv"); if (old) old.remove();
    var againBtn = $("resAgainBtn");
    var due = 0;
    try { due = V5().dueCards ? V5().dueCards((window.LAST && LAST.lang) || undefined).length : 0; } catch (e) { due = 0; }
    if (againBtn) againBtn.className = due ? "btn ghost" : "btn";
    if (!due) return;
    var b = document.createElement("button"); b.id = "v51rv"; b.type = "button"; b.className = "btn";
    b.innerHTML = ico("refresh") + "<span>Повторить ошибки · " + due + "</span>";
    b.setAttribute("aria-label", "Повторить ошибки сейчас: " + due + " " + plural(due, "карточка", "карточки", "карточек"));
    b.onclick = function () { hap("light"); try { V5().runReview(); } catch (e) { window.show("home"); } };
    acts.insertBefore(b, acts.firstChild);
  }

  // ---------- 6. A11y pass ----------
  var ICON = { "🔊": "Озвучить", "✕": "Закрыть", "×": "Закрыть", "‹": "Назад", "←": "Назад", "🎙": "Записать голос", "🎤": "Записать голос", "⏸": "Пауза", "⚙️": "Настройки", "🔀": "Другая тема" };
  function a11y(root) {
    root = root || document;
    Array.prototype.forEach.call(root.querySelectorAll("button"), function (b) {
      var txt = (b.textContent || "").trim();
      if (!txt) { var em = b.querySelector("img.emj[alt]"); if (em) txt = em.getAttribute("alt"); }
      if (!/[A-Za-z\u0400-\u04FF0-9]/.test(txt)) {
        b.classList.add("v51ic");
        if (!b.getAttribute("aria-label")) { var lab = ICON[txt] || b.title; if (lab) b.setAttribute("aria-label", lab); }
      }
    });
    Array.prototype.forEach.call(root.querySelectorAll("div[onclick],span[onclick],li[onclick]"), function (d) {
      if (d.getAttribute("role")) return;
      d.setAttribute("role", "button"); d.tabIndex = 0;
      d.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); d.click(); } });
    });
  }
  var pend = false;
  function soon() { if (pend) return; pend = true; (window.requestAnimationFrame || setTimeout)(function () { pend = false; try { a11y(); } catch (e) {} }); }
  try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (e) {}

  // ---------- 7. Hooks ----------
  function after(g) {
    try { nav(g); } catch (e) {}
    try { header(); } catch (e) {}
    if (g === "home") { try { hero(); } catch (e) {} }
    if (g === "result") { try { resultReview(); } catch (e) {} }
  }
  LB.on("show", after);
  LB.on("home", function () { try { header(); hero(); } catch (e) { LB.report(e, "shell:home"); } });
  try { var hh = $("v5hero"); if (hh) new MutationObserver(function () { if (!hh.querySelector(".v51h") && !/\bwait\b/.test(hh.className)) hero(); }).observe(hh, { childList: true }); } catch (e) {}

  after(window.current || "home"); net(false); a11y();
  window.__v51 = { nav: nav, header: header, hero: hero, net: net, resultReview: resultReview, a11y: a11y };
})();
