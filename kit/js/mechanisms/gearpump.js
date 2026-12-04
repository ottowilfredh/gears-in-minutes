/* =========================================================================
   EXTERNAL GEAR PUMP: two meshing spur gears in a figure-eight housing.
   theta = drive gear angle (degrees, clockwise). One cycle = 360 (one turn).
   Built with the gears stacked (local frame) and turned 90 degrees, so on
   screen the gears sit side by side, the inlet is at the bottom and the
   outlet at the top. The drive gear turns clockwise, the driven gear the
   other way, so at the mesh the teeth move toward the inlet: they come apart
   on the inlet side (the space between them grows and oil flows in) and go
   back together on the outlet side (that space shrinks and pushes oil out).
   Oil is carried round the OUTSIDE of each gear in the tooth pockets, sealed
   by the housing wall, never through the middle.
   The page follows one pocket of the drive gear. In the local frame the mesh
   is at -90 deg on the drive gear and the housing wall runs from 150 to 30
   deg, so the pocket is open to the inlet for 120 deg, sealed for 120 deg and
   open to the outlet (and squeezed by the mesh) for 120 deg.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const N = 10, RP = 0.6, RO = 0.72, RR = 0.45, CD = 2 * RP;      // teeth, pitch, tip, root radius, centre distance
const RH = 0.755, W = 0.42;                                     // housing bore radius, gear width (z)
const PORT = 0.28, DUCT = 1.5;                                  // port half height, duct end
const ML_PER_TURN = 15;
const phaseOf = (phi) => (phi < 120 ? 0 : phi < 240 ? 1 : 2);
const C = { fill: HUES.blue, carry: HUES.ochre, push: HUES.red };

export default {
  id: 'gearpump',
  meta: {
    pageTitle: 'How a Gear Pump Works',
    fig: 'Fig. 18',
    caption: 'External gear pump · 10 teeth · figure-eight housing',
    title: 'How two gears <em>pump oil</em>',
    lede: 'Two gears spin inside a tight case. The oil does not go between them. It rides round the outside, trapped in the gaps between the teeth.',
    titleBlock: { title: 'External gear pump', dwg: 'PMP-18-360' },
    alt: 'Interactive 3D external gear pump with tooth pockets carrying oil',
    layout: 'figure',
  },
  cycle: 360,
  start: 260,
  phases: [
    { name: 'Teeth unmesh', nick: 'fill', list: 'Fill', short: 'FILL', key: 'Pocket open to inlet', color: C.fill,
      text: 'On the inlet side the teeth come out of mesh. The space between them grows, so oil from the inlet flows in and fills each empty tooth pocket.' },
    { name: 'Sealed carry', nick: 'carry', list: 'Carry', short: 'CARRY', key: 'Pocket sealed', color: C.carry,
      text: 'The full pocket is sealed between two teeth and the tight wall of the case. The gear carries it round the outside, from the inlet side to the outlet side.' },
    { name: 'Teeth mesh', nick: 'squeeze', list: 'Squeeze', short: 'SQUEEZE', key: 'Pocket open to outlet', color: C.push,
      text: 'On the outlet side the teeth go back into mesh. A tooth of the other gear pushes into each pocket and squeezes the oil out. It cannot go back, because the meshing teeth seal the middle.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Pocket', short: 'Pocket', offset: [0] },
  driver: {
    inputLabel: 'Shaft speed',
    inputHint: 'Every turn pushes out the same amount of oil, so faster means more flow.',
    input: 0.0,
    target: (x) => 500 + 2500 * x,
    inputFormat: (x) => `${Math.round(500 + 2500 * x)} rpm`,
    inertia: 1.5,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [225, 40, 8],
  speed: 225,
  gauge: { max: 3200, red: 3000, minor: 100, major: 500, tick: (v) => v / 100, label: 'RPM x100', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Flow vs shaft angle', x: (phi) => phi / 360, y: (phi) => 90 + 10 * Math.cos((phi * N) * D2R), yUnit: '% flow', xTicks: ['0°', 'shaft angle', '360°'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Every pocket on both gears does this once a turn, so the flow is nearly smooth.', markers: [] },
  layers: [{ key: 'casing', label: 'Housing', on: true }, { key: 'oil', label: 'Oil', on: true }],
  view: { target: [0, 0, 0], dir: [1.3, 1.5, 6.4], radius: 2.2, radiusFigure: 2.2, radiusCompact: 1.95, minDist: 4, maxDist: 30,
          box: [[-1.45, -2.0, -0.4], [1.45, 2.0, 0.9]] },
  compactCallouts: [1, 2, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, markLine, stream, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const g = new THREE.Group(); g.rotation.z = Math.PI / 2; root.add(g);          // local frame: gears stacked, inlet on the left
    state.mech.ml = 0;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const zCyl = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    /* gear profile: trapezoid teeth, tooth centred on angle 0 */
    const prof = (a) => { const u = Math.abs(mod(a / (2 * Math.PI) * N + 0.5, 1) - 0.5); return RR + (RO - RR) * (1 - smooth(0.15, 0.33, u)); };
    const gearGeo = () => {
      const s = new THREE.Shape(), K = N * 24;
      for (let k = 0; k <= K; k++) { const a = (k / K) * Math.PI * 2, r = prof(a); k ? s.lineTo(r * Math.cos(a), r * Math.sin(a)) : s.moveTo(r * Math.cos(a), r * Math.sin(a)); }
      s.holes.push(new THREE.Path().absarc(0, 0, 0.1, 0, Math.PI * 2, true));
      return new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }).translate(0, 0, -W / 2);
    };
    const mkGear = (cy, mat) => {
      const grp = new THREE.Group(); grp.position.set(0, cy, 0); g.add(grp);
      grp.add(part(gearGeo(), mat));
      const mk = markLine(0.22, 0.2); mk.position.z = W / 2 + 0.005; grp.add(mk);
      return grp;
    };
    const drive = mkGear(RP, M.alloy), driven = mkGear(-RP, M.steel);
    const shaftD = part(zCyl(0.1, 1.15, 24).translate(0, 0, 0.35), M.dark); drive.add(shaftD);
    const key = part(new THREE.BoxGeometry(0.05, 0.05, 0.4).translate(0.1, 0, 0.7), M.steel); drive.add(key);
    driven.add(part(zCyl(0.1, 0.6, 24), M.dark));

    /* followed pocket: a wedge in one tooth gap of the drive gear (gap centre at -90 deg at theta 0) */
    const pocketMat = toon(C.fill, { transparent: true, opacity: 0.6, depthWrite: false });
    const ws = new THREE.Shape(), g0 = -90 * D2R, half = (Math.PI / N) * 0.62, rIn = RR + 0.01, rOut = RH - 0.02;
    ws.moveTo(rIn * Math.cos(g0 - half), rIn * Math.sin(g0 - half));
    for (let k = 0; k <= 12; k++) { const a = g0 - half + (2 * half * k) / 12; ws.lineTo(rOut * Math.cos(a), rOut * Math.sin(a)); }
    for (let k = 12; k >= 0; k--) { const a = g0 - half + (2 * half * k) / 12; ws.lineTo(rIn * Math.cos(a), rIn * Math.sin(a)); }
    const pocket = new THREE.Mesh(new THREE.ExtrudeGeometry(ws, { depth: W * 0.9, bevelEnabled: false }).translate(0, 0, -W * 0.45), pocketMat);
    pocket.renderOrder = 2; drive.add(pocket);

    /* housing: figure eight with side ports (local frame), plus pipe flanges */
    const casing = new THREE.Group(); g.add(casing);
    const hs = new THREE.Shape(), c30 = Math.cos(30 * D2R) * RH, s30 = Math.sin(30 * D2R) * RH;
    hs.moveTo(c30, RP + s30); hs.absarc(0, RP, RH, 30 * D2R, 150 * D2R, false);
    hs.lineTo(-c30, PORT); hs.lineTo(-DUCT, PORT); hs.lineTo(-DUCT, -PORT); hs.lineTo(-c30, -PORT); hs.lineTo(-c30, -RP - s30);
    hs.absarc(0, -RP, RH, 210 * D2R, 330 * D2R, false);
    hs.lineTo(c30, -PORT); hs.lineTo(DUCT, -PORT); hs.lineTo(DUCT, PORT); hs.lineTo(c30, PORT); hs.closePath();
    const outer = new THREE.Shape(); outer.absarc(0, 0, 1.0, 0, Math.PI * 2, false);
    const body = ghost(new THREE.ExtrudeGeometry(hs, { depth: W + 0.04, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -(W + 0.04) / 2)); casing.add(body);
    for (const sx of [-1, 1]) {
      const fl = part(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 40).rotateZ(Math.PI / 2), M.steel); fl.position.set(sx * DUCT, 0, 0); g.add(fl);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.42, 40, 1, true).rotateZ(Math.PI / 2), M.glass); pipe.position.set(sx * (DUCT + 0.21), 0, 0); g.add(pipe);
    }

    /* oil: inlet and outlet chambers, carry zones, streams */
    const oil = new THREE.Group(); g.add(oil);
    const tint = (hex, op) => toon(hex, { transparent: true, opacity: op, depthWrite: false });
    const sector = (cy, a0, a1, hex) => {
      const s = new THREE.Shape(); s.absarc(0, 0, RH - 0.01, a0 * D2R, a1 * D2R, false); s.absarc(0, 0, RR, a1 * D2R, a0 * D2R, true);
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: W * 0.8, bevelEnabled: false, curveSegments: 32 }).translate(0, cy, -W * 0.4), tint(hex, 0.1)); oil.add(m); return m;
    };
    sector(RP, 30, 150, C.carry); sector(-RP, 210, 330, C.carry);
    const inlet = new THREE.Mesh(new THREE.BoxGeometry(DUCT + 0.2, 2 * PORT, W * 0.8).translate(-(DUCT + 0.2) / 2 - 0.12, 0, 0), tint(C.fill, 0.16)); oil.add(inlet);
    const outlet = new THREE.Mesh(new THREE.BoxGeometry(DUCT + 0.2, 2 * PORT, W * 0.8).translate((DUCT + 0.2) / 2 + 0.12, 0, 0), tint(C.push, 0.16)); oil.add(outlet);
    const RS = 0.6, arcPts = (cy, a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => { const a = (a0 + ((a1 - a0) * k) / n) * D2R; return V(RS * Math.cos(a), cy + RS * Math.sin(a), W / 2 + 0.03); });
    const arcTop = arcPts(RP, 195, -15, 18), arcBot = arcTop.map((p) => V(p.x, -p.y, p.z));
    const sTop = stream(arcTop, C.carry, { count: 30, size: 6, parent: oil });
    const sBot = stream(arcBot, C.carry, { count: 30, size: 6, parent: oil });
    const sIn = stream([V(-DUCT - 0.4, 0, 0.1), V(-1.0, 0, 0.12), V(-0.6, 0, 0.15)], C.fill, { count: 22, size: 6, parent: oil });
    const sOut = stream([V(0.6, 0, 0.15), V(1.0, 0, 0.12), V(DUCT + 0.4, 0, 0.1)], C.push, { count: 22, size: 6, parent: oil });
    const pathLen = sTop.curve.getLength();
    const cF = new THREE.Color(C.fill), cC = new THREE.Color(C.carry), cP = new THREE.Color(C.push), cols = [cF, cC, cP];

    let last = state.theta;
    function pose(theta, dt, s) {
      const phi = mod(theta, 360);
      drive.rotation.z = -theta * D2R;
      driven.rotation.z = (theta + 180 / N) * D2R;
      pocketMat.color.copy(cols[phaseOf(phi)]);
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) {
        const f = (Math.max(0, d) * D2R * RS) / pathLen;            // dots move at the speed of the tooth pockets
        sTop.advance(f); sBot.advance(f); sIn.advance(f * pathLen / 1.3); sOut.advance(f * pathLen / 1.3);
        if (d > 0) s.mech.ml += (ML_PER_TURN * d) / 360;
      }
      sTop.mat.opacity = 0.9; sBot.mat.opacity = 0.9; sIn.mat.opacity = 0.9; sOut.mat.opacity = 0.9;
      pocketMat.opacity = 0.6 * Math.min(smooth(0, 22, phi), 1 - smooth(338, 360, phi));
    }
    const L = (x, y, z) => (v) => g.localToWorld(v.set(x, y, z));
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'casing') casing.visible = on; if (key === 'oil') oil.visible = on; },
      callouts: [
        { n: 1, name: 'Drive gear', at: (v) => drive.localToWorld(v.set(0.3, 0.25, W / 2)) },
        { n: 2, name: 'Driven gear', at: (v) => driven.localToWorld(v.set(0.25, -0.3, W / 2)) },
        { n: 3, name: 'Drive shaft', at: (v) => drive.localToWorld(v.set(0, 0, 0.9)) },
        { n: 4, name: 'Housing wall', at: L(0, RP + RH, W / 2) },
        { n: 5, name: 'Inlet', at: L(-DUCT - 0.2, -0.2, 0.2) },
        { n: 6, name: 'Outlet', at: L(DUCT + 0.2, 0.2, 0.2) },
        { n: 7, name: 'Tooth pocket', at: (v) => pocket.localToWorld(v.set(0.62 * Math.cos(g0), 0.62 * Math.sin(g0), W / 2)) },
        { n: 8, name: 'Teeth mesh', at: L(0.0, 0.0, W / 2) },
      ],
      readouts: [
        { label: 'Shaft angle', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: 'Pocket', value: ({ phi }) => ['filling', { text: 'sealed', cls: 'on' }, { text: 'emptying', cls: 'hot' }][phaseOf(phi)] },
        { label: 'Per turn', value: () => `${ML_PER_TURN} mL` },
        { label: 'Oil pumped', value: ({ s }) => `${Math.round(s.mech.ml ?? 0)} mL` },
      ],
    };
  },
};
