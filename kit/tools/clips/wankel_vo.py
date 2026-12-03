"""Wankel rotary engine, 9:16 short timed to its 6-line voiceover (voiceovers/wankel). ~56 s.
Continuous play (see cam_vo.py): lines 2..5 land on the four phases of one chamber; line 6 drags the throttle to max,
clicks the faster speed, then orbits out and back and returns to the slowest speed."""

VO = [0.3, 8.5, 18.18, 27.85, 37.53, 44.95]
END = 56.0


def build(r, Script, c):
    d = r["drive"]
    thumb = lambda v: (d["x"] + 9 + (d["w"] - 18) * v / 100, d["y"] + d["h"] / 2)
    st = r["stage"]
    s = Script(start=(st["w"] * 0.8, st["h"] * 0.82))
    at = lambda T: s.wait(max(0.0, T - s.t))
    at(VO[1] - 0.8); s.move((st["w"] * 0.66, st["h"] * 0.66), 2.5)
    at(VO[3] - 1.0); s.move((st["w"] * 0.74, st["h"] * 0.72), 2.0)
    at(VO[5] - 1.0); s.move(thumb(2), 0.9)
    at(VO[5] + 0.1); s.drag(thumb(100), 1.5)
    s.wait(0.3).move(c(r["speeds"][1]), 0.7).wait(0.1).click()
    s.wait(0.4).move((st["w"] * 0.5, st["h"] * 0.5), 0.5)
    s.drag((st["w"] * 0.26, st["h"] * 0.48), 1.6)
    s.wait(0.4).drag((st["w"] * 0.502, st["h"] * 0.501), 1.6)
    s.wait(0.3).move(c(r["speeds"][0]), 0.8).wait(0.1).click()
    s.wait(0.2).move((st["w"] * 0.82, st["h"] * 0.82), 0.9)
    at(END)
    return s
