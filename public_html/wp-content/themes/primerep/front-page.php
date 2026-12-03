<?php
// Главная. Тексты — поля страницы «Главная» и «Общие блоки» (Primerep → Общие блоки).
$h = pr_fields('home', get_queried_object_id());
$GLOBALS['pr_stage'] = true;
$GLOBALS['pr_has_contact'] = true;
pr_body_class('page--home');
get_header();
?>

	<!-- Первый экран -->
	<section class="hero room" data-room="hero" id="top">
		<div class="wrap hero__inner">
			<h1 class="hero__title"><?= pr_title_lines($h['hero_title']) ?></h1>
			<p class="hero__lead"><?= pr_rich($h['hero_lead']) ?></p>
			<?php pr_facts($h['facts']); ?>
			<?php pr_hero_actions(); ?>
		</div>
	</section>

	<!-- Что делаем -->
	<section class="room sec sec--room sec--what" id="what" data-room="what">
		<div class="wrap">
			<div class="room-col room-col--right">
				<h2 class="h2"><?= pr_rich($h['what_title']) ?></h2>
				<div class="columns">
					<?php foreach ($h['what_cols'] as $col) : ?>
					<article>
						<h3 class="h3"><?= pr_html($col['title']) ?></h3>
						<p><?= pr_rich($col['text']) ?></p>
					</article>
					<?php endforeach; ?>
				</div>
				<p class="prose"><?= pr_rich($h['what_prose']) ?></p>
				<ul class="band">
					<?php foreach ($h['what_band'] as $b) : ?><li><?= pr_html($b['text']) ?></li><?php endforeach; ?>
				</ul>
			</div>
		</div>
	</section>

	<!-- Цены -->
	<section class="paper sec sec--tight" id="prices">
		<div class="wrap">
			<h2 class="h2 h2--poster"><?= pr_rich($h['prices_title']) ?></h2>
			<div class="ledger" role="table" aria-label="Цены на услуги">
				<div class="ledger__head" role="row">
					<span role="columnheader">Услуга</span>
					<span role="columnheader">Цена</span>
					<span role="columnheader">Срок</span>
				</div>
				<?php foreach ($h['ledger'] as $r) : ?>
				<div class="ledger__row" role="row">
					<div role="cell" class="ledger__name">
						<h3 class="h3"><a href="<?= esc_url(home_url($r['url'])) ?>"><?= pr_html($r['name']) ?></a></h3>
						<p><?= pr_rich($r['desc']) ?></p>
					</div>
					<div role="cell" class="ledger__price"><span class="num"><?= pr_html($r['price']) ?></span><small><?= pr_html($r['note']) ?></small></div>
					<div role="cell" class="ledger__term" data-label="Срок"><?= pr_html($r['term']) ?></div>
				</div>
				<?php endforeach; ?>
				<p class="ledger__foot"><?= pr_rich($h['ledger_foot']) ?></p>
			</div>
			<div class="audit">
				<p class="audit__title"><?= pr_html($h['audit_title']) ?></p>
				<p><?= pr_rich($h['audit_text']) ?></p>
				<a class="btn btn--ink" href="#contact" data-lead-open>Оставить заявку</a>
			</div>
		</div>
	</section>

	<!-- Досье: доказательства и законные основания -->
	<section class="dossier sec" id="example">
		<div class="wrap">
			<?php pr_exhibit(range(0, count(pr_defaults()['common']['slides']) - 1), $h['exhibit_title'], $h['exhibit_lede']); ?>

			<div class="dossier__split">
				<?php get_template_part('parts/serp'); ?>
				<div class="grounds">
					<h3 class="h3">Законные основания</h3>
					<?php pr_grounds($h['grounds'], true); ?>
				</div>
			</div>
		</div>
		<?php pr_zoom_dialog(); ?>
	</section>

	<!-- Что удаляем: свиток со слухами раскрывается, текст рассыпается -->
	<section class="paper sec sec--index" id="remove">
		<div class="wrap index-wrap">
			<div class="index-main">
				<h2 class="h2"><?= pr_rich($h['remove_title']) ?></h2>
				<p class="lede"><?= pr_rich($h['remove_lede']) ?></p>
				<dl class="index">
					<?php foreach ($h['remove_items'] as $it) : ?><div><dt><?= pr_html($it['dt']) ?></dt><dd><?= pr_html($it['dd']) ?></dd></div><?php endforeach; ?>
				</dl>
			</div>
			<div class="scroll" data-scroll aria-hidden="true"><canvas></canvas></div>
		</div>
	</section>

	<!-- Кому помогаем -->
	<section class="room sec sec--room" data-room="who">
		<div class="wrap">
			<div class="room-col">
				<h2 class="h2"><?= pr_rich($h['who_title']) ?></h2>
				<p class="lede"><?= pr_rich($h['who_lede']) ?></p>
				<p class="vow"><?= pr_rich($h['who_vow']) ?></p>
				<dl class="who">
					<?php foreach ($h['who_items'] as $it) : ?><div><dt><?= pr_html($it['dt']) ?></dt><dd><?= pr_html($it['dd']) ?></dd></div><?php endforeach; ?>
				</dl>
			</div>
		</div>
	</section>

	<?php pr_reviews(); ?>

	<!-- Процесс -->
	<section class="room sec sec--room sec--process" id="process" data-room="process">
		<div class="wrap">
			<div class="room-col room-col--right">
				<h2 class="h2"><?= pr_rich($h['process_title']) ?></h2>
				<?php pr_steps(); ?>
			</div>
		</div>
	</section>

	<!-- Кейсы -->
	<section class="paper sec" id="cases">
		<div class="wrap">
			<h2 class="h2 h2--quiet">Кейсы</h2>
			<ul class="cases">
				<?php pr_case_items(array_keys(pr_common()['cases'])); ?>
			</ul>
		</div>
	</section>

	<!-- Вопросы -->
	<section class="paper sec sec--faq" id="faq">
		<img class="faq-ruins" src="<?= esc_url(pr_img('ruins.webp')) ?>" alt="" width="886" height="1100" loading="lazy">
		<div class="wrap faq-wrap">
			<?php pr_faq_aside(); ?>
			<div class="faq">
				<?php foreach (pr_common()['faq'] as $f) pr_faq_item($f['q'], $f['a']); ?>
			</div>
		</div>
	</section>

	<!-- О нас -->
	<section class="about-sec" id="about">
		<div class="about-grid">
			<figure class="about__photo">
				<img src="<?= esc_url(pr_img('about-archive.webp')) ?>" alt="Тёмный архив: стеллажи с папками, узкая полоса света из приоткрытой двери" width="1031" height="1280" loading="lazy">
				<figcaption>Каждое дело — под&nbsp;NDA с&nbsp;первого дня</figcaption>
			</figure>
			<div class="about__body">
				<p class="kicker">О нас</p>
				<h2 class="h2"><?= pr_rich($h['about_title']) ?></h2>
				<p class="lede"><?= pr_rich($h['about_lede']) ?></p>
				<dl class="stats">
					<div><dt>клиентов за последние 5&nbsp;лет</dt><dd><span class="num" data-count="1350">1350</span></dd></div>
					<div><dt>задач решаем без&nbsp;суда</dt><dd><span class="num" data-count="85">85</span>%</dd></div>
					<div class="stats__wide"><dt>гарантия на удаление контента</dt><dd><span class="stats__inf">∞</span><small>пожизненная</small></dd></div>
				</dl>
				<p class="platforms"><span>Площадки</span><?= pr_html($h['about_platforms']) ?></p>
				<div class="also">
					<p class="also__title">Помимо удаления</p>
					<ol>
						<?php foreach ($h['about_also'] as $a) : ?><li><?= pr_html($a['text']) ?></li><?php endforeach; ?>
					</ol>
				</div>
			</div>
		</div>
	</section>

	<?php pr_final('final'); ?>

<?php get_footer();
