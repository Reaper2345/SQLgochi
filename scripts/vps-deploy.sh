#!/usr/bin/env bash
set -euo pipefail

# SQLgochi production bootstrap for the KTK VPS.
# Replaces Barbershop; Barbershop is archived under /root before removal.

DOMAIN="${DOMAIN:-free-anchor.vps.ktk-45.ru}"
APP_DIR="/var/www/sqlgochi"
REPO="https://github.com/Reaper2345/SQLgochi.git"
CREDS="/root/sqlgochi-credentials.txt"
DB_NAME="sqlgochi"
DB_USER="sqlgochi"
SANDBOX_DB_USER="sandbox"
STAMP="$(date +%Y%m%d-%H%M%S)"

export DEBIAN_FRONTEND=noninteractive
export COMPOSER_ALLOW_SUPERUSER=1

echo "== Installing runtime packages =="
apt-get update -y
apt-get install -y git curl unzip ca-certificates nodejs npm

echo "== Archiving Barbershop before replacement =="
if [ -d /var/www/barbershop ]; then
    tar -czf "/root/barbershop-$STAMP.tar.gz" -C /var/www barbershop /etc/nginx/sites-available/barbershop 2>/dev/null || true
fi

echo "== Fetching application =="
if [ -d "$APP_DIR/.git" ]; then
    git -C "$APP_DIR" fetch origin main
    git -C "$APP_DIR" reset --hard origin/main
else
    git clone --branch main "$REPO" "$APP_DIR"
fi
cd "$APP_DIR"

echo "== PHP dependencies =="
composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader

echo "== Frontend build =="
npm ci
npm run build

if [ ! -f .env ]; then
    echo "== Creating .env =="
    cp .env.production.example .env

    DB_PASS="$(openssl rand -hex 16)"
    SANDBOX_PASS="$(openssl rand -hex 16)"
    ADMIN_PASS="$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-20)"

    mysql --protocol=socket -uroot <<SQL
CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASS';
CREATE USER IF NOT EXISTS '$DB_USER'@'127.0.0.1' IDENTIFIED BY '$DB_PASS';
ALTER USER '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASS';
ALTER USER '$DB_USER'@'127.0.0.1' IDENTIFIED BY '$DB_PASS';
GRANT ALL PRIVILEGES ON \`$DB_NAME\`.* TO '$DB_USER'@'localhost';
GRANT ALL PRIVILEGES ON \`$DB_NAME\`.* TO '$DB_USER'@'127.0.0.1';
CREATE USER IF NOT EXISTS '$SANDBOX_DB_USER'@'localhost' IDENTIFIED BY '$SANDBOX_PASS';
CREATE USER IF NOT EXISTS '$SANDBOX_DB_USER'@'127.0.0.1' IDENTIFIED BY '$SANDBOX_PASS';
ALTER USER '$SANDBOX_DB_USER'@'localhost' IDENTIFIED BY '$SANDBOX_PASS';
ALTER USER '$SANDBOX_DB_USER'@'127.0.0.1' IDENTIFIED BY '$SANDBOX_PASS';
GRANT ALL PRIVILEGES ON \`sandbox\_user\_%\`.* TO '$SANDBOX_DB_USER'@'localhost';
GRANT ALL PRIVILEGES ON \`sandbox\_user\_%\`.* TO '$SANDBOX_DB_USER'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL

    sed -i "s|^APP_URL=.*|APP_URL=https://$DOMAIN|" .env
    sed -i 's/^APP_ENV=.*/APP_ENV=production/' .env
    sed -i 's/^APP_DEBUG=.*/APP_DEBUG=false/' .env
    sed -i "s/^DB_DATABASE=.*/DB_DATABASE=$DB_NAME/" .env
    sed -i "s/^DB_USERNAME=.*/DB_USERNAME=$DB_USER/" .env
    sed -i "s/^DB_PASSWORD=.*/DB_PASSWORD=$DB_PASS/" .env
    sed -i "s/^SANDBOX_DB_USERNAME=.*/SANDBOX_DB_USERNAME=$SANDBOX_DB_USER/" .env
    sed -i "s/^SANDBOX_DB_PASSWORD=.*/SANDBOX_DB_PASSWORD=$SANDBOX_PASS/" .env
    sed -i 's/^TRUSTED_PROXIES=.*/TRUSTED_PROXIES=10.31.0.0\/8,172.16.0.0\/12,192.168.0.0\/16,127.0.0.1,::1/' .env
    sed -i 's/^FORCE_HTTPS=.*/FORCE_HTTPS=true/' .env
    sed -i 's/^QUEUE_CONNECTION=.*/QUEUE_CONNECTION=database/' .env
    sed -i 's/^SESSION_SECURE_COOKIE=.*/SESSION_SECURE_COOKIE=true/' .env
    sed -i 's/^SESSION_ENCRYPT=.*/SESSION_ENCRYPT=true/' .env

    # Reuse SMTP credentials already configured for the neighbouring site.
    if [ -f /var/www/barbershop/.env ] && grep -q '^MAIL_HOST=' /var/www/barbershop/.env; then
        sed -i '/^MAIL_/d' .env
        grep '^MAIL_' /var/www/barbershop/.env >> .env
    else
        echo 'MAIL_MAILER=log' >> .env
        echo 'WARN: no SMTP found in Barbershop .env; verification emails go to the log.' >&2
    fi

    printf 'ADMIN_EMAIL=admin@sqlgochi.local\nADMIN_PASSWORD=%s\nDB_PASSWORD=%s\nSANDBOX_DB_PASSWORD=%s\n' \
        "$ADMIN_PASS" "$DB_PASS" "$SANDBOX_PASS" > "$CREDS"
    chmod 600 "$CREDS"
fi

if ! grep -q '^APP_KEY=base64:' .env; then
    php artisan key:generate --force
fi

echo "== Database =="
php artisan migrate --force --seed

if ! mysql --protocol=socket -uroot -N -e "SELECT 1 FROM $DB_NAME.users WHERE email='admin@sqlgochi.local' LIMIT 1;" 2>/dev/null | grep -q 1; then
    # shellcheck disable=SC1090
    source "$CREDS"
    php artisan admin:create "$ADMIN_EMAIL" --name="Administrator" --password="$ADMIN_PASSWORD"
fi

php artisan storage:link 2>/dev/null || true
php artisan config:cache
php artisan route:cache
php artisan view:cache

echo "== Permissions =="
chown -R www-data:www-data storage bootstrap/cache
find storage bootstrap/cache -type d -exec chmod 775 {} \;
find storage bootstrap/cache -type f -exec chmod 664 {} \;

echo "== Smoke-test SQLgochi on localhost:8081 =="
cat > /etc/nginx/sites-available/sqlgochi-test <<NGINX
server {
    listen 8081;
    server_name _;
    root $APP_DIR/public;
    index index.php;
    location / { try_files \$uri \$uri/ /index.php?\$query_string; }
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.4-fpm.sock;
    }
}
NGINX
ln -sf /etc/nginx/sites-available/sqlgochi-test /etc/nginx/sites-enabled/sqlgochi-test
nginx -t
systemctl reload nginx

if ! curl -fsS http://127.0.0.1:8081/health >/dev/null; then
    echo 'ERROR: SQLgochi smoke test failed; Barbershop was not removed.' >&2
    rm -f /etc/nginx/sites-enabled/sqlgochi-test /etc/nginx/sites-available/sqlgochi-test
    systemctl reload nginx
    exit 1
fi
rm -f /etc/nginx/sites-enabled/sqlgochi-test /etc/nginx/sites-available/sqlgochi-test

echo "== Switching default vhost to SQLgochi =="
cat > /etc/nginx/sites-available/sqlgochi <<NGINX
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _ $DOMAIN sqlgochi.$DOMAIN;

    root $APP_DIR/public;
    index index.php;
    client_max_body_size 12m;
    charset utf-8;

    location / {
        try_files \$uri \$uri/ /index.php?\$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt { access_log off; log_not_found off; }

    location ~ ^/build/ {
        add_header Cache-Control "public, max-age=31536000, immutable" always;
        try_files \$uri =404;
    }

    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_param HTTPS on;
        fastcgi_param HTTP_X_FORWARDED_PROTO https;
        fastcgi_pass unix:/run/php/php8.4-fpm.sock;
        add_header Cache-Control "no-store" always;
    }

    location ~ /\.(?!well-known).* { deny all; }
}
NGINX

ln -sf /etc/nginx/sites-available/sqlgochi /etc/nginx/sites-enabled/sqlgochi
rm -f /etc/nginx/sites-enabled/barbershop
nginx -t
systemctl reload nginx

if ! curl -fsS -H "Host: $DOMAIN" http://127.0.0.1/health >/dev/null; then
    echo 'ERROR: production vhost smoke test failed; Barbershop files are still intact.' >&2
    exit 1
fi

echo "== Removing Barbershop =="
BARB_DB=""
if [ -f /var/www/barbershop/.env ]; then
    BARB_DB="$(grep '^DB_DATABASE=' /var/www/barbershop/.env | head -1 | cut -d= -f2- | tr -d '\"')"
fi

if [ -n "$BARB_DB" ] && [ "$BARB_DB" != "$DB_NAME" ]; then
    if mysqldump --protocol=socket -uroot --single-transaction "$BARB_DB" 2>/dev/null | gzip > "/root/barbershop-db-$STAMP.sql.gz"; then
        mysql --protocol=socket -uroot -e "DROP DATABASE IF EXISTS \`$BARB_DB\`;"
    else
        echo "WARN: Barbershop DB dump failed; keeping database $BARB_DB." >&2
    fi
fi

rm -rf /var/www/barbershop
rm -f /etc/nginx/sites-available/barbershop
systemctl reload nginx

echo "== Queue worker and scheduler =="
cat > /etc/systemd/system/sqlgochi-queue.service <<UNIT
[Unit]
Description=SQLgochi queue worker
After=network.target mariadb.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=$APP_DIR
ExecStart=/usr/bin/php $APP_DIR/artisan queue:work --sleep=3 --tries=3 --max-time=3600
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now sqlgochi-queue.service

cat > /etc/cron.d/sqlgochi <<CRON
* * * * * www-data cd $APP_DIR && /usr/bin/php artisan schedule:run >> /var/log/sqlgochi-schedule.log 2>&1
CRON
chmod 644 /etc/cron.d/sqlgochi

php artisan optimize

echo "== DONE =="
echo "URL: https://$DOMAIN"
echo "Admin credentials: $CREDS"
echo "Barbershop backup: /root/barbershop-$STAMP.tar.gz"
