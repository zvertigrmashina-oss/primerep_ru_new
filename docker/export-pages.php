<?php
// Выгрузка данных для прототипов страниц (запуск: wp eval-file /var/www/html/export-pages.php)
// Только чтение: ничего в базе не меняет.
function pr_card($p) {
	$cats = get_the_category($p->ID);
	$cat = $cats ? $cats[0] : null;
	$text = wp_strip_all_tags(strip_shortcodes($p->post_content));
	$words = count(preg_split('/\s+/u', trim($text)));
	$thumb = get_the_post_thumbnail_url($p->ID, 'large');
	$first = '';
	if (preg_match_all('/<p>(.*?)<\/p>/su', $p->post_content, $m)) {
		foreach ($m[1] as $para) { $first .= ' ' . wp_strip_all_tags($para); if (mb_strlen($first) > 170) break; }
	}
	$first = trim(preg_replace('/\s+/u', ' ', $first));
	if (mb_strlen($first) > 190) $first = mb_substr($first, 0, mb_strrpos(mb_substr($first, 0, 190), ' ')) . '…';
	return [
		'id' => $p->ID,
		'title' => get_the_title($p),
		'path' => wp_make_link_relative(get_permalink($p)),
		'date' => get_the_date('Y-m-d', $p),
		'cat' => $cat ? $cat->name : '',
		'catSlug' => $cat ? $cat->slug : '',
		'thumb' => $thumb ? wp_make_link_relative($thumb) : '',
		'excerpt' => $first,
		'minutes' => max(2, (int) round($words / 180)),
		'author' => get_the_author_meta('display_name', $p->post_author),
	];
}
$out = ['latest' => [], 'related' => [], 'cats' => [], 'article' => null, 'total' => (int) wp_count_posts('post')->publish];
foreach (get_posts(['numberposts' => 13, 'post_status' => 'publish']) as $p) $out['latest'][] = pr_card($p);
foreach (get_categories(['hide_empty' => true]) as $c) $out['cats'][] = ['name' => $c->name, 'slug' => $c->slug, 'count' => $c->count, 'path' => wp_make_link_relative(get_category_link($c))];
$want = [
	'yandex' => ['Убрать ссылку из Яндекс', 'Удалить из поиска Яндекс', 'Право на забвение', 'Удалить кэш страницы', 'Удалить отзыв Яндекс Карты', 'Яндекс Фото'],
	'google' => ['Убрать ссылку из Google', 'Удалить из поиска Google', 'Search Console', 'Удалить отзыв Google', 'Удалить кэш страницы'],
	'sites'  => ['Удалить статью', 'Удалить статью СМИ', 'Удалить компромат', 'Удалить отзыв Otzovik', 'Удалить отзыв 2ГИС', 'Дзен'],
];
foreach ($want as $k => $qs) {
	$seen = [];
	foreach ($qs as $q) {
		$r = get_posts(['s' => $q, 'numberposts' => 3, 'post_status' => 'publish', 'orderby' => 'relevance']);
		foreach ($r as $p) { if (isset($seen[$p->ID])) continue; if (mb_stripos(get_the_title($p), explode(' ', $q)[0]) === false) continue; $seen[$p->ID] = 1; $out['related'][$k][] = pr_card($p); break; }
	}
}
$a = get_post(11108);
$out['article'] = pr_card($a) + ['content' => apply_filters('the_content', $a->post_content), 'modified' => get_the_modified_date('Y-m-d', $a)];
echo wp_json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
