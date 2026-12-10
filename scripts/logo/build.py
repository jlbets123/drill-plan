#!/usr/bin/env python3
"""Builds all Drill Plan logo assets (SVG sources + a TS data module). Run: python3 build.py <outdir> <ts-out>"""
import sys, os, json, math, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geom import *
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
TSOUT = sys.argv[2] if len(sys.argv) > 2 else None
os.makedirs(OUT, exist_ok=True)

OLIVE, GOLD, INK = '#556b2f', '#b8963e', '#2b2d26'
# on dark surfaces
OLIVE_D, GOLD_D, INK_D = '#a9bf63', '#e0bd62', '#eef0e6'

FONT = '/usr/share/fonts/truetype/sand-box/google/Cinzel/Cinzel-VariableFont_wght.ttf'

# ---------- geometry presets ----------
DETAIL = dict(wreath=dict(R=148, cy=196, off=24, t0=-4, step=15, L0=46, L1=34, alpha=36, w=0.19, tstart=16),
              stem=3.5, helmet=dict(scale=0.8, cy=190, bold=False, gap=6))
COMPACT = dict(wreath=dict(R=148, cy=196, off=24, t0=-4, step=27, L0=62, L1=50, alpha=40, w=0.23, tstart=18),
               stem=7, helmet=dict(scale=0.82, cy=190, bold=True, gap=11))

TINY = dict(wreath=dict(R=148, cy=196, off=24, t0=-4, step=24, L0=64, L1=52, alpha=42, w=0.27, tstart=24, inner=False),
            stem=12, helmet=dict(scale=0.84, cy=190, bold=True, gap=15))
PRESETS = dict(detail=DETAIL, compact=COMPACT, tiny=TINY)

def mark_parts(kind='detail'):
    P = PRESETS[kind]
    stems, leaves = [], []
    for stem, lv in wreath(**P['wreath']):
        stems.append(stem); leaves += lv
    h = helmet_path(bold=P['helmet']['bold'], gap=P['helmet']['gap'])
    tf = place_helmet(P['helmet']['scale'], cy=P['helmet']['cy'])
    return dict(stems=stems, leaves=' '.join(leaves), helmet=h, helmet_tf=tf, stem_w=P['stem'])

def mark_svg_inner(kind, olive, gold):
    m = mark_parts(kind)
    s = ''.join('<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round"/>' % (d, gold, m['stem_w']) for d in m['stems'])
    s += '<path d="%s" fill="%s"/>' % (m['leaves'], gold)
    s += '<path transform="%s" fill-rule="evenodd" fill="%s" d="%s"/>' % (m['helmet_tf'], olive, m['helmet'])
    return s

# ---------- wordmark (Cinzel Bold, outlined) ----------
def wordmark(text='DRILL PLAN', size=100, tracking=0.09, wght=700, kern=None):
    font = TTFont(FONT)
    font = instancer.instantiateVariableFont(font, {'wght': wght})
    gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font['head'].unitsPerEm
    sc = size / upm
    x = 0; ds = []; bp = BoundsPen(gs)
    kern = kern or {}
    prev = None
    for ch in text:
        g = cmap[ord(ch)]
        if ch == ' ':
            x += gs[g].width * sc * 0.9 + size * tracking; prev = None; continue
        if prev and (prev + ch) in kern: x += kern[prev + ch] * size
        pen = SVGPathPen(gs, ntos=lambda v: ('%.1f' % v).rstrip('0').rstrip('.'))
        tp = TransformPen(pen, (sc, 0, 0, -sc, x, 0))
        gs[g].draw(tp); ds.append(pen.getCommands())
        x += gs[g].width * sc + size * tracking; prev = ch
    w = x - size * tracking
    # cap height
    capH = font['OS/2'].sCapHeight * sc
    return ' '.join(ds), w, capH

WM_KERN = {'LL': -0.0, 'PL': 0.0, 'LA': -0.02, 'AN': 0.0, 'RI': 0.0, 'IL': 0.0, 'DR': 0.0}
WM_D, WM_W, WM_CAP = wordmark(size=100, kern=WM_KERN)

# ---------- measure mark bbox ----------
def render_png(svg, path, width):
    open('/tmp/_m.svg', 'w').write(svg)
    subprocess.check_call(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'render.mjs'), '/tmp/_m.svg', path, str(width)])

def bbox_of(kind):
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 600 600" width="1200" height="1200">%s</svg>' % mark_svg_inner(kind, '#000', '#000')
    render_png(svg, '/tmp/_bb.png', 1200)
    from PIL import Image
    im = Image.open('/tmp/_bb.png').convert('RGBA'); a = im.split()[3].point(lambda v: 255 if v > 8 else 0)
    l, t, r, b = a.getbbox()
    return (l/2 - 100, t/2 - 100, r/2 - 100, b/2 - 100)
BB = {k: bbox_of(k) for k in ('detail', 'compact', 'tiny')}
print('bbox', BB)

def vb(b, pad=0):
    l, t, r, bt = b
    return (l - pad, t - pad, (r - l) + 2*pad, (bt - t) + 2*pad)

def fmt(v): return ('%.3f' % v).rstrip('0').rstrip('.')
def vbs(v): return ' '.join(fmt(x) for x in v)

def write(name, txt):
    open(os.path.join(OUT, name), 'w').write(txt)

NS = 'xmlns="http://www.w3.org/2000/svg"'

# ---------- (b) mark only ----------
mv = vb(BB['detail'], 6)
def mark_svg(kind, olive, gold, title='Drill Plan'):
    v = vb(BB[kind], 6)
    return '<svg %s viewBox="%s" role="img" aria-label="%s"><title>%s</title>%s</svg>\n' % (NS, vbs(v), title, title, mark_svg_inner(kind, olive, gold))
write('logo-mark.svg', mark_svg('detail', OLIVE, GOLD))
write('logo-mark-dark.svg', mark_svg('detail', OLIVE_D, GOLD_D))
write('logo-mark-compact.svg', mark_svg('compact', OLIVE, GOLD))

# ---------- (a) full logo ----------
def full_svg(olive, gold, ink, bg=None):
    l, t, w, h = mv
    wm_size_scale = 0.62                      # wordmark width relative to mark width
    scale = (w * 0.86) / WM_W
    wm_w = WM_W * scale; cap = WM_CAP * scale
    gap = 22
    total_h = h + gap + cap
    pad = 14
    W = w + 2*pad; H = total_h + 2*pad
    ox = pad - l; oy = pad - t
    wx = pad + (w - wm_w) / 2; wy = pad + h + gap + cap
    s = '<svg %s viewBox="0 0 %s %s" role="img" aria-label="Drill Plan"><title>Drill Plan</title>' % (NS, fmt(W), fmt(H))
    if bg: s += '<rect width="100%%" height="100%%" fill="%s"/>' % bg
    s += '<g transform="translate(%s %s)">%s</g>' % (fmt(ox), fmt(oy), mark_svg_inner('detail', olive, gold))
    s += '<path transform="translate(%s %s) scale(%s)" fill="%s" d="%s"/>' % (fmt(wx), fmt(wy), fmt(scale), ink, WM_D)
    return s + '</svg>\n'
write('logo-full.svg', full_svg(OLIVE, GOLD, INK))
write('logo-full-dark.svg', full_svg(OLIVE_D, GOLD_D, INK_D))

# ---------- (c) icons ----------
def icon_svg(style, size=512, maskable=False, kind='compact', mark_frac=0.80):
    if style == 'white':   bg, olive, gold = '#ffffff', OLIVE, GOLD
    else:                  bg, olive, gold = OLIVE, '#f4ecd2', '#e2bf63'
    v = vb(BB[kind], 0)
    mw = v[2]; mh = v[3]
    frac = 0.68 if maskable else mark_frac
    sc = size * frac / max(mw, mh)
    tx = (size - mw*sc)/2 - v[0]*sc; ty = (size - mh*sc)/2 - v[1]*sc
    if maskable: rect = '<rect width="%d" height="%d" fill="%s"/>' % (size, size, bg)
    elif style == 'white' and False: rect = ''
    else: rect = '<rect width="%d" height="%d" rx="%d" fill="%s"%s/>' % (size, size, round(size*0.2237), bg, ' stroke="#d9dcd3" stroke-width="%s"' % fmt(size*0.004) if style == 'white' else '')
    return '<svg %s viewBox="0 0 %d %d" width="%d" height="%d">%s<g transform="translate(%s %s) scale(%s)">%s</g></svg>\n' % (
        NS, size, size, size, size, rect, fmt(tx), fmt(ty), fmt(sc), mark_svg_inner(kind, olive, gold))

for style in ('white', 'olive'):
    write('icon-%s.svg' % style, icon_svg(style))
    write('icon-%s-maskable.svg' % style, icon_svg(style, maskable=True))
# an apple version = full-bleed with larger mark
def apple_svg(style):
    if style == 'white': bg, olive, gold = '#ffffff', OLIVE, GOLD
    else: bg, olive, gold = OLIVE, '#f4ecd2', '#e2bf63'
    size = 512; v = vb(BB['compact'], 0); sc = size*0.78/max(v[2], v[3])
    tx = (size - v[2]*sc)/2 - v[0]*sc; ty = (size - v[3]*sc)/2 - v[1]*sc
    return '<svg %s viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="%s"/><g transform="translate(%s %s) scale(%s)">%s</g></svg>\n' % (NS, bg, fmt(tx), fmt(ty), fmt(sc), mark_svg_inner('compact', olive, gold))
for style in ('white', 'olive'): write('icon-%s-apple.svg' % style, apple_svg(style))

# favicon: compact mark, olive tile (reads best at 16-32px)
def favicon_svg():
    size = 64; v = vb(BB['tiny'], 0); sc = size*0.86/max(v[2], v[3])
    tx = (size - v[2]*sc)/2 - v[0]*sc; ty = (size - v[3]*sc)/2 - v[1]*sc
    return '<svg %s viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="%s"/><g transform="translate(%s %s) scale(%s)">%s</g></svg>\n' % (NS, OLIVE, fmt(tx), fmt(ty), fmt(sc), mark_svg_inner('tiny', '#f4ecd2', '#e2bf63'))
write('favicon.svg', favicon_svg())

# ---------- TS data module for the in-app logo ----------
if TSOUT:
    out = '// GENERATED by scripts/logo/build.py - do not edit by hand.\n'
    for kind, pre in (('compact', 'COMPACT'), ('detail', 'DETAIL')):
        m = mark_parts(kind); v = vb(BB[kind], 4)
        out += 'export const %s_VIEWBOX = "%s";\n' % (pre, vbs(v))
        out += 'export const %s_STEMS = %s;\n' % (pre, json.dumps(m['stems']))
        out += 'export const %s_STEM_W = %s;\n' % (pre, m['stem_w'])
        out += 'export const %s_LEAVES = %s;\n' % (pre, json.dumps(m['leaves']))
        out += 'export const %s_HELMET = %s;\n' % (pre, json.dumps(m['helmet']))
        out += 'export const %s_HELMET_TF = %s;\n' % (pre, json.dumps(m['helmet_tf']))
    out += 'export const WORDMARK_PATH = %s;\n' % json.dumps(WM_D)
    out += 'export const WORDMARK_VIEWBOX = "%s";\n' % vbs((-1, -WM_CAP - 1, WM_W + 2, WM_CAP + 2))
    open(TSOUT, 'w').write(out)
print('done')
