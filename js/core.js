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
  var BUILD = "v7.0";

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

  window.lbSendClientLog = sendClientLog;
  window.LB = { on: on, emit: emit, handle: handle, run: run, report: report, version: BUILD };
})();
