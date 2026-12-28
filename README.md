# Time Messenger MCP Server — full toolkit fork

Based on [BarredEwe/time-messenger-mcp-server](https://github.com/BarredEwe/time-messenger-mcp-server) v1.5.0. This fork runs locally over stdio. Install it from this repository.

## Local setup

Use Node.js 22.12+ and npm. Run these commands from a trusted checkout.

```sh
npm ci --ignore-scripts
npm audit
npm run typecheck
npm test
npm run build
```

Set TIME_URL to your trusted HTTPS origin without an API path. Store TIME_TOKEN in a separate private file outside the checkout. Never put a token in a command argument or commit it. For example, create the file once and edit it locally.

```sh
(umask 077 && set -C && printf 'TIME_TOKEN=\n' > "$HOME/.time-mcp.env")
# Fill in TIME_TOKEN using a local editor before running the server.
TIME_URL=https://your-instance.time-messenger.ru node --env-file="$HOME/.time-mcp.env" dist/index.js
```

## Permissions

All 35 upstream tools are enabled. This includes sending messages, changing
read status, modifying categories and reading attachments. Treat retrieved
content as untrusted. The client requires HTTPS and rejects redirects.
Only explicitly supplied environment variables are read.

Use TIME_TOKEN for personal access token authentication. The optional
TIME_LOGIN_ID and TIME_PASSWORD flow supports login_with_mfa and stores a
session token in ~/.time-mcp/auth.json.

## 🧰 Инструменты

35 инструментов в восьми группах.

#### 📨 Сообщения

| Инструмент | Что делает |
|---|---|
| `send_message` | Отправляет сообщение в канал или отвечает в треде |
| `get_channel_messages` | Возвращает сообщения канала с пагинацией (корневые сообщения и ответы вперемешку, одним плоским списком) |
| `list_channel_threads` | Возвращает первые сообщения тредов канала (без ответов), постранично; содержимое треда — через `get_thread_messages` |
| `get_thread_messages` | Возвращает все сообщения треда |
| `search_messages` | Ищет сообщения в команде |
| `read_file` | Читает вложение по `file_id`. С параметром `metadata_only: true` возвращает только сведения о файле |

В сообщениях, тредах и поиске у каждого вложенного файла есть `File ID`. Если Тайм передал имя, тип и размер, они видны рядом. Для чтения передайте этот ID в `read_file`, например `{"file_id":"abc123"}`.

MCP скачивает только выбранный файл до 5 МиБ. Текст в UTF-8 и изображения PNG, JPEG, WebP и GIF возвращаются прямо в ответе. Остальные файлы, включая PDF, передаются как встроенный ресурс MCP. Для их просмотра нужна поддержка ресурсов в клиенте. Запрос метаданных доступен и для больших файлов.

#### 😀 Реакции

| Инструмент | Что делает |
|---|---|
| `add_reaction` | Ставит эмодзи-реакцию на сообщение |
| `remove_reaction` | Убирает свою реакцию с сообщения |
| `get_reactions` | Список реакций на сообщении |

`emoji_name` принимает каноническое имя (`+1`, `100`), запись с двоеточиями (`:tada:`), распространённый алиас (`thumbsup`) или сам символ (`👍`). Алиасы и символы приводятся к каноническому имени, иначе реакция встанет отдельно от той, что ставит нативный клиент.

#### 🧵 Треды

| Инструмент | Что делает |
|---|---|
| `list_threads` | Список отслеживаемых тредов в команде |
| `get_thread_stats` | Статистика непрочитанных тредов |
| `get_thread` | Информация о треде |
| `follow_thread` | Начинает отслеживать тред |
| `unfollow_thread` | Перестаёт отслеживать тред |
| `mark_thread_read` | Отмечает тред прочитанным |

#### 📢 Каналы

| Инструмент | Что делает |
|---|---|
| `list_channels` | Список каналов в команде |
| `get_channel` | Информация о канале |
| `search_channels` | Ищет каналы |
| `get_channel_unread` | Непрочитанное в канале |
| `mark_channels_read` | ⚠️ Отмечает каналы прочитанными, **без отмены** ([подробнее](#mark_channels_read)) |

#### 🗂 Категории каналов

| Инструмент | Что делает |
|---|---|
| `list_channel_categories` | Категории сайдбара в порядке отображения, с каналами |
| `create_channel_category` | Создаёт пустую пользовательскую категорию |
| `update_channel_category` | Меняет сортировку, mute или свёрнутость; переименовать можно только пользовательскую |
| `delete_channel_category` | Удаляет пользовательскую категорию, каналы возвращаются в стандартные |
| `reorder_channel_categories` | Задаёт порядок категорий, нужно перечислить все |
| `move_channel_to_category` | Переносит канал в пользовательскую категорию, «Каналы» или «Избранное» |
| `set_channel_favorite` | Добавляет в избранное или убирает; личные сообщения возвращаются в «Личные сообщения» |

#### 👥 Команды

| Инструмент | Что делает |
|---|---|
| `list_teams` | Команды пользователя |
| `get_team` | Информация о команде |
| `get_teams_unread` | Непрочитанное во всех командах |
| `get_team_unread` | Непрочитанное в одной команде |

#### 👤 Пользователи

| Инструмент | Что делает |
|---|---|
| `get_me` | Текущий пользователь |
| `get_user` | Пользователь по ID |
| `search_users` | Ищет пользователей |

#### 🔐 Авторизация

| Инструмент | Что делает |
|---|---|
| `login_with_mfa` | Завершает вход кодом двухфакторной аутентификации |

<a id="mark_channels_read"></a>
<details>
<summary><b>Как работает <code>mark_channels_read</code></b></summary>

<br>

- `mode: "all"` — все доступные каналы: публичные, приватные, личные и групповые.
- `mode: "selected"` — только каналы из переданного непустого списка ID.
- Для каждого уникального канала уходит отдельный запрос Time `/view`. Временные сбои повторяются, а оставшиеся ошибки перечисляются в ответе.
- Отслеживаемые треды не затрагиваются, для них есть `mark_thread_read`.

</details>
