/* Lingo Brain v9.2: spontaneous peek-a-boo mascot pop-in (combo, unlock, stuck helper, gentle screen hello).
   Loaded after js/mascot-home.js. Styles live in css/app.css. */
(function () {
  "use strict";
  var HV = "4";
  var COOLDOWN_MS = 18000;
  var AUTO_HIDE_MS = 3600;
  var STUCK_MS = 11000;
  var lastAt = 0;
  var hideT = null;
  var stuckT = null;
  var helloT = null;
  var bootAt = Date.now();
  var screenSwitches = 0;

  var DEFAULT_LINES = [
    "Я тут! Поехали дальше ✨",
    "Не скучай, я рядом 😼"
  ];
  var SURPRISE_LINES = {
    catalog: [
      "Я тут! Выбирай любую тему — 2 минуты и готово 😺",
      "Не скучай, я рядом — начнём с короткой разминки? ✨"
    ],
    ach: [
      "Коллекция рамок и тем — круто смотрится ✨",
      "Я тут! Примерим новую рамку или цветовую тему? 😼"
    ]
  };

  function $(id) { return document.getElementById(id); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function hap(t) {
    try { if (window.haptic) { window.haptic(t || "light"); return; } } catch (e) {}
    try { Telegram.WebApp.HapticFeedback.impactOccurred(t || "light"); } catch (e) {}
  }

  function peekUrl(pose) { return "assets/mascot/hd/" + pose + ".webp?v=" + HV; }
  function fallbackUrl(pose) {
    var m = window.LB_MASCOT || {};
    return m[pose] || m.peek || m.start || "";
  }

  function isBlocked() {
    if ($("lbonb")) return true;
    var pm = $("lbPlusModal");
    if (pm && (pm.classList.contains("on") || pm.classList.contains("show"))) return true;
    var co = $("cardOv");
    if (co && co.classList.contains("on")) return true;
    var vm = $("v3modal");
    if (vm && vm.classList.contains("show")) return true;
    return false;
  }

  function hidePeek() {
    if (hideT) { clearTimeout(hideT); hideT = null; }
    var el = $("lbPeek");
    if (!el) return;
    el.classList.remove("on", "show");
    el.setAttribute("aria-hidden", "true");
    var btn = el.querySelector(".lb-peek-btn");
    if (btn) btn.tabIndex = -1;
  }

  function ensureEl() {
    var el = $("lbPeek");
    if (el) return el;
    el = document.createElement("div");
    el.id = "lbPeek";
    el.className = "lb-peek";
    el.setAttribute("aria-hidden", "true");

    var say = document.createElement("div");
    say.className = "lb-peek-say";
    say.setAttribute("role", "status");
    say.setAttribute("aria-live", "polite");

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lb-peek-btn";
    btn.setAttribute("aria-label", "Скрыть маскота");
    btn.tabIndex = -1;

    var img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.width = 76;
    img.height = 76;
    btn.appendChild(img);

    function dismiss() {
      hap("light");
      try { if (window.lbSpark) window.lbSpark(btn); } catch (e) {}
      hidePeek();
    }
    btn.addEventListener("click", dismiss);
    say.addEventListener("click", dismiss);

    el.appendChild(say);
    el.appendChild(btn);
    document.body.appendChild(el);
    return el;
  }

  function showPeek(text, pose, opts) {
    if (isBlocked()) return false;
    var force = !!(opts && opts.force);
    var now = Date.now();
    if (!force && lastAt && (now - lastAt < COOLDOWN_MS)) return false;

    var p = String(pose || "peek");
    var el = ensureEl();
    var say = el.querySelector(".lb-peek-say");
    var btn = el.querySelector(".lb-peek-btn");
    var img = btn && btn.querySelector("img");

    el.setAttribute("data-pose", p);
    if (say) say.textContent = text ? String(text) : pick(DEFAULT_LINES);
    if (img) {
      var target = peekUrl(p);
      img.style.display = "";
      img.onerror = function () {
        var fb = fallbackUrl(p);
        if (fb && img.getAttribute("src") !== fb) img.setAttribute("src", fb);
        else img.style.display = "none";
      };
      if (img.getAttribute("src") !== target) img.setAttribute("src", target);
    }

    lastAt = now;
    el.removeAttribute("aria-hidden");
    if (btn) btn.tabIndex = 0;
    el.classList.add("on", "show");

    if (hideT) clearTimeout(hideT);
    hideT = setTimeout(hidePeek, AUTO_HIDE_MS);
    return true;
  }

  window.lbPeek = function (text, pose) {
    return showPeek(text, pose);
  };

  // ---------- Smart non-annoying triggers ----------
  function clearStuck() {
    if (stuckT) { clearTimeout(stuckT); stuckT = null; }
  }
  function clearHello() {
    if (helloT) { clearTimeout(helloT); helloT = null; }
  }

  function currentStepKey() {
    try {
      var r = window.__v3 && window.__v3.V && window.__v3.V.run;
      if (!r) return "";
      return String(r.topicId || r.title || "") + ":" + String(r.pos || 0) + ":" + (r.review ? "1" : "0");
    } catch (e) { return ""; }
  }

  function armStuckTimer() {
    clearStuck();
    if (window.current !== "play") return;
    var key = currentStepKey();
    stuckT = setTimeout(function () {
      stuckT = null;
      if (window.current !== "play" || isBlocked()) return;
      var body = $("v3body");
      if (!body || body.querySelector(".v3fb")) return;
      if (key && currentStepKey() !== key) return;
      showPeek("Не спеши — ошибаться нормально, пробуй интуитивно 💡", "peek");
    }, STUCK_MS);
  }

  if (window.LB && LB.on) {
    LB.on("combo", function (n) {
      if (n >= 2) window.lbPeek("Комбо x" + n + "! Мозг горит 🔥", "cheer");
    });

    LB.on("unlock", function (tp) {
      if (tp && tp.title) window.lbPeek("Открыта тема «" + tp.title + "»! 🎉", "cheer");
    });

    LB.on("step", function () {
      armStuckTimer();
    });

    LB.on("answer", function () {
      clearStuck();
    });

    LB.on("show", function (scr) {
      hidePeek();
      clearStuck();
      clearHello();
      screenSwitches++;
      if (scr === "play") {
        armStuckTimer();
        return;
      }
      if ((scr === "ach" || scr === "catalog") && screenSwitches >= 2 && (Date.now() - bootAt >= 12000)) {
        if (Math.random() < 0.4) {
          helloT = setTimeout(function () {
            helloT = null;
            if (window.current !== scr || isBlocked()) return;
            window.lbPeek(pick(SURPRISE_LINES[scr]), "peek");
          }, 750);
        }
      }
    });
  }

  // Warm peek pose quietly after page load
  function warmPeek() {
    ["peek", "cheer"].forEach(function (k) {
      var i = new Image();
      i.src = peekUrl(k);
    });
  }
  if (document.readyState === "complete") setTimeout(warmPeek, 1600);
  else window.addEventListener("load", function () { setTimeout(warmPeek, 1600); });
})();
