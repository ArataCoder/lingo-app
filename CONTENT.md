# Lingo Brain ADHD: контент и бот

## Структура

```text
content/
  catalog.json          дерево: треки → блоки → темы (94 темы: 47 ES + 47 EN)
  config.json           режимы энергии, XP, заморозка серии, аналитика, unlock
  surprise.json         Surprise Box: 20 фактов, ложных друзей, мемов, квизов и челленджей
  topics/<track>/<block>/<topic>.json   одна тема = один файл (8 слов + 9 карточек + сценарий)
  topics/_TEMPLATE.json шаблон новой темы
  models.py             схемы pydantic v2
  validate.py           проверка JSON по pydantic-схемам
validate_content.py     лингвистический линт ES/EN, проверка графов сценариев и паритета каталога
generate_audio.py       генерация нейроозвучки MP3 (edge-tts) и проверка manifest.json
bot/worker.js           Telegram-бот и REST API на Cloudflare Workers (бесплатно, 24/7)
assets/brand/           аватарка бота, анимация описания, арт Surprise Box
```

## Типы карточек

| type | что это |
|---|---|
| `choice` | выбор 1 из 2–4 (с автоматической озвучкой правильной фразы и `explain`) |
| `flash` | карточка-переворот |
| `listen` | тренажёр уха: акцент (`es-ES`/`es-MX`/`en-US`/`en-GB`), темп и `explain` |
| `build` | конструктор фразы из плашек + шаблон |
| `speak` | скажи вслух |

`energy`: `low` (для режима «Нет сил»), `normal`, `boost`.
Сценарии: граф диалога (узлы и выборы), работает без ИИ. Блок `ai` оставлен для фазы 2.

## Как добавить тему (3 шага)

1. Скопируй `content/topics/_TEMPLATE.json` в `content/topics/<track>/<block>/<topic>.json` и заполни (8 слов в `cheatsheet`, 9 карточек с `explain`, минимум 1 сценарий).
2. В `content/catalog.json` добавь запись с `"status": "ready"` и точным совпадением `id`, `title`, `level`, `emoji`.
3. Прогони проверки:
   ```bash
   python3 content/validate.py
   python3 validate_content.py
   ```
   После пуша в `main` GitHub Action `lingo-audio.yml` сам сгенерирует MP3 через `edge-tts`.

## Бот на Cloudflare (€0)

1. Worker `lingo-brain-bot` + D1 binding `DB`.
2. Секреты (Settings → Variables and Secrets, тип **Secret**): `BOT_TOKEN`, `WEBHOOK_SECRET`, `SETUP_KEY`; опционально Text: `ADMIN_CHAT_ID`.
3. Cron Trigger: `0 * * * *` (ежечасная проверка напоминаний).
4. Деплой выполняется автоматически из `.github/workflows/ci.yml` после прохождения всех тестов (через `tools/deploy-cf.cjs` с `keep_bindings`).
5. Первичная настройка вебхука и профиля бота: `https://<твой-воркер>.workers.dev/setup?key=<SETUP_KEY>` → `"allOk": true`.
