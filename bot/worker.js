// Lingo Brain ADHD: Telegram-бот на Cloudflare Workers (бесплатно, работает 24/7)
// Секреты (Worker -> Settings -> Variables and Secrets, тип Secret):
//   BOT_TOKEN       токен от BotFather (только тут, нигде больше!)
//   WEBHOOK_SECRET  любая длинная строка, например 40 случайных букв
//   SETUP_KEY       ещё одна случайная строка, для настройки и диагностики
// Необязательно (тип Text): ADMIN_CHAT_ID, твой chat id, сюда придут отзывы и доступны /stats, /logs, /gift
// Binding D1 (имя DB): база lingo-brain-db
// Настройка одним кликом: открой https://<твой-воркер>.workers.dev/setup?key=<SETUP_KEY>

const WORKER_VERSION = "v9.4";
const APP_URL = "https://lingo-brain-app.lingobrain.workers.dev/";
const APP_URL_FALLBACK = "https://aratacoder.github.io/lingo-app/";
const BOT_USERNAME = "LingoBrainBOT";
const EVENTS = [
  "app_opened",
  "topic_selected",
  "round_completed",
  "energy_mode_used",
  "onboarding_done",
  "word_learned",
  "share_clicked",
  "mistake_review"
];
const TRACK_NAME = { es: "🇪🇸 Испанский", en: "🇬🇧 Английский" };
const VALID_FRAMES = ["default", "fire", "emerald", "neon", "gold", "aurora", "founder"];
const NL = String.fromCharCode(10);
const FEEDBACK_MARK = "📝 Отзыв";
const SEC_HEADERS = { "X-Content-Type-Options": "nosniff" };

// Monthly subscription in Telegram Stars (off by default; one-time SUPPORT_TIERS are always available).
// To enable recurring subscription: set enabled = true, deploy, let syncBotConfig / /setup update commands.
const PREMIUM = {
  enabled: false,
  stars: 150,
  period: 2592000,
  title: "Lingo Brain Плюс",
  description: "Lingo Plus ⭐ Все 94 темы сразу + бесплатный щит серии 0 XP (до 3 шт.) + +25% XP во всех раундах + 4 цветовые темы интерфейса + 3D-рамки Nano Banana, VIP-маскот и 4 стиля карточки."
};
const SUPPORT_TIERS = [75, 150, 350];
const LEGACY_SUPPORT_TIERS = [50, 500];
const TIER_META = {
  75: {
    id: "coffee",
    label: "Кофе автору",
    title: "Кофе автору · Lingo Brain (75 ⭐)",
    description: "Золотая 3D-рамка Nano Banana + титул «Меценат» + все 4 стиля карточки с маскотом навсегда 💛"
  },
  150: {
    id: "plus",
    label: "Lingo Plus Навсегда",
    title: "Lingo Plus Навсегда (150 ⭐)",
    description: "Всё из Кофе + все 94 темы сразу + бесплатный щит серии 0 XP (до 3 шт.) + +25% XP во всех раундах + 4 цветовые темы интерфейса + рамка «Аврора» и VIP-маскот навсегда ⭐"
  },
  350: {
    id: "founder",
    label: "Основатель Lingo",
    title: "Основатель Lingo Brain (350 ⭐)",
    description: "Всё из Lingo Plus + легендарная 3D-рамка с короной и эксклюзивный титул «Основатель» в рейтинге друзей навсегда 👑"
  }
};
const TIER_RANK = { free: 0, coffee: 1, plus: 2, founder: 3 };
const WEBHOOK_UPDATES = ["message", "pre_checkout_query", "callback_query"];
const BOT_URL = "https://lingo-brain-bot.lingobrain.workers.dev";

// Daily reminders. One message a day at the user's chosen local hour, only if no round was done today.
// Placeholders: {name}, {streak}. Keep each line short and guilt-free.
const REMIND = {
  defaultHour: 19,
  defaultTz: 60,          // minutes east of UTC until the app reports the real offset (CET)
  quietAfterDays: 14,     // no reminders to people who have not opened the bot/app for this long
  comebackAfterDays: 2,   // after this many days without a round, use the gentler "comeback" texts
  hours: [9, 13, 19, 21],
  regular: [
    "{name}, 2 минуты? 🧠 Одна тема, и день засчитан.",
    "Пара карточек, пока закипает чайник? ☕",
    "Мозг просит маленькую порцию языка 🍬 2 минуты, и свободен.",
    "Тук-тук 😺 Я тут. Одна карточка — уже победа.",
    "Сегодня без подвигов: короткий раунд и отдыхать 💛",
    "Испанец в тебе скучает 🇪🇸 Заглянешь на минутку?",
    "Нет сил? Есть режим на 45 секунд 🪫 Серия будет жить.",
    "Маленький шаг на сегодня: один раунд. Остальное — бонус ✨",
    "{name}, давай закроем цель дня? Это реально 2 минуты ⏱",
    "Новые слова сами не выучатся… но почти 😼 Жми кнопку.",
    "Кофе, карточка, готово ☕ Поехали?",
    "Я приготовила лёгкую тему. Проверим? 🎧"
  ],
  streak: [
    "Серия {streak} 🔥 Пара карточек, и она цела.",
    "Уже {streak} дн. подряд! Не дадим огоньку погаснуть 🔥",
    "{name}, серия {streak} — это круто. 2 минуты, и завтра будет {streak}+1 🙂",
    "Огонёк {streak} дн. ждёт дров 🔥 Один раунд?",
    "{streak} дней подряд — твой мозг уже привык. Продолжим? 💪"
  ],
  comeback: [
    "Скучаю 😿 Без давления: одна карточка, и мы снова в деле.",
    "{name}, привет! Пропуски — это нормально. Вернёмся с лёгкой темы? 🌱",
    "Никакой вины, только 45 секунд в режиме «Нет сил» 🪫",
    "Я сохранила твой прогресс 💾 Заглянешь на минутку?",
    "С возвращением можно и сегодня 💛 Одна карточка."
  ]
};

const BOT = {
  menuButtonText: "Учиться",
  commands: [
    { command: "start", description: "🚀 Начать" },
    { command: "app", description: "📱 Открыть приложение" },
    { command: "streak", description: "🔥 Моя серия и прогресс" },
    { command: "plus", description: "⭐ Lingo Plus и поддержка" },
    { command: "remind", description: "⏰ Напоминания" },
    { command: "help", description: "❓ Как это работает" },
    { command: "feedback", description: "📝 Написать отзыв" },
    { command: "paysupport", description: "⭐ Вопросы по оплате" },
    { command: "privacy", description: "🔒 Конфиденциальность" }
  ],
  description: [
    "🧠 Lingo Brain: языки для СДВГ-мозга · 94 темы.",
    "",
    "🇪🇸 Испанский с нуля до A2/B1",
    "🇬🇧 Английский B1 → C1: разговор, работа, бизнес",
    "",
    "⏱ Раунды по 2 минуты (или 45 сек, когда нет сил)",
    "🎙 Говоришь вслух и проживаешь реальные сценарии",
    "🧊 Заморозка серии без чувства вины",
    "",
    "Все 94 темы бесплатны по порядку. Lingo Plus открывает все темы сразу, бесплатные заморозки и косметику Nano Banana ⭐",
    "Жми «Начать» 👇"
  ].join(NL),
  shortDescription: "Испанский и английский для СДВГ-мозга: раунды по 2 минуты, говоришь вслух, без зубрёжки 🧠",
  descriptionEn: [
    "🧠 Lingo Brain: ADHD-friendly Spanish & English trainer · 94 topics.",
    "",
    "🇪🇸 Spanish from scratch (A0 → B1)",
    "🇬🇧 Spoken & IT English (B1 → C1): work, interviews, AI & relocation",
    "",
    "⏱ 2-minute micro-rounds (or 45s Low-Energy mode)",
    "🔊 3,192 phrases voiced by natural neural speech + live dialogues",
    "🧊 Zero-guilt streak freezes",
    "",
    "All 94 topics are free step-by-step. Optional Lingo Plus unlocks everything at once in Telegram Stars ⭐"
  ].join(NL),
  shortDescriptionEn: "ADHD-friendly Spanish & English trainer: 2-min rounds, 94 topics, native audio & real dialogues 🧠"
};

const TEXT = {
  start: (name) => [
    "Привет, <b>" + name + "</b>! 👋",
    "",
    "Я <b>Lingo Brain</b>, языки для мозга, которому быстро скучно 🧠",
    "",
    "🇪🇸 Испанский с нуля",
    "🇬🇧 Английский B1+: говорить и работать",
    "",
    "⏱ Раунд = 2 минуты. Нет сил? Есть режим на 45 секунд.",
    "🧊 Пропустил день? Серия замораживается, без чувства вины.",
    "",
    "Жми кнопку 👇"
  ].join(NL),
  help: [
    "<b>Как это работает</b>",
    "",
    "1️⃣ Открой приложение: кнопка «Учиться» слева от поля ввода",
    "2️⃣ Выбери трек 🇪🇸 или 🇬🇧",
    "3️⃣ Пройди раунд: 2 минуты, 5 карточек",
    "",
    "🪫 «Нет сил»: 45 секунд, серия не сгорит",
    "🎁 Surprise Box: случайный вопрос или мем",
    "🎙 Говори вслух, так мозг запоминает быстрее",
    "",
    "/app приложение · /streak серия · /plus Lingo Plus · /remind напоминания · /feedback отзыв"
  ].join(NL),
  app: "Поехали! Одна кнопка, и ты в деле 👇",
  feedbackAsk: FEEDBACK_MARK + ": что улучшить или что сломалось? Ответь на это сообщение 👇",
  feedbackThanks: "Спасибо! 💛 Прочитаю лично. Ты делаешь Lingo Brain лучше.",
  privacy: [
    "<b>Конфиденциальность Lingo Brain</b> 🔒",
    "",
    "• <b>Cloudflare D1:</b> храним Telegram ID, имя, аватар профиля (кэш 24 ч), прогресс (XP, серия, темы, слова), расписание напоминаний, друзей и метаданные платежей Telegram Stars (без карточных данных).",
    "• <b>Микрофон:</b> запись речи в «Повтори вслух» остаётся строго локально на твоём устройстве и никуда не загружается.",
    "• <b>Аналитика:</b> PostHog (EU) + события /api/event и логи ошибок /api/client-log — без рекламы и передачи данных третьим лицам.",
    "• <b>Удаление данных:</b> напиши /feedback с запросом удалить аккаунт, и мы сотрём все записи из D1."
  ].join(NL),
  paysupport: [
    "<b>Вопросы по оплате</b> ⭐",
    "",
    "Все 94 темы в Lingo Brain можно пройти бесплатно в СДВГ-порядке шаг за шагом.",
    "Разовая покупка звёздами Telegram (75 / 150 / 350 ⭐) — навсегда, без автосписаний:",
    "• <b>75 ⭐ Кофе автору</b> — золотая 3D-рамка Nano Banana + титул «Меценат» + все 4 стиля карточки с маскотом.",
    "• <b>150 ⭐ Lingo Plus</b> — всё из Кофе + все 94 темы сразу, бесплатный щит серии 0 XP (до 3 шт.), +25% XP во всех раундах, 4 цветовые темы интерфейса, рамка «Аврора» и VIP-маскот.",
    "• <b>350 ⭐ Основатель</b> — всё из Lingo Plus + легендарная 3D-рамка с короной и эксклюзивный титул «Основатель» в рейтинге друзей.",
    "Если подключена ежемесячная подписка, отменить её можно в: Настройки Telegram → Мои звёзды → Lingo Brain.",
    "",
    "Если что-то пошло не так с оплатой или нужен возврат — напиши /feedback, разберёмся лично."
  ].join(NL),
  premiumThanks: (until) => "Спасибо за поддержку! ⭐ Lingo Brain Плюс активен до <b>" + new Date(until * 1000).toISOString().slice(0, 10) + "</b>.",
  fallback: "Я пока не болтаю в чате 🙂 Вся магия в приложении 👇"
};

const appKeyboard = (label) => ({
  inline_keyboard: [[{ text: label || "🚀 Открыть Lingo Brain", web_app: { url: APP_URL } }]]
});

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Constant-time string equality to prevent timing leaks on secrets / HMAC digests
function safeEq(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function isAdminKey(k, env, allowWebhookSecret) {
  const s = String(k || "").trim();
  if (!s) return false;
  if (env.SETUP_KEY && safeEq(s, String(env.SETUP_KEY).trim())) return true;
  if (allowWebhookSecret && env.WEBHOOK_SECRET && safeEq(s, String(env.WEBHOOK_SECRET).trim())) return true;
  return false;
}

function reqKey(request, url) {
  return (url.searchParams.get("key") || (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "")).trim();
}

// Чистим токен от пробелов, кавычек, переносов и лишнего префикса bot
function token(env) {
  let t = String(env.BOT_TOKEN || "").trim().replace(/["'`]/g, "").split(" ").join("").trim();
  if (t.toLowerCase().startsWith("bot")) t = t.slice(3);
  return t;
}

function tokenCheck(env) {
  const raw = String(env.BOT_TOKEN || "");
  const t = token(env);
  return {
    rawLength: raw.length,
    cleanLength: t.length,
    hasColon: t.indexOf(":") > 0,
    looksValid: /^[0-9]{6,}:[A-Za-z0-9_-]{30,}$/.test(t)
  };
}

// Все вызовы Telegram API: никогда не бросают исключение
async function tg(env, method, body) {
  try {
    const r = await fetch("https://api.telegram.org/bot" + token(env) + "/" + method, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    try { return await r.json(); } catch (e) { return { ok: false, error: "bad json", status: r.status }; }
  } catch (e) {
    console.log("tg error", method, e && e.message);
    return { ok: false, error: String((e && e.message) || e) };
  }
}

// ---------- D1: все вызовы обёрнуты, при ошибке возвращают null ----------
let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady || !env.DB) return !!env.DB;
  try {
    await env.DB.batch([
      env.DB.prepare("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, first_seen INTEGER, last_seen INTEGER, track TEXT)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, event TEXT, track TEXT, xp INTEGER, ts INTEGER)"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_events_event_ts ON events(event, ts)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, name TEXT, username TEXT, xp INTEGER DEFAULT 0, week_key TEXT, week_base INTEGER DEFAULT 0, streak INTEGER DEFAULT 0, learned INTEGER DEFAULT 0, rounds INTEGER DEFAULT 0, updated INTEGER, frame TEXT, title TEXT)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS friends (a INTEGER, b INTEGER, ts INTEGER, PRIMARY KEY (a, b))"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS cards (id TEXT PRIMARY KEY, user_id INTEGER, data TEXT, ts INTEGER)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS subs (user_id INTEGER PRIMARY KEY, until INTEGER, charge_id TEXT, updated INTEGER, tier TEXT)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS payments (charge_id TEXT PRIMARY KEY, user_id INTEGER, amount INTEGER, payload TEXT, until INTEGER, recurring INTEGER, refunded INTEGER DEFAULT 0, ts INTEGER)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS remind (user_id INTEGER PRIMARY KEY, enabled INTEGER DEFAULT 1, hour INTEGER, tz INTEGER, last_sent TEXT, last_round INTEGER, blocked INTEGER DEFAULT 0)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS app_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, kind TEXT, tg_id INTEGER, message TEXT, source TEXT, lineno INTEGER, build TEXT)")
    ]);
    try { await env.DB.prepare("ALTER TABLE payments ADD COLUMN refunded INTEGER DEFAULT 0").run(); } catch (e) {}
    try { await env.DB.prepare("ALTER TABLE players ADD COLUMN frame TEXT").run(); } catch (e) {}
    try { await env.DB.prepare("ALTER TABLE players ADD COLUMN title TEXT").run(); } catch (e) {}
    try { await env.DB.prepare("ALTER TABLE subs ADD COLUMN tier TEXT").run(); } catch (e) {}
    schemaReady = true;
  } catch (e) {
    console.log("d1 schema error", e && e.message);
  }
  return schemaReady;
}

const MEM_LOGS = [];
const LOG_RATE = new Map();
function allowLog(key) {
  const t = now();
  const rec = LOG_RATE.get(key);
  if (!rec || t - rec.win >= 60) {
    if (LOG_RATE.size > 500) LOG_RATE.clear();
    LOG_RATE.set(key, { win: t, n: 1 });
    return true;
  }
  if (rec.n >= 15) return false;
  rec.n++;
  return true;
}

async function pushLog(env, item) {
  const row = {
    ts: now(),
    kind: String((item && item.kind) || "client").slice(0, 32),
    tg_id: Number.isFinite(Number(item && item.tg_id)) && Number(item && item.tg_id) > 0 ? Math.round(Number(item.tg_id)) : null,
    message: String((item && item.message) || "").slice(0, 500),
    source: String((item && item.source) || "").slice(0, 240),
    lineno: Number.isFinite(Number(item && item.lineno)) ? Math.max(0, Math.round(Number(item.lineno))) : 0,
    build: String((item && item.build) || WORKER_VERSION).slice(0, 24)
  };
  MEM_LOGS.unshift(row);
  if (MEM_LOGS.length > 50) MEM_LOGS.length = 50;
  try {
    if (env && env.DB && (await ensureSchema(env))) {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO app_logs (ts, kind, tg_id, message, source, lineno, build) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)")
          .bind(row.ts, row.kind, row.tg_id, row.message, row.source, row.lineno, row.build),
        env.DB.prepare("DELETE FROM app_logs WHERE id NOT IN (SELECT id FROM app_logs ORDER BY id DESC LIMIT 50)")
      ]);
    }
  } catch (e) {
    console.error("[LOG_DB_ERR]", e && e.message);
  }
}

async function dbFirst(env, sql, args) {
  if (!env.DB) return null;
  try { return await env.DB.prepare(sql).bind(...(args || [])).first(); }
  catch (e) { console.log("d1 error", e && e.message); return null; }
}

async function dbRun(env, sql, args) {
  if (!env.DB) return null;
  try { return await env.DB.prepare(sql).bind(...(args || [])).run(); }
  catch (e) { console.log("d1 error", e && e.message); return null; }
}

const now = () => Math.floor(Date.now() / 1000);

async function touchUser(env, id, track) {
  if (!id || !(await ensureSchema(env))) return;
  await dbRun(env,
    "INSERT INTO users (id, first_seen, last_seen, track) VALUES (?1, ?2, ?2, ?3) " +
    "ON CONFLICT(id) DO UPDATE SET last_seen = excluded.last_seen, track = COALESCE(excluded.track, users.track)",
    [id, now(), track || null]);
}

// ---------- Проверка подписи Telegram initData (HMAC-SHA256) ----------
const enc = (s) => new TextEncoder().encode(s);
async function hmac(keyBytes, data) {
  const k = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, typeof data === "string" ? enc(data) : data));
}
const hex = (b) => Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");

async function verifyInitData(initData, env) {
  try {
    if (typeof initData !== "string" || initData.length > 4096) return null;
    const p = new URLSearchParams(initData);
    const hash = p.get("hash");
    if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return null;
    const pairs = [];
    p.forEach((v, k) => { if (k !== "hash") pairs.push(k + "=" + v); });
    pairs.sort();
    const secret = await hmac(enc("WebAppData"), token(env));
    if (!safeEq(hex(await hmac(secret, pairs.join(NL))), hash.toLowerCase())) return null;
    const authDate = Number(p.get("auth_date") || 0);
    if (!authDate || now() - authDate > 7 * 86400) return null;
    const user = JSON.parse(p.get("user") || "null");
    return user && user.id ? user : null;
  } catch (e) {
    return null;
  }
}

// GET /ava/<id>.jpg — фото профиля игрока из Telegram (через бота, токен наружу не уходит)
async function onAva(id, env) {
  const h = { ...SEC_HEADERS, "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=43200" };
  if (!/^[0-9]{1,15}$/.test(id)) {
    console.error("[AVA_ERR] bad id", id);
    return new Response("bad id", { status: 400, headers: h });
  }
  const ph = await tg(env, "getUserProfilePhotos", { user_id: Number(id), limit: 1 });
  const sizes = ph && ph.ok && ph.result && ph.result.photos && ph.result.photos[0];
  if (!sizes || !sizes.length) {
    console.error("[AVA_ERR] no photo", { id, ok: ph && ph.ok, desc: ph && ph.description });
    if (ph && !ph.ok) await pushLog(env, { kind: "ava_err", tg_id: Number(id), message: "getUserProfilePhotos: " + (ph.description || "failed"), source: "/ava/" + id });
    return new Response("no photo", { status: 404, headers: { ...h, "Cache-Control": "public, max-age=600" } });
  }
  const ps = sizes.filter(s => s.width >= 160)[0] || sizes[sizes.length - 1];
  const f = await tg(env, "getFile", { file_id: ps.file_id });
  if (!f || !f.ok || !f.result || !f.result.file_path) {
    console.error("[AVA_ERR] no file", { id, desc: f && f.description });
    await pushLog(env, { kind: "ava_err", tg_id: Number(id), message: "getFile failed: " + ((f && f.description) || "no file_path"), source: "/ava/" + id });
    return new Response("no file", { status: 404, headers: { ...h, "Cache-Control": "public, max-age=600" } });
  }
  const img = await fetch("https://api.telegram.org/file/bot" + token(env) + "/" + f.result.file_path);
  if (!img.ok) {
    console.error("[AVA_ERR] fetch fail", { id, status: img.status });
    await pushLog(env, { kind: "ava_err", tg_id: Number(id), message: "file fetch HTTP " + img.status, source: "/ava/" + id });
    return new Response("fetch fail", { status: 502, headers: h });
  }
  return new Response(await img.arrayBuffer(), { status: 200, headers: { ...h, "content-type": "image/jpeg" } });
}

function cors(status) {
  return new Response(null, {
    status: status || 204,
    headers: {
      ...SEC_HEADERS,
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type, authorization",
      "Access-Control-Max-Age": "86400"
    }
  });
}

// POST /api/event из Mini App. Всегда отвечает 204, чтобы не мешать приложению.
async function onEvent(request, env) {
  try {
    const raw = await request.text();
    if (raw.length > 8192) return cors();
    const body = JSON.parse(raw);
    if (!body || EVENTS.indexOf(body.event) < 0) return cors();
    const user = await verifyInitData(body.initData, env);
    if (!user) return cors();
    if (!(await ensureSchema(env))) return cors();
    const track = body.track === "es" || body.track === "en" ? body.track : null;
    const xp = Number.isFinite(body.xp) ? Math.max(0, Math.min(10000, Math.round(body.xp))) : null;
    await dbRun(env, "INSERT INTO events (user_id, event, track, xp, ts) VALUES (?1, ?2, ?3, ?4, ?5)",
      [user.id, body.event, track, xp, now()]);
    await touchUser(env, user.id, track);
    if (body.event === "round_completed") {
      await dbRun(env, "INSERT INTO remind (user_id, last_round) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET last_round = excluded.last_round", [user.id, now()]);
    }
  } catch (e) {
    console.log("event error", e && e.message);
  }
  return cors();
}

// ---------- Друзья, рейтинг, карточка игрока ----------
const refLink = (id) => "https://t.me/" + BOT_USERNAME + "?start=ref_" + id;
// номер недели (понедельник — начало), UTC
const weekKey = () => String(Math.floor((Math.floor(Date.now() / 86400000) + 3) / 7));
const clampInt = (v, max) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : 0; };
const cleanName = (u) => String((u && (u.first_name || u.username)) || "Игрок").slice(0, 32);

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: {
      ...SEC_HEADERS,
      "content-type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type, authorization"
    }
  });
}

function parseRef(v) {
  const s = String(v || "").trim();
  if (!s.startsWith("ref_")) return 0;
  const d = s.slice(4);
  return /^[0-9]{3,15}$/.test(d) ? Number(d) : 0;
}

function parseTopicParam(v) {
  const s = String(v || "").trim();
  if (!s.startsWith("topic_")) return null;
  const id = s.slice(6);
  if (!id || id.length > 48) return null;
  return /^[a-z]{2}\.[a-z0-9_]+\.[a-z0-9_]+$/.test(id) ? id : null;
}

async function ensurePlayer(env, u) {
  await dbRun(env, "INSERT OR IGNORE INTO players (id, name, username, xp, week_key, week_base, streak, learned, rounds, updated) VALUES (?1, ?2, ?3, 0, NULL, 0, 0, 0, 0, ?4)",
    [u.id, cleanName(u), u.username || null, now()]);
}

function sanitizeCosmetics(st, prem) {
  const active = typeof prem === "boolean" ? prem : !!(prem && prem.active);
  const tier = typeof prem === "boolean" ? (prem ? "plus" : "free") : (active ? ((prem && prem.tier) || "plus") : "free");
  const hasPlus = active && (tier === "plus" || tier === "founder");
  const isFounder = active && tier === "founder";
  let frame = typeof st.frame === "string" ? st.frame.trim().slice(0, 24) : null;
  if (frame && VALID_FRAMES.indexOf(frame) < 0) frame = null;
  if (frame === "gold" && !active) frame = null;
  if (frame === "aurora" && !hasPlus) frame = null;
  if (frame === "founder" && !isFounder) frame = null;
  let title = typeof st.title === "string" && st.title.trim() ? st.title.trim().slice(0, 40) : null;
  if (title && /основатель|founder/i.test(title) && !isFounder) title = null;
  if (title && /меценат|vip|plus/i.test(title) && !active) title = null;
  return { frame, title };
}

async function upsertPlayer(env, u, st, prem) {
  const wk = weekKey();
  const old = await dbFirst(env, "SELECT xp, week_key, week_base, rounds, learned FROM players WHERE id = ?1", [u.id]);
  let xp = clampInt(st.xp, 100000000);
  let learned = clampInt(st.learned, 1000000);
  let rounds = clampInt(st.rounds, 10000000);
  const fresh = !old || old.week_key == null;   // нет строки или только заглушка из /start
  if (old && !fresh) {
    xp = Math.max(xp, old.xp || 0);
    learned = Math.max(learned, old.learned || 0);
    rounds = Math.max(rounds, old.rounds || 0);
  }
  let base;
  if (fresh) base = xp;                       // первая синхронизация: неделя считается с этого момента
  else if (old.week_key !== wk) base = old.xp || 0;
  else base = old.week_base || 0;
  if (base > xp) base = xp;
  const cos = sanitizeCosmetics(st, prem);
  await dbRun(env,
    "INSERT INTO players (id, name, username, xp, week_key, week_base, streak, learned, rounds, updated, frame, title) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12) " +
    "ON CONFLICT(id) DO UPDATE SET name = excluded.name, username = excluded.username, xp = excluded.xp, week_key = excluded.week_key, " +
    "week_base = excluded.week_base, streak = excluded.streak, learned = excluded.learned, rounds = excluded.rounds, updated = excluded.updated, " +
    "frame = COALESCE(excluded.frame, players.frame), title = COALESCE(excluded.title, players.title)",
    [u.id, cleanName(u), u.username || null, xp, wk, base, clampInt(st.streak, 100000), learned, rounds, now(), cos.frame, cos.title]);
}

// дружба в обе стороны; true, если она новая
async function link(env, a, b) {
  if (!a || !b || a === b || !env.DB) return false;
  const ex = await dbFirst(env, "SELECT 1 AS x FROM friends WHERE a = ?1 AND b = ?2", [a, b]);
  if (ex) return false;
  const cnt = await dbFirst(env, "SELECT COUNT(*) AS n FROM friends WHERE a = ?1", [a]);
  if (cnt && cnt.n >= 200) return false;
  try {
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO friends (a, b, ts) VALUES (?1, ?2, ?3)").bind(a, b, now()),
      env.DB.prepare("INSERT OR IGNORE INTO friends (a, b, ts) VALUES (?1, ?2, ?3)").bind(b, a, now())
    ]);
    return true;
  } catch (e) {
    console.log("link error", e && e.message);
    return false;
  }
}

async function listFriends(env, id) {
  const wk = weekKey(), t = now();
  try {
    const r = await env.DB.prepare("SELECT p.id, p.name, p.xp, p.week_key, p.week_base, p.streak, p.learned, p.rounds, p.updated, p.frame, p.title, s.until, s.tier FROM players p LEFT JOIN subs s ON s.user_id = p.id WHERE p.id = ?1 OR p.id IN (SELECT b FROM friends WHERE a = ?1) LIMIT 201").bind(id).all();
    const rows = ((r && r.results) || []).map((p) => {
      const active = (p.until || 0) > t;
      const tier = active ? (p.tier || "plus") : "free";
      const cos = sanitizeCosmetics({ frame: p.frame, title: p.title }, { active, tier });
      return {
        id: p.id, name: p.name || "Игрок", xp: p.xp || 0,
        week: p.week_key === wk ? Math.max(0, (p.xp || 0) - (p.week_base || 0)) : 0,
        streak: p.streak || 0, learned: p.learned || 0, rounds: p.rounds || 0, me: p.id === id, seen: p.updated || 0,
        plus: active,
        tier: tier,
        frame: cos.frame,
        title: cos.title
      };
    });
    rows.sort((a, b) => (b.week - a.week) || (b.xp - a.xp));
    return rows;
  } catch (e) {
    console.log("friends error", e && e.message);
    return [];
  }
}

async function notifyNewFriend(env, inviterId, friend) {
  await send(env, inviterId, "🎉 <b>" + esc(cleanName(friend)) + "</b> теперь у тебя в друзьях в Lingo Brain!" + NL + "Смотри, кто впереди на этой неделе 👇",
    { reply_markup: appKeyboard("👥 Открыть рейтинг") });
}

// диагностика синхронизации (без хранения initData)
async function diagInit(initData, env) {
  const d = { len: typeof initData === "string" ? initData.length : -1 };
  try {
    const p = new URLSearchParams(initData || "");
    d.keys = [...p.keys()].join(",");
    d.age = now() - Number(p.get("auth_date") || 0);
    const hash = p.get("hash"); const pairs = [];
    p.forEach((v, k) => { if (k !== "hash") pairs.push(k + "=" + v); });
    pairs.sort();
    const secret = await hmac(enc("WebAppData"), token(env));
    d.match = !!hash && safeEq(hex(await hmac(secret, pairs.join(NL))), hash.toLowerCase());
  } catch (e) { d.err = String((e && e.message) || e).slice(0, 120); }
  d.tok = /^[0-9]{6,}:[A-Za-z0-9_-]{30,}$/.test(token(env));
  return d;
}

async function noteMeta(env, k, v) {
  try { if (await ensureSchema(env)) await env.DB.prepare("INSERT OR REPLACE INTO meta (k, v) VALUES (?1, ?2)").bind(k, JSON.stringify(v)).run(); } catch (e) {}
}

// POST /api/sync {initData, stats?, ref?, tz?} -> {ok, me, friends, invite, premium, remind, serverStats}
async function onSync(request, env) {
  let body;
  try { const raw = await request.text(); if (raw.length > 8192) return json({ ok: false, error: "too big" }, 413); body = JSON.parse(raw); }
  catch (e) { await noteMeta(env, "last_sync_err", { t: now(), e: "bad json" }); return json({ ok: false, error: "bad json" }, 400); }
  const user = await verifyInitData(body && body.initData, env);
  if (!user) { await noteMeta(env, "last_sync_err", { t: now(), e: "auth", d: await diagInit(body && body.initData, env) }); return json({ ok: false, error: "auth" }, 401); }
  if (!(await ensureSchema(env))) return json({ ok: false, error: "db" }, 503);
  const prem = await premiumState(env, user.id);
  if (body.stats && typeof body.stats === "object") await upsertPlayer(env, user, body.stats, prem);
  else await ensurePlayer(env, user);
  const tz = typeof body.tz === "number" ? body.tz : NaN;
  if (Number.isFinite(tz) && Math.abs(tz) <= 14 * 60) {
    await dbRun(env, "INSERT INTO remind (user_id, tz) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET tz = excluded.tz", [user.id, Math.round(tz)]);
  }
  const ref = parseRef(body.ref);
  if (ref && ref !== user.id && (await link(env, user.id, ref))) await notifyNewFriend(env, ref, user);
  const fl = await listFriends(env, user.id);
  const rem = await remindState(env, user.id);
  const meRow = fl.find((f) => f.me) || null;
  await noteMeta(env, "last_sync_ok", { t: now(), n: (fl || []).length });
  return json({
    ok: true,
    me: user.id,
    friends: fl,
    invite: refLink(user.id),
    premium: prem,
    remind: {
      enabled: rem.enabled !== 0,
      hour: rem.hour == null ? REMIND.defaultHour : rem.hour,
      tz: rem.tz == null ? REMIND.defaultTz : rem.tz
    },
    serverStats: meRow ? {
      xp: meRow.xp,
      streak: meRow.streak,
      learned: meRow.learned,
      rounds: meRow.rounds,
      frame: meRow.frame,
      title: meRow.title
    } : null
  });
}

// ---------- Premium & Support (Telegram Stars) ----------
function tierRank(t) {
  return Object.prototype.hasOwnProperty.call(TIER_RANK, t) ? TIER_RANK[t] : 0;
}

function tierFromAmount(amount, isRecurring) {
  const a = Number(amount) || 0;
  if (a >= 350) return "founder";
  if (a >= 150 || isRecurring) return "plus";
  return "coffee";
}

async function premiumState(env, userId) {
  const row = await dbFirst(env, "SELECT until, tier FROM subs WHERE user_id = ?1", [userId]);
  const until = (row && row.until) || 0;
  const active = until > now();
  const tier = active ? ((row && row.tier) || "plus") : "free";
  const hasPlus = active && (tier === "plus" || tier === "founder");
  return {
    enabled: PREMIUM.enabled,
    active,
    until,
    stars: PREMIUM.stars,
    tiers: SUPPORT_TIERS,
    tier,
    perks: {
      unlockAll: hasPlus,
      freeFreezes: hasPlus,
      xpBoost: hasPlus,
      customMoods: hasPlus,
      allCosmetics: active,
      founder: active && tier === "founder"
    }
  };
}

// POST /api/invoice {initData, tier?: 75|150|350} -> {ok, url}: link for Telegram.WebApp.openInvoice
async function onInvoice(request, env) {
  let body;
  try { const raw = await request.text(); if (raw.length > 8192) return json({ ok: false, error: "too big" }, 413); body = JSON.parse(raw); }
  catch (e) { return json({ ok: false, error: "bad json" }, 400); }
  const hasTier = body && body.tier != null && body.tier !== "";
  const tier = hasTier && SUPPORT_TIERS.indexOf(Number(body.tier)) >= 0 ? Number(body.tier) : 0;
  if (hasTier && !tier) return json({ ok: false, error: "invalid_tier" }, 400);
  if (!tier && !PREMIUM.enabled) return json({ ok: false, error: "disabled" }, 404);
  const user = await verifyInitData(body && body.initData, env);
  if (!user) return json({ ok: false, error: "auth" }, 401);
  const meta = tier ? TIER_META[tier] : null;
  const req = meta ? {
    title: meta.title,
    description: meta.description,
    payload: "support:" + user.id + ":" + tier,
    provider_token: "",
    currency: "XTR",
    prices: [{ label: meta.label, amount: tier }]
  } : {
    title: PREMIUM.title,
    description: PREMIUM.description,
    payload: "premium:" + user.id,
    provider_token: "",
    currency: "XTR",
    prices: [{ label: PREMIUM.title, amount: PREMIUM.stars }],
    subscription_period: PREMIUM.period
  };
  const r = await tg(env, "createInvoiceLink", req);
  if (!r || !r.ok) return json({ ok: false, error: (r && r.description) || "invoice" }, 502);
  return json({ ok: true, url: r.result });
}

// Telegram waits ~10 s for this answer, otherwise the payment fails.
async function onPreCheckout(q, env) {
  const p = String(q.invoice_payload || ""), uid = q.from && q.from.id;
  const allowedTiers = SUPPORT_TIERS.concat(LEGACY_SUPPORT_TIERS);
  const supM = /^support:([0-9]+):([0-9]+)$/.exec(p);
  const supAmt = supM ? Number(supM[2]) : 0;
  const isSup = !!supM && Number(supM[1]) === uid && allowedTiers.indexOf(supAmt) >= 0 && q.total_amount === supAmt;
  const isPrem = PREMIUM.enabled && q.total_amount === PREMIUM.stars && p === "premium:" + uid;
  const good = q.currency === "XTR" && (isSup || isPrem);
  if (!good) {
    console.error("[STARS_PRECHECKOUT_DECLINED]", { id: q && q.id, uid, currency: q && q.currency, amount: q && q.total_amount, payload: p });
    await pushLog(env, { kind: "stars_precheckout", tg_id: uid, message: "declined: " + p + " amount=" + (q && q.total_amount) + " cur=" + (q && q.currency), source: "pre_checkout_query" });
  }
  const res = await tg(env, "answerPreCheckoutQuery", good
    ? { pre_checkout_query_id: q.id, ok: true }
    : { pre_checkout_query_id: q.id, ok: false, error_message: "Платёж сейчас недоступен. Попробуй позже 🙏" });
  if (!res || !res.ok) {
    console.error("[STARS_PRECHECKOUT_ERR]", { id: q && q.id, uid, err: res && res.description });
    await pushLog(env, { kind: "stars_precheckout", tg_id: uid, message: "answerPreCheckoutQuery failed: " + ((res && res.description) || "no response"), source: "pre_checkout_query" });
  }
  return res;
}

async function onPayment(m, env) {
  const sp = m.successful_payment, uid = m.from && m.from.id;
  if (!sp || !uid) {
    console.error("[STARS_PAYMENT_ERR] missing sp or uid", { hasSp: !!sp, uid });
    return;
  }
  const chId = String(sp.telegram_payment_charge_id || "");
  if (!chId) {
    console.error("[STARS_PAYMENT_ERR] empty charge_id", { uid, payload: sp.invoice_payload });
    await pushLog(env, { kind: "stars_payment", tg_id: uid, message: "empty charge_id for " + sp.invoice_payload, source: "successful_payment" });
    return;
  }
  try {
    if (!(await ensureSchema(env))) throw new Error("db schema failed");
    const seen = await env.DB.prepare("SELECT until FROM payments WHERE charge_id = ?1").bind(chId).first();
    if (seen) {
      console.error("[STARS_PAYMENT_DUP] duplicate charge_id skipped", { uid, chId });
      return; // duplicate webhook delivery: do not extend subscription or re-send thanks
    }
    const old = await env.DB.prepare("SELECT until, tier FROM subs WHERE user_id = ?1").bind(uid).first();
    const t = now();
    const base = Math.max(t, (old && old.until) || 0);
    const isSup = String(sp.invoice_payload || "").startsWith("support:");
    const until = isSup ? (t + 100 * 365 * 86400) : (Number(sp.subscription_expiration_date) || base + PREMIUM.period);
    const amount = Number(sp.total_amount) || 0;
    const paidTier = tierFromAmount(amount, !!sp.is_recurring);
    const oldTier = (old && old.until > t) ? (old.tier || "plus") : "free";
    const nextTier = tierRank(paidTier) >= tierRank(oldTier) ? paidTier : oldTier;
    // Every payment is kept (charge id is needed for refunds and for editUserStarSubscription).
    await env.DB.batch([
      env.DB.prepare("INSERT INTO payments (charge_id, user_id, amount, payload, until, recurring, refunded, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, ?7)")
        .bind(chId, uid, amount, String(sp.invoice_payload || "").slice(0, 128), until, sp.is_recurring ? 1 : 0, t),
      env.DB.prepare("INSERT INTO subs (user_id, until, charge_id, updated, tier) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(user_id) DO UPDATE SET until = MAX(subs.until, excluded.until), charge_id = excluded.charge_id, updated = excluded.updated, tier = excluded.tier")
        .bind(uid, until, chId, t, nextTier)
    ]);
    let msg;
    if (!isSup) {
      msg = TEXT.premiumThanks(until);
    } else if (paidTier === "founder") {
      msg = "👑 <b>Добро пожаловать в клуб Основателей Lingo Brain!</b>" + NL + NL +
        "Все 94 темы сразу, бесплатный щит серии 0 XP, +25% XP, 4 цветовые темы интерфейса, легендарная 3D-рамка с короной и титул «👑 Основатель» навсегда твои!";
    } else if (paidTier === "plus") {
      msg = "⭐ <b>Lingo Plus активирован навсегда!</b>" + NL + NL +
        "Все 94 темы открыты сразу, щит серии бесплатен (0 XP), +25% XP во всех раундах, 4 цветовые темы интерфейса, рамка «Аврора» и VIP-маскот уже ждут тебя в приложении!";
    } else {
      msg = "☕ <b>Спасибо за кофе и поддержку Lingo Brain!</b>" + NL + NL +
        "Золотая 3D-рамка Nano Banana, титул «⭐ Меценат» и все 4 стиля карточки с маскотом открыты для тебя навсегда 💛";
    }
    if (!sp.is_recurring || sp.is_first_recurring) await send(env, m.chat.id, msg, { reply_markup: appKeyboard("🚀 Открыть Lingo Brain") });
  } catch (e) {
    console.error("[STARS_PAYMENT_ERR] failed processing payment", { uid, chId, err: (e && (e.stack || e.message)) || String(e) });
    await pushLog(env, { kind: "stars_payment", tg_id: uid, message: String((e && e.message) || e), source: "successful_payment" });
    throw e;
  }
}

async function onRefund(m, env) {
  const rp = m.refunded_payment, uid = m.from && m.from.id;
  if (!rp || !uid) return;
  const chId = String(rp.telegram_payment_charge_id || "");
  if (!chId) return;
  if (!(await ensureSchema(env))) throw new Error("db schema failed");
  const refundedRow = await env.DB.prepare("SELECT payload, recurring FROM payments WHERE charge_id = ?1").bind(chId).first();
  await env.DB.prepare("UPDATE payments SET refunded = 1 WHERE charge_id = ?1").bind(chId).run();
  const t = now();
  const isSubRefund = (refundedRow && (refundedRow.recurring === 1 || String(refundedRow.payload || "").startsWith("premium:")))
    || String(rp.invoice_payload || "").startsWith("premium:");
  const remSql = isSubRefund
    ? "SELECT charge_id, amount, until, recurring FROM payments WHERE user_id = ?1 AND refunded = 0 AND until > ?2 AND payload LIKE 'support:%'"
    : "SELECT charge_id, amount, until, recurring FROM payments WHERE user_id = ?1 AND refunded = 0 AND until > ?2";
  const rem = await env.DB.prepare(remSql).bind(uid, t).all();
  const rows = (rem && rem.results) || [];
  let best = null;
  for (const row of rows) {
    const tr = tierFromAmount(row.amount, !!row.recurring);
    const rank = tierRank(tr);
    if (!best || rank > best.rank || (rank === best.rank && (row.until || 0) > best.until)) {
      best = { tier: tr, rank, until: row.until || 0, charge_id: row.charge_id };
    }
  }
  if (best && best.until > t) {
    await env.DB.prepare("UPDATE subs SET until = ?2, charge_id = ?3, tier = ?4, updated = ?5 WHERE user_id = ?1")
      .bind(uid, best.until, best.charge_id, best.tier, t).run();
  } else {
    await env.DB.prepare("UPDATE subs SET until = 0, tier = 'free', updated = ?2 WHERE user_id = ?1")
      .bind(uid, t).run();
  }
}

// POST /api/remind {initData, on, hour, tz, lang} -> {ok, enabled, hour}
async function onRemindApi(request, env) {
  try {
    let body;
    try {
      const raw = await request.text();
      if (raw.length > 8192) return json({ ok: false, error: "too big" }, 413);
      body = JSON.parse(raw);
    } catch (e) {
      console.error("[REMIND_ERR] bad json:", e && (e.stack || e.message));
      await pushLog(env, { kind: "remind_err", message: "bad json: " + ((e && e.message) || e), source: "/api/remind" });
      return json({ ok: false, error: "bad json" }, 400);
    }
    const user = await verifyInitData(body && body.initData, env);
    if (!user) {
      console.error("[REMIND_ERR] auth failed", { hasInitData: !!(body && body.initData) });
      await pushLog(env, { kind: "remind_err", message: "auth failed (hasInitData=" + !!(body && body.initData) + ")", source: "/api/remind" });
      return json({ ok: false, error: "auth" }, 401);
    }
    if (!(await ensureSchema(env))) {
      console.error("[REMIND_ERR] db schema unavailable", { uid: user.id });
      await pushLog(env, { kind: "remind_err", tg_id: user.id, message: "db schema unavailable", source: "/api/remind" });
      return json({ ok: false, error: "db" }, 503);
    }
    const on = body.on ? 1 : 0;
    const hour = Number.isFinite(Number(body.hour)) ? Math.max(0, Math.min(23, Math.round(Number(body.hour)))) : REMIND.defaultHour;
    const tz = Number.isFinite(Number(body.tz)) && Math.abs(Number(body.tz)) <= 14 * 60 ? Math.round(Number(body.tz)) : REMIND.defaultTz;
    const track = body.lang === "es" || body.lang === "en" ? body.lang : null;
    await touchUser(env, user.id, track);
    const saved = await dbRun(env,
      "INSERT INTO remind (user_id, enabled, hour, tz, blocked) VALUES (?1, ?2, ?3, ?4, 0) " +
      "ON CONFLICT(user_id) DO UPDATE SET enabled = excluded.enabled, hour = excluded.hour, tz = excluded.tz, blocked = 0",
      [user.id, on, hour, tz]);
    if (!saved) {
      console.error("[REMIND_ERR] dbRun INSERT remind failed", { uid: user.id, on, hour, tz });
      await pushLog(env, { kind: "remind_err", tg_id: user.id, message: "dbRun INSERT remind failed", source: "/api/remind" });
      return json({ ok: false, error: "db_write" }, 500);
    }
    return json({ ok: true, enabled: on, hour: hour });
  } catch (e) {
    console.error("[REMIND_ERR] unhandled exception:", e && (e.stack || e.message || e));
    await pushLog(env, { kind: "remind_err", message: String((e && (e.stack || e.message)) || e), source: "/api/remind" });
    return json({ ok: false, error: "server" }, 500);
  }
}

// POST /api/client-log { initData?, message, source, lineno, build }
async function onClientLog(request, env) {
  try {
    const raw = await request.text();
    if (!raw || raw.length > 8192) return json({ ok: false, error: "size" }, 400);
    const data = JSON.parse(raw);
    const msg = String((data && data.message) || "").trim();
    if (!msg) return json({ ok: false, error: "empty" }, 400);
    const verifiedUser = data && data.initData ? await verifyInitData(data.initData, env) : null;
    const rateKey = verifiedUser ? ("u:" + verifiedUser.id) : ("ip:" + (request.headers.get("cf-connecting-ip") || "anon"));
    if (!allowLog(rateKey)) return json({ ok: false, error: "rate_limited" }, 429);
    console.error("[CLIENT_ERR]", { tg_id: verifiedUser ? verifiedUser.id : null, message: msg.slice(0, 200), source: data && data.source, lineno: data && data.lineno });
    await pushLog(env, {
      kind: "client",
      tg_id: verifiedUser ? verifiedUser.id : null,
      message: msg,
      source: data && data.source,
      lineno: data && data.lineno,
      build: (data && data.build) || WORKER_VERSION
    });
    return json({ ok: true });
  } catch (e) {
    console.error("[CLIENT_ERR] parse failed:", e && e.message);
    return json({ ok: false, error: "bad json" }, 400);
  }
}

// GET /api/client-logs?key=<SETUP_KEY|WEBHOOK_SECRET>&kind=<optional>&limit=<1..50>
async function onClientLogsGet(request, url, env) {
  if (!isAdminKey(reqKey(request, url), env, true)) return json({ ok: false, error: "forbidden" }, 403);
  const kind = (url.searchParams.get("kind") || "").trim().slice(0, 32);
  const limit = Math.max(1, Math.min(50, Number(url.searchParams.get("limit")) || 50));
  let dbLogs = [];
  if (await ensureSchema(env)) {
    try {
      const r = kind
        ? await env.DB.prepare("SELECT id, ts, kind, tg_id, message, source, lineno, build FROM app_logs WHERE kind = ?1 ORDER BY id DESC LIMIT ?2").bind(kind, limit).all()
        : await env.DB.prepare("SELECT id, ts, kind, tg_id, message, source, lineno, build FROM app_logs ORDER BY id DESC LIMIT ?1").bind(limit).all();
      dbLogs = (r && r.results) || [];
    } catch (e) {
      console.error("[LOGS_GET_ERR]", e && e.message);
    }
  }
  const fallback = kind ? MEM_LOGS.filter((x) => x.kind === kind).slice(0, limit) : MEM_LOGS.slice(0, limit);
  const logs = dbLogs.length ? dbLogs : fallback;
  return json({ ok: true, count: logs.length, logs: logs });
}

// ---------- Daily reminders (Cron Trigger, hourly) ----------
// Local time = UTC + tz minutes. Day keys are "YYYY-MM-DD" in that local time.
function localNow(tz, t) {
  const d = new Date(((t == null ? now() : t) + tz * 60) * 1000);
  return { hour: d.getUTCHours(), day: d.toISOString().slice(0, 10) };
}
function fillText(tpl, p) {
  return tpl.replace(/\{name\}/g, p.name).replace(/\{streak\}/g, String(p.streak));
}
function pickReminder(p) {
  const pool = p.daysIdle >= REMIND.comebackAfterDays ? REMIND.comeback : (p.streak >= 2 ? REMIND.streak : REMIND.regular);
  return fillText(pool[Math.floor(Math.random() * pool.length)], p);
}
const remindKeyboard = () => ({
  inline_keyboard: [[{ text: "🚀 2 минуты", web_app: { url: APP_URL } }], [{ text: "⏰ Время / выключить", callback_data: "rm:menu" }]]
});

async function runReminders(env, t) {
  if (!(await ensureSchema(env))) return { sent: 0 };
  t = t == null ? now() : t;
  const rows = await env.DB.prepare(
    "SELECT u.id, u.last_seen, r.enabled, r.hour, r.tz, r.last_sent, r.last_round, p.streak, p.name " +
    "FROM users u LEFT JOIN remind r ON r.user_id = u.id LEFT JOIN players p ON p.id = u.id " +
    "WHERE COALESCE(r.enabled, 1) = 1 AND COALESCE(r.blocked, 0) = 0 AND u.last_seen > ?1"
  ).bind(t - REMIND.quietAfterDays * 86400).all().catch((e) => { console.log("remind query", e && e.message); return { results: [] }; });
  let sent = 0, skipped = 0;
  for (const r of rows.results || []) {
    if (sent >= 300) break; // stays well under Telegram's ~30 msg/s and the Worker time limit
    const tz = r.tz == null ? REMIND.defaultTz : r.tz, hour = r.hour == null ? REMIND.defaultHour : r.hour;
    const ln = localNow(tz, t);
    if (ln.hour !== hour || r.last_sent === ln.day) { skipped++; continue; }
    if (r.last_round && localNow(tz, r.last_round).day === ln.day) { skipped++; continue; }
    const lastAct = Math.max(r.last_round || 0, r.last_seen || 0);
    const daysIdle = r.last_round ? Math.floor((t - r.last_round) / 86400) : Math.floor((t - lastAct) / 86400);
    const text = pickReminder({ name: esc(r.name || "друг"), streak: r.streak || 0, daysIdle: daysIdle });
    const res = await send(env, r.id, text, { reply_markup: remindKeyboard() });
    if (res && res.ok) {
      sent++;
      await dbRun(env, "INSERT INTO remind (user_id, last_sent) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET last_sent = excluded.last_sent", [r.id, ln.day]);
    } else if (res && (res.error_code === 403 || (res.error_code === 400 && /chat not found/i.test(res.description || "")))) {
      await dbRun(env, "INSERT INTO remind (user_id, blocked) VALUES (?1, 1) ON CONFLICT(user_id) DO UPDATE SET blocked = 1", [r.id]);
    }
  }
  if (sent) await noteMeta(env, "last_remind", { t: t, sent: sent });
  return { sent: sent, skipped: skipped };
}

function remindMenu(cur) {
  const label = (h) => (cur && cur.enabled !== 0 && (cur.hour == null ? REMIND.defaultHour : cur.hour) === h ? "✅ " : "") + h + ":00";
  return {
    inline_keyboard: [
      REMIND.hours.map((h) => ({ text: label(h), callback_data: "rm:" + h })),
      [{ text: "👀 Пример", callback_data: "rm:test" }, { text: (cur && cur.enabled === 0 ? "✅ " : "") + "🔕 Выключить", callback_data: "rm:off" }]
    ]
  };
}
async function remindState(env, id) {
  return (await dbFirst(env, "SELECT enabled, hour, tz, last_round FROM remind WHERE user_id = ?1", [id])) || { enabled: 1, hour: null, tz: null, last_round: null };
}
const remindText = (st) => st.enabled === 0
  ? "🔕 Напоминания выключены. Выбери время, чтобы включить:"
  : "⏰ Напоминаю раз в день, только если ты ещё не занимался. Сейчас: <b>" + (st.hour == null ? REMIND.defaultHour : st.hour) + ":00</b> по твоему времени.";

async function onRemindCmd(m, env) {
  if (!(await ensureSchema(env))) return;
  const st = await remindState(env, m.from.id);
  return send(env, m.chat.id, remindText(st), { reply_markup: remindMenu(st) });
}

async function onStreakCmd(m, env) {
  if (!(await ensureSchema(env))) {
    return send(env, m.chat.id, "Открой приложение, чтобы посмотреть свою серию и XP 👇", { reply_markup: appKeyboard() });
  }
  const uid = m.from && m.from.id;
  const p = await dbFirst(env, "SELECT xp, streak, learned, rounds, title FROM players WHERE id = ?1", [uid]);
  const rem = await remindState(env, uid);
  if (!p || (!p.rounds && !p.xp)) {
    return send(env, m.chat.id, "Ты ещё не прошёл первый раунд 🧠" + NL + "Начни с 2 минут — и серия запустится прямо сейчас!", { reply_markup: appKeyboard("🚀 Начать раунд") });
  }
  const tz = rem.tz == null ? REMIND.defaultTz : rem.tz;
  const doneToday = !!(rem.last_round && localNow(tz, rem.last_round).day === localNow(tz).day);
  const lvl = Math.floor((p.xp || 0) / 200) + 1;
  const lines = [
    "🔥 <b>Твой прогресс в Lingo Brain</b>",
    "",
    "• Серия: <b>" + (p.streak || 0) + " дн.</b>",
    "• Уровень " + lvl + " · <b>" + (p.xp || 0) + " XP</b>",
    "• Раундов: <b>" + (p.rounds || 0) + "</b> · Выучено слов: <b>" + (p.learned || 0) + "</b>",
    "",
    doneToday ? "✅ Цель дня уже закрыта! Всё сверху — бонус 💛" : "⏳ Сегодня раунда ещё не было — 2 минуты и день засчитан!"
  ];
  return send(env, m.chat.id, lines.join(NL), { reply_markup: appKeyboard(doneToday ? "⚡ Сыграть ещё раунд" : "🚀 Закрыть цель дня") });
}

async function onPlusCmd(m, env) {
  const lines = [
    "⭐ <b>Lingo Plus — раз и навсегда</b>",
    "",
    "Все 94 темы бесплатны в СДВГ-порядке шаг за шагом. Разовая покупка в звёздах Telegram без подписок открывает:",
    "",
    "☕ <b>75 ⭐ Кофе автору</b>",
    "Золотая 3D-рамка Nano Banana + титул «Меценат» + все 4 стиля карточки с маскотом",
    "",
    "⭐ <b>150 ⭐ Lingo Plus Навсегда (Хит)</b>",
    "Всё из Кофе + <b>все 94 темы сразу</b> + <b>бесплатный щит серии 0 XP (до 3 шт.)</b> + <b>+25% XP во всех раундах</b> + <b>4 цветовые темы интерфейса</b> + рамка «Аврора» и VIP-маскот",
    "",
    "👑 <b>350 ⭐ Основатель</b>",
    "Всё из Lingo Plus + легендарная 3D-рамка с короной и эксклюзивный титул «Основатель»",
    "",
    "Выбери уровень поддержки 👇"
  ];
  const kb = {
    inline_keyboard: [
      [{ text: "⭐ Lingo Plus · 150 ⭐ (Хит)", callback_data: "plus:150" }],
      [{ text: "☕ Кофе · 75 ⭐", callback_data: "plus:75" }, { text: "👑 Основатель · 350 ⭐", callback_data: "plus:350" }],
      [{ text: "📱 Примерить в приложении", web_app: { url: APP_URL } }]
    ]
  };
  return send(env, m.chat.id, lines.join(NL), { reply_markup: kb });
}

async function onCallback(q, env) {
  const data = String(q.data || ""), uid = q.from && q.from.id, msg = q.message;
  if (data.startsWith("plus:") && uid) {
    const tier = Number(data.slice(5));
    const meta = SUPPORT_TIERS.indexOf(tier) >= 0 ? TIER_META[tier] : null;
    if (!meta) return tg(env, "answerCallbackQuery", { callback_query_id: q.id, text: "Тариф недоступен" });
    const inv = await tg(env, "sendInvoice", {
      chat_id: uid,
      title: meta.title,
      description: meta.description,
      payload: "support:" + uid + ":" + tier,
      provider_token: "",
      currency: "XTR",
      prices: [{ label: meta.label, amount: tier }]
    });
    return tg(env, "answerCallbackQuery", {
      callback_query_id: q.id,
      text: inv && inv.ok ? "Счёт в звёздах отправлен ⭐" : "Не удалось открыть счёт, попробуй позже 🙏"
    });
  }
  if (!data.startsWith("rm:") || !uid || !(await ensureSchema(env))) return tg(env, "answerCallbackQuery", { callback_query_id: q.id });
  const v = data.slice(3);
  if (v === "test") {
    const p = await dbFirst(env, "SELECT name, streak FROM players WHERE id = ?1", [uid]);
    await send(env, uid, pickReminder({ name: esc((p && p.name) || (q.from.first_name) || "друг"), streak: (p && p.streak) || 0, daysIdle: 0 }), { reply_markup: remindKeyboard() });
    return tg(env, "answerCallbackQuery", { callback_query_id: q.id, text: "Вот так это выглядит 👇" });
  }
  if (v === "off") {
    await dbRun(env, "INSERT INTO remind (user_id, enabled) VALUES (?1, 0) ON CONFLICT(user_id) DO UPDATE SET enabled = 0", [uid]);
  } else if (v !== "menu") {
    const h = Number(v);
    if (REMIND.hours.indexOf(h) < 0) return tg(env, "answerCallbackQuery", { callback_query_id: q.id });
    await dbRun(env, "INSERT INTO remind (user_id, enabled, hour, blocked) VALUES (?1, 1, ?2, 0) ON CONFLICT(user_id) DO UPDATE SET enabled = 1, hour = excluded.hour, blocked = 0", [uid, h]);
  }
  const st = await remindState(env, uid);
  if (v === "menu" || !msg) await send(env, uid, remindText(st), { reply_markup: remindMenu(st) });
  else await tg(env, "editMessageText", { chat_id: msg.chat.id, message_id: msg.message_id, text: remindText(st), parse_mode: "HTML", reply_markup: remindMenu(st) });
  return tg(env, "answerCallbackQuery", { callback_query_id: q.id, text: v === "off" ? "Выключено 🔕" : v === "menu" ? "" : "Готово ✅" });
}

// Keeps the webhook's allowed_updates and the command menu in sync with the code without a manual /setup.
let botConfigSynced = false;
async function syncBotConfig(env) {
  if (botConfigSynced || !env.WEBHOOK_SECRET || !(await ensureSchema(env))) return;
  const want = JSON.stringify({ u: WEBHOOK_UPDATES, c: BOT.commands });
  const row = await dbFirst(env, "SELECT v FROM meta WHERE k = 'bot_config'");
  if (row && row.v === want) { botConfigSynced = true; return; }
  const wh = await tg(env, "setWebhook", { url: BOT_URL + "/webhook", secret_token: env.WEBHOOK_SECRET, allowed_updates: WEBHOOK_UPDATES });
  const cm = await tg(env, "setMyCommands", { commands: BOT.commands });
  if (wh && wh.ok && cm && cm.ok) { await dbRun(env, "INSERT OR REPLACE INTO meta (k, v) VALUES ('bot_config', ?1)", [want]); botConfigSynced = true; }
}

function b64bytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function tgPhoto(env, chatId, bytes, caption, markup) {
  try {
    const fd = new FormData();
    fd.append("chat_id", String(chatId));
    fd.append("caption", caption);
    fd.append("parse_mode", "HTML");
    fd.append("reply_markup", JSON.stringify(markup));
    fd.append("photo", new Blob([bytes], { type: "image/jpeg" }), "lingo-brain.jpg");
    const r = await fetch("https://api.telegram.org/bot" + token(env) + "/sendPhoto", { method: "POST", body: fd });
    try { return await r.json(); } catch (e) { return { ok: false, status: r.status }; }
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

// POST /api/card {initData, image: dataURL jpeg, send?: bool} -> {ok, url, sent}
async function onCard(request, env) {
  let body;
  try { const raw = await request.text(); if (raw.length > 2600000) return json({ ok: false, error: "too big" }, 413); body = JSON.parse(raw); }
  catch (e) { await noteMeta(env, "last_sync_err", { t: now(), e: "bad json" }); return json({ ok: false, error: "bad json" }, 400); }
  const user = await verifyInitData(body && body.initData, env);
  if (!user) return json({ ok: false, error: "auth" }, 401);
  const b64 = String(body.image || "").split(",").pop();
  let bytes;
  try { bytes = b64bytes(b64); } catch (e) { return json({ ok: false, error: "bad image" }, 400); }
  if (bytes.length < 1000 || bytes.length > 1900000 || bytes[0] !== 0xFF || bytes[1] !== 0xD8) return json({ ok: false, error: "bad image" }, 400);
  if (!(await ensureSchema(env))) return json({ ok: false, error: "db" }, 503);
  const id = hex(crypto.getRandomValues(new Uint8Array(12)));
  await dbRun(env, "DELETE FROM cards WHERE ts < ?1", [now() - 2 * 86400]);
  await dbRun(env, "INSERT INTO cards (id, user_id, data, ts) VALUES (?1, ?2, ?3, ?4)", [id, user.id, b64, now()]);
  const url = new URL(request.url).origin + "/card/" + id + ".jpg";
  let sent = false, error = null;
  if (body.send) {
    const r = await tgPhoto(env, user.id, bytes, "🧠 Мой результат в <b>Lingo Brain</b>!" + NL + "Перешли другу — пусть попробует обогнать 👇",
      { inline_keyboard: [[{ text: "🚀 Обогнать меня", url: refLink(user.id) }]] });
    sent = !!(r && r.ok);
    if (!sent) error = (r && (r.description || r.error)) || "send failed";
  }
  return json({ ok: true, url: url, sent: sent, error: error, invite: refLink(user.id) });
}

async function onCardGet(id, env) {
  if (!/^[0-9a-f]{24}$/.test(id) || !(await ensureSchema(env))) return new Response("not found", { status: 404, headers: SEC_HEADERS });
  const row = await dbFirst(env, "SELECT data FROM cards WHERE id = ?1", [id]);
  if (!row || !row.data) return new Response("not found", { status: 404, headers: SEC_HEADERS });
  return new Response(b64bytes(row.data), {
    headers: { ...SEC_HEADERS, "content-type": "image/jpeg", "cache-control": "public, max-age=86400", "Access-Control-Allow-Origin": "*" }
  });
}

function isAdminUser(m, env) {
  const fromId = String((m.from && m.from.id) || "");
  return !!(env.ADMIN_CHAT_ID && safeEq(fromId, String(env.ADMIN_CHAT_ID).trim()));
}

// /stats: только для ADMIN_CHAT_ID
async function onStats(m, env) {
  const fromId = String((m.from && m.from.id) || "");
  if (!env.ADMIN_CHAT_ID) {
    return send(env, m.chat.id, "⚙️ /stats пока не настроена." + NL + "Твой Telegram ID: <code>" + esc(fromId) + "</code>" + NL +
      "Добавь его в Cloudflare → Worker → Settings → Variables как ADMIN_CHAT_ID (тип Text).");
  }
  if (!isAdminUser(m, env)) {
    return send(env, m.chat.id, TEXT.fallback, { reply_markup: appKeyboard() });
  }
  if (!env.DB || !(await ensureSchema(env))) return send(env, m.chat.id, "⚠️ База не подключена (нет binding DB).");
  const day = now() - 86400;
  const total = await dbFirst(env, "SELECT COUNT(*) AS n FROM users");
  const dau = await dbFirst(env, "SELECT COUNT(*) AS n FROM users WHERE last_seen >= ?1", [day]);
  const rounds = await dbFirst(env, "SELECT COUNT(*) AS n, COALESCE(SUM(xp), 0) AS xp FROM events WHERE event = 'round_completed'");
  const rounds24 = await dbFirst(env, "SELECT COUNT(*) AS n FROM events WHERE event = 'round_completed' AND ts >= ?1", [day]);
  let top = await dbFirst(env, "SELECT track, COUNT(*) AS n FROM events WHERE event = 'round_completed' AND track IN ('es', 'en') GROUP BY track ORDER BY n DESC LIMIT 1");
  if (!top) top = await dbFirst(env, "SELECT track, COUNT(*) AS n FROM events WHERE event = 'topic_selected' AND track IN ('es', 'en') GROUP BY track ORDER BY n DESC LIMIT 1");
  const low = await dbFirst(env, "SELECT COUNT(*) AS n FROM events WHERE event = 'energy_mode_used'");
  const subs = await dbFirst(env, "SELECT COUNT(*) AS n FROM subs WHERE until > ?1", [now()]);
  const remOn = await dbFirst(env, "SELECT COUNT(*) AS n FROM remind WHERE enabled = 1 AND blocked = 0");
  const errs24 = await dbFirst(env, "SELECT COUNT(*) AS n FROM app_logs WHERE ts >= ?1", [day]);
  const v = (r, k) => (r && r[k] != null ? r[k] : "?");
  const lines = [
    "📊 <b>Lingo Brain: статистика</b> (" + WORKER_VERSION + ")",
    "",
    "👥 Всего юзеров: <b>" + v(total, "n") + "</b>",
    "🔥 Активные за 24 ч (DAU): <b>" + v(dau, "n") + "</b>",
    "✅ Раундов за всё время: <b>" + v(rounds, "n") + "</b> (за 24 ч: " + v(rounds24, "n") + ")",
    "🏆 Самый популярный трек: <b>" + (top && top.track ? TRACK_NAME[top.track] + " (" + top.n + ")" : "пока нет данных") + "</b>",
    "🪫 Режим «Нет сил»: " + v(low, "n") + " раз",
    "⭐ XP заработано: " + v(rounds, "xp"),
    "👑 Поддержали проект: " + v(subs, "n") + " · ⏰ Напоминания: " + v(remOn, "n"),
    "🐞 Ошибок за 24 ч: " + v(errs24, "n") + " (/logs)"
  ];
  if ([total, dau, rounds].some((x) => x === null)) lines.push("", "⚠️ Часть запросов к базе не удалась, смотри логи Worker.");
  return send(env, m.chat.id, lines.join(NL));
}

// /logs: последние ошибки (только для ADMIN_CHAT_ID)
async function onLogsCmd(m, env) {
  if (!isAdminUser(m, env)) return send(env, m.chat.id, TEXT.fallback, { reply_markup: appKeyboard() });
  let rows = [];
  if (env.DB && (await ensureSchema(env))) {
    try {
      const r = await env.DB.prepare("SELECT ts, kind, tg_id, message, source, lineno FROM app_logs ORDER BY id DESC LIMIT 8").all();
      rows = (r && r.results) || [];
    } catch (e) {}
  }
  if (!rows.length) return send(env, m.chat.id, "✅ Ошибок в журнале нет.");
  const lines = ["🐞 <b>Последние ошибки (" + rows.length + ")</b>", ""];
  for (const x of rows) {
    const dt = new Date((x.ts || 0) * 1000).toISOString().slice(5, 16).replace("T", " ");
    lines.push("• <code>" + esc(dt) + "</code> [<b>" + esc(x.kind) + "</b>] " + esc(String(x.message || "").slice(0, 120)) + (x.source ? " (" + esc(x.source) + (x.lineno ? ":" + x.lineno : "") + ")" : ""));
  }
  return send(env, m.chat.id, lines.join(NL));
}

// /gift: бесплатное переключение тестовых уровней для админа (/gift, /gift plus, /gift coffee, /gift off)
async function onGift(m, env) {
  if (!isAdminUser(m, env)) {
    return send(env, m.chat.id, TEXT.fallback, { reply_markup: appKeyboard() });
  }
  if (!env.DB || !(await ensureSchema(env))) return send(env, m.chat.id, "⚠️ База не подключена.");
  const arg = (String(m.text || "").trim().split(/\s+/)[1] || "").toLowerCase();
  const turnOff = arg === "off";
  const tier = turnOff ? "free" : (arg === "coffee" ? "coffee" : (arg === "plus" ? "plus" : "founder"));
  const until = turnOff ? 0 : now() + PREMIUM.period;
  await dbRun(env, "INSERT INTO subs (user_id, until, charge_id, updated, tier) VALUES (?1, ?2, 'gift', ?3, ?4) ON CONFLICT(user_id) DO UPDATE SET until = excluded.until, charge_id = excluded.charge_id, updated = excluded.updated, tier = excluded.tier",
    [m.from.id, until, now(), tier]);
  const tierLabel = tier === "founder" ? "👑 Основатель (founder)" : tier === "plus" ? "⭐ Lingo Plus (plus)" : "☕ Кофе автору (coffee)";
  return send(env, m.chat.id, turnOff
    ? "🔕 Тестовый статус <b>выключен</b>. Напиши /gift, /gift plus или /gift coffee, чтобы включить снова."
    : "🎁 Тестовый статус <b>" + tierLabel + "</b> включён на 30 дней! Все перки и косметика уровня уже работают 👇" + NL + "<i>Переключение: /gift · /gift plus · /gift coffee · /gift off</i>",
    { reply_markup: appKeyboard("🚀 Проверить косметику") });
}

function send(env, chatId, text, extra) {
  return tg(env, "sendMessage", Object.assign({
    chat_id: chatId,
    text: text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true }
  }, extra || {}));
}

async function onFeedback(m, env) {
  await send(env, m.chat.id, TEXT.feedbackThanks);
  if (!env.ADMIN_CHAT_ID) return;
  const f = m.from || {};
  const who = esc(f.first_name || "?") + (f.username ? " @" + esc(f.username) : "") + " (id " + f.id + ")";
  await send(env, env.ADMIN_CHAT_ID, "📝 <b>Отзыв</b> от " + who + NL + NL + esc(m.text || "[не текст]"));
}

async function onUpdate(update, env) {
  if (update.pre_checkout_query) return onPreCheckout(update.pre_checkout_query, env);
  if (update.callback_query) return onCallback(update.callback_query, env);
  const m = update.message;
  if (!m || !m.chat || m.chat.type !== "private") return;
  if (m.successful_payment) return onPayment(m, env);
  if (m.refunded_payment) return onRefund(m, env);
  const chatId = m.chat.id;
  const name = esc((m.from && m.from.first_name) || "друг");
  const text = (m.text || "").trim();

  const r = m.reply_to_message;
  if (r && r.from && r.from.is_bot && (r.text || "").startsWith(FEEDBACK_MARK)) {
    return onFeedback(m, env);
  }

  if (m.from && m.from.id) await touchUser(env, m.from.id, null);

  const cmd = text.startsWith("/") ? text.split(" ")[0].split("@")[0].slice(1).toLowerCase() : "";
  if (cmd === "stats") return onStats(m, env);
  if (cmd === "logs") return onLogsCmd(m, env);
  if (cmd === "gift") return onGift(m, env);
  if (cmd === "plus") return onPlusCmd(m, env);
  if (cmd === "streak" || cmd === "today") return onStreakCmd(m, env);
  if (cmd === "start") {
    const arg = text.split(/\s+/)[1] || "";
    const topicId = parseTopicParam(arg);
    if (topicId) {
      const trackBadge = topicId.startsWith("es.") ? "🇪🇸 Испанский" : topicId.startsWith("en.") ? "🇬🇧 Английский" : "🧠 Lingo Brain";
      const msg = [
        "Привет, <b>" + name + "</b>! 👋",
        "",
        "Тебе отправили тему в <b>Lingo Brain</b> (" + trackBadge + ") 🎯",
        "⏱ Один раунд — всего 2 минуты. Жми кнопку, чтобы открыть её сразу 👇"
      ].join(NL);
      return send(env, chatId, msg, {
        reply_markup: {
          inline_keyboard: [[{ text: "🎯 Открыть тему", web_app: { url: APP_URL + "?topic=" + encodeURIComponent(topicId) } }]]
        }
      });
    }
    let extra = "";
    const ref = parseRef(arg);
    if (ref && m.from && m.from.id && ref !== m.from.id && (await ensureSchema(env))) {
      await ensurePlayer(env, m.from);
      if (await link(env, m.from.id, ref)) {
        const inv = await dbFirst(env, "SELECT name FROM players WHERE id = ?1", [ref]);
        extra = NL + NL + "🤝 Вы с <b>" + esc((inv && inv.name) || "другом") + "</b> теперь друзья: сравнивайте прогресс во вкладке «👥 Друзья».";
        await notifyNewFriend(env, ref, m.from);
      }
    }
    return send(env, chatId, TEXT.start(name) + extra, { reply_markup: appKeyboard("🚀 Начать раунд") });
  }
  if (cmd === "app") return send(env, chatId, TEXT.app, { reply_markup: appKeyboard() });
  if (cmd === "help") return send(env, chatId, TEXT.help, { reply_markup: appKeyboard() });
  if (cmd === "remind") return onRemindCmd(m, env);
  if (cmd === "paysupport") return send(env, chatId, TEXT.paysupport);
  if (cmd === "privacy") {
    return send(env, chatId, TEXT.privacy, {
      reply_markup: {
        inline_keyboard: [[{ text: "🔒 Политика конфиденциальности", url: APP_URL + "privacy.html" }]]
      }
    });
  }
  if (cmd === "feedback") {
    return send(env, chatId, TEXT.feedbackAsk, {
      reply_markup: { force_reply: true, input_field_placeholder: "Мне бы хотелось…" }
    });
  }
  return send(env, chatId, TEXT.fallback, { reply_markup: appKeyboard() });
}

// Автообновление кнопки меню: если APP_URL поменялся — бот сам переставит кнопку
let menuSynced = false;
async function syncMenu(env, force) {
  if (menuSynced && !force) return { ok: true, cached: true };
  await ensureSchema(env);
  const row = await dbFirst(env, "SELECT v FROM meta WHERE k = 'menu_url'");
  if (!force && row && row.v === APP_URL) { menuSynced = true; return { ok: true, same: true }; }
  const res = await tg(env, "setChatMenuButton", { menu_button: { type: "web_app", text: BOT.menuButtonText, web_app: { url: APP_URL } } });
  if (res && res.ok) { await dbRun(env, "INSERT OR REPLACE INTO meta (k, v) VALUES ('menu_url', ?1)", [APP_URL]); menuSynced = true; }
  return res;
}

async function setup(request, url, env) {
  if (!isAdminKey(reqKey(request, url), env, false)) return new Response("forbidden", { status: 403, headers: SEC_HEADERS });
  const check = tokenCheck(env);
  const me = await tg(env, "getMe", {});
  if (!me.ok) {
    return new Response(JSON.stringify({ allOk: false, tokenCheck: check, getMe: me }, null, 2), {
      headers: { ...SEC_HEADERS, "content-type": "application/json; charset=utf-8" }
    });
  }
  const out = {};
  out.setWebhook = await tg(env, "setWebhook", {
    url: url.origin + "/webhook",
    secret_token: env.WEBHOOK_SECRET,
    allowed_updates: WEBHOOK_UPDATES,
    drop_pending_updates: true
  });
  out.setMyCommands = await tg(env, "setMyCommands", { commands: BOT.commands });
  out.setMyDescription = await tg(env, "setMyDescription", { description: BOT.description });
  out.setMyShortDescription = await tg(env, "setMyShortDescription", { short_description: BOT.shortDescription });
  out.setMyDescriptionEn = await tg(env, "setMyDescription", { description: BOT.descriptionEn, language_code: "en" });
  out.setMyShortDescriptionEn = await tg(env, "setMyShortDescription", { short_description: BOT.shortDescriptionEn, language_code: "en" });
  out.setChatMenuButton = await tg(env, "setChatMenuButton", {
    menu_button: { type: "web_app", text: BOT.menuButtonText, web_app: { url: APP_URL } }
  });
  const allOk = Object.values(out).every((x) => x && x.ok);
  return new Response(JSON.stringify({ allOk: allOk, bot: "@" + me.result.username, version: WORKER_VERSION, results: out }, null, 2), {
    headers: { ...SEC_HEADERS, "content-type": "application/json; charset=utf-8" }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/sync-menu") {
      if (!isAdminKey(reqKey(request, url), env, false)) return json({ ok: false, error: "forbidden" }, 403);
      const res = await syncMenu(env, url.searchParams.has("force"));
      return json({ app: APP_URL, result: res });
    }
    if (url.pathname === "/api/event") {
      if (request.method === "OPTIONS") return cors();
      if (request.method === "POST") return onEvent(request, env);
      return cors(405);
    }
    if (url.pathname === "/api/client-log") {
      if (request.method === "OPTIONS") return cors();
      if (request.method === "POST") return onClientLog(request, env);
      return cors(405);
    }
    if (url.pathname === "/api/client-logs") {
      if (request.method === "OPTIONS") return cors();
      if (request.method === "GET") return onClientLogsGet(request, url, env);
      return cors(405);
    }
    if (url.pathname === "/api/health") {
      const hh = { ...SEC_HEADERS, "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "Access-Control-Allow-Origin": "*" };
      // Diagnostics are admin-only: /api/health?key=<SETUP_KEY>
      if (!isAdminKey(reqKey(request, url), env, false)) return new Response(JSON.stringify({ ok: true }), { headers: hh });
      const db = await ensureSchema(env);
      const out = { ok: true, version: WORKER_VERSION, db, now: now(), tok: /^[0-9]{6,}:[A-Za-z0-9_-]{30,}$/.test(token(env)) };
      if (db) {
        try { out.players = (await env.DB.prepare("SELECT COUNT(*) AS n FROM players").first()).n; } catch (e) { out.pe = String(e && e.message).slice(0, 120); }
        try { out.subs = (await env.DB.prepare("SELECT COUNT(*) AS n FROM subs WHERE until > ?1").bind(now()).first()).n; } catch (e) {}
        try { out.logs24h = (await env.DB.prepare("SELECT COUNT(*) AS n FROM app_logs WHERE ts >= ?1").bind(now() - 86400).first()).n; } catch (e) {}
        try { const r = await env.DB.prepare("SELECT k, v FROM meta WHERE k IN ('last_sync_err','last_sync_ok','last_remind')").all(); (r.results || []).forEach((x) => { out[x.k] = JSON.parse(x.v); }); } catch (e) {}
      }
      return new Response(JSON.stringify(out), { headers: hh });
    }
    if (url.pathname === "/api/sync" || url.pathname === "/api/card" || url.pathname === "/api/invoice" || url.pathname === "/api/remind") {
      if (request.method === "OPTIONS") return cors();
      if (request.method !== "POST") return cors(405);
      try {
        if (url.pathname === "/api/sync") return await onSync(request, env);
        if (url.pathname === "/api/invoice") return await onInvoice(request, env);
        if (url.pathname === "/api/remind") return await onRemindApi(request, env);
        return await onCard(request, env);
      }
      catch (e) {
        console.error("[API_ERR]", url.pathname, e && e.stack);
        await noteMeta(env, "last_sync_err", { t: now(), e: "server", m: String((e && e.message) || e).slice(0, 200), p: url.pathname });
        await pushLog(env, { kind: "api_err", message: String((e && e.message) || e), source: url.pathname });
        return json({ ok: false, error: "server" }, 500);
      }
    }
    if (url.pathname.startsWith("/ava/") && request.method === "GET") {
      try { return await onAva(url.pathname.slice(5).replace(".jpg", ""), env); } catch (e) { console.error("[AVA_ERR] unhandled:", e && (e.stack || e.message)); return new Response("err", { status: 500, headers: { ...SEC_HEADERS, "Access-Control-Allow-Origin": "*" } }); }
    }
    if (url.pathname.startsWith("/card/") && request.method === "GET") {
      return onCardGet(url.pathname.slice(6).replace(".jpg", ""), env);
    }
    if (url.pathname === "/setup") {
      try { return await setup(request, url, env); }
      catch (e) { return new Response("setup error: " + ((e && e.message) || e), { status: 500, headers: SEC_HEADERS }); }
    }
    if (url.pathname === "/webhook" && request.method === "POST") {
      if (!safeEq(request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "", String(env.WEBHOOK_SECRET || ""))) {
        return new Response("forbidden", { status: 403, headers: SEC_HEADERS });
      }
      try {
        if (ctx && ctx.waitUntil) ctx.waitUntil(Promise.all([syncMenu(env).catch(() => {}), syncBotConfig(env).catch(() => {})]));
        await onUpdate(await request.json(), env);
      } catch (e) {
        console.log("update error", e && e.stack);
        await pushLog(env, { kind: "webhook_err", message: String((e && e.message) || e), source: "/webhook" });
        return new Response("error", { status: 500, headers: SEC_HEADERS });
      }
      return new Response("ok", { headers: SEC_HEADERS });
    }
    return new Response("Lingo Brain bot is alive 🧠", { headers: SEC_HEADERS });
  },

  // Cron Trigger "0 * * * *": every hour, sends reminders to users whose local reminder hour is now.
  async scheduled(event, env, ctx) {
    const job = Promise.all([
      syncBotConfig(env).catch((e) => console.log("bot config", e && e.message)),
      runReminders(env).catch((e) => console.log("reminders", e && e.stack))
    ]);
    if (ctx && ctx.waitUntil) ctx.waitUntil(job); else await job;
  }
};
