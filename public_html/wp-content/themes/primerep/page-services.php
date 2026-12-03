<?php
// Раздел «Услуги» (/services/). Тексты — поля страницы, карточки — со страниц услуг.
$h = pr_fields('hub', get_queried_object_id());
$c = pr_common();
$services = pr_services();
$GLOBALS['pr_stage'] = true;
$GLOBALS['pr_has_contact'] = true;
pr_body_class('page--hub');
get_header();
?>

	<section class="hero room page-hero" data-room="page" id="top">
		<div class="wrap hero__inner">
			<?php pr_crumbs([['Главная', home_url('/')], ['Услуги', get_permalink()]]); ?>
			<h1 class="hero__title"><?= pr_title_lines($h['hero_title']) ?></h1>
			<p class="hero__lead"><?= pr_rich($h['hero_lead']) ?></p>
			<?php pr_facts($h['facts']); ?>
			<?php pr_hero_actions(); ?>
		</div>
	</section>

	<!-- Услуги и цены -->
	<section class="paper sec" id="prices">
		<div class="wrap">
			<div class="split">
				<h2 class="h2"><?= pr_rich($h['cards_title']) ?></h2>
				<p class="lede"><?= pr_rich($h['cards_lede']) ?></p>
			</div>
			<ol class="svc-cards">
				<?php foreach ($services as $i => $s) : ?>
				<li class="svc-card">
					<span class="svc-card__n"><?= PR_ROMAN[$i] ?? $i + 1 ?></span>
					<h3 class="svc-card__name"><a href="<?= esc_url($s['url']) ?>"><?= esc_html($s['name']) ?></a></h3>
					<p class="svc-card__price"><span class="num"><?= pr_html($s['price']) ?></span><small><?= pr_html($s['price_unit']) ?> · <?= pr_html($s['price_note']) ?></small></p>
					<ul><?php foreach ($s['bullets'] ?? [] as $b) echo '<li>' . pr_html($b['text']) . '</li>'; ?></ul>
					<span class="svc-card__go">Условия и цена <?= PR_ARROW ?></span>
				</li>
				<?php endforeach; ?>
			</ol>
		</div>
	</section>

	<!-- Сравнение -->
	<section class="paper paper--deep sec">
		<div class="wrap">
			<h2 class="h2">Сравнение услуг</h2>
			<div class="compare-wrap" tabindex="0" role="region" aria-label="Таблица сравнения услуг">
				<table class="compare">
					<thead><tr><th scope="col"><span class="sr-only">Параметр</span></th><?php foreach (array_slice($services, 0, 3) as $s) : ?><th scope="col"><a href="<?= esc_url($s['url']) ?>"><?= esc_html($s['name']) ?></a></th><?php endforeach; ?></tr></thead>
					<tbody>
						<?php foreach ($h['compare'] as $r) : ?>
						<tr><th scope="row"><?= pr_html($r['param']) ?></th><td><?= pr_html($r['a']) ?></td><td><?= pr_html($r['b']) ?></td><td><?= pr_html($r['c']) ?></td></tr>
						<?php endforeach; ?>
					</tbody>
				</table>
			</div>
		</div>
	</section>

	<!-- Что ещё удаляем -->
	<section class="paper sec">
		<div class="wrap">
			<div class="split">
				<h2 class="h2"><?= pr_rich($h['extra_title']) ?></h2>
				<p class="lede"><?= pr_rich($h['extra_lede']) ?></p>
			</div>
			<ul class="topics">
				<?php foreach ($h['extra'] as $t) : ?>
				<li><a href="<?= esc_url(home_url($t['url'])) ?>"><span class="topics__t"><?= pr_html($t['title']) ?></span><span class="topics__d"><?= pr_html($t['text']) ?></span><?= PR_ARROW ?></a></li>
				<?php endforeach; ?>
			</ul>
		</div>
	</section>

	<!-- Как работаем -->
	<section class="paper paper--deep sec">
		<div class="wrap">
			<h2 class="h2">Как мы работаем</h2>
			<?php pr_steps(); ?>
		</div>
	</section>

	<!-- Почему оплата после результата -->
	<section class="dossier sec">
		<div class="wrap">
			<h2 class="h2"><?= pr_rich($h['vows_title']) ?></h2>
			<ol class="vows">
				<?php foreach ($h['vows'] as $v) : ?><li><span class="vows__k"><?= pr_html($v['k']) ?></span><p><?= pr_rich($v['text']) ?></p></li><?php endforeach; ?>
			</ol>
		</div>
	</section>

	<!-- Кейсы -->
	<section class="paper sec">
		<div class="wrap">
			<div class="split split--quiet">
				<h2 class="h2 h2--quiet">Кейсы</h2>
				<a class="textlink" href="<?= esc_url(home_url('/category/cases/')) ?>">Все кейсы</a>
			</div>
			<ul class="cases">
				<?php pr_case_items([0, 1, 2]); ?>
			</ul>
		</div>
	</section>

	<!-- Вопросы -->
	<section class="paper paper--deep sec" id="faq">
		<div class="wrap faq-wrap">
			<?php pr_faq_aside(); ?>
			<div class="faq">
				<?php foreach ($c['faq'] as $f) {
					// ссылка «выше на странице» ведёт на пример на странице услуги
					$a = str_replace('<a href="#example">Основания и примеры</a> — выше на странице.', 'Основания и примеры — <a href="' . esc_url(($services[0]['url'] ?? home_url('/services/')) . '#example') . '">на странице услуги</a>.', $f['a']);
					pr_faq_item($f['q'], $a);
				} ?>
			</div>
		</div>
	</section>

	<?php pr_final('closing'); ?>

<?php get_footer();
