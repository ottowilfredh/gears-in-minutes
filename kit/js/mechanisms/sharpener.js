/* =========================================================================
   CRANK PENCIL SHARPENER. Two spiral cutters lean together in a cone around
   the pencil, held by a carrier that the crank turns. Each cutter carries a
   10-tooth pinion that meshes with a fixed 40-tooth internal ring, so while
   the carrier orbits once the cutter spins 1 - 40/10 = -3 turns on its own
   axis. The cutters shave the wood into a cone with a half angle of 11 deg
   (a 22 deg point); the shavings fall into the drawer below.
   Pencil along X (tip toward -X), apex of the cutter cone at the origin.
   1 unit = 10 mm: pencil 7 mm, lead 2 mm, cutters 12 mm.
   Cycle 360: 0..120 pencil in, 120..240 sharpen (3 crank turns),
   240..360 pencil out.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const A = 11 * D2R, TA = Math.tan(A);
const R = 0.35, RL = 0.1, L = R / TA, LC = RL / TA, LEN = 7;
const RC = 0.6, S0 = -0.2, S1 = 1.85, SP = 2.02, RP = 0.32;
const RING = SP * Math.sin(A) + RC * Math.cos(A) + RP - 0.04;
const RX = SP * Math.cos(A) - RC * Math.sin(A);
const TURNS = 3, EIN = 3.2, EOUT = 7, EMIN = 0.03;
const C = { in: HUES.blue, cut: HUES.red, out: HUES.ochre };

const crankOf = (phi) => { const q = mod(phi, 360); return q < 120 ? 0 : q < 240 ? 360 * TURNS * smooth(122, 232, q) : 360 * TURNS; };
const tipOf = (phi) => {
  const q = mod(phi, 360);
  if (q < 120) return EIN + (L + 0.01 - EIN) * smooth(8, 100, q);
  if (q < 240) { const f = crankOf(q) / (360 * TURNS); return L + 0.01 - (L + 0.01 - EMIN) * (1 - (1 - f) * (1 - f)); }
  return EMIN + (2.25 - EMIN) * smooth(250, 315, q) + (EOUT - 2.25) * smooth(338, 358, q);
};
const pointOf = (phi) => Math.max(0, L - Math.min(L, tipOf(mod(phi, 360) < 240 ? phi : 239.9)));
const SHAV = Array.from({ length: 26 }, (_, i) => {
  const r = (k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  return { t0: 126 + i * 3.9, x: 0.3 + 1.3 * r(1), z: (r(2) - 0.5) * 0.8, fx: 0.2 + 1.6 * r(3), fz: (r(4) - 0.5) * 1.6, spin: 2 + 4 * r(5), yaw: r(6) * 6.28 };
});
const FLOOR = -2.28;

export default {
  id: 'sharpener',
  meta: {
    pageTitle: 'How a Crank Pencil Sharpener Works',
    fig: 'Fig. 45',
    caption: 'Crank pencil sharpener · planetary cutters · 40:10 ring',
    title: 'How a crank sharpener <em>carves a perfect point</em>',
    lede: 'Two spiral cutters orbit the pencil while a fixed gear ring makes each one spin. Together they shave the wood into the same cone every time.',
    titleBlock: { title: 'Pencil sharpener', dwg: 'KIT-45-360' },
    alt: 'Interactive 3D crank pencil sharpener with crank, carrier, two spiral cutters, pinions, internal ring gear, pencil and shavings drawer',
    layout: 'figure',
  },
  cycle: 360,
  start: 280.7,
  phases: [
    { name: 'Pencil in', nick: 'in', list: 'Pencil in', short: 'IN', key: 'Pencil meets the cutter cone', color: C.in,
      text: 'Push a pencil into the hole. Inside, two spiral cutters lean together in a cone, already the shape of the point you want.' },
    { name: 'Sharpen', nick: 'cut', list: 'Sharpen', short: 'SHARPEN', key: 'Cutters orbit and spin', color: C.cut,
      text: 'Turn the crank and the cutters orbit the pencil. A small gear on each one rolls around a fixed toothed ring, so each cutter also spins three times per turn, shaving the wood into a cone.' },
    { name: 'Pencil out', nick: 'out', list: 'Pencil out', short: 'OUT', key: 'Same 22 degree point every time', color: C.out,
      text: 'The cutters are fixed at one angle, so every pencil comes out with the same 22 degree point. The shavings fall into the drawer below.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Pencil', short: 'Pencil', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Pencils per minute.',
    input: 0.03,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 20, red: 21, minor: 1, major: 5, label: 'Point', unit: 'mm', value: (s) => s.mech.point ?? 0, readout: (v) => v.toFixed(1) },
  plot: { label: 'Point length vs cycle', x: (phi) => phi / 360, y: (phi) => pointOf(phi) * 10, yUnit: 'mm', xTicks: ['in', 'cycle', 'out'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'The crank only turns in the sharpen phase.', markers: [] },
  layers: [{ key: 'housing', label: 'Housing', on: true }],
  view: PORTRAIT
    ? { target: [0.75, -0.45, 0], dir: [2.2, 1.3, 2.6], radius: 2.6, radiusFigure: 2.6, radiusCompact: 2.6, minDist: 5, maxDist: 60,
        box: [[-2.0, -2.4, -1.5], [3.2, 1.5, 1.5]] }
    : { target: [0.6, -0.45, 0], dir: [2.2, 1.3, 2.6], radius: 2.9, radiusFigure: 2.9, radiusCompact: 2.9, minDist: 5, maxDist: 60,
        box: [[-2.0, -2.4, -1.5], [3.2, 1.5, 1.5]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, gearGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // a cylinder (axis X) whose two end rings can be moved and resized each frame
    function frustum(seg, mat) {
      const g = new THREE.CylinderGeometry(1, 1, 1, seg, 1, false).rotateZ(-Math.PI / 2);
      const p = g.attributes.position, o = p.array.slice();
      const m = new THREE.Mesh(g, mat);
      m.set = (xa, ra, xb, rb) => {
        for (let i = 0; i < p.count; i++) {
          const x0 = o[3 * i], y0 = o[3 * i + 1], z0 = o[3 * i + 2];
          const hi = x0 > 0, r = hi ? rb : ra;
          p.setXYZ(i, hi ? xb : xa, y0 * r, z0 * r);
        }
        p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
      };
      return m;
    }

    // ---- housing (ghost), drawer, base ----
    const housing = new THREE.Group(); root.add(housing);
    housing.add(ghost(new THREE.BoxGeometry(3.0, 2.8, 2.8).translate(0.8, 0, 0)));
    housing.add(ghost(new THREE.BoxGeometry(3.2, 0.95, 2.8).translate(0.8, -1.88, 0)));
    const drawerMat = toon('#c3ccd8', { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    root.add(new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.8, 2.6).translate(0.8, -1.9, 0), drawerMat));
    root.add(part(new THREE.BoxGeometry(3.0, 0.02, 2.6).translate(0.8, FLOOR - 0.02, 0), toon('#dfe4ec'), { outline: false }));

    // ---- fixed internal ring gear (40 teeth) ----
    const ringMat = toon('#c3ccd8');
    const rs = new THREE.Shape(); rs.absarc(0, 0, RING + 0.18, 0, Math.PI * 2, false);
    const hole = new THREE.Path(), NT = 40;
    for (let k = 0; k <= NT * 4; k++) {
      const a = -(k / (NT * 4)) * Math.PI * 2, rr = (k % 4 < 2) ? RING - 0.07 : RING;
      k === 0 ? hole.moveTo(rr * Math.cos(a), rr * Math.sin(a)) : hole.lineTo(rr * Math.cos(a), rr * Math.sin(a));
    }
    rs.holes.push(hole);
    root.add(part(new THREE.ExtrudeGeometry(rs, { depth: 0.16, bevelEnabled: false, curveSegments: 48 }).rotateY(Math.PI / 2).translate(RX - 0.08, 0, 0), ringMat, { edges: 40 }));

    // ---- carrier: shaft, plate, two cutters with pinions; crank ----
    const carrier = new THREE.Group(); root.add(carrier);
    const steel = toon('#dfe4ec');
    carrier.add(part(new THREE.CylinderGeometry(0.09, 0.09, 1.3, 16).rotateZ(Math.PI / 2).translate(-1.05, 0, 0), M.dark));
    carrier.add(part(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 40).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), steel, { edges: 40 }));
    const cutterMat = toon('#c3ccd8'), fluteMat = toon('#8f9bb0'), pinMat = toon('#c3ccd8');
    const cutters = [0, 1].map((k) => {
      const arm = new THREE.Group(); arm.rotation.x = k * Math.PI; carrier.add(arm);
      const tilt = new THREE.Group(); tilt.rotation.z = A;
      tilt.position.set(-RC * Math.sin(A), RC * Math.cos(A), 0); arm.add(tilt);
      const spin = new THREE.Group(); tilt.add(spin);
      spin.add(part(new THREE.CylinderGeometry(RC * 0.97, RC * 0.97, S1 - S0, 32).rotateZ(-Math.PI / 2).translate((S0 + S1) / 2, 0, 0), cutterMat, { edges: 50 }));
      for (const f of [0, 1, 2]) {
        const h = new THREE.Group(); h.rotation.x = f * 2.094; spin.add(h);
        h.add(new THREE.Mesh(kit.springGeometry(RC * 0.985, 5, 0.022).scale(1, S1 - S0, 1).rotateZ(-Math.PI / 2).translate(S0, 0, 0), fluteMat));
      }
      spin.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 12).rotateZ(Math.PI / 2).translate(S0 - 0.2, 0, 0), M.dark));
      spin.add(part(gearGeometry(RP, 10, 0.14, 0.05, 0.07).translate(SP, 0, 0), pinMat));
      return { arm, tilt, spin };
    });
    const crank = new THREE.Group(); crank.position.x = -1.7; carrier.add(crank);
    const crankMat = toon('#eef1f5');
    crank.add(part(new THREE.BoxGeometry(0.14, 1.6, 0.22).translate(0, 0.7, 0), crankMat));
    crank.add(part(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 20).rotateZ(Math.PI / 2).translate(-0.3, 1.4, 0), M.dark));

    // ---- pencil: hex body, wood cone, lead, end faces ----
    const bodyMat = toon('#f2cf6b'), woodMat = toon('#ead2a8'), leadMat = toon('#3c4250');
    const body = frustum(6, bodyMat); root.add(body);
    const wood = frustum(32, woodMat); root.add(wood);
    const lead = frustum(24, leadMat); root.add(lead);
    const faceHex = new THREE.Mesh(new THREE.CircleGeometry(1, 6).rotateY(-Math.PI / 2), woodMat); root.add(faceHex);
    const faceLead = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateY(-Math.PI / 2), leadMat); root.add(faceLead);
    const faceWood = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateY(-Math.PI / 2), woodMat); root.add(faceWood);

    // ---- shavings ----
    const shavMat = toon('#e2c08e');
    const shav = SHAV.map(() => { const m = part(new THREE.TorusGeometry(0.09, 0.025, 6, 14, Math.PI * 1.4), shavMat, { edges: 0 }); root.add(m); return m; });

    const cI = new THREE.Color(C.in), cC = new THREE.Color(C.cut), cO = new THREE.Color(C.out);
    const bB = new THREE.Color('#f2cf6b'), cB = new THREE.Color('#c3ccd8'), rB = new THREE.Color('#c3ccd8'), wB = new THREE.Color('#ead2a8'), kB = new THREE.Color('#eef1f5');
    function pose(theta) {
      const phi = mod(theta, 360), psi = crankOf(phi), e = tipOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      carrier.rotation.x = -psi * D2R;
      for (const c of cutters) c.spin.rotation.x = -(1 - NT / 10) * psi * D2R;
      // pencil
      const m = phi < 240 ? e : EMIN, sh = e - m, LL = L + sh, sharp = m < L;
      body.set(Math.max(e, LL), R * 1.08, e + LEN, R * 1.08);
      wood.visible = sharp; if (sharp) wood.set(e, Math.max(0.004, m * TA), LL, R);
      const tipLead = m < LC; lead.visible = tipLead; if (tipLead) lead.set(e, Math.max(0.004, m * TA) * 1.03, LC + sh, RL * 1.03);
      faceHex.visible = !sharp; faceHex.position.x = e - 0.002; faceHex.scale.setScalar(R * 1.08);
      faceWood.visible = sharp && m > EMIN + 0.01; faceWood.position.x = e - 0.002; faceWood.scale.setScalar(Math.max(0.004, m * TA));
      faceLead.position.x = e - 0.004; faceLead.scale.setScalar(Math.min(RL, sharp ? m * TA : RL)); faceLead.visible = m > EMIN + 0.01;
      // shavings
      SHAV.forEach((s, i) => {
        const m = shav[i];
        const t = phi - s.t0;
        if (phi < s.t0 || phi > 357 || t < 0) { m.visible = false; return; }
        m.visible = true;
        const fall = Math.min(1, t / 18), y0 = -0.3, y = y0 + (FLOOR + 0.03 - y0) * fall * fall;
        m.position.set(s.x + (s.fx - s.x) * fall, y, s.z + (s.fz - s.z) * fall);
        m.rotation.set(fall < 1 ? s.spin * fall * 3 : 1.57, s.yaw + s.spin * fall, 0);
      });
      bodyMat.color.copy(bB).lerp(cI, ph === 0 ? 0.3 * glow : 0);
      cutterMat.color.copy(cB).lerp(cC, ph === 1 ? 0.6 * glow : 0);
      pinMat.color.copy(rB).lerp(cC, ph === 1 ? 0.5 * glow : 0);
      ringMat.color.copy(rB).lerp(cC, ph === 1 ? 0.35 * glow : 0);
      crankMat.color.copy(kB).lerp(cC, ph === 1 ? 0.3 * glow : 0);
      woodMat.color.copy(wB).lerp(cO, ph === 2 ? 0.5 * glow : 0);
      shavMat.color.set('#e2c08e').lerp(cO, ph === 2 ? 0.4 * glow : 0);
      state.mech.turns = psi / 360; state.mech.point = pointOf(phi) * 10; state.mech.cutting = ph === 1 && psi > 0 && psi < 360 * TURNS;
    }
    const v2 = new THREE.Vector3();
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'housing') housing.visible = on; },
      callouts: [
        { n: 1, name: 'Crank', at: (v) => crank.localToWorld(v.set(-0.3, 1.4, 0)) },
        { n: 2, name: 'Cutter', at: (v) => cutters[0].tilt.localToWorld(v.set(0.9, RC, 0)) },
        { n: 3, name: 'Pinion', at: (v) => cutters[0].tilt.localToWorld(v.set(SP, RP, 0)) },
        { n: 4, name: 'Ring gear', at: (v) => v.set(RX, 0, RING + 0.18) },
        { n: 5, name: 'Pencil', at: (v) => v.set(Math.min(3.0, Math.max(L, tipOf(state.theta)) + 0.8), R, 0.2) },
        { n: 6, name: 'Drawer', at: (v) => v.set(1.9, -1.9, 1.3) },
        { n: 7, name: 'Carrier', at: (v) => carrier.localToWorld(v2.set(-0.5, 0, 0.9)) && v.copy(v2) },
      ],
      readouts: [
        { label: 'Crank', value: ({ s }) => `${(s.mech.turns ?? 0).toFixed(1)} turns` },
        { label: 'Cutter spin', value: ({ s }) => (s.mech.cutting ? { text: `${(3 * (s.mech.turns ?? 0)).toFixed(1)} turns`, cls: 'hot' } : `${(3 * (s.mech.turns ?? 0)).toFixed(1)} turns`) },
        { label: 'Point', value: ({ s }) => `${(s.mech.point ?? 0).toFixed(1)} mm` },
        { label: 'Gears', value: () => 'ring 40 : pinion 10' },
      ],
    };
  },
};
