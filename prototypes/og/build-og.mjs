// Обложки для соцсетей 1200×630 (og:image) в стиле сайта: статуя в полосах света, узкий капс, синяя полоса.
// Запуск: node prototypes/og/build-og.mjs  → public_html/wp-content/themes/primerep/assets/img/og/*.jpg
// Нужен Google Chrome (headless) и sips (macOS).
import { writeFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const theme = resolve(here, '../../public_html/wp-content/themes/primerep');
const out = join(theme, 'assets/img/og');
const tmp = join(here, '.tmp');
mkdirSync(out, { recursive: true }); mkdirSync(tmp, { recursive: true });
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// ==слово== — синяя полоса под ключевым словом, как на сайте
const cards = {
  home: { title: 'Удаление ==компромата==<br>и информации<br>из интернета', facts: [['90 000 ₽', 'за ссылку из Яндекса'], ['Без предоплаты', 'оплата после удаления'], ['NDA', 'к авторам не обращаемся']] },
  services: { title: 'Услуги<br>по ==удалению==<br>информации', facts: [['от 90 000 ₽', 'ссылка из Яндекса'], ['от 150 000 ₽', 'ссылка из Google'], ['от 100 000 ₽', 'материал с сайта']] },
  yandex: { title: 'Удаление ссылки<br>из ==Яндекса==', facts: [['90 000 ₽', 'за ссылку'], ['от 10 дней', 'срок деиндексации'], ['Без предоплаты', 'оплата по результату']] },
  google: { title: 'Удаление ссылки<br>из ==Google==', facts: [['от 150 000 ₽', 'за ссылку'], ['от 10 дней', 'срок деиндексации'], ['Без предоплаты', 'оплата по результату']] },
  sites: { title: 'Удаление<br>информации<br>==с сайтов==', facts: [['от 100 000 ₽', 'за материал'], ['от 10 дней', 'срок удаления'], ['Без предоплаты', 'оплата по результату']] },
  blog: { bg: `${theme}/assets/img/about-archive.webp`, pos: 'right -60px top 46%/auto 150%', title: 'Блог<br>об ==удалении==<br>информации', facts: [['Яндекс и Google', 'деиндексация ссылок'], ['СМИ и отзывы', 'удаление публикаций'], ['Фото и видео', 'без вашего согласия']] },
  cases: { bg: resolve(here, '../../docker/cases/udalenie-statej-iz-interneta.jpg'), pos: 'right -160px center/auto 100%', title: 'Кейсы:<br>удалено<br>==по закону==', facts: [['1350', 'клиентов за 5 лет'], ['85%', 'задач без суда'], ['NDA', 'имена скрыты']] },
  default: { title: 'Чистая<br>==репутация==<br>в интернете', facts: [['Без предоплаты', 'оплата после удаления'], ['от 10 дней', 'срок'], ['NDA', 'с первого дня']] },
};

const css = `
@import url('file://${theme}/assets/fonts/fonts.css');
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;overflow:hidden;background:#0b0b0a}
body{position:relative;font:400 18px/1.4 Onest,sans-serif;color:#ede8df;-webkit-font-smoothing:antialiased}
.bg{position:absolute;inset:0;background:var(--bg) var(--pos) no-repeat}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,#0b0b0a 0,#0b0b0a 40%,rgba(11,11,10,.72) 58%,rgba(11,11,10,0) 78%)}
.in{position:absolute;left:64px;top:56px;bottom:52px;width:700px;display:flex;flex-direction:column}
.logo{font:800 20px/1 'TikTok Sans';font-stretch:150%;letter-spacing:.06em}
h1{margin-top:auto;font:800 84px/.9 'TikTok Sans';font-stretch:75%;text-transform:uppercase;letter-spacing:.005em}
.hl{background:linear-gradient(transparent 58%,#0a86b8 58%,#0a86b8 88%,transparent 88%);padding:0 .06em;margin:0 -.06em}
.facts{display:grid;grid-template-columns:repeat(3,auto);justify-content:start;margin-top:34px;border-top:1px solid rgba(237,232,223,.22)}
.facts div{padding:16px 28px 0 0}
.facts div+div{padding-left:24px;border-left:1px solid rgba(237,232,223,.22)}
.facts b{display:block;font:700 30px/1 'TikTok Sans';font-stretch:75%;text-transform:uppercase;white-space:nowrap}
.facts span{display:block;margin-top:6px;font-size:16px;color:#b4ac9f;white-space:nowrap}
.url{margin-top:28px;font-size:16px;color:#b4ac9f}
.url b{color:#ede8df;font-weight:600}
`;

for (const [name, c] of Object.entries(cards)) {
  const title = c.title.replace(/==(.+?)==/g, '<span class="hl">$1</span>');
  const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="bg" style="--bg:url('file://${c.bg || theme + '/assets/img/statue-poster.webp'}');--pos:${c.pos || 'right -40px center/auto 112%'}"></div><div class="shade"></div>
<div class="in"><div class="logo">PRIMEREP</div><h1>${title}</h1>
<div class="facts">${c.facts.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>
<p class="url"><b>primerep.ru</b> · законное удаление информации</p></div></body></html>`;
  const page = join(tmp, `${name}.html`), png = join(tmp, `${name}.png`), jpg = join(out, `${name}.jpg`);
  writeFileSync(page, html);
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files',
    '--virtual-time-budget=4000', '--window-size=1200,630', `--screenshot=${png}`, `file://${page}`], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '86', png, '--out', jpg], { stdio: 'ignore' });
  if (existsSync(png)) unlinkSync(png);
  console.log('og:', jpg.replace(theme + '/', ''));
}
