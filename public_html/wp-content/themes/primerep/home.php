<?php
// Блог (/blog/ и /blog/page/N/).
pr_body_class('page--blog');
$paged = max(1, (int) get_query_var('paged'));
get_header();
?>

	<section class="hero room page-hero page-hero--short" id="top">
		<div class="wrap hero__inner">
			<?php pr_crumbs($paged > 1
				? [['Главная', home_url('/')], ['Блог', pr_blog_url()], ['Страница ' . $paged, '']]
				: [['Главная', home_url('/')], ['Блог', pr_blog_url()]]); ?>
			<div class="blog-head">
				<div>
					<h1 class="hero__title"><span>Блог</span> <span>об&nbsp;удалении</span> <span>информации</span></h1>
					<p class="hero__lead">Инструкции и разборы: как законно убрать статьи, отзывы, фото и личные данные из интернета и поиска.</p>
				</div>
				<?php pr_search_form('', 'blog-q'); ?>
			</div>
			<?php pr_cat_chips(); ?>
		</div>
	</section>

	<section class="paper sec sec--blog">
		<div class="wrap">
			<h2 class="sr-only"><?= $paged > 1 ? 'Статьи, страница ' . $paged : 'Свежие статьи' ?></h2>
			<?php
			$posts = $GLOBALS['wp_query']->posts;
			if ($posts) {
				pr_post_card($posts[0], ['big' => true, 'lazy' => false]);
				echo '<div class="post-grid">';
				foreach (array_slice($posts, 1, 5) as $p) pr_post_card($p);
				get_template_part('parts/post-cta', null, ['kicker' => 'Не хотите разбираться сами?', 'title' => 'Удалим за вас: бесплатный аудит за&nbsp;15&nbsp;минут', 'text' => 'Пришлите ссылки: проверим, что удаляется законно, назовём срок и стоимость. Оплата после результата.']);
				foreach (array_slice($posts, 6) as $p) pr_post_card($p);
				echo '</div>';
			}
			pr_pager('Страницы блога');
			?>
		</div>
	</section>

	<section class="paper paper--deep sec sec--tight">
		<div class="wrap">
			<div class="split split--quiet">
				<h2 class="h2 h2--quiet">Услуги</h2>
				<a class="textlink" href="<?= esc_url(home_url('/services/')) ?>">Все услуги и цены</a>
			</div>
			<?php pr_svc_mini(pr_services()); ?>
		</div>
	</section>

<?php get_footer();
