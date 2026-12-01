"""Print phase changes (and speed / play changes) from a record.py --dry --log file, to check narration sync.
    python3 docs/sync_check.py kit/out/<slug>.json <cycle> <bound1> <bound2> ...   (phase start angles, e.g. 360 0 70 140)
Changes closer than 0.4 s to the previous printed one are skipped (the blur when running fast)."""
import json, sys

f = json.load(open(sys.argv[1]))["frames"]
cyc = float(sys.argv[2]); b = [float(x) for x in sys.argv[3:]]
ph = lambda th: max(k for k, s in enumerate(b) if th % cyc >= s)
prev, last = None, -9.0
for n, (rate, inp, th, slow, play) in enumerate(f):
    k = (ph(th), slow, play)
    t = n / 60
    if k != prev and t - last >= 0.4:
        print(f"{t:6.2f}s phase={k[0] + 1} slow={slow} playing={play} rate={rate:.1f}")
        last = t
    prev = k
