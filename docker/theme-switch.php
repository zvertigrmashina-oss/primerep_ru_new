<?php
// Переход на тему Primerep (запуск: wp eval-file - < docker/theme-switch.php). Повторный запуск безопасен.
// 1) страницам услуг — шаблон «Страница услуги»; 2) включение темы.
// Плагины отключаются отдельно (docker/plugins-off.sh) после проверки сайта.
$services = [
	'services/udalenie-ssylki-iz-yandeks-vydachi',
	'services/udalenie-ssylki-iz-google-vydachi',
	'services/udalenie-informaczii-s-razlichnyh-sajtov',
];
foreach ($services as $path) {
	$p = get_page_by_path($path);
	if (!$p) { echo "нет страницы: $path\n"; continue; }
	update_post_meta($p->ID, '_wp_page_template', 'templates/service.php');
	echo "шаблон услуги: {$p->ID} /$path/\n";
}
if (get_stylesheet() !== 'primerep') {
	switch_theme('primerep');
	echo "тема: primerep\n";
} else {
	echo "тема уже primerep\n";
}
// Откат: switch_theme('inspiro') и вернуть страницам услуг шаблон 'page-templates/full-width-transparent.php'.
