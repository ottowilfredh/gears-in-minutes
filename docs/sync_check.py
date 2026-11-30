"""Print phase / speed / play changes from a record.py --dry --log file, to check narration sync.
    python3 docs/sync_check.py kit/out/<slug>.json <cycle> <bound1> <bound2> ...   (phase start angles, e.g. 360 0 45 90)"""
import json, sys
f = json.load(open(sys.argv[1]))["frames"]; cyc = float(sys.argv[2]); b = [float(x) for x in sys.argv[3:]]
ph = lambda th: max(k for k, s in enumerate(b) if th % cyc >= s)
prev = None
for n, (rate, inp, th, slow, play) in enumerate(f):
    k = (ph(th), slow, play)
    if k != prev and (prev is None or k[0] != prev[0] or k[1:] != prev[1:]):
        if not (play and prev and prev[1:] == k[1:] and rate > 8):   # skip the blur of phases at full speed
            print(f"{n / 60:6.2f}s phase={k[0] + 1} slow={slow} playing={play} rate={rate:.1f}")
    prev = k
