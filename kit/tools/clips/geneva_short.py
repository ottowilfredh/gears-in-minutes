"""Geneva drive, 9:16 short (figure layout, ?portrait): step the three phases, run it, push to cinema rate,
orbit, then drop to the slowest speed. ~27 s. Record with --vertical."""


def build(r, Script, c):
    d = r["drive"]
    thumb = lambda v: (d["x"] + 9 + (d["w"] - 18) * v / 100, d["y"] + d["h"] / 2)
    st = r["stage"]

    s = Script(start=(st["w"] * 0.7, st["h"] * 0.78))
    s.wait(2.4)                                                        # camera settles
    s.move(c(r["next"]), 1.0).wait(0.15).click()                       # catch
    s.wait(2.2).click()                                                # release
    s.wait(2.2).click()                                                # hold: light on
    s.wait(2.4).move(c(r["play"]), 0.6).wait(0.1).click()              # run
    s.wait(2.2).move(thumb(15), 1.0).wait(0.2).drag(thumb(100), 1.6)   # up to 24 fps
    s.wait(3.2)
    s.move((st["w"] * 0.45, st["h"] * 0.55), 0.9).wait(0.15).drag((st["w"] * 0.2, st["h"] * 0.53), 1.7)   # orbit out
    s.wait(0.8).drag((st["w"] * 0.452, st["h"] * 0.551), 1.7)          # and back
    s.wait(0.6).move(c(r["speeds"][0]), 1.0).wait(0.1).click()         # slowest: 1/48
    s.wait(0.3).move((st["w"] * 0.82, st["h"] * 0.8), 1.0)
    s.wait(3.5)
    return s
