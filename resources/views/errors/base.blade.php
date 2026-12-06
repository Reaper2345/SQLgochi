<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0a0a0a">
    <title inertia>@yield('title', 'Ошибка') · SQLgochi</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="manifest" href="/manifest.webmanifest">
    <style>
        :root { color-scheme: dark; }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            min-height: 100vh;
            display: grid;
            place-items: center;
            background: radial-gradient(circle at 50% 0%, #141414 0%, #0a0a0a 60%);
            color: #f5f5f5;
            font-family: Inter, Arial, sans-serif;
            padding: 24px;
        }
        .card {
            width: 100%;
            max-width: 480px;
            border: 1px solid #2a2a2a;
            border-radius: 20px;
            background: #141414;
            padding: 36px 32px;
            text-align: center;
        }
        .code {
            font-family: "Playfair Display", Georgia, serif;
            font-size: 64px;
            line-height: 1;
            color: #c9a961;
            letter-spacing: 0.04em;
        }
        .label {
            display: inline-block;
            margin-bottom: 18px;
            padding: 4px 12px;
            border: 1px solid rgba(201, 169, 97, 0.35);
            border-radius: 999px;
            color: #c9a961;
            font-size: 10px;
            letter-spacing: 0.18em;
            text-transform: uppercase;
        }
        h1 {
            margin: 20px 0 10px;
            font-family: "Playfair Display", Georgia, serif;
            font-weight: 500;
            font-size: 26px;
        }
        p {
            margin: 0;
            color: #a3a3a3;
            font-size: 14px;
            line-height: 1.7;
        }
        .actions {
            margin-top: 24px;
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 10px;
        }
        .btn {
            display: inline-block;
            padding: 11px 18px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 600;
            text-decoration: none;
        }
        .btn-primary { background: #c9a961; color: #0a0a0a; }
        .btn-ghost { border: 1px solid #2a2a2a; color: #f5f5f5; }
        .footer { margin-top: 22px; font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase; color: #4a4a4a; }
    </style>
</head>
<body>
    <main class="card">
        <span class="label">@yield('label', 'ошибка')</span>
        <div class="code">@yield('code', '4xx')</div>
        <h1>@yield('heading', 'Что-то сломалось')</h1>
        <p>@yield('message', 'Попробуйте обновить страницу или вернуться на биржу.')</p>

        <div class="actions">
            <a class="btn btn-primary" href="/dashboard">На дашборд</a>
            <a class="btn btn-ghost" href="/orders">К заказам</a>
        </div>

        <div class="footer">SQLgochi · Биржа архитекторов</div>
    </main>
</body>
</html>
