import { stories, finishLine, journey } from "./journey.js";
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
renderer.shadowMap.type = T.PCFShadowMap;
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
scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffd6bb, 1.75));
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
  names = ["Ekskavator", "Truk jungkit", "Derek", "Bulldozer", "Truk air"];
const buttons = [],
  nav = document.querySelector("nav");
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
  rigs.push({ root, base, tool, target, wheels: [] });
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
      rigs[i].wheels.push(hub);
      cyl(hub, color, 0, 0, 0, r * 0.24, 0.05, true);
      box(hub, white, 0, r * 0.54, 0, 0.06, r * 0.21, 0.04);
    }
    if (!truck)
      for (let j = -7; j <= 7; j++)
        for (const y of [0.08, 0.98])
          box(base, 0x383e47, j * 0.212, y, s * 0.94, 0.145, 0.15, 0.7);
  }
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
    bar(tool, black, 0.04, -0.12, 0.64, 1.1, 0.34, 0.17);
    bar(tool, white, 0.64, 1.1, 1.3, 2.18, 0.34, 0.097);
    bar(tool, black, 1.39, 2.76, 2.56, 2.4, 0, 0.17);
    bar(tool, steel, 2.56, 2.4, 3.45, 2.2, 0, 0.11);
    const arm = group(tool, 3.09, 1.93);
    rigs[i].arm = arm;
    if (i === 0) {
      bar(arm, yellow, 0.47, 0.43, 0.34, -2.4, 0, 0.4, 0.41);
      bar(arm, steel, 0.7, 0.12, 0.57, -2.29, 0.1, 0.13);
      const scoop = group(arm, 0.34, -2.35);
      box(scoop, black, 0, -0.36, 0, 0.33, 1.05, 1.21, 0.13).rotation.z = -0.25;
      box(scoop, black, -0.53, -0.82, 0, 1.18, 0.22, 1.24, 0.06);
      for (const s of [-1, 1])
        bar(scoop, black, -0.12, -0.31, -0.82, -0.72, s * 0.56, 0.45, 0.13);
      for (let j = -2; j <= 2; j++)
        box(scoop, steel, -1.17, -0.85, j * 0.26, 0.34, 0.16, 0.16);
      rigs[i].scoop = scoop;
    } else {
      cyl(arm, black, 0, -1, 0, 0.04, 2);
      box(arm, yellow, 0, -2, 0, 0.44, 0.4, 0.44);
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
    box(tool, yellow, 2.56, 1.65, 0, 0.16, 0.84, 2.2, 0.05);
  } else if (i === 3) {
    box(tool, steel, 2.26, 0.75, 0, 0.27, 1.44, 3.18, 0.09);
    box(tool, yellow, 2.12, 0.86, 0, 0.4, 1.41, 3.1, 0.08);
    for (const s of [-1, 1])
      bar(tool, black, 0.45, 0.61, 2.12, 0.71, s * 1.33, 0.23);
  } else {
    cyl(base, white, -0.76, 2.46, 0, 1, 2.42).rotation.z = Math.PI / 2;
    cyl(base, color, -0.76, 2.46, 0, 1.02, 0.46).rotation.z = Math.PI / 2;
    bar(tool, steel, 1.72, 2, 2.46, 2.46, 0, 0.22);
  }
  const btn = document.createElement("button");
  btn.ariaLabel = names[i];
  const img = new Image();
  img.alt = "";
  root.position.x = i === 0 || i === 2 ? -1 : 0;
  camera.zoom = i === 0 || i === 2 ? 0.86 : 1.17;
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
for (let j = 0; j < 36; j++)
  oval(rigs[4].target, 0x249fea, 0, 0, 0, 0.11, 0.11, 0.11);
const options = {
  music: true,
  sound: true,
  step: 0,
  started: false,
  piles: [[], [], [], []],
};
try {
  const old = JSON.parse(
    localStorage.galigoJourney || localStorage.galigo || "{}",
  );
  options.music = old.music !== false;
  options.sound = old.sound !== false;
  if (Number.isInteger(old.step) && old.step >= 0 && old.step <= finishLine) {
    options.step = old.step;
    options.started = !!old.started;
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
let stage = journey(options.step);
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
  if (!options.sound) return;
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
    -1.87 + (j % 6) * 0.45,
    3.34,
    Math.floor(j / 6) * 0.46 - 0.69,
  ).scale.setScalar(0.235);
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
const loads = [
  [rock, 0xba713a, 0x95512b],
  [new T.SphereGeometry(1, 8, 6), sand, 0xffcc71],
  [rock, steel, 0x81909b],
  [rock, 0x633619, 0x874920],
  [new T.IcosahedronGeometry(), 0x576077, 0x353e51],
  [rock, steel, 0x81909b],
];
function paintCargo(group) {
  const [shape, light, dark] = loads[stage.story];
  group.children.forEach((m, j) => {
    m.geometry = shape;
    m.material = material(j % 3 ? light : dark);
  });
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
  else if (mode === "work")
    say(
      stage.story < 5
        ? [51, 52, 54, 53, 23][index]
        : voices[index] + (index === 2 ? stage.part : 0),
    );
}
function label(arrow, text) {
  const icon = guide.querySelector("svg");
  const rotation = { left: 180, up: -90, down: 90, right: 0, sweep: 0 };
  icon.style.transform = "rotate(" + rotation[arrow] + "deg)";
  icon
    .querySelector("use")
    .setAttribute(
      "href",
      arrow === "sweep" ? "/controls.svg#sweep" : "/controls.svg#arrow",
    );
  guide.querySelector("label").textContent = text;
  fill.style.width = "0%";
}
function updateSite() {
  const n = stage.job;
  const lesson = stage.story < 5;
  jobSign.textContent =
    stories[stage.story][0] +
    " · " +
    stories[stage.story][1 + Math.min(stage.stars, 2)];
  projects.visible = lesson && mode === "explore";
  house.visible = !lesson;
  duck.visible = options.step >= 3;
  littleTower.visible = options.step >= 15;
  tiles.forEach(({ pond, path, plant }, j) => {
    pond.visible = options.step > j;
    path.visible = options.step > 3 + j;
    path.scale.y = options.step > 6 + j ? 0.14 : 0.27;
    plant.visible = options.step >= 12;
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
function stopEngine() {
  if (!engine) return;
  engine.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
  engine.node.stop(ctx.currentTime + 0.22);
  engine = null;
}
function release() {
  stopEngine();
  drag = null;
  steer = 0;
  spray = false;
  if (mode === "drive") control = 0;
}
function switchMode(next) {
  cancelAnimationFrame(frame);
  cancelAnimationFrame(walkFrame);
  clearTimeout(timer);
  release();
  mode = next;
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
  const [x, z] = parking[i];
  walk(x * 0.69, z + (z < 0 ? 1.74 : -1.8), i);
}
buttons.forEach((b, i) => (b.onclick = () => visit(i)));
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
  if (i === 2) rig.tool.position.y = 1.81;
  if (rig.arm) {
    rig.arm.rotation.z = 0;
    rig.arm.scale.y = 1;
  }
  if (rig.scoop) rig.scoop.rotation.z = 0;
  roadView.clear();
  const destination = stage.story === 5 ? house : projects;
  const view = destination.clone();
  view.position.set(0, 0, 0);
  view.scale.setScalar(1.2);
  roadView.add(view);
  routeCargo.visible = true;
  paintCargo(routeCargo);
  label("right", "Geser dan tahan");
  speakJob();
  frame = requestAnimationFrame(loop);
}
function impact(speed) {
  if (performance.now() - lastHit < 110) return;
  lastHit = performance.now();
  tone(90 + speed * 18, 42, 0.12, "triangle");
}
function work() {
  switchMode("work");
  rig.root.visible = rig.target.visible = true;
  rig.root.position.set(homes[index], 0, 0);
  rig.root.rotation.y = 0;
  routeCargo.visible = false;
  depot.visible = true;
  sidePond.visible = smallDuck.visible = stage.story === 0 || stage.story === 4;
  viewTrees.visible = stage.story === 3;
  sack.visible = stage.story === 1 || stage.story === 2 || stage.story === 5;
  forms.visible = index === 1;
  rails.visible = index === 3;
  workBase.visible = index === 2;
  site.visible = index === 4;
  mast.visible = index === 2;
  pondFloor.visible = index === 4 && stage.story === 0;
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
  if (index === 1 || index === 3) {
    paintCargo(rig.target);
  }
  sections.forEach((p, j) => {
    p.visible = j <= stage.part;
    p.position.y = ground[j];
  });
  sim = simulation(
    index,
    impact,
    stage.part,
    options.piles[stage.pile],
  );
  label(
    directions[index],
    stage.story < 5
      ? stories[stage.story][1 + stage.part]
      : index === 2
        ? ["Fondasi", "Dinding", "Atap"][stage.part]
        : jobs[index],
  );
  speakJob();
  frame = requestAnimationFrame(loop);
}
function paintWork() {
  const { root, target, arm, tool, scoop } = rig;
  const u = sim.position;
  if (index !== 2)
    sim.bodies.forEach((b, j) => {
      const obj = target.children[j];
      obj.visible = b.position.y > 0;
      obj.position.copy(b.position);
      obj.quaternion.copy(b.quaternion);
    });
  if (index === 0) {
    const pose = excavator(0.78 * u);
    tool.rotation.z = pose.boom;
    arm.rotation.z = pose.stick;
    scoop.rotation.z = pose.curl - pose.boom - pose.stick;
  } else if (index === 1) tool.rotation.z = u * 1.04;
  else if (index === 3) {
    root.position.x = -2 + u * 2.55;
    rig.wheels.forEach((w) => (w.rotation.z = -u * 7.5));
  } else if (index === 4) {
    pondFloor.scale.x = 2.15 * sim.progress;
    garden.forEach(({ plant }, j) =>
      plant.scale.setScalar(0.08 + (0.92 * sim.wet[j]) / 5),
    );
    strips.forEach(
      (p, j) =>
        (p.material = material(
          sim.wet[j] >= 5 ? 0x226186 : sim.wet[j] ? steel : 0xccaf88,
        )),
    );
  } else {
    const part = stage.part;
    const y = sim.bodies[0].position.y - heights[part] / 2;
    if (stage.story === 4) beacon.position.y = y - ground[part];
    else sections[part].position.y = y;
    tool.position.y = 4.07;
    arm.scale.y = (6 - y - heights[part]) / 2.18;
  }
  const distance = Math.max(1, 1.24 / camera.aspect) * (index === 2 ? 1.42 : 1);
  camera.position.set(3.6, 5.8, 13).multiplyScalar(distance);
  camera.lookAt(0, index === 2 ? 2.62 : 1.68, 0);
  fill.style.width = 100 * clamp(sim.progress) + "%";
}
function paintDrive() {
  if (engine)
    engine.node.frequency.setTargetAtTime(
      55 + Math.abs(car.speed) * 13,
      ctx.currentTime,
      0.035,
    );
  const x = car.x - 11;
  rig.root.position.set(x, 0.045, car.z);
  rig.root.rotation.y = -car.heading;
  rig.wheels.forEach(
    (w) => (w.rotation.z = -car.x / (index === 1 || index === 4 ? 0.59 : 0.34)),
  );
  const scale = Math.max(1, 1.25 / camera.aspect);
  camera.position.set(x + 5 * scale, 6 * scale, 14 * scale + car.z * 0.38);
  camera.lookAt(x + 1.6, 1.42, car.z * 0.38);
  fill.style.width = (100 * car.x) / 22 + "%";
}
function complete() {
  if (index === 1 && stage.pile !== null) {
    options.piles[stage.pile] = sim.bodies.map((b) => [
      4.65 + b.position.x,
      b.position.y,
      T.MathUtils.clamp(b.position.z, -1.28, 1.28),
    ]);
  }
  const previous = stage;
  options.step++;
  stage = journey(options.step);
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
  if (reset.open || document.hidden) return;
  const dt = Math.min(0.12, Math.max(0, (now - last) / 1000));
  last = now;
  accumulator += dt;
  while (accumulator >= stepTime) {
    accumulator -= stepTime;
    if (mode === "drive") drive(car, control, steer);
    else {
      sim.step(control, spray);
      if (sim.done || settle > 0) settle += stepTime;
    }
  }
  if (mode === "drive") {
    paintDrive();
    if (car.x >= 21.98) return work();
  } else {
    paintWork();
    if (settle > 0.65) return complete();
  }
  renderer.render(scene, camera);
  frame = requestAnimationFrame(loop);
}
function pointerDown(e) {
  if (!e.isPrimary || reset.open || win.open) return;
  audio();
  if (mode === "explore") return navigate(e);
  if (mode === "finish") return win.showModal();
  if (mode === "landing") return;
  e.currentTarget.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, origin: control, moved: false };
}
function pointerMove(e) {
  if (!drag || !e.isPrimary || settle > 0) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  const unit = Math.min(innerWidth, innerHeight);
  if (!drag.moved && Math.hypot(dx, dy) < 8) return;
  if (!drag.moved) startEngine();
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
// A released pointer stops the engine. Gravity continues on the physics clock.
for (const el of [canvas, guide]) {
  el.onpointerdown = pointerDown;
  el.onpointermove = pointerMove;
  el.onpointerup = (e) => {
    if (!e.isPrimary) return;
    if (drag && !drag.moved) speakJob();
    release();
  };
  el.onpointercancel = el.onlostpointercapture = (e) => {
    if (e.isPrimary) release();
  };
}
$("back").onclick = () => {
  audio();
  explore();
  promptStory();
};
function resume() {
  if (document.hidden || reset.open) return;
  audio();
  last = performance.now();
  cancelAnimationFrame(frame);
  if (mode === "drive" || mode === "work") frame = requestAnimationFrame(loop);
  else if (mode === "finish") dance(last);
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
  options.piles = [[], [], [], []];
  save();
  player.position.set(0, 0, 0);
  explore();
  say(29);
}
$("restart").onclick = $("newGame").onclick = restart;
$("view").onclick = () => win.close();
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
function paintLanding() {
  const scale = Math.max(1, 1.4 / camera.aspect);
  camera.position.set(3.5, 5.4, 13).multiplyScalar(scale);
  camera.lookAt(0, 1.5, 0);
  const hero = rigs[0];
  hero.root.visible = true;
  hero.root.position.set(camera.aspect > 1 ? 0.8 : -1.42, 0, 0);
  hero.tool.rotation.z = 0;
  hero.arm.rotation.z = 0.19;
  hero.scoop.rotation.z = -0.19;
  hero.target.visible = true;
  hero.target.position.x = hero.root.position.x - homes[0];
  const m = simulation(0);
  hero.target.children.forEach((mesh, i) =>
    mesh.position.copy(m.bodies[i].position),
  );
  renderer.render(scene, camera);
}
function landing() {
  switchMode("landing");
  stopVoice();
  $("continue").disabled = !options.started;
  $("cards").replaceChildren();
  stories.forEach(([name], j) => {
    const tile = document.createElement("div");
    const icon =
      j === 5 ? new Image() : buttons[order[j]].firstChild.cloneNode();
    if (j === 5) icon.src = "/house.svg";
    icon.alt = "";
    const count = stage.story > j ? 3 : j === stage.story ? stage.stars : 0;
    tile.className =
      j > stage.story ? "locked" : j === stage.story ? "here" : "";
    tile.append(icon, name);
    const rating = document.createElement("small");
    showRating(rating, j > stage.story ? null : count);
    tile.append(rating);
    $("cards").append(tile);
  });
  paintLanding();
}
function promptStory() {
  if (stage.job < 5) say(46 + stage.job);
}
$("continue").onclick = () => {
  audio();
  explore();
  promptStory();
};
$("fresh").onclick = () => (options.step > 0 ? reset.showModal() : restart());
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
  mapCamera.position
    .set(0, 15, 16)
    .multiplyScalar(Math.max(1, 1.2 / mapCamera.aspect));
  mapCamera.lookAt(0, 0, 0);
  mapCamera.updateProjectionMatrix();
  if (mode === "explore") renderer.render(scene, mapCamera);
  if (mode === "landing") paintLanding();
  if (mode === "finish" && reduced.matches) dance(0);
}
window.onresize = resize;
resize();
landing();
audio();
document.onvisibilitychange = () => {
  if (document.hidden) {
    ctx.suspend().catch(syncButtons);
    stopVoice();
    release();
    cancelAnimationFrame(frame);
  } else resume();
};
