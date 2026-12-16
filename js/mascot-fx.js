/* Lingo Brain v7.0 mascot living animations (Nano Banana 3 pixel-aligned frames + CSS micro-FX).
   Loaded after js/mascot.js. Every pose plays a short, finite living sequence and then settles still
   so it never distracts during cards. Respects prefers-reduced-motion. Styles live in css/app.css. */
(function () {
  "use strict";
  var FV = "2";
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var F2_POSES = { start: 1, tired: 1, win: 1, error: 1 };
  var F2_OK = {};

  function f2Url(pose) { return "assets/mascot/hd/" + pose + "_f2.webp?v=" + FV; }
  function preloadF2(pose, cb) {
    if (!F2_POSES[pose]) { if (cb) cb(false); return; }
    if (F2_OK[pose] === true || F2_OK[pose] === false) { if (cb) cb(F2_OK[pose]); return; }
    var i = new Image();
    i.onload = function () { F2_OK[pose] = true; if (cb) cb(true); };
    i.onerror = function () { F2_OK[pose] = false; if (cb) cb(false); };
    i.src = f2Url(pose);
  }

  // Finite timelines: array of [delayMs, showFrame2Bool]
  var TIMELINES = {
    start: [[120, true], [900, false], [2200, true], [2800, false]],
    tired: [[700, true], [2200, false], [3700, true], [4800, false]],
    win:   [[350, true], [1250, false], [1900, true], [2850, false], [3500, true], [4400, false]],
    error: [[500, true], [1150, false], [2500, true], [3100, false]]
  };

  // Win sparkles: [left %, top %, delay s, font px, purple]
  var SP = [[-8, 16, 0, 16, 0], [90, 6, 0.45, 12, 1], [-12, 60, 0.9, 11, 1], [94, 56, 1.25, 15, 0], [44, -10, 0.65, 10, 0]];
  function el(cls, txt, css) {
    var i = document.createElement("i");
    i.className = "lbx " + cls;
    i.textContent = txt || "";
    i.setAttribute("aria-hidden", "true");
    if (css) i.style.cssText = css;
    return i;
  }

  function runTimeline(w, pose) {
    if (REDUCED || !w || !TIMELINES[pose]) return;
    if (w.__timers) { w.__timers.forEach(clearTimeout); }
    w.__timers = TIMELINES[pose].map(function (step) {
      return setTimeout(function () {
        if (!document.body.contains(w)) return;
        w.classList.toggle("f2-on", !!step[1]);
      }, step[0]);
    });
  }

  function pulse(w) {
    if (REDUCED || !w || !w.querySelector(".f2")) return;
    w.classList.add("f2-on");
    setTimeout(function () {
      if (document.body.contains(w)) w.classList.remove("f2-on");
    }, 520);
  }

  function fx(w) {
    if (w.__fx) return;
    var pose = w.getAttribute("data-pose"), pic = w.querySelector(".pic"), img = pic && pic.querySelector("img");
    if (!pose || !pic) return;
    w.__fx = 1; w.classList.add("lbfx");
    if (!img) return;
    img.classList.add("f1");
    var bd = document.createElement("div"); bd.className = "bd";
    pic.insertBefore(bd, img); bd.appendChild(img);

    if (F2_POSES[pose] && !REDUCED) {
      preloadF2(pose, function (ok) {
        if (!ok || !document.body.contains(bd) || bd.querySelector(".f2")) return;
        var im2 = new Image();
        im2.alt = ""; im2.decoding = "async"; im2.className = "f2";
        im2.src = f2Url(pose);
        bd.appendChild(im2);
        runTimeline(w, pose);
      });
    }

    var size = pic.getBoundingClientRect().width || 72;
    if (pose === "start") bd.appendChild(el("wk", "✦", "font-size:" + Math.max(10, Math.round(size * 0.2)) + "px"));
    if (pose === "error") bd.appendChild(el("drop"));
    if (pose === "tired") [[0.6, 31], [1.4, 37], [2.2, 43]].forEach(function (s) { bd.appendChild(el("stm", "", "left:" + s[1] + "%;animation-delay:" + s[0] + "s")); });
    if (pose === "focus") {
      bd.appendChild(el("fbolt", "⚡", "left:76%;top:22%;font-size:" + Math.max(11, Math.round(size * 0.18)) + "px"));
      bd.appendChild(el("wk", "✦", "left:22%;top:28%;animation-delay:.4s;font-size:" + Math.max(10, Math.round(size * 0.16)) + "px"));
    }
    if (pose === "win") {
      SP.forEach(function (s) { pic.appendChild(el("spk" + (s[4] ? " p" : ""), "✦", "left:" + s[0] + "%;top:" + s[1] + "%;font-size:" + s[3] + "px;animation-delay:" + s[2] + "s")); });
      var tro = el("tro"), xp = el("xp");
      bd.appendChild(tro); bd.appendChild(xp);
      bd.appendChild(el("gl", "✦", "font-size:" + Math.max(10, Math.round(size * 0.1)) + "px"));
      var bind = function () { var u = 'url("' + (img.currentSrc || img.src) + '")'; tro.style.backgroundImage = u; xp.style.backgroundImage = u; };
      bind(); img.addEventListener("load", bind);
    }
  }

  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.classList && root.classList.contains("lbm")) fx(root);
    [].forEach.call(root.querySelectorAll(".lbm[data-pose]"), fx);
  }
  new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) scan(n); }); }); }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);

  // Warm frame-2 assets quietly after load
  if (!REDUCED) {
    var warm = function () { Object.keys(F2_POSES).forEach(function (k) { preloadF2(k); }); };
    if (document.readyState === "complete") setTimeout(warm, 1800);
    else window.addEventListener("load", function () { setTimeout(warm, 1800); });
  }

  window.__v53 = { fx: fx, scan: scan, pulse: pulse };
})();
