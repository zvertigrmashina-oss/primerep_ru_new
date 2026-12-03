<?php
// Страница не найдена.
$GLOBALS['pr_stage'] = true;
pr_body_class('page--404');
$tags = get_tags(['orderby' => 'count', 'order' => 'DESC', 'number' => 8]);
get_header();
?>

	<section class="hero room page-hero page-404" data-room="page" id="top">
		<div class="wrap hero__inner">
			<p class="e404" aria-hidden="true">404</p>
			<h1 class="hero__title"><span>Страница</span> <span>не&nbsp;найдена</span></h1>
			<p class="hero__lead">Похоже, этой страницы больше нет. Иногда исчезновение — хорошая новость, но эту страницу удалили не&nbsp;мы.</p>
			<?php pr_search_form('', 'q-404'); ?>
			<div class="actions">
				<a class="btn btn--solid" href="<?= esc_url(home_url('/')) ?>">На главную</a>
				<a class="btn btn--line" href="<?= esc_url(home_url('/services/')) ?>">Услуги и цены</a>
				<a class="btn btn--line" href="<?= esc_url(pr_blog_url()) ?>">Блог</a>
			</div>
			<?php if ($tags) : ?>
			<nav class="chips" aria-label="Частые темы">
				<?php foreach ($tags as $t) printf('<a class="chip" href="%s">%s</a>', esc_url(get_tag_link($t)), esc_html($t->name)); ?>
			</nav>
			<?php endif; ?>
		</div>
	</section>

<?php get_footer();
