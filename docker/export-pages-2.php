<?php
// Выгрузка данных для оставшихся шаблонов прототипа (только чтение).
// Запуск: docker compose run --rm -T wpcli wp eval-file - < docker/export-pages-2.php
function pr_card2($p) {
	$cats = get_the_category($p->ID);
	$cat = $cats ? $cats[0] : null;
	$text = wp_strip_all_tags(strip_shortcodes($p->post_content));
	$words = count(preg_split('/\s+/u', trim($text)));
	$thumb = get_the_post_thumbnail_url($p->ID, 'large');
	$first = '';
	if (preg_match_all('/<p[^>]*>(.*?)<\/p>/su', $p->post_content, $m)) {
		foreach ($m[1] as $para) { $first .= ' ' . wp_strip_all_tags($para); if (mb_strlen($first) > 170) break; }
	}
	$first = trim(preg_replace('/\s+/u', ' ', html_entity_decode($first)));
	if (mb_strlen($first) > 190) $first = mb_substr($first, 0, mb_strrpos(mb_substr($first, 0, 190), ' ')) . '…';
	return [
		'id' => $p->ID, 'title' => get_the_title($p), 'path' => wp_make_link_relative(get_permalink($p)),
		'date' => get_the_date('Y-m-d', $p), 'cat' => $cat ? $cat->name : '', 'catSlug' => $cat ? $cat->slug : '',
		'thumb' => $thumb ? wp_make_link_relative($thumb) : '', 'excerpt' => $first,
		'minutes' => max(2, (int) round($words / 180)), 'author' => get_the_author_meta('display_name', $p->post_author),
	];
}
$out = [];
// рубрика «Поисковая выдача» — все статьи
$cat = get_category_by_slug('poiskovaya-vydacha');
$out['category'] = ['name' => $cat->name, 'slug' => $cat->slug, 'count' => $cat->count, 'desc' => category_description($cat->term_id),
	'path' => wp_make_link_relative(get_category_link($cat)), 'posts' => array_map('pr_card2', get_posts(['category' => $cat->term_id, 'numberposts' => 12, 'post_status' => 'publish']))];
// кейсы: список + один целиком
$c = get_category_by_slug('cases');
$cases = get_posts(['category' => $c->term_id, 'numberposts' => 20, 'post_status' => 'publish']);
$out['cases'] = ['name' => $c->name, 'desc' => category_description($c->term_id), 'path' => wp_make_link_relative(get_category_link($c)), 'posts' => array_map('pr_card2', $cases)];
$one = get_post(29);
$out['case'] = pr_card2($one) + ['content' => apply_filters('the_content', $one->post_content), 'modified' => get_the_modified_date('Y-m-d', $one), 'rawLen' => strlen($one->post_content)];
// текстовые страницы
foreach (['politics' => 7501, 'agreement' => 7497] as $k => $id) {
	$p = get_post($id);
	$out['pages'][$k] = ['title' => get_the_title($p), 'path' => wp_make_link_relative(get_permalink($p)), 'modified' => get_the_modified_date('Y-m-d', $p), 'content' => apply_filters('the_content', $p->post_content)];
}
// теги (после чистки) — для облака на 404 и в поиске
$out['tags'] = array_map(fn($t) => ['name' => $t->name, 'count' => $t->count, 'path' => wp_make_link_relative(get_tag_link($t))], get_tags(['orderby' => 'count', 'order' => 'DESC', 'number' => 12]));
// поиск: что вернёт WordPress по запросу «отзыв»
$q = new WP_Query(['s' => 'удалить отзыв', 'posts_per_page' => 8, 'post_status' => 'publish']);
$out['search'] = ['query' => 'удалить отзыв', 'found' => (int) $q->found_posts, 'posts' => array_map('pr_card2', $q->posts)];
$out['portfolio_items'] = (int) wp_count_posts('portfolio_item')->publish;
echo wp_json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
