"""Geneva drive 9:16 short timed to the 6-line English voiceover (out/vo/t1..t6.wav). ~48.5 s.
Absolute cue times: each step click lands ~0.3 s before its narration line starts."""

VO = [0.30, 8.30, 15.70, 24.60, 33.30, 40.40]   # line start times (s), used by the mux step too


def build(r, Script, c):
    d = r["drive"]
    thumb = lambda v: (d["x"] + 9 + (d["w"] - 18) * v / 100, d["y"] + d["h"] / 2)
    st = r["stage"]
    s = Script(start=(st["w"] * 0.7, st["h"] * 0.78))
    at = lambda T: s.wait(max(0.0, T - s.t))

    # L1 intro (machine running in Hold) ... move to the step button while it speaks
    at(6.6); s.move(c(r["next"]), 1.0)
    at(VO[1] - 0.3); s.click()                      # L2: pin catches the slot
    at(VO[2] - 0.3); s.click()                      # L3: pin lets go
    at(VO[3] - 0.3); s.click()                      # L4: locked, light on
    at(VO[4] - 1.2); s.move(c(r["play"]), 0.7)
    at(VO[4] - 0.2); s.click()                      # L5: run it
    s.wait(0.3).move(thumb(15), 1.0)
    at(VO[4] + 2.6); s.drag(thumb(100), 1.8)        # up to 24 fps on "twenty-four"
    at(VO[5] - 0.6); s.move((st["w"] * 0.45, st["h"] * 0.55), 0.5)
    at(VO[5]); s.drag((st["w"] * 0.2, st["h"] * 0.53), 1.7)       # L6: orbit out
    s.wait(0.5).drag((st["w"] * 0.452, st["h"] * 0.551), 1.7)    # and back
    s.wait(0.3).move(c(r["speeds"][0]), 0.8).wait(0.1).click()    # slowest: 1/48
    s.wait(0.2).move((st["w"] * 0.82, st["h"] * 0.8), 0.9)
    at(48.6)
    return s
