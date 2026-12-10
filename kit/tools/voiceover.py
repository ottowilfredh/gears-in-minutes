"""Lay a voiceover onto a silent Inkworks clip: trim each line, place it at its cue, normalise to
-14 LUFS, write an .srt, and mux into the final MP4.

    python3 tools/voiceover.py spec.json silent.mp4 final.mp4 [--srt final.srt] [--bed bed.wav]

--bed lays a music bed (from tools/score_bed.py) under the voice: --bed-db below the voice (default -16 dB),
ducked a further ~6 dB while the narrator talks, then the whole mix is brought back to the LUFS target.

spec.json:
  { "cues": [0.30, 8.30, ...],                      # line start times in seconds (same list as the clip plan's VO)
    "lines": [ {"audio": "vo/l1.mp3", "text": "How does ..."}, ... ] }   # audio paths relative to spec.json

Check before rendering: each trimmed line must end before the next cue (the script prints overlaps and exits 1).
Needs ffmpeg/ffprobe on PATH. Stdlib only.
"""
import argparse, json, os, re, subprocess, sys, tempfile

TRIM = ("silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
        "silenceremove=start_periods=1:start_threshold=-45dB,areverse")


def dur(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]))


def loudness(path):
    out = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    i = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", out)[-1])
    p = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", out)[-1])
    return i, p


def ts(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("spec"); ap.add_argument("silent"); ap.add_argument("out")
    ap.add_argument("--srt", default="")
    ap.add_argument("--lufs", type=float, default=-14.0)
    ap.add_argument("--bed", default="", help="music bed WAV to mix under the voice")
    ap.add_argument("--bed-db", type=float, default=-16.0, help="bed level relative to its -14 LUFS master")
    a = ap.parse_args()
    spec = json.load(open(a.spec))
    base = os.path.dirname(os.path.abspath(a.spec))
    cues, lines = spec["cues"], spec["lines"]
    assert len(cues) == len(lines), "one cue per line"
    vdur = dur(a.silent)
    tmp = tempfile.mkdtemp()

    trimmed, durs = [], []
    for k, ln in enumerate(lines):
        t = os.path.join(tmp, f"t{k}.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(base, ln["audio"]), "-af", TRIM, "-ar", "48000", "-ac", "1", t], check=True)
        trimmed.append(t); durs.append(dur(t))
    bad = False
    for k in range(len(cues)):
        end = cues[k] + durs[k]
        limit = cues[k + 1] if k + 1 < len(cues) else vdur
        flag = "OVERLAP" if end > limit - 0.1 else "ok"
        bad |= flag != "ok"
        print(f"  line {k + 1}: {cues[k]:6.2f} -> {end:6.2f}s (next {limit:6.2f})  {flag}")
    if bad:
        sys.exit("lines overlap: lengthen the gaps in the clip plan or shorten the text, then re-render")

    ins, fl = [], []
    for k, t in enumerate(trimmed):
        ins += ["-i", t]
        fl.append(f"[{k}]adelay={int(cues[k] * 1000)}:all=1[a{k}]")
    fl.append("".join(f"[a{k}]" for k in range(len(trimmed))) + f"amix=inputs={len(trimmed)}:normalize=0,apad=whole_dur={vdur},atrim=0:{vdur}[m]")
    mix = os.path.join(tmp, "mix.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fl), "-map", "[m]", "-ar", "48000", "-ac", "2", mix], check=True)
    i0, _ = loudness(mix)
    norm = os.path.join(tmp, "norm.wav")      # dynamic loudnorm tames peaks; it usually lands a little under target
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mix, "-af", f"loudnorm=I={a.lufs}:TP=-1.5:LRA=11", "-ar", "48000", norm], check=True)
    i, p = loudness(norm)
    gain = a.lufs - i                         # close the gap; a limiter holds peaks near -1.5 dBFS
    vo = os.path.join(tmp, "vo.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", norm, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.84:level=false", vo], check=True)
    i = i0
    i2, p2 = loudness(vo)
    print(f"  loudness {i:.1f} -> {i2:.1f} LUFS, peak {p2:.1f} dBFS")
    if a.bed:
        both = os.path.join(tmp, "both.wav")
        fc = (f"[1:a]aformat=channel_layouts=stereo,aresample=48000,volume={a.bed_db}dB,apad=whole_dur={vdur},atrim=0:{vdur}[b];"
              "[0:a]asplit=2[v][key];"
              "[b][key]sidechaincompress=threshold=0.02:ratio=4:attack=40:release=600:makeup=1[bd];"
              "[v][bd]amix=inputs=2:normalize=0[m]")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vo, "-i", a.bed, "-filter_complex", fc, "-map", "[m]", "-ar", "48000", both], check=True)
        ib, _ = loudness(both)
        vo = os.path.join(tmp, "vo_bed.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", both, "-af", f"volume={a.lufs - ib:.2f}dB,alimiter=limit=0.84:level=false", vo], check=True)
        i3, p3 = loudness(vo)
        print(f"  with bed ({a.bed_db:+.0f} dB, ducked): {i3:.1f} LUFS, peak {p3:.1f} dBFS")

    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.silent, "-i", vo, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", a.out], check=True)
    if a.srt:
        with open(a.srt, "w") as f:
            for k, ln in enumerate(lines):
                f.write(f"{k + 1}\n{ts(cues[k])} --> {ts(cues[k] + durs[k])}\n{ln['text']}\n\n")
    print(f"wrote {a.out}")


if __name__ == "__main__":
    main()
