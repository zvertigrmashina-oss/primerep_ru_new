<?php
// Статья блога или кейс (записи рубрики «Кейсы»).
the_post();
$post = get_post();
if (pr_is_case($post)) { get_template_part('parts/case'); return; }

pr_body_class('page--article');
$cat = pr_primary_cat($post);
$cat_url = $cat ? get_category_link($cat) : pr_blog_url();
[$content, $toc] = pr_toc(pr_clean_content(apply_filters('the_content', get_the_content())));
$GLOBALS['pr_post_faq'] = pr_content_faq($content); // для FAQPage в <head>
$services = pr_services();
$svc_main = $services[0] ?? null;

// карточка услуг — перед четвёртым разделом статьи
if (count($services) >= 2) {
	ob_start(); ?>
	<aside class="inline-svc" aria-label="Услуга по теме статьи">
		<p class="kicker">Сделаем за вас</p>
		<p class="inline-svc__t">Удалим ссылку из выдачи без риска для репутации</p>
		<ul>
			<?php foreach (array_slice($services, 0, 2) as $s) : ?><li><a href="<?= esc_url($s['url']) ?>"><?= esc_html($s['name']) ?></a><span class="num"><?= esc_html($s['price']) ?></span></li><?php endforeach; ?>
		</ul>
		<p class="inline-svc__note">Без предоплаты: платите после деиндексации. Гарантия в договоре.</p>
	</aside>
	<?php
	$box = ob_get_clean();
	$n = 0;
	$content = preg_replace_callback('/<h2 id=/', function ($m) use (&$n, $box) { return ++$n === 4 ? $box . "\n" . $m[0] : $m[0]; }, $content);
}

// «Читайте также»: та же рубрика, свежие
$related = get_posts(['numberposts' => 3, 'post__not_in' => [$post->ID], 'category__in' => $cat ? [$cat->term_id] : [], 'post_status' => 'publish']);
get_header();
?>
	<div class="read-progress" aria-hidden="true"><i data-read-progress></i></div>
	<section class="hero room page-hero page-hero--short page-hero--article" id="top">
		<div class="wrap hero__inner">
			<?php pr_crumbs(array_filter([['Главная', home_url('/')], ['Блог', pr_blog_url()], $cat ? [$cat->name, $cat_url] : null, [get_the_title(), get_permalink()]])); ?>
			<?php if ($cat) : ?><a class="chip chip--on" href="<?= esc_url($cat_url) ?>"><?= esc_html($cat->name) ?></a><?php endif; ?>
			<h1 class="article-title"><?= esc_html(get_the_title()) ?></h1>
			<p class="article-meta">
				<span><?= esc_html(get_the_author()) ?></span>
				<time datetime="<?= esc_attr(get_the_date('Y-m-d')) ?>"><?= esc_html(get_the_date('j F Y')) ?></time>
				<span><?= esc_html(pr_minutes($post)) ?></span>
			</p>
		</div>
	</section>

	<section class="paper article-sec">
		<div class="wrap">
			<?php if (has_post_thumbnail()) : ?><figure class="article-cover"><?php the_post_thumbnail('large', ['alt' => get_the_title(), 'sizes' => '(min-width: 1360px) 1280px, 100vw', 'fetchpriority' => 'high', 'loading' => 'eager']); ?></figure><?php endif; ?>
			<div class="article-grid">
				<aside class="toc" aria-label="Содержание">
					<?php if ($toc) : ?>
					<p class="toc__h">Содержание</p>
					<ol>
						<?php foreach ($toc as [$id, $t]) : ?><li><a href="#<?= esc_attr($id) ?>"><?= esc_html($t) ?></a></li><?php endforeach; ?>
					</ol>
					<?php endif; ?>
					<?php if ($svc_main) : ?>
					<a class="toc__svc" href="<?= esc_url($svc_main['url']) ?>">
						<span class="kicker">Услуга</span>
						<span class="toc__svc-name"><?= esc_html($svc_main['name']) ?></span>
						<span class="num"><?= esc_html($svc_main['price']) ?></span>
					</a>
					<?php endif; ?>
				</aside>
				<article class="prose">
					<?= $content ?>
					<footer class="article-foot">
						<p>Автор: <b><?= esc_html(get_the_author()) ?></b> · обновлено <time datetime="<?= esc_attr(get_the_modified_date('Y-m-d')) ?>"><?= esc_html(get_the_modified_date('j F Y')) ?></time></p>
						<div class="share">
							<span>Поделиться:</span>
							<a href="https://t.me/share/url?url=<?= rawurlencode(get_permalink()) ?>" rel="noopener">Telegram</a>
							<a href="https://vk.com/share.php?url=<?= rawurlencode(get_permalink()) ?>" rel="noopener">ВКонтакте</a>
						</div>
					</footer>
				</article>
			</div>
		</div>
	</section>

	<?php pr_cta_band('Нужно убрать страницу из выдачи?', 'Пришлите ссылку, и за 15 минут скажем, что удаляется законно, за какой срок и сколько это стоит. Оплата только после результата.'); ?>

	<?php if ($related) : ?>
	<section class="paper paper--deep sec">
		<div class="wrap">
			<div class="split split--quiet">
				<h2 class="h2 h2--quiet">Читайте также</h2>
				<a class="textlink" href="<?= esc_url(pr_blog_url()) ?>">Все статьи</a>
			</div>
			<div class="post-grid">
				<?php foreach ($related as $p) pr_post_card($p); ?>
			</div>
		</div>
	</section>
	<?php endif; ?>

<?php get_footer();
