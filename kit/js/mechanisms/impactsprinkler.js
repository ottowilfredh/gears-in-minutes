/* =========================================================================
   IMPACT SPRINKLER. Water leaves the nozzle as one strong jet, aimed 25
   degrees up. Above the nozzle a drive arm swings on its own vertical shaft.
   Its front end carries a curved spoon that dips into the jet. The jet hits
   the spoon's slanted face and kicks the arm out sideways, winding a small
   torsion spring. The spring swings the arm back, and the arm slams into the
   nozzle body. That knock turns the whole sprinkler head a few degrees (here
   4 degrees, so 90 knocks go once round), and the spoon is back in the jet.
   No motor: the jet's own push runs the cycle.
   Side view in XY, 1 unit = 100 mm, the head turns about the y axis.
   Cycle 360: 0..120 kick, 120..240 return, 240..360 hit (head steps).
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const AMAX = 60, STEP = 4;                         // arm swing and head step per knock, degrees
const NX = 0.72, NY = 1.32, JET = 25;              // nozzle tip and jet angle
const SX = 0.98, AY = 1.56;                         // spoon radius from the shaft, arm height
const C = { kick: HUES.red, ret: HUES.blue, hit: HUES.ochre };

// arm angle about its shaft (0 = spoon in the jet) and head heading, from the cycle angle only
function armOf(phi) {
  const p = mod(phi, 360);
  if (p < 120) return 2 + (AMAX - 2) * smooth(2, 112, p);
  if (p < 240) { const u = clamp01((p - 122) / 116); return AMAX * (1 - u * u); }
  if (p < 262) return -4 * Math.sin(Math.PI * (p - 240) / 22);
  return 2 * smooth(300, 358, p);
}
const headOf = (theta) => -STEP * (Math.floor(theta / 360) + smooth(242, 284, mod(theta, 360)));
const jetY = (x) => NY + (x - NX) * Math.tan(JET * D2R) - 0.32 * (x - NX) ** 2;

export default {
  id: 'impactsprinkler',
  meta: {
    pageTitle: 'How an Impact Sprinkler Works',
    fig: 'Fig. 60',
    caption: 'Impact sprinkler · nozzle · drive arm · spoon · torsion spring · bearing',
    title: 'How a sprinkler turns itself <em>with a knock</em>',
    lede: 'The water jet kicks a little spoon aside, a spring swings it back, and the arm slams into the body. Each knock turns the head four degrees. No motor at all.',
    titleBlock: { title: 'Impact sprinkler', dwg: 'KIT-60-360' },
    alt: 'Interactive 3D impact sprinkler with nozzle, water jet, drive arm with spoon, torsion spring, counterweight and bearing',
    layout: 'figure',
  },
  cycle: 360,
  start: 264.6,
  phases: [
    { name: 'Kick', nick: 'push', list: 'Kick', short: 'KICK', key: 'The jet knocks the spoon aside', color: C.kick,
      text: 'The spoon on the end of the drive arm dips into the jet. Its slanted face catches the water, and the jet shoves the arm out sideways.' },
    { name: 'Return', nick: 'swing', list: 'Return', short: 'RETURN', key: 'The spring swings the arm back', color: C.ret,
      text: 'Swinging out winds a small spring around the arm shaft. The spring pulls the arm back, faster and faster, toward the nozzle.' },
    { name: 'Hit', nick: 'knock', list: 'Hit', short: 'HIT', key: 'The knock turns the head a step', color: C.hit,
      text: 'The arm slams into the nozzle body. That knock turns the whole head four degrees, and the spoon drops back into the jet to start again.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Sprinkler', short: 'Sprinkler', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Knocks per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Arm', unit: 'deg', value: (s) => Math.abs(s.mech.arm ?? 0), readout: (v) => v.toFixed(0) },
  plot: { label: 'Arm swing vs cycle', x: (phi) => phi / 360, y: (phi) => armOf(phi), yUnit: 'deg', xTicks: ['in jet', 'cycle', 'in jet'], yMin: -5 },
  chart: { label: 'Cycle chart', note: 'Four degrees a knock: ninety knocks go once round.', markers: [] },
  layers: [{ key: 'body', label: 'Body', on: true }],
  view: PORTRAIT
    ? { target: [0.62, 1.0, 0], dir: [0.8, 1.6, 2.6], radius: 1.2, radiusFigure: 1.2, radiusCompact: 1.2, minDist: 3, maxDist: 30,
        box: [[-0.65, 0, -0.9], [1.95, 1.85, 0.9]] }
    : { target: [0.75, 1.05, 0], dir: [0.9, 0.75, 3.0], radius: 1.35, radiusFigure: 1.35, radiusCompact: 1.45, minDist: 3, maxDist: 30,
        box: [[-0.65, 0, -0.9], [1.95, 1.85, 0.9]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry, stream } = kit;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const root = new THREE.Group(); scene.add(root);
    const body = new THREE.Group(); root.add(body);
    const metal = toon('#dfe4ec'), brass = toon('#e8cf9c');

    // ---- ground and the fixed base: spike, flange, bearing collar ----
    root.add(part(new THREE.CylinderGeometry(0.75, 0.75, 0.04, 48).translate(0, -0.02, 0), toon('#dfe9d6'), { edges: 0 }));
    root.add(part(new THREE.CylinderGeometry(0.2, 0.26, 0.12, 32).translate(0, 0.06, 0), metal));
    root.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 20).translate(0, 0.37, 0), brass));
    const collar = part(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 28).translate(0, 0.62, 0), metal); root.add(collar);
    body.add(ghost(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 20, 1, true).translate(0, 0.37, 0)));

    // ---- the turning head: riser, elbow, nozzle tube, arm shaft ----
    const head = new THREE.Group(); root.add(head);
    head.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 24, 1, true).translate(0, 0.89, 0), M.glass));
    const nozLen = Math.hypot(NX, NY - 1.0);
    const nozzleMat = toon('#e8cf9c');
    const nozzle = part(new THREE.CylinderGeometry(0.055, 0.065, nozLen, 24).translate(0, nozLen / 2, 0).rotateZ(-Math.atan2(NX, NY - 1.0)).translate(0, 1.0, 0), nozzleMat);
    head.add(nozzle);
    head.add(part(new THREE.SphereGeometry(0.08, 20, 14).translate(0, 1.07, 0), brass));
    head.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 16).translate(0, 1.36, 0), M.dark));
    const hmark = part(new THREE.BoxGeometry(0.2, 0.012, 0.02).translate(0.1, 0.69, 0.1), toon('#e5482f'), { edges: 0, outline: false }); head.add(hmark);

    // ---- the drive arm on its shaft: arm bar, counterweight, spoon ----
    const arm = new THREE.Group(); arm.position.y = 0; head.add(arm);
    const armMat = toon('#c3ccd8');
    arm.add(part(new THREE.BoxGeometry(SX + 0.5, 0.05, 0.06).translate((SX - 0.5) / 2, AY, 0), armMat));
    arm.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 20).translate(0, AY, 0), armMat));
    arm.add(part(new THREE.BoxGeometry(0.2, 0.12, 0.12).translate(-0.42, AY - 0.02, 0), metal));
    arm.add(part(new THREE.BoxGeometry(0.035, AY - jetY(SX) + 0.06, 0.04).translate(SX, (AY + jetY(SX) - 0.06) / 2, 0), armMat));
    const spoonMat = toon('#c3ccd8');
    const spoon = part(new THREE.BoxGeometry(0.03, 0.14, 0.11).rotateY(-0.6).translate(SX, jetY(SX) - 0.01, 0.02), spoonMat); arm.add(spoon);

    // ---- torsion spring around the shaft ----
    const springMat = toon('#c3ccd8');
    const spring = new THREE.Mesh(springGeometry(0.055, 6, 0.01), springMat); spring.position.y = AY + 0.06; spring.scale.y = 0.16; head.add(spring);

    // ---- water: the main jet, the spray knocked off the spoon ----
    const jetPts = [NX, 1.0, 1.25, 1.5, 1.75, 1.95].map((x) => V(x, jetY(x)));
    const jet = stream(jetPts, HUES.blue, { count: 34, size: 6, parent: head });
    const spray = stream([V(SX - 0.02, jetY(SX)), V(SX + 0.15, jetY(SX) + 0.08, 0.25), V(SX + 0.3, jetY(SX) - 0.05, 0.5), V(SX + 0.4, jetY(SX) - 0.3, 0.65)], HUES.blue, { count: 16, size: 5, parent: head });

    const aBase = new THREE.Color('#c3ccd8'), nBase = new THREE.Color('#e8cf9c');
    const cK = new THREE.Color(C.kick), cR = new THREE.Color(C.ret), cH = new THREE.Color(C.hit);
    let last = state.theta;
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), a = armOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 12, lp) * (1 - smooth(108, 120, lp));
      head.rotation.y = headOf(theta) * D2R;
      arm.rotation.y = a * D2R;
      const inJet = clamp01(1 - Math.abs(a) / 10);
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) { const f = Math.max(0, d) / 25; jet.advance(f); spray.advance(f * inJet); }
      jet.mat.opacity = 0.95 - 0.45 * inJet;
      spray.mat.opacity = inJet * 0.9;
      armMat.color.copy(aBase).lerp(ph === 0 ? cK : ph === 1 ? cR : cH, ph === 2 ? 0.45 * (1 - smooth(262, 300, phi)) : 0.4 * glow);
      spoonMat.color.copy(aBase).lerp(cK, ph === 0 ? 0.6 * glow : 0);
      springMat.color.copy(aBase).lerp(cR, ph === 1 ? 0.6 * glow : 0);
      nozzleMat.color.copy(nBase).lerp(cH, ph === 2 ? 0.5 * glow : 0);
      s.mech.arm = a; s.mech.head = headOf(theta);
    }
    return {
      root,
      pose,
      setLayer(key, on) { body.visible = on; },
      callouts: [
        { n: 1, name: 'Nozzle', at: (v) => head.localToWorld(v.set(NX * 0.6, 1.0 + (NY - 1.0) * 0.6, 0.06)) },
        { n: 2, name: 'Water jet', at: (v) => head.localToWorld(v.set(1.6, jetY(1.6), 0)) },
        { n: 3, name: 'Spoon', at: (v) => spoon.localToWorld(v.set(SX, jetY(SX) + 0.05, 0.06)) },
        { n: 4, name: 'Drive arm', at: (v) => arm.localToWorld(v.set(0.5, AY + 0.03, 0.03)) },
        { n: 5, name: 'Spring', at: (v) => head.localToWorld(v.set(-0.05, AY + 0.14, 0.05)) },
        { n: 6, name: 'Counterweight', at: (v) => arm.localToWorld(v.set(-0.5, AY, 0.06)) },
        { n: 7, name: 'Bearing', at: (v) => v.set(-0.1, 0.62, 0.05) },
      ],
      readouts: [
        { label: 'Arm swing', value: ({ s }) => `${Math.round(Math.abs(s.mech.arm ?? 0))}°` },
        { label: 'Turn per knock', value: () => `${STEP}°` },
        { label: 'Knocks per lap', value: () => `${360 / STEP}` },
        { label: 'Heading', value: ({ s }) => `${Math.round(mod(-(s.mech.head ?? 0), 360))}°` },
      ],
    };
  },
};
