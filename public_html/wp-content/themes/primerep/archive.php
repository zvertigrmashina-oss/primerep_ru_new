<?php
// Рубрика или метка блога. Рубрика «Кейсы» — отдельный вид (parts/cases-list.php).
if (is_category('cases')) { get_template_part('parts/cases-list'); return; }

pr_body_class('page--blog');
$term = get_queried_object();
$paged = max(1, (int) get_query_var('paged'));
$count = (int) ($term->count ?? 0);
$desc = wp_strip_all_tags(term_description($term) ?: '');
$search_topics = $term && $term->slug === 'poiskovaya-vydacha';
$svc = $search_topics ? array_slice(pr_services(), 0, 2) : array_values(array_filter([pr_service('sites')]));
$crumbs = [['Главная', home_url('/')], ['Блог', pr_blog_url()], [$term->name ?? '', get_term_link($term)]];
if ($paged > 1) $crumbs[] = ['Страница ' . $paged, ''];
get_header();
?>

	<section class="hero room page-hero page-hero--short" id="top">
		<div class="wrap hero__inner">
			<?php pr_crumbs($crumbs); ?>
			<div class="blog-head">
				<div>
					<h1 class="hero__title"><span><?= esc_html($term->name ?? '') ?></span></h1>
					<?php if ($desc) : ?><p class="hero__lead"><?= esc_html($desc) ?></p><?php endif; ?>
					<p class="hero__count"><span class="num"><?= $count ?></span> <?= pr_plural($count, 'статья', 'статьи', 'статей') ?> <?= is_tag() ? 'по теме' : 'в рубрике' ?></p>
				</div>
				<?php pr_search_form(); ?>
			</div>
			<?php pr_cat_chips(is_category() ? $term->term_id : null); ?>
		</div>
	</section>

	<section class="paper sec sec--blog">
		<div class="wrap">
			<h2 class="sr-only">Статьи</h2>
			<div class="post-grid">
				<?php
				$posts = $GLOBALS['wp_query']->posts;
				foreach (array_slice($posts, 0, 5) as $p) pr_post_card($p);
				$prices = array_map(fn($s) => preg_replace('/^Удаление (?:ссылки )?из (\S+).*$/u', '$1', $s['name']) . ' — ' . $s['price'] . ($s['key'] === 'yandex' ? ' за ссылку' : ''), $svc);
				get_template_part('parts/post-cta', null, $search_topics
					? ['kicker' => 'Сделаем за вас', 'title' => 'Удалим ссылку из выдачи без риска', 'text' => implode(', ', $prices) . '. Оплата после деиндексации, гарантия в договоре.']
					: ['kicker' => 'Сделаем за вас', 'title' => 'Удалим материал без огласки', 'text' => 'Пришлите ссылки: проверим, что удаляется законно, назовём срок и стоимость. Оплата после результата.']);
				foreach (array_slice($posts, 5) as $p) pr_post_card($p);
				?>
			</div>
			<?php pr_pager('Страницы рубрики'); ?>
		</div>
	</section>

	<?php if ($svc) : ?>
	<section class="paper paper--deep sec sec--tight">
		<div class="wrap">
			<div class="split split--quiet">
				<h2 class="h2 h2--quiet">Услуги по теме</h2>
				<a class="textlink" href="<?= esc_url(home_url('/services/')) ?>">Все услуги и цены</a>
			</div>
			<?php pr_svc_mini($svc); ?>
		</div>
	</section>
	<?php endif; ?>

<?php get_footer();
