<?php
// Типограф: неразрывные пробелы после коротких слов, перед тире, в числах и ссылках на законы.
// Работает на готовой странице (буфер вывода), трогает только текст — не теги, скрипты и поля ввода.
defined('ABSPATH') || exit;

function pr_typograph_text(string $t, bool $before_tag = false): string {
	static $short = 'а|в|и|к|о|с|у|я|во|до|за|из|ко|на|не|ни|но|об|от|по|со|то|же|ли|бы|для|без|над|под|при|про|или|как|что|это|его|все|мы|вы|нам|вам|нас|вас|где|мне|их|ее|её|кто|чем|чтобы|вне|ещё|уже|мой|моя|моё|мои|он|она|оно|они|был|была|было|два|три';
	$nb = "\u{00A0}";
	if (!preg_match('/\S/u', $t)) return $t;
	// после короткого слова; «(?<=…)» — начало, пробел, скобка или кавычка перед словом
	$t = preg_replace('/(?<=^|[\s(«„"]|&nbsp;)(' . $short . ')[ \t\n]+(?=\S)/iu', '$1' . $nb, $t);
	if ($before_tag) $t = preg_replace('/(?<=^|[\s(«„"]|&nbsp;)(' . $short . ')[ \t\n]+$/iu', '$1' . $nb, $t);
	$t = preg_replace('/[ \t\n]+—/u', $nb . '—', $t);
	$t = preg_replace('/(\d)[ \t](\d{3})/u', '$1' . $nb . '$2', $t);
	$t = preg_replace('/(ст\.|№|п\.)[ \t]+/u', '$1' . $nb, $t);
	$t = preg_replace('/(ГК|Конституции|УК)[ \t]+(РФ)/u', '$1' . $nb . '$2', $t);
	$t = preg_replace('/(\d)[ \t]+(и)[ \t]+(\d)/u', '$1' . $nb . '$2' . $nb . '$3', $t);
	$t = preg_replace('/[ \t]+(РФ|США)(?=[\s.,;:!?)]|$)/u', $nb . '$1', $t);
	$t = preg_replace('/(\d)[ \t\n]+(₽|%|дн|мин|лет|года|год)/u', '$1' . $nb . '$2', $t);
	return $t;
}

function pr_typograph_html(string $html): string {
	// куски, которые не трогаем: <head>, скрипты, стили, поля ввода, код
	$parts = preg_split('/(<head[\s>].*?<\/head>|<script\b.*?<\/script>|<style\b.*?<\/style>|<textarea\b.*?<\/textarea>|<pre\b.*?<\/pre>|<code\b.*?<\/code>|<svg\b.*?<\/svg>|<[^>]+>)/su', $html, -1, PREG_SPLIT_DELIM_CAPTURE);
	if (!$parts) return $html;
	$inline = '/^<(a|strong|b|em|i|mark|span|u|time|small)\b/i';
	for ($i = 0, $n = count($parts); $i < $n; $i++) {
		$p = $parts[$i];
		if ($p === '' || $p[0] === '<') continue;
		$next = $parts[$i + 1] ?? '';
		$parts[$i] = pr_typograph_text($p, (bool) preg_match($inline, $next));
	}
	return implode('', $parts);
}

add_action('template_redirect', function () {
	if (is_admin() || wp_doing_ajax() || is_feed() || (defined('REST_REQUEST') && REST_REQUEST)) return;
	ob_start(function ($html) {
		// стили блоков EditorPlus для старых статей не нужны: статьи оформляет .prose
		$html = preg_replace('/<style id="editorplus-generated-styles-(?:header|footer)">.*?<\/style>\s*/s', '', $html);
		return pr_typograph_html($html);
	});
}, 1);
