"""Собирает mu-plugin с 301-редиректами старых тегов из plan.json.

Запуск: python3 make_redirects.py plan.json путь/к/primerep-tag-redirects.php
"""
import json, sys

plan = json.load(open(sys.argv[1], encoding='utf-8'))
esc = lambda s: s.replace('\\', '\\\\').replace("'", "\\'")
lines = ''.join(f"\t\t'{esc(k)}' => '{esc(v)}',\n" for k, v in sorted(plan['redirects'].items()))

php = """<?php
/**
 * Plugin Name: Primerep: редиректы старых тегов
 * Description: 301 со старых (объединённых) тегов на тематические. Срабатывает только когда WordPress отдаёт 404 на /tag/…
 * Сгенерировано make_redirects.py из plan.json — правьте план, а не этот файл.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'template_redirect', function () {
	if ( ! is_404() && ! is_feed() ) {
		return;
	}
	$path = rawurldecode( (string) wp_parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ) );
	if ( ! preg_match( '#^/tag/([^/]+)(?:/page/\\d+)?(/feed(?:/[a-z0-9]+)?)?/?$#u', $path, $m ) ) {
		return;
	}
	$old = function_exists( 'mb_strtolower' ) ? mb_strtolower( $m[1], 'UTF-8' ) : strtolower( $m[1] );
	$map = primerep_tag_redirect_map();
	if ( ! isset( $map[ $old ] ) ) {
		return;
	}
	wp_safe_redirect( home_url( '/tag/' . $map[ $old ] . '/' . ( empty( $m[2] ) ? '' : 'feed/' ) ), 301, 'Primerep tag redirects' );
	exit;
}, 1 );

function primerep_tag_redirect_map() {
	return array(
%s\t);
}
""" % lines

open(sys.argv[2], 'w', encoding='utf-8').write(php)
print('redirects:', len(plan['redirects']), '->', sys.argv[2])
