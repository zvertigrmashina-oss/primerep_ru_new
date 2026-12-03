# Чистка тегов primerep.ru

1 009 тегов сводятся к 19 тематическим. Страницы тегов остаются закрыты от индексации (noindex).
Со старых объединённых тегов стоит 301 на тематический тег, удалённые теги отдают 404.

| Файл | Что это |
|---|---|
| `../tags-cleanup-plan.xlsx` | План для согласования: решение по каждому тегу |
| `plan.json` | Тот же план для применения: целевые теги, объединения, удаления, карта редиректов |
| `apply-tags-cleanup.php` | Применяет `plan.json` через WP-CLI |
| `../../docker/mu-plugins/primerep-tag-redirects.php` | mu-plugin с 711 редиректами (собирается из `plan.json`) |
| `tag_plan.py`, `make_redirects.py` | Генераторы плана и mu-plugin |
| `tags.tsv`, `tag_posts.tsv` | Исходные данные из дампа от 27.11 |

План построен по дампу от 27.11. Скрипт сверяет каждый тег по ID и названию.
Если на сайте тег с таким ID называется иначе или его уже нет, скрипт его пропускает и пишет предупреждение.
Теги, созданные после 27.11, скрипт не трогает.

## Как применить на боевом сайте

1. Сделать бэкап базы (в Beget: панель → MySQL → экспорт, или `wp db export`).
2. Загрузить `apply-tags-cleanup.php` и `plan.json` на сервер, например в `~/tags-cleanup/`.
3. Сначала пробный запуск: ничего не меняет, показывает, что будет сделано. Строк `skipped` должно быть 0:
   ```bash
   cd ~/primerep.ru/public_html && DRY=1 wp eval-file ~/tags-cleanup/apply-tags-cleanup.php ~/tags-cleanup/plan.json --skip-themes
   ```
4. Применить:
   ```bash
   cd ~/primerep.ru/public_html && wp eval-file ~/tags-cleanup/apply-tags-cleanup.php ~/tags-cleanup/plan.json --skip-themes
   ```
5. Загрузить `primerep-tag-redirects.php` в `public_html/wp-content/mu-plugins/` (если папки нет — создать). Активировать не нужно.
6. Сбросить кэш W3 Total Cache: Performance → Dashboard → Empty All Caches.
7. Проверить: `/tag/udalit-informacziyu/` должен отдавать 301 на `/tag/udalenie-informaczii/`.

Путь `~/primerep.ru/public_html` условный — подставьте фактический путь к сайту на хостинге.

## Откат на локальной копии

```bash
gunzip -c backups/local-before-tags-cleanup.sql.gz | docker compose exec -T db mysql -uroot -proot wordpress
```
