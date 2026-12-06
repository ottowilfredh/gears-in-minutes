/* =========================================================================
   COMBINATION CABLE LOCK: the four-dial bike lock.
   A spindle on the end of the cable carries one small lug per dial. Each
   dial ring has a notch inside its bore. The spindle can only slide out if
   every notch sits in line with the lugs, and that happens only when the
   right number shows on every dial. (Real resettable locks split each dial
   into a number ring and an inner sleeve; here they are one piece.)
   theta = one cycle: dial the code (0-120), pull the cable out (120-240),
   push it back and scramble the dials (240-360).
   Lock frame: x along the spindle (it pulls out towards +x).
   ?portrait stands the lock up so the cable pulls out of the top.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const ND = 4, X0 = 0.35, PITCH = 0.42, TH = 0.36;      // dials: count, first centre, spacing, thickness
const RR = 0.44, RB = 0.145, RS = 0.12;                // dial outer radius, bore radius, spindle radius
const CODE = [4, 7, 1, 9];
const SCRAMBLE = [3, 6, 8, 2];                          // steps each dial sits away from its code when scrambled
const PULL = 1.55;                                      // spindle travel: every lug clears every dial
const BODY = X0 + (ND - 1) * PITCH + TH / 2 + 0.12;     // top of the body

/** Dial i steps away from the code (0 = code showing) and spindle pull, for a cycle angle phi. */
function use(phi) {
  const steps = SCRAMBLE.map((k, i) => {
    if (phi < 120) return k * (1 - smooth(4 + i * 28, 4 + i * 28 + 24, phi));
    if (phi < 296) return 0;
    return k * smooth(296, 356, phi);
  });
  let pull = 0;
  if (phi >= 120 && phi < 244) pull = PULL * smooth(124, 210, phi);
  else if (phi >= 244 && phi < 296) pull = PULL * (1 - smooth(244, 292, phi));
  return { steps, pull };
}
const shown = (i, st) => mod(CODE[i] + Math.round(st), 10);

export default {
  id: 'combo',
  meta: {
    pageTitle: 'How a Combination Bike Lock Works',
    fig: 'Fig. 28',
    caption: 'Four-dial combination cable lock · dial notches and spindle lugs',
    title: 'How a bike lock <em>knows the code</em>',
    lede: 'Inside each dial is a notch. Only the right number puts all four notches in line with the lugs on the cable end.',
    titleBlock: { title: 'Combination cable lock', dwg: 'LCK-28-360' },
    alt: 'Interactive 3D four-dial combination bike lock with spindle lugs and dial notches',
    layout: 'figure',
  },
  cycle: 360,
  start: 243.6,
  phases: [
    { name: 'Dial the code', nick: 'dial', list: 'Dial', short: 'DIAL', key: 'Notches line up', color: HUES.blue,
      text: 'Each dial turns on the spindle, ten clicks to a turn. Inside its bore is one notch, and only one number puts that notch in line with the lug on the spindle. Set all four and the notches make a straight channel.' },
    { name: 'Pull it apart', nick: 'pull', list: 'Pull', short: 'PULL', key: 'Lugs slide through', color: HUES.red,
      text: 'Now the lugs on the cable end slide out through the channel of notches, one after another. If even one dial is wrong, its solid bore catches the lugs and the cable will not come out.' },
    { name: 'Lock and scramble', nick: 'lock', list: 'Lock', short: 'LOCK', key: 'Dials spun', color: HUES.grey,
      text: 'Push the cable back in and spin the dials. The notches scatter, so every lug sits behind a solid wall again until the right number comes back.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Lock', short: 'Lock', offset: [0] },
  driver: {
    inputLabel: 'Unlocks',
    inputHint: 'One cycle is dialling the code, pulling the cable out, pushing it back and spinning the dials.',
    input: 0.11,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Cable pull vs cycle', x: (phi) => phi / 360, y: (phi) => (100 * use(phi).pull) / PULL, yUnit: '% out', xTicks: ['0', 'cycle', '1'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub: the cable only comes out once every notch is in line.', markers: [{ at: 120, kind: 'tick' }] },
  layers: [{ key: 'body', label: 'Body', on: true }, { key: 'numbers', label: 'Numbers', on: true }],
  view: PORTRAIT
    ? { target: [0.0, 1.6, 0], dir: [2.4, 1.3, 6.0], radius: 2.05, radiusFigure: 2.05, radiusCompact: 1.9, minDist: 4, maxDist: 30,
        box: [[-0.75, -0.95, -0.6], [0.75, 4.45, 0.6]] }
    : { target: [1.25, 0, 0], dir: [1.8, 1.3, 6.2], radius: 2.4, radiusFigure: 2.1, radiusCompact: 2.5, minDist: 4, maxDist: 30,
        box: [[-0.75, -0.75, -0.6], [3.95, 0.75, 0.6]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, lineMat } = kit;
    const root = new THREE.Group(); scene.add(root);
    const lock = new THREE.Group(); root.add(lock);
    if (PORTRAIT) lock.rotation.z = Math.PI / 2;
    const xCyl = (r, len, seg = 40, open = false) => new THREE.CylinderGeometry(r, r, len, seg, 1, open).rotateZ(-Math.PI / 2);
    const yz = (shape, t) => new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 32 }).translate(0, 0, -t / 2).rotateY(Math.PI / 2);
    const red = toon(HUES.red);
    const NOTCH = -Math.PI / 2;                       // notch and lugs point along local -y (a quarter turn from the front)

    // ---- body (ghost) and the reading line ----
    const body = new THREE.Group(); lock.add(body);
    const sleeve = ghost(xCyl(RR + 0.08, BODY + 0.22, 40)); sleeve.position.x = (BODY - 0.22) / 2; body.add(sleeve);
    const readLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.15, 0, RR + 0.02), new THREE.Vector3(BODY, 0, RR + 0.02)]),
      new THREE.LineBasicMaterial({ color: HUES.red }));
    body.add(readLine);
    const base = part(xCyl(RR + 0.08, 0.22, 40).translate(-0.31, 0, 0), M.steel); lock.add(base);
    const cableA = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.42, 0, 0), new THREE.Vector3(-0.65, 0, 0), new THREE.Vector3(-0.85, 0.25, 0)]), 20, 0.11, 10), M.rubber);
    lock.add(cableA);

    // ---- dials: notched annulus + number band ----
    const dials = [], bands = [];
    for (let i = 0; i < ND; i++) {
      const s = new THREE.Shape(); s.absarc(0, 0, RR, 0, Math.PI * 2, false);
      const h = new THREE.Path(), w = 0.06, a0 = Math.asin(w / RB);
      const nx = Math.cos(NOTCH), ny = Math.sin(NOTCH), tx = -ny, ty = nx;  // notch direction and its side
      const K = 48;
      for (let k = 0; k <= K; k++) { const t = NOTCH + a0 + (k / K) * (Math.PI * 2 - 2 * a0); k ? h.lineTo(Math.cos(t) * RB, Math.sin(t) * RB) : h.moveTo(Math.cos(t) * RB, Math.sin(t) * RB); }
      const RN = 0.25;
      h.lineTo(nx * RN - tx * w, ny * RN - ty * w); h.lineTo(nx * RN + tx * w, ny * RN + ty * w);
      s.holes.push(h);
      const g = new THREE.Group(); g.position.x = X0 + i * PITCH; lock.add(g);
      // the yz() turn maps shape X to -z: mirror X so the notch keeps pointing along -y
      { const dg = yz(s, TH);                            // see-through dial so the notch and lugs show inside
        g.add(new THREE.Mesh(dg, toon(i % 2 ? '#c9d9ef' : '#dbe6f5', { transparent: true, opacity: 0.38, depthWrite: false })));
        g.add(new THREE.LineSegments(new THREE.EdgesGeometry(dg, 30), lineMat)); }
      const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 120;
      const x = cv.getContext('2d');
      x.font = '600 74px Geist Mono, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let j = 0; j < 10; j++) {
        const cx = (j / 10) * 1000;
        x.fillStyle = '#161b26';
        for (const off of [0, 1000]) x.fillText(String(mod(CODE[i] + j, 10)), cx + off, 62);
        x.fillStyle = 'rgba(22,27,38,.35)'; x.fillRect(cx + 49, 10, 2, 100);
      }
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const band = new THREE.Mesh(xCyl(RR + 0.004, TH * 0.86, 60, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      g.add(band); bands.push(band);
      dials.push(g);
    }

    // ---- spindle with one lug per dial, head and the cable it belongs to ----
    const spindle = new THREE.Group(); lock.add(spindle);
    spindle.add(part(xCyl(RS, BODY + 0.1, 32).translate((BODY + 0.1) / 2 - 0.12, 0, 0), M.steel));
    const lugs = [];
    for (let i = 0; i < ND; i++) {
      const lug = part(new THREE.BoxGeometry(0.12, 0.13, 0.09).translate(X0 + i * PITCH, -(RS + 0.045), 0), M.copper);
      spindle.add(lug); lugs.push(lug);
    }
    const head = part(xCyl(0.26, 0.5, 32).translate(BODY + 0.3, 0, 0), M.dark); spindle.add(head);
    const hMark = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.02), red); hMark.position.set(BODY + 0.3, 0, 0.26); spindle.add(hMark);
    const cableB = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(BODY + 0.5, 0, 0), new THREE.Vector3(BODY + 0.75, 0, 0), new THREE.Vector3(BODY + 0.95, -0.25, 0)]), 20, 0.11, 10), M.rubber);
    spindle.add(cableB);

    function pose(theta) {
      const { steps, pull } = use(mod(theta, 360));
      dials.forEach((g, i) => { g.rotation.x = -steps[i] * 36 * D2R; });
      spindle.position.x = pull;
      state.mech.steps = steps; state.mech.pull = pull;
    }
    return {
      root,
      pose,
      setLayer(k2, on) { if (k2 === 'body') body.visible = on; if (k2 === 'numbers') bands.forEach((b) => { b.visible = on; }); },
      callouts: [
        { n: 1, name: 'Dial', at: (v) => dials[0].localToWorld(v.set(0, RR * 0.7, RR * 0.7)) },
        { n: 2, name: 'Reading line', at: (v) => lock.localToWorld(v.set(X0 + 2 * PITCH + TH / 2 + 0.04, 0, RR + 0.02)) },
        { n: 3, name: 'Notch', at: (v) => dials[3].localToWorld(v.set(TH / 2, -0.2, 0)) },
        { n: 4, name: 'Lug', at: (v) => lugs[1].localToWorld(v.set(X0 + PITCH, -(RS + 0.08), 0.04)) },
        { n: 5, name: 'Spindle', at: (v) => spindle.localToWorld(v.set(BODY - 0.02, 0, RS)) },
        { n: 6, name: 'Cable end', at: (v) => head.localToWorld(v.set(BODY + 0.4, 0.2, 0.15)) },
        { n: 7, name: 'Body', at: (v) => lock.localToWorld(v.set(-0.3, -RR, 0.2)) },
      ],
      readouts: [
        { label: 'Showing', value: ({ s }) => { const st = s.mech.steps || SCRAMBLE; const t = st.map((x, i) => shown(i, x)).join(' '); return st.every((x) => Math.abs(x) < 0.01) ? { text: t, cls: 'on' } : t; } },
        { label: 'Notches in line', value: ({ s }) => { const st = s.mech.steps || SCRAMBLE; const n = st.filter((x) => Math.abs(x) < 0.01).length; return n === ND ? { text: `${n} of ${ND}`, cls: 'on' } : `${n} of ${ND}`; } },
        { label: 'Cable', value: ({ s }) => { const p = s.mech.pull ?? 0; return p > PULL - 0.01 ? { text: 'free', cls: 'hot' } : p > 0.005 ? 'sliding' : 'held'; } },
      ],
    };
  },
};
