<?php
// Приём заявок с форм сайта (попап и форма «Отправить на аудит»).
// Каждая заявка сохраняется в админке («Заявки») и уходит письмом на адрес из Contact Form 7
// (форма «Контактная форма 1», вкладка «Письмо» — получатель настраивается там, как раньше).
defined('ABSPATH') || exit;

const PR_CF7_FORM = 7271;

add_action('init', function () {
	register_post_type('pr_lead', [
		'label' => 'Заявки', 'labels' => ['name' => 'Заявки', 'singular_name' => 'Заявка', 'menu_name' => 'Заявки'],
		'public' => false, 'show_ui' => true, 'show_in_menu' => true, 'menu_position' => 25, 'menu_icon' => 'dashicons-email-alt',
		'supports' => ['title', 'editor'], 'capability_type' => 'post', 'capabilities' => ['create_posts' => 'do_not_allow'], 'map_meta_cap' => true,
		'show_in_rest' => false,
	]);
});

add_action('wp_ajax_primerep_lead', 'pr_lead_handle');
add_action('wp_ajax_nopriv_primerep_lead', 'pr_lead_handle');

function pr_lead_handle() {
	$in = fn($k) => trim(sanitize_textarea_field(wp_unslash($_POST[$k] ?? '')));
	// ловушка для ботов: скрытое поле должно быть пустым
	if ($in('company') !== '') wp_send_json_success();

	// не чаще 5 заявок в 10 минут с одного адреса
	$ip = preg_replace('/[^0-9a-f.:]/i', '', $_SERVER['REMOTE_ADDR'] ?? '');
	$key = 'pr_lead_' . md5($ip);
	$n = (int) get_transient($key);
	if ($n >= 5) wp_send_json_error('Слишком много заявок подряд. Напишите нам в Telegram.', 429);
	set_transient($key, $n + 1, 10 * MINUTE_IN_SECONDS);

	$form = $in('form') === 'audit' ? 'audit' : 'popup';
	if ($form === 'audit') {
		$name = $in('name');
		$contact = $in('contact');
		$email = '';
		$message = $in('message');
		$ok = preg_match('/^@?[A-Za-z0-9_]{5,32}$/', $contact) || strlen(preg_replace('/\D/', '', $contact)) >= 10;
		if (!$ok) wp_send_json_error('Укажите телефон или ник в Telegram.', 422);
	} else {
		$name = $in('your-name');
		$contact = $in('your-phone');
		$email = sanitize_email(wp_unslash($_POST['your-email'] ?? ''));
		$message = $in('your-message');
		if ($name === '' || strlen(preg_replace('/\D/', '', $contact)) !== 11) wp_send_json_error('Проверьте имя и телефон.', 422);
	}
	$page = esc_url_raw(wp_get_referer() ?: '');

	$lines = array_filter([
		'Форма: ' . ($form === 'audit' ? 'Отправить на аудит' : 'Оставить заявку (попап)'),
		$name !== '' ? 'Имя: ' . $name : null,
		'Связь: ' . $contact,
		$email !== '' ? 'E-mail: ' . $email : null,
		$message !== '' ? "Сообщение:\n" . $message : null,
		$page ? 'Страница: ' . $page : null,
	]);
	$body = implode("\n", $lines);

	// 1. сохраняем — заявка не потеряется, даже если почта не дойдёт
	$id = wp_insert_post(['post_type' => 'pr_lead', 'post_status' => 'private', 'post_title' => trim(($name ?: 'Без имени') . ' · ' . $contact), 'post_content' => $body], true);

	// 2. письмо на адрес из Contact Form 7
	$to = pr_lead_recipient();
	$headers = $email !== '' ? ['Reply-To: ' . ($name ?: $email) . ' <' . $email . '>'] : [];
	$sent = $to ? wp_mail($to, 'Заявка с сайта Primerep: ' . ($name ?: $contact), $body, $headers) : false;
	if (!is_wp_error($id)) update_post_meta($id, '_pr_mail', $sent ? 'sent' : 'failed');

	do_action('primerep_lead', compact('form', 'name', 'contact', 'email', 'message', 'page'));

	if (is_wp_error($id) && !$sent) wp_send_json_error('Не получилось сохранить заявку.', 500);
	wp_send_json_success();
}

function pr_lead_recipient(): string {
	$mail = get_post_meta(PR_CF7_FORM, '_mail', true);
	$to = is_array($mail) ? (string) ($mail['recipient'] ?? '') : '';
	$to = str_replace('[_site_admin_email]', get_option('admin_email'), $to);
	return $to && !str_contains($to, '[') ? $to : get_option('admin_email');
}

// колонка «Письмо» в списке заявок
add_filter('manage_pr_lead_posts_columns', fn($c) => array_slice($c, 0, 2) + ['pr_mail' => 'Письмо'] + $c);
add_action('manage_pr_lead_posts_custom_column', function ($col, $id) {
	if ($col === 'pr_mail') echo get_post_meta($id, '_pr_mail', true) === 'sent' ? 'отправлено' : '<b style="color:#b32d2e">не отправлено</b>';
}, 10, 2);
