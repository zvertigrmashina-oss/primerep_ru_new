<?php
// Новые description в AIOSEO (2026-12-03): страница «Удаление информации с сайтов».
// Запуск: wp eval-file docker/meta-update.php
// Прежний текст печатается при запуске — для отката.

$pages = [
	'udalenie-informaczii-s-razlichnyh-sajtov' => 'Удалим статью в СМИ, негативный отзыв, пост или компромат с сайта законно. От 100 000 ₽ за материал, срок от 10 дней. Оплата после удаления, гарантия.',
];

global $wpdb;
foreach ($pages as $slug => $desc) {
	$page = get_page_by_path("services/$slug") ?: get_page_by_path($slug);
	if (!$page) { WP_CLI::warning("Нет страницы $slug"); continue; }
	$old = $wpdb->get_var($wpdb->prepare("SELECT description FROM {$wpdb->prefix}aioseo_posts WHERE post_id = %d", $page->ID));
	WP_CLI::log("{$page->ID} было: $old");
	$wpdb->update($wpdb->prefix . 'aioseo_posts', ['description' => $desc, 'og_description' => $desc, 'twitter_description' => $desc], ['post_id' => $page->ID]);
	WP_CLI::success("{$page->ID} $slug: $desc");
}
