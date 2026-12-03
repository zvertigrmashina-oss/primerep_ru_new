<?php
// Файлы для AI-агентов и ассистентов (стандарт llmstxt.org), собираются из тех же данных, что и страницы:
//   /llms.txt       — кратко: кто мы, услуги с ценами, условия, ключевые страницы, контакты
//   /llms-full.txt  — подробно: тексты услуг, вопросы и ответы, кейсы, все статьи блога
// Обычный Markdown, без скриптов. Поисковикам как страница не нужен — X-Robots-Tag: noindex.
defined('ABSPATH') || exit;

// Текст из полей → простой текст для Markdown: без тегов, ==выделений== и неразрывных пробелов
function pr_llms_text(?string $s): string {
	$s = preg_replace('/==(.+?)==/su', '$1', (string) $s);
	$s = preg_replace('/\s*<a href="#[^"]*">[^<]*<\/a>[^.]*\./u', '', $s); // «Основания — выше на странице»: вне страницы смысла нет
	$s = str_replace(['&nbsp;', "\u{00A0}"], ' ', $s);
	$s = html_entity_decode(wp_strip_all_tags($s), ENT_QUOTES | ENT_HTML5, 'UTF-8');
	return trim(preg_replace('/[ \t]*\n[ \t]*|\s{2,}/u', ' ', $s));
}

function pr_llms_build(bool $full): string {
	$home = home_url('/');
	$h = pr_fields('home', (int) get_option('page_on_front'));
	$c = pr_common();
	$tg = $c['tg_person'] ?: 'https://t.me/Prime_rep';
	$t = fn($s) => pr_llms_text($s);
	$L = [];

	$L[] = '# Primerep';
	$L[] = '';
	$L[] = '> Primerep — агентство по управлению репутацией в интернете (Россия, работаем с 2019 года). Законно удаляем негатив, компромат и личные данные: деиндексируем ссылки в Яндексе и Google, удаляем статьи, отзывы, посты, фото и видео с сайтов. Работаем без предоплаты — оплата только после результата, с первого дня действует NDA, к авторам публикаций не обращаемся.';
	$L[] = '';
	$L[] = 'Бесплатный первичный аудит: пришлите ссылки — за 15 минут скажем, что удаляется законно, за какой срок и сколько это стоит. Язык сайта и работы — русский.';
	$L[] = '';

	$L[] = '## Услуги и цены';
	$L[] = '';
	foreach (pr_services() as $s) {
		$price = $t(($s['price'] ?? '') . ' ' . ($s['price_unit'] ?? ''));
		$L[] = "- [{$t($s['name'])}]({$s['url']}): {$price}. {$t($s['lead'] ?? '')}";
	}
	$L[] = "- [Все услуги и сравнение]({$home}services/)";
	$L[] = '';

	$L[] = '## Условия';
	$L[] = '';
	$L[] = '- Без предоплаты: полный расчёт после удаления или деиндексации. Если удалить не получилось — клиент ничего не платит.';
	$L[] = '- Срок: от 10 дней, точный срок называем после аудита и фиксируем в договоре.';
	$L[] = '- Гарантия: если удалённая ссылка вернётся в выдачу — уберём повторно бесплатно.';
	$L[] = '- Конфиденциальность: NDA с первого дня, к авторам публикаций не обращаемся.';
	$L[] = '- Только законные методы: обращения к площадкам и поисковым системам, право на забвение, защита чести и персональных данных; без взломов, ботов и накруток.';
	$L[] = '';

	$L[] = '## Как мы работаем';
	$L[] = '';
	foreach (array_values($c['steps'] ?? []) as $i => $st) $L[] = ($i + 1) . ". {$t($st['title'])}: {$t($st['text'])}";
	$L[] = '';

	$L[] = '## Кейсы';
	$L[] = '';
	foreach ($c['cases'] ?? [] as $k) $L[] = "- [{$t($k['title'])}](" . home_url($k['url']) . "): {$t($k['was'])} Результат: {$t($k['now'])}";
	$L[] = '';

	$L[] = '## Частые вопросы';
	$L[] = '';
	foreach ($c['faq'] ?? [] as $f) $L[] = $full ? "### {$t($f['q'])}\n\n{$t($f['a'])}\n" : "- {$t($f['q'])} {$t($f['a'])}";
	$L[] = '';

	if ($full) {
		foreach (pr_services() as $s) {
			$L[] = "## {$t($s['name'])}";
			$L[] = '';
			$L[] = "Адрес: {$s['url']}";
			$L[] = 'Цена: ' . $t(($s['price'] ?? '') . ' ' . ($s['price_unit'] ?? '')) . ($s['price_note'] ?? '' ? ' (' . $t($s['price_note']) . ')' : '');
			$L[] = '';
			$L[] = $t($s['lead'] ?? '');
			if (!empty($s['offer'])) { $L[] = ''; $L[] = $t($s['offer']); }
			if (!empty($s['can'])) {
				$L[] = ''; $L[] = '### ' . $t($s['can_title'] ?? 'Что можно удалить'); $L[] = '';
				foreach ($s['can'] as $x) $L[] = "- {$t($x['title'])}: {$t($x['text'])}";
			}
			if (!empty($s['terms'])) {
				$L[] = ''; $L[] = '### ' . $t($s['terms_title'] ?? 'Условия'); $L[] = '';
				foreach ($s['terms'] as $x) $L[] = "- {$t($x['title'])}: {$t($x['text'])}";
			}
			if (!empty($s['grounds'])) {
				$L[] = ''; $L[] = '### ' . $t($s['grounds_title'] ?? 'Законные основания'); $L[] = '';
				foreach ($s['grounds'] as $x) $L[] = "- {$t($x['b'])} ({$t($x['law'])}): {$t($x['s'])}";
			}
			if (!empty($s['faq'])) {
				$L[] = ''; $L[] = '### Вопросы об услуге'; $L[] = '';
				foreach ($s['faq'] as $f) $L[] = "- {$t($f['q'])} {$t($f['a'])}";
			}
			$L[] = '';
		}
	}

	$L[] = '## Блог';
	$L[] = '';
	$L[] = "Инструкции по удалению информации из интернета и поиска: [все статьи](" . pr_blog_url() . "), поиск по сайту — {$home}?s=запрос";
	$L[] = '';
	if ($full) {
		$cases_cat = get_category_by_slug('cases');
		$posts = get_posts(['post_type' => 'post', 'post_status' => 'publish', 'numberposts' => -1, 'orderby' => 'date', 'order' => 'DESC',
			'category__not_in' => $cases_cat ? [$cases_cat->term_id] : []]);
		foreach ($posts as $p) $L[] = '- [' . $t(get_the_title($p)) . '](' . get_permalink($p) . ')';
	} else {
		// самые читаемые темы — по поисковому трафику (Search Console, 2026)
		foreach (['reabilitacziya-voditelyastrahovye-sluchaigibdd', 'vylozheno-v-internet-video-bez-soglasiya', 'kak-udalit-staryj-kanal-na-yutub',
			'kak-udalit-informacziyu-iz-yandeksa', 'kak-udalit-chuzhoe-video', 'slitye-intim-fotografii', 'kak_udalit_compromat',
			'zachita_chesti_i_dostoinstva_obrazetc_pretenzii'] as $slug) {
			$p = get_page_by_path($slug, OBJECT, 'post');
			if ($p && $p->post_status === 'publish') $L[] = '- [' . $t(get_the_title($p)) . '](' . get_permalink($p) . ')';
		}
	}
	$L[] = '';

	$L[] = '## Контакты';
	$L[] = '';
	$L[] = "- Telegram: {$tg}";
	$L[] = '- E-mail: ' . pr_email();
	$L[] = "- Заявка на сайте: {$home}#contact";
	$L[] = '';
	$L[] = '## Документы';
	$L[] = '';
	$L[] = "- [Политика обработки персональных данных]({$home}politics/)";
	$L[] = "- [Пользовательское соглашение]({$home}agreement/)";
	if (!$full) { $L[] = ''; $L[] = '## Optional'; $L[] = ''; $L[] = "- [Подробная версия: тексты услуг, ответы на вопросы и список всех статей]({$home}llms-full.txt)"; }
	return implode("\n", $L) . "\n";
}

// Отдаём до разбора запроса WordPress: своих страниц у этих адресов нет
add_action('parse_request', function () {
	$path = trim((string) wp_parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH), '/');
	if ($path !== 'llms.txt' && $path !== 'llms-full.txt') return;
	$full = $path === 'llms-full.txt';
	$key = 'pr_llms_' . ($full ? 'full' : 'short');
	$body = get_transient($key);
	if (!$body) { $body = pr_llms_build($full); set_transient($key, $body, 6 * HOUR_IN_SECONDS); }
	status_header(200);
	header('Content-Type: text/markdown; charset=utf-8');
	header('X-Robots-Tag: noindex');
	header('Cache-Control: public, max-age=3600');
	echo $body;
	exit;
}, 0);

// Новые и изменённые записи и поля — пересобрать
foreach (['save_post', 'deleted_post', 'update_option_pr_common'] as $hook) {
	add_action($hook, function () { delete_transient('pr_llms_full'); delete_transient('pr_llms_short'); });
}
