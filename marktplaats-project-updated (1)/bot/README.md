# Telegram-бот

Работает только пока идёт парсинг: запускается в `parse.yml` вместе с парсером (job `bot`)
и выключается, когда все потоки парсера закончились (job `stop-bot` записывает номер запуска
в таблицу `bot_state`, строка `id = 2`; бот видит его и завершается). Отдельного расписания и
самозапуска у бота нет.

Для ручного запуска где угодно (VPS, ПК):

```bash
pip install -r requirements.txt
export SUPABASE_URL=... SUPABASE_SERVICE_KEY=... TG_TOKEN=... TG_CHAT_ID=...
python -u bot/bot.py   # без GITHUB_RUN_ID работает до остановки вручную (лимит ~5 ч 45 мин)
```

`GH_TOKEN` нужен только для команды `/run` (запуск parse.yml через GitHub API) и необязателен.
