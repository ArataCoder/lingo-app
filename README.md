# Lingo Brain

ADHD-friendly Telegram Mini App & Bot: Spanish from zero (A0–B1) + English speaking & IT interviews (B1–C1).

- **Live Mini App:** https://lingo-brain-app.lingobrain.workers.dev/ (mirror: https://aratacoder.github.io/lingo-app/)
- **Bot:** `@LingoBrainBOT`
- **Design:** Calm obsidian-dark UI (`#13151F`), 1 screen = 1 task, 2-minute rounds, 45-second low-energy mode, living frame-animated mascot, neural MP3 audio (2,677 phrases), branching dialogue scenarios, SRS mistake review, friends leaderboard, achievements & player cards.
- **Zero-budget stack (€0):** 100% static frontend (`index.html`, `css/app.css`, `js/` — no build step) + Cloudflare Worker backend (`bot/worker.js`) with D1 SQLite. Progress syncs across `localStorage`, Telegram `CloudStorage`, and D1.

## Layout

- `index.html`, `css/app.css` — semantic markup & unified design system
- `js/` — modular frontend scripts (loaded in order in `index.html`; extend screens via `LB.on` / `LB.handle` in `js/core.js`)
- `content/` — `catalog.json` (80 ready topics), `config.json`, `surprise.json`, `topics/`, `models.py`, `validate.py`
- `assets/` — neural MP3 voice-overs (`assets/audio/`), HD mascot & animation frames (`assets/mascot/hd/`), brand art (`assets/brand/`)
- `bot/worker.js` — Cloudflare Worker (Telegram webhook, hourly reminder Cron, REST API, Stars payments)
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
