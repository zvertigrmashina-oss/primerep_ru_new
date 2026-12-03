<?php
// Тексты по умолчанию — из согласованных макетов (inc/defaults.json собран из prototypes/).
// Используются, пока поле в админке пустое, и при первичном заполнении полей.
defined('ABSPATH') || exit;

function pr_defaults(): array {
	static $d = null;
	if ($d === null) $d = json_decode(file_get_contents(__DIR__ . '/defaults.json'), true) ?: [];
	return $d;
}
