<?php
/**
 * Template Name: Страница услуги
 * Тексты — поля страницы (блок «Содержимое: Страница услуги»), общие блоки — Primerep → Общие блоки.
 */
$s = pr_fields('service', get_queried_object_id());
$c = pr_common();
$GLOBALS['pr_stage'] = true;
$GLOBALS['pr_has_contact'] = true;
pr_body_class('page--service');
$self = get_queried_object_id();
$others = array_filter(pr_services(), fn($o) => $o['id'] !== $self);
$related = array_values(array_filter(array_map('get_post', pr_ids($s['related'] ?? '')), fn($p) => $p && $p->post_status === 'publish'));
get_header();
?>

	<!-- Первый экран: голова справа, цена сразу -->
	<section class="hero room page-hero" data-room="page" id="top">
		<div class="wrap hero__inner">
			<?php pr_crumbs([['Главная', home_url('/')], ['Услуги', home_url('/services/')], [wp_strip_all_tags($s['name']), get_permalink()]]); ?>
			<h1 class="hero__title"><?= pr_title_lines($s['h1']) ?></h1>
			<p class="hero__lead"><?= pr_rich($s['lead']) ?></p>
			<?php pr_facts($s['facts']); ?>
			<?php pr_hero_actions(); ?>
		</div>
	</section>

	<!-- Когда стоит обратиться -->
	<section class="paper sec">
		<div class="wrap">
			<h2 class="h2"><?= pr_rich($s['when_title']) ?></h2>
			<ol class="when">
				<?php foreach ($s['when'] as $i => $w) : ?>
				<li><span class="when__n num">0<?= $i + 1 ?></span><h3 class="h3"><?= pr_html($w['title']) ?></h3><p><?= pr_rich($w['text']) ?></p></li>
				<?php endforeach; ?>
			</ol>
			<div class="nudge">
				<p class="nudge__t">Узнайте точный ответ по&nbsp;вашей ситуации за&nbsp;15&nbsp;минут</p>
				<p>Проведём первичный аудит-консультацию бесплатно.</p>
				<a class="btn btn--ink" href="#contact" data-lead-open>Связаться с нами</a>
			</div>
		</div>
	</section>

	<!-- Стоимость и условия -->
	<section class="paper paper--deep sec" id="price">
		<div class="wrap price-grid">
			<div class="price-card">
				<p class="kicker">Стоимость</p>
				<p class="price-card__num num"><?= pr_html($s['price']) ?></p>
				<p class="price-card__unit"><?= pr_html($s['price_unit']) ?> · <?= pr_html($s['price_note']) ?></p>
				<?php if (!empty($s['price_depends'])) : ?><p class="price-card__note"><?= pr_rich($s['price_depends']) ?></p><?php endif; ?>
				<a class="btn btn--ink" href="#contact" data-lead-open>Оставить заявку</a>
			</div>
			<div>
				<h2 class="h2"><?= pr_rich($s['terms_title']) ?></h2>
				<p class="lede"><strong>Что мы предлагаем:</strong> <?= pr_rich($s['offer']) ?></p>
				<dl class="terms">
					<?php foreach ($s['terms'] as $t) : ?><div><dt><h3 class="h3"><?= pr_html($t['title']) ?></h3></dt><dd><?= pr_rich($t['text']) ?></dd></div><?php endforeach; ?>
				</dl>
			</div>
		</div>
	</section>

	<!-- Что можно удалить -->
	<section class="paper sec">
		<div class="wrap">
			<div class="split">
				<h2 class="h2"><?= pr_rich($s['can_title']) ?></h2>
				<p class="lede">Работаем со всеми типами материалов. Если не нашли свой случай — опишите его на бесплатном аудите.</p>
			</div>
			<ul class="can">
				<?php foreach ($s['can'] as $i => $it) : ?>
				<li><span class="can__n"><?= PR_ROMAN[$i] ?? $i + 1 ?></span><div><h3 class="h3"><?= pr_html($it['title']) ?></h3><p><?= pr_rich($it['text']) ?></p><?php if (!empty($it['link_url'])) : ?><a class="can__read" href="<?= esc_url(home_url($it['link_url'])) ?>"><?= esc_html($it['link_title'] ?: 'Читать в блоге') ?></a><?php endif; ?></div></li>
				<?php endforeach; ?>
			</ul>
		</div>
	</section>

	<!-- Досье: основания и скриншоты -->
	<section class="dossier sec" id="example">
		<div class="wrap">
			<?php pr_exhibit(pr_ids($s['proof'] ?? ''), 'Как выглядит удаленный материал?', pr_fields('home', (int) get_option('page_on_front'))['exhibit_lede']); ?>
			<div class="grounds grounds--wide">
				<h2 class="h3"><?= pr_html($s['grounds_title']) ?></h2>
				<?php pr_grounds($s['grounds']); ?>
			</div>
		</div>
		<?php pr_zoom_dialog(); ?>
	</section>

	<!-- Процесс -->
	<section class="paper sec">
		<div class="wrap">
			<h2 class="h2"><?= pr_rich($s['process_title']) ?></h2>
			<?php pr_steps(); ?>
		</div>
	</section>

	<!-- Кейсы -->
	<section class="paper paper--deep sec">
		<div class="wrap">
			<div class="split split--quiet">
				<h2 class="h2 h2--quiet">Кейсы</h2>
				<a class="textlink" href="<?= esc_url(home_url('/category/cases/')) ?>">Все кейсы</a>
			</div>
			<ul class="cases">
				<?php pr_case_items(pr_ids($s['cases'] ?? '')); ?>
			</ul>
		</div>
	</section>

	<?php pr_reviews(); ?>

	<!-- Вопросы -->
	<section class="paper sec" id="faq">
		<div class="wrap faq-wrap">
			<?php pr_faq_aside(); ?>
			<div class="faq">
				<?php
				foreach ($s['faq'] as $f) pr_faq_item($f['q'], $f['a']);
				foreach (array_slice($c['faq'], 1, 4) as $f) pr_faq_item($f['q'], $f['a']);
				?>
			</div>
		</div>
	</section>

	<?php if ($related) : ?>
	<!-- Полезные материалы: связь услуги с блогом -->
	<section class="paper paper--deep sec">
		<div class="wrap">
			<div class="split split--quiet">
				<h2 class="h2 h2--quiet">Полезные материалы</h2>
				<a class="textlink" href="<?= esc_url(pr_blog_url()) ?>">Все статьи блога</a>
			</div>
			<div class="post-grid">
				<?php foreach (array_slice($related, 0, 3) as $p) pr_post_card($p); ?>
			</div>
			<?php if (count($related) > 3) : ?>
			<ul class="read-more">
				<?php foreach (array_slice($related, 3) as $p) : $cat = pr_primary_cat($p); ?>
				<li><a href="<?= esc_url(get_permalink($p)) ?>"><?= esc_html(get_the_title($p)) ?></a><span><?= esc_html($cat->name ?? '') ?></span></li>
				<?php endforeach; ?>
			</ul>
			<?php endif; ?>
		</div>
	</section>
	<?php endif; ?>

	<!-- Другие услуги -->
	<section class="paper sec sec--tight">
		<div class="wrap">
			<h2 class="h2 h2--quiet">Другие услуги</h2>
			<?php pr_svc_mini($others); ?>
		</div>
	</section>

	<?php pr_final('closing'); ?>

<?php get_footer();
