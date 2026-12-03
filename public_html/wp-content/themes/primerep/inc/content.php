<?php
// Данные для шаблонов: услуги, общие блоки, контакты.
defined('ABSPATH') || exit;

function pr_common(): array {
	static $c = null;
	return $c ??= pr_fields('common');
}
function pr_tg(): string { return pr_common()['tg_channel'] ?: 'https://t.me/PrimeRepru'; }
function pr_email(): string { return pr_common()['email'] ?: 'info@primerep.ru'; }

// Страницы услуг (шаблон «Страница услуги»), в порядке: Яндекс, Google, сайты (порядок страниц в админке)
function pr_services(): array {
	static $list = null;
	if ($list !== null) return $list;
	$pages = get_posts([
		'post_type' => 'page', 'post_status' => 'publish', 'numberposts' => 20,
		'meta_key' => '_wp_page_template', 'meta_value' => 'templates/service.php',
		'orderby' => ['menu_order' => 'ASC', 'ID' => 'ASC'],
	]);
	$order = array_keys(pr_defaults()['services'] ?? []);
	usort($pages, function ($a, $b) use ($order) {
		$ia = array_search($a->post_name, $order, true); $ib = array_search($b->post_name, $order, true);
		return ($ia === false ? 99 : $ia) <=> ($ib === false ? 99 : $ib) ?: $a->menu_order <=> $b->menu_order;
	});
	$list = [];
	foreach ($pages as $p) {
		$f = pr_fields('service', $p);
		$list[] = $f + ['id' => $p->ID, 'url' => get_permalink($p), 'slug' => $p->post_name, 'key' => $f['key'] ?? $p->post_name];
	}
	return $list;
}
// Короткое название услуги для меню и подвала: «Удаление ссылки из Яндекс выдачи» → «Удаление из Яндекса»
function pr_service_short(string $name): string {
	$short = preg_replace('/^Удаление (?:ссылки |информации )?(из|с) (?:различных )?(.+?)(?: выдачи)?$/u', 'Удаление $1 $2', $name);
	return preg_replace('/ Яндекс$/u', ' Яндекса', $short);
}

function pr_service(string $key): ?array {
	foreach (pr_services() as $s) if ($s['key'] === $key || $s['slug'] === $key) return $s;
	return null;
}

// ——— Общие блоки вывода ———
function pr_hero_actions(): void { ?>
	<div class="actions">
		<a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
		<a class="btn btn--line" href="<?= esc_url(pr_tg()) ?>" rel="noopener">Написать в Telegram</a>
	</div>
<?php }

function pr_facts(array $facts): void {
	echo '<ul class="facts">';
	foreach ($facts as $i => $f) printf('<li><b%s>%s</b> %s</li>', $i === 0 ? ' class="num"' : '', pr_html($f['b'] ?? ''), pr_html($f['t'] ?? ''));
	echo '</ul>';
}

function pr_steps(): void {
	echo '<ol class="steps">';
	foreach (pr_common()['steps'] as $i => $s) {
		printf('<li><span class="steps__n" aria-hidden="true">%s</span><h3 class="h3">%s</h3><p>%s</p></li>', PR_ROMAN[$i] ?? $i + 1, pr_html($s['title']), pr_html($s['text']));
	}
	echo '</ol>';
}

function pr_case_items(array $idx): void {
	$cases = pr_common()['cases'];
	foreach ($idx as $i) {
		if (!isset($cases[$i])) continue;
		$c = $cases[$i];
		?>
		<li><a href="<?= esc_url(home_url($c['url'])) ?>">
			<span class="cases__t"><?= pr_html($c['title']) ?></span>
			<span class="cases__story"><span class="cases__was"><?= pr_html($c['was']) ?></span> <span class="cases__now"><?= pr_html($c['now']) ?></span></span>
			<span class="cases__go">Читать кейс</span></a></li>
		<?php
	}
}
// Карточка кейса по адресу записи
function pr_case_by_url(string $url): ?array {
	$path = wp_make_link_relative($url);
	foreach (pr_common()['cases'] as $c) if (untrailingslashit($c['url']) === untrailingslashit($path)) return $c;
	return null;
}

function pr_faq_item(string $q, string $a): void {
	printf('<details><summary>%s</summary><p>%s</p></details>', pr_html($q), pr_html($a));
}

function pr_faq_aside(): void { ?>
	<div class="faq-aside">
		<h2 class="h2 h2--quiet">Вопросы</h2>
		<p class="faq-aside__ask">Не нашли ответ — <a href="<?= esc_url(pr_tg()) ?>" rel="noopener">спросите в&nbsp;Telegram</a></p>
	</div>
<?php }

function pr_svc_mini(array $services): void {
	echo '<ul class="svc-mini">';
	foreach ($services as $s) {
		printf('<li><a href="%s"><span class="svc-mini__name">%s</span><span class="svc-mini__price num">%s</span>%s</a></li>', esc_url($s['url']), esc_html($s['name']), esc_html($s['price']), PR_ARROW);
	}
	echo '</ul>';
}

function pr_cta_band(string $title, string $text): void { ?>
	<section class="room sec sec--cta-band">
		<div class="wrap">
			<div class="cta-band">
				<div>
					<h2 class="h2"><?= pr_html($title) ?></h2>
					<p class="lede"><?= pr_html($text) ?></p>
				</div>
				<div class="cta-band__btns">
					<a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
					<a class="btn btn--line" href="<?= esc_url(pr_tg()) ?>" rel="noopener">Написать в Telegram</a>
				</div>
			</div>
		</div>
	</section>
<?php }

// ——— Досье: скриншоты ———
function pr_exhibit(array $order, string $title, string $lede): void {
	$all = pr_defaults()['common']['slides'];
	$slides = array_values(array_filter(array_map(fn($i) => $all[$i] ?? null, $order)));
	if (!$slides) return;
	$first = $slides[0];
	$src = fn($s, $big = false) => pr_img('proof/' . $s['file'] . ($big ? '' : '-800') . '.jpg');
	?>
	<div class="dossier__head">
		<h2 class="h2"><?= pr_rich($title) ?></h2>
		<p class="lede"><?= pr_rich($lede) ?></p>
	</div>
	<div class="exhibit" data-exhibit>
		<figure class="exhibit__stage">
			<button class="exhibit__open" type="button" data-zoom aria-label="Открыть скриншот крупно" style="aspect-ratio: <?= (int) $first['w'] ?> / <?= (int) $first['h'] ?>">
				<img src="<?= esc_url($src($first)) ?>" srcset="<?= esc_url($src($first)) ?> 800w, <?= esc_url($src($first, true)) ?> 1600w" sizes="(min-width: 1021px) 62vw, 100vw" alt="<?= esc_attr($first['alt']) ?>" width="<?= (int) $first['w'] ?>" height="<?= (int) $first['h'] ?>" data-exhibit-img>
			</button>
		</figure>
		<div class="exhibit__bar">
			<p class="exhibit__cap" data-exhibit-cap aria-live="polite"><b><?= esc_html($first['platform']) ?></b><span><?= esc_html($first['note']) ?></span></p>
			<div class="exhibit__nav">
				<span class="exhibit__count num" data-exhibit-count>01 / <?= sprintf('%02d', count($slides)) ?></span>
				<button class="arrow" type="button" data-exhibit-prev aria-label="Предыдущий скриншот" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
				<button class="arrow" type="button" data-exhibit-next aria-label="Следующий скриншот"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
			</div>
		</div>
		<ol class="thumbs" data-exhibit-thumbs hidden>
			<?php foreach ($slides as $n => $s) : ?>
			<li><button type="button"<?= $n === 0 ? ' aria-current="true"' : '' ?> data-src="<?= esc_url(pr_img('proof/' . $s['file'])) ?>" data-w="<?= (int) $s['w'] ?>" data-h="<?= (int) $s['h'] ?>" data-platform="<?= esc_attr($s['platform']) ?>" data-note="<?= esc_attr($s['note']) ?>" data-alt="<?= esc_attr($s['alt']) ?>"><img src="<?= esc_url($src($s)) ?>" alt="" width="800" height="<?= (int) $s['th'] ?>" loading="lazy"><span><?= esc_html($s['label']) ?></span></button></li>
			<?php endforeach; ?>
		</ol>
	</div>
	<?php
}

function pr_zoom_dialog(): void { ?>
	<dialog class="zoom" data-zoom-dialog aria-label="Скриншот крупно">
		<figure>
			<div data-zoom-slot></div>
			<figcaption data-zoom-cap></figcaption>
		</figure>
		<form method="dialog"><button class="zoom__close" type="submit" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></form>
	</dialog>
<?php }

function pr_grounds(array $list, bool $examples = false): void {
	echo '<ol class="grounds__list">';
	foreach ($list as $g) {
		$btn = $examples && ($g['ex'] ?? '') !== '' ? '<button class="textlink" type="button" data-goto-exhibit="' . (int) $g['ex'] . '">Пример</button>' : '';
		printf('<li><b>%s</b><span class="grounds__law">%s</span><span>%s</span>%s</li>', pr_html($g['b']), pr_html($g['law']), pr_html($g['s']), $btn);
	}
	echo '</ol>';
}

function pr_reviews(): void {
	$reviews = pr_common()['reviews'];
	$n = count($reviews);
	?>
	<section class="paper paper--deep sec" id="reviews">
		<div class="wrap">
			<div class="reel__head">
				<h2 class="h2 h2--quiet">Отзывы</h2>
				<p class="lede">Мы сохраняем вашу анонимность. Поэтому публикуем здесь только текст.</p>
				<div class="reel__nav">
					<span class="reel__count num" data-reel-count>01 / <?= sprintf('%02d', $n) ?></span>
					<button class="arrow arrow--ink" type="button" data-reel-prev aria-label="Предыдущий отзыв" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
					<button class="arrow arrow--ink" type="button" data-reel-next aria-label="Следующий отзыв"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
				</div>
			</div>
			<div class="quotes" data-reel tabindex="0" role="region" aria-roledescription="карусель" aria-label="Отзывы клиентов">
				<?php foreach ($reviews as $r) : ?>
				<blockquote><p><?= pr_html($r['text']) ?></p><footer><img class="avatar" src="<?= esc_url(pr_img('avatar-' . (($r['avatar'] ?? 'm') === 'w' ? 'w' : 'm') . '.jpg')) ?>" alt="" width="56" height="56" loading="lazy"><span class="quotes__who"><?= esc_html($r['who']) ?></span><span class="bar" aria-hidden="true"></span></footer></blockquote>
				<?php endforeach; ?>
			</div>
		</div>
	</section>
	<?php
}

// ——— Финальный блок с формой (главная, услуги) ———
function pr_final(string $room = 'final'): void {
	$h = pr_fields('home', (int) get_option('page_on_front'));
	?>
	<section class="room sec sec--room final" id="contact" data-room="<?= esc_attr($room) ?>">
		<div class="wrap">
			<div class="room-col">
				<h2 class="h2 h2--poster"><?= pr_rich($h['final_title']) ?></h2>
				<p class="lede"><?= pr_rich($h['final_lede']) ?></p>
				<form class="form" action="<?= esc_url(admin_url('admin-ajax.php')) ?>" method="post" novalidate data-form>
					<input type="hidden" name="action" value="primerep_lead">
					<input type="hidden" name="form" value="audit">
					<div class="pr-hp" aria-hidden="true" hidden><label>Оставьте пустым <input name="pr_trap" tabindex="-1" autocomplete="off"></label></div>
					<div class="form__body">
						<label class="field"><span>Как к вам обращаться <i>можно не указывать</i></span><input name="name" autocomplete="name"></label>
						<label class="field"><span>Телефон или Telegram</span><input name="contact" required placeholder="+7 900 000-00-00 или @username" aria-describedby="contact-err"><em class="field__err" id="contact-err"></em></label>
						<label class="field form__wide"><span>Что нужно удалить — ссылки или описание <i>можно позже</i></span><textarea name="message" rows="3"></textarea></label>
						<div class="form__foot">
							<button class="btn btn--solid" type="submit" data-submit>Отправить на аудит</button>
							<a class="btn btn--line" href="<?= esc_url(pr_tg()) ?>" rel="noopener">Написать в Telegram</a>
						</div>
						<p class="form__note">Нажимая кнопку, вы соглашаетесь с <a href="<?= esc_url(home_url('/politics/')) ?>">политикой обработки персональных данных</a>. Материалы для расчёта можно прислать на <a href="mailto:<?= esc_attr(pr_email()) ?>"><?= esc_html(pr_email()) ?></a>.</p>
						<p class="form__fail" data-form-fail hidden>Не получилось отправить. Ваш текст сохранён — попробуйте ещё раз или напишите нам в <a href="<?= esc_url(pr_tg()) ?>" rel="noopener">Telegram</a>.</p>
					</div>
					<div class="form__done" data-form-done hidden tabindex="-1">
						<p class="seal" aria-hidden="true">Принято<br>под NDA</p>
						<p class="form__done-title">Заявка принята</p>
						<p>Ответим в течение 15 минут — по телефону или в Telegram, как вы указали. Всё, что вы сообщили, остаётся между нами.</p>
					</div>
					<p class="sr-only" role="status" data-form-status></p>
				</form>
			</div>
		</div>
	</section>
	<?php
}
