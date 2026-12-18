/* Lingo Brain core (v7.0): extension points and unified error reporting. Loaded first.
   Modules extend base screens through hooks instead of wrapping window.show / goBack / renderHome:
     LB.on("show", fn(name))   after a screen is shown (modules run in load order)
     LB.on("home", fn())       after the home screen is rendered
     LB.on("track", fn(lang))  after a track's topic list is opened
     LB.handle("back", fn)     back navigation; newest handler first, return true when handled
     LB.handle("share", fn)    "share result" button; same rules as back
   LB.report(err, where) logs an error and sends a throttled event to PostHog + /api/client-log. */
(function () {
  "use strict";
  var hooks = {}, handlers = {}, seen = {}, sent = 0;
  var LOG_URL = "https://lingo-brain-bot.lingobrain.workers.dev/api/client-log";
  var BUILD = "v10.0";

  var ICONS = {
    home: '<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9.5v9.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5"/><path d="M9.5 20.5v-5.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v5.5"/>',
    book: '<path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v16H7a2.5 2.5 0 0 0-2.5 2.5z"/><path d="M4.5 18.5A2.5 2.5 0 0 1 7 16h12.5"/><path d="M9 7.5h6"/>',
    chart: '<path d="M4 20h16"/><rect x="5.5" y="12" width="3.5" height="8" rx="1"/><rect x="10.25" y="8" width="3.5" height="12" rx="1"/><rect x="15" y="4" width="3.5" height="16" rx="1"/>',
    users: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8.5" r="3.2"/><path d="M20 20v-1.5a3.2 3.2 0 0 0-2.4-3.1"/><path d="M15.2 5.5a3.2 3.2 0 0 1 0 6"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevron: '<path d="M9 18l6-6-6-6"/>',
    volume: '<path d="M11 5 6.5 9H3.5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h3L11 19V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9.2 9.2 0 0 1 0 13"/>',
    slow: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.5"/><path d="M9.5 3h5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3.5M8.5 21.5h7"/>',
    play: '<path d="M8.5 6.8v10.4a1 1 0 0 0 1.54.84l8.1-5.2a1 1 0 0 0 0-1.68l-8.1-5.2a1 1 0 0 0-1.54.84z" fill="currentColor" stroke="none"/>',
    bolt: '<path d="M13 2.5 4.8 13h6.4L10.4 21.5 19.2 11h-6.4L13 2.5z"/>',
    battery: '<rect x="2.5" y="7" width="16.5" height="10" rx="2"/><path d="M21.5 10.5v3"/><path d="M6.5 10.5v3"/>',
    gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v7a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-7"/><path d="M12 8.5V21"/><path d="M12 8.5H8.5a2 2 0 1 1 0-4c2.4 0 3.5 4 3.5 4z"/><path d="M12 8.5h3.5a2 2 0 1 0 0-4c-2.4 0-3.5 4-3.5 4z"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L3.5 8.5"/><path d="M3.5 4.5v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5l2-2"/><path d="M20.5 19.5v-4h-4"/>',
    shuffle: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>',
    flame: '<path d="M12 2.5c.8 3.2 4.5 5.2 4.5 9.8a4.5 4.5 0 1 1-9 0c0-2 .9-3.9 2.3-5.2.1 1.4.8 2.3 1.7 2.8-.2-2.2.1-4.8.5-7.4z"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M9.5 5.2 12 7.5l2.5-2.3M9.5 18.8 12 16.5l2.5 2.3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 12h17"/><path d="M12 3a13.5 13.5 0 0 1 0 18 13.5 13.5 0 0 1 0-18z"/>',
    bell: '<path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4.5 1.8 6 2.5 6.5H4c.7-.5 2.5-2 2.5-6.5z"/><path d="M10 19.5a2 2 0 0 0 4 0"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4.5a1.5 1.5 0 0 0-1.5 1.5v1A3.5 3.5 0 0 0 6.5 12H7"/><path d="M17 6h2.5A1.5 1.5 0 0 1 21 7.5v1a3.5 3.5 0 0 1-3.5 3.5H17"/><path d="M12 14v5M8.5 19.5h7"/>',
    crown: '<path d="M3.5 17.5 5 7.5l4.5 4 2.5-5 2.5 5 4.5-4 1.5 10z"/><path d="M4.5 20.5h15"/>',
    share: '<path d="M12 3.5v11.5"/><path d="M7.5 8 12 3.5 16.5 8"/><path d="M5 13.5v5.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-5.5"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.5"/><path d="M20.5 15.5l-4.5-4.5-6.5 6.5"/>',
    cards: '<rect x="4" y="6" width="13" height="14" rx="2"/><path d="M8.5 6V4.5A1.5 1.5 0 0 1 10 3h8.5A1.5 1.5 0 0 1 20 4.5v12a1.5 1.5 0 0 1-1.5 1.5H17"/>',
    chat: '<path d="M20 11.5a7.5 7.5 0 0 1-10.7 6.8L4 20l1.7-5A7.5 7.5 0 1 1 20 11.5z"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>',
    tag: '<path d="M12.5 3.5H6a2.5 2.5 0 0 0-2.5 2.5v6.5a2 2 0 0 0 .6 1.4l7 7a2 2 0 0 0 2.8 0l6-6a2 2 0 0 0 0-2.8l-7-7a2 2 0 0 0-1.4-.6z"/><circle cx="8.2" cy="8.2" r="1.2" fill="currentColor" stroke="none"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    wifiOff: '<path d="M3 3l18 18"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.8a10 10 0 0 1 5.2-2.4"/><path d="M14.8 10.6a10 10 0 0 1 4.2 2.2"/><circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none"/>',
    swap: '<path d="M7 7h13l-3-3"/><path d="M17 17H4l3 3"/>',
    seed: '<path d="M12 21v-9"/><path d="M12 12C12 7.5 8.5 5 4.5 5.5 4.5 9.5 7 12.5 12 12z"/><path d="M12 14c0-4 3-6.5 7.5-6-.2 4-2.8 6.5-7.5 6z"/>',
    rocket: '<path d="M5 19c1.5-1.5 2-4 2-4l2 2s-2.5.5-4 2z"/><path d="M14.5 4.5c2.2-1 4.5-1 5-1s0 2.8-1 5c-1.3 2.8-4.5 6-7.5 7.5l-3-3c1.5-3 4.7-6.2 7.5-7.5z"/><circle cx="14.5" cy="9.5" r="1.3"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
    shield: '<path d="M12 3l7 3v5.5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V6l7-3z"/><path d="M9.5 12l1.8 1.8 3.5-3.8"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18h3"/><path d="M12 8v4M10 10h4"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.7 6.8 19.5l1-5.8-4.3-4.1 5.9-.8L12 3.5z"/>',
    diamond: '<path d="M6.5 4.5h11l3 5.2-8.5 10.3L3.5 9.7l3-5.2z"/><path d="M3.5 9.7h17"/>'
  };

  function icon(name, cls) {
    var body = ICONS[name] || "";
    return '<svg class="lb-ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
  }

  function sendClientLog(message, source, lineno) {
    try {
      if (navigator.onLine === false) return;
      var msg = String(message || "unknown").slice(0, 500);
      if (!msg || msg === "Script error.") return;
      var src = String(source || "").slice(0, 240);
      var ln = Number(lineno) || 0;
      var tg = window.Telegram && window.Telegram.WebApp;
      var payload = JSON.stringify({
        initData: (tg && tg.initData) || undefined,
        message: msg,
        source: src,
        lineno: ln,
        build: BUILD
      });
      if (navigator.sendBeacon) {
        try { if (navigator.sendBeacon(LOG_URL, new Blob([payload], { type: "text/plain" }))) return; } catch (e) {}
      }
      fetch(LOG_URL, { method: "POST", headers: { "content-type": "text/plain" }, body: payload, keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  function report(err, where, source, lineno) {
    try {
      var msg = String((err && (err.stack || err.message)) || err || "unknown").slice(0, 300);
      var shortMsg = String((err && err.message) || err || "unknown").slice(0, 200);
      where = String(where || "global").slice(0, 60);
      if (window.console && console.error) console.error("[LB] " + where + ":", err);
      // Cross-origin scripts (Telegram SDK, fonts) only expose this opaque message.
      if (shortMsg === "Script error.") return;
      var key = where + "|" + shortMsg;
      var now = Date.now();
      if ((seen[key] && now - seen[key] < 10000) || sent >= 10) return;
      seen[key] = now; sent++;
      if (window.lbTrack) window.lbTrack("js_error", { where: where, message: shortMsg });
      sendClientLog(msg, source || where, lineno || 0);
    } catch (e) {}
  }

  function on(evt, fn) { (hooks[evt] = hooks[evt] || []).push(fn); }
  function emit(evt, arg) {
    var list = (hooks[evt] || []).slice();
    for (var i = 0; i < list.length; i++) { try { list[i](arg); } catch (e) { report(e, "hook:" + evt); } }
  }

  function handle(action, fn) { (handlers[action] = handlers[action] || []).unshift(fn); }
  function run(action, fallback) {
    var list = (handlers[action] || []).slice();
    for (var i = 0; i < list.length; i++) {
      try { if (list[i]()) return; } catch (e) { report(e, "handle:" + action); }
    }
    if (fallback) fallback();
  }

  window.addEventListener("error", function (e) {
    report((e && (e.error || e.message)) || "window error", "window", e && e.filename, e && e.lineno);
  });
  window.addEventListener("unhandledrejection", function (e) {
    report((e && e.reason) || "unhandledrejection", "promise", "promise", 0);
  });

  window.lbIcon = icon;
  window.lbSendClientLog = sendClientLog;
  window.LB = { on: on, emit: emit, handle: handle, run: run, report: report, icon: icon, version: BUILD };
})();
