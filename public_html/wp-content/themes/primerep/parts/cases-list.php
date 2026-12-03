<?php
// Рубрика «Кейсы»: строки кейсов с обложкой, ситуацией и результатом.
pr_body_class('page--cases');
$term = get_queried_object();
$desc = wp_strip_all_tags(term_description($term) ?: '');
get_header();
?>

	<section class="hero room page-hero page-hero--short" id="top">
		<div class="wrap hero__inner">
			<?php pr_crumbs([['Главная', home_url('/')], ['Кейсы', get_term_link($term)]]); ?>
			<h1 class="hero__title"><span>Кейсы</span></h1>
			<?php if ($desc) : ?><p class="hero__lead"><?= esc_html($desc) ?></p><?php endif; ?>
			<ul class="facts">
				<li><b class="num">1350</b> клиентов за последние 5 лет</li>
				<li><b class="num">85%</b> задач решаем без суда</li>
				<li><b>NDA</b> имена и площадки скрыты</li>
			</ul>
		</div>
	</section>

	<section class="paper sec">
		<div class="wrap">
			<h2 class="sr-only">Все кейсы</h2>
			<ol class="case-rows">
				<?php foreach ($GLOBALS['wp_query']->posts as $i => $p) :
					$sum = pr_case_by_url(get_permalink($p)) ?: ['was' => pr_excerpt($p), 'now' => '']; ?>
				<li class="case-row">
					<a href="<?= esc_url(get_permalink($p)) ?>">
						<span class="case-row__img"><?= has_post_thumbnail($p) ? get_the_post_thumbnail($p, 'large', ['alt' => '', 'loading' => 'lazy', 'sizes' => '(min-width: 1021px) 45vw, 100vw']) : '' ?></span>
						<span class="case-row__body">
							<span class="case-row__n">Кейс <?= PR_ROMAN[$i] ?? $i + 1 ?></span>
							<span class="case-row__t"><?= esc_html(get_the_title($p)) ?></span>
							<span class="case-row__was"><b>Ситуация</b><?= pr_html($sum['was']) ?></span>
							<?php if ($sum['now']) : ?><span class="case-row__now"><b>Результат</b><?= pr_html($sum['now']) ?></span><?php endif; ?>
							<span class="cases__go">Читать кейс</span>
						</span>
					</a>
				</li>
				<?php endforeach; ?>
			</ol>
			<?php pr_pager('Страницы кейсов'); ?>
		</div>
	</section>

	<?php pr_reviews(); ?>

	<?php pr_cta_band('Похожая ситуация?', 'Опишите её, и за 15 минут скажем, что удаляется законно, за какой срок и сколько это стоит. Оплата только после результата.'); ?>

<?php get_footer();
