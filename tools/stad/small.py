"""(12-30) The five small pictures of the stadiums for the locker room (public/season/stad/bowl.webp ...): cut out of the screens tools/stad/shots.js took, from the wall up to the lamps, a little under half as large.
python -I tools/stad/small.py <the screens' prefix> docs/season-mode/stad"""
import os, sys
from PIL import Image
LOW = 931   # just under the wall, at W=1000 H=1046 DPR=2
for k in ('bowl', 'canopy', 'brick', 'skyline', 'town'):
    im = Image.open(sys.argv[1] + k + '.png').convert('RGB'); c = im.width//2; o = im.crop((c-512, LOW-576, c+512, LOW)).resize((480, 270), Image.LANCZOS); f = f'{sys.argv[2]}/{k}.webp'; q = 90
    while True:
        o.save(f, quality=q, method=6)
        if os.path.getsize(f) < 39000: break
        q -= 2
    print(k, q, os.path.getsize(f))
