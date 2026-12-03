<?php
// JSON-LD, которого нет в AIOSEO: услуга с ценой, вопросы-ответы, список услуг.
// Хлебные крошки, статьи и организацию выводит AIOSEO — их здесь не дублируем, только дополняем (фильтр ниже).
defined('ABSPATH') || exit;

function pr_ld_faq(array $pairs): array {
	return ['@context' => 'https://schema.org', '@type' => 'FAQPage', 'mainEntity' => array_map(fn($p) => [
		'@type' => 'Question', 'name' => wp_strip_all_tags($p['q']),
		'acceptedAnswer' => ['@type' => 'Answer', 'text' => trim(preg_replace('/\s+/u', ' ', wp_strip_all_tags(str_replace('&nbsp;', ' ', $p['a']))))],
	], $pairs)];
}

function pr_ld_offer(array $s): array {
	$price = preg_replace('/\D/', '', (string) ($s['price_min'] ?? ''));
	$offer = ['@type' => 'Offer', 'priceCurrency' => 'RUB', 'availability' => 'https://schema.org/InStock', 'description' => wp_strip_all_tags($s['offer_desc'] ?? '')];
	if ($price !== '') {
		if (!empty($s['price_exact'])) $offer['price'] = $price;
		else $offer['priceSpecification'] = ['@type' => 'PriceSpecification', 'minPrice' => (int) $price, 'priceCurrency' => 'RUB'];
	}
	return $offer;
}

function pr_org_id(): string { return home_url('/#organization'); }

add_action('wp_head', function () {
	$ld = [];
	if (is_front_page()) {
		$ld[] = pr_ld_faq(pr_common()['faq']);
	} elseif (is_page() && pr_page_kind() === 'service') {
		$s = pr_fields('service', get_queried_object_id());
		$url = get_permalink();
		$ld[] = ['@context' => 'https://schema.org', '@type' => 'Service', '@id' => $url . '#service',
			'name' => wp_strip_all_tags($s['name']), 'serviceType' => wp_strip_all_tags($s['service_type'] ?? $s['name']),
			'description' => trim(preg_replace('/\s+/u', ' ', wp_strip_all_tags(str_replace('&nbsp;', ' ', $s['lead'])))),
			'image' => pr_og_default(), 'provider' => ['@id' => pr_org_id()], 'areaServed' => pr_ld_country(),
			'url' => $url, 'mainEntityOfPage' => ['@id' => $url . '#webpage'], 'offers' => pr_ld_offer($s) + ['url' => $url]];
		$ld[] = pr_ld_faq(array_merge($s['faq'], array_slice(pr_common()['faq'], 1, 4)));
	} elseif (is_page() && pr_page_kind() === 'hub') {
		$ld[] = ['@context' => 'https://schema.org', '@type' => 'ItemList', 'name' => 'Услуги по удалению информации', 'itemListElement' => array_map(fn($i, $s) => [
			'@type' => 'ListItem', 'position' => $i + 1,
			'item' => ['@type' => 'Service', '@id' => $s['url'] . '#service', 'name' => wp_strip_all_tags($s['name']), 'url' => $s['url'], 'provider' => ['@id' => pr_org_id()], 'areaServed' => pr_ld_country(), 'offers' => pr_ld_offer($s) + ['url' => $s['url']]],
		], array_keys(pr_services()), pr_services())];
		$ld[] = pr_ld_faq(pr_common()['faq']);
	} elseif (is_singular('post') && !empty($GLOBALS['pr_post_faq'])) {
		// раздел «FAQ» внутри статьи (вопрос — h3 или жирная строка) — задаёт single.php
		$ld[] = pr_ld_faq($GLOBALS['pr_post_faq']);
	}
	foreach ($ld as $j) echo '<script type="application/ld+json">' . wp_json_encode($j, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "</script>\n";
}, 20);

function pr_ld_country(): array { return ['@type' => 'Country', 'name' => 'Россия']; }

// Картинка для соцсетей и разметки, если у страницы своей нет
function pr_og_default(): string { return PR_URI . '/assets/img/og-default.jpg'; }

// Вопросы-ответы из раздела «FAQ» статьи: h3 «…?» + абзацы после него, или <p><strong>…?</strong><br>ответ</p>
function pr_content_faq(string $html): array {
	if (!preg_match('/<h2[^>]*>(?:(?!<\/h2>).)*?(?:FAQ|Частые вопросы|Часто задаваемые вопросы|Вопросы и ответы)(?:(?!<\/h2>).)*<\/h2>(.*?)(?=<h2[\s>]|$)/su', $html, $m)) return [];
	$sec = $m[1];
	$pairs = [];
	$text = fn($h) => trim(html_entity_decode(wp_strip_all_tags($h)));
	// в разделе FAQ каждый h3 — вопрос (иногда без «?» и с номером «1.»)
	if (preg_match_all('/<h3[^>]*>(.*?)<\/h3>\s*((?:<(p|ul|ol)[\s>].*?<\/\3>\s*){1,2})/su', $sec, $mm, PREG_SET_ORDER)) {
		foreach ($mm as $x) if (!preg_match('/^Ключевые слова/u', $text($x[1]))) $pairs[] = ['q' => preg_replace('/^\s*\d+[.)]\s*/u', '', $text($x[1])), 'a' => $x[2]];
	}
	// жирный вопрос в начале абзаца — только если он заканчивается «?»
	if (!$pairs && preg_match_all('/<p[^>]*>\s*<strong>(.*?)<\/strong>\s*(?:<br\s*\/?>)?(.*?)<\/p>/su', $sec, $mm, PREG_SET_ORDER)) {
		foreach ($mm as $x) if (str_ends_with($text($x[1]), '?')) $pairs[] = ['q' => $text($x[1]), 'a' => $x[2]];
	}
	$pairs = array_values(array_filter($pairs, fn($p) => $p['q'] !== '' && $text($p['a']) !== ''));
	return count($pairs) >= 2 ? $pairs : [];
}

// Дополняем граф AIOSEO: контакты организации, услуги на главной, «Блог» в крошках статьи — как на странице
add_filter('aioseo_schema_output', function (array $graph): array {
	foreach ($graph as &$node) {
		$type = (array) ($node['@type'] ?? '');
		// кто сделал сайт — как в подвале
		if (in_array('WebSite', $type, true)) {
			$node['creator'] = ['@type' => 'Organization', 'name' => 'ЮДЕВИ', 'url' => 'https://udevy.ru/'];
			// шаблон поиска по сайту — для агентов и поисковиков
			$node['potentialAction'] = ['@type' => 'SearchAction', 'target' => ['@type' => 'EntryPoint', 'urlTemplate' => home_url('/') . '?s={search_term_string}'], 'query-input' => 'required name=search_term_string'];
		}
		if (in_array('Organization', $type, true)) {
			$node['sameAs'] = array_values(array_unique(array_merge((array) ($node['sameAs'] ?? []), [pr_tg()])));
			$node['areaServed'] = pr_ld_country();
			$node['contactPoint'] = ['@type' => 'ContactPoint', 'contactType' => 'customer service', 'email' => pr_email(), 'url' => pr_tg(), 'availableLanguage' => 'Russian', 'areaServed' => 'RU'];
			if (is_front_page() && ($svc = pr_services())) {
				$node['hasOfferCatalog'] = ['@type' => 'OfferCatalog', 'name' => 'Услуги по удалению информации', 'itemListElement' => array_map(fn($s) => [
					'@type' => 'Offer', 'itemOffered' => ['@id' => $s['url'] . '#service', '@type' => 'Service', 'name' => wp_strip_all_tags($s['name']), 'url' => $s['url']],
				] + array_diff_key(pr_ld_offer($s), ['@type' => 1]), $svc)];
			}
		}
		if (in_array('BreadcrumbList', $type, true) && is_singular('post')) {
			$p = get_queried_object();
			if (pr_is_case($p)) {
				$cc = get_category_by_slug('cases');
				$trail = [['Главная', home_url('/')], ['Кейсы', $cc ? get_category_link($cc) : home_url('/category/cases/')]];
			} else {
				$cat = pr_primary_cat($p);
				$trail = array_filter([['Главная', home_url('/')], ['Блог', pr_blog_url()], $cat ? [$cat->name, get_category_link($cat)] : null]);
			}
			$trail[] = [get_the_title($p), get_permalink($p)];
			$node['itemListElement'] = array_map(fn($i, $c) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => wp_strip_all_tags($c[0]), 'item' => $c[1]], array_keys(array_values($trail)), array_values($trail));
		}
	}
	return $graph;
});

// og:image / twitter:image, если AIOSEO не нашёл картинку (страница без обложки)
add_filter('aioseo_facebook_tags', function (array $m): array {
	if (empty($m['og:image'])) { $m['og:image'] = pr_og_default(); $m['og:image:width'] = 1200; $m['og:image:height'] = 630; }
	return $m;
});
add_filter('aioseo_twitter_tags', function (array $m): array {
	if (empty($m['twitter:image'])) $m['twitter:image'] = pr_og_default();
	return $m;
});
