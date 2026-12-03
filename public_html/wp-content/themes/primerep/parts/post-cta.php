<?php
// Карточка-призыв в сетке статей. $args: kicker, title, text.
?>
<aside class="post-cta">
	<p class="kicker"><?= pr_html($args['kicker'] ?? '') ?></p>
	<p class="post-cta__t"><?= pr_html($args['title'] ?? '') ?></p>
	<p><?= pr_html($args['text'] ?? '') ?></p>
	<a class="btn btn--solid" href="<?= esc_url(home_url('/') . '#contact') ?>" data-lead-open>Оставить заявку</a>
</aside>
