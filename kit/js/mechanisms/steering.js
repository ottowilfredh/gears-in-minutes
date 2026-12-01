/* =========================================================================
   RACK AND PINION STEERING with Ackermann geometry.
   theta = one full sweep (degrees): 0..90 turn left, 90..180 back to
   straight, 180..270 turn right, 270..360 straight again.
   Steering wheel angle = 450 sin(theta) (2.5 turns lock to lock). The pinion
   moves the rack; each wheel's steer angle is solved so its tie rod keeps its
   length, which makes the inner wheel turn more than the outer one.
   Driver faces +z, car's left is +x. Camera looks from behind the driver.
   ========================================================================= */
import { HUES, D2R, mod } from '../kit.js';

const SWMAX = 450;                    // steering wheel degrees each way
const RP = 0.032;                      // pinion pitch radius (scene units)
const W = 1.35;                       // half track: kingpin x
const ARM = 0.55;                     // steering arm length
const BETA = 15.5 * D2R;              // Ackermann arm angle, atan(half track / wheelbase)
const XR = 0.55;                      // rack ball-joint half spacing
const ZR = -ARM * Math.cos(BETA);     // rack line (behind the axle)
const TIE = W - ARM * Math.sin(BETA) - XR;
const UNIT_MM = 600;                  // 1 scene unit ~ 0.6 m

const sw = (theta) => SWMAX * Math.sin(theta * D2R);       // + = left
const rackU = (theta) => -RP * sw(theta) * D2R;            // rack moves -x to steer left

/** Steer angle (deg, + = left) of the wheel on side s (+1 left/+x, -1 right/-x) for rack offset u. */
function steer(u, s) {
  const jx = s * XR + u, jz = ZR;
  const f = (d) => {                    // tie-rod length error for steer angle d (radians)
    const dx0 = -s * Math.sin(BETA), dz0 = -Math.cos(BETA);
    const ex = s * W + ARM * (dx0 * Math.cos(d) + dz0 * Math.sin(d));
    const ez = ARM * (-dx0 * Math.sin(d) + dz0 * Math.cos(d));
    return Math.hypot(ex - jx, ez - jz) - TIE;
  };
  let lo = -0.9, hi = 0.9, flo = f(lo);
  for (let k = 0; k < 48; k++) { const mid = (lo + hi) / 2, fm = f(mid); if ((fm > 0) === (flo > 0)) { lo = mid; flo = fm; } else hi = mid; }
  return ((lo + hi) / 2) / D2R;
}
const steerAt = (theta, s) => steer(rackU(theta), s);

export default {
  id: 'steering',
  meta: {
    pageTitle: 'How Rack and Pinion Steering Works',
    fig: 'Fig. 08',
    caption: 'Rack and pinion · Ackermann steering arms · seen from behind the driver',
    title: 'How a steering wheel <em>turns the wheels</em>',
    lede: 'A small gear on the end of the steering column slides a toothed bar left and right, and rods on its ends swing the front wheels.',
    titleBlock: { title: 'Rack and pinion', dwg: 'STR-08-450' },
    alt: 'Interactive 3D rack and pinion steering with two front wheels',
    layout: 'figure',
  },
  cycle: 360,
  start: 288,
  phases: [
    { name: 'Turn left', nick: 'left', list: 'Left', short: 'LEFT', key: 'Turning left', color: HUES.blue,
      text: 'The steering wheel turns the pinion, a small gear, which rolls along the teeth of the rack and slides it sideways. Tie rods on the rack ends pull the steering arms, and both front wheels point left.' },
    { name: 'Back to straight', nick: 'return', list: 'Return', short: 'RETURN', key: 'Returning', color: HUES.grey,
      text: 'Turning back slides the rack home and the tie rods push both wheels straight again.' },
    { name: 'Turn right', nick: 'right', list: 'Right', short: 'RIGHT', key: 'Turning right', color: HUES.red,
      text: 'Everything moves the other way. The steering arms are angled in toward the middle of the car, so the inside wheel always turns a little more than the outside one.' },
    { name: 'Straight again', nick: 'centre', list: 'Centre', short: 'CENTRE', key: 'Centring', color: HUES.ochre,
      text: 'Back to straight. From full left to full right the steering wheel turns about two and a half times, while the rack moves only a few centimetres.' },
  ],
  bounds: () => [0, 90, 180, 270],
  instances: { count: 1, label: 'Car', short: 'Car', offset: [0] },
  driver: {
    inputLabel: 'Steering speed',
    inputHint: 'Full left to full right and back, per minute.',
    input: 1.3333333 / 28,
    target: (x) => 2 + 28 * x,
    inputFormat: (x) => `${(2 + 28 * x).toFixed(1)} sweeps/min`,
    inertia: 1.5,
    degPerSec: (spm) => spm * 6,
  },
  speeds: [4, 2, 1],
  speed: 2,
  gauge: { max: 30, red: 31, minor: 1, major: 5, label: 'Sweeps/min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(1) },
  plot: { label: 'Inner minus outer wheel angle', x: (phi) => phi / 360, y: (phi) => Math.abs(steerAt(phi, 1) - steerAt(phi, -1)), yUnit: '° extra', xTicks: ['0°', 'sweep', '360°'], yMin: 8 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub one sweep: left, straight, right, straight.', markers: [{ at: 90, kind: 'tick' }, { at: 270, kind: 'tick' }] },
  layers: [{ key: 'lines', label: 'Turning lines', on: true }, { key: 'frame', label: 'Subframe', on: true }],
  view: { target: [0, 0.5, -0.95], dir: [-0.7, 6.2, -2.9], radius: 2.75, radiusFigure: 2.6, radiusCompact: 2.2, minDist: 5, maxDist: 30,
          box: [[-1.75, -0.45, -2.65], [1.75, 1.95, 0.5]] },
  compactCallouts: [1, 3, 4, 5],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine, xCyl, gearGeometry, lineMat, ghostLine } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

    // wheels: tyre + rim + hub, steering arm attached, all turning about a vertical kingpin
    const wheels = [1, -1].map((s) => {
      const g = new THREE.Group(); g.position.set(s * W, 0, 0); root.add(g);
      const tyre = part(new THREE.CylinderGeometry(0.44, 0.44, 0.3, 48).rotateZ(Math.PI / 2).translate(s * 0.24, 0, 0), M.rubber); g.add(tyre);
      const rim = part(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 40).rotateZ(Math.PI / 2).translate(s * 0.24, 0, 0), M.alloy, { outline: false }); g.add(rim);
      const tread = markLine(0.12, 0.32); tread.rotation.x = Math.PI / 2; tread.position.set(s * 0.24, 0, 0.13); g.add(tread);   // front mark on the rim
      const front = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s * 0.24, 0.46, -0.3), new THREE.Vector3(s * 0.24, 0.46, 0.55)]), new THREE.LineBasicMaterial({ color: 0xe5482f }));
      g.add(front);                                                                                                 // red heading line on top of the tyre
      const hub = part(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 20).translate(0, 0, 0), M.dark); g.add(hub);        // kingpin / upright
      const dx0 = -s * Math.sin(BETA), dz0 = -Math.cos(BETA);
      const arm = part(new THREE.BoxGeometry(0.07, 0.07, ARM).translate(0, 0, ARM / 2), M.steel);
      arm.lookAt(new THREE.Vector3(dx0, 0, dz0)); g.add(arm);
      const ball = part(new THREE.SphereGeometry(0.055, 16, 12), M.dark); ball.position.set(ARM * dx0, 0, ARM * dz0); g.add(ball);
      // turning line: the wheel's axle line extended toward the car's centre
      const tl = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.01, 0), new THREE.Vector3(-s * 3.2, 0.01, 0)]), ghostLine);
      tl.computeLineDistances(); g.add(tl);
      return { s, g, ball, tl };
    });

    // rack housing (ghost), rack bar with teeth, tie rods
    const frame = new THREE.Group(); root.add(frame);
    const housing = ghost(xCyl(0.1, 2 * XR - 0.25, 32)); housing.position.set(0, 0, ZR); frame.add(housing);
    const sub = ghost(new THREE.BoxGeometry(2.3, 0.12, 0.5)); sub.position.set(0, -0.2, ZR + 0.05); frame.add(sub);
    const rack = new THREE.Group(); rack.position.set(0, 0, ZR); root.add(rack);
    rack.add(part(xCyl(0.055, 2 * XR, 24), M.valve));
    for (let k = -7; k <= 7; k++) { const t = part(new THREE.BoxGeometry(0.025, 0.04, 0.09), M.dark, { outline: false }); t.position.set(k * 0.045, 0.06, 0); rack.add(t); }
    const rackBalls = [1, -1].map((s) => { const b = part(new THREE.SphereGeometry(0.06, 16, 12), M.dark); b.position.x = s * XR; rack.add(b); return b; });
    const tieMat = M.steel;
    const ties = wheels.map(() => { const t = part(new THREE.CylinderGeometry(0.035, 0.035, 1, 16).rotateX(Math.PI / 2), tieMat); root.add(t); return t; });

    // pinion + steering column + steering wheel, along an axis tilted up and back toward the driver
    const AX = new THREE.Vector3(0, 1, -1.25).normalize();
    const P0 = new THREE.Vector3(0, 0.1, ZR);
    const colLen = 2.15;
    const colQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), AX);
    const pin = new THREE.Group(); pin.position.copy(P0); pin.quaternion.copy(colQ); root.add(pin);
    const pinion = part(gearGeometry(RP + 0.03, 10, 0.12, 0.0, 0.025), M.steel); pinion.position.x = 0.02; pin.add(pinion);
    const column = part(xCyl(0.04, colLen, 20).translate(colLen / 2, 0, 0), M.steel); pin.add(column);
    const tube = ghost(xCyl(0.08, colLen - 0.5, 24).translate(colLen / 2 - 0.05, 0, 0)); pin.add(tube);
    const wheelG = new THREE.Group(); wheelG.position.x = colLen; pin.add(wheelG);
    const rimS = part(new THREE.TorusGeometry(0.5, 0.045, 12, 64).rotateY(Math.PI / 2), M.rubber); wheelG.add(rimS);
    for (const a of [0, 120, 240]) { const sp = part(new THREE.BoxGeometry(0.04, 0.48, 0.07).translate(0, 0.25, 0), M.alloy, { outline: false }); sp.rotation.x = (a + 180) * D2R; wheelG.add(sp); }
    const boss = part(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 24).rotateZ(Math.PI / 2), M.alloy); wheelG.add(boss);
    const swMark = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.1), kit.toon('#e5482f')); swMark.position.set(0, 0.5, 0); wheelG.add(swMark);
    const lines = new THREE.Group(); root.add(lines); wheels.forEach((w) => lines.attach(w.tl));

    function pose(theta) {
      const u = rackU(theta);
      rack.position.x = u;
      wheelG.rotation.x = -sw(theta) * D2R;               // left turn = counter-clockwise for the driver
      pinion.rotation.x = -sw(theta) * D2R;
      wheels.forEach((w, i) => {
        const d = steerAt(theta, w.s) * D2R;
        w.g.rotation.y = d;
        w.tl.position.copy(w.g.position); w.tl.rotation.y = d;
        // tie rod from rack ball to arm ball
        const a = rackBalls[i].getWorldPosition(new THREE.Vector3());
        const b = w.ball.getWorldPosition(tmp);
        const t = ties[i];
        t.position.copy(a).add(b).multiplyScalar(0.5);
        t.scale.set(1, 1, a.distanceTo(b));
        t.lookAt(b);
      });
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'lines') lines.visible = on; if (key === 'frame') { frame.visible = on; tube.visible = on; } },
      callouts: [
        { n: 1, name: 'Steering wheel', at: (v) => wheelG.localToWorld(v.set(0, -0.5, 0)) },
        { n: 2, name: 'Steering column', at: (v) => pin.localToWorld(v.set(colLen * 0.55, 0.05, 0)) },
        { n: 3, name: 'Pinion gear', at: (v) => pin.localToWorld(v.set(0.02, RP + 0.03, 0)) },
        { n: 4, name: 'Rack', at: (v) => rack.localToWorld(v.set(0.28, 0.06, 0)) },
        { n: 5, name: 'Tie rod', at: (v) => ties[0].localToWorld(v.set(0, 0.03, 0)) },
        { n: 6, name: 'Steering arm', at: (v) => wheels[1].ball.getWorldPosition(v).add(tmp.set(0.02, 0.05, 0.12)) },
        { n: 7, name: 'Front wheel', at: (v) => wheels[1].g.localToWorld(v.set(-0.24, 0.44, 0)) },
        { n: 8, name: 'Kingpin', at: (v) => wheels[0].g.localToWorld(v.set(0, 0.25, 0)) },
      ],
      readouts: [
        { label: 'Steering wheel', value: ({ s }) => { const a = sw(s.theta); return `${Math.abs(Math.round(a))}° ${a > 3 ? 'left' : a < -3 ? 'right' : ''}`; } },
        { label: 'Rack travel', value: ({ s }) => `${Math.round(Math.abs(rackU(s.theta)) * UNIT_MM)} mm` },
        { label: 'Left wheel', value: ({ s }) => `${steerAt(s.theta, 1).toFixed(1)}°` },
        { label: 'Right wheel', value: ({ s }) => `${steerAt(s.theta, -1).toFixed(1)}°` },
      ],
    };
  },
};
