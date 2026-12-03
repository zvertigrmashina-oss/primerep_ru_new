<?php
// Подвал, липкая панель, виджет Telegram, попап заявки.
$c = pr_common();
$home = is_front_page() ? '' : home_url('/');
$tg = pr_tg();
$person = $c['tg_person'] ?: 'https://t.me/Prime_rep';
$person_name = $c['tg_person_name'] ?: 'Андрей';
$nick = fn($url) => '@' . basename(untrailingslashit($url));
// На страницах без формы кнопки «Оставить заявку» открывают попап, а запасная ссылка ведёт к форме на главной
$contact = !empty($GLOBALS['pr_has_contact']) ? '#contact' : home_url('/') . '#contact';
?>
</main>

<footer class="site-foot" data-foot>
	<div class="wrap">
		<div class="foot-cta">
			<p class="foot-cta__t"><?= pr_html($c['foot_title']) ?><span><?= pr_html($c['foot_text']) ?></span></p>
			<div class="foot-cta__btns">
				<a class="btn btn--solid" href="<?= esc_url($contact) ?>" data-lead-open>Оставить заявку</a>
				<a class="btn btn--line" href="<?= esc_url($tg) ?>" rel="noopener">Написать в Telegram</a>
			</div>
		</div>
		<div class="foot-grid">
			<nav class="foot-col" aria-label="Услуги">
				<p class="foot-col__h">Услуги</p>
				<?php foreach (pr_services() as $s) : ?>
				<a href="<?= esc_url($s['url']) ?>"><?= esc_html(preg_replace('/^Удаление (?:ссылки |информации )?(из|с) (?:различных )?(.+?)(?: выдачи)?$/u', 'Удаление $1 $2', $s['name'])) ?> <small class="num"><?= esc_html($s['price']) ?></small></a>
				<?php endforeach; ?>
				<a href="<?= esc_url(home_url('/services/')) ?>" class="foot-col__all">Все услуги</a>
			</nav>
			<nav class="foot-col" aria-label="Компания">
				<p class="foot-col__h">Компания</p>
				<a href="<?= esc_url(home_url('/category/cases/')) ?>">Кейсы</a>
				<a href="<?= esc_url($home) ?>#reviews">Отзывы</a>
				<a href="<?= esc_url(pr_blog_url()) ?>">Блог</a>
				<a href="<?= esc_url($home) ?>#about">О нас</a>
				<a href="<?= esc_url($home) ?>#faq">Вопросы</a>
			</nav>
			<div class="foot-col">
				<p class="foot-col__h">Связь</p>
				<a href="mailto:<?= esc_attr(pr_email()) ?>"><?= esc_html(pr_email()) ?></a>
				<a href="<?= esc_url($tg) ?>" rel="noopener">Telegram <small><?= esc_html($nick($tg)) ?></small></a>
				<a href="<?= esc_url($person) ?>" rel="noopener"><?= esc_html($person_name) ?>, специалист <small><?= esc_html($nick($person)) ?></small></a>
			</div>
			<div class="foot-col">
				<p class="foot-col__h">Принципы</p>
				<ul class="foot-vows">
					<?php foreach ($c['foot_vows'] as $v) : ?><li><?= esc_html($v['text']) ?></li><?php endforeach; ?>
				</ul>
			</div>
		</div>
		<p class="foot-mark" aria-hidden="true" data-foot-mark><span>PRIMEREP</span></p>
		<div class="foot-legal">
			<span>© 2019–<?= date('Y') ?> Primerep</span>
			<a href="<?= esc_url(home_url('/politics/')) ?>">Политика конфиденциальности</a>
			<a href="<?= esc_url(home_url('/agreement/')) ?>">Пользовательское соглашение</a>
			<span class="foot-credit">Дизайн и разработка
				<svg class="foot-credit__logo" viewBox="0 0 735 220" role="img" aria-label="ЮДЕВИ"><g class="foot-credit__mark"><path d="M0 103A102.5 113 0 0 0 205 103H155A52.5 62 0 0 1 50 103Z"/><path d="M150 95A102.5 95 0 0 1 355 95H300A47.5 48 0 0 0 205 95Z"/></g><g fill="currentColor" fill-rule="evenodd"><rect x="248" y="117" width="17" height="95"/><rect x="265" y="157" width="18" height="15"/><path d="M330.5 117a47.5 47.5 0 1 0 0.01 0Z M330.5 134a30.5 30.5 0 1 1-0.01 0Z"/><path d="M400 117H431A47 47.5 0 0 1 431 212H400Z M417 134H431A30 30.5 0 0 1 431 195H417Z"/><rect x="390" y="195" width="27" height="17"/><path d="M500 117H557V134H517V157H550V172H517V195H557V212H500Z"/><path d="M578 117H620A22.5 22.5 0 0 1 620 162H578Z M595 134H620A5.5 5.5 0 0 1 620 145H595Z"/><path d="M578 160H623A26 26 0 0 1 623 212H578Z M595 177H623A9 9 0 0 1 623 195H595Z"/><path d="M668 117H685V182L718 117H735V212H718V147L685 212H668Z"/></g></svg>
			</span>
			<a href="#top" class="foot-legal__up">Наверх ↑</a>
		</div>
	</div>
</footer>

<!-- Липкая панель после первого экрана: заявка и Telegram на равных -->
<aside class="dock" data-dock aria-label="Быстрая связь" inert>
	<a class="dock__logo" href="#top">PRIMEREP</a>
	<a class="btn btn--solid" href="<?= esc_url($contact) ?>" data-lead-open>Оставить заявку</a>
	<button class="btn btn--line dock__tg" type="button" popovertarget="tg-card">
		<?= PR_TG_ICON ?>
		<span>Вопрос в Telegram</span>
	</button>
</aside>
<button class="tg-fab" type="button" popovertarget="tg-card" aria-label="Задать вопрос в Telegram" data-tg-fab inert>
	<?= PR_TG_ICON ?>
	<span class="tg-fab__badge" aria-hidden="true">1</span>
	<span class="tg-fab__tip" aria-hidden="true">Вопрос в Telegram — ответим за&nbsp;5&nbsp;минут</span>
</button>
<div class="tg-card" id="tg-card" popover>
	<div class="tg-card__who">
		<span class="tg-card__mono" aria-hidden="true"><?= esc_html(mb_substr($person_name, 0, 1)) ?></span>
		<div><b><?= esc_html($person_name) ?></b><span>специалист по работе с репутацией</span></div>
	</div>
	<p>Здравствуйте! Есть вопрос? Напишите мне — отвечу в&nbsp;Telegram в&nbsp;течение 5&nbsp;минут.</p>
	<a class="btn btn--solid tg-card__go" href="<?= esc_url($person) ?>" rel="noopener">Задать вопрос <?= esc_html($person_name === 'Андрей' ? 'Андрею' : $person_name) ?></a>
	<button class="tg-card__x" type="button" popovertarget="tg-card" popovertargetaction="hide" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
</div>

<!-- Попап заявки -->
<dialog class="lead" data-lead aria-labelledby="lead-title">
	<button class="lead__x" type="button" data-lead-close aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
	<form class="lead__form" action="<?= esc_url(admin_url('admin-ajax.php')) ?>" method="post" novalidate data-lead-form>
		<input type="hidden" name="action" value="primerep_lead">
		<input type="hidden" name="form" value="popup">
		<div class="pr-hp" aria-hidden="true"><label>Не заполняйте <input name="company" tabindex="-1" autocomplete="off"></label></div>
		<div class="lead__body">
			<p class="lead__kicker">Бесплатный аудит · NDA с первого дня</p>
			<h2 class="lead__title" id="lead-title">Заполните форму <span>и мы свяжемся с вами</span></h2>
			<div class="lead__grid">
				<div class="lfield"><input id="lead-name" name="your-name" autocomplete="name" required placeholder="Как к вам обращаться" aria-describedby="lead-name-err"><label for="lead-name">Имя</label><em class="lfield__err" id="lead-name-err"></em></div>
				<div class="lfield"><input id="lead-phone" name="your-phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="+7 (999) 999-99-99" aria-describedby="lead-phone-err" data-phone><label for="lead-phone">Телефон</label><em class="lfield__err" id="lead-phone-err"></em></div>
				<div class="lfield lfield--wide"><input id="lead-email" name="your-email" type="email" inputmode="email" autocomplete="email" placeholder="name@company.ru" aria-describedby="lead-email-err"><label for="lead-email">E-mail <i>необязательно</i></label><em class="lfield__err" id="lead-email-err"></em></div>
				<div class="lfield lfield--wide lfield--area"><textarea id="lead-msg" name="your-message" rows="3" placeholder="Ссылки или пара слов о ситуации. Можно указать удобный способ связи"></textarea><label for="lead-msg">Сообщение <i>необязательно</i></label></div>
			</div>
			<button class="btn btn--solid lead__send" type="submit" data-lead-send><span>Отправить</span><?= PR_ARROW ?></button>
			<p class="lead__note">Ваша информация под защитой <a href="<?= esc_url(home_url('/politics/')) ?>">политики конфиденциальности</a>. Работаем по NDA.</p>
			<p class="lead__fail" data-lead-fail hidden>Не получилось отправить. Данные сохранены — попробуйте ещё раз или напишите нам в <a href="<?= esc_url($tg) ?>" rel="noopener">Telegram</a>.</p>
		</div>
		<div class="lead__done" data-lead-done hidden tabindex="-1">
			<p class="seal" aria-hidden="true">Принято<br>под NDA</p>
			<p class="lead__title">Благодарим!</p>
			<p>Мы вскоре с вами свяжемся. Всё, что вы сообщили, остаётся между нами.</p>
			<button class="btn btn--line" type="button" data-lead-close>Закрыть</button>
		</div>
		<p class="sr-only" role="status" data-lead-status></p>
	</form>
</dialog>

<?php wp_footer(); ?>
</body>
</html>
