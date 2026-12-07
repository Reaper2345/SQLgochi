# SQL Tamagotchi: Architect's Exchange

**Prompt 1 of 6 — foundation build.**

A Laravel 12 + Inertia.js + React 18 + TypeScript + TailwindCSS game foundation. Players are DB architects who take orders, build database schemas and keep a virtual companion alive.

This build contains the database schema, Eloquent models, Fortify authentication with email verification, the dark game shell, dashboard, leaderboard, auth pages and seed data. The ER builder, SQL terminal, order workflow and market logic are intentionally **not** implemented yet.

---

## Stack

- Laravel 12 / PHP 8.2
- MySQL 8
- Inertia.js 2 + React 18 + TypeScript
- TailwindCSS 3
- Laravel Fortify (auth + email verification)
- Vite

---

## Local setup (OSPanel on Windows)

### 1. Place the project

The project root must be:

```text
C:\OSPanel\home\sqltamagotchi
```

In OSPanel, create/point a site so the **document root is `C:\OSPanel\home\sqltamagotchi\public`**.

### 2. Create the MySQL database

Use phpMyAdmin or the MySQL console:

```sql
CREATE DATABASE sqltamagotchi
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
```

### 3. Configure `.env`

From the project root in the OSPanel terminal:

```bat
copy .env.example .env
```

Set your local values in `.env`:

```dotenv
APP_URL=http://sqltamagotchi.local

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=sqltamagotchi
DB_USERNAME=root
DB_PASSWORD=
```

`MAIL_MAILER=log` is intentional for local development. Verification emails are written to `storage/logs/laravel.log`.

### 4. Install dependencies

```bat
composer install
npm install
```

### 5. Generate the application key

```bat
php artisan key:generate
```

### 6. Migrate and seed

```bat
php artisan migrate --seed
```

If you need a clean database:

```bat
php artisan migrate:fresh --seed
```

### 7. Build the frontend

For production-like assets:

```bat
npm run build
```

For live development with Vite HMR:

```bat
npm run dev
```

Leave `npm run dev` running while developing. After the build, open the OSPanel domain:

```text
http://sqltamagotchi.local
```

Optional, if you later serve uploaded avatars from the public disk:

```bat
php artisan storage:link
```

---

## Seeded accounts

All seeded accounts use the password: `password`

| Email | Role | Balance |
| --- | --- | --- |
| `admin@example.com` | admin | ¥0.00 |
| `alice@example.com` | user | ¥12,500.50 |
| `bob@example.com` | user | ¥8,400.00 |
| `carol@example.com` | user | ¥4,300.75 |
| `david@example.com` | user | ¥2,100.00 |
| `eve@example.com` | user | ¥350.25 |

The admin account is **email-verified** and has one active kitten named **Byte** (level 2). Two pending orders are seeded for the library and coffee-shop scenarios.

New registrations start with **¥1,000.00**, an unverified email and no pet. They are redirected to the verification screen until confirmed.

---

## Email verification in local development

Fortify sends the standard signed verification URL. With `MAIL_MAILER=log`, open:

```text
storage/logs/laravel.log
```

Find the latest message containing `/email/verify/` and open the signed URL in the browser.

To send real mail, change the `MAIL_*` values in `.env` to your SMTP credentials.

---

## Routes

| Method | URI | Name | Access |
| --- | --- | --- | --- |
| GET | `/` | — | redirects to dashboard |
| GET | `/login` | `login` | guest |
| POST | `/login` | `login.store` | guest |
| GET | `/register` | `register` | guest |
| POST | `/register` | `register.store` | guest |
| GET | `/email/verify` | `verification.notice` | auth |
| GET | `/email/verify/{id}/{hash}` | `verification.verify` | auth + signed |
| POST | `/email/verification-notification` | `verification.send` | auth |
| POST | `/logout` | `logout` | auth |
| GET | `/dashboard` | `dashboard` | auth + verified |
| GET | `/orders` | `orders.index` | auth + verified |
| GET | `/market` | `market.index` | auth + verified |
| GET | `/leaderboard` | `leaderboard.index` | auth + verified |
| GET | `/profile` | `profile.edit` | auth + verified |

Game routes are protected by both `auth` and the `verified` middleware (registered in `bootstrap/app.php`).

---

## What is in this build

### Database

Eight migrations:

- `users` (role, balance, avatar, bio, verification timestamp)
- `pets`
- `pet_skins`
- `user_skins`
- `orders` (JSON target schema + trap blocks)
- `inventory`
- `macros`
- `logs`

### Models

`User`, `Pet`, `PetSkin`, `Order`, `Inventory`, `Macro`, `Log` with relationships and JSON/decimal/boolean casts.

### Auth

- Laravel Fortify login and registration.
- `MustVerifyEmail` on `User`.
- Fortify email-verification routes.
- Inertia-rendered Login, Register and Verify Email pages.
- Verified-email middleware on all game routes.

### UI

- Dark, responsive `GameLayout` with desktop sidebar and mobile bottom navigation.
- Footer link: **Багрепорт: @XIVIVIDE_PromptEngineering** → `https://t.me/XIVIVIDE_PromptEngineering`
- Dashboard with pet placeholder, hunger/happiness/XP bars, Yuan balance and **Find Order** button.
- Leaderboard with a live top-5 richest players table.
- Placeholder pages for Orders, Market and Profile.
- Shared Inertia props for the authenticated user and flash messages.

### Not implemented yet

- ER diagram builder and schema deployment.
- SQL terminal and query validation.
- Order acceptance/completion workflow.
- Market purchases, feeding and pet care loop.
- Pet death timer and background jobs.
- File uploads for avatars.

---

## Directory highlights

```text
app/
  Http/Controllers/
    DashboardController.php
    GamePageController.php
    LeaderboardController.php
  Http/Middleware/HandleInertiaRequests.php
  Models/
  Providers/FortifyServiceProvider.php
bootstrap/app.php
config/fortify.php
database/migrations/
database/seeders/DatabaseSeeder.php
resources/
  css/app.css
  js/
    app.tsx
    Layouts/GameLayout.tsx
    Layouts/AuthLayout.tsx
    Pages/Auth/Login.tsx
    Pages/Auth/Register.tsx
    Pages/Auth/VerifyEmail.tsx
    Pages/Dashboard.tsx
    Pages/Leaderboard.tsx
    Pages/Orders.tsx
    Pages/Market.tsx
    Pages/Profile.tsx
    lib/utils.ts
    types/index.d.ts
  views/app.blade.php
routes/web.php
```

---

## Troubleshooting

**`Vite manifest not found`**
Run `npm run build`, or keep `npm run dev` running.

**Page styles do not update during development**
Make sure `npm run dev` is running and the Laravel dev server/OSPanel host can reach the Vite dev server.

**419 Page Expired**
Check `APP_URL` and clear config:

```bat
php artisan config:clear
```

**PHP/Composer is not recognized in the terminal**
Use the PHP binary bundled with OSPanel, or add the OSPanel PHP and Composer directories to `PATH`.

**Verification email did not arrive**
In local development the 6-digit code is written to `storage/logs/laravel.log` and also shown on the verification page (`APP_ENV=local`). In production the code is sent over the configured SMTP mailer.

---

## Email restrictions

- Registration is limited to **`@mail.ru`** and **`@inbox.ru`** — exact match on the domain part, so subdomains (`sub.mail.ru`) and suffix tricks (`mail.ru.evil.com`) are rejected.
- Legacy users with any other domain can still **log in** and **verify**, as long as a code already exists for their account. They **cannot request a new code**: the resend endpoint answers with a Russian explanation that names the support address from `config('mail.from.address')`, and logs a `Resend blocked for disallowed domain` warning.
- To extend the list, edit `AllowedEmailDomain::DOMAINS` in `app/Rules/AllowedEmailDomain.php` — the single source of truth for the server-side rule. The hint in `resources/js/Pages/Auth/Register.tsx` mirrors that list and must be updated together.

---

## Testing

- Run the suite with `php artisan test` (PHPUnit; `phpunit.xml` sets `MAIL_MAILER=array`, `CACHE_STORE=array`, `SESSION_DRIVER=array`).
- Tests use `DatabaseTransactions`, not `RefreshDatabase`, so the local dev MySQL stays intact. Avoid tests that need migrations/seeding, or opt into `RefreshDatabase` explicitly in that class.
- The `APP_KEY` committed in `phpunit.xml` is test-only, not a secret.




## Аукцион

- Продавец задаёт стартовую цену (минимум 100 ¥) при публикации лота — ниже неё продать нельзя.
- Первая ставка — не ниже старта; каждая следующая — минимум +5% (но не меньше 50 ¥).
- Ставки в последние 2 минуты продлевают лот на 2 минуты.
- Лот закрывается автоматически при заходе на /auction после истечения срока: победитель получает предмет, продавец — юани. Без ставок лот отменяется.
- Снять лот можно только пока ставок нет.

## Админ: заказы

`/admin/orders` — создание/редактирование/удаление брифов. Название, бриф, награда и сложность — по-русски; `target_schema` и `trap_blocks` — JSON (таблицы и колонки на английском). Новый заказ создаётся без исполнителя: первый, кто сохранит схему, становится владельцем.

## Обслуживание и CI

- `php artisan sandbox:prune` — удаляет осиротевшие схемы `sandbox_user_*` (по расписанию ежедневно в 03:00).
- Лимиты: `/orders/{id}/query` — 60 запросов/мин, сохранение схемы — 20/мин.
- GitHub Actions (`.github/workflows/ci.yml`): MySQL 8.4, `tsc --noEmit`, `npm run build`, `php artisan test`.


## Экономика

Все значения — в `config/economy.php`:

- Стартовый капитал нового игрока — 1 500 ¥.
- Награды за заказы: лёгкий 1 200 ¥, сложный 3 000 ¥.
- Колёса: основное 200 ¥, колесо скинов 900 ¥.
- Аукцион: минимальная стартовая цена по редкости — обычный 500, редкий 1 500, эпический 5 000, легендарный 15 000 ¥; шаг ставки 10% (минимум 100 ¥).
- Ежедневный бонус: 60 ¥ × день серии (кап 5 дней).
- Достижения: первый заказ 300, пять заказов 1 000, легендарный питомец 1 500, богач 2 000, любитель колеса 500 ¥.


## Геймплей

- **Заказ дня** — детерминированно выбранный активный заказ; при сдаче платит базовую награду +25%. Бейдж виден на доске заказов и карточка — на дашборде.
- **Достижения** (5): первый заказ, пять заказов, легендарный питомец, богач (50 000 ¥), любитель колеса (10 прокруток). Награда начисляется один раз при заходе на дашборд.
- **Ежедневная серия** — бонус 60 ¥ × день серии (кап 5), забрать можно раз в сутки.
- **Эволюция питомца** — стадии по уровню: Детёныш (1–2), Подросток (3–5), Взрослый (6–9), Мастер (10+, золотое свечение). Спрайт масштабируется по стадии.
- **Настройки** (в браузере): звуки skill-check вкл/выкл и сложность (обычная/сложная, +35% скорость).


## Уведомления и гардероб

- Уведомления: перебили ставку, выигран лот, лот продан. Колокольчик в шапке (мобильной и десктопной) с счётчиком непрочитанных, «Прочитать все».
- Превью скинов: в «Моих питомцах» клик по скину показывает его на активном питомце; можно сразу надеть или сбросить.


## PWA и офлайн

- `/manifest.webmanifest`, иконка `/icons/icon.svg`, `/sw.js`, офлайн-страница `/offline.html`.
- Service worker кэширует статику (`/build/`, `/sounds/`, `/icons/`) и показывает офлайн-страницу при падении сети.
- Регистрация включается только в безопасном контексте (HTTPS, `localhost`, `127.0.0.1`); по HTTP на `sqlgochi.local` браузер её блокирует — нужен HTTPS или локальный адрес.


## Страницы ошибок и история сезонов

- Оформленные страницы 403/404/419/500/503 в стиле игры (`resources/views/errors/`), с кнопками «На дашборд» и «К заказам».
- На рейтинге — блок «Прошлые сезоны»: победитель, очки и число заказов за три предыдущих месяца (считается по датам завершения).


## Выгрузка на VPS

Требования:

- PHP 8.4 с расширениями `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `zip`;
- MySQL 8, база `sqlgochi` и пользователь с правом **CREATE/DROP DATABASE** (песочницы заказов создают отдельные схемы `sandbox_user_*`);
- nginx/Apache с document root `public`, валидный HTTPS (обязателен для service worker и push);
- `storage/` и `bootstrap/cache/` доступны на запись; `php artisan storage:link`.

Шаги:

```bash
composer install --no-dev --optimize-autoloader
npm ci && npm run build
cp .env.production.example .env   # заполнить ключи и БД
php artisan key:generate
php artisan migrate --force --seed   # каталог; демо-аккаунты в production не создаются
php artisan admin:create you@example.com
php artisan storage:link
php artisan config:cache && php artisan route:cache && php artisan view:cache
php -r "require 'vendor/autoload.php'; print_r(Minishlink\WebPush\VAPID::createVapidKeys());"  # ключи в .env
```

Обслуживание: `php artisan sandbox:prune` по cron (например, `0 3 * * *`), `queue:work` при `QUEUE_CONNECTION=database`.


## Баланс прогрессии

- Награды: лёгкий заказ 800 ¥, сложный 2 000 ¥; заказ дня +25%.
- Ежедневный бонус: 60 ¥ × день серии, кап 5 дней (максимум 300 ¥/день).
- Ежедневный протокол: покормить (+40), сдать заказ (+120), чистый SELECT (+40) — каждый раз в день.
- Pity колеса: 12 прокруток без хорошего приза гарантируют питомца; колесо скинов — редкий+ скин после 10.
- Достижения: 9 бейджей с прогресс-барами, награды 200–1500 ¥.


## Навыки, уведомления и фильтры

- Навыки (дашборд): «Переговоры» (+3% ¥/заказ), «Ускоренное обучение» (+10% XP), «Свой человек на колесе» (−5% цена), «Чутьё на призы» (−1 до pity). Уровни покупаются за ¥.
- Страница `/notifications/all` — полный список уведомлений с «прочитать все».
- Фильтры: доска заказов (сложность/статус), аукцион (тип/редкость).


## Онбординг и установка PWA

- При первом заходе — тур из 5 шагов (питомец, заказы, конструктор, колесо, навыки). Закрывается по Esc/«пропустить», запоминается в localStorage; в сайдбаре есть «Знакомство» для повтора.
- Кнопка «Установить приложение» появляется, когда браузер прислал `beforeinstallprompt` (Chrome, HTTPS/secure origin); после установки или отказа скрывается.


## Журнал действий и экспорт

- `/admin/logs` — журнал действий администраторов (заказы, каталог, балансы, питомцы, баны), с пагинацией.
- CSV-экспорт: `/admin/export/orders` и `/admin/export/users` (UTF-8 BOM, разделитель «;» — открывается в Excel).


## Аудит экономики (итог)

- Колесо: 200 ¥, питомец 10%, EV ≈ 193 ¥ (лёгкий минус — колесо не печатает деньги).
- Колесо скинов: 900 ¥, EV по аукционным минимумам ≈ 700 ¥; дубликат возвращает стоимость прокрутки.
- Аукцион: комиссия 5% с продавца; отдельные минимумы для скинов (400/900/2500/6000).
- XP: 11 250 до Lv.10 ≈ 225 лёгких заказов (медленная долгая цель).
- Дневной доход без заказов: до 500 ¥ (300 бонус + 200 протокол).


## Соревновательные срочные заказы

Кроме обычных заказов (первый, кто сохранил схему, закрепляет его за собой), на доске могут появляться **срочные заказы**:

- количество в день задаётся `COMPETITIVE_ORDERS_DAILY_QUOTA` (по умолчанию 2);
- заказ появляется случайно: раз в минуту с шансом `COMPETITIVE_ORDERS_CHANCE_PERCENT` (по умолчанию 8%);
- одновременно открыт максимум `COMPETITIVE_ORDERS_ACTIVE_LIMIT` заказ (по умолчанию 1);
- заказ живёт `COMPETITIVE_ORDERS_LIFETIME_MINUTES` минут (по умолчанию 45);
- каждый игрок получает собственную попытку и sandbox;
- награду получает **только первый**, кто сдал заказ; остальные попытки закрываются без выплаты;
- награда = награда шаблона × `COMPETITIVE_ORDERS_REWARD_MULTIPLIER` (по умолчанию 0.5), не ниже `COMPETITIVE_ORDERS_MIN_REWARD`;
- шаблонами служат обычные заказы, созданные админом (берётся target_schema).

Команда спавна: `php artisan orders:spawn-competitive`. Она запускается планировщиком каждую минуту и сама закрывает просроченные заказы. Для работы нужен cron на `php artisan schedule:run`.

## Жизненный цикл заказа и время

- Владелец может вернуть заказ на доску кнопкой «Отказаться» (схема и песочница удаляются).
- Команда `orders:release-stale` ежедневно в 03:30 освобождает заказы, которые держали без изменений дольше 3 дней.
- Часовой пояс приложения — `APP_TIMEZONE` (по умолчанию Asia/Yekaterinburg): дневные сбросы происходят в местную полночь.
- Push-уведомления уходят через очередь (`SendPushNotification`), а не в запросе пользователя.


## Анти-отмывание на аукционе

- **Торговый ценз**: выставлять лоты и делать ставки могут только игроки, сдавшие хотя бы один заказ (`economy.auction.min_completed_orders`), админы — исключение. Стартовый капитал нового аккаунта нельзя сразу перевести на основной.
- **Потолок цены**: не выше тройной рыночной стоимости предмета (`max_price_multiplier`); рынок — цена вида питомца из магазина, для скинов — `skin_values`. Проверяется и при выставлении, и при ставке.
- **Прогрессивная комиссия**: 5% базово + 30% с суммы выше рыночной стоимости (`wash_fee_percent`); комиссия показывается продавцу в уведомлении.
- Ошибки валидации аукциона теперь видны на странице (раньше молча терялись).


## Привязка к устройству и правила

- Клиент генерирует стабильный `device_id` (localStorage + cookie `sqlgochi_device`, cookie не шифруется), сервер пишет его в `user_devices` вместе с IP и User-Agent.
- Аккаунты с общим устройством считаются связанными: ставки между ними блокируются, а уже начатая сделка отменяется при закрытии лота.
- Строгая проверка по IP включается флагом `economy.auction.block_shared_ip` (по умолчанию выключена из-за NAT/семейных устройств).
- Страница `/rules` — полный кодекс: запреты (мультиаккаунты, перекачка, обход комиссии, багоюз, боты, продажа аккаунтов), принципы проверки, правила аукциона, экономика и наказания. Ссылки — в сайдбаре, футере и на аукционе.


## Блокировки аккаунтов

- У пользователя есть `is_banned` и `ban_reason`; причина обязательна при бане (админ вводит её в подтверждении).
- Забаненный не может войти: Fortify возвращает ошибку с причиной и контактом поддержки.
- Активная сессия перенаправляется на `/banned`: экран блокировки показывает причину, кнопку «Написать в поддержку» (@XIVIVIDE_PromptEngineering) и выход.
- Забаненный не может открыть игру, заказы, аукцион или админку; разбан снимает причину.
- Поддержка во всех подвалах: **@XIVIVIDE_PromptEngineering** → https://t.me/XIVIVIDE_PromptEngineering


## Админка: профиль и баны

- Клик по имени игрока в админ-таблице открывает **модальное окно** (без перехода на публичный профиль): баланс, питомцы, сданные заказы, дата регистрации, ссылка на публичный профиль.
- Кнопка бана показывает статус: «Забанить» или «Забанен». В модалке — причина (обязательна для нового бана), история банов (кто, когда, почему) и кнопка «Разбанить».
- После бана/разбана таблица обновляется на месте, модалка закрывается; причина видна игроку на экране блокировки.


## Восстановление пароля

- `/forgot-password` и `/reset-password/{token}` (Fortify), ссылка «забыли пароль?» на входе.
- Письмо на русском (`ResetPasswordNotification`), ссылка живёт 60 минут; в локальном окружении демо-доступ виден только на local.

## Аудит 06.12.2026

- Колесо: 200 ¥, питомец 4% + pity (итоговая частота 10,4%), EV 196,5 ¥ — лёгкий минус.
- Колесо скинов: 900 ¥, EV 703 ¥ (сток), дубликат возвращает стоимость прокрутки.
- Аукцион: ценз 1 заказ, потолок ×3, комиссия 5% + 30% сверх рынка.
- Экономика: дневной доход до 500 ¥, заказы 800/2 000, Lv.10 — 225 заказов (174 с +30% XP).


## Автобэкапы

- `php artisan db:backup` создаёт `storage/app/backups/sqlgochi-YYYYmmdd-His.sql.gz` через `mysqldump` и оставляет последние `DB_BACKUP_KEEP` копий.
- В расписании — ежедневно в 04:00 (`php artisan schedule:run` по cron).
- На Windows/OSPanel укажите полный путь в `DB_DUMP_BINARY`; пароль передаётся через `MYSQL_PWD`.

## Доска заказов, история и активность

- Доска заказов: серверные поиск, фильтры по сложности/статусу и пагинация по 10.
- `/auction/history` — купленные/проданные лоты и все ваши ставки.
- В профиле — лента активности: сданные заказы, достижения, колесо, аукцион.
- Админка: сортировка пользователей (имя, роль, баланс) и журнала (дата, действие).


## Уход, модерация, конструктор, мониторинг

- Питомец теряет 3 сытости и 2 настроения в час (до 48 ч) при заходе; статусы «в порядке / проголодался / запущен / истощён».
- `/admin/moderation`: подозрительные сделки (общее устройство, цена выше рынка, у потолка, повторяющиеся пары), IP/устройства сторон и бан/разбан прямо из таблицы.
- Конструктор: undo/redo (Ctrl+Z / Ctrl+Shift+Z), авто-раскладка, подсветка таблиц без связей.
- `/health`: JSON со статусом БД, очередью, последним бэкапом и местом на диске.
- `php artisan db:restore <файл> --force` — восстановление из gzip-дампа; при сбое бэкапа админам приходит уведомление.
- Playwright-тесты: `npm run test:e2e` (3 сценария), запускаются в GitHub Actions после PHPUnit.


## Выдача скинов из админки

- В модалке игрока на `/admin` — блок «Выдать скин»: выбор скина и кнопка. Повторная выдача блокируется, действие пишется в журнал (`user.skin`).


## Скины: XIV_Egor и мультислот

- Новый слот **shirt**: аксессуары надеваются по одному на слот (шляпа, очки, ошейник, футболка) одновременно.
- **XIV_Egor** — легендарная футболка с фото, только для выдачи админом (`is_admin_only`): не выпадает на колесе и не продаётся на аукционе.
- Добавлены скины «Неоновый козырёк», «Очки EXPLAIN», «Ошейник транзакции», «Пиджак архитектора» и питомцы «Хэш-Хаунд», «Дедлок», «Кэш-Хомяк».
- Тест прогоняет **каждый скин на каждом типе питомца** и проверяет, что слоты не конфликтуют.


## AA24 — админ-питомец

- Новый тип питомца `adm_ham_egp`: хомяк-фараон с полосатым немесом, воротником и троном.
- Выдаётся **только из админки** (модалка игрока → «Выдать питомца» → AA24).
- Исключён из магазина, колеса и аукциона (`pet_species.is_admin_only`).
- Для футболки XIV_Egor добавлена отдельная посадка: `SHIRT_TRANSFORMS.adm_ham_egp`.


## Production deployment checklist

1. Copy `.env.production.example` to `.env` and generate `APP_KEY`.
2. Set `APP_DEBUG=false`, a real HTTPS `APP_URL`, and `TRUSTED_PROXIES` for the reverse proxy.
3. Use a dedicated MySQL user for the app and a separate sandbox user with grants only on `sandbox_user_*`; never run sandbox queries as root.
4. Set `QUEUE_CONNECTION=database` (or Redis) and run a supervised worker: `php artisan queue:work --tries=3`.
5. Add cron: `* * * * * php artisan schedule:run` and nightly `php artisan db:backup`.
6. Configure real SMTP; verification codes and password resets depend on it.
7. Generate VAPID keys for Web Push and set `WEBPUSH_*` in `.env`.
8. Serve the site over HTTPS; secure session cookies are enabled automatically in production.
9. Keep `/health` available for the uptime probe: it now returns only status/database/time to guests; infrastructure details require an admin session.
10. Run `php artisan migrate --force` and `php artisan db:seed --force` (catalog only in production), then create the first admin with `php artisan admin:create you@example.com`. Verify login, /pets, /auction and /admin.
