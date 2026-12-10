"""Quiet procedural music bed for a Short, built with the teardown sound engine
(github.com/elvarofficial/teardown, MIT, `sfx/`), timed from the voiceover spec.

    python3 tools/score_bed.py ../voiceovers/<slug>/spec.json out/<slug>-silent.mp4 out/<slug>-bed.wav

What it lays down (accent, never narrate; the voice stays on top):
  - a soft e-piano chord bed with bass, no drums, faded in and out; the key and chord loop are picked
    from the slug so neighbouring videos do not sound the same;
  - a quiet click on every phase cue (lines 2..k), where the machine starts the motion being described;
  - a soft rising air on the speed-up line and a falling air on the closing orbit.
The WAV is mastered to -14 LUFS by the engine; `voiceover.py --bed` mixes it well under the voice and ducks it
while the narrator talks.

Needs the teardown repo: $TEARDOWN_DIR, default /home/user/elvarofficial/teardown
(clone: GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/elvarofficial/teardown /home/user/elvarofficial/teardown).
"""
import argparse, json, os, subprocess, sys, zlib

TD = os.environ.get("TEARDOWN_DIR", "/home/user/elvarofficial/teardown")
if not os.path.isdir(os.path.join(TD, "sfx")):
    sys.exit(f"teardown sfx not found in {TD}: clone github.com/elvarofficial/teardown there or set TEARDOWN_DIR")
sys.path.insert(0, TD)

from sfx.mix import Mix  # noqa: E402
from sfx.score_kit import airy, bed, chords  # noqa: E402
from sfx.synth import click  # noqa: E402

# Calm, open loops (major 7ths and add9s read as "curious", not sad). One is picked per slug.
LOOPS = [
    (84, chords("Fmaj7:F2 C3 E3 A3/F1", "Cmaj7:C3 E3 G3 B3/C2", "Am7:A2 E3 G3 C4/A1", "G6:G2 D3 E3 B3/G1")),
    (80, chords("Dmaj9:D3 F#3 A3 E4/D2", "Bm7:B2 F#3 A3 D4/B1", "Gmaj7:G2 D3 F#3 B3/G1", "Aadd9:A2 E3 B3 C#4/A1")),
    (88, chords("Ebmaj7:Eb3 G3 Bb3 D4/Eb2", "Cm9:C3 Eb3 G3 D4/C2", "Abmaj7:Ab2 Eb3 G3 C4/Ab1", "Bb6:Bb2 F3 G3 D4/Bb1")),
    (82, chords("Cmaj9:C3 E3 G3 D4/C2", "Em7:E3 G3 B3 D4/E2", "Fmaj7:F2 C3 E3 A3/F1", "Gsus2:G2 D3 A3 D4/G1")),
]


def dur(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("spec"); ap.add_argument("video"); ap.add_argument("out")
    ap.add_argument("--loop", type=int, default=None, help="force a chord loop 0..3 (default: from the slug)")
    a = ap.parse_args()
    spec = json.load(open(a.spec))
    cues = spec["cues"]
    slug = os.path.basename(os.path.dirname(os.path.abspath(a.spec)))
    d = round(dur(a.video), 3)
    k = a.loop if a.loop is not None else zlib.crc32(slug.encode()) % len(LOOPS)
    bpm, loop = LOOPS[k]

    mix = Mix(d, seed=zlib.crc32(slug.encode()) % 1000)
    left, right, low, _ = bed(d, bpm, loop, (), kicks=(), snares=(), hats=0, keys_vel=0.6, keys_lp=3200)
    mix.put_stereo(0, left, right, 0.14)
    mix.put(0, low, 0.10)
    for t in cues[1:-2]:                       # phase starts
        mix.put(max(0.0, t - 0.25), click(2200, 0.025), 0.05)
    if len(cues) >= 3:
        mix.put(max(0.0, cues[-2] - 0.2), airy(1.6, 500, 1700, 0.6), 0.03)   # speed-up line
        mix.put(max(0.0, cues[-1] - 0.2), airy(1.8, 1500, 600, 0.6), 0.025)  # closing orbit
    stats = mix.master(target_lufs=-14.0)
    mix.write(a.out)
    print(f"wrote {a.out}: {d}s, loop {k} ({bpm} bpm), {mix.count} sounds, {stats['lufs']:.1f} LUFS, peak {stats['peak_db']:.1f} dBFS")


if __name__ == "__main__":
    main()
