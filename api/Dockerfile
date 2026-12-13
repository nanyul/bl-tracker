# Build de dependencias PHP
FROM php:8.2-apache AS runtime
RUN docker-php-ext-install pdo pdo_mysql \
    && a2enmod rewrite headers \
    && sed -ri 's!/var/www/html!/var/www/html/public!g' /etc/apache2/sites-available/000-default.conf \
    && printf '<Directory /var/www/html/public>\n\tAllowOverride All\n\tRequire all granted\n</Directory>\n' > /etc/apache2/conf-available/app.conf \
    && a2enconf app

FROM runtime AS vendor
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
RUN apt-get update && apt-get install -y --no-install-recommends unzip && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY . .
RUN COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --optimize-autoloader --no-scripts --no-interaction \
    && composer check-platform-reqs --no-dev

FROM runtime
COPY . /var/www/html/
COPY --from=vendor /app/vendor /var/www/html/vendor
RUN chown -R www-data:www-data /var/www/html

EXPOSE 80
# Render inyecta $PORT (default 10000): Apache debe escuchar ahí
CMD ["sh", "-c", "php /var/www/html/scripts/upgrade-work-sources.php && sed -i \"s/80/${PORT:-80}/g\" /etc/apache2/ports.conf /etc/apache2/sites-enabled/000-default.conf && exec apache2-foreground"]
