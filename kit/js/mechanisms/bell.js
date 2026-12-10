/* =========================================================================
   BICYCLE BELL (lever "ding" bell). A steel dome sits on a base plate that
   is clamped to the handlebar. Under the rim, a lever pivots on a pin near
   the edge: the thumb tab sticks out, the short inner arm carries a hammer
   that rests just clear of the dome wall. A torsion spring at the pivot
   holds it there. Pushing the tab swings the hammer inward and winds the
   spring. Letting go, the spring flings the hammer back; it overshoots,
   hits the rim and bounces off, so the dome rings freely.
   Dome axis +Y, handlebar along X. Lever pivot axis along Y.
   psi (deg): lever angle, + = hammer pulled in, 0 = rest, -2.7 = touching.
   Cycle 360: 0..150 push, 150..210 strike, 210..360 ring.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const RD = 0.5, YR = 0.26;                       // dome radius, rim height
const P = { x: 0.0, z: 0.52 };                  // lever pivot (x, z)
const ARMV = { x: -0.249, z: -0.168 };            // pivot -> hammer centre (perpendicular to the dome radius there)
const COCK = 26, HIT = -2.7, W1 = Math.acos(HIT / COCK) / 10;
const C = { push: HUES.blue, hit: HUES.red, ring: HUES.ochre };

const psiOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 150) return COCK * smooth(8, 140, p);
  const t = p - 150;
  if (t < 10) return COCK * Math.cos(W1 * t);                 // spring flings the hammer back
  const u = t - 10, e = Math.exp(-u / 14);                    // after the hit: bounces clear, settles at rest
  return p < 240 ? e * (HIT * Math.cos(0.16 * u) + 4 * Math.sin(0.16 * u)) : 0;
};
const ringOf = (phi) => { const p = mod(phi, 360); return p < 160 ? 0 : Math.exp(-(p - 160) / 90) * (1 - smooth(345, 360, p)); };

export default {
  id: 'bell',
  meta: {
    pageTitle: 'How a Bicycle Bell Works',
    fig: 'Fig. 37',
    caption: 'Lever bell · steel dome · hammer on a sprung lever',
    title: 'How a bike bell <em>rings so clearly</em>',
    lede: 'A bike bell is a steel dome, a lever with a little hammer and a spring. The trick is that the hammer hits the dome and bounces straight off again.',
    titleBlock: { title: 'Bicycle bell', dwg: 'BIK-37-360' },
    alt: 'Interactive 3D bicycle bell with dome, thumb lever, hammer, spring and sound waves',
    layout: 'figure',
  },
  cycle: 360,
  start: 0,
  phases: [
    { name: 'Push', nick: 'push', list: 'Push', short: 'PUSH', key: 'Thumb winds the spring', color: C.push,
      text: 'Your thumb pushes the lever. It turns on its pivot pin, pulls the hammer away from the dome and winds up a small spring.' },
    { name: 'Strike', nick: 'hit', list: 'Strike', short: 'STRIKE', key: 'Hammer hits and bounces off', color: C.hit,
      text: 'Let go and the spring flings the hammer back. It overshoots its resting place, smacks the edge of the dome and bounces straight off.' },
    { name: 'Ring', nick: 'ring', list: 'Ring', short: 'RING', key: 'Dome rings freely', color: C.ring,
      text: 'The hammer has bounced clear, so nothing touches the dome while it rings. The steel shakes hundreds of times a second and sends waves through the air.' },
  ],
  bounds: () => [0, 150, 210],
  instances: { count: 1, label: 'Bell', short: 'Bell', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'How often the rider rings.',
    input: 0.12,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Lever angle vs cycle', x: (phi) => phi / 360, y: (phi) => psiOf(phi), yUnit: 'deg', xTicks: ['rest', 'cycle', 'rest'], yMin: 30 },
  chart: { label: 'Cycle chart', note: 'The hammer touches the dome for a moment only.', markers: [] },
  layers: [{ key: 'dome', label: 'Dome', on: true }, { key: 'waves', label: 'Waves', on: true }],
  view: PORTRAIT
    ? { target: [0.05, 0.15, 0.18], dir: [0.9, 2.8, 3.4], radius: 0.64, radiusFigure: 0.64, radiusCompact: 0.64, minDist: 3, maxDist: 30,
        box: [[-0.65, -0.2, -0.6], [0.65, 0.8, 1.0]] }
    : { target: [0.1, 0.12, -0.05], dir: [1.0, 2.2, 4.2], radius: 1.15, radiusFigure: 1.15, radiusCompact: 1.2, minDist: 3, maxDist: 30,
        box: [[-0.95, -0.2, -0.9], [1.0, 0.8, 0.65]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry, inkRing } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- handlebar and clamp ----
    const bar = part(new THREE.CylinderGeometry(0.11, 0.11, 1.9, 32).rotateZ(Math.PI / 2).translate(0, -0.08, 0.05), toon('#cfd6e0'));
    root.add(bar);
    root.add(part(new THREE.TorusGeometry(0.125, 0.025, 10, 32).rotateY(Math.PI / 2).translate(0.0, -0.08, 0.05), M.dark));
    root.add(part(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 16).translate(0, 0.1, 0.02), M.dark));     // stem post
    root.add(part(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 48).translate(0, 0.21, 0), toon('#dfe4ec')));   // base plate

    // ---- dome (see-through so the works show) ----
    const dome = new THREE.Group(); root.add(dome);
    const domeMat = toon('#8dbcf2', { transparent: true, opacity: 0.2, depthWrite: false });
    dome.add(new THREE.Mesh(new THREE.SphereGeometry(RD, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(0, YR, 0), domeMat));
    const rim = inkRing(RD, YR); dome.add(rim);
    dome.add(ghost(new THREE.SphereGeometry(RD, 24, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(0, YR, 0)));
    const nubMat = toon('#dfe4ec');
    dome.add(part(new THREE.CylinderGeometry(0.05, 0.06, 0.06, 20).translate(0, YR + 0.39, 0), nubMat));
    dome.add(part(new THREE.TorusGeometry(RD - 0.005, 0.012, 8, 64).rotateX(Math.PI / 2).translate(0, YR, 0), M.steel, { outline: false }));

    // ---- lever with hammer, pivot pin, torsion spring ----
    const lever = new THREE.Group(); lever.position.set(P.x, 0.23, P.z); root.add(lever);
    const levMat = toon('#e3e8ef');
    const L = Math.hypot(ARMV.x, ARMV.z), ang = Math.atan2(-ARMV.z, ARMV.x);
    const arm = new THREE.Group(); arm.rotation.y = ang; lever.add(arm);       // local +X now points at the hammer
    arm.add(part(new THREE.BoxGeometry(L, 0.025, 0.05).translate(L / 2, 0.0, 0), levMat));
    arm.add(part(new THREE.BoxGeometry(0.42, 0.025, 0.07).translate(-0.24, 0.0, 0), levMat));                 // thumb tab arm
    arm.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20).translate(-0.44, 0.0, 0), levMat));          // thumb pad
    const hammerMat = toon('#c7ced9');
    const hammer = part(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 20).translate(L, 0.035, 0), hammerMat);
    arm.add(hammer);
    lever.add(part(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 12).translate(0, 0.0, 0), M.dark));
    const spring = part(springGeometry(0.035, 3, 0.006).scale(1, 0.05, 1).translate(0, -0.04, 0), M.steel, { outline: false });
    lever.add(spring);

    // ---- sound waves ----
    const waves = new THREE.Group(); root.add(waves);
    const wMat = [0, 1, 2].map(() => new THREE.LineBasicMaterial({ color: HUES.ochre, transparent: true, opacity: 0 }));
    const rings = wMat.map((m) => {
      const pts = []; for (let k = 0; k <= 96; k++) { const a = (k / 96) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); }
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m); l.position.y = YR + 0.12; waves.add(l); return l;
    });

    const base = new THREE.Color('#e3e8ef'), cP = new THREE.Color(C.push), cH = new THREE.Color(C.hit), cR = new THREE.Color(C.ring), hBase = new THREE.Color('#c7ced9'), dBase = new THREE.Color('#8dbcf2');
    function pose(theta) {
      const phi = mod(theta, 360), psi = psiOf(phi), rg = ringOf(phi), ph = phi < 150 ? 0 : phi < 210 ? 1 : 2;
      lever.rotation.y = -psi * D2R;     // + psi pulls the hammer in, away from the dome wall
      spring.rotation.y = psi * D2R * 0.5;
      rings.forEach((r, i) => {
        const f = phi < 160 ? 0 : mod((phi - 160) / 45 + i / 3, 1);
        r.scale.setScalar(RD + 0.05 + f * 0.55);
        wMat[i].opacity = 0.9 * rg * (1 - f) * (phi < 160 ? 0 : 1);
      });
      const touch = clamp01(1 - (psi - HIT) / 1.5);
      const lb = ph === 0 ? 0 : ph === 1 ? (mod(phi, 360) - 150) : 0;
      const lp = phi - [0, 150, 210][ph], len = [150, 60, 150][ph], on = smooth(0, 12, lp) * (1 - smooth(len - 12, len, lp));
      levMat.color.copy(base).lerp(ph === 0 ? cP : ph === 1 ? cH : cR, 0.45 * on + 0 * lb);
      hammerMat.color.copy(hBase).lerp(cH, touch);
      domeMat.color.copy(dBase).lerp(cR, 0.7 * rg);
      domeMat.opacity = 0.2 + 0.15 * rg;
      state.mech.psi = psi; state.mech.ring = rg; state.mech.touch = touch;
    }
    const tmp = new THREE.Vector3();
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'dome') dome.visible = on; if (key === 'waves') waves.visible = on; },
      callouts: [
        { n: 1, name: 'Dome', at: (v) => v.set(-0.3, YR + 0.25, -0.2) },
        { n: 2, name: 'Hammer', at: (v) => hammer.localToWorld(v.set(L, 0.07, 0)) },
        { n: 3, name: 'Thumb lever', at: (v) => arm.localToWorld(v.set(-0.44, 0.02, 0)) },
        { n: 4, name: 'Pivot pin', at: (v) => v.set(P.x, 0.29, P.z) },
        { n: 5, name: 'Spring', at: (v) => v.set(P.x + 0.035, 0.2, P.z) },
        { n: 6, name: 'Handlebar', at: (v) => v.set(0.7, -0.08, 0.16) },
        { n: 7, name: 'Base plate', at: (v) => v.set(0.3, 0.22, 0.25) },
      ],
      readouts: [
        { label: 'Lever', value: ({ s }) => `${Math.round(Math.max(0, s.mech.psi ?? 0))} deg` },
        { label: 'Hammer', value: ({ s }) => ((s.mech.touch ?? 0) > 0.5 ? { text: 'hitting', cls: 'hot' } : (s.mech.psi ?? 0) > 3 ? 'pulled back' : 'at rest') },
        { label: 'Dome', value: ({ s }) => ((s.mech.ring ?? 0) > 0.05 ? { text: 'ringing', cls: 'on' } : 'quiet') },
        { label: 'Sound', value: ({ s }) => `${Math.round(100 * (s.mech.ring ?? 0))} %` },
      ],
    };
  },
};
