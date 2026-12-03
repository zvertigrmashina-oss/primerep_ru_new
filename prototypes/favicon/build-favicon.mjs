// Фавикон Primerep: буква «P» узким капсом и синяя полоса (мотив .hl) на тёмном скруглённом квадрате.
// Запуск: node prototypes/favicon/build-favicon.mjs → public_html/wp-content/themes/primerep/assets/img/icons/
// Пишет favicon.svg, PNG 16/32/48/180/192/512, favicon.ico (16+32+48). Нужен Google Chrome (headless).
import { writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../../public_html/wp-content/themes/primerep/assets/img/icons');
const tmp = join(here, '.tmp');
mkdirSync(out, { recursive: true }); mkdirSync(tmp, { recursive: true });
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// 64×64: фон #1a1917 (шапка сайта), буква #ede8df, полоса #00abeb (акцент сайта)
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="#1a1917"/>
<path fill="#ede8df" fill-rule="evenodd" d="M20 10.5H35.2C42.2 10.5 46.8 15.4 46.8 22.4C46.8 29.4 42.2 34.3 35.2 34.3H29.4V46H20ZM29.4 18.6V26.2H34.4C36.6 26.2 37.9 24.7 37.9 22.4C37.9 20.1 36.6 18.6 34.4 18.6Z"/>
<rect x="14" y="46" width="36" height="7.5" fill="#00abeb"/>
</svg>
`;
writeFileSync(join(out, 'favicon.svg'), svg);

const sizes = [16, 32, 48, 180, 192, 512];
const png = {};
for (const s of sizes) {
  // для iPhone (180) — без скругления: iOS скругляет сам, а прозрачные углы он заливает чёрным
  const art = s === 180 ? svg.replace('rx="14"', 'rx="0"') : svg;
  const page = join(tmp, `i${s}.html`), file = join(out, s === 180 ? 'apple-touch-icon.png' : `icon-${s}.png`);
  writeFileSync(page, `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:${s}px;height:${s}px}</style>${art}`);
  execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--default-background-color=00000000',
    `--window-size=${s},${s}`, `--screenshot=${file}`, `file://${page}`], { stdio: 'ignore' });
  png[s] = readFileSync(file);
}

// ICO с PNG внутри (16, 32, 48) — так его понимают все браузеры и Яндекс
const ico = [16, 32, 48];
const head = Buffer.alloc(6 + 16 * ico.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4);
let offset = head.length;
ico.forEach((s, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(png[s].length, e + 8); head.writeUInt32LE(offset, e + 12);
  offset += png[s].length;
});
writeFileSync(join(out, 'favicon.ico'), Buffer.concat([head, ...ico.map((s) => png[s])]));
rmSync(tmp, { recursive: true, force: true });
console.log('icons:', out);
