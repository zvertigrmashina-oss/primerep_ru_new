import csv, re, sys, collections
from urllib.parse import unquote
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

S = sys.argv[1]
OUT = sys.argv[2]

# Целевые теги: ключ -> (название, slug, term_id существующего тега или None)
TARGETS = {
    'reputation':   ('Защита репутации',            'zashhita-reputaczii'),
    'hr':           ('HR-репутация',                'hr-reputacziya'),
    'orm':          ('Управление репутацией',       'upravlenie-reputacziej'),
    'business':     ('Деловая репутация',           'delovaya-reputacziya'),
    'removal':      ('Удаление информации',         'udalenie-informaczii'),
    'articles':     ('Удаление статей из СМИ',      'udalenie-statej'),
    'kompromat':    ('Удаление компромата',         'udalenie-kompromata'),
    'reviews':      ('Удаление отзывов и негатива', 'udalenie-otzyvov'),
    'serp':         ('Удаление из поисковой выдачи','deindeksacziya'),
    'forgotten':    ('Право на забвение',           'pravo-na-zabvenie'),
    'pd':           ('Персональные данные',         'personalnye-dannye'),
    'consent':      ('Отзыв согласия на обработку ПДн', 'otzyv-soglasiya-na-obrabotku-personalnyh-dannyh'),
    'self':         ('Удалить данные о себе',       'udalit-dannye-o-sebe'),
    'media':        ('Фото и видео без согласия',   'foto-i-video-bez-soglasiya'),
    'security':     ('Информационная безопасность', 'informaczionnaya-bezopasnost'),
    'attacks':      ('Информационные атаки',        'informaczionnye-ataki'),
    'legal':        ('Юридическая защита',          'yuridicheskaya-zashhita'),
    'messengers':   ('Мессенджеры и соцсети',       'messendzhery'),
    'bellingcat':   ('bellingcat удаление информации', 'bellingcat-udalenie-informaczii'),
}

# Правила по порядку: первое совпадение побеждает
RULES = [
    ('bellingcat', r'bellingcat'),
    ('legal',      r'финмониторинг'),
    ('business',   r'кредитн'),
    ('security',   r'серверы|открытые источники|родительск'),
    ('messengers', r'модерац'),
    ('removal',    r'хостинг'),
    ('legal',      r'смарт-контракт'),
    ('consent',    r'отзыв\w*\s+(персональн|согласи)|согласи\w* на обработку|отзыв пдн'),
    ('hr',         r'\bhr\b|hr-|сотрудник|работодател|hh\b|найм|кадров|employer'),
    ('forgotten',  r'забвени'),
    ('pd',         r'персональн|пдн|152-фз|gdpr|ccpa|coppa|личн\w* данн|биометри|паспорт'),
    ('self',       r'о себе|себя|цифров\w* след|своих данн|данные из интернета|удален\w* данн|удалить данн|удалить все данн|аккаунт'),
    ('media',      r'фото|видео|youtube|content id|deepfake|дипфейк|изображен|интим'),
    ('messengers', r'telegram|телеграм|whatsapp|viber|мессендж|vk\b|вконтакт|instagram|инстаграм|tiktok|тикток|соцсет|социальн\w* сет|одноклассник|facebook|twitter|\bпост\b|пост\w* в'),
    ('reviews',    r'отзыв|негатив|комментар|otzovik|рейтинг|google maps|яндекс карт|2гис'),
    ('kompromat',  r'компромат|kompromat|сливы|слив\b|слили'),
    ('attacks',    r'атак|черн\w* pr|фейк|клевет|кибербулл|травл|шантаж|вымогат|дезинформ|кризисн|\bбот|провокац'),
    ('articles',   r'стат[ьеия]|новост|сми\b|публикац|газет|gazeta|lenta|meduza|kommersant|коммерсант|forbes|mk\.ru|ura ru|versia|crimerussia|the insider|business gazeta|рбк|rbc|telegraf|телеграф|википеди|wikipedia|опровержени|журналист|издани|медиа'),
    ('serp',       r'поиск|выдач|яндекс|yandex|google|гугл|индекс|robots|noindex|nofollow|canonical|кэш|кеш|search console|seo|редирект|htaccess|wayback|архив|ссыл|serp'),
    ('security',   r'безопасн|утечк|шифрован|защит\w* данн|конфиденц|приватн|кибер|хакер|взлом|big data|iot|утечек|vpn|пароль|фишинг|qkd|криптограф|end-to-end|даркнет'),
    ('legal',      r'юрид|\bправ|суд|закон|фз\b|претенз|\bиск\b|досудеб|\bркн|роскомнадзор|dmca|авторск|жалоб|диффамац|уголовн|кодекс|адвокат'),
    ('business',   r'делов|бизнес|бренд|компани|финансов|b2b|due diligence|корпорат|предпри|инвест|банк'),
    ('orm',        r'serm|orm\b|управлен\w* репутац|репутационн\w* менедж|мониторинг|онлайн-репутац|репутаци\w* в (интернет|сети)|имидж|pr\b|пиар'),
    ('reputation', r'репутац'),
    ('removal',    r'удален|удалить|убрать|удаляет|информаци|контент|упоминан|блокиров|заблокир'),
]
RULES = [(k, re.compile(p, re.I)) for k, p in RULES]

tags = []
with open(f'{S}/tags.tsv', encoding='utf-8') as f:
    for r in csv.DictReader(f, delimiter='\t'):
        r['term_id'] = int(r['term_id']); r['pub'] = int(r['pub']); r['count'] = int(r['count'])
        r['slug_dec'] = unquote(r['slug'])
        tags.append(r)
posts_of = collections.defaultdict(set)
with open(f'{S}/tag_posts.tsv', encoding='utf-8') as f:
    for line in f:
        t, p = line.split('\t'); posts_of[int(t)].add(int(p))

slug_to_tag = {t['slug_dec']: t for t in tags}
# Существующий тег, который станет целевым (переименуем/сменим slug), если slug не совпал
ALT = {'business': 'деловая репутация', 'articles': 'удаление статей', 'kompromat': 'удаление компромата',
       'reviews': 'удаление отзывов', 'self': 'удалить данные о себе', 'messengers': 'мессенджеры'}
name_to_tag = {t['name'].lower(): t for t in tags}
target_existing = {}
for k, (name, slug) in TARGETS.items():
    target_existing[k] = slug_to_tag.get(slug) or name_to_tag.get(ALT.get(k, name.lower()))

own = {v['term_id']: k for k, v in target_existing.items() if v}

def classify(t):
    if t['term_id'] in own:
        return own[t['term_id']]
    for k, rx in RULES:
        if rx.search(t['name']):
            return k
    return None

rows = []
after = collections.defaultdict(set)
for t in tags:
    k = classify(t)
    ex = target_existing.get(k) if k else None
    if t['pub'] == 0:
        action, why = 'Удалить', 'нет опубликованных статей'
    elif k is None:
        action, why = ('Удалить', 'одна статья, тема не подходит ни к одному целевому тегу') if t['pub'] == 1 else ('Проверить', 'не подошло ни одно правило')
    elif ex is not None and ex['term_id'] == t['term_id']:
        action, why = 'Оставить (целевой)', ''
    else:
        action, why = 'Объединить', f'статьи получат тег «{TARGETS[k][0]}»'
    if action in ('Оставить (целевой)', 'Объединить') and k:
        after[k] |= posts_of[t['term_id']]
    rows.append({**t, 'action': action, 'target': TARGETS[k][0] if k and action != 'Удалить' else '', 'tkey': k, 'why': why})

# --- Excel ---
wb = openpyxl.Workbook()
bold = Font(bold=True)
hdr_fill = PatternFill('solid', fgColor='DDE7F0')
fills = {'Оставить (целевой)': 'D9EAD3', 'Объединить': 'FFF2CC', 'Удалить': 'F4CCCC', 'Проверить': 'CFE2F3'}

def sheet(ws, header, data, widths):
    ws.append(header)
    for c in ws[1]:
        c.font = bold; c.fill = hdr_fill; c.alignment = Alignment(wrap_text=True, vertical='top')
    for d in data: ws.append(d)
    for i, w in enumerate(widths, 1): ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = 'A2'; ws.auto_filter.ref = ws.dimensions

ws = wb.active; ws.title = 'Целевые теги'
data = []
for k, (name, slug) in TARGETS.items():
    ex = target_existing[k]
    src = [r for r in rows if r['tkey'] == k and r['action'] in ('Объединить', 'Оставить (целевой)')]
    data.append([name, slug,
                 f"есть (id {ex['term_id']}, было «{ex['name']}»)" if ex else 'создать новый',
                 ex['pub'] if ex else 0, len(after[k]), len(src)])
data.sort(key=lambda d: -d[4])
sheet(ws, ['Целевой тег', 'Slug (URL /tag/…/)', 'Существующий тег', 'Статей сейчас', 'Статей после объединения', 'Сколько тегов вливается'], data, [34, 40, 42, 14, 16, 16])

ws2 = wb.create_sheet('Все теги')
order = {'Проверить': 0, 'Оставить (целевой)': 1, 'Объединить': 2, 'Удалить': 3}
rows_sorted = sorted(rows, key=lambda r: (order[r['action']], r['target'], -r['pub'], r['name'].lower()))
sheet(ws2, ['ID', 'Тег', 'Slug', 'Статей', 'Действие', 'Целевой тег', 'Пояснение', 'Решение (✓ / ✗ / другой тег)'],
      [[r['term_id'], r['name'], r['slug_dec'], r['pub'], r['action'], r['target'], r['why'], ''] for r in rows_sorted],
      [8, 46, 46, 8, 18, 30, 44, 26])
for row in ws2.iter_rows(min_row=2):
    row[4].fill = PatternFill('solid', fgColor=fills[row[4].value])

ws3 = wb.create_sheet('Как это работает')
notes = [
    'Что делаем: из 1 009 тегов оставляем около 20 тематических. Страницы тегов остаются закрыты от индексации (noindex).',
    '«Оставить (целевой)» — тег остаётся, при необходимости переименовываем (см. лист «Целевые теги»).',
    '«Объединить» — статьям с этим тегом добавляется целевой тег, сам тег удаляется.',
    '«Удалить» — тег пустой или стоит на одной статье и не относится ни к одной теме. Статья остаётся, теряет только этот тег.',
    '«Проверить» — правила не сработали, нужно решение вручную.',
    'URL статей не меняются: в адресе статьи есть рубрика, но нет тега.',
    'Страницы удалённых тегов начнут отдавать 404. Они закрыты от индексации, поэтому трафик не теряется. Внешние ссылки на них можно проверить в Вебмастере.',
    'Колонка «Решение»: поставьте ✗, если с действием не согласны, или впишите другой целевой тег.',
    'Распределение сделано автоматически по ключевым словам в названии тега — стоит пробежать глазами лист «Все теги» с фильтром по «Целевой тег».',
]
for n in notes: ws3.append([n])
ws3.column_dimensions['A'].width = 140
wb.save(OUT)

c = collections.Counter(r['action'] for r in rows)
print(dict(c))
print('posts with >=1 target tag after:', len(set().union(*after.values())), 'of', len(set().union(*posts_of.values())))
for d in data: print(d[4], d[0], '|', d[2])
print('--- check:', [(r['name'], r['pub']) for r in rows if r['action'] == 'Проверить'])

if len(sys.argv) > 3:
    for k in TARGETS:
        names = [r['name'] for r in rows if r['tkey'] == k and r['action'] == 'Объединить']
        print(f'\n## {TARGETS[k][0]} ({len(names)}):', '; '.join(names[:45]))
    print('\n## Удалить (одна статья, без темы):', '; '.join(r['name'] for r in rows if r['action']=='Удалить' and r['pub']==1)[:3000])


# --- Выгрузка плана для применения и карты редиректов ---
import json, os
OUTDIR = os.path.dirname(os.path.abspath(OUT))
plan = {'targets': [], 'merge': [], 'delete': []}
for k, (name, slug) in TARGETS.items():
    ex = target_existing[k]
    plan['targets'].append({'key': k, 'name': name, 'slug': slug,
                            'term_id': ex['term_id'] if ex else None,
                            'old_name': ex['name'] if ex else None})
for r in rows:
    if r['action'] == 'Объединить':
        plan['merge'].append({'term_id': r['term_id'], 'name': r['name'], 'target': r['tkey']})
    elif r['action'] == 'Удалить':
        plan['delete'].append({'term_id': r['term_id'], 'name': r['name']})
redirects = {}
for r in rows:
    if r['action'] == 'Объединить':
        redirects[r['slug_dec'].lower()] = TARGETS[r['tkey']][1]
for t in plan['targets']:
    ex = target_existing[t['key']]
    if ex and ex['slug_dec'].lower() != t['slug']:
        redirects[ex['slug_dec'].lower()] = t['slug']
plan['redirects'] = redirects
with open(os.path.join(OUTDIR, 'tags-cleanup', 'plan.json'), 'w', encoding='utf-8') as f:
    json.dump(plan, f, ensure_ascii=False, indent=1)
print('plan.json:', {k: len(v) for k, v in plan.items()})
# редирект на самого себя не нужен (slug станет целевым)
tslugs = {t['slug'] for t in plan['targets']}
plan['redirects'] = {k: v for k, v in plan['redirects'].items() if k not in tslugs}
with open(os.path.join(OUTDIR, 'tags-cleanup', 'plan.json'), 'w', encoding='utf-8') as f:
    json.dump(plan, f, ensure_ascii=False, indent=1)
print('redirects after self-filter:', len(plan['redirects']), '| target slugs taken by other tags:', sorted(s for s in tslugs if any(r['slug_dec'].lower() == s and r['action'] != 'Оставить (целевой)' for r in rows)))
