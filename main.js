import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { excavator, simulation, stroke, duration } from "./physics.js";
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
function mesh(p, g, c, x, y, z) {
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
  const a = put(p, new T.Mesh(g, mats.get(c)), x, y, z);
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
  rigs.push({ root, base, tool, target });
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
      cyl(base, color, x, truck ? r : 0.53, s * 1.35, r * 0.24, 0.05, true);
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
      const crate = group(target, 2.13, 1.14, -0.44);
      box(crate, red, 0, 0, 0, 1, 0.84, 1, 0.06);
      for (const x of [-0.31, 0.31])
        box(crate, steel, x, 0, 0, 0.07, 0.86, 1.02);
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
for (let j = 0; j < 12; j++)
  box(
    rigs[3].target,
    j % 2 ? 0xb34924 : 0xe97642,
    2.1,
    0.32 + Math.floor(j / 3) * 0.65,
    (j % 3) - 1,
    0.73,
    0.63,
    0.97,
    0.05,
  );
for (let j = 0; j < 9; j++)
  box(
    rigs[4].target,
    [red, yellow, 0x34ad69][Math.floor(j / 3)],
    0,
    0,
    0,
    0.58,
    0.62,
    0.68,
    0.06,
  );
for (let j = 0; j < 36; j++)
  oval(rigs[4].target, 0x219fff, 0, 0, 0, 0.11, 0.11, 0.11);
const options = { stars: 0, vehicle: 0, music: true, sound: true };
try {
  Object.assign(options, JSON.parse(localStorage.galigo));
} catch {}
const save = () => {
  try {
    localStorage.galigo = JSON.stringify(options);
  } catch {}
};
const bg = new Audio("/play.mp3");
bg.preload = "auto";
bg.loop = true;
let ctx,
  volume,
  start = 0,
  rig,
  frame,
  timer;
function audio() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  if (!volume) {
    volume = ctx.createGain();
    volume.gain.value = 0.22;
    ctx.createMediaElementSource(bg).connect(volume).connect(ctx.destination);
  }
  if (options.music) bg.play().catch(() => {});
  else bg.pause();
}
const clips = new Map();
let voice,
  request = 0;
async function say(index) {
  if (!options.sound || document.hidden) return;
  const id = ++request;
  voice?.stop();
  try {
    if (!clips.has(index))
      clips.set(
        index,
        fetch("/voice/" + index + ".mp3")
          .then((r) => r.arrayBuffer())
          .then((data) => ctx.decodeAudioData(data)),
      );
    const buffer = await clips.get(index);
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
    clips.delete(index);
    volume.gain.value = 0.22;
    console.warn("Voice clip unavailable", error);
  }
}
function stopVoice() {
  request++;
  voice?.stop();
  if (volume) volume.gain.value = 0.22;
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
  b.ariaPressed = options[b.id];
  b.onclick = () => {
    b.ariaPressed = options[b.id] = !options[b.id];
    save();
    audio();
    if (!options.sound) stopVoice();
    else if (b.id === "sound") say(2);
  };
}
const output = document.querySelector("output");
const action = document.querySelector("#action");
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
for (const name of names) {
  const star = new Image();
  star.src = "/star.svg";
  star.alt = "";
  stars.append(star);
}
function showStars() {
  buttons.forEach((b, i) => {
    const won = !!(options.stars & (1 << i));
    b.classList.toggle("won", won);
    stars.children[i].classList.toggle("won", won);
    b.ariaLabel = names[i] + (won ? ", bintang didapat" : "");
  });
  stars.ariaLabel = stars.querySelectorAll(".won").length + " dari 5 bintang";
}
showStars();
function cheer() {
  const before = options.stars;
  options.stars |= 1 << options.vehicle;
  const complete = options.stars === 31 && before !== 31;
  showStars();
  burst(innerWidth / 2, innerHeight * 0.42, complete ? 30 : 10);
  if (!reduced.matches)
    stars.children[options.vehicle].animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.6) rotate(20deg)" },
        { transform: "scale(1)" },
      ],
      550,
    );

  options.carrying = false;
  save();
  explore();
  output.textContent = complete ? "Rumah kita sudah jadi!" : "⭐ Keren!";
  say(complete ? 5 : 4);
  timer = setTimeout(() => (output.textContent = ""), 2050);
}
let sim,
  progress = 0,
  lastHit = 0,
  shake = 0,
  follow = 0;
const home = new T.Vector3();
function impact(speed) {
  const now = performance.now();
  if (now - lastHit < 90) return;
  lastHit = now;
  shake = Math.min(0.068, speed * 0.012);
  if (ctx) tone(90 + speed * 25, 39, 0.17, "triangle");
}
function draw(t = 0) {
  const i = options.vehicle,
    { root, tool, target, arm, scoop } = rig;
  const elapsed = (Math.max(0, t - progress) * duration) / 1000;
  {
    if (!sim || t < progress) sim = simulation(i, impact);
    sim.advance(t);
    sim.bodies.forEach((body, j) => {
      const obj = target.children[j];
      obj.visible = body.position.y > 0;
      obj.position.copy(body.position);
      obj.quaternion.copy(body.quaternion);
    });
  }
  progress = t;
  const motion = stroke(t);
  const focus = [0.34, -0.86, -0.42, 1.06, 0.55][i];
  follow = T.MathUtils.damp(follow, focus * motion, 6, elapsed);
  shake *= Math.exp(-elapsed * 12);
  camera.position.copy(home);
  if (!reduced.matches) {
    camera.position.x += follow;
    camera.position.y += Math.sin(t * 220) * shake;
    camera.position.z -= motion * 0.57;
  }
  if (i === 0) {
    const pose = excavator(t);
    tool.rotation.z = pose.boom;
    arm.rotation.z = pose.stick;
    scoop.rotation.z = pose.curl - pose.boom - pose.stick;
  } else if (i === 1) tool.rotation.z = 0.94 * motion;
  else if (i === 2) {
    const a = 0.48 * motion;
    tool.rotation.z = a;
    const load = sim.bodies[0].position;
    const dx = load.x - (-0.96 + 3.09 * Math.cos(a) - 1.93 * Math.sin(a));
    const dy = load.y - (1.81 + 3.09 * Math.sin(a) + 1.93 * Math.cos(a));
    arm.rotation.z = Math.atan2(dx, -dy) - a;
    arm.scale.y = Math.hypot(dx, dy) / 2.6;
  } else if (i === 3) root.position.x = -2 + 2.55 * motion;
  renderer.render(scene, camera);
}
function select(i) {
  drag = null;
  output.textContent = "";
  action.classList.remove("busy");
  action.ariaLabel = [
    "Gali pasir",
    "Tuang pasir",
    "Angkat balok",
    "Dorong bata",
    "Semprot air",
  ][i];

  cancelAnimationFrame(frame);
  start = 0;
  options.vehicle = i;
  rig = rigs[i];
  sim = null;
  follow = shake = 0;
  rigs.forEach(({ root, target }, j) => {
    root.visible = target.visible = i === j;
    buttons[j].ariaPressed = i === j;
  });
  draw();
}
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
const floors = Array.from({ length: 5 }, () => group(house));
box(floors[0], steel, 0, 0.18, 0, 3.37, 0.32, 2.43, 0.06);
for (const side of [-1, 1]) {
  box(floors[1], 0xffd472, side * 1.42, 1, 0, 0.22, 1.53, 2.2);
  box(floors[2], glass, side * 0.92, 1.1, 1.11, 0.66, 0.69, 0.11);
  box(floors[2], white, side * 0.92, 1.1, 1.18, 0.05, 0.7, 0.05);
  box(floors[3], red, side * 0.86, 2.09, 0, 2.02, 0.19, 2.83, 0.05).rotation.z =
    -side * 0.43;
}
box(floors[1], 0xffe6a1, 0, 1, 0, 2.85, 1.5, 2.15);
box(floors[2], 0x1d9daa, 0, 0.92, 1.11, 0.72, 1.2, 0.13);
box(floors[4], 0xa25139, 1.08, 2.39, -0.57, 0.44, 0.94, 0.45);
for (const x of [-1.4, 1.4])
  oval(floors[4], 0x60ad29, x, 0.32, 1.32, 0.46, 0.46, 0.45);
for (let j = 0; j < 4; j++)
  box(
    house,
    white,
    (j % 2 ? 1 : -1) * 1.7,
    0.34,
    j < 2 ? 1.26 : -1.26,
    0.11,
    0.68,
    0.11,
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
const parcel = group(player, 0, 0.88, 0.56);
box(parcel, 0xb9722c, 0, 0, 0, 0.83, 0.68, 0.65, 0.04);
box(parcel, 0xffdf7d, 0, 0, 0, 0.18, 0.7, 0.67);
box(parcel, 0xffdf7d, 0, 0, 0, 0.84, 0.12, 0.67);
const delivery = document.querySelector("#delivery");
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
const steps = document.querySelector("#steps");
const back = document.querySelector("#back");
let exploring = true,
  walkFrame,
  drag,
  stage = 0,
  welcomed = false;
function paintMap() {
  renderer.render(scene, mapCamera);
}
function explore() {
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  output.textContent = "";
  start = 0;
  drag = null;
  exploring = true;
  document.body.className = options.carrying ? "explore delivery" : "explore";
  props.visible = false;
  parcel.visible = !!options.carrying;
  for (const { arm } of limbs) arm.rotation.x = options.carrying ? -1.2 : 0;
  yard.visible = true;
  rigs.forEach(({ root, target }, i) => {
    root.visible = target.visible = false;
    buttons[i].ariaPressed = false;
    pads[i].children[1].material = mats.get(
      options.stars & (1 << i) ? 0x60ad29 : 0xf4ac44,
    );
  });
  const count = stars.querySelectorAll(".won").length;
  floors.forEach((part, i) => (part.visible = i < count));
  marker.visible = false;
  paintMap();
}
function walk(x, z, job) {
  cancelAnimationFrame(walkFrame);
  audio();
  if (!welcomed) {
    say(options.carrying ? 12 : 0);
    welcomed = true;
  }
  const from = player.position.clone();
  const distance = Math.hypot(x - from.x, z - from.z);
  player.rotation.y = Math.atan2(x - from.x, z - from.z);
  marker.position.set(x, 0.042, z);
  marker.visible = true;
  const begin = performance.now();
  function move(now) {
    const t = Math.min(
      1,
      Math.max(0, (now - begin) / Math.max(220, distance * 201)),
    );
    const phase = t * distance * 4;
    player.position.set(
      from.x + (x - from.x) * t,
      0.09 * Math.abs(Math.sin(phase)),
      from.z + (z - from.z) * t,
    );
    for (const { arm, leg, s } of limbs) {
      leg.rotation.x = t === 1 ? 0 : s * 0.61 * Math.sin(phase);
      arm.rotation.x = options.carrying ? -1.2 : -leg.rotation.x;
    }
    if (t === 1) {
      marker.visible = false;
      player.position.y = player.rotation.y = 0;
      if (job === -1) {
        cheer();
        return;
      }
      if (job !== undefined) {
        props.visible = true;
        exploring = false;
        yard.visible = false;
        document.body.className = "work";
        stage = 0;
        select(job);
        updateSteps();
        say(6 + job);
        return;
      }
    }
    paintMap();
    if (t < 1) walkFrame = requestAnimationFrame(move);
  }
  walkFrame = requestAnimationFrame(move);
}
function deliver() {
  walk(0, -1.98, -1);
}
delivery.onclick = deliver;
function visit(i) {
  const [x, z] = parking[i];
  walk(x * 0.69, z + (z < 0 ? 1.74 : -1.8), i);
}
buttons.forEach((b, i) => (b.onclick = () => visit(i)));
back.onclick = () => {
  audio();
  explore();
  say(11);
};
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
  if (options.carrying && Math.abs(point.x) < 2.4 && point.z < -1.9)
    return deliver();
  if (job >= 0) {
    if (options.carrying) {
      audio();
      say(12);
      return;
    }
    return visit(job);
  }
  const depth = Math.abs(point.x) < 2.1 ? -1.93 : -5.35;
  walk(
    T.MathUtils.clamp(point.x, -7.3, 7.3),
    T.MathUtils.clamp(point.z, depth, 4.45),
  );
}
const milestones = [
  [0.32, 0.58, 1],
  [0.21, 0.42, 1],
  [0.25, 0.48, 1],
  [0.21, 0.36, 1],
  [0.28, 0.56, 1],
];
function updateSteps() {
  steps.children[0].textContent = [
    ["Gali", "Angkat", "Tuang"],
    ["Naikkan", "Tuang", "Turunkan"],
    ["Angkat", "Ayun", "Turunkan"],
    ["Maju", "Dorong", "Mundur"],
    ["Semprot", "Bidik", "Siram"],
  ][options.vehicle][stage];
  Array.from(steps.querySelectorAll("i")).forEach((dot, j) =>
    dot.classList.toggle("done", j < stage),
  );
  action.ariaLabel = steps.children[0].textContent;
}

steps.onclick = () => {
  audio();
  say(
    stage === 0
      ? 6 + options.vehicle
      : [
          [13, 14],
          [14, 15],
          [16, 15],
          [9, 17],
          [18, 18],
        ][options.vehicle][stage - 1],
  );
};
function play(offset = progress) {
  audio();
  if (start || drag || stage === 3 || exploring) return;
  const end = milestones[options.vehicle][stage];
  action.classList.add("busy");
  output.textContent = "";
  start = performance.now();
  tone(58 + options.vehicle * 10, 145, 0.75, "triangle");
  if (options.sound) {
    const noise = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    noise.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const samples = noise.buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const now = ctx.currentTime;
    filter.type = "bandpass";
    filter.frequency.value = [310, 190, 750, 140, 3300][options.vehicle];
    filter.frequency.linearRampToValueAtTime(
      filter.frequency.value * 1.8,
      now + 1.3,
    );
    gain.gain.value = 0.001;
    gain.gain.linearRampToValueAtTime(0.16, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.86);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start();
  }
  function animate(now) {
    const t = Math.min(end, offset + Math.max(0, now - start) / duration);
    draw(t);
    if (t < end) frame = requestAnimationFrame(animate);
    else {
      start = 0;
      action.classList.remove("busy");
      stage++;
      if (stage === 3) {
        options.carrying = true;
        save();
        explore();
        say(12);
        burst(innerWidth / 2, innerHeight * 0.48, 8);
      } else {
        updateSteps();
        say(stage === 1 ? 1 : 2);
        burst(innerWidth / 2, innerHeight * 0.51, 5);
      }
    }
  }
  frame = requestAnimationFrame(animate);
}
document.querySelector("#action").onclick = () => play();

canvas.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  if (exploring) return navigate(e);
  if (start || stage === 3) return;
  audio();
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, base: progress, t: progress };
};
canvas.onpointermove = (e) => {
  if (!drag || !e.isPrimary) return;
  const distance = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
  drag.t = Math.max(
    drag.t,
    Math.min(
      milestones[options.vehicle][stage],
      drag.base + distance / (innerHeight * 1.1),
    ),
  );
  draw(drag.t);
};
canvas.onpointerup = canvas.onpointercancel = (e) => {
  if (!drag || !e.isPrimary) return;
  const offset = drag.t;
  drag = null;
  if (offset < 0.04) burst(e.clientX, e.clientY, 4);
  play(offset);
};
function resize() {
  renderer.setPixelRatio(Math.min(1, 1400 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.position
    .set(4, 5.45, 13)
    .multiplyScalar(Math.max(1, 1.25 / camera.aspect));
  home.copy(camera.position);
  camera.lookAt(0, 1.64, 0);
  camera.updateProjectionMatrix();
  mapCamera.aspect = camera.aspect;
  mapCamera.position
    .set(0, 15, 16)
    .multiplyScalar(Math.max(1, 1.2 / mapCamera.aspect));
  mapCamera.lookAt(0, 0, 0);
  mapCamera.updateProjectionMatrix();
  if (exploring) paintMap();
  else draw(progress);
}
window.onresize = resize;
resize();
explore();
document.onvisibilitychange = () => {
  if (document.hidden) {
    bg.pause();
    stopVoice();
  } else if (ctx) audio();
};
