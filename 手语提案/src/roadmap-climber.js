import {
  AmbientLight, BoxGeometry, CapsuleGeometry, CircleGeometry, DirectionalLight,
  DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OrthographicCamera, Scene, Shape, ShapeGeometry, SphereGeometry, WebGLRenderer,
} from 'three';
import { ARRIVAL_TIMES, JOURNEY_SECONDS, createClimbPaths, sampleJourney } from './roadmap-journey.js';

function createWalker() {
  const walker = new Group();
  const body = new Group();
  const material = new MeshStandardMaterial({color: '#202a40', roughness: .92});
  const headMaterial = new MeshStandardMaterial({color: '#354158', roughness: .9});
  const add = (parent, geometry, y, mat = material) => {
    const mesh = new Mesh(geometry, mat);
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  };
  add(body, new CapsuleGeometry(4.4, 11, 4, 8), 31);
  add(body, new SphereGeometry(4.7, 12, 8), 46);
  add(body, new CapsuleGeometry(1.6, 3, 3, 6), 39, headMaterial);
  const nose = add(body, new SphereGeometry(1.25, 8, 6), 45, headMaterial);
  nose.position.z = 4.2;
  const legs = [], arms = [];
  [-1, 1].forEach(side => {
    const hip = new Group(); hip.position.set(side * 2.6, 23, 0); body.add(hip);
    add(hip, new CapsuleGeometry(1.9, 7.4, 3, 7), -5);
    const knee = new Group(); knee.position.y = -10; hip.add(knee);
    add(knee, new CapsuleGeometry(1.6, 7.5, 3, 7), -5);
    const foot = add(knee, new BoxGeometry(3.3, 2.5, 6), -10.6);
    foot.position.z = 1.6;
    legs.push({ hip, knee });

    const shoulder = new Group(); shoulder.position.set(side * 5.2, 36, 0); body.add(shoulder);
    add(shoulder, new CapsuleGeometry(1.45, 6.5, 3, 6), -4.1);
    const elbow = new Group(); elbow.position.y = -8; shoulder.add(elbow);
    add(elbow, new CapsuleGeometry(1.2, 6, 3, 6), -3.7, headMaterial);
    add(elbow, new SphereGeometry(1.4, 8, 6), -7.5, headMaterial);
    arms.push({ shoulder, elbow });
  });
  walker.add(body);
  const shadow = new Mesh(new CircleGeometry(1, 24), new MeshBasicMaterial({color: '#172238', transparent: true, opacity: .16, depthWrite: false}));
  shadow.scale.set(12, 2.2, 1); shadow.position.set(1, 0, -1); walker.add(shadow);
  return {
    walker,
    pose(phase, stride, direction, finished) {
      body.position.y = Math.abs(Math.sin(phase)) * 1.1 * stride;
      body.rotation.y = direction;
      body.rotation.x = .06 * stride;
      legs.forEach(({hip, knee}, i) => {
        const step = Math.sin(phase + i * Math.PI);
        hip.rotation.x = step * .54 * stride;
        knee.rotation.x = Math.max(0, -step) * .7 * stride;
      });
      arms.forEach(({shoulder, elbow}, i) => {
        shoulder.rotation.x = -Math.sin(phase + i * Math.PI) * .45 * stride;
        shoulder.rotation.z = (i ? -1 : 1) * .09;
        elbow.rotation.x = -.25 - .22 * stride;
      });
      if (finished) {
        arms[1].shoulder.rotation.z = -2.35;
        arms[1].elbow.rotation.x = -.55;
      }
    },
  };
}

function addRibbonOccluders(scene) {
  // Invisible depth-only faces let the walker pass behind the existing SVG ribbon.
  const material = new MeshBasicMaterial({colorWrite: false, side: DoubleSide});
  [70, 360, 650].forEach(y => {
    const front = new Shape();
    front.moveTo(40, -y - 115);
    front.bezierCurveTo(40, -y - 74, 253, -y, 400, -y);
    front.lineTo(400, -y - 75);
    front.bezierCurveTo(253, -y - 75, 40, -y - 149, 40, -y - 190);
    front.closePath();
    const back = new Shape();
    back.moveTo(40, -y - 190);
    back.bezierCurveTo(40, -y - 222, 93, -y - 256, 142, -y - 272);
    back.lineTo(142, -y - 197);
    back.bezierCurveTo(142, -y - 156, 285, -y - 100, 400, -y - 75);
    back.bezierCurveTo(252, -y - 75, 40, -y - 149, 40, -y - 190);
    [front, back].forEach(shape => {
      const mesh = new Mesh(new ShapeGeometry(shape, 24), material);
      mesh.renderOrder = -1;
      scene.add(mesh);
    });
  });
}

export function createRoadmapClimber(host, {onArrival, onComplete, onUnavailable}) {
  let renderer;
  try {
    renderer = new WebGLRenderer({alpha: true, antialias: true, powerPreference: 'low-power'});
  } catch { return null; }
  const canvas = renderer.domElement;
  canvas.className = 'spiral-climber';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  const scene = new Scene();
  const camera = new OrthographicCamera(0, 440, 25, -1155, .1, 1000);
  camera.position.z = 500;
  scene.add(new AmbientLight(0xffffff, 2));
  const light = new DirectionalLight(0xe5edff, 3);
  light.position.set(-120, 200, 350); scene.add(light);
  const rig = createWalker(); scene.add(rig.walker);
  addRibbonOccluders(scene);
  const paths = createClimbPaths();
  let elapsed = 0, phase = 0, stride = 0, direction = Math.PI / 2;
  let notified = 0, complete = false, visible = false, paused = false, destroyed = false;
  let raf = 0, previous = 0;

  function dispose() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', schedule);
    canvas.removeEventListener('webglcontextlost', lost);
    const geometries = new Set(), materials = new Set();
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) materials.add(object.material);
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    renderer.dispose(); canvas.remove();
  }
  function failed() { dispose(); onUnavailable(); }
  function lost(event) { event.preventDefault(); failed(); }
  canvas.addEventListener('webglcontextlost', lost);

  function paint(dt = 0) {
    const sample = sampleJourney(elapsed);
    const position = paths[sample.leg].getPointAt(sample.progress);
    const tangent = paths[sample.leg].getTangentAt(sample.progress);
    stride += ((sample.moving && !paused ? 1 : 0) - stride) * Math.min(1, dt * 8);
    phase += dt * 9 * stride;
    let heading = Math.atan2(tangent.x, tangent.z);
    if (!sample.moving) heading = .45;
    let delta = heading - direction;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    direction += delta * Math.min(1, dt * 6);
    if (sample.done) { stride = 0; direction = .45; }
    rig.walker.position.copy(position);
    rig.pose(phase, stride, direction, sample.done);
    renderer.render(scene, camera);
    if (sample.arrived > notified) {
      notified = sample.arrived;
      onArrival(notified);
    }
    if (sample.done && !complete) { complete = true; onComplete(); }
  }
  function frame(now) {
    raf = 0;
    if (destroyed || !visible || document.hidden || paused || complete) return;
    const dt = previous ? Math.min((now - previous) / 1000, .05) : 0;
    previous = now;
    elapsed = Math.min(JOURNEY_SECONDS, elapsed + dt);
    try { paint(dt); } catch { failed(); return; }
    schedule();
  }
  function schedule() {
    if (destroyed) return;
    if (!visible || document.hidden || paused || complete) {
      cancelAnimationFrame(raf); raf = 0; previous = 0; return;
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function resize() {
    const {width, height} = host.getBoundingClientRect();
    if (!width || !height || destroyed) return;
    renderer.setSize(width, height, false);
    // Keep the person proportionate while the SVG uses a stretched viewBox.
    const aspect = (height / 1180) / (width / 440);
    rig.walker.scale.set(1.55 * aspect, 1.55, 1.55);
    try { paint(); } catch { failed(); }
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  document.addEventListener('visibilitychange', schedule);
  resize();
  if (destroyed) return null;
  return {
    setVisible(value) { visible = value; schedule(); },
    setPaused(value) { paused = value; schedule(); },
    replay() {
      elapsed = 0; notified = 0; complete = false; paused = false;
      phase = 0; stride = 0; previous = 0;
      paint(); schedule();
    },
    selectStage(number) {
      elapsed = ARRIVAL_TIMES[number - 1];
      notified = number; complete = false; paused = true;
      stride = 0; previous = 0;
      paint(.2); schedule();
    },
    dispose,
  };
}
