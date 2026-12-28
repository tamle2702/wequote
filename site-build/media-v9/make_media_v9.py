#!/usr/bin/env python3
"""Make the V9 home page film and stills from free Pexels footage (Pexels licence, see CREDITS.md).

    python3 -I site-build/media-v9/make_media_v9.py [SOURCE_CACHE_DIR]

Downloads the sources with curl into SOURCE_CACHE_DIR (default /tmp/wq-media-src-v9, never the repo) and writes
hero-1080.mp4, hero-720.mp4, hero-portrait.mp4, their posters and the closing photo next to this script.
The film ends on the same shot it opens with, so the loop has no visible cut.
"""
import pathlib, subprocess, sys

OUT = pathlib.Path(__file__).resolve().parent
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/wq-media-src-v9')
FPS, XD = 24, 0.9
CLIPS = {  # Pexels video id -> (file variant, source fps)
    17920530: ('uhd_2560_1440_30fps', 30),  # Melbourne CBD at dusk, drone
    14058349: ('uhd_2560_1440_25fps', 25),  # crew on a concrete deck, drone
    6473935: ('uhd_2560_1440_25fps', 25),   # plasterer sanding a ceiling
    11406328: ('uhd_2560_1440_30fps', 30),  # tower crane at sunset
}
G = 'eq=contrast=1.06:saturation={s}:gamma=0.96,colorbalance=rs=0.02:bs=-0.01:rm={r}:bm={b}'
SHOTS = [  # clip, start, end, saturation, mid red, mid blue, phone crop focus 0=left 1=right
    (17920530, 7.0, 14.5, 0.92, 0.0, 0.0, 0.62),
    (14058349, 3.6, 8.2, 0.75, 0.03, -0.03, 0.5),
    (6473935, 5.0, 9.0, 0.62, 0.05, -0.04, 0.45),
    (11406328, 0.6, 5.4, 0.9, 0.0, 0.0, 0.3),
    (17920530, 5.6, 7.0 + XD * FPS / 30, 0.92, 0.0, 0.0, 0.62),  # leads back into the first frame
]
PHOTO = 'https://images.pexels.com/photos/14840813/pexels-photo-14840813.jpeg?w=2400'

def run(*c):
    subprocess.run([str(x) for x in c], check=True)

def film(name, w, h, crf, portrait=False):
    ins, parts, durs = [], [], []
    for i, (cid, a, b, sat, r, bl, fx) in enumerate(SHOTS):
        ins += ['-ss', a, '-t', b - a, '-i', SRC / f'{cid}.mp4']
        k = CLIPS[cid][1] / FPS
        parts.append(f'[{i}:v]setpts=(PTS-STARTPTS)*{k:.6f},fps={FPS},scale={w}:{h}:force_original_aspect_ratio=increase,'
                     f'crop={w}:{h}:(iw-{w})*{fx if portrait else 0.5}:(ih-{h})/2,setsar=1,{G.format(s=sat, r=r, b=bl)},format=yuv420p[s{i}]')
        durs.append((b - a) * k)
    last, t = 's0', durs[0]
    for i in range(1, len(SHOTS)):
        parts.append(f'[{last}][s{i}]xfade=transition=fade:duration={XD}:offset={t - XD:.3f}[x{i}]')
        last, t = f'x{i}', t + durs[i] - XD
    # the film starts where the closing lead-in ends: drop the first XD seconds, they repeat at the end
    parts.append(f'[{last}]trim=start={XD},setpts=PTS-STARTPTS[v]')
    f = OUT / f'{name}.mp4'
    run('ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(parts), '-map', '[v]', '-c:v', 'libx264', '-preset', 'medium',
        '-crf', crf, '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', FPS * 2, '-movflags', '+faststart', '-an', f)
    run('ffmpeg', '-v', 'error', '-y', '-i', f, '-frames:v', 1, '-q:v', 4, OUT / f'{name}.jpg')
    print(name, round(t - XD, 2), 's', f.stat().st_size // 1024, 'KB', flush=True)

if __name__ == '__main__':
    SRC.mkdir(parents=True, exist_ok=True)
    for cid, (var, _) in CLIPS.items():
        if not (SRC / f'{cid}.mp4').exists():
            run('curl', '-sS', '--fail', '-o', SRC / f'{cid}.mp4', f'https://videos.pexels.com/video-files/{cid}/{cid}-{var}.mp4')
    run('curl', '-sS', '--fail', '-o', SRC / 'floor.jpg', PHOTO)
    for w, q, n in ((2000, 5, 'floor'), (1100, 5, 'floor-small')):
        run('ffmpeg', '-v', 'error', '-y', '-i', SRC / 'floor.jpg', '-vf', f'scale={w}:-2', '-q:v', q, OUT / f'{n}.jpg')
    film('hero-1080', 1920, 1080, 26)
    film('hero-720', 1280, 720, 26)
    film('hero-portrait', 720, 1280, 27, True)
