# The five tops of the stadium behind a kick (12-30), cut out of the pictures made for them and brought to the crowd's own pixel.
#   python -I tools/stad/cut.py <folder with tops1.png and tops2.png> docs/season-mode/stad
# Prints for each where its lamps are and where its video boards are, in its own pixels: that table is in v6-stad.js (TOPS).
import sys, os
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]
A = Image.open(SRC + '/tops1.png').convert('RGBA'); B = Image.open(SRC + '/tops2.png').convert('RGBA')
FOOT = 18   # what stands on goes on this far down, behind the last row of people
def solid(im):   # every pixel is there or it isn't
    a = im.getchannel('A').point(lambda v: 255 if v > 96 else 0); im = im.copy(); im.putalpha(a); return im
def town(im):    # the video board stands between the two lights right of the press box, where a phone sees it
    im = im.copy(); y = 658
    b = im.crop((1320, 1757-1024, 1482, 1848-1024)); l1 = im.crop((1336, 1846-1024, 1354, 1919-1024)); l2 = im.crop((1448, 1846-1024, 1466, 1919-1024)); dx = 1092-1401
    b = b.resize((190, 100), Image.LANCZOS)
    for p, x, yy in ((l1, 1336, 822), (l2, 1448, 822), (b, 1306, 724)): im.paste(p, (x+dx, yy), p)
    return im
def city(im):    # and the one before the city is a little wider: two numbers have to be read on it
    im = im.copy(); b = im.crop((197, 1231-1024, 376, 1327-1024)).resize((204, 98), Image.LANCZOS); im.paste(b, (184, 1230-1024), b); return im
def roof(im):    # its two boards hang by the inner columns, clear of the posts, where the narrowest phone sees all of both; the roof's lower side closed up where they hung
    im = im.copy()
    for x, c, dx in ((254, 250, 194), (1110, 1292, -194)):
        b = im.crop((x, 514, x+176, 592))
        im.paste(im.crop((c, 526, c+2, 592)).resize((176, 66), Image.NEAREST), (x, 526)); im.paste(im.crop((c, 527, c+2, 528)).resize((176, 12), Image.NEAREST), (x, 514))   # below the lamps' own light
        im.paste(b, (x+dx, 514), b)
    return im
KINDS = {  # picture, columns and rows that are used, source pixels to one of ours
  'bowl':    (A, 24, 80, 1512, 322, 2.0), 'canopy': (roof(A), 18, 408, 1518, 621, 2.0), 'brick': (A, 72, 718, 1464, 967, 2.0),
  'skyline': (city(B), 2, 53, 1534, 383, 2.75), 'town': (town(B), 2, 658, 1318, 902, 2.0) }
def shrink(im, k):
    im = solid(im); w, h = round(im.width/k), round(im.height/k); pre = Image.new('RGBA', im.size)
    px = im.load(); q = pre.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]; q[x, y] = (r, g, b, 255) if a else (0, 0, 0, 0)
    s = pre.resize((w, h), Image.BOX); p = s.load(); out = Image.new('RGBA', (w, h)); o = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = p[x, y]
            if a >= 104: o[x, y] = (r, g, b, 255)
    return out
for name, (im, x0, y0, x1, y1, k) in KINDS.items():
    s = shrink(im.crop((x0, y0, x1, y1)), k); w, h = s.size
    a = s.getchannel('A'); rgb = s.convert('RGB').filter(ImageFilter.UnsharpMask(1, 70, 0)).quantize(72, Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    c = Image.new('RGBA', (w, h + FOOT)); t = rgb.convert('RGBA'); t.putalpha(a); c.paste(t, (0, 0))
    row = c.crop((0, h-1, w, h)); [c.paste(row, (0, h+i)) for i in range(FOOT)]
    # clear pixels all alike, so the file stays small
    d = c.load()
    for y in range(h+FOOT):
        for x in range(w):
            if d[x, y][3] < 255: d[x, y] = (0, 0, 0, 0)
    f = OUT + '/top-' + name + '.webp'; c.save(f, lossless=True, quality=100, method=6)
    # the lamps: what is nearly white and warm, near each other
    lit = {(x, y) for y in range(h) for x in range(w) if d[x, y][3] and d[x, y][0] > 236 and d[x, y][1] > 214 and d[x, y][2] > 140 and d[x, y][0] >= d[x, y][2] + 4}
    seen, L = set(), []
    for q in sorted(lit):
        if q in seen: continue
        st, bx = [q], [q[0], q[1], q[0], q[1], 0]; seen.add(q)
        while st:
            x, y = st.pop(); bx = [min(bx[0], x), min(bx[1], y), max(bx[2], x), max(bx[3], y), bx[4]+1]
            for dx in range(-7, 8):
                for dy in range(-6, 7):
                    n = (x+dx, y+dy)
                    if n in lit and n not in seen: seen.add(n); st.append(n)
        if bx[4] > 20: L.append([bx[0]-1, bx[1]-1, bx[2]-bx[0]+3, bx[3]-bx[1]+3])
    # the boards: the largest dark even rectangles
    dark = [[d[x, y][3] and max(d[x, y][:3]) < 48 for x in range(w)] for y in range(h)]; R = []
    for _ in range(3):
        best = (0,); H = [0]*w
        for y in range(h):
            for x in range(w): H[x] = H[x]+1 if dark[y][x] else 0
            st = []
            for x in range(w+1):
                v = H[x] if x < w else 0; s0 = x
                while st and st[-1][1] >= v:
                    sx, sv = st.pop(); ar = sv*(x-sx) if x-sx > sv*1.5 else 0
                    if ar > best[0]: best = (ar, sx, y-sv+1, x-sx, sv)
                    s0 = sx
                st.append((s0, v))
        if best[0] < 700: break
        R.append(list(best[1:])); _, x, y, ww, hh = best
        for yy in range(y, y+hh):
            for xx in range(x, x+ww): dark[yy][xx] = False
    print(name, 'size', [w, h+FOOT], 'foot', FOOT, 'lamps', L, 'boards', R, os.path.getsize(f), 'bytes')
