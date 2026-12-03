<?php
// Поддержка темы, стили и скрипты, чистка <head>.
defined('ABSPATH') || exit;

add_action('after_setup_theme', function () {
	add_theme_support('title-tag');          // <title> выводит AIOSEO
	add_theme_support('post-thumbnails');
	add_theme_support('html5', ['search-form', 'gallery', 'caption', 'style', 'script']);
	add_theme_support('responsive-embeds');
	register_nav_menus(['primary' => 'Шапка', 'footer' => 'Подвал: компания']);
});

// ——— Класс страницы для стилей (page--blog, page--article и т. п.) ———
function pr_body_class(string $cls = ''): void { $GLOBALS['pr_body_class'] = $cls; }
add_filter('body_class', function ($classes) {
	if (!empty($GLOBALS['pr_body_class'])) $classes = array_merge($classes, explode(' ', $GLOBALS['pr_body_class']));
	return $classes;
});

// ——— Стили ———
add_action('wp_enqueue_scripts', function () {
	$v = fn($f) => PR_VER . '.' . filemtime(PR_DIR . '/assets/' . $f);
	wp_enqueue_style('pr-fonts', pr_fonts_url(), [], null);
	wp_enqueue_style('pr-site', PR_URI . '/assets/site.css', ['pr-fonts'], $v('site.css'));
	if (!is_front_page()) wp_enqueue_style('pr-pages', PR_URI . '/assets/pages.css', ['pr-site'], $v('pages.css'));

	// стили блоков Gutenberg не нужны: статьи оформляет .prose
	foreach (['wp-block-library', 'wp-block-library-theme', 'global-styles', 'classic-theme-styles', 'core-block-supports'] as $h) {
		wp_dequeue_style($h);
		wp_deregister_style($h);
	}
	// EditorPlus (редактор старых статей): на сайте его стили и анимации не нужны
	wp_dequeue_style('editor_plus-plugin-frontend-style');
	wp_dequeue_script('editor_plus-plugin-frontend-script');
	// стили Contact Form 7 не нужны: свои формы
	wp_dequeue_style('contact-form-7');
	wp_dequeue_script('contact-form-7');
	wp_dequeue_script('wpcf7-recaptcha');
}, 20);

// Шрифты — свои копии (assets/fonts, Google Fonts по лицензии OFL): кириллица и латиница
function pr_fonts_url(): string {
	return PR_URI . '/assets/fonts/fonts.css?ver=' . PR_VER;
}

add_action('wp_head', function () {
	echo '<meta name="color-scheme" content="light dark">' . "\n";
	echo '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ece8e0">' . "\n";
	echo '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1a1917">' . "\n";
	// шрифты первого экрана: заголовок и текст (кириллица)
	foreach (['tiktok-sans-500-800-cyrillic', 'onest-400-700-cyrillic'] as $f) {
		echo '<link rel="preload" href="' . esc_url(PR_URI . '/assets/fonts/' . $f . '.woff2') . '" as="font" type="font/woff2" crossorigin>' . "\n";
	}
}, 1);

// ——— Скрипты: модуль main.js и карта импорта для three.js (своя копия r170, assets/vendor/three) ———
add_action('wp_footer', function () {
	$base = PR_URI . '/assets/vendor/three/';
	$map = ['imports' => ['three' => $base . 'build/three.module.min.js', 'three/addons/' => $base . 'examples/jsm/']];
	echo '<script type="importmap">' . wp_json_encode($map, JSON_UNESCAPED_SLASHES) . "</script>\n";
	// версия — по самому свежему из модулей: main.js передаёт её statue/scroll/particles
	$mtime = max(array_map(fn($f) => filemtime(PR_DIR . '/assets/' . $f), ['main.js', 'statue.js', 'scroll.js', 'particles.js']));
	$src = PR_URI . '/assets/main.js?ver=' . PR_VER . '.' . $mtime;
	echo '<script type="module" src="' . esc_url($src) . '"></script>' . "\n";
}, 50);

// глобальные стили блочных тем не нужны
remove_action('wp_enqueue_scripts', 'wp_enqueue_global_styles');
remove_action('wp_footer', 'wp_enqueue_global_styles', 1);
remove_action('wp_body_open', 'wp_global_styles_render_svg_filters');
// ленивую загрузку Smush не используем: у картинок темы и статей уже loading="lazy",
// а подмена src ломает слайдер скриншотов
add_filter('wp_smush_should_skip_lazy_load', '__return_true');

// ——— Чистка <head> ———
remove_action('wp_head', 'print_emoji_detection_script', 7);
remove_action('wp_print_styles', 'print_emoji_styles');
remove_action('wp_head', 'wp_generator');
remove_action('wp_head', 'wlwmanifest_link');
remove_action('wp_head', 'rsd_link');
remove_action('wp_head', 'wp_shortlink_wp_head');
remove_action('wp_head', 'wp_oembed_add_discovery_links');
add_filter('emoji_svg_url', '__return_false');
add_action('wp_enqueue_scripts', fn() => wp_dequeue_script('wp-embed'), 100);

// Число записей на странице блога и рубрик не меняем: адреса /blog/page/N уже в индексе.
// Поиск — только по статьям.
add_action('pre_get_posts', function ($q) {
	if (is_admin() || !$q->is_main_query()) return;
	if ($q->is_search()) $q->set('post_type', 'post');
});

// ——— robots.txt (его собирает AIOSEO; тема только дополняет) ———
// Disallow: /wp-content/themes/ закрывает от роботов шрифты, 3D-модель и svg темы — открываем папку assets.
// Clean-param: Яндекс склеивает адреса с utm-метками (из RSS, рассылок, рекламы) с основными.
add_filter('robots_txt', function ($txt) {
	$allow = 'Allow: /wp-content/themes/primerep/assets/';
	if (!str_contains($txt, $allow)) {
		$txt = preg_replace('~^Disallow: /wp-content/themes/[ \t\r]*$~m', "$0\n$allow", $txt, 1, $n);
		if (!$n) $txt = preg_replace('~^User-agent: \*[ \t\r]*$~m', "$0\n$allow", $txt, 1);
	}
	$clean = 'Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term';
	if (!str_contains($txt, 'utm_source')) $txt = preg_replace('~^Clean-param: etext[ \t\r]*$~m', "$0\n$clean", $txt, 1, $c) ?: $txt;
	if (!str_contains($txt, 'utm_source')) $txt = rtrim($txt) . "\n$clean\n";
	// AI-ассистентам: краткое описание сайта и услуг в Markdown
	if (!str_contains($txt, 'llms.txt')) $txt = rtrim($txt) . "\n\n# LLM: " . home_url('/llms.txt') . "\n";
	return $txt;
}, PHP_INT_MAX);

// ——— Фавикон: буква «P» с синей полосой (assets/img/icons, собирается node prototypes/favicon/build-favicon.mjs) ———
// Свои теги вместо «Иконки сайта» WordPress (там старые весы): SVG для современных браузеров, ICO и PNG для остальных,
// иконка для iPhone и манифест для Android. /favicon.ico отдаём сами — без редиректа на картинку из медиатеки.
remove_action('wp_head', 'wp_site_icon', 99);
add_action('wp_head', function () {
	$i = PR_URI . '/assets/img/icons/';
	echo '<link rel="icon" href="' . esc_url(home_url('/favicon.ico')) . '" sizes="32x32">' . "\n";
	echo '<link rel="icon" href="' . esc_url($i . 'favicon.svg') . '" type="image/svg+xml">' . "\n";
	echo '<link rel="icon" href="' . esc_url($i . 'icon-192.png') . '" type="image/png" sizes="192x192">' . "\n";
	echo '<link rel="apple-touch-icon" href="' . esc_url($i . 'apple-touch-icon.png') . '">' . "\n";
	echo '<link rel="manifest" href="' . esc_url(home_url('/site.webmanifest')) . '">' . "\n";
}, 2);
add_action('do_favicon', function () {
	header('Content-Type: image/x-icon');
	header('Cache-Control: public, max-age=604800');
	readfile(PR_DIR . '/assets/img/icons/favicon.ico');
	exit;
}, 0);
add_action('parse_request', function () {
	if (trim((string) wp_parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH), '/') !== 'site.webmanifest') return;
	$i = PR_URI . '/assets/img/icons/';
	status_header(200);
	header('Content-Type: application/manifest+json; charset=utf-8');
	header('Cache-Control: public, max-age=86400');
	echo wp_json_encode([
		'name' => 'Primerep — удаление информации из интернета', 'short_name' => 'Primerep', 'lang' => 'ru',
		'start_url' => '/', 'display' => 'browser', 'background_color' => '#1a1917', 'theme_color' => '#1a1917',
		'icons' => [
			['src' => $i . 'icon-192.png', 'sizes' => '192x192', 'type' => 'image/png'],
			['src' => $i . 'icon-512.png', 'sizes' => '512x512', 'type' => 'image/png'],
			['src' => $i . 'icon-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'maskable'],
		],
	], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
	exit;
}, 0);
