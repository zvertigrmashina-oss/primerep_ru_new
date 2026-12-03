<?php
// Кейс: запись рубрики «Кейсы». Ситуация и результат — из карточки кейса в «Общих блоках».
pr_body_class('page--article page--case');
$post = get_post();
$cases_cat = get_category_by_slug('cases');
$cases_url = $cases_cat ? get_category_link($cases_cat) : home_url('/category/cases/');
$sum = pr_case_by_url(get_permalink());
$svc = pr_service($sum['svc'] ?? 'sites') ?: (pr_services()[0] ?? null);

$content = pr_clean_content(apply_filters('the_content', get_the_content()));
$content = preg_replace('/<p[^>]*><strong>Результат:<\/strong>\s*([\s\S]*?)<\/p>/u', '<div class="result-callout"><p class="kicker">Результат</p><p>$1</p></div>', $content, 1);
$content = preg_replace('/<p[^>]*><strong><a href="[^"]*"[^>]*>Свяжитесь с нами\s*<\/a>([\s\S]*?)<\/strong><\/p>/u', '', $content);
$GLOBALS['pr_post_faq'] = pr_content_faq($content); // для FAQPage в <head>

$others = get_posts(['numberposts' => 3, 'post__not_in' => [$post->ID], 'category_name' => 'cases', 'post_status' => 'publish']);
$all_cases = pr_common()['cases'];
$other_idx = [];
foreach ($others as $o) foreach ($all_cases as $i => $c) if (untrailingslashit($c['url']) === untrailingslashit(wp_make_link_relative(get_permalink($o)))) $other_idx[] = $i;
get_header();
?>
	<div class="read-progress" aria-hidden="true"><i data-read-progress></i></div>
	<section class="hero room page-hero page-hero--short page-hero--article" id="top">
		<div class="wrap hero__inner">
			<?php pr_crumbs([['Главная', home_url('/')], ['Кейсы', $cases_url], [get_the_title(), get_permalink()]]); ?>
			<a class="chip chip--on" href="<?= esc_url($cases_url) ?>">Кейс</a>
			<h1 class="article-title"><?= esc_html(get_the_title()) ?></h1>
			<p class="article-meta"><span>Primerep</span><time datetime="<?= esc_attr(get_the_date('Y-m-d')) ?>"><?= esc_html(get_the_date('j F Y')) ?></time><span>Имена и площадки скрыты по NDA</span></p>
		</div>
	</section>

	<section class="paper article-sec">
		<div class="wrap">
			<?php if (has_post_thumbnail()) : ?><figure class="article-cover"><?php the_post_thumbnail('large', ['sizes' => '(min-width: 1360px) 1280px, 100vw', 'fetchpriority' => 'high', 'loading' => 'eager']); ?></figure><?php endif; ?>
			<?php if ($sum) : ?>
			<div class="case-sum">
				<div class="case-sum__was"><p class="kicker">Ситуация</p><p><?= pr_html($sum['was']) ?></p></div>
				<div class="case-sum__now"><p class="kicker">Результат</p><p><?= pr_html($sum['now']) ?></p></div>
				<?php if ($svc) : ?><a class="case-sum__svc" href="<?= esc_url($svc['url']) ?>"><span class="kicker">Услуга</span><span><?= esc_html($svc['name']) ?></span><span class="num"><?= esc_html($svc['price']) ?></span></a><?php endif; ?>
			</div>
			<?php endif; ?>
			<div class="article-grid article-grid--solo">
				<div></div>
				<article class="prose">
					<?= $content ?>
				</article>
			</div>
		</div>
	</section>

	<?php pr_cta_band('Похожая ситуация?', 'Опишите её, и за 15 минут скажем, что удаляется законно, за какой срок и сколько это стоит. Оплата только после результата.'); ?>

	<?php if ($other_idx) : ?>
	<section class="paper paper--deep sec">
		<div class="wrap">
			<div class="split split--quiet">
				<h2 class="h2 h2--quiet">Другие кейсы</h2>
				<a class="textlink" href="<?= esc_url($cases_url) ?>">Все кейсы</a>
			</div>
			<ul class="cases">
				<?php pr_case_items($other_idx); ?>
			</ul>
		</div>
	</section>
	<?php endif; ?>

<?php get_footer();
