<?php
/**
 * Plugin Name: Local: no outgoing mail
 * Description: Локальная копия не отправляет письма (формы, уведомления). Письма пишутся в debug-лог.
 */
add_filter( 'pre_wp_mail', function ( $return, $atts ) {
	error_log( '[local-no-mail] blocked mail to ' . ( is_array( $atts['to'] ) ? implode( ',', $atts['to'] ) : $atts['to'] ) . ': ' . $atts['subject'] );
	return true;
}, 1, 2 );
