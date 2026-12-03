<?php
/**
 * Тема Primerep.
 *
 * inc/setup.php     — поддержка темы, стили и скрипты, чистка <head>
 * inc/helpers.php   — общие функции вывода (крошки, карточки, даты)
 * inc/typograph.php — неразрывные пробелы на сервере
 * inc/defaults.php  — тексты по умолчанию (из согласованных макетов)
 * inc/fields.php    — поля в админке: страницы и «Общие блоки»
 * inc/content.php   — данные для шаблонов (услуги, кейсы, отзывы, вопросы)
 * inc/schema.php    — JSON-LD, которого нет в AIOSEO (Service, FAQPage)
 * inc/lead.php      — приём заявок с форм
 * inc/analytics.php — счётчик Яндекс Метрики (цели — в assets/main.js)
 * inc/search.php    — живой поиск: услуги, кейсы, статьи (REST primerep/v1/search)
 * inc/llms.php      — /llms.txt и /llms-full.txt для AI-агентов
 * inc/social.php    — превью в соцсетях: обложки og/*.jpg, заголовки и описания основных страниц
 */

defined('ABSPATH') || exit;

define('PR_DIR', get_template_directory());
define('PR_URI', get_template_directory_uri());
define('PR_VER', '1.1.0');

foreach (['setup', 'helpers', 'typograph', 'defaults', 'fields', 'content', 'schema', 'lead', 'analytics', 'search', 'llms', 'social'] as $f) {
	require PR_DIR . "/inc/$f.php";
}
