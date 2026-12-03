"""Data-driven SVG prisms: one shared projection, with original chart units and bounds."""
from html import escape
from math import log10
import json


def point(u, v, z=0):
    return (100 + u + .68 * v, 410 - .18 * u + .48 * v - z)


def polygon(coords, **attrs):
    points = ' '.join(f'{x:.2f},{y:.2f}' for x, y in coords)
    properties = ' '.join(f'{key.replace("_", "-")}="{escape(str(value), quote=True)}"' for key, value in attrs.items())
    return f'<polygon points="{points}" {properties}/>'


def prism_face(coords, **attrs):
    # Store each vertex's floor projection so growth preserves the isometric depth.
    base = ' '.join(f'{point(u, v)[1]:.2f}' for u, v, _ in coords)
    return polygon([point(*coord) for coord in coords], data_rise_base=base, **attrs)


def svg_text(x, y, text, css, anchor='middle', extra=''):
    return f'<text x="{x:.2f}" y="{y:.2f}" class="{css}" text-anchor="{anchor}" {extra}>{escape(text)}</text>'


def render_chart(key, data):
    items = data['items']
    count = len(items)
    step = 520 / count
    bar_width = min(76, step * .53)
    floor_depth = 112

    def height(value):
        if data.get('scale') == 'log':
            return 270 * (log10(value) - log10(data['min'])) / (log10(data['max']) - log10(data['min']))
        return 270 * value / data['max']

    description = '；'.join(f'{item["label"]}：{item["display"]}' for item in items)
    parts = [f'<svg class="iso-chart" viewBox="0 0 740 510" role="img" aria-labelledby="{key}-svg-title {key}-svg-desc" xmlns="http://www.w3.org/2000/svg">',
             f'<title id="{key}-svg-title">{escape(data["title"])}</title><desc id="{key}-svg-desc">{escape(data["unit"] + "。" + description + "。" + data.get("note", ""))}</desc>',
             f'<defs><linearGradient id="{key}-wall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e5eef5" stop-opacity=".6"/><stop offset="1" stop-color="#e5eef5" stop-opacity=".08"/></linearGradient>',
             f'<filter id="{key}-shadow" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>']
    for i, item in enumerate(items):
        parts.append(f'<linearGradient id="{key}-bar-{i}" x1="0" y1="0" x2="1" y2=".15"><stop stop-color="{item["color"]}" stop-opacity=".85"/><stop offset="1" stop-color="{item["color"]}"/></linearGradient>')
    parts.append('</defs>')
    # Back wall and alternating lanes continue through the common zero plane.
    parts.append(polygon([point(0, 0), point(520, 0), point(520, 0, 290), point(0, 0, 290)], fill=f'url(#{key}-wall)'))
    for i in range(count):
        if i % 2 == 0:
            parts.append(polygon([point(i*step, 0), point((i+1)*step, 0), point((i+1)*step, 0, 290), point(i*step, 0, 290)], fill='#c8dce9', opacity='.19'))
    for tick in data['ticks']:
        z = height(tick)
        a, b = point(0, 0, z), point(520, 0, z)
        parts.append(f'<path d="M{a[0]},{a[1]} L{b[0]},{b[1]}" stroke="#c7d5df" stroke-width="1"/>')
        parts.append(svg_text(a[0]-14, a[1]+5, f'{tick:,g}', 'iso-tick', 'end'))
    floor = [point(0, 0), point(520, 0), point(520, floor_depth), point(0, floor_depth)]
    parts.append(polygon([(x+2, y+10) for x, y in floor], fill='#7993ad', opacity='.17', filter=f'url(#{key}-shadow)'))
    parts.append(polygon(floor, fill='#f0f4f7', stroke='#e1e8ee'))
    parts.append(polygon([point(0, floor_depth), point(520, floor_depth), point(520, floor_depth, -9), point(0, floor_depth, -9)], fill='#cdd9e4'))
    parts.append(polygon([point(0, 0), point(0, floor_depth), point(0, floor_depth, -9), point(0, 0, -9)], fill='#b9cad8'))
    for i, item in enumerate(items):
        parts.append(polygon([point(i*step+2, 0), point((i+1)*step-2, 0), point((i+1)*step-2, floor_depth), point(i*step+2, floor_depth)], fill=item['color'], opacity='.12'))
    # Draw back-to-front in the shared orthographic projection; vertical height is data only.
    for i, item in reversed(list(enumerate(items))):
        u = step * (i+.5) - bar_width/2
        v = 83
        back = v - 45
        top = height(item.get('upper', item['value']))
        solid = height(item['value'])
        parts.append(f'<g class="iso-bar" data-rise-order="{i}"><title>{escape(item["label"] + "：" + item["display"])}</title>')
        parts.append(prism_face([(u, v, 0), (u+bar_width, v, 0), (u+bar_width, v, solid), (u, v, solid)], fill=f'url(#{key}-bar-{i})', stroke='white', stroke_width='1.2'))
        parts.append(prism_face([(u, back, 0), (u, v, 0), (u, v, solid), (u, back, solid)], fill=item['color'], opacity='.58', stroke='white', stroke_width='1.2'))
        if top > solid:
            parts.append(prism_face([(u, v, solid), (u+bar_width, v, solid), (u+bar_width, v, top), (u, v, top)], fill=item['color'], opacity='.28', stroke='white'))
            parts.append(prism_face([(u, back, solid), (u, v, solid), (u, v, top), (u, back, top)], fill=item['color'], opacity='.18', stroke='white'))
        parts.append(prism_face([(u, back, top), (u+bar_width, back, top), (u+bar_width, v, top), (u, v, top)], fill=item['color'], opacity='.65', stroke='white', stroke_width='1.4', stroke_dasharray='4 3' if item.get('bound') else 'none'))
        # Fine highlights on the glass-like front face.
        a, b = point(u+4, v, 3), point(u+4, v, solid-3)
        if solid > 10:
            base_y = point(u+4, v)[1]
            parts.append(f'<polyline points="{a[0]:.2f},{a[1]:.2f} {b[0]:.2f},{b[1]:.2f}" data-rise-base="{base_y:.2f} {base_y:.2f}" stroke="white" stroke-opacity=".36" stroke-width="1.5"/>')
        x, y = point(u+bar_width/2, (back+v)/2, top)
        parts.append(svg_text(x, y-19, item['plotLabel'], 'iso-value', extra=f'data-rise-label-base="{y+top-19:.2f}"'))
        parts.append('</g>')
    for i, item in enumerate(items):
        x, y = point(step*(i+.5), floor_depth+24)
        parts.append(svg_text(x, y+6, item['short'], 'iso-axis-label', extra=f'transform="rotate(-10 {x:.2f} {y+6:.2f})"'))
    parts.append('</svg>')
    legend = ''.join(f'<li style="--data-color:{item["color"]}"><span class="iso-legend-dot" aria-hidden="true"></span><div><span class="iso-legend-label">{escape(item["label"])}</span><strong>{escape(item["display"])}</strong>{"<small>"+escape(item["source"])+"</small>" if item.get("source") else ""}</div></li>' for item in items)
    note = f'<p class="iso-note">{escape(data["note"])}</p>' if data.get('note') else ''
    return f'<figure class="iso-figure" data-chart="{key}"><figcaption><h4>{escape(data["title"])}</h4><p>{escape(data["unit"])}</p></figcaption><div class="iso-plot" tabindex="0" role="region" aria-label="{escape(data["title"])}立体图">{"".join(parts)}</div><p class="iso-swipe-hint">左右滑动查看完整图表</p><ul class="iso-legend" style="--legend-columns:{min(count, 3)}">{legend}</ul>{note}</figure>'


def render_market_panels(root):
    data = json.loads((root / 'assets/market-data.json').read_text())
    panels = []
    for index, panel in enumerate(data['panels']):
        charts = ''.join(render_chart(key, data['datasets'][key]) for key in panel['charts'])
        panels.append(f'<div role="tabpanel" id="panel-chart-{index}" aria-labelledby="tab-chart-{index}"{" hidden" if index else ""}><div class="iso-dashboard"><h3 class="iso-panel-title">{escape(panel["title"])}</h3>{charts}<p class="iso-source">{escape(panel["source"])}</p></div></div>')
    return ''.join(panels)
