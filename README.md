# Lingo Brain

ADHD-friendly Telegram Mini App & Bot: Spanish from zero (A0–B1) + English speaking & IT interviews (B1–C1).

- **Live Mini App:** https://lingo-brain-app.lingobrain.workers.dev/ (mirror: https://aratacoder.github.io/lingo-app/)
- **Bot:** `@LingoBrainBOT`
- **Design:** Warm Graphite Studio UI (`#0E0F14`, WCAG AA+, `Onest`, bespoke 24×24 SVG icons), 1 screen = 1 task, 2-minute rounds, 45-second low-energy mode, living Nano Banana 3 mascot + VIP mascot & 3D collector frames, neural MP3 audio (3,192 phrases, 100%), branching dialogue scenarios, SRS mistake review, Bot API 8.0 `addToHomeScreen`, friends leaderboard, 12 titles, 16 ADHD-friendly achievements, Lingo Plus Telegram Stars value stack (`75 / 150 / 350 ⭐`), and viral player cards.
- **Zero-budget stack (€0):** 100% static frontend (`index.html`, `css/app.css`, `js/` — no build step) + Cloudflare Worker backend (`bot/worker.js` v9.0) with D1 SQLite. Progress syncs across `localStorage`, Telegram `CloudStorage`, and D1.

## Layout

- `index.html`, `css/app.css` — semantic markup & unified design system (`?v=90`)
- `js/` — modular frontend scripts (loaded in order in `index.html`; extend screens via `LB.on` / `LB.handle` in `js/core.js`)
- `content/` — `catalog.json` (94 ready topics across 12 blocks: 47 ES + 47 EN), `config.json`, `surprise.json`, `topics/`, `models.py`, `validate.py`
- `assets/` — neural MP3 voice-overs (`assets/audio/`), HD mascot & animation frames (`assets/mascot/hd/`, incl. `vip.webp`), collector 3D avatar frame rings (`assets/frames/`), brand art (`assets/brand/`)
- `bot/worker.js` — Cloudflare Worker (Telegram webhook, `/plus` Stars checkout, `topic_` deep links, hourly reminder Cron, REST API, server-side VIP perks & anti-spoof)
- `tools/deploy-cf.cjs` — safe Cloudflare deployment (preserves D1 & secrets via `keep_bindings`)
- `tests/` — Playwright E2E (`tests/e2e.cjs`) + Worker integration suites (`tests/worker.test.mjs`, `tests/worker-social.test.mjs`)

## Local Checks

```bash
# JS syntax
for f in js/*.js bot/worker.js tools/deploy-cf.cjs; do node --check "$f" || exit 1; done

# Worker unit & SQLite integration tests
node tests/worker.test.mjs
node tests/worker-social.test.mjs

# Content schemas, grammar lint & audio manifest
python3 content/validate.py
python3 validate_content.py
python3 generate_audio.py --check

# Playwright E2E
python3 -m http.server 8080 &
node tests/e2e.cjs
```

Full architecture, version history, and deployment checklist: see [HANDOFF.md](HANDOFF.md).
