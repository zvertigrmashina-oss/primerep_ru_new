<?php
// Текстовая страница (политика, соглашение и прочие обычные страницы).
the_post();
pr_body_class('page--text');
$toc = [];
$content = pr_clean_content(apply_filters('the_content', get_the_content()));
// старые юридические тексты: заголовки разделов — «<strong>1. Название</strong><br>»
$content = preg_replace_callback('/<strong>\s*(\d+)\.\s+([^<]+?)\s*<\/strong>(\s*<br\s*\/?>)*/u', function ($m) use (&$toc) {
	$toc[] = ['s' . $m[1], $m[1] . '. ' . $m[2]];
	return '</p><h2 id="s' . $m[1] . '">' . $m[1] . '. ' . $m[2] . '</h2><p>';
}, $content);
$content = preg_replace('/(<br\s*\/?>\s*){1,2}/', '</p><p>', $content);
$content = preg_replace('/<strong>\s*\/?\s*<\/strong>/', '', $content);
$content = preg_replace('/<p>\s*<\/p>/', '', $content);
if (!$toc) [$content, $toc] = pr_toc($content, 's');
get_header();
?>

	<section class="hero room page-hero page-hero--short" id="top">
		<div class="wrap hero__inner">
			<?php pr_crumbs([['Главная', home_url('/')], [get_the_title(), get_permalink()]]); ?>
			<h1 class="article-title"><?= esc_html(get_the_title()) ?></h1>
			<p class="article-meta"><span>Primerep</span><span>Редакция от <time datetime="<?= esc_attr(get_the_modified_date('Y-m-d')) ?>"><?= esc_html(get_the_modified_date('j F Y')) ?></time></span></p>
		</div>
	</section>

	<section class="paper article-sec">
		<div class="wrap">
			<div class="article-grid">
				<aside class="toc toc--plain" aria-label="Разделы">
					<?php if ($toc) : ?>
					<p class="toc__h">Разделы</p>
					<ol>
						<?php foreach ($toc as [$id, $t]) : ?><li><a href="#<?= esc_attr($id) ?>"><?= esc_html($t) ?></a></li><?php endforeach; ?>
					</ol>
					<?php endif; ?>
				</aside>
				<article class="prose prose--legal">
					<?= $content ?>
				</article>
			</div>
		</div>
	</section>

<?php get_footer();
