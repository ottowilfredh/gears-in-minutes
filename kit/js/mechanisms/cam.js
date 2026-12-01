/* =========================================================================
   CAM AND FOLLOWER: an overhead camshaft opening an engine intake valve.
   theta = camshaft angle (degrees). The cam turns once per two crank turns.
   The lobe pushes a bucket tappet, stem and valve down; the valve spring
   closes it again; the base circle keeps it shut for the rest of the turn.
   Lift is drawn about 3x real scale so it can be seen; the timing is real.
   ========================================================================= */
import { HUES, D2R, mod, clamp01 } from '../kit.js';

const CAM = [0, 1.55];            // camshaft centre (x, y)
const R0 = 0.56;                  // base circle radius
const LIFT = 0.36;                // lobe lift (drawn), shown as 9 mm
const OPEN = 140;                 // lobe duration in cam degrees (280 crank degrees, a typical intake event)
const TIP = 0.08;                 // rounded tappet face contact radius
const MM = 9 / LIFT;

/** Valve lift from cam angle: smooth rise and fall over the lobe, zero on the base circle. */
const lift = (phi) => { const p = mod(phi, 360); return p < OPEN ? LIFT * (1 - Math.cos((2 * Math.PI * p) / OPEN)) / 2 : 0; };
const liftMM = (phi) => lift(phi) * MM;

export default {
  id: 'cam',
  meta: {
    pageTitle: 'How a Cam Opens an Engine Valve',
    fig: 'Fig. 05',
    caption: 'Overhead cam · bucket tappet · intake valve',
    title: 'How an engine <em>opens its valves</em>',
    lede: 'A spinning bump on a shaft pushes each valve open at exactly the right moment, and a spring snaps it shut again.',
    titleBlock: { title: 'Cam and follower', dwg: 'CAM-05-140' },
    alt: 'Interactive 3D camshaft lobe pushing an engine valve open',
    layout: 'figure',
  },
  cycle: 360,
  start: 282.4,
  phases: [
    { name: 'Lobe pushes the valve open', nick: 'push', list: 'Open', short: 'OPEN', key: 'Valve opening', color: HUES.blue,
      text: 'The bump on the cam, called the lobe, swings down onto the bucket and shoves it, the stem and the valve downward. The valve lifts off its seat and air rushes into the cylinder.' },
    { name: 'Spring closes the valve', nick: 'return', list: 'Close', short: 'CLOSE', key: 'Valve closing', color: HUES.ochre,
      text: 'Past the tip of the lobe, the squeezed spring takes over. It pushes the valve back up, riding down the far side of the bump until the valve lands on its seat.' },
    { name: 'Shut on the base circle', nick: 'seal', list: 'Shut', short: 'SHUT', key: 'Valve shut', color: HUES.grey,
      text: 'For the rest of the turn the round part of the cam, the base circle, slides past the bucket, so nothing moves. The valve stays sealed while the engine squeezes and burns the fuel.' },
  ],
  bounds: () => [0, OPEN / 2, OPEN],
  instances: { count: 1, label: 'Valve', short: 'Valve', offset: [0] },
  driver: {
    inputLabel: 'Engine speed',
    inputHint: 'The cam turns once for every two turns of the crank.',
    input: 0.0,
    target: (x) => 800 + 5200 * x,
    inputFormat: (x) => `${Math.round(800 + 5200 * x)} rpm`,
    inertia: 1.6,
    degPerSec: (rpm) => (rpm / 2 / 60) * 360,
  },
  speeds: [300, 50, 8],
  speed: 300,
  gauge: { max: 7000, red: 6200, minor: 250, major: 1000, tick: (v) => v / 1000, label: 'RPM x1000', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Valve lift vs cam angle', x: (phi) => phi / 360, y: (phi) => liftMM(phi), yUnit: 'mm', xTicks: ['0°', 'cam angle', '360°'], yMin: 10 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub one cam turn: the valve is open for less than half of it.', markers: [{ at: OPEN / 2, kind: 'tick' }] },
  layers: [{ key: 'head', label: 'Cylinder head', on: true }, { key: 'air', label: 'Air flow', on: true }],
  view: { target: [0.15, -0.15, 0], dir: [2.2, 1.4, 6.2], radius: 2.75, radiusFigure: 2.6, radiusCompact: 2.3, minDist: 5, maxDist: 30,
          box: [[-1.0, -2.45, -0.5], [1.75, 2.2, 0.5]] },
  compactCallouts: [1, 3, 5, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, markLine, springGeometry, stream, toon } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const zCyl = (r, len, seg = 40) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    // cam profile: knife-edge-with-round-tip follower straight below the shaft.
    // Contact at the bottom (local angle phi - 90 deg once the cam has turned by -phi).
    const shape = new THREE.Shape();
    for (let k = 0; k <= 240; k++) {
      const p = (k / 240) * 360;
      const r = R0 + lift(p) - TIP + TIP;          // pitch curve radius == profile here (tip absorbed in the tappet face)
      const a = (p - 90) * D2R;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      k === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y);
    }
    shape.holes.push(new THREE.Path().absarc(0, 0, 0.12, 0, Math.PI * 2, true));
    const cam = new THREE.Group();
    cam.position.set(CAM[0], CAM[1], 0);
    root.add(cam);
    cam.add(part(new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -0.17), M.steel));
    const mark = markLine(0.22, 0.14); mark.rotation.z = Math.PI; mark.position.z = 0.175; cam.add(mark);
    const shaft = part(zCyl(0.12, 1.3, 32), M.dark); shaft.position.set(CAM[0], CAM[1], 0); root.add(shaft);
    const pulley = part(zCyl(0.5, 0.12, 48), M.alloy); pulley.position.set(CAM[0], CAM[1], -0.62); root.add(pulley);
    const pMark = markLine(0.16, 0.3); pMark.position.z = 0.065; pulley.add(pMark);

    // moving valve train: bucket, stem, valve head, spring retainer
    const train = new THREE.Group();
    root.add(train);
    const yTop0 = CAM[1] - R0;                               // bucket top when shut
    const bucket = part(new THREE.CylinderGeometry(0.34, 0.34, 0.32, 40, 1).translate(0, -0.16, 0), M.alloy);
    bucket.position.y = yTop0; train.add(bucket);
    const stemLen = 2.05;
    const stem = part(new THREE.CylinderGeometry(0.055, 0.055, stemLen, 20).translate(0, -stemLen / 2, 0), M.valve);
    stem.position.y = yTop0 - 0.32; train.add(stem);
    const headY = yTop0 - 0.32 - stemLen;
    const valve = part(new THREE.CylinderGeometry(0.1, 0.4, 0.16, 40).translate(0, -0.08, 0), M.valve);
    valve.position.y = headY + 0.06; train.add(valve);
    const retainer = part(new THREE.CylinderGeometry(0.2, 0.16, 0.06, 32), M.steel);
    retainer.position.y = yTop0 - 0.42; train.add(retainer);

    // valve spring: fixed base on the head deck, top under the retainer
    const deckY = -0.32;
    const springTop0 = yTop0 - 0.45;
    const spring = part(springGeometry(0.2, 7, 0.022), M.copper, { outline: false });
    spring.position.y = deckY; root.add(spring);
    const guide = part(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 20).translate(0, -0.3, 0), M.dark);
    guide.position.y = deckY; root.add(guide);

    // cylinder head casting, seat, port and the cylinder (ghosted)
    const head = new THREE.Group();
    root.add(head);
    const hb = ghost(new THREE.BoxGeometry(2.3, 1.1, 0.9)); hb.position.set(0.25, deckY - 0.55, 0); head.add(hb);
    const seatY = headY + 0.06 - 0.16;
    const seat = part(new THREE.TorusGeometry(0.4, 0.035, 10, 48).rotateX(Math.PI / 2), M.dark);
    seat.position.y = seatY + 0.02; root.add(seat);
    const bore = ghost(new THREE.CylinderGeometry(0.85, 0.85, 1.05, 48, 1, true)); bore.position.y = seatY - 0.55; head.add(bore);
    const portCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(1.75, -0.55, 0), new THREE.Vector3(1.05, -0.62, 0), new THREE.Vector3(0.45, -0.92, 0), new THREE.Vector3(0.12, -1.25, 0)]);
    const port = new THREE.Mesh(new THREE.TubeGeometry(portCurve, 40, 0.26, 24, false), M.glass);
    root.add(port);
    root.add(ghostRings(portCurve, 0.26, 5));

    // air: stream through the port into the cylinder, volume in the bore coloured by phase
    const air = new THREE.Group();
    root.add(air);
    const flow = stream([new THREE.Vector3(1.85, -0.55, 0), new THREE.Vector3(1.05, -0.62, 0.02), new THREE.Vector3(0.45, -0.92, 0),
      new THREE.Vector3(0.28, -1.38, 0.05), new THREE.Vector3(0.55, -1.75, 0.1), new THREE.Vector3(0.1, -2.2, 0.1),
      new THREE.Vector3(-0.5, -1.85, 0.05)], HUES.blue, { count: 46, size: 6, parent: air });
    const chargeMat = toon(HUES.blue, { transparent: true, opacity: 0, depthWrite: false, polygonOffset: false });
    const charge = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.95, 40), chargeMat);
    charge.position.y = seatY - 0.55; air.add(charge);

    let lastTheta = state.theta;
    function pose(theta) {
      const phi = mod(theta, 360);
      const s = lift(phi);
      cam.rotation.z = -theta * D2R;
      pulley.rotation.z = -theta * D2R;
      train.position.y = -s;
      const h = springTop0 - s - deckY;
      spring.scale.y = h;
      const d = theta - lastTheta; lastTheta = theta;
      const open = s / LIFT;
      if (Math.abs(d) < 180) flow.advance(Math.max(0, d) / 360 * 2.2 * open);
      flow.mat.opacity = clamp01(open * 3) * 0.95;
      chargeMat.opacity = phi < OPEN ? 0.12 + 0.18 * clamp01(phi / OPEN) : 0.3 * clamp01(1 - (phi - OPEN) / 60);
      chargeMat.color.set(phi < OPEN ? HUES.blue : HUES.grey);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'head') { head.visible = on; port.visible = on; } if (key === 'air') air.visible = on; },
      callouts: [
        { n: 1, name: 'Cam lobe', at: (v) => cam.localToWorld(v.set(Math.cos((OPEN / 2 - 90) * D2R) * (R0 + LIFT - 0.05), Math.sin((OPEN / 2 - 90) * D2R) * (R0 + LIFT - 0.05), 0.17)) },
        { n: 2, name: 'Camshaft', at: (v) => v.set(CAM[0], CAM[1] + 0.1, 0.64) },
        { n: 3, name: 'Bucket tappet', at: (v) => bucket.localToWorld(v.set(0.3, -0.16, 0.2)) },
        { n: 4, name: 'Valve spring', at: (v) => v.set(-0.2, deckY + 0.35, 0.1) },
        { n: 5, name: 'Valve stem', at: (v) => stem.localToWorld(v.set(0, -1.55, 0.05)) },
        { n: 6, name: 'Valve seat', at: (v) => v.set(-0.4, seatY + 0.02, 0.05) },
        { n: 7, name: 'Intake port', at: (v) => v.set(1.25, -0.6, 0.2) },
        { n: 8, name: 'Cylinder', at: (v) => v.set(-0.8, seatY - 0.8, 0.3) },
        { n: 9, name: 'Timing pulley', at: (v) => v.set(CAM[0] - 0.45, CAM[1] + 0.2, -0.62) },
      ],
      readouts: [
        { label: 'Cam angle', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: 'Valve lift', value: ({ phi }) => { const m = liftMM(phi); return m < 0.05 ? 'shut' : { text: `${m.toFixed(1)} mm`, cls: 'on' }; } },
        { label: 'Spring', value: ({ phi }) => `squeezed ${(liftMM(phi)).toFixed(1)} mm extra` },
        { label: 'Air in', value: ({ phi }) => (lift(phi) > 0.01 ? { text: 'flowing', cls: 'on' } : 'blocked') },
      ],
    };
  },
};
