#!/bin/sh
# Подготовка БД после импорта дампа: замена домена на localhost и отключение плагинов,
# которые мешают локально. Запуск: docker compose run --rm wpcli sh /usr/local/bin/init-site.sh
set -e
WP="wp --skip-plugins --skip-themes"
NEW=http://localhost:8080

for OLD in https://primerep.ru https://www.primerep.ru http://primerep.ru http://www.primerep.ru; do
  $WP search-replace "$OLD" "$NEW" --all-tables --precise --report-changed-only
  # Elementor хранит URL в JSON с экранированными слешами
  OLD_ESC=$(printf '%s' "$OLD" | sed 's#/#\\\\/#g')
  NEW_ESC=$(printf '%s' "$NEW" | sed 's#/#\\\\/#g')
  $WP search-replace "$OLD_ESC" "$NEW_ESC" --all-tables --precise --report-changed-only
done

# Деактивация без хуков (хук W3TC переписал бы файлы сайта)
$WP eval '
$off = array( "w3-total-cache/w3-total-cache.php", "invisible-recaptcha/invisible-recaptcha.php" );
$active = array_values( array_diff( (array) get_option( "active_plugins" ), $off ) );
update_option( "active_plugins", $active );
echo "Активных плагинов: " . count( $active ) . PHP_EOL;
'
$WP cache flush || true
# с загруженными плагинами, чтобы попали правила для портфолио и т.п.
wp rewrite flush || true
echo "Готово: $NEW"
