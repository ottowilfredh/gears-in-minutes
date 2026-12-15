/* =========================================================================
   GRAND PIANO ACTION (one key, simplified). The key is a seesaw on a balance
   pin. Its back end lifts the wippen through a capstan, and the jack on the
   wippen pushes the hammer shank's knuckle, swinging the hammer up toward the
   string. Just before the string the jack's toe meets the let-off button and
   the jack tips out from under the knuckle (escapement). The hammer flies the
   last few millimetres free, strikes, bounces off and is caught. The key's far
   end lifts the damper off the string while the key is down. Let go and the
   jack slips back under the knuckle and the damper drops onto the string.
   Real numbers: key dip ~10 mm, hammer blow ~47 mm, let-off ~3 mm (drawn 5).
   1 unit = 100 mm. Side view in the XY plane, key runs along X.
   Cycle 360: 0..120 press, 120..240 strike, 240..360 release.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const C = { press: HUES.blue, strike: HUES.ochre, release: HUES.red };

// key: top at y=0, pivot on the balance pin under it
const KF = -1.9, KB = 1.9, BAL = -0.5, KT = 0.22;
const DIP = 0.1, ALPHA = DIP / (BAL - KF);          // key angle at full dip
const CAP = 0.25;                                     // capstan x
// hammer: flange pivot, shank to the head
const HP = [0.0, 0.85], KX = 0.25, HEADX = 1.35;
const TOPR = Math.hypot(HEADX, 0.2), TOPA = Math.atan2(0.2, HEADX);
const BLOW = 0.47, LETOFF = 0.42, CATCH = 0.32;
const STRY = HP[1] + 0.2 + BLOW + 0.006;             // string centre
const DX = 1.75;                                      // damper x

const betaOf = (h) => Math.asin((0.2 + h) / TOPR) - TOPA;      // hammer angle for head lift h
const knuckleOf = (h) => KX * Math.sin(betaOf(h));
const hOfKnuckle = (k) => TOPR * Math.sin(TOPA + Math.asin(Math.min(1, k / KX))) - 0.2;
const KMAX = knuckleOf(LETOFF);

const pressOf = (q) => (q < 240 ? smooth(4, 116, q) : 1 - smooth(250, 330, q));
function hammerOf(q) {
  const p = pressOf(q);
  if (q < 120) return hOfKnuckle(KMAX * p);
  if (q < 240) {
    if (q < 131) { const u = (q - 120) / 11; return LETOFF + (BLOW - LETOFF) * (1 - (1 - u) * (1 - u)); }
    return BLOW - (BLOW - CATCH) * smooth(131, 165, q);
  }
  return Math.min(CATCH, hOfKnuckle(KMAX * p));
}
const jackTiltOf = (q) => (q < 240 ? smooth(118, 124, q) * (q >= 118 ? 1 : 0) : 1 - smooth(292, 312, q));
const damperOf = (q) => Math.max(0, (DX - BAL) * ALPHA * pressOf(q) - 0.04);
function stringAmp(q) {
  if (q < 131) return 0;
  const hit = smooth(131, 134, q) * Math.exp(-(q - 131) / 260);
  const dmp = damperOf(q) > 0.002 ? 1 : 0;
  return hit * (q < 240 ? 1 : Math.max(dmp, 1 - smooth(300, 316, q)));
}

export default {
  id: 'pianoaction',
  meta: {
    pageTitle: 'How a Piano Action Works',
    fig: 'Fig. 51',
    caption: 'Grand piano action · key on a balance pin · wippen and jack · hammer · let-off button · damper',
    title: 'How a piano key <em>throws the hammer</em>',
    lede: 'Nothing pushes the hammer into the string. A little jack throws it, then slips out of the way.',
    titleBlock: { title: 'Piano action', dwg: 'KIT-51-360' },
    alt: 'Interactive 3D grand piano action with key, wippen, jack, hammer, let-off button, string and damper',
    layout: 'figure',
  },
  cycle: 360,
  start: 254.0,
  phases: [
    { name: 'Press', nick: 'press', list: 'Press', short: 'PRESS', key: 'Key lifts the jack and hammer', color: C.press,
      text: 'Press the key and it tips like a seesaw. The far end lifts the jack, which shoves the hammer up and lifts the damper off the string.' },
    { name: 'Strike', nick: 'strike', list: 'Strike', short: 'STRIKE', key: 'Jack escapes, hammer flies', color: C.strike,
      text: 'Just before the string, the jack slips out from under the hammer. The hammer flies the last few millimetres free, strikes, and bounces off.' },
    { name: 'Release', nick: 'release', list: 'Release', short: 'RELEASE', key: 'Jack resets, damper drops', color: C.release,
      text: 'Let go of the key. The jack slides back under the hammer, and the felt damper drops onto the string to stop the sound.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Key', short: 'Key', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Notes per minute.',
    input: 0.04,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 50, red: 48, minor: 5, major: 10, label: 'Hammer', unit: 'mm', value: (s) => s.mech.hammer ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Hammer head travel vs cycle', x: (phi) => phi / 360, y: (phi) => hammerOf(mod(phi, 360)) * 100, yUnit: 'mm', xTicks: ['press', 'strike', 'release'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'The jack lets go before the hammer reaches the string.', markers: [] },
  layers: [{ key: 'frame', label: 'Keybed', on: true }],
  view: PORTRAIT
    ? { target: [0.75, 0.78, 0], dir: [-0.7, 0.35, 1.3], radius: 1.3, radiusFigure: 1.3, radiusCompact: 1.3, minDist: 1, maxDist: 30,
        box: [[-1.9, -0.3, -0.3], [2.4, 1.6, 0.3]] }
    : { target: [0.2, 0.6, 0], dir: [-0.5, 0.35, 1.5], radius: 2.2, radiusFigure: 2.2, radiusCompact: 2.2, minDist: 1, maxDist: 30,
        box: [[-1.9, -0.3, -0.3], [2.4, 1.6, 0.3]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, toon, scene, flash } = kit;
    const root = new THREE.Group(); scene.add(root);
    const zCyl = (r, len, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    // ---- keybed, neighbours, rails ----
    const frame = new THREE.Group(); root.add(frame);
    frame.add(ghost(new THREE.BoxGeometry(4.2, 0.03, 0.8).translate(0, -KT - 0.1, 0)));
    for (const z of [-0.24, 0.24]) frame.add(ghost(new THREE.BoxGeometry(KB - KF, KT, 0.21).translate(0, -KT / 2, z)));
    frame.add(part(new THREE.BoxGeometry(0.12, 0.08, 0.72).translate(BAL, -KT - 0.045, 0), toon('#dfe4ec')));
    frame.add(ghost(new THREE.BoxGeometry(0.1, 0.08, 0.6).translate(HP[0] - 0.06, HP[1] + 0.02, -0.15)));
    
    // ---- key (seesaw) ----
    const keyMat = toon('#f4f6f9');
    const key = new THREE.Group(); key.position.set(BAL, -KT, 0); root.add(key);
    key.add(part(new THREE.BoxGeometry(KB - KF, KT, 0.21).translate((KF + KB) / 2 - BAL, KT / 2, 0), keyMat));
    key.add(part(new THREE.BoxGeometry(0.5, 0.03, 0.22).translate(KF + 0.25 - BAL, KT + 0.015, 0), toon('#ffffff')));
    const capMat = toon('#c3ccd8');
    key.add(part(zCyl(0.035, 0.06, 16).rotateX(Math.PI / 2).translate(CAP - BAL, KT + 0.04, 0), capMat));
    root.add(part(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8).translate(BAL, -KT + 0.03, 0), toon('#8d97a8')));

    // ---- wippen with jack and repetition lever ----
    const wipMat = toon('#e3c58d'), jackMat = toon('#e3c58d');
    const wippen = new THREE.Group(); root.add(wippen);
    wippen.add(part(new THREE.BoxGeometry(0.6, 0.06, 0.06).translate(CAP - 0.05, 0.14, -0.06), wipMat));
    wippen.add(part(new THREE.BoxGeometry(0.1, 0.06, 0.12).translate(CAP, 0.14, -0.03), wipMat));
    wippen.add(part(new THREE.BoxGeometry(0.08, 0.06, 0.1).translate(CAP, 0.07, 0), wipMat));
    wippen.add(part(new THREE.BoxGeometry(0.42, 0.025, 0.03).translate(CAP + 0.1, HP[1] - 0.1, -0.06), toon('#dfe4ec')));
    wippen.add(part(new THREE.BoxGeometry(0.03, HP[1] - 0.28, 0.03).translate(CAP + 0.28, (HP[1] - 0.1 + 0.18) / 2, -0.06), toon('#dfe4ec')));
    const jack = new THREE.Group(); jack.position.set(CAP, 0.18, 0); wippen.add(jack);
    jack.add(part(new THREE.BoxGeometry(0.06, HP[1] - 0.06 - 0.18 - 0.04, 0.07).translate(0, (HP[1] - 0.28) / 2, 0), jackMat));
    jack.add(part(new THREE.BoxGeometry(0.16, 0.04, 0.06).translate(-0.08, 0.04, 0), jackMat));
    // let-off button hangs above the jack toe
    const btnMat = toon('#8d97a8');
    root.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 16).translate(CAP - 0.14, 0.18 + 0.04 + KMAX + 0.04, 0), btnMat));
    root.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 8).translate(CAP - 0.14, 0.18 + KMAX + 0.25, 0), toon('#8d97a8')));

    // ---- hammer ----
    const hamMat = toon('#e3c58d'), feltMat = toon('#f1ead9');
    const hammer = new THREE.Group(); hammer.position.set(HP[0], HP[1], 0); root.add(hammer);
    hammer.add(part(new THREE.BoxGeometry(HEADX, 0.03, 0.04).translate(HEADX / 2, 0, 0), hamMat));
    hammer.add(part(zCyl(0.04, 0.06, 20).translate(KX, -0.04, 0), toon('#dfe4ec')));
    hammer.add(part(zCyl(0.025, 0.1, 16), toon('#a4afbe')));
    hammer.add(part(new THREE.BoxGeometry(0.1, 0.16, 0.05).translate(HEADX, 0.06, 0), hamMat));
    hammer.add(part(new THREE.BoxGeometry(0.13, 0.08, 0.06).translate(HEADX, 0.16, 0), feltMat));
    hammer.add(part(zCyl(0.065, 0.06, 24).translate(HEADX, 0.2 - 0.065 + 0.0, 0), feltMat, { outline: false }));

    // ---- string, frame pins, damper ----
    const strMat = toon('#8d97a8');
    const str = part(new THREE.CylinderGeometry(0.008, 0.008, 2.0, 8).rotateZ(Math.PI / 2).translate(1.5, STRY, 0), strMat);
    root.add(str);
    for (const x of [0.5, 2.5]) root.add(part(zCyl(0.02, 0.05, 12).translate(x, STRY, 0), toon('#59627a')));
    const env = [];
    for (const s of [1, -1]) {
      const mat = new THREE.LineBasicMaterial({ color: C.strike, transparent: true, opacity: 0 });
      const pts = Array.from({ length: 41 }, (_, k) => new THREE.Vector3(0.5 + 2 * k / 40, STRY, 0));
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat); root.add(l); env.push({ l, mat, s });
    }
    const dampMat = toon('#c3ccd8'), dFelt = toon('#f1ead9');
    const damper = new THREE.Group(); root.add(damper);
    damper.add(part(new THREE.BoxGeometry(0.16, 0.08, 0.08).translate(DX, STRY + 0.008 + 0.04, 0), dFelt));
    damper.add(part(new THREE.BoxGeometry(0.2, 0.06, 0.07).translate(DX, STRY + 0.11, 0), dampMat));
    damper.add(part(new THREE.CylinderGeometry(0.01, 0.01, STRY + 0.08, 8).translate(DX, STRY / 2 + 0.06, -0.07), toon('#8d97a8')));
    damper.add(part(new THREE.BoxGeometry(0.03, 0.03, 0.1).translate(DX, STRY + 0.11, -0.035), dampMat));
    damper.add(part(new THREE.BoxGeometry(0.1, 0.04, 0.1).translate(DX, 0.02, 0), dampMat));

    const fl = flash(0.001); fl.position.set(1.19, STRY - 0.01, 0.05); root.add(fl);

    const cP = new THREE.Color(C.press), cS = new THREE.Color(C.strike), cR = new THREE.Color(C.release);
    const wood = new THREE.Color('#e3c58d'), steel = new THREE.Color('#c3ccd8'), white = new THREE.Color('#f4f6f9'), wire = new THREE.Color('#8d97a8');
    const tmpP = new THREE.Vector3();
    function pose(theta) {
      const q = mod(theta, 360), ph = q < 120 ? 0 : q < 240 ? 1 : 2, lp = q - ph * 120;
      const glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      const p = pressOf(q), h = hammerOf(q), tilt = jackTiltOf(q), d = damperOf(q), amp = stringAmp(q);
      key.rotation.z = ALPHA * p;
      const wl = KMAX * p;
      wippen.position.y = wl;
      jack.rotation.z = 0.32 * tilt;
      hammer.rotation.z = betaOf(h);
      damper.position.y = d;
      const ws = Math.sin(q * 0.9);
      env.forEach(({ l, mat, s }) => {
        const pos = l.geometry.attributes.position;
        for (let k = 0; k <= 40; k++) { const u = k / 40; pos.setY(k, STRY + s * 0.022 * amp * Math.sin(Math.PI * u) * (0.6 + 0.4 * ws)); }
        pos.needsUpdate = true; mat.opacity = Math.min(1, 1.6 * amp);
      });
      const f = q >= 129 && q < 145 ? Math.sin(Math.PI * (q - 129) / 16) : 0;
      fl.scale.setScalar(0.001 + 0.35 * f);
      keyMat.color.copy(white).lerp(cP, ph === 0 ? 0.35 * glow : ph === 2 ? 0.25 * glow : 0);
      jackMat.color.copy(wood).lerp(ph === 1 ? cS : cP, ph === 0 ? 0.6 * glow : ph === 1 ? 0.5 * glow : ph === 2 ? 0.45 * glow : 0);
      if (ph === 2) jackMat.color.copy(wood).lerp(cR, 0.5 * glow);
      wipMat.color.copy(wood).lerp(cP, ph === 0 ? 0.45 * glow : 0);
      hamMat.color.copy(wood).lerp(cS, ph === 1 ? 0.55 * glow : ph === 0 ? 0.3 * glow : 0);
      btnMat.color.copy(wire).lerp(cS, ph === 1 ? 0.7 * glow : 0);
      strMat.color.copy(wire).lerp(cS, Math.min(1, amp * 1.2) * 0.8);
      dampMat.color.copy(steel).lerp(ph === 2 ? cR : cP, ph === 2 ? 0.6 * glow : ph === 0 ? 0.35 * glow : 0);
      state.mech.dip = DIP * p * 100;
      state.mech.hammer = h * 100;
      state.mech.jack = tilt > 0.5 ? 'escaped' : 'under hammer';
      state.mech.damper = d > 0.002 ? 'lifted' : 'on string';
      state.mech.sound = amp > 0.05;
      void tmpP;
    }
    return {
      root,
      pose,
      setLayer(key2, on) { if (key2 === 'frame') frame.visible = on; },
      callouts: [
        { n: 1, name: 'Key', at: (v) => key.localToWorld(v.set(KF + 0.4 - BAL, KT + 0.03, 0.05)) },
        { n: 2, name: 'Balance pin', at: (v) => v.set(BAL, -KT + 0.06, 0.0) },
        { n: 3, name: 'Jack', at: (v) => jack.localToWorld(v.set(0, 0.42, 0.03)) },
        { n: 4, name: 'Hammer', at: (v) => hammer.localToWorld(v.set(HEADX, 0.12, 0.03)) },
        { n: 5, name: 'String', at: (v) => v.set(0.75, STRY, 0) },
        { n: 6, name: 'Damper', at: (v) => damper.localToWorld(v.set(DX, STRY + 0.11, 0.04)) },
        { n: 7, name: 'Let-off button', at: (v) => v.set(CAP - 0.14, 0.18 + 0.04 + KMAX + 0.04, 0.03) },
      ],
      readouts: [
        { label: 'Key dip', value: ({ s }) => `${(s.mech.dip ?? 0).toFixed(1)} mm` },
        { label: 'Hammer travel', value: ({ s }) => `${(s.mech.hammer ?? 0).toFixed(0)} mm` },
        { label: 'Jack', value: ({ s }) => (s.mech.jack === 'escaped' ? { text: 'escaped', cls: 'hot' } : 'under hammer') },
        { label: 'Damper', value: ({ s }) => s.mech.damper ?? 'on string' },
      ],
    };
  },
};
