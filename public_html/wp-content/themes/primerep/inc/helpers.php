<?php
// Общие функции вывода.
defined('ABSPATH') || exit;

const PR_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const PR_ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const PR_TG_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 3.6 2.9 10.8c-1 .4-1 1.6 0 2l4.6 1.5 1.8 5.6c.3.9 1.4 1.1 2 .4l2.6-2.7 4.6 3.4c.8.6 1.9.1 2.1-.8l3.2-15.2c.2-1.1-.9-2-1.9-1.4ZM9.6 14l8.2-6.8-6.7 7.9-.3 3.2-1.2-4.3Z"/></svg>';
const PR_SEARCH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>';

function pr_img(string $file): string { return PR_URI . '/assets/img/' . $file; }

// Разметка из полей: разрешены простые теги (strong, mark, a, br, em).
function pr_html(?string $s): string {
	return wp_kses((string) $s, [
		'strong' => [], 'b' => ['class' => []], 'em' => [], 'i' => [], 'br' => [], 'u' => [], 'span' => ['class' => []],
		'mark' => ['class' => []], 'a' => ['href' => [], 'rel' => [], 'target' => [], 'class' => []],
	]);
}
function pr_e(?string $s): void { echo pr_html($s); }

function pr_plural(int $n, string $one, string $few, string $many): string {
	$m10 = $n % 10; $m100 = $n % 100;
	if ($m10 === 1 && $m100 !== 11) return $one;
	if ($m10 >= 2 && $m10 <= 4 && ($m100 < 12 || $m100 > 14)) return $few;
	return $many;
}

function pr_date(string $ymd): string { return date_i18n('j F Y', strtotime($ymd . ' 12:00:00')); }

// Время чтения: 180 слов в минуту, не меньше двух минут
function pr_minutes(WP_Post $p): string {
	$words = count(preg_split('/\s+/u', trim(wp_strip_all_tags(strip_shortcodes($p->post_content)))));
	$n = max(2, (int) round($words / 180));
	return $n . ' ' . pr_plural($n, 'минута', 'минуты', 'минут') . ' чтения';
}

// Первый абзац статьи как анонс (≈190 знаков)
function pr_excerpt(WP_Post $p): string {
	if (has_excerpt($p)) return wp_strip_all_tags(get_the_excerpt($p));
	$first = '';
	if (preg_match_all('/<p[^>]*>(.*?)<\/p>/su', $p->post_content, $m)) {
		foreach ($m[1] as $para) { $first .= ' ' . wp_strip_all_tags($para); if (mb_strlen($first) > 170) break; }
	}
	$first = trim(preg_replace('/\s+/u', ' ', $first));
	if (mb_strlen($first) > 190) $first = mb_substr($first, 0, mb_strrpos(mb_substr($first, 0, 190), ' ')) . '…';
	return $first;
}

function pr_primary_cat(WP_Post $p): ?WP_Term {
	$cats = get_the_category($p->ID);
	return $cats ? $cats[0] : null;
}

function pr_is_case(?WP_Post $p = null): bool {
	$p = $p ?: get_post();
	return $p && $p->post_type === 'post' && has_category('cases', $p);
}

// ——— Хлебные крошки ———
function pr_crumbs(array $items): void {
	echo '<nav class="crumbs" aria-label="Хлебные крошки"><ol>';
	$last = count($items) - 1;
	foreach ($items as $i => [$name, $href]) {
		echo $i === $last
			? '<li aria-current="page">' . esc_html($name) . '</li>'
			: '<li><a href="' . esc_url($href) . '">' . esc_html($name) . '</a></li>';
	}
	echo '</ol></nav>';
}

// ——— Карточка статьи ———
function pr_post_card(WP_Post $p, array $o = []): void {
	$big = !empty($o['big']);
	$lazy = $o['lazy'] ?? true;
	$cat = pr_primary_cat($p);
	$tag = $big ? 'h2' : 'h3';
	$img = has_post_thumbnail($p)
		? get_the_post_thumbnail($p, $big ? 'large' : 'medium_large', ['alt' => '', 'loading' => $lazy ? 'lazy' : 'eager', 'sizes' => $big ? '(min-width: 1021px) 50vw, 100vw' : '(min-width: 1021px) 30vw, (min-width: 641px) 50vw, 100vw'])
		: '';
	$excerpt = pr_excerpt($p);
	?>
	<article class="post-card<?= $big ? ' post-card--big' : '' ?>">
		<a class="post-card__link" href="<?= esc_url(get_permalink($p)) ?>">
			<span class="post-card__img"><?= $img ?></span>
			<span class="post-card__meta"><?php if ($cat) : ?><span class="chip"><?= esc_html($cat->name) ?></span><?php endif; ?><time datetime="<?= esc_attr(get_the_date('Y-m-d', $p)) ?>"><?= esc_html(get_the_date('j F Y', $p)) ?></time><span><?= esc_html(pr_minutes($p)) ?></span></span>
			<<?= $tag ?> class="post-card__title"><?= esc_html(get_the_title($p)) ?></<?= $tag ?>>
			<?php if ($excerpt) : ?><span class="post-card__excerpt"><?= esc_html($excerpt) ?></span><?php endif; ?>
		</a>
	</article>
	<?php
}

// ——— Поиск по блогу ———
function pr_search_form(string $value = '', string $id = 'q'): void {
	$total = (int) wp_count_posts('post')->publish;
	?>
	<form class="blog-search" action="<?= esc_url(home_url('/')) ?>" method="get" role="search">
		<label class="sr-only" for="<?= esc_attr($id) ?>">Поиск по блогу</label>
		<input id="<?= esc_attr($id) ?>" type="search" name="s" value="<?= esc_attr($value) ?>" placeholder="Поиск по <?= $total ?> <?= pr_plural($total, 'статье', 'статьям', 'статьям') ?>" autocomplete="off">
		<button type="submit" aria-label="Найти"><?= PR_SEARCH_ICON ?></button>
	</form>
	<?php
}

// ——— Рубрики блога (чипы) ———
function pr_cat_chips(?int $current = null): void {
	$total = (int) wp_count_posts('post')->publish;
	$cats = get_categories(['hide_empty' => true, 'orderby' => 'count', 'order' => 'DESC']);
	echo '<nav class="chips" aria-label="Рубрики блога">';
	echo $current ? '<a class="chip" href="' . esc_url(pr_blog_url()) . '">Все <span>' . $total . '</span></a>'
		: '<a class="chip chip--on" href="' . esc_url(pr_blog_url()) . '" aria-current="page">Все <span>' . $total . '</span></a>';
	foreach ($cats as $c) {
		$on = $current === $c->term_id;
		printf('<a class="chip%s" href="%s"%s>%s <span>%d</span></a>', $on ? ' chip--on' : '', esc_url(get_category_link($c)), $on ? ' aria-current="page"' : '', esc_html($c->name), $c->count);
	}
	echo '</nav>';
}

function pr_blog_url(): string {
	$id = (int) get_option('page_for_posts');
	return $id ? get_permalink($id) : home_url('/blog/');
}

// ——— Пагинация в стиле макета ———
function pr_pager(string $label = 'Страницы блога'): void {
	global $wp_query;
	$links = paginate_links([
		'type' => 'array', 'mid_size' => 1, 'end_size' => 1,
		'prev_text' => '<span class="sr-only">Назад</span>' . str_replace('M5 12h14M13 6l6 6-6 6', 'M19 12H5M11 6l-6 6 6 6', PR_ARROW),
		'next_text' => 'Дальше ' . PR_ARROW,
		'total' => $wp_query->max_num_pages,
	]);
	if (!$links) return;
	$links = array_map(fn($l) => str_replace(
		['page-numbers current', 'class="next page-numbers"', 'class="prev page-numbers"', 'class="page-numbers dots"', 'class="page-numbers"'],
		['pager__cur', 'class="pager__next"', 'class="pager__prev"', 'class="pager__gap"', 'class=""'],
		$l
	), $links);
	echo '<nav class="pager" aria-label="' . esc_attr($label) . '">' . implode("\n", $links) . '</nav>';
}

// ——— Очистка контента старых статей (то же, что в генераторе макетов) ———
function pr_clean_content(string $html): string {
	$html = preg_replace('/<h3[^>]*>\s*Ключевые слова по теме\s*<\/h3>\s*<p[^>]*>[\s\S]*?<\/p>/u', '', $html);
	$html = preg_replace('/<img(?![^>]*\bsrc="[^"]*\.(?:jpe?g|png|webp|gif|avif|svg)(?:\?[^"]*)?")[^>]*>/i', '', $html);
	$html = preg_replace('/ class="[^"]*eplus[^"]*"/', '', $html);
	$html = preg_replace('/<div style="height:[^"]*"[^>]*><\/div>/', '', $html);
	$html = preg_replace('/<\/ul>\s*<ul[^>]*>/', '', $html);
	$html = preg_replace('/<p>\s*<\/p>/', '', $html);
	$html = preg_replace('/<h2([^>]*)>\s*<strong>([\s\S]*?)<\/strong>\s*<\/h2>/u', '<h2$1>$2</h2>', $html);
	$html = preg_replace('/<table/', '<div class="table-wrap" tabindex="0" role="region" aria-label="Таблица"><table', $html);
	$html = str_replace('</table>', '</table></div>', $html);
	return $html;
}

// Оглавление по H2: проставляет якоря, возвращает [html, [[id, текст], …]]
function pr_toc(string $html, string $prefix = 'r'): array {
	$toc = []; $n = 0;
	$html = preg_replace_callback('/<h2([^>]*)>(.*?)<\/h2>/su', function ($m) use (&$toc, &$n, $prefix) {
		$id = $prefix . (++$n);
		$toc[] = [$id, wp_strip_all_tags($m[2])];
		$attrs = preg_replace('/\sid="[^"]*"/', '', $m[1]);
		return '<h2 id="' . $id . '"' . $attrs . '>' . $m[2] . '</h2>';
	}, $html);
	return [$html, $toc];
}
