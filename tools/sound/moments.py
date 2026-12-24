"""python tools/sound/moments.py moments.json <folder>   turns what moments.js made into mp3 files, one a moment."""
import base64, json, os, subprocess, sys
j = json.load(open(sys.argv[1], encoding='utf8'))['value']; d = sys.argv[2]; os.makedirs(d, exist_ok=True)
for n, m in j['m'].items():
    f = os.path.join(d, n + '.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(j['rate']), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', '-map_metadata', '-1', f], input=base64.b64decode(m['b']), check=True); print(n, 'peak', m['peak'], os.path.getsize(f) // 1024, 'KB')
