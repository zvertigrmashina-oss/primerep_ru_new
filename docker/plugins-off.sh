#!/bin/sh
# Плагины, которые не нужны с темой Primerep (решение 2026-12-03): отключаем и удаляем файлы.
# `wp plugin delete` удаляет только файлы, без сценариев удаления плагинов, — база не меняется.
# Вернуть: `wp plugin install <имя> --activate` из каталога WordPress или файлы из резервной копии.
# Оставляем: all-in-one-seo-pack, broken-link-checker-seo, contact-form-7 (адрес для заявок),
#   wp-mail-smtp, cyr2lat, webp-converter-for-media, wp-smushit, editorplus, w3-total-cache,
#   integromat-connector (публикация статей из Make).
# Запуск локально: docker compose --profile tools run --rm -T wpcli sh < docker/plugins-off.sh
set -e
PLUGINS="elementor wpzoom-elementor-addons wpzoom-portfolio wpzoom-video-popup-block \
  instagram-widget-by-wpzoom social-icons-widget-by-wpzoom depicter popup-maker optinmonster \
  carousel-block slider-feedback one-click-demo-import invisible-recaptcha wp-fastest-cache \
  google-analytics-for-wordpress"
for p in $PLUGINS; do
  if wp plugin is-installed "$p"; then
    wp plugin deactivate "$p" --quiet 2>/dev/null || true
    wp plugin delete "$p"
  fi
done
wp plugin list --fields=name,status
