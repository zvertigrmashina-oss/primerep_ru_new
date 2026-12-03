<?php
// Обновление четырёх кейсов (2026-12-03): новые тексты, обложки и description.
// Запуск: wp eval-file docker/cases-update.php <папка с файлами docker/cases>
// Старые тексты остаются в ревизиях записей и в backups/cases-2026-12-03/.
// Откат обложки: прежний ID миниатюры печатается при запуске.

$dir = rtrim($args[0] ?? (__DIR__ . '/cases'), '/');
if (!is_dir($dir)) { WP_CLI::error("Нет папки $dir"); }

$cases = [
	29 => ['img' => 'udalenie-kompromata-iz-seti.jpg', 'alt' => 'Газеты с компроматом на столе в тёмном кабинете, полоса света из двери',
		'desc' => 'Кейс: за месяц до выборов конкуренты разместили компромат на кандидата на нескольких сайтах. Как мы удалили компромат из интернета законно.'],
	7466 => ['img' => 'udalenie-statej-iz-interneta.jpg', 'alt' => 'Стена с копиями одной статьи, перечёркнутыми в полосе света',
		'desc' => 'Кейс: статью удалили за деньги, а через два месяца её копии вышли на первые места в поиске. Как мы удалили статьи из интернета по закону.'],
	7482 => ['img' => 'udalenie-foto-bez-soglasiya.jpg', 'alt' => 'Фотокарточка изображением вниз и конверт на тёмном столе',
		'desc' => 'Кейс: интимные фото выложили без согласия, сайт отказал в удалении. Как мы удалили фото из интернета по закону и остановили распространение.'],
	7489 => ['img' => 'udalenie-stati-s-zarubezhnogo-sajta.jpg', 'alt' => 'Решение суда с печатью в коридоре серверной, полоса света из двери',
		'desc' => 'Кейс: зарубежный сайт отказался исполнять решение российского суда о клевете. Как мы удалили статью с иностранного сайта и убрали её из поиска.'],
];

// Простой HTML → блоки редактора, чтобы запись открывалась в Гутенберге без «Классического блока»
function pr_cases_blocks(string $html): string {
	preg_match_all('/<(p|h2|h3|ul|ol)\b[^>]*>.*?<\/\1>/su', $html, $m, PREG_SET_ORDER);
	$out = [];
	foreach ($m as [$el, $tag]) {
		switch ($tag) {
			case 'p': $out[] = "<!-- wp:paragraph -->\n$el\n<!-- /wp:paragraph -->"; break;
			case 'h2': $out[] = "<!-- wp:heading -->\n" . str_replace('<h2>', '<h2 class="wp-block-heading">', $el) . "\n<!-- /wp:heading -->"; break;
			case 'h3': $out[] = "<!-- wp:heading {\"level\":3} -->\n" . str_replace('<h3>', '<h3 class="wp-block-heading">', $el) . "\n<!-- /wp:heading -->"; break;
			default:
				$attr = $tag === 'ol' ? ' {"ordered":true}' : '';
				$el = preg_replace('/^<' . $tag . '>/', '<' . $tag . ' class="wp-block-list">', $el);
				$el = preg_replace('/<li>(.*?)<\/li>/su', "<!-- wp:list-item -->\n<li>$1</li>\n<!-- /wp:list-item -->", $el);
				$out[] = "<!-- wp:list$attr -->\n$el\n<!-- /wp:list -->";
		}
	}
	return implode("\n\n", $out);
}

require_once ABSPATH . 'wp-admin/includes/media.php';
require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/image.php';

foreach ($cases as $id => $c) {
	$post = get_post($id);
	if (!$post) { WP_CLI::warning("Нет записи $id"); continue; }
	$html = file_get_contents("$dir/$id.html");
	$r = wp_update_post(['ID' => $id, 'post_content' => pr_cases_blocks($html)], true); // старый текст уйдёт в ревизию
	if (is_wp_error($r)) { WP_CLI::warning("$id: " . $r->get_error_message()); continue; }

	// обложка: загружаем копию файла, чтобы исходник остался в папке
	$tmp = wp_tempnam($c['img']);
	copy("$dir/{$c['img']}", $tmp);
	$att = media_handle_sideload(['name' => $c['img'], 'tmp_name' => $tmp], $id, get_the_title($id));
	if (is_wp_error($att)) { WP_CLI::warning("$id обложка: " . $att->get_error_message()); }
	else {
		$old = get_post_thumbnail_id($id);
		update_post_meta($att, '_wp_attachment_image_alt', $c['alt']);
		set_post_thumbnail($id, $att);
		WP_CLI::log("$id: обложка $att (была $old)");
	}

	// description в AIOSEO; title не трогаем
	global $wpdb;
	$wpdb->update($wpdb->prefix . 'aioseo_posts', ['description' => $c['desc'], 'og_description' => $c['desc'], 'twitter_description' => $c['desc'], 'og_image_url' => null, 'twitter_image_url' => null], ['post_id' => $id]);
	// заголовок во вкладке и в поиске — единый вид для всех кейсов
	$wpdb->update($wpdb->prefix . 'aioseo_posts', ['title' => '#post_title | Успешный кейс Primerep', 'og_title' => get_the_title($id) . ' | Успешный кейс Primerep'], ['post_id' => $id]);
	WP_CLI::success("$id обновлён: " . get_the_title($id));
}
