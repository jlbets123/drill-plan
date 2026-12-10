"""Geometry for the Drill Plan logo: hand-built Corinthian helmet + laurel wreath. All coordinates in a 400x400 mark box."""
import math

def f(x): return ('%.1f' % x).rstrip('0').rstrip('.')
def f3(x): return ('%.4f' % x).rstrip('0').rstrip('.')

# ---------------- Helmet (faces right). Drawn in its own frame, then placed. ----------------
# Silhouette (clockwise from dome top) with knockouts as extra subpaths (use fill-rule evenodd).
HELMET_BODY = (
 "M98 12 "
 "C141 12 176 46 177 92 "           # dome -> brow
 "L181 101 "                         # brow nub
 "C181 132 173 168 166 198 "         # front edge of face plate down to the chin point
 "L112 172 "                         # cheek-guard lower edge, rising backwards
 "C104 160 84 158 70 168 "           # ear arch
 "C54 168 30 173 4 178 "             # neck guard: flat flaring plate ending in a point
 "C16 158 20 128 20 92 "             # back edge sweeps up to the dome
 "C20 46 56 12 98 12 Z"
)
HELMET_T = (
 "M110 104 L168 96 L169 111 L154 113 L153 154 L140 152 L140 115 L112 119 Z"
)
# crest: parallel to the dome (6u gap), tapering to a point at the front and sweeping back into a mane
HELMET_CREST = (
 "M165.8 39.1 A86 86 0 0 0 12.3 99.5 "
 "L-8 134 C-10 70 26 -24 100 -24 C140 -24 164 8 165.8 39.1 Z"
)
HELMET_SEAM = ""
HELMET_T_BOLD = "M108 100 L170 91 L171 112 L156 114 L155 156 L136 154 L136 119 L110 123 Z"

def crest_path(gap=6, tail=True):
    """Crest sitting `gap` units above the dome (dome ~ circle centre (98,92) r80)."""
    r = 80 + gap
    cx, cy = 98, 92
    def P(deg, rr=r): a = math.radians(deg); return (cx + rr*math.cos(a), cy + rr*math.sin(a))
    A = P(-38); B = P(-185)
    return ("M%s %s A%s %s 0 0 0 %s %s L-8 134 C-10 70 26 -24 100 -24 C140 -24 164 8 %s %s Z" %
            (f(A[0]), f(A[1]), f(r), f(r), f(B[0]), f(B[1]), f(A[0]), f(A[1])))

def helmet_path(bold=False, gap=6, crest=True):
    return HELMET_BODY + " " + (HELMET_T_BOLD if bold else HELMET_T) + (" " + crest_path(gap) if crest else "")

# ---------------- Laurel ----------------
def leaf(bx, by, ang, L, w=0.24):
    """Almond leaf from base (bx,by) pointing in direction ang (radians). Returns path d."""
    ca, sa = math.cos(ang), math.sin(ang)
    def P(u, v): return (bx + u*ca - v*sa, by + u*sa + v*ca)
    pts = [P(0,0), P(.28*L,-w*L), P(.72*L,-w*.85*L), P(L,0), P(.72*L,w*.85*L), P(.28*L,w*L)]
    return ("M%s %s C%s %s %s %s %s %s C%s %s %s %s %s %s Z" %
            tuple(f(c) for p in (pts[0], pts[1], pts[2], pts[3], pts[4], pts[5], pts[0]) for c in p))

def branch(side, cx=200, cy=196, R=148, off=16, t0=-7, t1=150, step=17, L0=50, L1=38,
           alpha=38, w=0.24, terminal=True, tstart=16, inner=True):
    """One laurel branch. side=-1 left, +1 right. Returns (stem_path_d, [leaf paths])."""
    ccx = cx - side*off      # circle centre shifted toward the opposite side so the stems cross at the bottom
    s = -side                # left branch: outward normal has negative x
    def pt(t):
        r = math.radians(t)
        return (ccx + s*(-1)*(-R*math.sin(r))*-1 if False else ccx + side*R*math.sin(r), cy + R*math.cos(r))
    # side=-1 (left): x = ccx - R sin t ; side=+1: x = ccx + R sin t
    def pos(t):
        r = math.radians(t); return (ccx + side*R*math.sin(r), cy + R*math.cos(r))
    def tang(t):
        r = math.radians(t); return (side*R*math.cos(r)*-1, -R*math.sin(r))  # d/dt of pos, sign fixed below
    def tangent_dir(t):
        # growth direction: bottom -> up the outside. d/dt pos = (side*R*cos, -R*sin); at t=0 moves sideways outward
        r = math.radians(t); v = (side*math.cos(r), -math.sin(r)); return math.atan2(v[1], v[0])
    def normal_out(t):
        r = math.radians(t); return math.atan2(math.cos(r), side*math.sin(r))
    a0, a1 = pos(t0), pos(t1)
    sweep = 1 if side == -1 else 0
    # going from t0 (bottom, slightly across) up the outside to t1
    stem = "M%s %s A%s %s 0 0 %d %s %s" % (f(a0[0]), f(a0[1]), f(R), f(R), (1 if side == -1 else 0), f(a1[0]), f(a1[1]))
    leaves = []
    ts = []
    t = tstart
    while t <= t1 - 8:
        ts.append(t); t += step
    n = len(ts)
    for i, t in enumerate(ts):
        L = L0 + (L1 - L0) * i / max(1, n - 1)
        px, py = pos(t)
        da = tangent_dir(t); na = normal_out(t)
        # signed rotation toward outward normal
        def rot_toward(a, b, amt):
            d = (b - a + math.pi) % (2*math.pi) - math.pi
            return a + math.copysign(math.radians(amt), d)
        out = rot_toward(da, na, alpha)
        inn = rot_toward(da, na + math.pi, alpha)
        leaves.append(leaf(px, py, out, L, w))
        # inner leaf staggered slightly further along the stem
        if not inner: continue
        px2, py2 = pos(t + step*0.45)
        inn2 = rot_toward(tangent_dir(t + step*0.45), normal_out(t + step*0.45) + math.pi, alpha)
        leaves.append(leaf(px2, py2, inn2, L*0.94, w))
    if terminal:
        da = tangent_dir(t1)
        leaves.append(leaf(a1[0], a1[1], da + (math.radians(-6) * (1 if side == 1 else -1)), L1*0.95, w))
    return stem, leaves

def wreath(**kw):
    out = []
    for side in (-1, 1):
        stem, leaves = branch(side, **kw)
        out.append((stem, leaves))
    return out

def place_helmet(scale=0.94, cx=200, cy=196, dy=2, bbox=(-8, -24, 181, 198)):
    bx = (bbox[0] + bbox[2]) / 2; by = (bbox[1] + bbox[3]) / 2
    # nudge: visual weight of the helmet sits a little toward the face, so shift left slightly
    tx = cx - bx*scale + 3; ty = cy - by*scale + dy
    return "translate(%s %s) scale(%s)" % (f(tx), f(ty), f3(scale))
