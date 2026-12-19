#!/usr/bin/env python3
"""Make the home page films and stills from free Pexels footage (Pexels licence: free to use, no attribution needed).

    python3 -I site-build/media/make_media.py [SOURCE_CACHE_DIR]

Downloads the source clips listed in CLIPS (with curl) into SOURCE_CACHE_DIR (default /tmp/wq-media-src, never the repo),
then writes the cut, graded films and posters into site-build/media/. build_v8.py copies them to site/assets/media/.
Credits: site-build/media/CREDITS.md. If you change HERO, copy the printed chapter times into data-t in home_v8.html.
"""
import json, os, pathlib, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/wq-media-src')
OUT = HERE

# Pexels video id -> (file variant, source fps)
CLIPS = {
    10006427: ('hd_1920_1080_30fps', 30000 / 1001),  # aerial: river and trees, rising to the city skyline
    8725793: ('hd_1920_1080_25fps', 25),             # finger tracing a floor plan
    8960786: ('hd_1920_1080_25fps', 25),             # two people pointing at drawings
    6473947: ('hd_1920_1080_25fps', 25),             # roller painting a stripe on a concrete wall
    7817046: ('hd_1920_1080_25fps', 25),             # spirit level, hard hat, keys and plans
    13060174: ('hd_1920_1080_30fps', 30000 / 1001),  # drone over tower cranes on a building site
    11406328: ('uhd_2560_1440_30fps', 30000 / 1001), # tower crane at sunset
    6615523: ('hd_1920_1080_25fps', 25),             # drawings on a desk
    8293506: ('hd_1920_1080_30fps', 30000 / 1001),   # pencil marking up a plan, tape measure
    6474359: ('hd_1920_1080_25fps', 25),             # paint roller resting in a tray
    8600333: ('hd_1920_1080_30fps', 30000 / 1001),   # aerial: freeway, suburbs and city skyline under clouds
}
FPS = 24          # 30 fps footage played at 24 fps = gentle 0.8x slow motion, no invented frames
XD = 0.7          # crossfade seconds
GRADE = 'eq=contrast=1.05:saturation=0.84:gamma=0.97,colorbalance=rs=0.025:bs=-0.03:rm=0.015:bm=-0.02'

# hero film: (clip, source start, source end, chapter that starts with this shot or None)
HERO = [  # (clip, source start, source end, chapter that starts with this shot or None, phone crop focus 0=left 1=right)
    (10006427, 14.0, 18.8, 'The tender', 0.62),
    (8725793, 0.0, 3.4, 'The scope', 0.45),
    (8960786, 1.6, 5.0, None, 0.5),
    (6473947, 10.8, 15.6, 'The chase', 0.4),
    (7817046, 1.5, 5.5, 'The compare', 0.5),
    (13060174, 0.2, 4.6, 'You build', 0.42),
    (11406328, 0.3, 4.3, None, 0.5),
]
# short seamless loops: name -> (clip, source start, source end, width, height)
LOOPS = {
    'step-1': (6615523, 1.0, 6.2, 720, 900),
    'step-2': (8293506, 5.0, 10.0, 720, 900),
    'step-3': (6474359, 1.0, 6.0, 720, 900),
    'step-4': (7817046, 6.0, 11.0, 720, 900),
    'band': (8600333, 4.0, 11.0, 1920, 800),
    'close': (11406328, 2.0, 7.2, 1920, 1080),
}
STILLS = {  # name -> (clip, source time, width, height)
    'intro': (6473947, 14.4, 864, 1080),
}

def run(cmd):
    print('+', ' '.join(str(c) for c in cmd)[:240], flush=True)
    subprocess.run([str(c) for c in cmd], check=True)

def fetch():
    SRC.mkdir(parents=True, exist_ok=True)
    for cid, (var, _) in CLIPS.items():
        f = SRC / f'{cid}.mp4'
        if not f.exists() or f.stat().st_size < 10000:
            run(['curl', '-sS', '--fail', '-o', f, f'https://videos.pexels.com/video-files/{cid}/{cid}-{var}.mp4'])

def shot(i, cid, a, b, w, h, fx=0.5):
    """filter chain for one input: cut, slow to 24 fps, fill w x h (crop focus fx), grade."""
    k = CLIPS[cid][1] / FPS
    return (f'[{i}:v]trim=start={a}:end={b},setpts=(PTS-STARTPTS)*{k:.6f},fps={FPS},'
            f'scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos,crop={w}:{h}:(iw-{w})*{fx}:(ih-{h})/2,setsar=1,{GRADE},format=yuv420p')

def outdur(cid, a, b):
    return (b - a) * CLIPS[cid][1] / FPS

def x264(crf, extra=()):
    return ['-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p',
            '-g', str(FPS * 2), '-movflags', '+faststart', '-an', *extra]

def hero_film(w, h, portrait):
    """the cut: shots cross-faded, dip from and to black so the loop restarts cleanly. Returns (filter, inputs, info)."""
    ins, parts, durs = [], [], []
    for i, (cid, a, b, _, fx) in enumerate(HERO):
        ins += ['-i', SRC / f'{cid}.mp4']
        parts.append(shot(i, cid, a, b, w, h, fx if portrait else 0.5) + f'[s{i}]')
        durs.append(outdur(cid, a, b))
    chain, last, t = [], 's0', durs[0]
    chapters = [{'t': 0.0, 'name': HERO[0][3]}]
    for i in range(1, len(HERO)):
        off = t - XD
        chain.append(f'[{last}][s{i}]xfade=transition=fade:duration={XD}:offset={off:.3f}[x{i}]')
        if HERO[i][3]:
            chapters.append({'t': round(off + XD / 2, 2), 'name': HERO[i][3]})
        last, t = f'x{i}', off + durs[i]
    fc = ';'.join(parts + chain) + f';[{last}]fade=t=in:st=0:d=0.6,fade=t=out:st={t - 0.6:.3f}:d=0.6'
    return fc, ins, {'duration': round(t, 2), 'chapters': chapters}

def hero():
    fc, ins, info = hero_film(1920, 1080, False)
    run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', fc + ',split=2[o1][o2];[o2]scale=1280:720:flags=lanczos[o3]',
         '-map', '[o1]', *x264(28, ['-maxrate', '3M', '-bufsize', '6M']), OUT / 'hero-1080.mp4',
         '-map', '[o3]', *x264(28, ['-maxrate', '1.6M', '-bufsize', '3.2M']), OUT / 'hero-720.mp4'])
    fc, ins, _ = hero_film(720, 1280, True)  # phones: a 9:16 cut, each shot framed on its subject
    run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', fc + '[o]', '-map', '[o]',
         *x264(28, ['-maxrate', '1.8M', '-bufsize', '3.6M']), OUT / 'hero-portrait.mp4'])
    run(['ffmpeg', '-v', 'error', '-y', '-ss', '1.2', '-i', OUT / 'hero-1080.mp4', '-frames:v', '1', '-q:v', '4', OUT / 'hero-poster.jpg'])
    run(['ffmpeg', '-v', 'error', '-y', '-ss', '1.2', '-i', OUT / 'hero-portrait.mp4', '-frames:v', '1', '-q:v', '4', OUT / 'hero-portrait.jpg'])
    return info

def loop(name, cid, a, b, w, h):
    """seamless loop: the last XD seconds cross-fade into the first frames."""
    d = XD * 1.2
    k = CLIPS[cid][1] / FPS
    da = d / k  # the same span in source seconds
    src = SRC / f'{cid}.mp4'
    fc = (shot(0, cid, a + da, b, w, h) + '[m];' + shot(1, cid, a, a + da, w, h) + '[h];'
          f'[m][h]xfade=transition=fade:duration={d:.3f}:offset={outdur(cid, a + da, b) - d:.3f}[o]')
    run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-i', src, '-filter_complex', fc, '-map', '[o]',
         *x264(28, ['-maxrate', '2.5M', '-bufsize', '5M']), OUT / f'{name}.mp4'])
    run(['ffmpeg', '-v', 'error', '-y', '-i', OUT / f'{name}.mp4', '-frames:v', '1', '-q:v', '4', OUT / f'{name}.jpg'])

def still(name, cid, t, w, h):
    run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', SRC / f'{cid}.mp4', '-frames:v', '1', '-vf',
         f'scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos,crop={w}:{h},{GRADE}', '-q:v', '3', OUT / f'{name}.jpg'])

if __name__ == '__main__':
    fetch()
    info = hero()
    for n, v in LOOPS.items():
        loop(n, *v)
    for n, v in STILLS.items():
        still(n, *v)
    print(json.dumps(info, indent=1))
    for f in sorted(OUT.glob('*.mp4')) + sorted(OUT.glob('*.jpg')):
        print(f'{f.name:18} {f.stat().st_size / 1e6:6.2f} MB')
