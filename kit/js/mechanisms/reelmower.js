/* =========================================================================
   PUSH REEL MOWER. Each wheel (250 mm across) has a ring gear with teeth on
   the INSIDE (50 teeth). A small 10 tooth pinion on the reel shaft meshes with
   it, so the reel spins 5 times for every turn of the wheels, the same way
   round. The reel (160 mm across) carries 5 blades. Under it sits the bed
   knife, a fixed steel bar 40 mm above the ground. Each blade sweeps the grass
   back onto the bed knife and shears it like scissors, then flings the cut
   tips out behind. 5 blades x 5 reel turns = 25 snips per wheel turn, one
   every 31 mm of travel.
   Side view in XY, 1 unit = 100 mm, wheel axle at (0, WR), z across the mower.
   The mower stays put and the lawn slides back under it.
   One cycle = one blade pass = 72 degrees of reel = 14.4 degrees of wheel.
   Cycle 360: 0..120 gather, 120..240 shear (the cut at 180), 240..360 throw.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const WR = 1.25;                                   // wheel radius (250 mm wheel)
const RG = 0.95, RP = 0.19, RATIO = RG / RP;       // ring gear and pinion pitch radii: 5 : 1
const RR = 0.8, BLADES = 5;                        // reel radius and blade count
const CUT = 0.4;                                   // bed knife height (40 mm)
const RCY = CUT + RR;                              // reel axle height
const RCX = Math.sqrt((RG - RP) ** 2 - (RCY - WR) ** 2);   // pinion meshes inside the ring
const KA = -95;                                    // blade angle where it meets the bed knife
const XK = RCX + RR * Math.cos(KA * D2R);          // bed knife edge x
const A0 = KA + 36;                                // working blade angle at the start of a cycle
const PITCH = WR * (360 / BLADES / RATIO) * D2R;   // travel per blade pass: 0.314 = 31 mm
const TALL = 0.8;
const C = { gat: HUES.blue, shr: HUES.red, thr: HUES.ochre };

const reelDeg = (theta) => A0 - theta / RATIO;     // angle of blade 0 (degrees, clockwise = forward)
const travelOf = (theta) => WR * (theta / RATIO / RATIO) * D2R;

export default {
  id: 'reelmower',
  meta: {
    pageTitle: 'How a Push Reel Mower Works',
    fig: 'Fig. 59',
    caption: 'Push reel mower · wheel ring gear · pinion · five blade reel · bed knife',
    title: 'How a push mower cuts grass <em>with no engine</em>',
    lede: 'A gear inside each wheel spins the blades five times faster than the wheels. Every blade traps the grass against a fixed bed knife and snips it like scissors.',
    titleBlock: { title: 'Reel mower', dwg: 'KIT-59-360' },
    alt: 'Interactive 3D push reel mower with wheels, internal ring gear, pinion, five blade reel, bed knife and grass being cut',
    layout: 'figure',
  },
  cycle: 360,
  start: 272.7,
  phases: [
    { name: 'Gather', nick: 'sweep', list: 'Gather', short: 'GATHER', key: 'A blade sweeps grass to the knife', color: C.gat,
      text: 'Push the mower and the wheels turn a gear that spins the reel five times faster. A curved blade comes down and sweeps the grass back toward the bed knife.' },
    { name: 'Shear', nick: 'snip', list: 'Shear', short: 'SHEAR', key: 'Blade and bed knife snip like scissors', color: C.shr,
      text: 'The blade slides across the edge of the bed knife, a fixed steel bar just above the ground. The grass caught between them is snipped clean, like scissors.' },
    { name: 'Throw', nick: 'fling', list: 'Throw', short: 'THROW', key: 'Clippings are flung out behind', color: C.thr,
      text: 'The blade carries on round and flings the cut tips out behind. Then the next blade arrives: twenty five snips for every turn of the wheels.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Mower', short: 'Mower', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Blade passes per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 30, red: 31, minor: 1, major: 5, label: 'Snips', unit: 'per turn', value: () => 25, readout: (v) => v.toFixed(0) },
  plot: { label: 'Blade height vs cycle', x: (phi) => phi / 360, y: (phi) => (RCY + RR * Math.sin((A0 - phi / RATIO) * D2R)) * 100, yUnit: 'mm', xTicks: ['start', 'cycle', 'end'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Five blades, five reel turns per wheel turn: twenty five snips.', markers: [] },
  layers: [{ key: 'body', label: 'Body', on: true }],
  view: PORTRAIT
    ? { target: [0.25, 1.55, 0], dir: [2.4, 1.5, 1.9], radius: 1.75, radiusFigure: 1.75, radiusCompact: 1.75, minDist: 3, maxDist: 40,
        box: [[-1.5, 0, -0.9], [1.9, 3.3, 0.9]] }
    : { target: [0.25, 1.55, 0], dir: [2.4, 1.5, 1.9], radius: 1.75, radiusFigure: 1.75, radiusCompact: 1.85, minDist: 3, maxDist: 40,
        box: [[-1.5, 0, -0.9], [1.9, 3.3, 0.9]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, gearGeometry, stream } = kit;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const root = new THREE.Group(); scene.add(root);
    const body = new THREE.Group(); root.add(body);
    const metal = toon('#dfe4ec');
    const ZW = 0.78, ZR = 0.62;                      // wheel plane, reel half width

    // ---- lawn ----
    root.add(part(new THREE.BoxGeometry(3.6, 0.04, 1.9).translate(0.2, -0.02, 0), toon('#dfe9d6'), { edges: 0 }));

    // ---- wheels: rim, spokes, tyre, ring gear with inside teeth (near wheel) ----
    const tyreMat = toon('#b8c0cc');
    const wheels = [];
    for (const z of [ZW, -ZW]) {
      const w = new THREE.Group(); w.position.set(0, WR, z); root.add(w); wheels.push(w);
      w.add(part(new THREE.TorusGeometry(WR - 0.06, 0.06, 10, 64), tyreMat));
      w.add(part(new THREE.TorusGeometry(WR - 0.14, 0.025, 8, 64), metal));
      for (let k = 0; k < 6; k++) w.add(part(new THREE.BoxGeometry(0.035, RG - 0.12, 0.03).translate(0, (RG - 0.12) / 2 + 0.06, 0).rotateZ(k * Math.PI / 3), metal, { edges: 0 }));
      w.add(part(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 20).rotateX(Math.PI / 2), M.dark));
    }
    const ring = new THREE.Shape(); ring.absarc(0, 0, RG + 0.09, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); const T = 50;
    for (let k = 0; k <= T * 4; k++) { const a = -(k / (T * 4)) * Math.PI * 2, rr = (k % 4 < 2) ? RG - 0.025 : RG + 0.025; k === 0 ? hole.moveTo(rr * Math.cos(a), rr * Math.sin(a)) : hole.lineTo(rr * Math.cos(a), rr * Math.sin(a)); }
    ring.holes.push(hole);
    const ringMat = toon('#dde3ec');
    const ringGear = part(new THREE.ExtrudeGeometry(ring, { depth: 0.05, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -0.07), ringMat, { edges: 0 });
    wheels[0].add(ringGear);
    const wmark = part(new THREE.BoxGeometry(0.05, 0.22, 0.012).translate(0, WR - 0.25, 0.04), toon('#e5482f'), { edges: 0, outline: false }); wheels[0].add(wmark);

    // ---- side plates and handle ----
    const plate = new THREE.Shape();
    plate.moveTo(-0.15, WR - 0.1); plate.lineTo(RCX + 0.2, RCY - 0.25); plate.lineTo(RCX + 0.25, RCY + 0.2); plate.lineTo(-0.05, WR + 0.25); plate.lineTo(-0.15, WR - 0.1);
    for (const z of [ZW - 0.12, -ZW + 0.12]) body.add(ghost(new THREE.ExtrudeGeometry(plate, { depth: 0.03, bevelEnabled: false }).translate(0, 0, z - 0.015)));
    for (const z of [ZW - 0.12, -ZW + 0.12]) {
      const len = Math.hypot(1.15, 2.05);
      root.add(part(new THREE.CylinderGeometry(0.03, 0.03, len, 12).translate(0, len / 2, 0).rotateZ(Math.atan2(1.15, 2.05)).translate(0, WR, z), metal));
    }
    root.add(part(new THREE.CylinderGeometry(0.045, 0.045, 2 * ZW - 0.1, 16).rotateX(Math.PI / 2).translate(-1.15, WR + 2.05, 0), M.rubber));

    // ---- pinion on the reel shaft (near side) ----
    const pinMat = toon('#c3ccd8');
    const pinion = new THREE.Group(); pinion.position.set(RCX, RCY, ZW - 0.07); root.add(pinion);
    pinion.add(part(gearGeometry(RP + 0.025, 10, 0.06, 0.03, 0.05).rotateY(-Math.PI / 2), pinMat));
    pinion.add(part(new THREE.BoxGeometry(0.018, 0.2, 0.01).translate(0, 0.1, 0.035), toon('#e5482f'), { edges: 0, outline: false }));

    // ---- the reel: shaft, three spiders, five blades ----
    const reel = new THREE.Group(); reel.position.set(RCX, RCY, 0); root.add(reel);
    reel.add(part(new THREE.CylinderGeometry(0.04, 0.04, 2 * ZW - 0.1, 16).rotateX(Math.PI / 2), M.dark));
    for (const z of [-0.5, 0, 0.5]) for (let j = 0; j < BLADES; j++) {
      reel.add(part(new THREE.BoxGeometry(RR - 0.08, 0.04, 0.03).translate((RR - 0.08) / 2, 0, z).rotateZ(j * 72 * D2R), metal, { edges: 0 }));
    }
    const bladeMats = [];
    for (let j = 0; j < BLADES; j++) {
      const m = toon('#c3ccd8'); bladeMats.push(m);
      const b = new THREE.Group(); b.rotation.z = j * 72 * D2R; reel.add(b);
      b.add(part(new THREE.BoxGeometry(0.16, 0.035, 2 * ZR).translate(RR - 0.07, 0.0, 0).rotateZ(0), m));
    }

    // ---- bed knife ----
    const knifeMat = toon('#c3ccd8');
    root.add(part(new THREE.BoxGeometry(0.5, 0.04, 2 * ZR + 0.1).translate(XK - 0.25, CUT - 0.025, 0), knifeMat));
    root.add(part(new THREE.BoxGeometry(0.08, 0.2, 2 * ZR + 0.1).translate(XK - 0.48, CUT - 0.12, 0), metal));

    // ---- grass: tufts one cut pitch apart, the lawn slides back under the mower ----
    const grassMat = toon('#b9d79c'), cutMat = toon('#cfe3b8');
    const NT = 8, SPAN = NT * PITCH, ZS = [-0.54, -0.36, -0.18, 0.0, 0.18, 0.36, 0.54];
    const tufts = [];
    for (let k = 0; k < NT; k++) {
      const g = new THREE.Group(); root.add(g);
      const stems = ZS.map((z, i) => {
        const s = new THREE.Group(); s.position.set((i % 2) * 0.04, 0, z); g.add(s);
        const m = part(new THREE.BoxGeometry(0.022, 1, 0.022).translate(0, 0.5, 0), grassMat, { edges: 0 }); s.add(m);
        return s;
      });
      tufts.push({ g, stems });
    }
    const clip = stream([V(XK, CUT + 0.04), ...[-110, -130, -150, -170].map((a) => V(RCX + (RR + 0.05) * Math.cos(a * D2R), RCY + (RR + 0.05) * Math.sin(a * D2R))), V(RCX - 1.25, RCY + 0.15), V(RCX - 1.6, 0.6), V(RCX - 1.75, 0.08)], C.thr, { count: 26, size: 6, parent: root });

    const mBase = new THREE.Color('#c3ccd8'), kBase = new THREE.Color('#c3ccd8'), rBase = new THREE.Color('#dde3ec');
    const cG = new THREE.Color(C.gat), cS = new THREE.Color(C.shr), cT = new THREE.Color(C.thr);
    const t180 = travelOf(180);
    let last = state.theta;
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), n = Math.floor(theta / 360);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 12, lp) * (1 - smooth(108, 120, lp));
      reel.rotation.z = reelDeg(theta) * D2R;
      pinion.rotation.z = reel.rotation.z;
      const wd = -(theta / RATIO / RATIO) * D2R;
      for (const w of wheels) w.rotation.z = wd;
      // tufts: tuft k reaches the knife at theta = 180 + 360 k
      const tr = travelOf(theta) - t180;
      tufts.forEach((t, k) => {
        const u = mod(k * PITCH - tr + 4 * PITCH, SPAN), x = XK + u - 4 * PITCH;
        t.g.position.x = x;
        const fade = smooth(0, 0.3, u) * (1 - smooth(SPAN - 0.3, SPAN, u));
        t.g.scale.set(1, Math.max(0.001, fade), 1);
        const ahead = x - XK;
        const lean = ahead > 0 ? 0.55 * (1 - clamp01(ahead / 0.25)) : 0;
        t.stems.forEach((st) => {
          if (ahead > 0) { st.scale.y = TALL; st.rotation.z = lean; st.children[0].material = grassMat; }
          else { st.scale.y = CUT + 0.01; st.rotation.z = 0; st.children[0].material = cutMat; }
        });
      });
      // the working blade this cycle
      const work = mod(n, BLADES);
      bladeMats.forEach((m, j) => m.color.copy(mBase).lerp(ph === 0 ? cG : ph === 1 ? cS : cT, j === work ? 0.6 * glow : 0));
      knifeMat.color.copy(kBase).lerp(cS, ph === 1 ? 0.55 * glow : 0);
      ringMat.color.copy(rBase).lerp(cG, ph === 0 ? 0.45 * glow : 0);
      pinMat.color.copy(kBase).lerp(cG, ph === 0 ? 0.45 * glow : 0);
      const d = theta - last; last = theta;
      const fl = ph === 2 ? Math.sin(Math.PI * clamp01((phi - 244) / 112)) : 0;
      if (Math.abs(d) < 180) clip.advance(Math.max(0, d) / 90 * (fl > 0.02 ? 1 : 0));
      clip.mat.opacity = clamp01(fl * 3) * 0.95;
      s.mech.reel = reelDeg(theta); s.mech.travel = travelOf(theta);
    }
    return {
      root,
      pose,
      setLayer(key, on) { body.visible = on; },
      callouts: [
        { n: 1, name: 'Wheel', at: (v) => v.set(-0.62, WR + 1.0, ZW + 0.05) },
        { n: 2, name: 'Ring gear', at: (v) => wheels[0].localToWorld(v.set(-RG * 0.7, -RG * 0.7, -0.03)) },
        { n: 3, name: 'Pinion', at: (v) => pinion.localToWorld(v.set(0, 0, 0.06)) },
        { n: 4, name: 'Reel blade', at: (v) => { const j = mod(Math.floor(state.theta / 360), BLADES); return reel.localToWorld(v.set(RR * Math.cos(j * 72 * D2R), RR * Math.sin(j * 72 * D2R), 0.35)); } },
        { n: 5, name: 'Bed knife', at: (v) => v.set(XK - 0.2, CUT, 0.35) },
        { n: 6, name: 'Grass', at: (v) => v.set(XK + 0.6, 0.7, 0.3) },
        { n: 7, name: 'Handle', at: (v) => v.set(-1.0, WR + 1.8, 0.0) },
      ],
      readouts: [
        { label: 'Reel : wheel', value: () => `${RATIO.toFixed(0)} : 1` },
        { label: 'Snips per wheel turn', value: () => `${BLADES * RATIO}` },
        { label: 'Cut height', value: () => `${Math.round(CUT * 100)} mm` },
        { label: 'Lawn mowed', value: ({ s }) => `${Math.round(mod((s.mech.travel ?? 0) * 100, 10000))} mm` },
      ],
    };
  },
};
