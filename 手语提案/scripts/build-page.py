"""Build the user's Word proposal presentation while retaining the current hero."""
from pathlib import Path
from zipfile import ZipFile
from html import escape
import base64
import json
import re
import xml.etree.ElementTree as ET
from market_charts import render_market_panels

root = Path(__file__).resolve().parent.parent
page = root / 'index.html'
source = page.read_text()
hero_title = '让理解从一次抬手开始'
hero_english = 'Let understanding begin with a raised hand.'
head = source[:source.index('</head>')]
head = re.sub(r'\s*<style id="(?:learning-styles|site-theme|proposal-styles)">.*?</style>', '', head, flags=re.S)
head = re.sub(r'<title>.*?</title>', f'<title>手话 · {hero_title}</title>', head, count=1, flags=re.S)
head = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{hero_title}">', head, count=1)
hero = re.search(r'<section class="hero".*?</section>', source, re.S).group()
hero = re.sub(r'aria-label="[^"]*"', f'aria-label="{hero_title}"', hero, count=1)
hero = re.sub(r'<h1>.*?</h1>', '<h1><span>让理解</span><span>从一次抬手开始</span></h1>', hero, count=1, flags=re.S)
hero = re.sub(r'<p lang="en">.*?</p>', f'<p lang="en">{hero_english}</p>', hero, count=1, flags=re.S)
# The foreground red/black hands were removed at the user's request.
hero = re.sub(r'\s*<div class="hands-frame">.*?</div>', '', hero, flags=re.S)
hero = re.sub(r'\s*<!-- hand-wall:start -->.*?<!-- hand-wall:end -->', '', hero, flags=re.S)
hero = re.sub(r'\s*<!-- hero-orb:start -->.*?<!-- hero-orb:end -->', '', hero, flags=re.S)
hero = re.sub(r'\s*<!-- hero-brand:start -->.*?<!-- hero-brand:end -->', '', hero, flags=re.S)
hero = hero.replace('<div class="copy">', '<div class="copy">\n        <!-- hero-orb:start --><div id="hero-orb" class="hero-orb" aria-hidden="true" inert></div><!-- hero-orb:end -->', 1)
hand_photos = json.loads((root / 'assets/hand-wall/sources.json').read_text())
wall_items = []
for photo in hand_photos:
    encoded = base64.b64encode((root / 'assets/hand-wall' / photo['file']).read_bytes()).decode()
    wall_items.append({'image': f'data:image/jpeg;base64,{encoded}', 'title': photo['title'], 'position': photo['position']})
wall_json = json.dumps(wall_items, ensure_ascii=False).replace('<', '\\u003c')
wall = f'\n    <!-- hand-wall:start --><div id="hero-hand-wall" class="hero-hand-wall" aria-hidden="true" inert></div><script type="application/json" id="hand-wall-items">{wall_json}</script><!-- hand-wall:end -->'
brand = '\n    <!-- hero-brand:start --><div id="hero-circular-brand" class="hero-circular-brand"><span class="hero-brand-fallback">手语 Hand Talking</span></div><!-- hero-brand:end -->'
hero = hero[:hero.index('>')+1] + wall + brand + hero[hero.index('>')+1:]
logos = json.loads((root / 'assets/competitor-logos/sources.json').read_text())
ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
with ZipFile(root / 'assets/product-proposal.docx') as document:
    blocks = list(ET.fromstring(document.read('word/document.xml')).find('w:body', ns))

def plain(element):
    return ''.join(t.text or '' for t in element.findall('.//w:t', ns))

def text(index):
    return escape(plain(blocks[index]).strip())

def paragraph(index):
    return f'<p data-source-paragraph="{index}">{text(index)}</p>'

def image(filename, alt):
    asset = root / 'assets/proposal-images' / filename
    mime = 'image/jpeg' if asset.suffix == '.jpeg' else 'image/png'
    data = base64.b64encode(asset.read_bytes()).decode()
    return f'<button type="button" class="image-zoom" aria-label="放大：{escape(alt)}"><img src="data:{mime};base64,{data}" data-source-image="{filename}" alt="{escape(alt)}" decoding="async"></button>'

def tab(label, key, first=False):
    return f'<button type="button" role="tab" id="tab-{key}" aria-controls="panel-{key}" aria-selected="{str(first).lower()}" tabindex="{0 if first else -1}">{escape(label)}</button>'

market_points = []
for index in range(6, 10):
    title, content = plain(blocks[index]).split('：', 1)
    market_points.append(f'<li data-source-paragraph="{index}"><strong>{escape(title)}<span class="sr-only">：</span></strong><p>{escape(content)}</p></li>')
chart_labels = ['供需缺口现状', '公开采购案例对比', '市场空间与结构参照']
chart_tabs = ''.join(tab(label, f'chart-{i}', i == 0) for i, label in enumerate(chart_labels))
chart_panels = render_market_panels(root)

rows = blocks[16].findall('w:tr', ns)
# The user removed the experience-summary column for every product.
headers = ''.join(f'<th scope="col">{escape(plain(cell))}</th>' for cell in rows[0].findall('w:tc', ns)[:2])
table_rows = []
for row_index, row in enumerate(rows[1:]):
    cells = []
    for i, cell in enumerate(row.findall('w:tc', ns)[:2]):
        tag = 'th scope="row"' if i == 0 else 'td'
        end = 'th' if i == 0 else 'td'
        content = ''.join(f'<p>{escape(plain(p))}</p>' for p in cell.findall('w:p', ns) if plain(p))
        if i == 0:
            logo = logos[row_index]
            asset = root / 'assets/competitor-logos' / logo['file']
            mime = 'image/svg+xml' if asset.suffix == '.svg' else 'image/jpeg'
            encoded = base64.b64encode(asset.read_bytes()).decode()
            name = escape(plain(cell))
            content = f'<a class="competitor-logo-link" href="{escape(logo["source"])}" target="_blank" rel="noopener noreferrer" aria-label="{name}" title="{name}"><img class="competitor-logo" src="data:{mime};base64,{encoded}" alt="{name} Logo" width="48" height="48"><span class="sr-only">{name}</span></a>'
        cells.append(f'<{tag}>{content}</{end}>')
    table_rows.append(f'<tr data-product="{escape(logos[row_index]["name"])}">' + ''.join(cells) + '</tr>')

def product(start):
    title = re.sub(r'^\d+[.、．]\s*', '', text(start))
    return f'<article class="product-copy"><h4>{title}</h4>' + ''.join(paragraph(i) for i in range(start + 1, start + 4)) + '</article>'

details = [
    ('华夏手语通', 18, [], 'phones'),
    ('国家通用手语词典', 22, [('image4.jpeg', '国家通用手语词典首页'), ('image5.png', '国家通用手语词典视频页面'), ('image6.png', '国家通用手语词典图解页面')], 'phones three'),
    ('Lingvano', 28, [('image7.jpeg', 'Lingvano课程页面'), ('image8.jpeg', 'Lingvano练习页面')], 'phones'),
    ('ASL Bloom', 33, [('image9.png', 'ASL Bloom练习页面'), ('image10.jpeg', 'ASL Bloom课程页面')], 'phones'),
    ('Signs', 40, [('image11.png', 'Signs跟练页面'), ('image12.png', 'Signs首页')], 'landscapes'),
]
detail_panels = []
for label, start, pictures, css in details:
    media = ''.join(image(filename, alt) for filename, alt in pictures)
    group = text(17 if start < 27 else 27)
    media_html = f'<div class="product-images {css}">{media}</div>' if pictures else ''
    layout = 'detail-panel' if pictures else 'detail-panel detail-panel--text-only'
    detail_panels.append(f'<div class="competitor-detail-source {layout}" data-product="{escape(label)}">{media_html}<div class="detail-copy"><h3>{group}</h3>{product(start)}</div></div>')

# Roadmap copy supplied directly by the user after the original Word proposal.
roadmap = json.loads((root / 'assets/roadmap-content.json').read_text())
roadmap_stages = []
for index, stage in enumerate(roadmap['stages'], 1):
    roadmap_stages.append(f'''
      <li class="roadmap-stage"><article aria-labelledby="roadmap-stage-{index}">
        <header class="roadmap-stage__heading"><span class="roadmap-stage__phase">{escape(stage['phase'])}</span><h3 id="roadmap-stage-{index}">{escape(stage['title'])}</h3></header>
        <dl class="roadmap-stage__details">
          <div><dt>产品形态</dt><dd>{escape(stage['product'])}</dd></div>
          <div><dt>AI 能力</dt><dd>{escape(stage['ai'])}</dd></div>
        </dl>
      </article></li>''')

# Editorial outlook: local photos, original copy, and progressively enhanced cards.
outlook_photos = json.loads((root / 'assets/outlook/sources.json').read_text())
outlook_by_key = {photo['key']: photo for photo in outlook_photos}

def outlook_image(key):
    photo = outlook_by_key[key]
    encoded = base64.b64encode((root / 'assets/outlook' / photo['file']).read_bytes()).decode()
    return f'<img src="data:image/jpeg;base64,{encoded}" alt="{escape(photo["alt"])}" width="{photo["width"]}" height="{photo["height"]}" loading="lazy" decoding="async" style="object-position:{escape(photo["position"])}" data-outlook-image="{escape(photo["file"])}">'

outlook_cards = []
for item, key, headline in zip(roadmap['outlook'][:2], ['commercial', 'technology'], [('商业生态', '延伸'), ('数据与', '技术壁垒')]):
    outlook_cards.append(f'''<details class="future-card" data-future-key="{key}" data-headline-first="{headline[0]}" data-headline-second="{headline[1]}">
      <summary><span class="future-card-photo">{outlook_image(key)}</span>
        <span class="future-card-label"><strong>{escape(item['title'])}</strong><span class="future-card-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M6 6h12v12"/></svg></span></span>
      </summary>
      <p class="future-card-copy">{escape(item['text'])}</p>
    </details>''')
outlook_social = roadmap['outlook'][2]
outlook_html = f'''<section class="presentation-screen future-screen" id="future-outlook" aria-labelledby="future-title"><div class="screen-inner">
  <div class="screen-heading future-toolbar"><h2 id="future-title">未来展望</h2><p lang="en">FUTURE OUTLOOK</p></div>
  <div class="future-stage">
    <svg class="future-clip-defs" aria-hidden="true" focusable="false"><defs><clipPath id="future-portrait-cut" clipPathUnits="objectBoundingBox"><path d="M .055 0 H .945 Q 1 0 1 .045 V .955 Q 1 1 .945 1 H .25 Q .215 1 .195 .98 L .025 .81 Q 0 .788 0 .755 V .045 Q 0 0 .055 0 Z"/></clipPath></defs></svg>
    <div class="future-heading" id="future-feature-heading"><p class="future-eyebrow" lang="en">HAND TALKING · FUTURE</p><h3><span>抬手</span><span>即沟通</span></h3></div>
    <figure class="future-portrait" id="future-feature-image">{outlook_image('social')}</figure>
    <div class="future-cards">{''.join(outlook_cards)}</div>
    <article class="future-social" id="future-feature-copy" data-future-key="social"><h4>{escape(outlook_social['title'])}</h4><p>{escape(outlook_social['text'])}</p></article>
    <span class="sr-only" data-future-status role="status" aria-live="polite" aria-atomic="true"></span>
  </div>
</div></section>'''

# Keep the three supplied videos inside the portable HTML, with their own stills.
demo_items = json.loads((root / 'assets/product-demo/sources.json').read_text())
demo_panels = []
for index, item in enumerate(demo_items):
    video_data = base64.b64encode((root / 'assets/product-demo' / item['file']).read_bytes()).decode()
    poster_data = base64.b64encode((root / 'assets/product-demo' / item['poster']).read_bytes()).decode()
    poster_url = f'data:image/jpeg;base64,{poster_data}'
    label = escape(item['label'])
    key = f'demo-{index + 1}'
    demo_panels.append(f'''<div class="product-demo__panel" role="group" aria-roledescription="幻灯片" id="panel-{key}" aria-label="{index + 1} / {len(demo_items)}：{label}" data-demo-label="{label}"{'' if index == 0 else ' hidden'}>
      <video class="product-demo__video" controls playsinline preload="none" poster="{poster_url}" width="1280" height="720" aria-label="{label}演示视频" data-source-video="{escape(item['file'])}">
        <source src="data:video/mp4;base64,{video_data}" type="video/mp4">你的浏览器暂不支持视频播放。
      </video></div>''')
demo_html = f'''<div class="product-demo" id="demo" data-demo-carousel role="region" aria-roledescription="轮播" aria-label="产品演示视频">
  <div class="product-demo__panels">{''.join(demo_panels)}</div>
  <div class="product-demo__footer">
    <span class="product-demo__count" aria-hidden="true"><span data-demo-count>01</span><span> / {len(demo_items):02}</span></span>
    <div class="product-demo__progress" role="progressbar" aria-label="演示视频切换进度" aria-valuemin="0" aria-valuemax="{len(demo_items)}" aria-valuenow="1"><span data-demo-progress style="transform:scaleX({1 / len(demo_items)})"></span></div>
    <div class="product-demo__controls" role="group" aria-label="切换视频">
      <button type="button" data-demo-prev aria-label="上一个演示视频"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m7-7-7 7 7 7"/></svg></button>
      <button type="button" data-demo-next aria-label="下一个演示视频"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></button>
    </div>
    <span class="sr-only" data-demo-status aria-live="polite" aria-atomic="true">1 / {len(demo_items)}：{escape(demo_items[0]['label'])}</span>
  </div>
</div>'''

showcase_url = 'https://sign-practice-demo-20261203.tiledcashew128.chatgpt.site'
showcase_art = (root / 'assets/product-showcase/illustration.svg').read_text()
showcase_html = f'''<section class="presentation-screen showcase-screen" id="product-showcase" aria-labelledby="showcase-title"><div class="screen-inner">
  <div class="screen-heading"><h2 id="showcase-title">产品展示</h2><p>把理解，变成一次真实的练习</p></div>
  <div class="showcase-board">
    <div class="showcase-copy">
      <p class="showcase-kicker" lang="en">HAND TALKING / PLAYGROUND</p>
      <h3>抬起手，试试看</h3>
      <span class="showcase-outline" lang="en" aria-hidden="true">LET'S PRACTICE</span>
      <p class="showcase-description">从「你好」和「谢谢」开始，看示范、跟着练，<br>了解自己的动作反馈。</p>
      <a class="showcase-link" href="{showcase_url}" target="_blank" rel="noopener noreferrer">打开产品体验<svg viewBox="0 0 32 26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16q13-7 25-4M19 4l9 8-10 9"/></svg></a>
      <ol class="showcase-steps" aria-label="体验流程"><li><span aria-hidden="true">1</span>拆解示范</li><li><span aria-hidden="true">2</span>视觉跟练</li><li><span aria-hidden="true">3</span>纠偏报告</li></ol>
    </div>
    {showcase_art}
  </div>
</div></section>'''

content = f'''
<main id="proposal">
  <div class="definition-market" id="definition-market"><div class="transition-stage">
    <section class="presentation-screen definition-screen" id="definition" aria-labelledby="definition-title"><div class="definition-copy"><h2 id="definition-title">{text(1)}</h2><div id="definition-text">{paragraph(2)}</div></div><div id="definition-demo-source">{demo_html}</div></section>
    <section class="presentation-screen market-screen" id="market" aria-labelledby="market-title"><div class="screen-inner">
      <div class="screen-heading"><h2 id="market-title">{text(4)}</h2><p>{text(5)}</p></div>
      <div class="market-layout"><div class="market-points-area"><div id="market-flowing-menu"></div><ul class="market-points">{''.join(market_points)}</ul></div><div class="market-charts" data-tabs><div class="tab-list chart-tabs" role="tablist" aria-label="市场调研图表">{chart_tabs}</div><div class="chart-panels">{chart_panels}</div></div></div>
    </div></section>
  </div></div>
  <section class="presentation-screen overview-screen" id="competitors" aria-labelledby="competitors-title"><div class="screen-inner"><div class="screen-heading"><h2 id="competitors-title">{text(14)}</h2><p>{text(15)}</p></div><div class="competitor-explorer" id="competitor-carousel"></div><div class="table-scroll" tabindex="0" role="region" aria-label="竞品情况一览表"><table class="competitor-table"><colgroup><col class="product-column"><col class="position-column"></colgroup><thead><tr>{headers}</tr></thead><tbody>{''.join(table_rows)}</tbody></table></div><div class="competitor-details-fallback" id="competitor-details">{''.join(detail_panels)}</div></div></section>
  {showcase_html}
  <section class="presentation-screen roadmap-screen" id="roadmap" aria-labelledby="roadmap-title"><div class="screen-inner">
    <div class="screen-heading"><h2 id="roadmap-title">{text(49)}</h2></div>
    <div id="roadmap-timeline"></div>
    <div id="roadmap-static"><ol class="roadmap-stages" aria-label="产品演进的三个阶段">{''.join(roadmap_stages)}</ol></div>
  </div></section>
  {outlook_html}
  <section class="closing-screen" id="closing" aria-labelledby="closing-title"><div id="closing-fold"><div class="closing-fallback"><h2 id="closing-title">谢谢观看！</h2></div></div></section>
</main>
<dialog class="image-dialog" aria-label="文档图片大图"><button type="button" class="dialog-close" aria-label="关闭大图">关闭</button><img alt=""><p class="image-caption"></p></dialog>
'''
background = base64.b64encode((root / 'assets/backgrounds/blue-grain.jpg').read_bytes()).decode()
definition_font = base64.b64encode((root / 'assets/fonts/AlibabaPuHuiTi-3-85-Bold.woff2').read_bytes()).decode()
css = '\n'.join((root / 'assets' / name).read_text() for name in ['presentation-effects.css', 'proposal.css', 'market-charts.css', 'product-demo.css', 'product-showcase.css', 'future-outlook.css', 'site-background.css', 'brand-theme.css', 'section-transitions.css'])
css += f'\n@font-face{{font-family:"Alibaba PuHuiTi";src:url("data:font/woff2;base64,{definition_font}") format("woff2");font-weight:700;font-style:normal;font-display:swap}}'
css += f'\n:root{{--site-background:url("data:image/jpeg;base64,{background}")}}'
js = '\n'.join((root / 'assets' / name).read_text() for name in ['proposal.js', 'market-charts.js', 'market-motion.js', 'product-showcase.js', 'future-outlook.js'])
carousel_js = (root / 'assets/presentation-effects.js').read_text().replace('</script', '<\\/script')
chapter_js = (root / 'assets/section-transitions.js').read_text().replace('</script', '<\\/script')
page.write_text(head + '\n<style id="proposal-styles">\n' + css + '\n</style>\n</head>\n<body>\n' + hero + content + '\n<script id="section-transitions-ui">\n' + chapter_js + '\n</script>\n<script id="proposal-ui">\n' + js + '\n</script>\n<script id="presentation-effects-ui">\n' + carousel_js + '\n</script>\n</body>\n</html>\n')
print('Built proposal presentation: photo-wall and Orb hero, blue grain content background, 12 original Word images.')
