<?php
// Живой поиск в шапке и в мобильном меню: услуги, кейсы, статьи.
// GET /wp-json/primerep/v1/search?q=… → { items: [{type, label, title, url, meta}], all }
// Формы слов: ищем по корню — у длинных слов отрезаем окончание и суффикс
// («удалить», «удаление» → «удал»; «компромат» → «компр»), служебные слова пропускаем.
defined('ABSPATH') || exit;

const PR_SEARCH_STOP = ['без', 'как', 'что', 'для', 'это', 'или', 'при', 'где', 'мне', 'меня', 'его', 'она', 'они', 'если', 'над', 'под', 'про', 'все', 'всё'];

function pr_search_roots(string $q): array {
	$words = preg_split('/[^\p{L}\p{N}]+/u', mb_strtolower(trim($q)), -1, PREG_SPLIT_NO_EMPTY);
	$roots = [];
	foreach ($words as $w) {
		$n = mb_strlen($w);
		if ($n < 3 || in_array($w, PR_SEARCH_STOP, true)) continue;
		if (!preg_match('/\p{Cyrillic}/u', $w)) { $roots[] = $w; continue; } // латиницу (Google, YouTube) не режем
		$roots[] = $n >= 8 ? mb_substr($w, 0, $n - 4) : ($n >= 6 ? mb_substr($w, 0, max(4, $n - 3)) : $w);
	}
	return array_values(array_unique(array_slice($roots, 0, 6)));
}

// Совпадение: каждый корень есть в тексте. Чем больше корней в заголовке — тем выше.
function pr_search_score(array $roots, string $title, string $text): int {
	$title = mb_strtolower($title); $text = mb_strtolower($text);
	$score = 0;
	foreach ($roots as $r) {
		if (mb_strpos($title, $r) !== false) $score += 3;
		elseif (mb_strpos($text, $r) !== false) $score += 1;
		else return 0;
	}
	return $score;
}

function pr_search(string $q): array {
	$roots = pr_search_roots($q);
	$all = add_query_arg('s', rawurlencode($q), home_url('/'));
	if (!$roots) return ['items' => [], 'all' => $all];

	// Услуги — по названию, подзаголовку и вопросам страницы
	$svc = [];
	foreach (pr_services() as $s) {
		$text = wp_strip_all_tags(implode(' ', [$s['lead'] ?? '', $s['offer'] ?? '', $s['service_type'] ?? '', implode(' ', array_column($s['faq'] ?? [], 'q')), implode(' ', array_column($s['can'] ?? [], 'title')), $s['h1'] ?? '']));
		$score = pr_search_score($roots, $s['name'] ?? '', $text);
		if ($score) $svc[] = ['score' => $score, 'type' => 'service', 'label' => 'Услуга', 'title' => $s['name'], 'url' => $s['url'], 'meta' => $s['price'] ?? ''];
	}
	usort($svc, fn($a, $b) => $b['score'] <=> $a['score']);

	// Записи: WordPress ищет каждый корень через LIKE в заголовке и тексте, заголовок — выше
	$cases_cat = get_category_by_slug('cases');
	$posts = get_posts([
		'post_type' => 'post', 'post_status' => 'publish', 's' => implode(' ', $roots),
		'posts_per_page' => 24, 'orderby' => 'relevance', 'no_found_rows' => true, 'suppress_filters' => false,
	]);
	$cases = $arts = [];
	foreach ($posts as $p) {
		$is_case = $cases_cat && has_category($cases_cat->term_id, $p);
		$item = [
			'type' => $is_case ? 'case' : 'article', 'label' => $is_case ? 'Кейс' : 'Статья',
			'title' => html_entity_decode(get_the_title($p), ENT_QUOTES), 'url' => get_permalink($p),
			'meta' => $is_case ? '' : date_i18n('j F Y', strtotime($p->post_date)),
		];
		if ($is_case) $cases[] = $item; elseif (count($arts) < 6) $arts[] = $item;
	}
	$items = array_merge(array_slice(array_map(fn($i) => array_diff_key($i, ['score' => 1]), $svc), 0, 3), array_slice($cases, 0, 3), $arts);
	return ['items' => $items, 'all' => $all, 'roots' => $roots];
}

add_action('rest_api_init', function () {
	register_rest_route('primerep/v1', '/search', [
		'methods' => 'GET',
		'permission_callback' => '__return_true',
		'args' => ['q' => ['type' => 'string', 'required' => true, 'sanitize_callback' => fn($v) => mb_substr(sanitize_text_field($v), 0, 80)]],
		'callback' => function (WP_REST_Request $r) {
			$res = new WP_REST_Response(pr_search($r['q']));
			$res->header('Cache-Control', 'public, max-age=300');
			return $res;
		},
	]);
});

// Подсказки, пока запрос пустой: три услуги с ценами
function pr_search_suggest(): array {
	return array_map(fn($s) => ['type' => 'service', 'label' => 'Услуга', 'title' => $s['name'], 'url' => $s['url'], 'meta' => $s['price'] ?? ''], pr_services());
}

// Поле поиска с выпадающими результатами. $id — уникальный для страницы.
function pr_site_search(string $id, string $place): void {
	$list = "$id-list"; ?>
	<div class="sbox" data-sbox data-place="<?= esc_attr($place) ?>" data-endpoint="<?= esc_url(rest_url('primerep/v1/search')) ?>" data-tg="<?= esc_url(pr_common()['tg_person'] ?: 'https://t.me/Prime_rep') ?>">
		<form class="sbox__field" role="search" action="<?= esc_url(home_url('/')) ?>" method="get">
			<label class="sr-only" for="<?= esc_attr($id) ?>">Поиск по сайту</label>
			<svg class="sbox__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
			<input class="sbox__input" id="<?= esc_attr($id) ?>" type="search" name="s" placeholder="Услуга, кейс или статья" autocomplete="off" enterkeyhint="search"
				role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="<?= esc_attr($list) ?>">
			<button class="sbox__clear" type="button" aria-label="Очистить поиск" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
		</form>
		<div class="sbox__panel">
			<p class="sbox__hint" data-sbox-hint>Популярное</p>
			<div class="sbox__list" id="<?= esc_attr($list) ?>" role="listbox" aria-label="Результаты поиска" data-sbox-list>
				<?php foreach (pr_search_suggest() as $i => $s) : ?>
				<a class="sres" role="option" id="<?= esc_attr("$id-o$i") ?>" href="<?= esc_url($s['url']) ?>"><span class="sres__type sres__type--service">Услуга</span><span class="sres__t"><?= esc_html($s['title']) ?></span><span class="sres__meta num"><?= esc_html($s['meta']) ?></span></a>
				<?php endforeach; ?>
			</div>
			<p class="sr-only" aria-live="polite" data-sbox-status></p>
		</div>
	</div>
<?php }
