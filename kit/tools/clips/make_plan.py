"""Write a continuous-play clip plan + voiceover spec from cue times (see PIPELINE.md step 4).
    python3 kit/tools/clips/make_plan.py <slug> "<Title>" <end> <thumb0> <drag_at> <orbit_y> cue1 ... cue6
Reads the narration text from voiceovers/<slug>/lines.txt (one line per cue)."""
import json, sys, pathlib
slug, title, end, thumb0, drag_at, oy = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6])
vo = [float(x) for x in sys.argv[7:]]
root = pathlib.Path(__file__).resolve().parents[3]
src = (root / "kit/tools/clips/cam_vo.py").read_text()
body = src[src.index("def build"):]
body = body.replace("thumb(2)", f"thumb({thumb0:g})").replace("VO[4] + 1.5", f"VO[4] + {drag_at:g}")
body = body.replace('st["h"] * 0.5), 0.5)', f'st["h"] * {oy:g}), 0.5)').replace('st["h"] * 0.48), 1.7)', f'st["h"] * {oy - 0.02:g}), 1.7)').replace('st["h"] * 0.501), 1.7)', f'st["h"] * {oy + 0.001:g}), 1.7)')
head = f'"""{title}, 9:16 short timed to its 6-line voiceover (voiceovers/{slug}). ~{end:.0f} s. Continuous play (see cam_vo.py)."""\n\nVO = {vo}\nEND = {end}\n\n\n'
(root / f"kit/tools/clips/{slug}_vo.py").write_text(head + body)
lines = [l.strip() for l in (root / f"voiceovers/{slug}/lines.txt").read_text().splitlines() if l.strip()]
assert len(lines) == len(vo)
json.dump({"voice": "GQQpeRnV5mCWTgxKhGo5 eleven_v4", "cues": vo, "lines": [{"audio": f"l{i + 1}.mp3", "text": t} for i, t in enumerate(lines)]},
          open(root / f"voiceovers/{slug}/spec.json", "w"), indent=2)
print("wrote", slug)
