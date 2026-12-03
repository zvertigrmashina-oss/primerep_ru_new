# Что переносится в тему WordPress

Идёт в тему:
- `home/site.css`, `home/pages.css`, `home/main.js` (без блока «ТОЛЬКО ПРОТОТИП»), `home/statue.js`, `home/scroll.js`, `home/particles.js`
- `home/img/`: `about-archive.webp`, `ruins.webp`, `scroll.webp`, `statue-poster.webp`, `udevi.svg`, `avatar-m.jpg`, `avatar-w.jpg`, `proof/`
- `statue/models/david.glb`

Не идёт:
- `dev/` — проверочные скрипты (`dev-audit.js`, `dev-check.js`, `dev-sweep.js`)
- `serve.mjs` и его запись `/__save` — только локальный сервер
- `build-pages.mjs` — генератор статичных макетов; разметку берём из готовых страниц
- `statue/models/` кроме `david.glb`: `antinous`, `hypnos`, `niobid`, `david-magnific` — тестовые модели
- `type/`, `statue/index.html` — черновики

На этапе темы сделать: свои копии three.js и шрифтов, srcset для обложек, неразрывные пробелы фильтром PHP вместо JS.
