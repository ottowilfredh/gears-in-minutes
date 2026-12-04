/* =========================================================================
   ROTARY VANE PUMP: an off-centre slotted rotor with four sliding vanes in a
   round housing. theta = rotor angle (degrees, counter-clockwise).
   The rotor centre sits E above the housing centre, so the rotor nearly
   touches the housing at the top. Each vane slides out of its slot until its
   tip meets the housing wall: tip distance d(a) from the rotor centre along
   angle a is the ray-circle intersection, closed form below.
   The four vanes split the gap into four chambers. Turning counter-clockwise,
   a chamber grows on the left (top to bottom) and shrinks on the right
   (bottom to top). The inlet is on the left, the outlet on the right.
   The page follows chamber 1 (between vanes 1 and 2). theta 0: its middle is
   at the top (smallest). Its volume is the area between rotor and wall over
   its 90 degree span, integrated numerically, so the phase bounds (biggest at
   180, smallest at 0) come from the geometry.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const RS = 1.0, RO = 0.78, E = RS - RO, W = 0.4, VL = 0.6, VT = 0.07, SLOT_IN = 0.16;
const dAt = (a) => { const s = Math.sin(a * D2R), c = Math.cos(a * D2R); return -E * s + Math.sqrt(RS * RS - E * E * c * c); };   // rotor centre at (0, +E)
const vol = (mid) => { let v = 0; for (let k = 0; k < 45; k++) { const a = mid - 45 + (k + 0.5) * 2; v += (dAt(a) ** 2 - RO * RO) / 2 * 2 * D2R; } return v; };
const VMAX = vol(270), VMIN = vol(90);
const midOf = (theta) => theta + 90;                    // chamber 1 middle (deg, from rotor centre)
const growing = (phi) => mod(phi, 360) < 180;
const ML_PER_TURN = 20;
const C = { grow: HUES.blue, shrink: HUES.red };

export default {
  id: 'vanepump',
  meta: {
    pageTitle: 'How a Rotary Vane Pump Works',
    fig: 'Fig. 20',
    caption: 'Rotary vane pump · off-centre rotor · four sliding vanes',
    title: 'How sliding vanes <em>move fluid</em>',
    lede: 'The rotor is set off centre in a round case. Its vanes slide in and out to stay touching the wall, so the pockets between them grow and shrink as it turns.',
    titleBlock: { title: 'Rotary vane pump', dwg: 'PMP-20-360' },
    alt: 'Interactive 3D rotary vane pump with an off-centre rotor and sliding vanes',
    layout: 'figure',
  },
  cycle: 360,
  start: 188,
  phases: [
    { name: 'Chamber grows', nick: 'suck', list: 'Suck', short: 'SUCK', key: 'Chamber growing', color: C.grow,
      text: 'On the inlet side the gap between rotor and case gets wider. The vanes slide out to follow the wall, the chamber between them grows, and fluid rushes in to fill it.' },
    { name: 'Chamber shrinks', nick: 'push', list: 'Push', short: 'PUSH', key: 'Chamber shrinking', color: C.shrink,
      text: 'Past the bottom, the gap narrows again. The wall pushes the vanes back into their slots, the chamber shrinks and the fluid is squeezed out of the outlet.' },
  ],
  bounds: () => [0, 180],
  instances: { count: 1, label: 'Chamber', short: 'Chamber', offset: [0] },
  driver: {
    inputLabel: 'Rotor speed',
    inputHint: 'Every turn moves the same volume, so faster means more flow.',
    input: 0.0,
    target: (x) => 600 + 2400 * x,
    inputFormat: (x) => `${Math.round(600 + 2400 * x)} rpm`,
    inertia: 1.5,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [180, 40, 8],
  speed: 180,
  gauge: { max: 3200, red: 3000, minor: 100, major: 500, tick: (v) => v / 100, label: 'RPM x100', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Chamber volume vs rotor angle', x: (phi) => phi / 360, y: (phi) => 100 * vol(midOf(phi)) / VMAX, yUnit: '% volume', xTicks: ['0°', 'rotor angle', '360°'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Half a turn growing, half a turn shrinking. Four chambers take turns, so the flow keeps coming.', markers: [] },
  layers: [{ key: 'casing', label: 'Housing', on: true }, { key: 'fluid', label: 'Fluid', on: true }],
  view: { target: [0, 0.05, 0], dir: [1.2, 1.3, 6.4], radius: 1.75, radiusFigure: 1.75, radiusCompact: 1.6, minDist: 4, maxDist: 30,
          box: [[-1.35, -1.6, -0.35], [1.35, 1.6, 0.8]] },
  compactCallouts: [1, 2, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, markLine, stream, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    state.mech.ml = 0;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const zCyl = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    /* rotor with four slots */
    const rotor = new THREE.Group(); rotor.position.set(0, E, 0); root.add(rotor);
    const rs = new THREE.Shape(), hw = VT / 2 + 0.008;
    for (let k = 0; k < 4; k++) {
      const s = k * Math.PI / 2, ca = Math.cos(s), sa = Math.sin(s), aw = Math.asin(hw / RO);
      const P = (r, w) => [r * ca - w * sa, r * sa + w * ca];
      const [x0, y0] = P(SLOT_IN, -hw), [x1, y1] = P(Math.sqrt(RO * RO - hw * hw), -hw), [x2, y2] = P(Math.sqrt(RO * RO - hw * hw), hw), [x3, y3] = P(SLOT_IN, hw);
      if (k === 0) rs.moveTo(x3, y3); else rs.lineTo(x3, y3);
      rs.lineTo(x2, y2); rs.absarc(0, 0, RO, s + aw, s + Math.PI / 2 - aw, false);
      const n = (k + 1) * Math.PI / 2, cn = Math.cos(n), sn = Math.sin(n);
      rs.lineTo(Math.sqrt(RO * RO - hw * hw) * cn + hw * sn, Math.sqrt(RO * RO - hw * hw) * sn - hw * cn); rs.lineTo(SLOT_IN * cn + hw * sn, SLOT_IN * sn - hw * cn);
    }
    rs.closePath();
    rotor.add(part(new THREE.ExtrudeGeometry(rs, { depth: W, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -W / 2), M.alloy));
    rotor.add(part(zCyl(0.12, 1.0, 24).translate(0, 0, 0.3), M.dark));
    const mk = markLine(0.25, 0.32); mk.rotation.z = Math.PI / 4; mk.position.z = W / 2 + 0.005; rotor.add(mk);

    /* vanes: slide radially in the rotor's slots (children of the rotor, offset along their slot) */
    const vanes = [0, 1, 2, 3].map((k) => {
      const slot = new THREE.Group(); slot.rotation.z = k * Math.PI / 2; rotor.add(slot);
      const v = part(new THREE.BoxGeometry(VL, VT, W - 0.02).translate(-VL / 2, 0, 0), k === 0 || k === 1 ? M.steel : M.valve); slot.add(v);
      return v;
    });

    /* housing (ghost ring) with an inlet duct on the left and an outlet duct on the right */
    const casing = new THREE.Group(); root.add(casing);
    const ring = new THREE.Shape(); ring.absarc(0, 0, RS + 0.16, 0, Math.PI * 2, false); ring.holes.push(new THREE.Path().absarc(0, 0, RS, 0, Math.PI * 2, true));
    casing.add(ghost(new THREE.ExtrudeGeometry(ring, { depth: W + 0.04, bevelEnabled: false, curveSegments: 64 }).translate(0, 0, -(W + 0.04) / 2)));
    const backP = ghost(new THREE.CylinderGeometry(RS + 0.16, RS + 0.16, 0.05, 64).rotateX(Math.PI / 2)); backP.position.z = -(W / 2 + 0.06); casing.add(backP);
    const duct = (pts, r) => { const cv = new THREE.CatmullRomCurve3(pts); root.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 32, r, 18, false), M.glass)); root.add(ghostRings(cv, r, 4)); return cv; };
    const inCv = duct([V(-0.97, -0.2), V(-1.25, -0.35), V(-1.3, -0.8), V(-1.3, -1.5)], 0.17);
    const outCv = duct([V(0.97, -0.2), V(1.25, -0.05), V(1.3, 0.5), V(1.3, 1.5)], 0.17);
    for (const [x, y] of [[-1.3, -1.5], [1.3, 1.5]]) { const f = part(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 32), M.steel); f.position.set(x, y, 0); root.add(f); }

    /* fluid: four chamber ribbons rebuilt each frame, inlet and outlet streams */
    const fluid = new THREE.Group(); root.add(fluid);
    const NS = 16, chambers = [0, 1, 2, 3].map((k) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((NS + 1) * 2 * 3), 3));
      const idx = []; for (let j = 0; j < NS; j++) { const a = 2 * j, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
      geo.setIndex(idx);
      const mat = new THREE.MeshBasicMaterial({ color: C.grow, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat); mesh.position.z = W / 2 - 0.03; mesh.renderOrder = 2; fluid.add(mesh);
      return { geo, mat };
    });
    const sIn = stream(inCv.getPoints(8).reverse().concat([V(-0.75, -0.25, 0.25), V(-0.55, -0.55, 0.25)]), C.grow, { count: 30, size: 6, parent: fluid });
    const sOut = stream([V(0.55, -0.55, 0.25), V(0.75, -0.25, 0.25)].concat(outCv.getPoints(8)), C.shrink, { count: 30, size: 6, parent: fluid });
    const cG = new THREE.Color(C.grow), cS = new THREE.Color(C.shrink);

    let last = state.theta;
    function pose(theta, dt, s) {
      const phi = mod(theta, 360);
      // vane k sits at rotor angle theta + 45 + 90k (chamber 1 between vanes 0 and 1 has its middle at theta + 90)
      rotor.rotation.z = (theta + 45) * D2R;
      vanes.forEach((v, k) => { v.position.x = dAt(theta + 45 + 90 * k) - 0.005; });
      chambers.forEach((ch, k) => {
        const a0 = theta + 45 + 90 * k, pos = ch.geo.attributes.position;
        for (let j = 0; j <= NS; j++) {
          const a = a0 + (j / NS) * 90, c = Math.cos(a * D2R), sn = Math.sin(a * D2R), d = dAt(a);
          pos.setXYZ(2 * j, d * c, E + d * sn, 0); pos.setXYZ(2 * j + 1, RO * c, E + RO * sn, 0);
        }
        pos.needsUpdate = true; ch.geo.computeBoundingSphere();
        const g = growing(mod(theta + 90 * k, 360));
        ch.mat.color.copy(g ? cG : cS); ch.mat.opacity = k === 0 ? 0.42 : 0.12;
      });
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) {
        const f = Math.max(0, d) / 260;
        sIn.advance(f); sOut.advance(f);
        if (d > 0) s.mech.ml += (ML_PER_TURN * d) / 360;
      }
      sIn.mat.opacity = 0.9; sOut.mat.opacity = 0.9;
    }
    const vaneTip = (k) => (v) => vanes[k].localToWorld(v.set(-0.08, 0, W / 2));
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'casing') casing.visible = on; if (key === 'fluid') fluid.visible = on; },
      callouts: [
        { n: 1, name: 'Rotor (off centre)', at: (v) => rotor.localToWorld(v.set(0.3, -0.3, W / 2)) },
        { n: 2, name: 'Sliding vane', at: vaneTip(2) },
        { n: 3, name: 'Drive shaft', at: (v) => v.set(0, E, 0.8) },
        { n: 4, name: 'Chamber 1', at: (v, st) => { const a = (st.theta + 90) * D2R, r = (RO + dAt(st.theta + 90)) / 2; return v.set(r * Math.cos(a), E + r * Math.sin(a), W / 2); } },
        { n: 5, name: 'Inlet', at: (v) => v.set(-1.3, -1.1, 0.15) },
        { n: 6, name: 'Outlet', at: (v) => v.set(1.3, 1.1, 0.15) },
        { n: 7, name: 'Housing', at: (v) => v.set(0.0, -RS - 0.08, W / 2) },
      ],
      readouts: [
        { label: 'Rotor angle', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: 'Chamber 1', value: ({ phi }) => (growing(phi) ? { text: 'growing', cls: 'on' } : { text: 'shrinking', cls: 'hot' }) },
        { label: 'Its volume', value: ({ phi }) => `${Math.round(100 * vol(midOf(phi)) / VMAX)}%` },
        { label: 'Pumped', value: ({ s }) => `${Math.round(s.mech.ml ?? 0)} mL` },
      ],
    };
  },
};
