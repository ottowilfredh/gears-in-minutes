# Using teardown in Gears in Minutes

[elvarofficial/teardown](https://github.com/elvarofficial/teardown) (MIT) is a Claude Code skill that builds 3D machine
simulators and records them with a synced procedural score. We keep the Inkworks look (white drawing, ink outlines,
numbered balloons) and take two things from it. Clone it to `/home/user/elvarofficial/teardown` (PIPELINE.md step 0).

## 1. Sound: a quiet music bed under the narration

`kit/tools/score_bed.py` imports teardown's `sfx/` engine (pure Python, 48 kHz, reproducible) and builds, from the
voiceover spec's cue times:

- a soft e-piano chord bed with bass, no drums; one of 4 calm loops picked from the slug;
- a quiet click 0.25 s before each phase line (lines 2 to 4), where the machine starts the motion;
- a rising air on the speed-up line, a falling air on the closing orbit.

`kit/tools/voiceover.py --bed` mixes it 16 dB under its -14 LUFS master, ducks it under the voice (sidechain), and brings
the mix back to -14 LUFS. Teardown's rule holds: accent, never narrate. The voice must always be clearly on top.
Do not add drums or a melody line; they fight the narration at phone volume.

## 2. Rules to borrow while building and reviewing

From teardown's SKILL.md, rephrased for our Shorts:

1. **Start from a reference.** Find a photo, a cutaway drawing or a manual figure of the real thing before modelling.
   A mechanism invented from a sentence comes out generic.
2. **Real numbers, one source.** Real dimensions (tooth counts, link lengths, strokes). Every readout and callout comes from
   the same function that poses the parts. Check one number by hand.
3. **One input drives everything.** Pose from theta only; nothing keyframed by hand (we already do this).
4. **The part doing the work stands out.** Use the accent colour on the part that is working in the current phase.
5. **Pick the camera for the mechanism.** A planar linkage seen face-on collapses into a lattice; use a 3/4 view when depth matters.
6. **Fix collisions with a number.** When a part pokes through another, change the parameter, never hide it with the camera.
7. **Frame 0 is the thumbnail.** The first frame must already show the whole machine clearly.
8. **Hold each state long enough to read:** 1 s for a short phrase plus 0.25 s per word beyond three.
9. **Composition:** one focal point per frame, nothing important within 60 px of an edge (on 1080 wide), labels never
   cover the part they name, labels never under 34 px on a 1080 canvas.
10. **Easing:** entrances `cubic-bezier(0.16, 1, 0.3, 1)`, exits at half the entrance length, state to state
    `cubic-bezier(0.65, 0, 0.35, 1)`; linear only for continuous motion.

Review checklist (in addition to the contact sheet): every touching part touches, nothing passes through anything,
the numbers on the readouts match the pose, nothing clipped, the key readout reads at phone width.

Credits: the teardown sound engine and review rules come from whaleyxbt/claude-motion (MIT); recorded samples are CC0
(see teardown's `sfx/samples/SOURCES.md`). We only import the engine; no samples are used by default.
