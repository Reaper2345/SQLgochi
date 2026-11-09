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
- Footer link: **Багрепорт: @chto_tebe_ot_menya_nado_blean** → `https://t.me/chto_tebe_ot_menya_nado_blean`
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
Check `storage/logs/laravel.log` for the signed verification URL. `MAIL_MAILER=log` does not send real email.
