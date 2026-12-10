"""Builds logo-preview.png. usage: python3 preview.py <logo-dir> <screenshots-dir>"""
import sys, subprocess
from PIL import Image, ImageDraw, ImageFont
N = sys.argv[1].rstrip('/') + '/'; S = sys.argv[2].rstrip('/') + '/'
F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % n, 22)
W, H = 1800, 1300
im = Image.new('RGB', (W, H), '#f1f1ec'); d = ImageDraw.Draw(im)
def paste(src, xy, h=None, w=None):
    a = Image.open(src).convert('RGBA')
    if h: a = a.resize((int(a.width*h/a.height), h), Image.LANCZOS)
    if w: a = a.resize((w, int(a.height*w/a.width)), Image.LANCZOS)
    im.paste(a, xy, a); return a
def label(t, xy): d.text(xy, t, font=F('-Bold'), fill='#333')
label('Full logo', (40, 20)); d.rectangle((40, 56, 540, 656), fill='#fff'); paste(N+'logo-full.png', (60, 66), h=580)
label('Mark only', (600, 20)); d.rectangle((600, 56, 1060, 656), fill='#fff'); paste(N+'logo-mark.png', (630, 100), w=400)
label('Mark in dark-theme colours', (1120, 20)); d.rectangle((1120, 56, 1760, 656), fill='#151a12')
subprocess.check_call(['node', '/workspace/drill-plan/scripts/logo/render.mjs', N+'logo-mark-dark.svg', '/tmp/markdark.png', '500'], cwd='/workspace/drill-plan')
paste('/tmp/markdark.png', (1190, 110), w=500)
y = 700
label('App icon (olive): 512 / 180 / 32', (40, y))
paste(N+'icon-olive-512.png', (40, y+40), w=360); paste(N+'icon-olive-180.png', (430, y+40), w=180)
paste(N+'icon-olive-32.png', (640, y+40))
big = Image.open(N+'icon-olive-32.png').convert('RGBA').resize((128, 128), Image.NEAREST); im.paste(big, (640, y+100), big)
d.text((640, y+240), '32px, 1x and 4x', font=F(''), fill='#555')
label('Alternate: white style', (40, y+420))
paste(N+'icon-white-512.png', (40, y+460), w=150); paste(N+'icon-white-180.png', (210, y+460), w=150)
label('Maskable (circle crop)', (430, y+420))
m = Image.open(N+'icon-olive-maskable-512.png').convert('RGBA').resize((150, 150), Image.LANCZOS)
mk = Image.new('L', (150, 150), 0); ImageDraw.Draw(mk).ellipse((0, 0, 149, 149), fill=255); im.paste(m, (430, y+460), mk)
im.paste(m, (600, y+460))
label('Header, white theme (live site)', (900, y)); label('Header, dark theme (live site)', (900, y+212))
for i, t in enumerate(('white', 'dark')):
    a = Image.open(S+'logo-header-%s.png' % t).convert('RGB').crop((0, 0, 780, 150)).resize((860, 165), Image.LANCZOS)
    im.paste(a, (900, y+44+i*212))
d.text((900, y+430), 'Slate and sand headers: screenshots/dev-logo-header-slate.png, -sand.png', font=F(''), fill='#555')
im.save(N+'logo-preview.png'); print(im.size)
