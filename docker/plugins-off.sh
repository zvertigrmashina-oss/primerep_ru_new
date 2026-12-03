#!/bin/sh
# Плагины, которые не нужны с темой Primerep (отключаем, не удаляем; вернуть — wp plugin activate …).
# Запуск локально: docker compose --profile tools run --rm -T wpcli sh < docker/plugins-off.sh
wp plugin deactivate elementor wpzoom-elementor-addons wpzoom-portfolio wpzoom-video-popup-block \
  instagram-widget-by-wpzoom social-icons-widget-by-wpzoom depicter popup-maker optinmonster \
  carousel-block slider-feedback one-click-demo-import
