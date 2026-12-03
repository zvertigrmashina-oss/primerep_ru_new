# primerep_ru_new
Обновленный сайт Primerep

Редизайн primerep.ru: тема WordPress, прототипы и скрипты переноса на прод. Сам WordPress, база и загрузки в репозиторий не входят.

- `public_html/wp-content/themes/primerep/` — тема (классическая PHP, тексты страниц — поля в админке, по умолчанию `inc/defaults.json`).
- `prototypes/` — согласованные статичные макеты; `node prototypes/serve.mjs` → http://localhost:8090. Тексты услуг по умолчанию собираются из `prototypes/build-pages.mjs` командой `node prototypes/gen-theme-defaults.mjs prototypes public_html/wp-content/themes/primerep/inc/defaults.json`.
- `docker/` — локальная копия сайта (docker compose, http://localhost:8080), mu-плагины, скрипты переключения темы, отключения плагинов и обновления кейсов.
- `reports/` — аудиты, SEO-решения, ключевые слова; порядок выкладки на прод — `reports/theme-deploy.md`.
- `DESIGN.md`, `PRODUCT.md` — дизайн-система и описание продукта.

Не хранится в git: `public_html` (кроме темы), дампы базы, `backups/`, `docker/wp-config.php`, исходники 3D-сканов и генераций.
