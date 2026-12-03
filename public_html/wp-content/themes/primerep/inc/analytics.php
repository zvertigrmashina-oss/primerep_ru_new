<?php
// Яндекс Метрика: счётчик на всех страницах. Цели и источник перехода на услугу отправляет assets/main.js.
// Счётчик тот же, что был в inspiro/header.php (98498523, Вебвизор и карта кликов).
// Не на проде (localhost, копии) вместо tag.js — заглушка: вызовы ym() пишутся в консоль и в window.ymLog,
// чтобы проверять цели, не засоряя статистику.
defined('ABSPATH') || exit;

const PR_METRIKA_ID = 98498523;

function pr_metrika_live(): bool {
	return wp_parse_url(home_url(), PHP_URL_HOST) === 'primerep.ru';
}

add_action('wp_head', function () {
	$id = PR_METRIKA_ID;
	if (!pr_metrika_live()) {
		echo "<script>window.ym=function(){(window.ymLog=window.ymLog||[]).push([].slice.call(arguments));console.debug('ym',...arguments)};</script>\n";
		return;
	}
	// data-no-minify / data-cfasync: W3 Total Cache и другие оптимизаторы не трогают этот код
	echo <<<HTML
<!-- Yandex.Metrika counter -->
<script data-no-minify="1" data-cfasync="false">
(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
m[i].l=1*new Date();
for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
ym($id, "init", {clickmap:true, trackLinks:true, accurateTrackBounce:true, webvisor:true});
</script>
<!-- /Yandex.Metrika counter -->

HTML;
}, 2);

add_action('wp_body_open', function () {
	if (!pr_metrika_live()) return;
	echo '<noscript><div><img src="https://mc.yandex.ru/watch/' . PR_METRIKA_ID . '" style="position:absolute;left:-9999px" alt=""></div></noscript>' . "\n";
});
