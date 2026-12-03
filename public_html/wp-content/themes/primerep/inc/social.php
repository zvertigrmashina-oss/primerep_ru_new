<?php
// Превью в соцсетях и мессенджерах (Open Graph, Twitter) для основных страниц.
// Обложки 1200×630 — assets/img/og/*.jpg (собираются: node prototypes/og/build-og.mjs).
// Для этих страниц тема перекрывает картинку, заголовок и описание из AIOSEO (там остались старые);
// у остальных страниц — то, что задано в AIOSEO, а без картинки — общая обложка.
defined('ABSPATH') || exit;

function pr_og_image(string $name): string { return PR_URI . '/assets/img/og/' . $name . '.jpg'; }

// Что показать для текущей страницы: [img, title, desc] или null
function pr_social(): ?array {
	static $cache = false;
	if ($cache !== false) return $cache;
	$map = [
		'home' => ['Удаление компромата из интернета — Primerep',
			'Законно удаляем статьи, отзывы, фото и ссылки из Яндекса и Google. Без предоплаты — платите после результата. NDA с первого дня.'],
		'services' => ['Услуги и цены на удаление информации — Primerep',
			'Ссылка из Яндекса — 90 000 ₽, из Google — от 150 000 ₽, материал с сайта — от 100 000 ₽. Срок от 10 дней, оплата после результата.'],
		'yandex' => ['Удаление ссылки из Яндекса — 90 000 ₽',
			'Уберём из поиска Яндекса ссылку, страницу, фото или номер телефона. Срок от 10 дней, оплата после деиндексации, гарантия в договоре.'],
		'google' => ['Удаление ссылки из Google — от 150 000 ₽',
			'Деиндексация в Google для компании, бренда или частного лица. Срок от 10 дней, оплата после результата, NDA с первого дня.'],
		'sites' => ['Удаление статей, отзывов и компромата с сайтов',
			'Удалим статью в СМИ, негативный отзыв, пост или компромат с сайта законно. От 100 000 ₽ за материал, срок от 10 дней, оплата после удаления.'],
		'blog' => ['Блог Primerep: как удалить информацию из интернета',
			'Инструкции и разборы: как законно убрать статьи, отзывы, фото и личные данные из интернета и поиска.'],
		'cases' => ['Кейсы Primerep: компромат, статьи и фото удалены по закону',
			'Реальные дела: компромат перед выборами, копии удалённой статьи, интимные фото, клевета на зарубежном сайте. Имена скрыты по NDA.'],
	];
	$key = null;
	if (is_front_page()) $key = 'home';
	elseif (is_home()) $key = 'blog';
	elseif (is_category('cases')) $key = 'cases';
	elseif (is_page()) {
		$p = get_queried_object();
		if ($p && $p->post_name === 'services' && !$p->post_parent) $key = 'services';
		elseif ($p && ($s = pr_service($p->post_name))) $key = in_array($s['key'] ?? '', ['yandex', 'google', 'sites'], true) ? $s['key'] : null;
	}
	return $cache = $key ? ['img' => pr_og_image($key), 'title' => $map[$key][0], 'desc' => $map[$key][1]] : null;
}

add_filter('aioseo_facebook_tags', function (array $m): array {
	if ($s = pr_social()) {
		$m['og:title'] = $s['title'];
		$m['og:description'] = $s['desc'];
		$m['og:image'] = $m['og:image:secure_url'] = $s['img'];
	} elseif (!empty($m['og:image']) && !is_page()) {
		return $m; // у статьи или кейса своя обложка
	} else {
		// страницы (политика, соглашение и др.) — фирменная обложка вместо стоковых картинок старого сайта
		$m['og:image'] = $m['og:image:secure_url'] = pr_og_image('default');
	}
	$m['og:image:width'] = 1200; $m['og:image:height'] = 630;
	$m['og:image:alt'] = $m['og:title'] ?? 'Primerep';
	return $m;
}, 20);

add_filter('aioseo_twitter_tags', function (array $m): array {
	if ($s = pr_social()) {
		$m['twitter:title'] = $s['title'];
		$m['twitter:description'] = $s['desc'];
		$m['twitter:image'] = $s['img'];
	} elseif (empty($m['twitter:image']) || is_page()) {
		$m['twitter:image'] = pr_og_image('default');
	}
	$m['twitter:card'] = 'summary_large_image';
	return $m;
}, 20);

// Список кейсов — рубрика (закрыта от индексации), AIOSEO для неё превью не выводит: выводим сами
add_action('wp_head', function () {
	if (!is_category('cases') || did_filter('aioseo_facebook_tags') || !($s = pr_social())) return;
	$url = get_category_link(get_category_by_slug('cases'));
	$tags = [
		['property', 'og:locale', 'ru_RU'], ['property', 'og:site_name', 'Primerep'], ['property', 'og:type', 'website'],
		['property', 'og:url', $url], ['property', 'og:title', $s['title']], ['property', 'og:description', $s['desc']],
		['property', 'og:image', $s['img']], ['property', 'og:image:width', '1200'], ['property', 'og:image:height', '630'],
		['name', 'twitter:card', 'summary_large_image'], ['name', 'twitter:title', $s['title']],
		['name', 'twitter:description', $s['desc']], ['name', 'twitter:image', $s['img']],
	];
	foreach ($tags as [$attr, $k, $v]) printf('<meta %s="%s" content="%s">' . "\n", $attr, esc_attr($k), esc_attr($v));
}, 99);
