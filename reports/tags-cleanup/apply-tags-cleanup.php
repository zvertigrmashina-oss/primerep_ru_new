<?php
/**
 * Чистка тегов по plan.json.
 *
 * Запуск:   wp eval-file apply-tags-cleanup.php /путь/к/plan.json
 * Пробный:  DRY=1 wp eval-file apply-tags-cleanup.php /путь/к/plan.json
 *
 * Порядок: создаём недостающие целевые теги → переносим статьи и удаляем объединяемые теги →
 * удаляем лишние теги → переименовываем целевые теги и меняем им slug.
 * Каждый тег сверяется по ID и названию; если на сайте тег другой, он пропускается.
 */

if ( empty( $args[0] ) || ! is_readable( $args[0] ) ) {
	WP_CLI::error( 'Укажите путь к plan.json: wp eval-file apply-tags-cleanup.php /path/plan.json' );
}
$plan = json_decode( file_get_contents( $args[0] ), true );
if ( ! is_array( $plan ) || empty( $plan['targets'] ) ) {
	WP_CLI::error( 'plan.json не прочитан' );
}

$dry   = getenv( 'DRY' ) === '1';
$tax   = 'post_tag';
$stats = array( 'created' => 0, 'merged' => 0, 'posts_tagged' => 0, 'deleted' => 0, 'renamed' => 0, 'skipped' => 0 );
WP_CLI::log( $dry ? '--- ПРОБНЫЙ ЗАПУСК, изменений нет ---' : '--- Применяю ---' );

/** Тег существует и называется так же, как в плане. */
$check = function ( $id, $name ) use ( $tax, &$stats ) {
	$t = get_term( (int) $id, $tax );
	if ( ! $t || is_wp_error( $t ) ) {
		WP_CLI::warning( "нет тега id=$id «{$name}», пропускаю" );
		$stats['skipped']++;
		return null;
	}
	if ( $t->name !== $name ) {
		WP_CLI::warning( "id=$id называется «{$t->name}», а в плане «{$name}», пропускаю" );
		$stats['skipped']++;
		return null;
	}
	return $t;
};

wp_defer_term_counting( true );

// 1. Целевые теги
$tid = array();
foreach ( $plan['targets'] as $t ) {
	if ( $t['term_id'] ) {
		if ( $check( $t['term_id'], $t['old_name'] ) ) {
			$tid[ $t['key'] ] = (int) $t['term_id'];
		}
		continue;
	}
	$found = get_term_by( 'slug', $t['slug'], $tax );
	if ( $found ) {
		$tid[ $t['key'] ] = (int) $found->term_id;
		continue;
	}
	if ( $dry ) {
		$tid[ $t['key'] ] = -1;
		WP_CLI::log( "создам тег «{$t['name']}» ({$t['slug']})" );
		$stats['created']++;
		continue;
	}
	$r = wp_insert_term( $t['name'], $tax, array( 'slug' => $t['slug'] ) );
	if ( is_wp_error( $r ) ) {
		WP_CLI::error( "не создан тег «{$t['name']}»: " . $r->get_error_message() );
	}
	$tid[ $t['key'] ] = (int) $r['term_id'];
	$stats['created']++;
}

// 2. Объединение
foreach ( $plan['merge'] as $m ) {
	if ( empty( $tid[ $m['target'] ] ) || ! $check( $m['term_id'], $m['name'] ) ) {
		continue;
	}
	$objects = get_objects_in_term( (int) $m['term_id'], $tax );
	if ( ! $dry ) {
		foreach ( (array) $objects as $post_id ) {
			wp_set_object_terms( (int) $post_id, array( $tid[ $m['target'] ] ), $tax, true );
		}
		wp_delete_term( (int) $m['term_id'], $tax );
	}
	$stats['posts_tagged'] += count( (array) $objects );
	$stats['merged']++;
}

// 3. Удаление
foreach ( $plan['delete'] as $d ) {
	if ( ! $check( $d['term_id'], $d['name'] ) ) {
		continue;
	}
	if ( ! $dry ) {
		wp_delete_term( (int) $d['term_id'], $tax );
	}
	$stats['deleted']++;
}

// 4. Переименование целевых
foreach ( $plan['targets'] as $t ) {
	if ( empty( $tid[ $t['key'] ] ) || $tid[ $t['key'] ] < 0 ) {
		continue;
	}
	$cur = get_term( $tid[ $t['key'] ], $tax );
	if ( $cur->name === $t['name'] && urldecode( $cur->slug ) === $t['slug'] ) {
		continue;
	}
	WP_CLI::log( "«{$cur->name}» ({$cur->slug}) → «{$t['name']}» ({$t['slug']})" );
	if ( ! $dry ) {
		$r = wp_update_term( $cur->term_id, $tax, array( 'name' => $t['name'], 'slug' => $t['slug'] ) );
		if ( is_wp_error( $r ) ) {
			WP_CLI::warning( 'не переименован: ' . $r->get_error_message() );
			continue;
		}
	}
	$stats['renamed']++;
}

wp_defer_term_counting( false );
if ( ! $dry ) {
	$all = get_terms( array( 'taxonomy' => $tax, 'hide_empty' => false, 'fields' => 'tt_ids' ) );
	wp_update_term_count_now( $all, $tax );
	wp_cache_flush();
}

foreach ( $stats as $k => $v ) {
	WP_CLI::log( str_pad( $k, 14 ) . $v );
}
WP_CLI::success( $dry ? 'Пробный запуск завершён' : 'Готово' );
