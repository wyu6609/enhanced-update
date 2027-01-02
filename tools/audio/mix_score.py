"""Mix unscored project narration with the supplied Pearl music edit.

Example after generating new dry narration:
    python tools/audio/mix_score.py ./public/media ./review k4-en.mp3
Use --catalog for the unscored input archive and --juniper-voice for the
isolated 180 s English Model Y recording. Never mix over the old soundtrack.
Requires numpy and ffmpeg (FFMPEG, PATH, or imageio-ffmpeg). The destination
must be separate. Existing mixes and already scored files are never inputs.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import math
import os
from pathlib import Path
import shutil
import subprocess as sp
import numpy as np

FFMPEG = os.environ.get('FFMPEG') or shutil.which('ffmpeg')
if not FFMPEG:
    from imageio_ffmpeg import get_ffmpeg_exe
    FFMPEG = get_ffmpeg_exe()

SCORE = Path(__file__).with_name('pearl.flac')
TAG = b'AutoSchema3D-Pearl-2'
VOICE_ONLY = {
    'r34', 'r35',
    'taycanct',
    'chiron', 'divo', 'durango', 'ioniq5n', 'velostern', 'sto', 'gt63', 'gt86', 'grgt',
    'elantran', 'camry2020', 'fk8', 'captiva', 'gt3rs', 'models', 'civictyper', 'bz4x', 'u9', 'seal', 'gx550', 'ls500h', 'nx350h',
    'm2', 'rs7r', 'zr1', 'raptor', 'everest', 'sienna', '4runner', 'gryaris', 'g700', 'amggt3',
}


def voice_cuts(model):
    """Mechanical chapters have two cues each. Model S continues to 135 s."""
    times = list(range(0, 91, 5))
    if model == 'models':
        times.extend((95.8, 101.7, 108, 113.8, 120, 127.5, 135))
    return times


def ffmpeg(*args, data=None):
    return sp.run([FFMPEG, '-nostdin', '-v', 'error', '-xerror', *map(str, args)],
                  input=data, check=True, stdout=sp.PIPE).stdout


def samples(path, rate, channels):
    raw = ffmpeg('-i', path, '-ar', rate, '-ac', channels, '-f', 'f32le', '-')
    return np.frombuffer(raw, '<f4').reshape(-1, channels)


def mp3_format(path):
    with path.open('rb') as f:
        head = f.read(10)
        if head[:3] == b'ID3':
            size = sum((b & 127) << (7 * (3-i)) for i, b in enumerate(head[6:10]))
            if b'AutoSchema3D-Pearl-' in f.read(size):
                raise ValueError(f'Already mixed: {path}')
        else:
            f.seek(0)
        h = f.read(4)
    if len(h) != 4 or h[0] != 255 or h[1] & 254 != 250 or h[2] & 12 == 12:
        raise ValueError(f'Expected a dry MPEG-1 Layer III track: {path}')
    return (44100, 48000, 32000)[(h[2] >> 2) & 3], 1 if h[3] >> 6 == 3 else 2


def rms(x):
    return math.sqrt(np.mean(np.square(x), dtype=np.float64))


def audio_format(src):
    if src.name == 'juniper-en.flac':
        return 48000, 2
    return mp3_format(src)


def mix(src, output, beds):
    rate, channels = audio_format(src)
    dry = samples(src, rate, channels)
    if src.name == 'juniper-en.flac' and len(dry) != 180 * rate:
        raise ValueError('The English Model Y narration must cover all 10 chapters')
    if len(dry) < rate or rms(dry) < .001:
        raise ValueError(f'Empty voice: {src}')
    stem = beds[rate]
    bed = np.resize(stem, len(dry)).reshape(-1, 1)
    # Fade the score over the final half second of the film.
    fade = rate // 2
    bed[-fade:, 0] *= np.linspace(1, 0, fade)
    ratio = 10 ** (-16 / 20)
    bed *= ratio * rms(dry) / rms(bed)
    audio = dry + bed
    # Linear gain only. Do not trim, time-stretch or gate the voice.
    gain = min(1., .87 / float(np.max(np.abs(audio))))
    audio *= gain
    temp = output / (src.stem + '.tmp.mp3')
    dest = output / (src.stem + '.mp3')
    if dest.exists():
        raise FileExistsError(dest)
    try:
        ffmpeg('-y', '-f', 'f32le', '-ar', rate, '-ac', channels, '-i', '-',
               '-codec:a', 'libmp3lame', '-b:a', '112k' if channels == 1 else '128k',
               '-metadata', 'comment='+TAG.decode(), temp, data=audio.astype('<f4').tobytes())
        final = samples(temp, rate, channels)
        if final.shape != dry.shape:
            raise ValueError(f'Sample count/channel mismatch: {src}')
        peak = float(np.max(np.abs(final)))
        # Validate the original voice and the isolated music separately after encoding.
        voice = dry.mean(axis=1)
        decoded = final.mean(axis=1) / gain
        corr = float(np.mean(voice * decoded)) / (rms(voice)*rms(decoded))
        residue = decoded - voice
        music = float(np.mean(residue * bed[:, 0])) / (rms(bed)*rms(residue))
        if not (peak < 1 and corr > .97 and music > .81):
            raise ValueError(f'Failed QA {src}: peak {peak}, voice {corr}, music {music}')
        temp.rename(dest)
        return dict(name=dest.name, rate=rate, channels=channels, samples=len(dry),
                    peak=round(peak, 5), voice=round(corr, 5), score=round(music, 5))
    finally:
        temp.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('names', nargs='*')
    parser.add_argument('--catalog', action='store_true')
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--juniper-voice', type=Path, help='Isolated juniper-en.flac, never a mixed MP3')
    args = parser.parse_args()
    if args.source.resolve() == args.output.resolve() or args.catalog == bool(args.names):
        parser.error('Use a separate output and either --catalog or a list of filenames.')
    args.output.mkdir(parents=True, exist_ok=True)
    tracks = sorted(args.source.glob('*.mp3')) if args.catalog else [args.source / n for n in args.names]
    # The historical archive includes the former V6 4Runner narration.
    # It is incompatible with the replacement hybrid tour.
    tracks = [p for p in tracks if p.name.split('-', 1)[0] not in VOICE_ONLY | {'rav4'}]
    for i, path in enumerate(tracks):
        if path.name == 'juniper-en.mp3':
            if not args.juniper_voice or args.juniper_voice.name != 'juniper-en.flac':
                parser.error('Provide --juniper-voice with juniper-en.flac to avoid double scoring')
            tracks[i] = args.juniper_voice
    rates = {audio_format(p)[0] for p in tracks}
    beds = {r: samples(SCORE, r, 1)[:, 0] for r in rates}
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        for result in pool.map(lambda p: mix(p, args.output, beds), tracks):
            print(json.dumps(result), flush=True)


if __name__ == '__main__':
    main()
