<?php
// Результаты поиска по блогу.
pr_body_class('page--search');
$q = get_search_query(false);
$found = (int) $GLOBALS['wp_query']->found_posts;
// подсветка: корни слов запроса
$roots = array_filter(array_map(fn($w) => mb_substr($w, 0, max(4, mb_strlen($w) - 2)), preg_split('/\s+/u', trim($q))), 'strlen');
$mark = function (string $t) use ($roots): string {
	$t = esc_html($t);
	foreach ($roots as $w) $t = preg_replace('/(' . preg_quote(esc_html($w), '/') . '[а-яё]*)/iu', '<mark class="q">$1</mark>', $t);
	return $t;
};
$tags = get_tags(['orderby' => 'count', 'order' => 'DESC', 'number' => 12]);
get_header();
?>

	<section class="hero room page-hero page-hero--short" id="top">
		<div class="wrap hero__inner">
			<?php pr_crumbs([['Главная', home_url('/')], ['Поиск', '']]); ?>
			<div class="blog-head">
				<div>
					<h1 class="hero__title"><span>Поиск:</span> <span>«<?= esc_html($q) ?>»</span></h1>
					<p class="hero__count"><?= $found ? pr_plural($found, 'Найден', 'Найдено', 'Найдено') . ' <span class="num">' . $found . '</span> ' . pr_plural($found, 'материал', 'материала', 'материалов') : 'Ничего не нашлось — попробуйте другое слово или посмотрите частые темы' ?></p>
				</div>
				<?php pr_search_form($q, 'q-r'); ?>
			</div>
		</div>
	</section>

	<section class="paper sec sec--blog">
		<div class="wrap results-wrap">
			<ol class="results">
				<?php foreach ($GLOBALS['wp_query']->posts as $p) : $cat = pr_primary_cat($p); ?>
				<li>
					<a href="<?= esc_url(get_permalink($p)) ?>">
						<span class="post-card__meta"><?php if ($cat) : ?><span class="chip"><?= esc_html($cat->name) ?></span><?php endif; ?><time datetime="<?= esc_attr(get_the_date('Y-m-d', $p)) ?>"><?= esc_html(get_the_date('j F Y', $p)) ?></time><span><?= esc_html(pr_minutes($p)) ?></span></span>
						<span class="results__t"><?= $mark(get_the_title($p)) ?></span>
						<span class="results__x"><?= $mark(pr_excerpt($p)) ?></span>
					</a>
				</li>
				<?php endforeach; ?>
			</ol>
			<aside class="results-side">
				<div class="post-cta">
					<p class="kicker">Не нашли ответ?</p>
					<p class="post-cta__t">Спросите специалиста</p>
					<p>Ответим в Telegram в течение 5 минут или разберём ситуацию на бесплатном аудите.</p>
					<a class="btn btn--solid" href="<?= esc_url(home_url('/') . '#contact') ?>" data-lead-open>Оставить заявку</a>
				</div>
				<?php if ($tags) : ?>
				<p class="results-side__h">Частые темы</p>
				<div class="tags"><?php foreach ($tags as $t) printf('<a class="chip" href="%s">%s</a>', esc_url(get_tag_link($t)), esc_html($t->name)); ?></div>
				<?php endif; ?>
			</aside>
			<?php pr_pager('Страницы результатов'); ?>
		</div>
	</section>

<?php get_footer();
