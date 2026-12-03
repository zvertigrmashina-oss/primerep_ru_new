<?php
// Шапка. На главной «О нас» и «Контакты» — якоря, на остальных страницах — ссылки на главную.
$home = is_front_page() ? '' : home_url('/');
$tg = pr_tg();
$person = pr_common()['tg_person'] ?: 'https://t.me/Prime_rep'; // личный контакт: подвал и меню
$stage = !empty($GLOBALS['pr_stage']); // 3D-сцена — только в шаблонах с «комнатами»
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo('charset'); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip" href="#main">Перейти к содержимому</a>
<?php if ($stage) : ?><div class="stage" id="stage" aria-hidden="true"></div><?php endif; ?>

<header class="site-head">
	<div class="wrap site-head__row">
		<a class="logo" href="<?= esc_url(home_url('/')) ?>" aria-label="Primerep — на главную">PRIMEREP</a>
		<nav class="nav" aria-label="Основное меню">
			<a href="<?= esc_url(home_url('/services/')) ?>">Услуги</a>
			<a href="<?= esc_url(home_url('/category/cases/')) ?>">Кейсы</a>
			<a href="<?= esc_url(pr_blog_url()) ?>">Блог</a>
			<a href="<?= esc_url($home) ?>#about">О нас</a>
			<a href="<?= esc_url($home) ?>#contact">Контакты</a>
		</nav>
		<button class="head-search" type="button" popovertarget="search" aria-controls="search" aria-expanded="false" aria-label="Поиск по сайту" title="Поиск (/)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg></button>
		<a class="head-tg" href="<?= esc_url($tg) ?>" rel="noopener" aria-label="Написать в Telegram" title="Telegram"><?= PR_TG_ICON ?></a>
		<button class="menu-btn" type="button" popovertarget="menu" aria-controls="menu" aria-expanded="false"><span class="sr-only">Меню</span><i aria-hidden="true"></i><i aria-hidden="true"></i></button>
	</div>
	<div class="drawer drawer--search" id="search" popover>
		<?php pr_site_search('q-head', 'шапка'); ?>
	</div>
	<div class="drawer menu" id="menu" popover>
		<?php pr_site_search('q-menu', 'меню'); ?>
		<div class="menu__body">
			<nav class="menu__nav" aria-label="Меню">
				<div class="menu__group" style="--i:0">
					<a class="menu__link" href="<?= esc_url(home_url('/services/')) ?>">Услуги</a>
					<ul class="menu__sub">
						<?php foreach (pr_services() as $s) : ?>
						<li><a href="<?= esc_url($s['url']) ?>"><span><?= esc_html(pr_service_short($s['name'])) ?></span><span class="num"><?= esc_html($s['price']) ?></span></a></li>
						<?php endforeach; ?>
					</ul>
				</div>
				<a class="menu__link" href="<?= esc_url(home_url('/category/cases/')) ?>" style="--i:1">Кейсы</a>
				<a class="menu__link" href="<?= esc_url(pr_blog_url()) ?>" style="--i:2">Блог</a>
				<a class="menu__link" href="<?= esc_url($home) ?>#about" style="--i:3">О нас</a>
				<a class="menu__link" href="<?= esc_url($home) ?>#contact" style="--i:4">Контакты</a>
			</nav>
			<div class="menu__cta" style="--i:5">
				<a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
				<a class="btn btn--line" href="<?= esc_url($person) ?>" rel="noopener">Написать в Telegram</a>
			</div>
			<p class="menu__note" style="--i:6"><a href="<?= esc_url($person) ?>" rel="noopener">Telegram <?= esc_html('@' . basename(untrailingslashit($person))) ?></a><span>NDA с первого дня</span></p>
		</div>
	</div>
</header>

<main id="main">
