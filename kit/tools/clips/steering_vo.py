"""Rack and pinion steering, 9:16 short timed to its 6-line voiceover (voiceovers/steering). ~51.5 s.
No step clicks: the sweep plays at 10 deg/s so each 90-degree phase starts with its narration line."""

VO = [0.30, 7.20, 16.30, 25.30, 34.30, 41.60]
END = 51.6


def build(r, Script, c):
    d = r["drive"]
    thumb = lambda v: (d["x"] + 9 + (d["w"] - 18) * v / 100, d["y"] + d["h"] / 2)
    st = r["stage"]
    s = Script(start=(st["w"] * 0.8, st["h"] * 0.82))
    at = lambda T: s.wait(max(0.0, T - s.t))
    at(VO[1] - 0.8); s.move((st["w"] * 0.62, st["h"] * 0.62), 2.5)          # drift toward the steering wheel
    at(VO[3] - 1.0); s.move((st["w"] * 0.7, st["h"] * 0.7), 2.0)
    at(VO[5] - 1.2); s.move(thumb(5), 1.0)
    at(VO[5] + 0.1); s.drag(thumb(35), 1.6)                                  # sweep faster
    s.wait(0.6).move((st["w"] * 0.5, st["h"] * 0.48), 0.8)
    s.wait(0.1).drag((st["w"] * 0.28, st["h"] * 0.46), 1.7)                  # orbit
    s.wait(0.5).drag((st["w"] * 0.502, st["h"] * 0.481), 1.7)
    s.wait(0.3).move(c(r["speeds"][0]), 0.8).wait(0.1).click()               # 1/4 speed
    s.wait(0.2).move((st["w"] * 0.82, st["h"] * 0.82), 0.9)
    at(END)
    return s
