<?php
// Шапка. На главной «О нас» и «Контакты» — якоря, на остальных страницах — ссылки на главную.
$home = is_front_page() ? '' : home_url('/');
$tg = pr_tg();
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
		<a class="head-tg" href="<?= esc_url($tg) ?>" rel="noopener" aria-label="Написать в Telegram" title="Telegram"><?= PR_TG_ICON ?></a>
		<button class="menu-btn" type="button" popovertarget="menu" aria-controls="menu" aria-expanded="false"><span class="sr-only">Меню</span><i aria-hidden="true"></i><i aria-hidden="true"></i></button>
	</div>
	<div class="menu" id="menu" popover>
		<nav aria-label="Меню">
			<a href="<?= esc_url(home_url('/services/')) ?>" style="--i:0">Услуги и цены</a>
			<a href="<?= esc_url(home_url('/category/cases/')) ?>" style="--i:1">Кейсы</a>
			<a href="<?= esc_url(pr_blog_url()) ?>" style="--i:2">Блог</a>
			<a href="<?= esc_url($home) ?>#about" style="--i:3">О нас</a>
		</nav>
		<div class="menu__cta" style="--i:4">
			<a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
			<a class="btn btn--line" href="<?= esc_url($tg) ?>" rel="noopener">Написать в Telegram</a>
		</div>
		<p class="menu__note" style="--i:5"><a href="mailto:<?= esc_attr(pr_email()) ?>"><?= esc_html(pr_email()) ?></a> · NDA с первого дня</p>
	</div>
</header>

<main id="main">
