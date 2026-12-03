<?php
// Поля в админке: главная, раздел «Услуги», страницы услуг и «Общие блоки» (отзывы, этапы, вопросы, кейсы, контакты).
// Хранение: мета записи _pr (массив) и опция pr_common. Пустое поле = текст по умолчанию из макета.
defined('ABSPATH') || exit;

const PR_HINT_MARK = 'Выделение синей полосой: ==слово==. Можно <strong>жирный</strong> и <a href="…">ссылку</a>.';

// ——— Схемы полей ———
function pr_schemas(): array {
	$t = fn($l, $h = '') => ['t' => 'text', 'l' => $l, 'h' => $h];
	$a = fn($l, $h = '') => ['t' => 'area', 'l' => $l, 'h' => $h];
	$lines = fn($l) => ['t' => 'lines', 'l' => $l, 'h' => 'Каждая строка заголовка — с новой строки. ' . PR_HINT_MARK];
	$list = fn($l, $cols, $h = '') => ['t' => 'list', 'l' => $l, 'cols' => $cols, 'h' => $h];
	$facts = $list('Факты под заголовком', ['b' => ['Крупно', 'text'], 't' => ['Подпись', 'text']]);
	$faq = $list('Вопросы и ответы', ['q' => ['Вопрос', 'text'], 'a' => ['Ответ', 'area']]);

	return [
		'home' => [
			'Первый экран' => ['hero_title' => $lines('Заголовок H1'), 'hero_lead' => $t('Подзаголовок'), 'facts' => $facts],
			'Что делаем (тёмный блок)' => [
				'what_title' => $t('Заголовок', PR_HINT_MARK),
				'what_cols' => $list('Три колонки', ['title' => ['Заголовок', 'text'], 'text' => ['Текст', 'area']]),
				'what_prose' => $a('Абзац под колонками'),
				'what_band' => $list('Полоса преимуществ', ['text' => ['Текст', 'text']]),
			],
			'Цены' => [
				'prices_title' => $t('Заголовок'),
				'ledger' => $list('Строки таблицы', ['name' => ['Услуга', 'text'], 'url' => ['Ссылка', 'text'], 'desc' => ['Описание', 'area'], 'price' => ['Цена', 'text'], 'note' => ['Под ценой', 'text'], 'term' => ['Срок', 'text']]),
				'ledger_foot' => $a('Строка под таблицей'),
				'audit_title' => $t('Плашка аудита: заголовок'), 'audit_text' => $a('Плашка аудита: текст'),
			],
			'Досье: скриншоты и основания' => [
				'exhibit_title' => $t('Заголовок'), 'exhibit_lede' => $a('Подзаголовок'),
				'grounds' => $list('Законные основания', ['b' => ['Основание', 'text'], 'law' => ['Закон', 'text'], 's' => ['Пояснение', 'text'], 'ex' => ['№ скриншота (с 0)', 'text']], 'Номер скриншота — кнопка «Пример» у основания; пусто — без кнопки.'),
			],
			'Что удаляем (свиток)' => [
				'remove_title' => $t('Заголовок', PR_HINT_MARK), 'remove_lede' => $a('Подзаголовок'),
				'remove_items' => $list('Список', ['dt' => ['Что', 'text'], 'dd' => ['Пояснение', 'text']]),
			],
			'Кому помогаем (тёмный блок)' => [
				'who_title' => $t('Заголовок'), 'who_lede' => $a('Подзаголовок', 'Синее подчёркивание: <mark class="ul">слово</mark>.'),
				'who_vow' => $a('Обещание'), 'who_items' => $list('Список', ['dt' => ['Кому', 'text'], 'dd' => ['Что даём', 'area']]),
			],
			'Процесс' => ['process_title' => $t('Заголовок', 'Этапы — в «Общих блоках».')],
			'О нас' => [
				'about_title' => $t('Заголовок', PR_HINT_MARK), 'about_lede' => $a('Подзаголовок'),
				'about_platforms' => $t('Площадки'), 'about_also' => $list('Помимо удаления', ['text' => ['Пункт', 'text']]),
			],
			'Финальная заявка' => ['final_title' => $t('Заголовок', PR_HINT_MARK), 'final_lede' => $a('Подзаголовок')],
		],
		'hub' => [
			'Первый экран' => ['hero_title' => $lines('Заголовок H1'), 'hero_lead' => $a('Подзаголовок'), 'facts' => $facts],
			'Карточки услуг' => ['cards_title' => $t('Заголовок', 'Цены и пункты карточек берутся со страниц услуг.'), 'cards_lede' => $a('Подзаголовок')],
			'Сравнение' => ['compare' => $list('Строки таблицы', ['param' => ['Параметр', 'text'], 'a' => ['Яндекс', 'text'], 'b' => ['Google', 'text'], 'c' => ['Сайты', 'text']])],
			'Что ещё удаляем' => ['extra_title' => $t('Заголовок'), 'extra_lede' => $a('Подзаголовок'), 'extra' => $list('Темы', ['title' => ['Тема', 'text'], 'text' => ['Описание', 'text'], 'url' => ['Ссылка на статью', 'text']])],
			'Почему оплата после результата' => ['vows_title' => $t('Заголовок'), 'vows' => $list('Пункты', ['k' => ['Ключ', 'text'], 'text' => ['Текст', 'area']])],
		],
		'service' => [
			'Название и цена' => [
				'name' => $t('Короткое название', 'Для меню, карточек и подвала.'),
				'price' => $t('Цена', 'Например «90 000 ₽» или «от 150 000 ₽».'), 'price_unit' => $t('За что'), 'price_note' => $t('Примечание к цене'),
				'price_depends' => $a('От чего зависит цена (необязательно)'),
				'price_min' => $t('Цена числом для поисковиков', 'Только цифры: 90000.'), 'price_exact' => $t('Цена точная? (1 — да, пусто — «от»)'),
				'offer_desc' => $t('Условия оплаты для поисковиков'), 'service_type' => $t('Тип услуги для поисковиков'),
				'bullets' => $list('Пункты в карточке на странице «Услуги»', ['text' => ['Пункт', 'text']]),
			],
			'Первый экран' => ['h1' => $lines('Заголовок H1'), 'lead' => $a('Подзаголовок'), 'facts' => $facts],
			'Когда обращаться' => ['when_title' => $t('Заголовок'), 'when' => $list('Пункты', ['title' => ['Заголовок', 'text'], 'text' => ['Текст', 'area']])],
			'Стоимость и условия' => ['terms_title' => $t('Заголовок'), 'offer' => $a('Что мы предлагаем'), 'terms' => $list('Условия', ['title' => ['Заголовок', 'text'], 'text' => ['Текст', 'area']])],
			'Что можно удалить' => ['can_title' => $t('Заголовок'), 'can' => $list('Карточки', ['title' => ['Заголовок', 'text'], 'text' => ['Текст', 'area'], 'link_url' => ['Статья: ссылка', 'text'], 'link_title' => ['Статья: название', 'text']])],
			'Досье' => [
				'proof' => $t('Скриншоты', 'Номера скриншотов через запятую, с 0. Список — в «Общих блоках».'),
				'grounds_title' => $t('Заголовок оснований'), 'grounds' => $list('Законные основания', ['b' => ['Основание', 'text'], 'law' => ['Закон', 'text'], 's' => ['Пояснение', 'text']]),
			],
			'Процесс, кейсы, вопросы' => [
				'process_title' => $t('Заголовок процесса'),
				'cases' => $t('Кейсы', 'Номера кейсов из «Общих блоков» через запятую, с 0.'),
				'faq' => $faq,
				'related' => $t('Полезные материалы', 'ID статей через запятую. Первые три — карточками, остальные — списком.'),
			],
		],
		'common' => [
			'Контакты' => [
				'tg_channel' => $t('Telegram: кнопка «Написать в Telegram»'), 'tg_person' => $t('Telegram специалиста (виджет)'),
				'tg_person_name' => $t('Имя специалиста'), 'email' => $t('E-mail'),
			],
			'Отзывы' => ['reviews' => $list('Отзывы', ['text' => ['Текст', 'area'], 'who' => ['Подпись', 'text'], 'avatar' => ['Маска (m — мужская, w — женская)', 'text']])],
			'Этапы работы' => ['steps' => $list('Этапы', ['title' => ['Этап', 'text'], 'text' => ['Текст', 'area']], 'Выводятся на главной, в разделе «Услуги» и на страницах услуг.')],
			'Общие вопросы' => ['faq' => $list('Вопросы', ['q' => ['Вопрос', 'text'], 'a' => ['Ответ', 'area']], 'Главная — все; страницы услуг — со 2-го по 5-й после своих вопросов.')],
			'Кейсы (карточки)' => ['cases' => $list('Кейсы', ['url' => ['Ссылка', 'text'], 'title' => ['Заголовок', 'text'], 'was' => ['Ситуация', 'area'], 'now' => ['Результат', 'area'], 'svc' => ['Услуга (yandex, google, sites)', 'text']])],
			'Подвал' => ['foot_title' => $t('Призыв: заголовок'), 'foot_text' => $t('Призыв: текст'), 'foot_vows' => $list('Принципы', ['text' => ['Принцип', 'text']])],
		],
	];
}

// ——— Какой набор полей у страницы ———
function pr_page_kind($post = null): ?string {
	$post = get_post($post);
	if (!$post || $post->post_type !== 'page') return null;
	if ((int) get_option('page_on_front') === $post->ID) return 'home';
	if (get_page_template_slug($post) === 'templates/service.php') return 'service';
	if ($post->post_name === 'services' && !$post->post_parent) return 'hub';
	return null;
}

function pr_kind_defaults(string $kind, $post = null): array {
	$d = pr_defaults();
	if ($kind === 'service') {
		$post = get_post($post);
		return $post ? ($d['services'][$post->post_name] ?? []) : [];
	}
	return $d[$kind] ?? [];
}

// Значения полей: сохранённое, иначе — из макета
function pr_fields(string $kind, $post = null): array {
	$saved = $kind === 'common' ? get_option('pr_common', []) : get_post_meta(get_post($post)->ID ?? 0, '_pr', true);
	$saved = is_array($saved) ? $saved : [];
	$out = pr_kind_defaults($kind, $post);
	foreach ($saved as $k => $v) {
		if ($v === '' || $v === [] || $v === null) continue;
		$out[$k] = $v;
	}
	return $out;
}

// ——— Разметка из полей ———
// ==слово== → <mark class="hl">слово</mark>
function pr_marks(string $s): string { return preg_replace('/==(.+?)==/su', '<mark class="hl">$1</mark>', $s); }
function pr_rich(?string $s): string { return pr_html(pr_marks((string) $s)); }
// Заголовок по строкам: каждая строка — <span>
function pr_title_lines(string $s): string {
	$lines = array_filter(array_map('trim', preg_split('/\R/u', $s)), 'strlen');
	return implode(' ', array_map(fn($l) => '<span>' . pr_rich($l) . '</span>', $lines));
}
function pr_ids(string $s): array { return array_values(array_filter(array_map('intval', preg_split('/[\s,;]+/', $s)), fn($n) => $n >= 0)); }

// ——— Админка: поля на странице ———
add_action('add_meta_boxes_page', function (WP_Post $post) {
	$kind = pr_page_kind($post);
	if (!$kind) return;
	$titles = ['home' => 'Главная страница', 'hub' => 'Раздел «Услуги»', 'service' => 'Страница услуги'];
	add_meta_box('pr-fields', 'Содержимое: ' . $titles[$kind], fn($p) => pr_render_fields($kind, pr_fields($kind, $p), get_post_meta($p->ID, '_pr', true) ?: []), 'page', 'normal', 'high');
});

// у страниц с полями текст редактора на сайте не выводится — прячем редактор, чтобы не путать
add_filter('use_block_editor_for_post', fn($use, $post) => pr_page_kind($post) ? false : $use, 10, 2);
add_action('admin_head-post.php', function () {
	if (pr_page_kind(get_post())) echo '<style>#postdivrich{display:none}</style>';
});

add_action('save_post_page', function ($id) {
	if (!isset($_POST['pr_fields_nonce']) || !wp_verify_nonce($_POST['pr_fields_nonce'], 'pr_fields')) return;
	if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
	if (!current_user_can('edit_page', $id)) return;
	$kind = pr_page_kind($id);
	if (!$kind) return;
	update_post_meta($id, '_pr', pr_sanitize_fields($kind, wp_unslash($_POST['pr'] ?? [])));
});

// ——— Админка: «Общие блоки» ———
add_action('admin_menu', function () {
	add_menu_page('Общие блоки', 'Primerep', 'edit_pages', 'pr-common', 'pr_common_page', 'dashicons-layout', 59);
	add_submenu_page('pr-common', 'Общие блоки', 'Общие блоки', 'edit_pages', 'pr-common', 'pr_common_page');
});
function pr_common_page() {
	echo '<div class="wrap"><h1>Общие блоки</h1><p>Отзывы, этапы, вопросы, кейсы и контакты — общие для главной, услуг и блога.</p>';
	if (isset($_GET['saved'])) echo '<div class="notice notice-success"><p>Сохранено.</p></div>';
	echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '"><input type="hidden" name="action" value="pr_save_common">';
	pr_render_fields('common', pr_fields('common'), get_option('pr_common', []) ?: []);
	submit_button('Сохранить');
	echo '</form></div>';
}
add_action('admin_post_pr_save_common', function () {
	if (!current_user_can('edit_pages') || !wp_verify_nonce($_POST['pr_fields_nonce'] ?? '', 'pr_fields')) wp_die('Нет прав');
	update_option('pr_common', pr_sanitize_fields('common', wp_unslash($_POST['pr'] ?? [])), false);
	wp_safe_redirect(admin_url('admin.php?page=pr-common&saved=1'));
	exit;
});

function pr_sanitize_fields(string $kind, array $in): array {
	$out = [];
	foreach (pr_schemas()[$kind] as $fields) {
		foreach ($fields as $k => $f) {
			if ($f['t'] === 'list') {
				$rows = [];
				foreach ((array) ($in[$k] ?? []) as $row) {
					$r = [];
					foreach ($f['cols'] as $c => $_) $r[$c] = pr_clean_value($row[$c] ?? '');
					if (implode('', $r) !== '') $rows[] = $r;
				}
				$out[$k] = $rows;
			} else {
				$out[$k] = pr_clean_value($in[$k] ?? '');
			}
		}
	}
	return $out;
}
function pr_clean_value($v): string { return trim(pr_html((string) $v)); }

// ——— Отрисовка полей ———
function pr_render_fields(string $kind, array $values, array $saved): void {
	wp_nonce_field('pr_fields', 'pr_fields_nonce');
	echo '<div class="pr-fields"><p class="description">Поля заполнены текстами из согласованного макета. Если очистить поле, вернётся текст макета. Изменения видны на сайте после «Обновить».</p>';
	foreach (pr_schemas()[$kind] as $section => $fields) {
		echo '<details class="pr-sec"' . ($section === array_key_first(pr_schemas()[$kind]) ? ' open' : '') . '><summary>' . esc_html($section) . '</summary>';
		foreach ($fields as $k => $f) {
			$name = 'pr[' . $k . ']';
			echo '<div class="pr-field"><label class="pr-label">' . esc_html($f['l']) . '</label>';
			if ($f['t'] === 'list') {
				pr_render_list($name, $f, $values[$k] ?? []);
			} else {
				$val = $saved[$k] ?? '';
				$ph = $val === '' ? (string) ($values[$k] ?? '') : '';
				// пустое сохранённое значение: в поле — текст по умолчанию, чтобы было что править
				$val = $val === '' ? $ph : $val;
				if ($f['t'] === 'text') printf('<input class="widefat" name="%s" value="%s">', esc_attr($name), esc_attr($val));
				else printf('<textarea class="widefat" rows="%d" name="%s">%s</textarea>', $f['t'] === 'lines' ? 3 : 3, esc_attr($name), esc_textarea($val));
			}
			if (!empty($f['h'])) echo '<p class="description">' . esc_html($f['h']) . '</p>';
			echo '</div>';
		}
		echo '</details>';
	}
	echo '</div>';
}

function pr_render_list(string $name, array $f, array $rows): void {
	$row = function ($i, $r) use ($name, $f) {
		$h = '<tr><td class="pr-move"><button type="button" class="button-link" data-up aria-label="Выше">↑</button><button type="button" class="button-link" data-down aria-label="Ниже">↓</button></td>';
		foreach ($f['cols'] as $c => [$label, $type]) {
			$n = esc_attr("{$name}[{$i}][{$c}]");
			$v = (string) ($r[$c] ?? '');
			$h .= '<td>' . ($type === 'area'
				? '<textarea rows="3" name="' . $n . '" aria-label="' . esc_attr($label) . '">' . esc_textarea($v) . '</textarea>'
				: '<input name="' . $n . '" value="' . esc_attr($v) . '" aria-label="' . esc_attr($label) . '">') . '</td>';
		}
		return $h . '<td><button type="button" class="button-link-delete" data-del>Удалить</button></td></tr>';
	};
	echo '<table class="pr-list widefat"><thead><tr><th></th>';
	foreach ($f['cols'] as [$label]) echo '<th>' . esc_html($label) . '</th>';
	echo '<th></th></tr></thead><tbody>';
	foreach (array_values($rows) as $i => $r) echo $row($i, $r);
	echo '</tbody></table>';
	echo '<template>' . $row('__i__', []) . '</template>';
	echo '<p><button type="button" class="button" data-add>Добавить строку</button></p>';
}

add_action('admin_footer', function () {
	$screen = get_current_screen();
	if (!$screen || !($screen->id === 'page' || $screen->id === 'toplevel_page_pr-common')) return;
	?>
	<style>
		.pr-fields details.pr-sec { border: 1px solid #dcdcde; border-radius: 6px; margin: 0 0 10px; background: #fff; }
		.pr-fields summary { cursor: pointer; padding: 10px 14px; font-weight: 600; }
		.pr-fields .pr-field { padding: 8px 14px 12px; }
		.pr-fields .pr-label { display: block; font-weight: 600; margin-bottom: 4px; }
		.pr-list td { vertical-align: top; }
		.pr-list input, .pr-list textarea { width: 100%; }
		.pr-list .pr-move { width: 28px; white-space: nowrap; }
		.pr-list th:last-child, .pr-list td:last-child { width: 70px; }
	</style>
	<script>
	document.addEventListener('click', (e) => {
		const b = e.target.closest('[data-add],[data-del],[data-up],[data-down]');
		if (!b || !b.closest('.pr-field')) return;
		const field = b.closest('.pr-field');
		const tbody = field.querySelector('.pr-list tbody');
		const renumber = () => [...tbody.rows].forEach((tr, i) => tr.querySelectorAll('[name]').forEach((el) => { el.name = el.name.replace(/\[(\d+|__i__)\](?=\[[^\]]+\]$)/, `[${i}]`); }));
		if (b.matches('[data-add]')) { tbody.insertAdjacentHTML('beforeend', field.querySelector('template').innerHTML); }
		const tr = b.closest('tr');
		if (b.matches('[data-del]')) tr.remove();
		if (b.matches('[data-up]') && tr.previousElementSibling) tr.previousElementSibling.before(tr);
		if (b.matches('[data-down]') && tr.nextElementSibling) tr.nextElementSibling.after(tr);
		renumber();
	});
	</script>
	<?php
});
