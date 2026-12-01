"""Cam and follower, 9:16 short timed to its 6-line voiceover (voiceovers/cam). ~54 s.
Continuous play: the slowest speed makes each phase last as long as its narration line, so the motion
on screen always matches what is being said. Speed line: input to max + faster speed. Closing: orbit, slowest."""

VO = [0.3, 9.8, 18.6, 27.3, 35.5, 44.6]
END = 54.0


def build(r, Script, c):
    d = r["drive"]
    thumb = lambda v: (d["x"] + 9 + (d["w"] - 18) * v / 100, d["y"] + d["h"] / 2)
    st = r["stage"]
    s = Script(start=(st["w"] * 0.8, st["h"] * 0.82))
    at = lambda T: s.wait(max(0.0, T - s.t))
    at(VO[1] - 0.8); s.move((st["w"] * 0.66, st["h"] * 0.66), 2.5)
    at(VO[3] - 1.0); s.move((st["w"] * 0.74, st["h"] * 0.72), 2.0)
    at(VO[4] - 1.2); s.move(thumb(2), 1.0)
    at(VO[4] + 1.5); s.drag(thumb(100), 1.8)
    s.wait(0.4).move(c(r["speeds"][1]), 0.8).wait(0.1).click()
    at(VO[5] - 0.6); s.move((st["w"] * 0.5, st["h"] * 0.5), 0.5)
    at(VO[5]); s.drag((st["w"] * 0.26, st["h"] * 0.48), 1.7)
    s.wait(0.5).drag((st["w"] * 0.502, st["h"] * 0.501), 1.7)
    s.wait(0.3).move(c(r["speeds"][0]), 0.8).wait(0.1).click()
    s.wait(0.2).move((st["w"] * 0.82, st["h"] * 0.82), 0.9)
    at(END)
    return s
