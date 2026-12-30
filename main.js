import { rally } from "./rally.js";
import { sandPile, dress, sample, loadFor } from "./cargo.js";
import { jobCount, mission, stories, finishLine, journey } from "./journey.js";
import {
  excavator,
  simulation,
  order,
  stepTime,
  heights,
  ground,
  drive,
  clamp,
} from "./physics.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import "@fontsource/lilita-one/latin.css";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(36, 1, 0.1, 90);
const pmrem = new T.PMREMGenerator(renderer);
const studio = new RoomEnvironment();
const reflections = pmrem.fromScene(studio, 0.04).texture;
studio.dispose();
pmrem.dispose();
const sun = new T.DirectionalLight(0xffefd9, 2.4);
sun.position.set(6, 11, 5);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -10,
  right: 10,
  top: 10,
  bottom: -10,
});
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.025;
sun.shadow.bias = -0.00025;
scene.add(sun.target);
const sky = new T.HemisphereLight(0xfffaff, 0xffd6bb, 1.75);
scene.add(sun, sky);
const yellow = 0xffb006,
  black = 0x222839,
  steel = 0x677588,
  white = 0xfffcee,
  glass = 0x226186,
  red = 0xf14319,
  sand = 0xdf913e;
const mats = new Map(),
  cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 16, 12),
  tube = new T.CylinderGeometry(1, 1, 1, 24);
function put(p, o, x, y, z) {
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
const group = (p, x = 0, y = 0, z = 0) => put(p, new T.Group(), x, y, z);
function material(c) {
  if (!mats.has(c))
    mats.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        envMap: c === steel || c === glass || c === yellow ? reflections : null,
        envMapIntensity: 0.35,
        roughness:
          c === glass ? 0.11 : c === steel ? 0.25 : c === yellow ? 0.32 : 0.74,
        metalness:
          c === steel ? 0.78 : c === glass ? 0.52 : c === yellow ? 0.24 : 0,
      }),
    );
  return mats.get(c);
}
function mesh(p, g, c, x, y, z) {
  const a = put(p, new T.Mesh(g, material(c)), x, y, z);
  a.castShadow = a.receiveShadow = true;
  return a;
}
function box(p, c, x, y, z, w, h, d, r = 0) {
  const a = mesh(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : cube,
    c,
    x,
    y,
    z,
  );
  if (!r) a.scale.set(w, h, d);
  return a;
}
function oval(p, c, x, y, z, w, h, d) {
  const a = mesh(p, sphere, c, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
function cyl(p, c, x, y, z, r, h, side = false) {
  const a = mesh(p, tube, c, x, y, z);
  a.scale.set(r, h, r);
  if (side) a.rotation.x = Math.PI / 2;
  return a;
}
function bar(p, c, x, y, X, Y, z, w, d = w) {
  const a = box(
    p,
    c,
    (x + X) / 2,
    (y + Y) / 2,
    z,
    Math.hypot(X - x, Y - y),
    w,
    d,
    0.035,
  );
  a.rotation.z = Math.atan2(Y - y, X - x);
  return a;
}
const rigs = [],
  names = ["Ekskavator", "Truk jungkit", "Derek", "Buldoser", "Truk air"];
const buttons = [],
  nav = document.querySelector("nav");
function roll(rig, distance) {
  for (const wheel of rig.wheels)
    wheel.rotation.z = -distance / (rig.tracks.length ? 0.34 : 0.59);
  // Bottom links stay planted while the top run travels forward.
  const half = 3 + Math.PI * 0.46;
  rig.tracks.forEach((shoe, i) => {
    const phase = T.MathUtils.euclideanModulo(
      distance + ((i % 42) * half) / 21,
      2 * half,
    );
    const sign = phase < half ? 1 : -1;
    const d = phase % half;
    const angle = Math.max(0, d - 3) / 0.46;
    shoe.position.x = sign * (Math.min(d, 3) - 1.5 + 0.46 * Math.sin(angle));
    shoe.position.y = 0.53 + sign * 0.46 * Math.cos(angle);
    shoe.rotation.z = -angle;
  });
}

function hydraulic(joint, x, y, pinX, pinY, z, length) {
  const ram = group(joint.parent, x, y, joint.position.z + z);
  cyl(ram, black, 0, length / 2, 0, 0.101, length);
  cyl(ram, steel, 0, length, 0, 0.108, 0.07);
  cyl(ram, black, 0, 0, 0, 0.13, 0.35, true);
  const rod = cyl(ram, steel, 0, 0, 0, 0.058, 1);
  cyl(joint, black, pinX, pinY, z, 0.133, 0.35, true);
  cyl(joint, steel, pinX, pinY, z, 0.079, 0.38, true);
  // Keep both ends pinned as the joint turns.
  return () => {
    const c = Math.cos(joint.rotation.z),
      s = Math.sin(joint.rotation.z);
    const dx = joint.position.x + pinX * c - pinY * s - x;
    const dy = joint.position.y + pinX * s + pinY * c - y;
    ram.rotation.z = Math.atan2(-dx, dy);
    rod.scale.y = Math.hypot(dx, dy) - length;
    rod.position.y = length + rod.scale.y / 2;
  };
}
function poseExcavator(rig, phase) {
  const pose = excavator(phase);
  rig.tool.rotation.z = pose.boom;
  rig.arm.rotation.z = pose.stick;
  rig.scoop.rotation.z = pose.curl - pose.boom - pose.stick;
  for (const move of rig.rams) move();
}
renderer.setSize(192, 192);
camera.position.set(5, 4, 10);
camera.lookAt(0, 1.9, 0);
for (let i = 0; i < 5; i++) {
  const root = group(scene),
    truck = i === 1 || i === 4,
    color = [yellow, red, 0x2591ed, yellow, 0x15bccc][i];
  const base = group(root),
    tool = group(base),
    target = group(scene);
  rigs.push({ root, base, tool, target, wheels: [], tracks: [] });
  box(base, black, 0, 0.87, 0, 3.45, 0.54, 1.66, 0.14);
  for (const s of [-1, 1]) {
    if (!truck) box(base, black, 0, 0.53, s * 0.93, 3.94, 1.06, 0.61, 0.5);
    for (const x of truck ? [-1.28, -0.05, 1.29] : [-1.4, -0.7, 0, 0.7, 1.4]) {
      const r = truck ? 0.59 : 0.34;
      cyl(base, black, x, truck ? r : 0.53, s * 0.99, r, 0.54, true);
      cyl(base, steel, x, truck ? r : 0.53, s * 1.27, r * 0.76, 0.05, true);
      cyl(
        base,
        truck ? white : black,
        x,
        truck ? r : 0.53,
        s * 1.31,
        r * 0.47,
        0.05,
        true,
      );
      const hub = group(base, x, truck ? r : 0.53, s * 1.38);
      hub.name = "wheel";
      rigs[i].wheels.push(hub);
      if (truck) {
        const tread = new T.Group();
        for (let k = 0; k < 18; k++) {
          const a = (k * Math.PI) / 9;
          box(
            tread,
            0x171e29,
            0.59 * Math.cos(a),
            0.59 * Math.sin(a),
            -s * 0.39,
            0.055,
            0.112,
            0.49,
          ).rotation.z = a;
          if (k % 3 === 0)
            cyl(
              tread,
              steel,
              0.21 * Math.cos(a),
              0.21 * Math.sin(a),
              -s * 0.04,
              0.037,
              0.065,
              true,
            );
        }
        batch(tread);
        hub.add(tread);
      }
      cyl(hub, color, 0, 0, 0, r * 0.24, 0.05, true);
      box(hub, white, 0, r * 0.54, 0, 0.06, r * 0.21, 0.04);
    }
    if (!truck)
      for (let j = 0; j < 42; j++)
        rigs[i].tracks.push(
          box(base, 0x383e47, 0, 0, s * 0.94, 0.17, 0.14, 0.7),
        );
  }
  roll(rigs[i], 0);
  box(base, color, 0, 1.43, 0, 3.76, 0.74, 2.1, 0.19);
  const cab = group(base, truck ? 1.19 : -0.25, 1.76, truck ? 0 : 0.42);
  const depth = truck ? 1.96 : 1.15;
  box(cab, black, 0, 0.74, 0, 1.36, 1.61, depth, 0.13);
  box(cab, glass, 0, 0.78, 0, 1.39, 1.32, depth + 0.03, 0.11);
  for (const s of [-1, 1]) {
    box(cab, black, 0.54, 0.76, (s * depth) / 2, 0.11, 1.42, 0.09);
    box(cab, black, -0.37, 0.76, (s * depth) / 2, 0.075, 1.42, 0.09);
    bar(
      cab,
      0x75c1dc,
      -0.22,
      1.32,
      0.32,
      0.86,
      s * (depth / 2 + 0.019),
      0.065,
      0.01,
    );
    box(base, white, 1.88, 1.47, s * 0.74, 0.07, 0.23, 0.39, 0.04);
  }
  // Recessed grille, running lights, grab rail and safety markings.
  for (let k = 0; k < 4; k++)
    box(base, black, 1.888, 1.29 + k * 0.095, 0, 0.04, 0.055, 0.89);
  for (const side of [-1, 1]) {
    box(cab, black, 0.62, 1.22, side * (depth / 2 + 0.14), 0.09, 0.08, 0.34);
    box(
      cab,
      steel,
      0.62,
      1.14,
      side * (depth / 2 + 0.32),
      0.14,
      0.34,
      0.11,
      0.045,
    );
    box(cab, black, -0.19, 0.32, side * (depth / 2 + 0.05), 0.24, 0.05, 0.055);
    box(base, black, -1.14, 1.43, side * 1.054, 1.14, 0.22, 0.024);
    for (let k = 0; k < 5; k++)
      box(
        base,
        yellow,
        -1.55 + k * 0.205,
        1.43,
        side * 1.072,
        0.09,
        0.225,
        0.02,
      ).rotation.z = -0.42;
    box(cab, white, 0.78, 1.6, side * 0.36, 0.07, 0.105, 0.21);
  }
  box(cab, color, 0, 1.59, 0, 1.56, 0.19, depth + 0.2, 0.08);
  cyl(cab, black, -0.32, 1.72, 0.25, 0.18, 0.1);
  cyl(cab, 0xff6810, -0.32, 1.87, 0.25, 0.137, 0.22);
  if (!truck) {
    box(base, color, -1.28, 1.99, 0, 1.18, 0.89, 2.04, 0.15);
    for (let k = 0; k < 5; k++)
      box(base, black, -1.62 + k * 0.145, 2.03, 1.024, 0.074, 0.42, 0.03);
    cyl(base, black, -1.42, 2.62, -0.48, 0.1, 0.77);
  }
  if (i === 0 || i === 2) {
    tool.position.set(0.64, 1.81, -0.44);
    bar(tool, color, 0, 0, 1.46, 2.5, 0, 0.54, 0.54);
    bar(tool, color, 1.35, 2.43, 3.12, 1.91, 0, 0.49, 0.52);
    const arm = group(tool, 3.09, 1.93);
    rigs[i].arm = arm;
    if (i === 0) {
      bar(tool, yellow, 1.39, 2.4, 1.39, 2.76, 0.08, 0.25, 0.27);
      bar(arm, yellow, 0, 0, 0.44, 0.18, 0, 0.37, 0.39);
      bar(arm, yellow, 0.47, 0.43, 0.34, -2.4, 0, 0.4, 0.41);
      const scoop = group(arm, 0.34, -2.35);
      bar(scoop, black, 0, -0.05, 0.38, 0.14, 0.22, 0.22);
      box(scoop, black, 0, -0.36, 0, 0.33, 1.05, 1.21, 0.13).rotation.z = -0.25;
      box(scoop, black, -0.53, -0.82, 0, 1.18, 0.22, 1.24, 0.06);
      for (const s of [-1, 1])
        bar(scoop, black, -0.12, -0.31, -0.82, -0.72, s * 0.56, 0.45, 0.13);
      for (let j = -2; j <= 2; j++)
        box(scoop, steel, -1.17, -0.85, j * 0.26, 0.34, 0.16, 0.16);
      rigs[i].scoop = scoop;
      rigs[i].rams = [
        hydraulic(tool, 1.62, 1.81, 1.34, 2.08, 0.34, 1.38),
        hydraulic(arm, 1.39, 2.76, 0.47, 0.43, 0.23, 1.14),
        hydraulic(scoop, 0.71, 0.07, 0.38, 0.14, 0.23, 1.44),
      ];
      poseExcavator(rigs[i], 0);
    } else {
      bar(tool, black, 0.04, -0.12, 0.64, 1.1, 0.34, 0.17);
      bar(tool, white, 0.64, 1.1, 1.3, 2.18, 0.34, 0.097);
      bar(tool, black, 1.39, 2.76, 2.56, 2.4, 0, 0.17);
      bar(tool, steel, 2.56, 2.4, 3.45, 2.2, 0, 0.11);
      rigs[i].line = cyl(arm, black, 0, -1, 0, 0.04, 2);
      rigs[i].hook = box(arm, yellow, 0, -2, 0, 0.44, 0.4, 0.44);
    }
    for (const [p, x, y] of [
      [arm, 0, 0],
      [tool, 0.05, 0.04],
      [arm, 0.34, i ? 0 : -2.35],
    ]) {
      cyl(p, black, x, y, 0, 0.205, 0.62, true);
      cyl(p, steel, x, y, 0, 0.12, 0.66, true);
    }
  } else if (i === 1) {
    tool.position.set(-2, 1.79, 0);
    box(tool, yellow, 1.18, 0.63, 0, 2.63, 1.31, 2.23, 0.09);
    for (let k = 0; k < 5; k++)
      box(tool, 0xffca25, 0.14 + k * 0.5, 0.65, 1.14, 0.14, 1.23, 0.08);
    const tailgate = group(tool, -0.15, 1.81);
    box(tailgate, yellow, 0, -0.3, 0, 0.09, 0.6, 2.22);
    rigs[i].gate = tailgate;
    for (const side of [-1, 1])
      box(tool, yellow, 1.18, 1.39, side * 1.08, 2.63, 0.22, 0.09);
    box(tool, yellow, 2.56, 1.65, 0, 0.16, 0.84, 2.2, 0.05);
  } else if (i === 3) {
    box(tool, steel, 2.26, 0.75, 0, 0.27, 1.44, 3.18, 0.09);
    box(tool, yellow, 2.12, 0.86, 0, 0.4, 1.41, 3.1, 0.08);
    for (const s of [-1, 1])
      bar(tool, black, 0.45, 0.61, 2.12, 0.71, s * 1.33, 0.23);
  } else {
    cyl(base, white, -0.76, 2.46, 0, 1, 2.42).rotation.z = Math.PI / 2;
    cyl(base, color, -0.76, 2.46, 0, 1.02, 0.46).rotation.z = Math.PI / 2;
    bar(tool, steel, 1.72, 2, 2.24, 2.46, 0, 0.22);
    bar(tool, black, 2.24, 2.46, 2.46, 2.46, 0, 0.19);
  }
  const btn = document.createElement("button");
  btn.ariaLabel = names[i];
  const img = new Image();
  img.alt = "";
  root.position.x = i === 0 ? -1.35 : i === 2 ? -1 : 0;
  camera.zoom = i === 0 ? 0.68 : i === 2 ? 0.86 : 1.17;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  img.src = renderer.domElement.toDataURL();
  btn.append(img);
  nav.append(btn);
  buttons.push(btn);
  root.visible = target.visible = false;
  root.position.x = [-1.5, 1.45, -1.6, -2, -1.65][i];
}
camera.zoom = 1;
scene.fog = new T.FogExp2(0xfff7de, 0.017);
// Tile fine grain on soil and asphalt without downloading texture assets.
function grain(color, repeats, strength) {
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const value = 255 - Math.random() * strength;
    pixels.set([value, value, value, 255], i);
  }
  const texture = new T.DataTexture(pixels, 128, 128);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(repeats, repeats);
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  Object.assign(material(color), {
    map: texture,
    bumpMap: texture,
    bumpScale: 0.065,
  });
}
grain(0xf2b665, 22, 120);
grain(0x87c95d, 26, 135);
grain(0xeac281, 9, 100);
grain(0xefad54, 1, 100);
grain(0xf6b95b, 1, 100);
grain(0xa46939, 6, 135);
for (const water of [0x24bbf5, 0x29bde8, 0x5abde1, 0x249fea])
  Object.assign(material(water), {
    roughness: 0.14,
    metalness: 0.26,
    envMap: reflections,
    envMapIntensity: 0.68,
  });
const land = group(scene);
box(land, 0xf2b665, 0, -0.16, 0, 100, 0.3, 80);
let seed = 17;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let j = 0; j < 19; j++) {
  const x = j * 3 - 27;
  oval(
    land,
    j % 2 ? 0x86c747 : 0x65b557,
    x,
    -1,
    -16 - rand() * 7,
    7,
    2.6 + rand() * 2.5,
    6,
  );
  oval(land, 0x98ce38, x, -0.6, -10, 5, 1.8, 4);
  const tree = group(land, x, 0, -8 - rand() * 4);
  tree.scale.setScalar(0.54 + rand() * 0.48);
  cyl(tree, 0x95512b, 0, 1, 0, 0.22, 2);
  for (let k = 0; k < 3; k++)
    mesh(
      tree,
      new T.ConeGeometry(1.3 - k * 0.25, 2, 10),
      [0x298455, 0x3caa55, 0x71c441][k],
      0,
      1.85 + k * 0.77,
      0,
    );
  for (let k = -2; k < 3; k++)
    oval(
      land,
      white,
      x * 3 + k * 1.3,
      5.2 + Math.sin(j * 3) * 0.8,
      -26,
      1.8,
      1.24 - Math.abs(k) * 0.42,
      1.6,
    );
}
for (let x = -16; x <= 16; x += 2) {
  box(land, 0xae6d36, x, 0.57, -6.8, 0.17, 1.21, 0.19);
  for (const y of [0.45, 0.94]) box(land, 0xe59e54, x, y, -6.67, 2, 0.17, 0.14);
}
for (let k = 0; k < 250; k++) {
  const x = rand() * 26 - 13,
    z = rand() * 15 - 7,
    r = 0.03 + rand() * 0.13;
  oval(
    land,
    k % 3 ? 0xd69951 : 0xffda8b,
    x,
    0,
    z,
    r,
    0.018,
    r * 0.66,
  ).castShadow = false;
}
for (let k = -40; k < 41; k++)
  for (const z of [2.2, 3.65])
    box(
      land,
      0xe4a558,
      k * 0.34,
      0.002,
      z - k * 0.055,
      0.2,
      0.01,
      0.55,
    ).rotation.y = 0.16;
const props = group(scene);
for (const [x, z] of [
  [-5, 1.5],
  [-5.98, 0.7],
  [5.6, 1.1],
  [6.6, -3],
  [-3.9, -4],
  [3.5, -4],
]) {
  box(props, black, x, 0.08, z, 0.76, 0.15, 0.76, 0.05);
  for (let k = 0; k < 3; k++)
    mesh(
      props,
      new T.CylinderGeometry(0.21 - 0.08 * k, 0.29 - 0.08 * k, 0.28, 16),
      k === 1 ? white : red,
      x,
      0.28 + k * 0.28,
      z,
    );
}
for (const x of [-7, 5.6]) {
  for (let k = 0; k < 3; k++) {
    const a = k === 2 ? 0.5 : k;
    cyl(
      props,
      0x868993,
      x + a,
      0.49 + (k === 2 ? 0.86 : 0),
      -4,
      0.49,
      2.3,
      true,
    );
    cyl(
      props,
      0x394250,
      x + a,
      0.49 + (k === 2 ? 0.86 : 0),
      -2.84,
      0.37,
      0.02,
      true,
    );
  }
}
// Batch stationary scenery by material to reduce draw calls on tablets.
function batch(land) {
  land.updateMatrixWorld();
  const batches = new Map();
  land.traverse((obj) => {
    if (!obj.isMesh) return;
    if (!batches.has(obj.material)) batches.set(obj.material, []);
    batches
      .get(obj.material)
      .push(
        (obj.geometry.index
          ? obj.geometry.toNonIndexed()
          : obj.geometry.clone()
        ).applyMatrix4(obj.matrixWorld),
      );
  });
  land.clear();
  for (const [material, parts] of batches) {
    const m = new T.Mesh(mergeGeometries(parts), material);
    m.castShadow = m.receiveShadow = true;
    land.add(m);
  }
}
batch(land);
batch(props);
const rock = new T.DodecahedronGeometry();
for (let j = 0; j < 38; j++)
  mesh(
    rigs[0].target,
    rock,
    [sand, 0xc97933, 0xffb650][j % 3],
    0,
    0,
    0,
  ).scale.setScalar(0.233);
for (let j = 0; j < 24; j++) {
  const stone = mesh(
    rigs[1].target,
    rock,
    [sand, 0xb85c21, 0xffb53b][j % 3],
    0,
    0,
    0,
  );
  stone.scale.setScalar(0.239);
}
for (let j = 0; j < 24; j++)
  mesh(rigs[3].target, rock, steel, 0, 0, 0).scale.setScalar(0.239);
const waterAxis = new T.Vector3(0, 1, 0),
  flow = new T.Vector3();
for (let j = 0; j < 36; j++)
  oval(rigs[4].target, 0x249fea, 0, 0, 0, 0.06, 0.11, 0.06);
const options = {
  music: true,
  record: 0,
  sound: true,
  step: 0,
  started: false,
  piles: [[], [], [], [], []],
  town: stories.map(() => 0),
  colors: [0, 0, 0, 0],
  weather: 0,
};
try {
  const old = JSON.parse(
    localStorage.galigoJourney || localStorage.galigo || "{}",
  );
  if (Number.isInteger(old.record) && old.record >= 0 && old.record <= 36)
    options.record = old.record;
  options.music = old.music !== false;
  options.sound = old.sound !== false;
  if (Number.isInteger(old.step) && old.step >= 0 && old.step <= finishLine) {
    options.step = old.step;
    options.started = !!old.started;
    options.town = stories.map((_, i) => {
      const limit = jobCount(i);
      const progress =
        i < 6 ? Math.max(0, Math.min(limit, old.step - i * 3)) : 0;
      const count = old.town?.[i];
      return Number.isInteger(count) && count <= limit
        ? Math.max(progress, count)
        : progress;
    });
    options.colors = options.colors.map((_, i) =>
      [0, 1, 2, 3].includes(old.colors?.[i]) ? old.colors[i] : 0,
    );
    if ([1, 2].includes(old.weather)) options.weather = old.weather;
    if (Array.isArray(old.piles))
      options.piles = options.piles.map((empty, i) => {
        const pile = old.piles[i];
        return Array.isArray(pile) &&
          pile.length === 24 &&
          pile.every(
            (p) =>
              Array.isArray(p) && p.length === 3 && p.every(Number.isFinite),
          )
          ? pile
          : empty;
      });
  }
} catch {}
const save = () => {
  try {
    localStorage.galigoJourney = JSON.stringify(options);
  } catch {}
};
let stage = journey(options.step),
  outing = null;
const ctx = new (window.AudioContext || window.webkitAudioContext)();
const volume = ctx.createGain();
volume.gain.value = 0.22;
volume.connect(ctx.destination);
const clips = new Map();
let music, frame, timer;
function loadClip(path) {
  if (!clips.has(path)) {
    clips.set(
      path,
      fetch(path)
        .then((response) => {
          if (!response.ok) throw new Error(path + " " + response.status);
          return response.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data))
        .catch((error) => {
          clips.delete(path);
          throw error;
        }),
    );
  }
  return clips.get(path);
}
function syncButtons() {
  for (const b of document.querySelectorAll(".audio")) {
    const enabled = options[b.id];
    const waiting =
      enabled && (ctx.state !== "running" || (b.id === "music" && !music));
    b.ariaPressed = String(enabled && !waiting);
    b.classList.toggle("waiting", waiting);
    const name = b.id === "music" ? "Musik" : "Suara";
    b.ariaLabel = waiting ? "Aktifkan " + name.toLowerCase() : name;
  }
}
async function startMusic() {
  try {
    const buffer = await loadClip("/play.mp3");
    if (music || !options.music || document.hidden || ctx.state !== "running")
      return;
    music = ctx.createBufferSource();
    music.buffer = buffer;
    music.loop = true;
    music.connect(volume);
    music.start();
  } catch (error) {
    music = null;
    console.warn("Music unavailable", error);
  }
  syncButtons();
}
function audio() {
  if (document.hidden) return;
  if (ctx.state !== "running") ctx.resume().catch(syncButtons);
  if (options.music && !music && ctx.state === "running") startMusic();
  if (!options.music && music) {
    music.stop();
    music = null;
  }
  syncButtons();
}
ctx.onstatechange = () => {
  if (ctx.state === "running") audio();
  else syncButtons();
};
// A touch can grant playback permission on release, after pointerdown.
for (const event of ["pointerup", "touchend", "keydown"]) {
  document.addEventListener(
    event,
    (e) => {
      if (
        !e.target.closest?.(".audio") &&
        (ctx.state !== "running" || (options.music && !music))
      )
        audio();
    },
    { capture: true, passive: true },
  );
}
let voice,
  request = 0;
async function say(index) {
  if (!options.sound || document.hidden) return;
  const id = ++request;
  voice?.stop();
  try {
    const buffer = await loadClip("/voice/" + index + ".mp3");
    if (id !== request) return;
    voice = ctx.createBufferSource();
    voice.buffer = buffer;
    voice.connect(ctx.destination);
    volume.gain.value = 0.055;
    voice.onended = () => {
      if (id === request) volume.gain.value = 0.22;
    };
    voice.start();
  } catch (error) {
    volume.gain.value = 0.22;
    console.warn("Voice clip unavailable", error);
  }
}
function stopVoice() {
  request++;
  voice?.stop();
  volume.gain.value = 0.22;
}
function tone(freq, end, len, type = "sine") {
  if (!options.sound || ctx.state !== "running") return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime;
  o.type = type;
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.value = 0.09;
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(t + len);
}
for (const b of document.querySelectorAll(".audio")) {
  b.onclick = () => {
    options[b.id] = b.classList.contains("waiting") || !options[b.id];
    save();
    audio();
    if (!options.sound) {
      stopVoice();
      stopEngine();
    } else if (b.id === "sound") say(2);
  };
}
const output = document.querySelector("output");

const stars = document.querySelector("#stars");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function burst(x, y, n) {
  if (reduced.matches) return;
  for (let i = 0; i < n; i++) {
    const spark = new Image();
    spark.src = "/star.svg";
    spark.alt = "";
    spark.className = "spark";
    spark.style.left = x + "px";
    spark.style.top = y + "px";
    document.body.append(spark);
    const dx = (Math.random() - 0.5) * Math.min(500, innerWidth * 0.65);
    const dy = 50 + Math.random() * innerHeight * 0.19;
    spark.animate(
      [
        { transform: "scale(.3)" },
        {
          transform: "translate(" + dx / 2 + "px,-" + dy + "px) rotate(100deg)",
          offset: 0.45,
        },
        {
          transform: "translate(" + dx + "px,65px) rotate(240deg) scale(.4)",
          opacity: 0,
        },
      ],
      { duration: 700 + Math.random() * 450 },
    ).onfinish = () => spark.remove();
  }
}
const horn = document.querySelector("#horn");
horn.onclick = () => {
  audio();
  tone(330, 290, 0.52, "triangle");
  tone(415, 370, 0.5, "triangle");
  if (!reduced.matches)
    horn.animate(
      [
        { rotate: "0deg" },
        { rotate: "24deg", scale: 1.25 },
        { rotate: "-12deg" },
        { rotate: "0deg" },
      ],
      450,
    );
  burst(horn.offsetWidth, innerHeight * 0.18, 5);
};
function showRating(container, count) {
  const locked = count === null;
  container.setAttribute("role", "img");
  container.ariaLabel = locked ? "Terkunci" : count + " dari 3 bintang";
  container.replaceChildren();
  for (let j = 0; j < (locked ? 1 : 3); j++) {
    const icon = new Image();
    icon.src = locked
      ? "/lock.svg"
      : j < count
        ? "/star.svg"
        : "/star-empty.svg";
    icon.alt = "";
    container.append(icon);
  }
}
showRating(document.querySelector("#unlock strong"), 3);
for (const i of order) nav.append(buttons[i]);
// The yard uses miniature copies so switching jobs never moves the parked fleet.
const yard = group(scene),
  player = group(yard, 0, 0, 0);
const parking = [
  [-5, -3.6],
  [5, -3.6],
  [5.5, 2.1],
  [0, 3.65],
  [-5.5, 2.1],
];
const pads = [],
  fleet = group(yard);
for (const [i, [x, z]] of parking.entries()) {
  const pad = group(yard, x, 0, z);
  pads.push(pad);
  cyl(pad, white, 0, 0.035, 0, 1.93, 0.065);
  cyl(pad, 0xf4ac44, 0, 0.085, 0, 1.8, 0.07);
  const model = rigs[i].root.clone();
  model.visible = true;
  model.position.set(i === 0 || i === 2 ? -0.61 : 0, 0.14, 0);
  model.scale.setScalar(i === 0 || i === 2 ? 0.47 : 0.61);
  model.rotation.y = x > 1 ? 2.72 : 0.38;
  if (x > 1) model.position.x *= -1;
  model.position.add(pad.position);
  fleet.add(model);
  if (i === 2) box(pad, red, -1.15, 0.68, -0.35, 0.5, 0.43, 0.5, 0.04);
}
batch(fleet);
const house = group(yard, 0, 0, -3.8);
box(house, 0xc18646, 0, 0.04, 0, 3.65, 0.09, 2.7, 0.04);
const parts = Array.from({ length: 3 }, () => group(house));
box(parts[0], 0x949da4, 0, 0.16, 0, 3.36, 0.32, 2.43, 0.04);
box(parts[1], 0xffda86, 0, 0.775, 0, 3.1, 1.55, 2.28);
box(parts[1], 0x168ba7, 0, 0.62, 1.155, 0.65, 1.24, 0.09, 0.04);
oval(parts[1], yellow, 0.21, 0.61, 1.23, 0.06, 0.06, 0.06);
for (const side of [-1, 1]) {
  box(parts[1], white, side * 0.94, 0.92, 1.15, 0.84, 0.83, 0.095);
  box(parts[1], glass, side * 0.94, 0.92, 1.21, 0.7, 0.68, 0.03);
  box(parts[1], white, side * 0.94, 0.92, 1.24, 0.045, 0.7, 0.03);
  box(parts[1], white, side * 0.94, 0.92, 1.24, 0.7, 0.045, 0.03);
  box(parts[1], white, side * 1.55, 0.8, 0, 0.06, 0.88, 1.06);
  box(parts[1], glass, side * 1.59, 0.8, 0, 0.04, 0.71, 0.89);
  box(parts[2], red, side * 0.88, 0.4, 0, 1.98, 0.17, 2.84, 0.04).rotation.z =
    -side * 0.42;
}
const gable = new T.Shape();
gable.moveTo(-1.6, 0);
gable.lineTo(0, 0.74);
gable.lineTo(1.6, 0);
mesh(
  parts[2],
  new T.ExtrudeGeometry(gable, { depth: 2.31, bevelEnabled: false }),
  0xffe6ad,
  0,
  0,
  -1.155,
);
box(parts[2], 0xa25139, 1, 0.65, -0.51, 0.39, 0.92, 0.4);
for (let j = 0; j < 3; j++) parts[j].position.y = 0.12 + ground[j];
const bed = group(house);
box(bed, 0x85512d, 0, 0.06, 0, 3.6, 0.12, 2.62);
const gravelBed = group(house);
for (let i = 0; i < 24; i++)
  mesh(gravelBed, rock, steel, 0, 0, 0).scale.setScalar(0.205);
const baseLayer = box(house, steel, 0, 0.105, 0, 3.6, 0.07, 2.62);
const pit = group(house);
for (let j = 0; j < 4; j++)
  box(
    pit,
    white,
    j % 2 ? 1.73 : -1.73,
    0.32,
    j < 2 ? 1.23 : -1.23,
    0.1,
    0.65,
    0.1,
  );
const limbs = [];
for (const s of [-1, 1]) {
  const leg = group(player, s * 0.19, 0.54, 0),
    arm = group(player, s * 0.4, 1, 0);
  limbs.push({ leg, arm, s });
  box(leg, 0x225693, 0, -0.21, 0, 0.29, 0.41, 0.34, 0.08);
  box(leg, black, 0, -0.43, 0.05, 0.32, 0.21, 0.43, 0.08);
  box(arm, yellow, 0, -0.19, 0, 0.24, 0.5, 0.27, 0.1);
  oval(arm, white, 0, -0.43, 0, 0.15, 0.17, 0.16);
}
box(player, 0x1764ad, 0, 0.81, 0, 0.68, 0.68, 0.49, 0.15);
box(player, 0xff7216, 0, 0.94, 0, 0.72, 0.41, 0.52, 0.1);
box(player, white, 0, 0.88, 0, 0.74, 0.096, 0.53);
box(player, 0xffdfae, 0, 1.49, 0, 1, 0.89, 0.92, 0.33);
for (const s of [-1, 1])
  oval(player, black, 0.2 * s, 1.49, 0.45, 0.06, 0.093, 0.034);
mesh(
  player,
  new T.TorusGeometry(0.113, 0.024, 6, 14, Math.PI),
  black,
  0,
  1.37,
  0.46,
).rotation.z = Math.PI;
oval(player, yellow, 0, 1.85, 0, 0.62, 0.45, 0.59);
box(player, 0xffce19, 0, 1.82, 0.08, 1.32, 0.14, 1.29, 0.07);
box(player, 0xffcd29, 0, 2.1, 0, 0.2, 0.44, 1, 0.1);
const marker = mesh(
  yard,
  new T.RingGeometry(0.29, 0.37, 24),
  white,
  0,
  0.03,
  0,
);
marker.rotation.x = -Math.PI / 2;
marker.visible = false;
const mapCamera = new T.PerspectiveCamera(39, 1, 0.1, 90);
const canvas = renderer.domElement;
const $ = (id) => document.getElementById(id);
const reset = $("confirm"),
  win = $("finish"),
  guide = $("guide"),
  fill = $("fill");
const road = group(scene);
box(road, 0xa46939, 0, 0.008, 0, 32, 0.034, 6.8);
for (let x = -15; x <= 15; x += 2) {
  for (const s of [-1, 1]) {
    box(road, white, x, 0.04, s * 3.2, 1.1, 0.02, 0.13);
    if (x % 4 === 1) cyl(road, red, x, 0.34, s * 3.65, 0.13, 0.7);
  }
  for (const s of [-1, 1])
    bar(
      road,
      0xffda6c,
      x,
      0.06,
      x + 0.42,
      0.06,
      s * 0.2,
      0.09,
      0.18,
    ).rotation.y = s * 0.72;
}
for (let i = 0; i < 12; i++)
  box(
    road,
    i % 2 ? white : black,
    11,
    0.055,
    i * 0.54 - 2.97,
    0.47,
    0.03,
    0.54,
  );
batch(road);
const endGate = group(road, 11, 0, -3.7);
cyl(endGate, black, 0, 1.5, 0, 0.065, 3);
for (let j = 0; j < 12; j++)
  box(
    endGate,
    j % 2 === Math.floor(j / 4) % 2 ? white : black,
    (j % 4) * 0.32 + 0.16,
    2.95 - Math.floor(j / 4) * 0.32,
    0,
    0.32,
    0.32,
    0.05,
  );
const routeCargo = group(rigs[1].root);
for (let j = 0; j < 24; j++)
  mesh(
    routeCargo,
    rock,
    steel,
    -1.91 + (j % 6) * 0.44,
    3.34,
    Math.floor(j / 6) * 0.46 - 0.69,
  ).scale.setScalar(0.235);
const groundSand = put(scene, sandPile(12, 5), 0, 0, 0);
const bedSand = put(rigs[1].tool, sandPile(2.61, 2.15), 1.18, 1.31, 0);
bedSand.name = "sand";
const loadedSand = routeCargo.children.map((m) => ({
  x: m.position.x + 0.82,
  z: m.position.z,
}));
bedSand.updateSurface(loadedSand);
routeCargo.visible = false;
dress(gravelBed, "gravel");
const site = group(scene);
const strips = [];
for (let j = 0; j < 4; j++)
  strips.push(box(site, 0xccaf88, 1.64 + j * 0.92, 0.1, 0, 0.91, 0.19, 2.54));
const build = group(scene);
const sections = parts.map((part, j) => {
  const copy = part.clone();
  copy.position.set(2.13, ground[j], -0.44);
  build.add(copy);
  return copy;
});
const hint = mesh(
  yard,
  new T.RingGeometry(1.97, 2.11, 40),
  0x78f535,
  0,
  0.14,
  0,
);
hint.rotation.x = -Math.PI / 2;
const dancers = [];
for (const [i, rig] of rigs.entries()) {
  const puppet = group(scene);
  const model = rig.root.clone();
  model.visible = true;
  model.position.set(0, 0, 0);
  puppet.add(model);
  const truck = i === 1 || i === 4;
  const face = group(puppet, truck ? 1.19 : -0.25, 2.54, 1.07);
  for (const x of [-0.27, 0.27]) {
    oval(face, white, x, 0.16, 0, 0.21, 0.27, 0.11);
    oval(face, black, x + 0.03, 0.14, 0.09, 0.105, 0.15, 0.061);
    oval(face, white, x, 0.2, 0.152, 0.036, 0.045, 0.018);
  }
  mesh(
    face,
    new T.TorusGeometry(0.23, 0.05, 7, 16, Math.PI),
    black,
    0,
    -0.17,
    0.09,
  ).rotation.z = Math.PI;
  batch(puppet);
  puppet.visible = false;
  dancers.push(puppet);
}
let mode,
  rig,
  index,
  sim,
  car,
  walkFrame,
  drag,
  last,
  accumulator = 0,
  control = 0,
  steer = 0,
  assist = false,
  spray = false,
  settle = 0,
  lastHit = 0;
const homes = rigs.map((r) => r.root.position.x);
const mast = group(rigs[2].base);
box(mast, 0x2591ed, 0.64, 2.94, -0.44, 0.52, 2.54, 0.53, 0.09);
box(mast, steel, 0.64, 3.15, -0.13, 0.2, 2.24, 0.1);
const beacon = group(scene);
const tower = Array.from({ length: 3 }, (_, j) =>
  group(beacon, 2.13, ground[j], -0.44),
);
cyl(tower[0], steel, 0, 0.16, 0, 1.18, 0.32);
cyl(tower[1], white, 0, 0.775, 0, 0.83, 1.55);
cyl(tower[1], red, 0, 0.78, 0, 0.85, 0.49);
cyl(tower[2], yellow, 0, 0.35, 0, 0.75, 0.7);
mesh(tower[2], new T.ConeGeometry(1, 0.45, 16), red, 0, 0.76, 0);
for (const side of [-1, 1])
  box(tower[2], black, side * 0.63, 0.32, 0.4, 0.08, 0.65, 0.1);
const littleTower = beacon.clone();
littleTower.position.set(-1.21, 0, 0.25);
littleTower.scale.setScalar(0.57);
const garden = strips.map((strip, j) => {
  const plant = group(site, strip.position.x, 0.2, 0);
  cyl(plant, 0x439942, 0, 0.46, 0, 0.06, 0.96);
  oval(plant, 0x6cca35, 0.14, 0.49, 0, 0.23, 0.1, 0.11);
  oval(plant, 0x6cca35, -0.13, 0.32, 0, 0.2, 0.11, 0.11);
  const top = group(plant, 0, 1, 0);
  for (let k = 0; k < 5; k++)
    oval(
      top,
      0xff6c86,
      0.24 * Math.sin(k * 1.257),
      0.24 * Math.cos(k * 1.257),
      0,
      0.17,
      0.17,
      0.14,
    );
  oval(top, yellow, 0, 0, 0.1, 0.17, 0.17, 0.16);
  const carrot = mesh(
    plant,
    new T.ConeGeometry(0.24, 0.83, 12),
    0xff771b,
    0,
    0.44,
    0,
  );
  carrot.rotation.z = Math.PI;
  const tree = group(plant);
  oval(tree, 0x6ab839, 0, 1, 0, 0.52, 0.65, 0.51);
  for (const x of [-0.26, 0.19])
    oval(tree, red, x, 1 + x, 0.4, 0.15, 0.15, 0.14);
  return { plant, top, carrot, tree };
});
const projects = group(yard, 0, 0.06, -3.8);
projects.add(littleTower);
const tiles = Array.from({ length: 3 }, (_, j) => {
  const x = (j - 1) * 1.2;
  const pond = oval(projects, 0x24bbf5, x, 0, 0, 0.92, 0.085, 1.16);
  const path = box(projects, 0xe59a48, x, 0.09, 1.3, 1.19, 0.14, 0.58);
  const plant = garden[j].plant.clone();
  plant.position.set(x, 0.04, -1.06);
  plant.scale.setScalar(0.9);
  projects.add(plant);
  return { pond, path, plant };
});
const duck = group(projects, 0.75, 0.19, 0);
oval(duck, yellow, 0, 0.16, 0, 0.49, 0.31, 0.31);
oval(duck, yellow, 0.31, 0.5, 0, 0.28, 0.28, 0.28);
oval(duck, black, 0.37, 0.56, 0.24, 0.055, 0.065, 0.05);
oval(duck, red, 0.56, 0.44, 0, 0.21, 0.07, 0.19);
const pondFloor = oval(scene, 0x24bbf5, 3.02, 0.21, 0, 1.42, 0.042, 1.2);
const depot = group(scene);
const sack = group(depot, 0, 0, 0);
for (let j = 0; j < 3; j++) {
  const bale = box(
    sack,
    0xe1b680,
    (j % 2) * 1.18,
    0.26 + Math.floor(j / 2) * 0.51,
    0,
    1.1,
    0.49,
    0.82,
    0.08,
  );
  box(sack, steel, bale.position.x, bale.position.y, 0, 0.15, 0.53, 0.84);
}
sack.position.set(-2.9, 0, -3.4);
const sidePond = oval(depot, 0x24bbf5, -3, 0.01, -3.5, 2.2, 0.07, 1.44);
const smallDuck = duck.clone();
smallDuck.position.set(-3, 0.12, -3.47);
depot.add(smallDuck);
const viewTrees = group(depot);
for (const x of [-4, -2.75, -1.5]) {
  cyl(viewTrees, 0x7b4827, x, 0.62, -3, 0.15, 1.3);
  oval(viewTrees, 0x74b72c, x, 1.59, -3, 0.76, 0.84, 0.7);
}
const roadView = group(scene, 11, 0, -4.85);
const forms = group(scene);
box(forms, 0x95512b, -4.08, 0.45, 0, 0.15, 0.9, 3.2);
const rails = group(scene);
for (const s of [-1, 1])
  box(rails, 0x95512b, 2, 0.35, s * 1.58, 4.2, 0.7, 0.16);
box(rails, 0x95512b, 4.14, 0.34, 0, 0.12, 0.68, 3.3);
const workBase = box(scene, steel, 2.13, 0.018, -0.44, 3.58, 0.05, 2.5);
const crate = group(scene);
box(crate, 0x8d512c, 0, -0.24, 0, 2.16, 0.14, 1.68);
for (const s of [-1, 1]) {
  box(crate, 0xbc7c39, 0, 0, s * 0.8, 2.16, 0.55, 0.09);
  box(crate, 0xbc7c39, s * 1.03, 0, 0, 0.1, 0.55, 1.6);
  box(crate, steel, s * 0.83, 0, 0.86, 0.09, 0.58, 0.04);
}
const bones = group(crate);
for (let i = 0; i < 3; i++) {
  const bone = mesh(bones, rock, white, 0, 0.08, (i - 1) * 0.47);
  bone.rotation.z = Math.PI / 2;
  bone.scale.set(0.47, 0.78, 0.47);
}
dress(bones, "fossil");
const packed = crate.clone();
packed.visible = false;
put(rigs[1].root, packed, -1.34, 3.41, 0);
const gantry = group(scene);
for (const x of [-4.42, 2.7]) cyl(gantry, steel, x, 3, -1.76, 0.14, 6);
box(gantry, yellow, -0.86, 6, -1.76, 7.4, 0.33, 0.42);
const trolley = group(gantry);
box(trolley, black, 0, 5.81, -0.84, 0.48, 0.34, 2.04);
const cable = cyl(trolley, steel, 0, 0, 0, 0.04, 1);
const straps = group(gantry);
for (const s of [-1, 1]) bar(straps, black, 0, 0.91, s * 0.88, 0.2, 0, 0.045);
const exposed = bones.clone();
exposed.position.set(2.1, 0.15, -0.44);
scene.add(exposed);
const liftRam = cyl(rigs[1].root, steel, 0, 0, 1.08, 0.085, 1);
liftRam.visible = false;
const slings = group(scene, 2.13, 0, -0.44);
for (const s of [-1, 1]) bar(slings, black, 0, 0.78, s * 1.28, 0, 0, 0.055);
const bladeTrail = box(scene, sand, 0, 0.038, 0, 1, 0.08, 2.95);
const lessonButton = $("lesson");
const facts = {
  water: ["Air", "Air membasahi jalan agar debu tidak beterbangan.", 61],
  garden: ["Air", "Akar tanaman menyerap air.", 62],
  pond: ["Air", "Air mengalir ke tempat yang lebih rendah.", 63],
  foundation: ["Beton", "Fondasi menopang rumah.", 70],
  wall: ["Dinding", "Dinding membatasi ruangan.", 71],
  roof: ["Atap", "Atap melindungi rumah dari hujan.", 72],
  bridge: ["Jembatan", "Jembatan menghubungkan dua sisi sungai.", 73],
  tower: ["Menara", "Menara menyangga lampu di tempat tinggi.", 74],
};
function showLesson(kind) {
  const data = facts[kind];
  const { name, fact, clip, surface } = data
    ? { name: data[0], fact: data[1], clip: data[2] }
    : sample(kind);
  lessonButton.querySelector("b").textContent = name;
  lessonButton.querySelector("small").textContent = fact;
  lessonButton.style.setProperty(
    "--swatch",
    surface
      ? "url(" + surface.map.image.toDataURL() + ")"
      : index === 2
        ? "linear-gradient(#cbd3dc,#718398)"
        : "linear-gradient(#7ae4ff,#0c86c4)",
  );
  say(clip);
  lessonButton.onclick = () => {
    audio();
    say(clip);
    lessonButton.animate(
      [{ scale: 1 }, { scale: 1.04 }, { scale: 1 }],
      reduced.matches ? 0 : 300,
    );
  };
}
const actionLabel = guide.querySelector("label");
function action(text) {
  const cue =
    mode === "work" || mode === "home"
      ? (sim.crate ? "Derek" : names[index]) + " · " + text
      : text;
  if (actionLabel.textContent === cue && canvas.ariaLabel) return;
  actionLabel.textContent = cue;
  canvas.ariaLabel = cue + ". Ketuk alat berat untuk dibantu.";
}
const jobSign = document.querySelector("#chapter b");
const jobs = [
  "Gali tanah",
  "Tuang kerikil",
  "Pasang fondasi",
  "Ratakan kerikil",
  "Basahi kerikil",
];
const directions = ["left", "up", "down", "right", "sweep"];
const voices = [20, 21, 24, 22, 23];
function speakJob() {
  if (mode === "drive") say(19);
  else if (sim.crate) say(69);
  else if (assist) say([64, 65, 67, 66, 68][index]);
  else if (mode === "work")
    say(
      stage.story !== 5
        ? [51, 52, 54, 53, 23][index]
        : voices[index] + (index === 2 ? stage.part : 0),
    );
}
const hintDelay = 5000;
let gesture, hintTimer, hintFrame, hand;
function makeHand() {
  const view = new T.WebGLRenderer({ alpha: true, antialias: true });
  view.setSize(320, 320, false);
  const el = view.domElement;
  el.id = "hand";
  el.setAttribute("aria-hidden", "true");
  const world = new T.Scene();
  const lens = new T.OrthographicCamera(-2.5, 2.5, 2.5, -2.5, 0.1, 20);
  lens.position.z = 8;
  const light = new T.DirectionalLight(0xfff6e6, 2.5);
  light.position.set(-3, 5, 4);
  world.add(light, new T.HemisphereLight(0xffffff, 0x9ab5ec, 1.65));
  const glove = group(world, 0, 0, 0);
  const white = 0xfffaf1;
  box(glove, white, 0.42, -0.48, 0, 2.22, 1.87, 0.99, 0.48);
  box(glove, white, -0.4, 0.83, 0, 0.63, 2.4, 0.68, 0.31);
  for (let i = 0; i < 3; i++)
    oval(
      glove,
      white,
      0.17 + i * 0.54,
      0.23 - i * 0.14,
      0.06,
      0.34,
      0.62,
      0.43,
    );
  oval(glove, white, -0.8, -0.53, 0, 0.38, 0.94, 0.42).rotation.z = 0.76;
  box(glove, 0x197be8, 0.48, -1.54, 0, 1.95, 0.61, 1.18, 0.29);
  const ring = mesh(
    world,
    new T.TorusGeometry(0.39, 0.07, 8, 32),
    0xffb900,
    -0.4,
    1.77,
    -1,
  );
  return {
    el,
    draw(press) {
      glove.rotation.x = -0.45 * (1 - press);
      ring.scale.setScalar(1 + press * 0.6);
      view.render(world, lens);
    },
  };
}

function machinePoint() {
  const point = new T.Vector3();
  if (mode === "explore") {
    point.copy(pads[order[stage.job]].position);
    point.y = 1;
    return point.project(mapCamera);
  }
  if (mode === "drive") rig.base.localToWorld(point.set(0, 1.4, 0));
  else if (sim.crate) crate.getWorldPosition(point);
  else if (rig.scoop) rig.scoop.localToWorld(point.set(-0.35, -0.65, 0));
  else if (rig.hook) rig.hook.getWorldPosition(point);
  else {
    if (index === 1) point.set(1.4, 0.7, 1);
    if (index === 3) point.set(2.26, 0.8, 0);
    if (index === 4) point.set(2.35, 2.46, 0);
    rig.tool.localToWorld(point);
  }
  return point.project(camera);
}
let needsHint = false;
function dismissHint() {
  needsHint = false;
  resetHint();
}
function resetHint() {
  clearTimeout(hintTimer);
  cancelAnimationFrame(hintFrame);
  hand?.el.remove();
  if (needsHint && !document.hidden)
    hintTimer = setTimeout(showHint, hintDelay);
}
function showHint() {
  if (drag || assist || settle || document.querySelector("dialog[open]"))
    return;
  const point = machinePoint();
  const x = ((1 + point.x) * innerWidth) / 2;
  const y = ((1 - point.y) * innerHeight) / 2;
  const direction = mode === "explore" ? "" : gesture;
  const distance =
    Math.min(innerWidth, innerHeight) * (mode === "drive" ? 0.2 : 0.38);
  const dx = ({ left: -1, right: 1, sweep: 1 }[direction] || 0) * distance;
  const dy = ({ up: -1, down: 1 }[direction] || 0) * distance;
  hand ??= makeHand();
  const { el } = hand;
  document.body.append(el);
  const flip = y + dy + el.offsetWidth > innerHeight;
  el.style.left = x + "px";
  el.style.top = y + "px";
  const start = performance.now();
  function animate(now) {
    const t = reduced.matches ? 0.18 : ((now - start) % 2600) / 2600;
    const press = clamp(Math.min((t - 0.08) * 8, (0.9 - t) * 8));
    const travel =
      direction === "sweep"
        ? 0.5 - 0.5 * Math.cos(2 * Math.PI * clamp((t - 0.18) / 0.62))
        : T.MathUtils.smoothstep(t, 0.2, 0.58);
    el.style.opacity = clamp(Math.min(t, 1 - t) * 10);
    el.style.transform = `translate(${dx * travel}px, ${dy * travel}px) translate(-42%, -14.6%) rotate(${flip ? 180 : -12}deg) scale(${1.08 - press * 0.13})`;
    hand.draw(press);
    if (!reduced.matches) hintFrame = requestAnimationFrame(animate);
  }
  animate(start);
}
for (const event of [
  "pointerdown",
  "pointerup",
  "pointercancel",
  "keydown",
  "click",
  "resize",
  "close",
  "visibilitychange",
])
  window.addEventListener(event, resetHint, true);

function label(arrow, text) {
  const icon = guide.querySelector("svg");
  gesture = arrow;
  const rotation = { left: 180, up: -90, down: 90, right: 0, sweep: 0 };
  icon.style.transform = "rotate(" + rotation[arrow] + "deg)";
  icon
    .querySelector("use")
    .setAttribute(
      "href",
      arrow === "sweep" ? "/controls.svg#sweep" : "/controls.svg#arrow",
    );
  action(text);
  fill.style.width = "0%";
}
function updateSite() {
  const n = stage.job;
  const lesson = stage.story !== 5;
  jobSign.textContent =
    stories[stage.story][0] +
    " · " +
    stories[stage.story][1 + Math.min(stage.stars, 2)];
  projects.visible = lesson && mode === "explore";
  house.visible = !lesson;
  duck.visible = options.town[0] === 3;
  littleTower.visible = options.town[4] === 3;
  tiles.forEach(({ pond, path, plant }, j) => {
    pond.visible = options.town[0] > j;
    path.visible = options.town[1] > j;
    path.scale.y = options.town[2] > j ? 0.14 : 0.27;
    plant.visible = options.town[3] === 3;
    plant.children.slice(-3).forEach((obj, k) => (obj.visible = k === j));
  });
  showRating(stars, stage.stars);
  for (const [j, i] of order.entries()) {
    const b = buttons[i];
    b.disabled = j !== n;
    const won = lesson ? stage.completed.includes(j) : j < n;
    b.classList.toggle("won", won);
    b.ariaPressed = j === n;

    pads[i].children[1].material = material(won ? 0x60ad29 : 0xf4ac44);
    if (j === n) hint.position.set(parking[i][0], 0.15, parking[i][1]);
  }
  hint.visible = n < 5;
  bed.visible = n > 0;
  pit.visible = n < 5;
  gravelBed.visible = n === 2;
  gravelBed.children.forEach((m, j) => {
    const [x, y, z] = options.piles[3][j] || [1, 0.24, 0];
    m.position.set((x - 2.38) * 0.83, y, z * 0.8);
  });
  baseLayer.visible = n >= 3;
  baseLayer.material = material(n >= 4 ? black : steel);
  parts.forEach((p, j) => (p.visible = n === 5 || j < stage.part));
}
let engine;
function startEngine() {
  if (!options.sound || engine) return;
  const node = ctx.createOscillator(),
    gain = ctx.createGain();
  node.type = "triangle";
  node.frequency.value = 54;
  gain.gain.value = 0.0001;
  gain.gain.linearRampToValueAtTime(0.085, ctx.currentTime + 0.16);
  node.connect(gain).connect(ctx.destination);
  node.start();
  engine = { node, gain };
}
function rev(speed) {
  if (engine)
    engine.node.frequency.setTargetAtTime(
      55 + Math.abs(speed) * 13,
      ctx.currentTime,
      0.035,
    );
}
function stopEngine() {
  if (!engine) return;
  engine.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
  engine.node.stop(ctx.currentTime + 0.22);
  engine = null;
}
function release() {
  stopEngine();
  freePointer = null;
  drag = null;
  steer = 0;
  spray = false;
  if (mode === "drive") control = 0;
}
function switchMode(next) {
  cancelAnimationFrame(frame);
  cancelAnimationFrame(walkFrame);
  clearTimeout(timer);
  if (mode === "home") stopVoice();
  release();
  assist = false;
  mode = next;
  needsHint = ["explore", "drive", "work"].includes(next);
  canvas.tabIndex = ["drive", "work", "home"].includes(next) ? 0 : -1;
  canvas.removeAttribute("aria-label");
  resetHint();
  slings.visible =
    groundSand.visible =
    scoopSand.visible =
    bedSand.visible =
    gantry.visible =
    crate.visible =
    exposed.visible =
    bladeTrail.visible =
    receiver.visible =
    passenger.visible =
    crossing.visible =
    fossil.visible =
    surprise.visible =
      false;
  $("paints").hidden = true;
  town.visible = next === "landing";
  play.visible = next === "sandbox";
  land.visible = !town.visible;
  sun.position.set(6, 11, 5);
  sun.target.position.set(0, 0, 0);
  scene.fog.density = town.visible ? 0 : play.visible ? 0.006 : 0.013;
  sun.intensity = 2.4;
  sky.intensity = 1.75;
  sky.color.setHex(0xfffaff);
  document.body.className = next;
  document.body.dataset.step = options.step;
  output.textContent = "";
  yard.visible = next === "explore" || next === "finish";
  fleet.visible = player.visible = next === "explore";
  pads.forEach((p) => (p.visible = next === "explore"));
  marker.visible = false;
  roadView.visible = road.visible = next === "drive";
  depot.visible = forms.visible = rails.visible = workBase.visible = false;
  site.visible =
    build.visible =
    beacon.visible =
    mast.visible =
    pondFloor.visible =
      false;
  props.visible = next === "work" && stage.story === 5;
  dancers.forEach((p) => (p.visible = next === "finish"));
  for (const r of rigs) r.root.visible = r.target.visible = false;
  control = settle = accumulator = 0;
  last = performance.now();
}
function explore() {
  switchMode("explore");
  updateSite();
  if (stage.job === 5) return celebrate();
  player.rotation.y = player.position.y = 0;
  for (const { leg, arm } of limbs) leg.rotation.x = arm.rotation.x = 0;
  renderer.render(scene, mapCamera);
}
function walk(x, z, job) {
  if (mode !== "explore") return;
  clearTimeout(timer);
  output.textContent = "";
  cancelAnimationFrame(walkFrame);
  audio();
  const from = player.position.clone();
  const distance = Math.hypot(x - from.x, z - from.z);
  player.rotation.y = Math.atan2(x - from.x, z - from.z);
  marker.position.set(x, 0.04, z);
  marker.visible = true;
  const begin = performance.now();
  function move(now) {
    const t = clamp((now - begin) / Math.max(250, distance * 220));
    const phase = t * distance * 4;
    player.position.set(
      from.x + (x - from.x) * t,
      0.09 * Math.abs(Math.sin(phase)),
      from.z + (z - from.z) * t,
    );
    for (const { arm, leg, s } of limbs) {
      leg.rotation.x = t === 1 ? 0 : s * 0.61 * Math.sin(phase);
      arm.rotation.x = -leg.rotation.x;
    }
    if (t === 1) {
      marker.visible = false;
      player.position.y = player.rotation.y = 0;
      if (job !== undefined) return depart(job);
    }
    renderer.render(scene, mapCamera);
    if (t < 1) walkFrame = requestAnimationFrame(move);
  }
  walkFrame = requestAnimationFrame(move);
}
function visit(i) {
  if (i !== order[stage.job]) {
    audio();
    say(46 + stage.job);
    const b = buttons[order[stage.job]];
    b.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], 500);
    return;
  }
  dismissHint();
  const [x, z] = parking[i];
  walk(x * 0.69, z + (z < 0 ? 1.74 : -1.8), i);
}
// Independent play uses the same machines and contacts without advancing a story.
const demonstrations = [
  [1, 0],
  [1, 1],
  [1, 2],
  [3, 2],
  [7, 2],
  [8, 0],
  [8, 1],
  [6, 1],
  [0, 2],
  [8, 2],
];
let tour = !reduced.matches,
  paused = false,
  demo = 0;
function machines(n = 0, automatic = !reduced.matches) {
  const pile =
    mode === "home" && demo === 1 && n === 2 && sim.done ? dumpedPile() : [];
  demo = n;
  stage = mission(...demonstrations[demo]);
  index = order[stage.job];
  rig = rigs[index];
  rig.target.position.x = 0;
  rig.tool.rotation.z = 0;
  if (rig.arm) rig.arm.scale.y = 1;
  if (rig.gate) rig.gate.rotation.z = 0;
  work("home", pile);
  paused = false;
  assist = automatic;
  buttons.forEach((button, j) => {
    button.disabled = false;
    button.classList.remove("won");
    button.ariaPressed = String(index === j);
  });
  $("tour").ariaPressed = String(tour);
  $("record").textContent = options.record ? "★ " + options.record : "";
  showPlayback();
}
function showPlayback() {
  const playing = assist && !paused;
  $("playback").textContent = playing ? "Ⅱ" : "▶";
  $("playback").ariaLabel = playing ? "Jeda" : "Putar";
}
$("playback").onclick = () => {
  audio();
  if (assist && !paused) {
    paused = true;
    cancelAnimationFrame(frame);
    stopEngine();
  } else {
    assist = true;
    paused = false;
    resume();
  }
  showPlayback();
};
$("tour").onclick = () => {
  audio();
  tour = !tour;
  $("tour").ariaPressed = String(tour);
  if (tour && (!assist || paused)) $("playback").click();
};
buttons.forEach(
  (b, i) =>
    (b.onclick = () => {
      if (mode !== "home") return visit(i);
      audio();
      tour = false;
      machines(i === index ? demo : order.indexOf(i), true);
      speakJob();
    }),
);
$("city").onclick = () => {
  audio();
  landing();
};
$("sandpit").onclick = () => sandbox(machines);
$("homeTown").onclick = () => machines();

function navigate(e) {
  const ray = new T.Raycaster();
  ray.setFromCamera(
    {
      x: (2 * e.clientX) / innerWidth - 1,
      y: 1 - (2 * e.clientY) / innerHeight,
    },
    mapCamera,
  );
  const point = ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), 0),
    new T.Vector3(),
  );
  if (!point) return;
  const job = parking.findIndex(
    ([x, z]) =>
      Math.hypot(x - point.x, z - point.z) < 2 ||
      ray.ray.intersectsSphere(new T.Sphere(new T.Vector3(x, 1.12, z), 1.35)),
  );
  if (job >= 0) return visit(job);
  walk(
    T.MathUtils.clamp(point.x, -7.3, 7.3),
    T.MathUtils.clamp(point.z, Math.abs(point.x) < 2.1 ? -1.93 : -5.35, 4.45),
  );
}
function depart(i) {
  switchMode("drive");
  index = i;
  rig = rigs[i];
  car = { x: 0, z: 0, speed: 0, heading: 0 };
  rig.root.visible = true;
  rig.target.position.x = 0;
  rig.tool.rotation.z = 0;
  if (i === 2) {
    rig.tool.position.y = 1.81;
    rig.line.position.y = -1;
    rig.line.scale.y = 2;
    rig.hook.position.y = -2;
  }
  if (rig.arm) {
    rig.arm.rotation.z = 0;
    rig.arm.scale.y = 1;
  }
  if (rig.scoop) poseExcavator(rig, 0);
  roadView.clear();
  const destination = stage.story === 5 ? house : plots[stage.story].plot;
  const view = destination.clone();
  view.visible = true;
  view.position.set(0, 0, 0);
  view.scale.setScalar(1.2);
  roadView.add(view);
  chooseFriend();
  packed.visible = stage.story === 8;
  bedSand.visible = i === 1 && stage.story === 1;
  if (bedSand.visible) bedSand.updateSurface(loadedSand);
  routeCargo.visible = i === 1 && !packed.visible && !bedSand.visible;
  if (i === 1) rig.gate.rotation.z = 0;
  liftRam.visible = false;
  if (routeCargo.visible) dress(routeCargo, loadFor(stage.story, i));
  label("right", "Geser dan tahan");
  speakJob();
  frame = requestAnimationFrame(loop);
}
function impact(speed) {
  if (performance.now() - lastHit < 110) return;
  lastHit = performance.now();
  tone(90 + speed * 18, 42, 0.12, "triangle");
}
function work(next = "work", pile = options.piles[stage.pile]) {
  switchMode(next);
  rig.root.visible = rig.target.visible = true;
  rig.root.position.set(homes[index], 0, 0);
  rig.root.rotation.y = 0;
  routeCargo.visible = packed.visible = false;
  const kind = loadFor(stage.story, index);
  groundSand.visible = kind === "sand" && index !== 4;
  bedSand.visible = index === 1 && groundSand.visible;
  const isCrate = index === 1 && stage.story === 8;
  crate.visible = gantry.visible = isCrate;
  liftRam.visible = index === 1 && !isCrate;
  if (isCrate) rig.target.visible = false;
  if (index === 3 && stage.story !== 6) {
    bladeTrail.visible = true;
    bladeTrail.scale.x = 0.001;
    bladeTrail.material = sample(kind).surface;
  }
  if (next === "work")
    showLesson(
      index === 4
        ? stage.story === 3
          ? "garden"
          : [0, 6].includes(stage.story)
            ? "pond"
            : "water"
        : index === 2 && stage.story !== 8
          ? stage.story === 4
            ? "tower"
            : stage.story === 7
              ? "bridge"
              : ["foundation", "wall", "roof"][stage.part]
          : kind,
    );
  chooseFriend();
  passenger.scale.setScalar(0.85);
  passenger.position.set(index === 1 ? 4.5 : -4.1, 0, -3.5);
  passenger.rotation.z = 0;
  receiver.visible = index === 0 && stage.story === 1;
  if (receiver.visible) bedSand.updateSurface(loadedSand);
  crossing.visible = index === 2 && stage.story === 7;
  fossil.visible = index === 2 && stage.story === 8;
  gem.visible = stage.story === 0;
  chest.visible = !gem.visible;
  depot.visible = true;
  sidePond.visible = smallDuck.visible = stage.story === 0 || stage.story === 4;
  viewTrees.visible = stage.story === 3;
  sack.visible = stage.story === 1 || stage.story === 2 || stage.story === 5;
  forms.visible = index === 1 && !isCrate;
  rails.visible = index === 3;
  workBase.visible = index === 2 && !crossing.visible;
  site.visible = index === 4;
  mast.visible = index === 2;
  pondFloor.visible = index === 4 && [0, 6].includes(stage.story);
  build.visible = index === 2 && stage.story === 5;
  beacon.visible = index === 2 && stage.story === 4;
  tower.forEach((p, j) => {
    p.visible = j <= stage.part;
    p.position.y = ground[j];
  });
  garden.forEach(({ plant, top, carrot, tree }, j) => {
    plant.visible = stage.story === 3;
    top.visible = j % 3 === 0;
    carrot.visible = j === 1;
    tree.visible = j === 2;
  });
  if (index === 0 || (index === 1 && !isCrate) || index === 3) {
    dress(rig.target, kind);
    if (index === 3)
      rig.target.children.forEach((m) => m.scale.setScalar(0.239));
  }
  sections.forEach((p, j) => {
    p.visible = j <= stage.part;
    p.position.y = ground[j];
  });
  sim = simulation(index, impact, stage.part, pile, receiver.visible, kind);
  label(
    directions[index],
    stage.story !== 5
      ? stories[stage.story][1 + stage.part]
      : index === 2
        ? ["Fondasi", "Dinding", "Atap"][stage.part]
        : jobs[index],
  );

  frame = requestAnimationFrame(loop);
}
function paintWork() {
  const { root, target, tool } = rig;
  const u = sim.position;
  if (index !== 2)
    sim.bodies.forEach((b, j) => {
      const obj = target.children[j];
      obj.visible = b.position.y > 0;
      if (index === 3 && bladeTrail.visible) {
        // Leave a graded layer behind the cutting edge as the loose pile shrinks.
        obj.scale.setScalar(
          0.239 * Math.cbrt(1 - (0.85 * bladeTrail.scale.x) / 2.55),
        );
      }
      obj.position.copy(b.position);
      if (index === 4 && obj.visible) {
        // Stretch each drop along its flight and flatten it on the wet ground.
        if (b.position.y < 0.34) {
          obj.quaternion.identity();
          obj.scale.set(0.16, 0.025, 0.16);
        } else {
          flow.copy(b.velocity);
          obj.scale.set(0.066, 0.04 + flow.length() * 0.022, 0.066);
          obj.quaternion.setFromUnitVectors(waterAxis, flow.normalize());
        }
      } else obj.quaternion.copy(b.quaternion);
    });
  if (groundSand.visible) {
    const bed = [],
      floor = [];
    const angle = u * 1.04,
      c = Math.cos(angle),
      s = Math.sin(angle);
    for (const [j, b] of sim.bodies.entries()) {
      const { x, y, z } = b.position;
      if (y < 0.67) floor.push(b.position);
      else if (
        bedSand.visible &&
        (x + 0.55) * c + (y - 1.79) * s > -0.18 &&
        y > 2.83
      )
        bed.push({ x: (x + 0.55) * c + (y - 1.79) * s - 1.18, z });
      else continue;
      target.children[j].visible = false;
    }
    groundSand.updateSurface(floor);
    if (bedSand.visible) bedSand.updateSurface(bed);
  }
  if (index === 0) {
    surprise.visible = !receiver.visible && u > 0.59;
    surprise.scale.setScalar(clamp((u - 0.59) * 6));
    if (stage.story === 8) {
      surprise.visible = false;
      exposed.visible = u > 0.52;
    }
    action(u < 0.4 ? "Keruk" : u < 0.78 ? "Angkat" : "Tuang");
    const returning =
      mode === "home" ? T.MathUtils.smoothstep(settle, 0.42, 1.6) : 0;
    poseExcavator(rig, 0.78 * u + 0.22 * returning);
    if (receiver.visible) {
      const travel =
        1.3 *
        (1 -
          T.MathUtils.smoothstep(u, 0.56, 0.83) +
          T.MathUtils.smoothstep(settle, 0.18, 1.24));
      receiver.position.x = 4.75 + travel;
      for (const wheel of receivingWheels)
        wheel.rotation.z = -travel / (0.59 * receiver.scale.x);
      let loaded = 0;
      for (const [j, grain] of sim.cargo.entries()) {
        if (j < sim.released && grain.position.y !== 2) continue;
        target.children[sim.bodies.indexOf(grain)].visible = false;
        if (j < sim.released) loaded++;
      }
      scoopSand.visible = sim.cargo.length > sim.released;
      scoopSand.scale.y = (sim.cargo.length - sim.released) / 6;
      receivedSand.visible = loaded > 0;
      receivedSand.scale.y = loaded / 6;
    }
  } else if (sim.crate) {
    crate.position.copy(sim.crate);
    straps.position.copy(sim.crate);
    trolley.position.x = sim.crate.x;
    cable.scale.y = 5.8 - sim.crate.y - 0.91;
    cable.position.y = 5.8 - cable.scale.y / 2;
    action(
      u < 0.25 ? "Angkat peti" : u < 0.65 ? "Pindahkan peti" : "Turunkan peti",
    );
  } else if (index === 1) {
    const tilt = (tool.rotation.z = u * 1.04);
    rig.gate.rotation.z = -tilt - clamp(u / 0.15) * 0.41;
    const dx = 1.75 * Math.cos(tilt) - 0.56,
      dy = 1.75 * Math.sin(tilt) + 0.45;
    liftRam.position.set(-1.44 + dx / 2, 1.34 + dy / 2, 1.08);
    liftRam.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    liftRam.scale.y = Math.hypot(dx, dy);
    if (sim.returning && !actionLabel.textContent.endsWith("Turunkan bak"))
      label("down", "Turunkan bak");
  } else if (index === 3) {
    bladeTrail.scale.x = Math.max(bladeTrail.scale.x, u * 2.55);
    bladeTrail.position.x = 0.26 + bladeTrail.scale.x / 2;
    root.position.x = -2 + u * 2.55;
    roll(rig, u * 2.55);
  } else if (index === 4) {
    pondFloor.scale.x = 2.15 * sim.progress;
    garden.forEach(({ plant }, j) =>
      plant.scale.setScalar(0.08 + (0.92 * sim.wet[j]) / 5),
    );
    const groundSample = sample(
      pondFloor.visible ? "soil" : loadFor(stage.story, index),
    );
    strips.forEach(
      (p, j) =>
        (p.material = sim.wet[j] ? groundSample.wet : groundSample.surface),
    );
  } else {
    const part = stage.part;
    const y = sim.bodies[0].position.y - heights[part] / 2;
    if (stage.story === 4) beacon.position.y = y - ground[part];
    else if (crossing.visible) {
      bridge.position.y = y - ground[part] + 0.11;
    } else if (fossil.visible) skull.position.y = y - ground[part];
    else sections[part].position.y = y;
    tool.position.y = 4.07;
    const loadTop = crossing.visible
      ? bridge.position.y + 0.91
      : y + heights[part];
    slings.visible = build.visible && !settle;
    slings.position.y = loadTop - (part === 2 ? 0.58 : 0);
    const hook = build.visible ? slings.position.y + 0.78 : loadTop;
    const length = 6 - hook - 0.2 - Math.min(settle, 0.6);
    rig.line.position.y = -length / 2;
    rig.line.scale.y = length;
    rig.hook.position.y = -length;
    if (fossil.visible && settle > 0.32) {
      fossil.visible = false;
      passenger.position.set(2.13, 0.1, -0.44);
      passenger.scale.setScalar(1.35);
      burst(innerWidth * 0.65, innerHeight * 0.49, 12);
    }
  }
  if (!reduced.matches) {
    passenger.rotation.z = (settle ? 0.26 : 0.08) * Math.sin(last * 0.009);
    passenger.position.y = settle ? Math.abs(Math.sin(settle * 9)) * 0.58 : 0;
  }
  if (crossing.visible && settle > 0)
    passenger.position.set(0.28 + settle * 3, 0.33, 0.06);
  if (stage.story === 6 && index === 3 && settle > 0)
    passenger.position.set(
      -3.8 + settle * 4.2,
      0.1 + Math.abs(Math.sin(u * 12)) * 0.28,
      1.97,
    );
  if (stage.story === 8 && index === 2 && !fossil.visible) {
    passenger.position.y = 0.1 + Math.abs(Math.sin(settle * 6)) * 0.48;
    passenger.rotation.y = Math.sin(settle * 6) * 0.55;
  } else passenger.rotation.y = 0;
  const overhead = index === 2 || sim.crate;
  // Leave room for both rows of controls on small phones.
  const room =
    mode === "home"
      ? Math.max(camera.aspect <= 1 ? 1.48 : 1.14, 0.72 + 210 / innerHeight)
      : 1;
  const distance = Math.max(
    room * (overhead ? 1.42 : 1),
    (receiver.visible ? 1.36 : 1.14) / camera.aspect,
  );
  scene.fog.density = Math.min(0.013, 0.016 / distance);
  const focus = mode === "home" ? (index < 2 ? 1.85 : 1.26) : 1.68;
  camera.position.set(3.6, 5.8, 13).multiplyScalar(distance);
  camera.lookAt(receiver.visible ? 1.4 : 0, overhead ? 2.62 : focus, 0);
  fill.style.width = 100 * clamp(sim.progress) + "%";
}
function paintDrive() {
  rev(car.speed);
  const x = car.x - 11;
  sun.position.x = x + 6;
  sun.target.position.x = x;
  rig.root.position.set(x, 0.045, car.z);
  passenger.scale.setScalar(0.27);
  passenger.position.set(
    x + (index === 1 || index === 4 ? 1.19 : -0.25),
    2.25,
    car.z + (index === 1 || index === 4 ? 1.08 : 1.06),
  );
  passenger.rotation.z = reduced.matches ? 0 : 0.13 * Math.sin(x * 2);
  if (!reduced.matches)
    for (const model of friends) {
      const paw = model.getObjectByName("paw");
      if (paw) paw.rotation.z = 0.63 + 0.54 * Math.sin(x * 2);
    }
  rig.root.rotation.y = -car.heading;
  roll(rig, car.x);
  const scale = Math.max(1, 1.25 / camera.aspect);
  camera.position.set(x + 5 * scale, 6 * scale, 14 * scale + car.z * 0.38);
  camera.lookAt(x + 1.6, 1.42, car.z * 0.38);
  fill.style.width = (100 * car.x) / 22 + "%";
}
function dumpedPile() {
  return sim.bodies.map((b) => [
    4.65 + b.position.x,
    b.position.y,
    T.MathUtils.clamp(b.position.z, -1.28, 1.28),
  ]);
}
function complete() {
  if (index === 1 && stage.pile !== null)
    options.piles[stage.pile] = dumpedPile();
  const previous = stage;
  const story = previous.story;
  const count = outing === null ? options.step - story * 3 + 1 : outing + 1;
  options.town[story] = Math.max(options.town[story], count);
  if (outing !== null && count === jobCount(story)) {
    save();
    landing();
    confetti();
    say(5);
    return;
  }
  if (outing === null) stage = journey(++options.step);
  else {
    outing = count;
    stage = mission(story, count);
  }
  save();
  burst(innerWidth * 0.5, innerHeight * 0.45, 14);
  if (stage.story === 5 && stage.job === 4 && previous.job === 4) return work();
  explore();
  if (stage.job === 5) return;
  if (previous.story !== stage.story) {
    say(stage.story === 5 ? 45 : 44);
    $("unlocked").textContent = stories[stage.story][0];
    $("unlock").showModal();
    confetti();
  } else {
    const earned = previous.stars < stage.stars;
    say(earned ? [4, 1, 3, 2][options.step % 4] : 28);
    output.textContent = earned ? "Keren!" : "Hebat!";
    timer = setTimeout(() => {
      output.textContent = "";
      if (mode === "explore") promptStory();
    }, 2450);
  }
}
function loop(now) {
  if (reset.open || document.hidden || (mode === "home" && paused)) return;
  const dt = Math.min(0.12, Math.max(0, (now - last) / 1000));
  last = now;
  accumulator += dt;
  while (accumulator >= stepTime) {
    accumulator -= stepTime;
    if (mode === "drive") drive(car, assist ? 1 : control, steer);
    else {
      if (assist && index === 4) {
        const dry = sim.wet.findIndex((value) => value < 5);
        control = [0.07, 0.36, 0.66, 0.95][dry] ?? 1;
      }
      sim.step(
        assist && index !== 4 ? 1 : control,
        spray || (assist && index === 4),
      );
      if (sim.done && !settle) {
        tone(540, 980, 0.13);
        setTimeout(() => tone(680, 1080, 0.14), 145);
      }
      if (sim.done || settle > 0) settle += stepTime;
    }
  }
  if (mode === "drive") {
    paintDrive();
    if (car.x >= 21.98) return work();
  } else {
    paintWork();
    if (mode === "home") {
      if (assist && !settle && ctx.state === "running") {
        startEngine();
        rev(1.2 + 2.4 * Math.sin(Math.PI * sim.position));
      } else if (settle) stopEngine();
      if (settle > 1.65) {
        const next = tour ? (demo + 1) % demonstrations.length : demo;
        return machines(next, assist);
      }
    } else if (
      settle >
      (index === 2 && stage.story === 8 ? 1.9 : crossing.visible ? 1.2 : 0.65)
    )
      return complete();
  }
  renderer.render(scene, camera);
  frame = requestAnimationFrame(loop);
}
function pointerDown(e) {
  if (mode === "rally") return;
  if (!e.isPrimary || reset.open || win.open) return;
  audio();
  if (mode === "sandbox") {
    freePointer = e.pointerId;
    e.currentTarget.setPointerCapture(freePointer);
    lastCell = null;
    return sculpt(e);
  }
  if (mode === "explore") return navigate(e);
  if (mode === "finish") return win.showModal();
  if (mode === "landing") return;
  const pointer = new T.Vector2(
    (2 * e.clientX) / innerWidth - 1,
    1 - (2 * e.clientY) / innerHeight,
  );
  const point = machinePoint();
  const ray = new T.Raycaster();
  ray.setFromCamera(pointer, camera);
  // Give small tools like the hook and nozzle a toddler-sized touch area.
  if (
    Math.hypot(
      e.clientX - ((1 + point.x) * innerWidth) / 2,
      e.clientY - ((1 - point.y) * innerHeight) / 2,
    ) > 36 &&
    !ray.intersectObject(rig.root).length
  )
    return;
  dismissHint();
  e.currentTarget.setPointerCapture(e.pointerId);
  if (mode === "home") {
    control = sim.position;
    tour = false;
    $("tour").ariaPressed = "false";
    if (paused) {
      paused = false;
      resume();
    }
  }
  assist = false;
  if (mode === "home") showPlayback();
  drag = { x: e.clientX, y: e.clientY, origin: control, moved: false };
}
function pointerMove(e) {
  if (mode === "sandbox" && freePointer === e.pointerId) return sculpt(e);
  if (!drag || !e.isPrimary || settle > 0) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  const unit = Math.min(innerWidth, innerHeight);
  if (!drag.moved && Math.hypot(dx, dy) < 8) return;
  if (!drag.moved) {
    startEngine();
  }
  drag.moved = true;
  if (mode === "drive") {
    control = T.MathUtils.clamp(dx / (unit * 0.18), -1, 1);
    steer = T.MathUtils.clamp(dy / (unit * 0.23), -1, 1);
  } else {
    const movement = [-dx, -dy, dy, dx, dx][index];
    control = clamp(drag.origin + movement / (unit * 0.37));
    spray = index === 4;
  }
}
canvas.onkeydown = (e) => {
  if (!["drive", "work", "home"].includes(mode)) return;
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  if (mode === "home") return $("playback").click();
  dismissHint();
  audio();
  assist = true;
  speakJob();
};
// A released pointer stops the engine. Gravity continues on the physics clock.
canvas.onpointerdown = pointerDown;
canvas.onpointermove = pointerMove;
canvas.onpointerup = (e) => {
  if (!e.isPrimary || mode === "rally") return;
  if (drag && !drag.moved) {
    assist = true;
    if (mode === "home") showPlayback();
    speakJob();
  }
  release();
};
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (e.isPrimary && mode !== "rally") release();
};
$("back").onclick = () => {
  if (mode === "sandbox") return sandboxBack();
  audio();
  explore();
  promptStory();
};
function resume() {
  if (document.hidden || reset.open) return;
  audio();
  last = performance.now();
  cancelAnimationFrame(frame);
  if (["drive", "work", "home"].includes(mode))
    frame = requestAnimationFrame(loop);
  else if (mode === "finish") dance(last);
  else if (mode === "landing") paintLanding();
  else if (mode === "sandbox") frame = requestAnimationFrame(freeFrame);
}
$("reset").onclick = () => {
  release();
  stopVoice();
  cancelAnimationFrame(walkFrame);
  cancelAnimationFrame(frame);
  reset.showModal();
};
$("cancel").onclick = () => reset.close();
reset.onclose = resume;
function restart() {
  if (win.open) win.close();
  if (reset.open) reset.close();
  document.querySelectorAll(".confetti,.spark").forEach((el) => el.remove());
  audio();
  options.step = 0;
  stage = journey(0);
  options.started = true;
  options.piles = options.piles.map(() => []);
  options.town.fill(0);
  outing = null;
  save();
  player.position.set(0, 0, 0);
  explore();
  say(29);
}
$("restart").onclick = $("newGame").onclick = restart;
$("view").onclick = () => win.close();
$("visitTown").onclick = () => {
  win.close();
  landing();
};
function confetti() {
  if (reduced.matches) return;
  for (let j = 0; j < 95; j++) {
    const paper = document.createElement("i");
    paper.className = "confetti";
    paper.style.left = Math.random() * 100 + "%";
    paper.style.background = [
      "#ff315d",
      "#ffdc22",
      "#25aeff",
      "#8af33c",
      "#b265ff",
    ][j % 5];
    document.body.append(paper);
    paper.animate(
      [
        { transform: "rotate(0)" },
        {
          transform:
            "translate(" +
            (Math.random() - 0.5) * 28 +
            "vw,110vh) rotate(720deg) rotateX(500deg)",
        },
      ],
      { duration: 2300 + Math.random() * 2200, delay: Math.random() * 1550 },
    ).onfinish = () => paper.remove();
  }
}
function dance(now) {
  if (mode !== "finish") return;
  const scale = Math.max(1, 1.32 / camera.aspect);
  camera.position.set(0, 7.6 * scale, 12.75 * scale - 2);
  camera.lookAt(0, 0.74, -2);
  dancers.forEach((p, j) => {
    const t = reduced.matches ? 0 : now * 0.006 + j * 1.8;
    const side = j % 2 ? 1 : -1;
    const row = Math.floor(j / 2);
    p.scale.setScalar(0.38);
    p.rotation.y = side < 0 ? 0.12 : -0.13;
    p.rotation.z = 0.106 * Math.sin(t);
    p.position.set(
      side * (4.22 - row * 0.53),
      0.18 + 0.38 * Math.abs(Math.sin(t)),
      row * (side === 1 ? 3.88 : 2.65) - 3.1,
    );
  });
  renderer.render(scene, camera);
  if (!reduced.matches) frame = requestAnimationFrame(dance);
}
function celebrate() {
  switchMode("finish");
  dance(performance.now());
  win.showModal();
  confetti();
  say(5);
}
// Town plots and the work scenes share models and paint materials.
function animal(kind) {
  const pet = new T.Group();
  const elephant = kind === 7,
    dino = kind === 8;
  const fur = elephant ? 0x869aca : dino ? 0x58ba65 : white;
  oval(pet, fur, -0.22, 0.61, 0, 0.79, 0.57, 0.54);
  for (const s of [-1, 1]) {
    for (const x of [-0.6, 0.28])
      oval(pet, fur, x, 0.26, s * 0.29, 0.22, 0.3, 0.21);
    if (!dino) {
      const ear = oval(
        pet,
        fur,
        0.24,
        elephant ? 1.08 : 1.68,
        s * 0.39,
        elephant ? 0.43 : 0.18,
        0.58,
        0.21,
      );
      ear.rotation.x = s * 0.24;
      oval(
        pet,
        0xffa6ad,
        0.32,
        ear.position.y,
        s * 0.49,
        elephant ? 0.31 : 0.1,
        0.39,
        0.14,
      );
    }
  }
  const h = dino ? 1.65 : 1.04;
  if (dino) {
    oval(pet, fur, 0.26, 1.03, 0, 0.35, 0.76, 0.36);
    oval(pet, fur, -1, 0.61, 0, 0.66, 0.24, 0.24).rotation.z = -0.28;
    for (let i = 0; i < 4; i++)
      oval(
        pet,
        0xff9525,
        -0.85 + i * 0.28,
        1.08 + i * 0.06,
        0,
        0.13,
        0.24,
        0.12,
      );
  }
  oval(pet, fur, 0.53, h, 0, 0.59, 0.55, 0.55);
  for (const s of [-1, 1]) {
    oval(pet, black, 0.94, h + 0.13, s * 0.32, 0.1, 0.12, 0.09);
    oval(pet, white, 0.99, h + 0.18, s * 0.35, 0.04, 0.04, 0.04);
  }
  if (elephant) {
    oval(pet, fur, 1.08, 0.75, 0, 0.18, 0.47, 0.17);
    oval(pet, fur, 1.22, 0.4, 0, 0.27, 0.15, 0.17);
  } else
    oval(pet, dino ? 0x96d94a : 0xff859b, 1.07, h - 0.09, 0, 0.16, 0.12, 0.16);
  batch(pet);
  const paw = group(pet, 0.34, 0.81, 0.44);
  oval(paw, fur, 0.2, 0, 0.17, 0.32, 0.15, 0.17);
  paw.name = "paw";
  pet.rotation.y = -0.74;
  return pet;
}
const bunny = animal(6),
  elephant = animal(7),
  dino = animal(8);
const bridge = new T.Group();
for (let i = -4; i <= 4; i++)
  box(
    bridge,
    i % 2 ? 0xbe6236 : 0xe5954d,
    i * 0.38,
    0.1,
    0,
    0.36,
    0.2,
    1.65,
    0.04,
  );
for (const s of [-1, 1]) {
  for (const x of [-1.52, 0, 1.52])
    cyl(bridge, white, x, 0.39, s * 0.78, 0.08, 0.79);
  box(bridge, red, 0, 0.77, s * 0.78, 3.39, 0.13, 0.14, 0.05);
}
const town = group(scene);
const townCamera = new T.OrthographicCamera(-9, 9, 9, -9, 0.1, 90);
townCamera.position.set(0, 20, 15);
townCamera.lookAt(0, 0, 0);
box(town, 0x87c95d, 0, -0.18, 0, 90, 0.35, 90);
const lanes = group(town);
for (const s of [-1, 1]) {
  box(lanes, 0xeac281, s * 0.153, 0, 0, 0.047, 0.02, 1.6);
  box(lanes, 0xeac281, 0, 0, s * 0.1375, 1.5, 0.023, 0.058);
}
const plots = stories.map((_, i) => {
  const plot = group(town);
  oval(plot, 0xa5db61, 0, 0, 0, 2.43, 0.12, 1.77);
  const result = group(plot, 0, 0.12);
  const friend = group(plot, 0, 0.12);
  const waiting = group(plot, 0, 0.12);
  const woods = group(plot);
  for (const s of [-1, 1]) {
    const tree = group(woods, s * 1.78, 0, -0.55);
    cyl(tree, 0x965432, 0, 0.48, 0, 0.13, 0.92);
    oval(tree, s === 1 ? 0x399654 : 0x59ac35, 0, 1.12, 0, 0.52, 0.72, 0.5);
    for (let k = 0; k < 4; k++)
      oval(
        woods,
        k % 2 ? white : yellow,
        s * (1.35 + rand() * 0.6),
        0.13,
        rand(),
        0.09,
        0.08,
        0.09,
      );
  }
  batch(woods);
  if (i === 0 || i === 7) {
    oval(plot, 0xffd084, 0, 0.11, 0, 1.86, 0.09, 1.39);
    oval(i ? plot : result, 0x29bde8, 0, 0.17, 0, 1.62, 0.095, 1.2);
  }
  if (i === 0) put(friend, duck.clone(), 0, 0.18, 0).scale.setScalar(1.7);
  if (i === 1 || i === 2) {
    box(plot, 0xcb914a, 0, 0.11, 0, 3.8, 0.13, 1.39);
    box(result, steel, 0, 0.08, 0, 3.8, 0.15, 1.42);
    for (let j = -2; j <= 2; j++)
      box(result, white, j * 0.75, 0.16, 0, 0.46, 0.03, 0.08);
    const model = rigs[i === 1 ? 1 : 3].root.clone();

    model.visible = true;
    put(friend, model, 0, 0.15, 0).scale.setScalar(0.54);
    model.rotation.y = -0.36;
  }
  if (i === 3)
    for (const [j, tile] of tiles.entries()) {
      put(friend, tile.plant.clone(), j - 1, 0, 0).scale.setScalar(0.86);
      box(result, 0x915534, j - 1, 0, 0, 0.94, 0.25, 1.9, 0.1);
    }
  if (i === 4) {
    put(friend, beacon.clone(), -1.81, 0, 0.37).scale.setScalar(0.85);
    cyl(result, steel, 0, 0.09, 0, 1.53, 0.17);
  }
  if (i === 5) {
    for (const part of parts) friend.add(part.clone());
    friend.rotation.y = -0.4;
    friend.scale.setScalar(0.83);
    box(result, 0xbd8a51, 0, 0, 0, 3.95, 0.2, 2.67);
  }
  if (i >= 6) friend.add([bunny, elephant, dino][i - 6].clone());
  if (i === 7) result.add(bridge.clone());
  if (i === 6 || i === 8)
    for (let j = 0; j < 5; j++)
      mesh(
        waiting,
        rock,
        i === 6 ? steel : sand,
        j * 0.52 - 1,
        0.22,
        0.61,
      ).scale.setScalar(0.42);
  if (i === 6 || i === 8) dress(waiting, loadFor(i, 0));
  return { plot, result, friend, waiting };
});
const lamps = group(town);
for (const x of [-1, 1])
  for (const z of [-1, 1]) {
    const pole = group(lamps, x * 0.185, 0, z * 0.174);
    cyl(pole, 0x405165, 0, 0.6, 0, 0.065, 1.2);
    const bulb = oval(pole, 0xffedab, 0, 1.25, 0, 0.2, 0.25, 0.2);
    bulb.material.emissive.setHex(0xffad22);
    const light = new T.PointLight(0xffa72c, 4, 3);
    put(pole, light, 0, 1.32, 0);
  }
const lamp = new T.PointLight(0xffc862, 15, 6);
plots[4].plot.add(lamp);
lamp.position.set(0, 2, 0.8);
const rain = group(town);
for (let i = 0; i < 140; i++)
  box(
    rain,
    0xbceeff,
    rand() * 34 - 17,
    rand() * 9,
    rand() * 26 - 13,
    0.025,
    0.32,
    0.025,
  ).rotation.z = -0.24;
batch(rain);
const puddles = group(town);
for (let j = 0; j < 18; j++)
  oval(
    puddles,
    0x5abde1,
    rand() * 24 - 12,
    0.025,
    rand() * 18 - 9,
    0.54,
    0.016,
    0.24,
  );
const palette = [
  [red, 0x2787ea, 0x9a54cd, 0x28ae79],
  [0xffda86, 0x83d5e5, 0xffa1a5, 0xb7e462],
  [red, 0x119abc, 0x7149ac, 0x30af66],
  [0xff6c86, 0xffb423, 0xb674ff, white],
];
const paintTargets = [rigs[1].base, parts[1], parts[2], garden[0].top];
paintTargets.forEach((root, i) => {
  const original = material(palette[i][0]);
  const paint = original.clone();
  const targets =
    i === 0
      ? [root, plots[1].friend, fleet]
      : i === 3
        ? [...garden.map((g) => g.top), projects, plots[3].friend]
        : [root, sections[i], plots[5].friend];
  for (const target of targets)
    target.traverse((m) => {
      if (m.material === original) m.material = paint;
    });
  const button = document.createElement("button");
  button.textContent = ["🚚", "🏠", "🏡", "🌼"][i];
  button.ariaLabel = ["Warna truk", "Warna rumah", "Warna atap", "Warna bunga"][
    i
  ];
  $("paints").append(button);
  function apply() {
    paint.color.setHex(palette[i][options.colors[i]]);
    button.style.setProperty("--paint", "#" + paint.color.getHexString());
  }
  button.onclick = () => {
    options.colors[i] = (options.colors[i] + 1) % 4;
    apply();
    save();
    tone(400, 720, 0.14);
    paintLanding();
  };
  apply();
});
$("paint").onclick = () => {
  $("paints").hidden = !$("paints").hidden;
  paintLanding();
};
$("weather").onclick = () => {
  options.weather = (options.weather + 1) % 3;
  save();
  paintLanding();
};
function townFrame(now) {
  const t = reduced.matches ? 0 : now / 1000;
  rain.position.y = -((t * 5) % 3);
  plots.forEach(({ friend }, i) => {
    const done = options.town[i] === jobCount(i);
    if (i === 3 || i === 4 || i === 5) return;
    friend.position.y =
      (i === 7 && done ? 0.35 : 0.12) +
      (i === 1 || i === 2
        ? 0
        : (done ? 0.3 : 0.07) * Math.abs(Math.sin(t * 3 + i)));
    friend.position.x =
      i === 7 && !done ? -1.14 : done ? Math.sin(t * 1.5) * 0.61 : 0;
    friend.rotation.z = done ? 0.09 * Math.sin(t * 4) : 0;
  });
  renderer.render(scene, townCamera);
  if (!reduced.matches) frame = requestAnimationFrame(townFrame);
}
function paintLanding() {
  cancelAnimationFrame(frame);
  const h = Math.max(16, 16 / camera.aspect),
    w = h * camera.aspect;
  Object.assign(townCamera, {
    left: -w / 2,
    right: w / 2,
    top: h / 2,
    bottom: -h / 2,
  });
  townCamera.updateProjectionMatrix();
  lanes.scale.set(w, 1, h);
  plots.forEach(({ plot, result, friend, waiting }, i) => {
    plot.position.set(
      ((i % 3) - 1) * w * 0.3067,
      0,
      (((Math.floor(i / 3) - 1) * 0.22 - 0.02) * h) / 0.8,
    );
    plot.scale.setScalar(Math.min(w / 18, h / 17));
    const done = options.town[i] === jobCount(i);
    result.visible = done;
    waiting.visible = !done;
    if (i === 3)
      friend.scale.setScalar(done ? 1 : options.weather === 0 ? 0.76 : 0.55);
    if (i === 5)
      friend.children.forEach(
        (p, j) => (p.visible = done || j < 2 || !$("paints").hidden),
      );
    if (i === 8) friend.scale.setScalar(done ? 1.14 : 0.66);
  });
  const weather = options.weather;
  $("weather").textContent = ["☀️", "🌧️", "🌙"][weather];
  lamps.visible = lamp.visible = weather === 2;
  for (const pole of lamps.children) {
    pole.position.x = Math.sign(pole.position.x) * w * 0.185;
    pole.position.z = Math.sign(pole.position.z) * h * 0.174;
  }
  sun.intensity = [2.4, 1.1, 0.32][weather];
  sky.intensity = [1.75, 1.45, 0.85][weather];
  sky.color.setHex([0xfffaff, 0xc6e2ff, 0x6695ff][weather]);
  rain.visible = puddles.visible = weather === 1;
  townFrame(performance.now());
}
function landing() {
  outing = null;
  stage = journey(options.step);
  switchMode("landing");
  stopVoice();
  $("continue").disabled = !options.started;
  $("cards").replaceChildren();
  stories.forEach(([name], j) => {
    const tile = document.createElement("button");
    const count = options.town[j];
    const rating = document.createElement("small");
    showRating(rating, j === 5 ? journey(15 + count).stars : count);
    const tag = document.createElement("b");
    tag.append(name, rating);
    tile.append(tag);
    tile.ariaLabel = name + ", " + rating.ariaLabel;
    if (j === stage.story) tile.className = "here";
    tile.onclick = () => {
      audio();
      options.started = true;
      save();
      if (j !== stage.story || stage.job === 5) {
        outing = count === jobCount(j) ? 0 : count;
        stage = mission(j, outing);
      }
      explore();
      promptStory();
    };
    $("cards").append(tile);
  });
  paintLanding();
}
bedSand.visible = false;
liftRam.visible = false;
const receiver = rigs[1].root.clone();
const receivingWheels = receiver.getObjectsByProperty("name", "wheel");
const receivedSand = receiver.getObjectByName("sand");
const scoopSand = put(rigs[0].scoop, bedSand.clone(), -0.58, -0.62, 0);
scoopSand.scale.set(0.42, 1, 0.5);
receiver.children[rigs[1].root.children.indexOf(routeCargo)].visible = false;
receiver.position.set(4.75, 0, -0.44);
receiver.scale.setScalar(0.58);
scene.add(receiver);
const passenger = group(scene);
const friends = [duck.clone(), bunny.clone(), elephant.clone(), dino.clone()];
passenger.add(...friends);
const crossing = group(scene, 2.13, 0, -0.44);
oval(crossing, 0x24bbf5, 0, 0, 0, 1.56, 0.12, 3.8);
for (const s of [-1, 1])
  box(crossing, 0xa3d35e, s * 1.9, 0, 0, 1.1, 0.22, 2.9, 0.08);
crossing.add(bridge);
const fossil = group(scene, 2.13, 0, -0.44);
const ivory = 0xfff3ce;
for (const s of [-1, 1]) {
  for (const x of [-0.69, 0.32]) {
    bar(fossil, ivory, x, 0.12, x + 0.1, 0.96, s * 0.29, 0.14);
    oval(fossil, ivory, x, 0.1, s * 0.29, 0.23, 0.11, 0.15);
  }
}
bar(fossil, ivory, -1.57, 0.56, 0.36, 1.14, 0, 0.13);
for (let i = 0; i < 5; i++)
  mesh(
    fossil,
    new T.TorusGeometry(0.37, 0.052, 6, 20),
    ivory,
    i * 0.22 - 0.69,
    0.93,
    0,
  ).rotation.y = Math.PI / 2;
const skull = group(fossil);
bar(skull, steel, 0, 2.75, 0.93, 2.56, 0, 0.05);
for (const x of [-1.1, 1.1]) bar(bridge, steel, 0, 0.91, x, 0.23, 0, 0.05);
bar(skull, ivory, 0.36, 1.14, 0.81, 2.19, 0, 0.19);
oval(skull, ivory, 0.95, 2.24, 0, 0.56, 0.47, 0.41);
oval(skull, ivory, 1.36, 2.07, 0, 0.42, 0.22, 0.34);
for (const s of [-1, 1])
  oval(skull, black, 1.04, 2.28, s * 0.38, 0.14, 0.15, 0.05);
const surprise = group(scene, 2, 0, -0.4);
const gem = mesh(
  surprise,
  new T.OctahedronGeometry(0.54),
  0x46faff,
  0,
  0.43,
  0,
);
const chest = group(surprise);
box(chest, 0x974a2a, 0, 0.34, 0, 1, 0.65, 0.68, 0.12);
for (const x of [-0.33, 0.33]) box(chest, yellow, x, 0.34, 0, 0.1, 0.69, 0.71);
box(chest, yellow, 0, 0.44, 0.35, 0.21, 0.21, 0.04);
function chooseFriend() {
  const id = [0, 1, 2, 1, 0, 2, 1, 2, 3][stage.story];
  friends.forEach((model, j) => (model.visible = j === id));
  passenger.rotation.y = 0;
  passenger.visible = true;
}
const play = group(scene);
const sandboxCamera = new T.PerspectiveCamera(42, 1, 0.1, 90);
const cells = [];
const blocks = [];
let brush = 0,
  lastCell,
  freePointer;
const toys = [
  rock,
  new T.OctahedronGeometry(),
  new T.TorusGeometry(0.7, 0.28, 8, 16),
];
for (let z = -4; z <= 4; z++)
  for (let x = -6; x <= 6; x++) {
    const soil = box(
      play,
      rand() < 0.5 ? 0xefad54 : 0xf6b95b,
      x,
      -0.5,
      z,
      1.01,
      3,
      1.01,
    );
    const puddle = oval(play, 0x29bde8, x, 0.15, z, 0.72, 0.07, 0.72);
    puddle.visible = false;
    const cell = { soil, puddle, x, z };
    if ((x + z * 3 + 20) % 5 === 0) {
      const j = cells.length % 4;
      const treasure =
        j === 3
          ? group(play, x, 0.4, z)
          : mesh(play, toys[j], [yellow, 0xd74ff4, white][j], x, 0.56, z);
      if (j === 3) {
        box(treasure, red, 0, 0, 0, 1.8, 0.65, 0.92, 0.12);
        box(treasure, glass, 0.15, 0.48, 0, 0.93, 0.48, 0.8, 0.1);
        for (const k of [-1, 1])
          cyl(treasure, black, k * 0.52, -0.31, 0, 0.28, 1.03, true);
      }
      treasure.scale.setScalar(0.38);
      cell.treasure = treasure;
    }
    cells.push(cell);
  }
for (let i = 0; i < 32; i++) {
  const block = box(
    play,
    [red, yellow, 0x2787ea, 0x45bc7a][i % 4],
    0,
    0,
    0,
    0.91,
    0.9,
    0.91,
    0.08,
  );
  block.visible = false;
  blocks.push(block);
}
function placeBlock(cell) {
  const block = blocks.find((b) => !b.visible);
  const stack = blocks.filter((b) => b.visible && b.userData.cell === cell);
  if (!block || stack.length >= 4) return;
  block.visible = true;
  block.userData.cell = cell;
  block.rotation.set(0, 0, 0);
  block.position.set(
    cell.x,
    cell.soil.position.y + 1.95 + stack.length * 0.9,
    cell.z,
  );
}
for (const i of [43, 44, 45, 44]) placeBlock(cells[i]);
function topple(cell) {
  for (const block of blocks)
    if (block.visible && block.userData.cell === cell) {
      block.userData.cell = null;
      block.userData.speed = 2 + rand() * 3;
      block.userData.spin = rand() * 6 - 3;
    }
}
function freeFrame(now) {
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  for (const block of blocks)
    if (block.visible && !block.userData.cell) {
      const v = block.userData;
      v.speed -= 12 * dt;
      block.position.y += v.speed * dt;
      block.position.x += v.spin * dt;
      block.rotation.z += v.spin * dt;
      if (block.position.y < 0) block.visible = false;
    }
  renderer.render(scene, sandboxCamera);
  frame = blocks.some((b) => b.visible && !b.userData.cell)
    ? requestAnimationFrame(freeFrame)
    : 0;
}
function sculpt(e) {
  const ray = new T.Raycaster();
  ray.setFromCamera(
    {
      x: (2 * e.clientX) / innerWidth - 1,
      y: 1 - (2 * e.clientY) / innerHeight,
    },
    sandboxCamera,
  );
  const hit = ray
    .intersectObjects(play.children, false)
    .find((h) => h.object.visible);
  if (!hit) return;
  const { x, z } = hit.object.position;
  const cell = cells.find((c) => c.x === x && c.z === z);
  if (!cell || cell === lastCell) return;
  lastCell = cell;
  if (brush === 3) placeBlock(cell);
  else {
    topple(cell);
    const { soil, puddle, treasure } = cell;
    if (brush === 0) soil.position.y = Math.max(-1.45, soil.position.y - 0.55);
    if (brush === 1) soil.position.y = Math.min(1.2, soil.position.y + 0.45);
    puddle.visible = brush === 2;
    puddle.position.y = soil.position.y + 1.52;
    if (
      brush === 0 &&
      treasure &&
      !treasure.userData.found &&
      soil.position.y < -1.2
    ) {
      treasure.userData.found = true;
      burst(e.clientX, e.clientY, 5);
      say(1);
    }
  }
  tone(180 + brush * 60, 420, 0.1);
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(freeFrame);
  }
}
for (const [i, name] of [
  "Gali",
  "Tumpuk pasir",
  "Siram",
  "Balok",
  "Robohkan",
].entries()) {
  const b = document.createElement("button");
  b.textContent = ["⛏️", "🪣", "💦", "🧱", "🔨"][i];
  b.ariaLabel = name;
  b.ariaPressed = String(i === brush);
  b.onclick = () => {
    brush = i;
    for (const item of $("tools").children)
      item.ariaPressed = String(item === b);
    tone(290, 540, 0.12);
  };
  $("tools").append(b);
}
let sandboxBack;
function sandbox(back) {
  sandboxBack = back;
  audio();
  switchMode("sandbox");
  frame = 0;
  resize();
}
$("free").onclick = () => sandbox(landing);
function promptStory() {
  if (stage.job < 5) say(46 + stage.job);
}
$("continue").onclick = () => {
  audio();
  explore();
  promptStory();
};
$("fresh").onclick = () =>
  options.town.some(Boolean) ? reset.showModal() : restart();
$("menu").onclick = landing;
$("next").onclick = () => {
  $("unlock").close();
  audio();
  promptStory();
};
$("chapter").onclick = () => {
  audio();
  promptStory();
};

function resize() {
  renderer.setPixelRatio(Math.min(1, 1400 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = mapCamera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  sandboxCamera.aspect = camera.aspect;
  sandboxCamera.position
    .set(0, 14, 10)
    .multiplyScalar(Math.max(1, 1.2 / camera.aspect));
  sandboxCamera.lookAt(0, 0.8, 0);
  sandboxCamera.updateProjectionMatrix();
  mapCamera.position
    .set(0, 15, 16)
    .multiplyScalar(Math.max(1, 1.2 / mapCamera.aspect));
  mapCamera.lookAt(0, 0, 0);
  mapCamera.updateProjectionMatrix();
  if (mode === "sandbox") {
    cancelAnimationFrame(frame);
    freeFrame(performance.now());
  }
  if (mode === "explore") renderer.render(scene, mapCamera);
  if (mode === "home" && paused) {
    paintWork();
    renderer.render(scene, camera);
  }
  if (mode === "landing") paintLanding();
  if (mode === "finish" && reduced.matches) dance(0);
}
let game;
$("race").onclick = () => {
  game ??= rally({
    renderer,
    group,
    mesh,
    box,
    oval,
    cyl,
    batch,
    material,
    grain,
    reflections,
    audio,
    tone,
    startEngine,
    stopEngine,
    rev,
    burst,
    confetti,
    reduced,
    friends: [bunny, dino, elephant],
    enter: switchMode,
    home: machines,
    options,
    save,
  });
  game.race();
};
window.onresize = () => {
  resize();
  if (mode === "rally") game.resize();
};
resize();
machines();
audio();
document.onvisibilitychange = () => {
  if (document.hidden) {
    ctx.suspend().catch(syncButtons);
    stopVoice();
    release();
    cancelAnimationFrame(frame);
  } else resume();
};
