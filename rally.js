import * as T from "three";
import {
  advance,
  target,
  touches,
  center,
  slope,
  finish,
  ramps,
  rampSlope,
  newTruck,
} from "./rally-physics.js";
import { stepTime } from "./physics.js";

export function rally({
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
  burst,
  confetti,
  reduced,
  friends,
  startEngine,
  stopEngine,
  rev,
  enter,
  home,
  options,
  save,
}) {
  const $ = (id) => document.getElementById(id);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 1, 0.1, 155);
  scene.fog = new T.FogExp2(0xa9e5fe, 0.018);
  const sun = new T.DirectionalLight(0xffedce, 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    far: 46,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0003;
  scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xffc288, 1.6));

  const gold = 0xffa400,
    lemon = 0xffcc15,
    navy = 0x10223d,
    rubber = 0x192438,
    chrome = 0xa7bece,
    red = 0xf53512,
    white = 0xfffbee,
    teal = 0x0b759e;
  for (const c of [gold, lemon, chrome, teal, red, navy])
    Object.assign(material(c), {
      envMap: reflections,
      roughness: c === teal ? 0.1 : 0.28,
      metalness: c === chrome ? 0.75 : 0.18,
      envMapIntensity: 0.48,
    });
  const starShape = new T.Shape();
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5,
      r = j % 2 ? 0.53 : 1;
    starShape[j ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
  }
  starShape.closePath();
  const starGeo = new T.ExtrudeGeometry(starShape, {
    depth: 0.17,
    bevelSize: 0.075,
    bevelThickness: 0.08,
    bevelSegments: 3,
  });
  function star(p, x, y, z, r) {
    const m = mesh(p, starGeo, 0xffc000, x, y, z);
    m.scale.setScalar(r);
    return m;
  }

  // The wheels follow the ground while the sprung body rolls and compresses.
  const truck = group(scene),
    body = group(truck),
    wheels = [];

  box(body, navy, 0, 1.02, 0, 2.45, 0.58, 3.92, 0.16);
  box(body, gold, 0, 1.46, 0, 2.85, 0.64, 4.1, 0.18);
  box(body, gold, 0, 2.22, 0.99, 2.61, 1.91, 1.91, 0.32);
  box(body, navy, 0, 2.55, 1.07, 2.66, 1.4, 1.94, 0.28);
  box(body, teal, 0, 2.56, 1.13, 2.68, 1.2, 1.92, 0.25);
  box(body, lemon, 0, 3.22, 1, 2.89, 0.23, 2.25, 0.11);
  box(body, gold, 0, 1.77, 1.96, 2.83, 0.64, 0.55, 0.17);
  box(body, navy, 0, 1.14, 2.08, 3, 0.43, 0.49, 0.16);
  box(body, chrome, 0, 1.04, 2.26, 2.86, 0.22, 0.19, 0.08);
  box(body, navy, 0, 1.65, 2.237, 1.42, 0.47, 0.055, 0.16);
  const smile = new T.QuadraticBezierCurve3(
    new T.Vector3(-0.55, 1.77, 2.28),
    new T.Vector3(0, 1.36, 2.28),
    new T.Vector3(0.55, 1.77, 2.28),
  );
  mesh(body, new T.TubeGeometry(smile, 18, 0.055, 8), white, 0, 0, 0);
  for (const x of [-0.55, 0.55])
    oval(body, white, x, 1.77, 2.28, 0.055, 0.055, 0.055);
  cyl(body, navy, 0, 3.4, 0.8, 0.25, 0.12);
  cyl(body, 0xff5310, 0, 3.56, 0.8, 0.193, 0.24);
  oval(body, 0xff8522, 0, 3.69, 0.8, 0.194, 0.08, 0.194);
  box(body, gold, 0, 1.94, -1.13, 2.99, 0.45, 2.33, 0.12);
  box(body, gold, 0, 2.32, -2.22, 2.96, 1.01, 0.22, 0.09);
  box(body, lemon, 0, 2.81, -2.22, 3.23, 0.18, 0.31, 0.06);
  box(body, navy, 0, 1.59, -2.09, 2.78, 0.34, 0.15, 0.05);
  box(body, navy, 0, 2.36, -2.37, 1.14, 0.58, 0.06, 0.06);
  star(body, 0, 2.36, -2.49, 0.24);
  for (const s of [-1, 1]) {
    box(body, red, s * 1.08, 1.59, -2.2, 0.46, 0.21, 0.12, 0.05);
    box(body, navy, s * 0.94, 2.54, 2.022, 0.11, 1.02, 0.15, 0.05);
    box(body, gold, s * 1.32, 2.57, 0.57, 0.12, 1.3, 0.14, 0.05);
    box(body, navy, s * 1.48, 2.78, 1.62, 0.49, 0.09, 0.12, 0.04);
    box(body, navy, s * 1.69, 2.58, 1.62, 0.28, 0.62, 0.29, 0.1);
    box(body, gold, s * 1.69, 2.58, 1.76, 0.25, 0.55, 0.12, 0.05);
    box(body, navy, s * 1.04, 1.71, 2.218, 0.54, 0.44, 0.12, 0.11);
    box(body, white, s * 1.04, 1.72, 2.281, 0.42, 0.3, 0.1, 0.09);
    box(body, lemon, s * 1.04, 1.13, 2.32, 0.42, 0.13, 0.066, 0.04);
    const eye = group(body, s * 0.47, 2.57, 2.091);
    oval(eye, white, 0, 0, 0, 0.326, 0.429, 0.076);
    oval(eye, navy, 0.076, -0.027, 0.066, 0.18, 0.27, 0.048);
    oval(eye, 0xffffff, 0.12, 0.097, 0.112, 0.068, 0.08, 0.018);
    box(body, gold, s * 1.45, 2.35, -1.13, 0.18, 1.02, 2.38, 0.08);
    box(body, lemon, s * 1.46, 2.84, -1.13, 0.33, 0.2, 2.55, 0.07);
    for (let i = 0; i < 4; i++)
      box(
        body,
        lemon,
        s * 1.56,
        2.33,
        -0.32 - i * 0.55,
        0.11,
        0.87,
        0.12,
        0.035,
      ).rotation.x = -0.18;
    box(body, navy, s * 1.44, 1.58, 0.02, 0.08, 0.28, 1.26);
    for (let i = 0; i < 5; i++)
      box(
        body,
        lemon,
        s * 1.49,
        1.58,
        -0.44 + i * 0.22,
        0.03,
        0.29,
        0.11,
      ).rotation.x = 0.44;
    for (const z of [-1.26, 1.26]) {
      const wheel = group(truck, s * 1.34, 0.81, z);
      wheels.push(wheel);
      const axle = group(wheel);
      axle.rotation.y = Math.PI / 2;
      cyl(axle, rubber, 0, 0, 0, 0.764, 0.72, true);
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        box(
          axle,
          0x243146,
          0.766 * Math.cos(a),
          0.766 * Math.sin(a),
          0,
          0.11,
          0.153,
          0.78,
          0.032,
        ).rotation.z = a;
        if (i % 4 === 0)
          cyl(
            axle,
            chrome,
            0.29 * Math.cos(a),
            0.29 * Math.sin(a),
            s * 0.447,
            0.047,
            0.09,
            true,
          );
      }
      cyl(axle, navy, 0, 0, s * 0.36, 0.64, 0.09, true);
      cyl(axle, chrome, 0, 0, s * 0.41, 0.49, 0.06, true);
      cyl(axle, gold, 0, 0, s * 0.44, 0.39, 0.045, true);
      cyl(axle, navy, 0, 0, s * 0.48, 0.189, 0.097, true);
      cyl(axle, chrome, 0, 0, s * 0.53, 0.114, 0.05, true);
    }
  }
  for (let i = -1; i <= 1; i++)
    box(body, navy, i * 0.47, 2.64, 0.018, 0.3, 0.62, 0.08, 0.03);
  batch(body);
  for (const w of wheels) {
    const pos = w.position.clone();
    w.position.set(0, 0, 0);
    batch(w);
    w.position.copy(pos);
  }

  const backdrop = group(scene),
    road = group(scene);
  const coneGeo = new T.ConeGeometry(1, 1, 10);
  function pine(p, x, z, h) {
    cyl(p, 0x914826, x, h * 0.2, z, h * 0.065, h * 0.4);
    for (let j = 0; j < 3; j++)
      mesh(
        p,
        coneGeo,
        [0x128657, 0x25ae54, 0x79ce35][j],
        x,
        h * (0.42 + j * 0.21),
        z,
      ).scale.set(h * (0.33 - j * 0.055), h * 0.52, h * (0.33 - j * 0.055));
  }
  for (let i = -8; i <= 8; i++) {
    const h = 6 + 5 * Math.cos(i * 2.6);
    oval(backdrop, 0x499ca5, i * 9, -3, -56, 12, h + 6, 10);
    oval(backdrop, 0x7ac83b, i * 7, -3, -34, 10, 6 + 2 * Math.sin(i * 2), 9);
    if (i % 2 === 0)
      for (let j = -2; j <= 2; j++)
        oval(
          backdrop,
          0xfffdfa,
          i * 10 + j * 2.25,
          6 + Math.cos(i) * 2,
          -39,
          3,
          1.4 + (2 - Math.abs(j)) * 0.9,
          2.8,
        );
  }
  batch(backdrop);
  for (const part of backdrop.children)
    part.castShadow = part.receiveShadow = false;
  const cone = new T.Group();
  box(cone, navy, 0, 0.07, 0, 0.94, 0.14, 0.94, 0.05);
  for (let j = 0; j < 4; j++)
    mesh(
      cone,
      new T.CylinderGeometry(0.35 - j * 0.09, 0.44 - j * 0.09, 0.29, 16),
      j === 2 ? white : 0xff4809,
      0,
      0.275 + j * 0.29,
      0,
    );
  batch(cone);
  function addCone(p, x, z) {
    const obj = cone.clone();
    obj.position.set(x, 0, z);
    obj.rotation.y = 0.32;
    p.add(obj);
    return obj;
  }
  const balloon = group(road);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    oval(
      balloon,
      i % 2 ? red : lemon,
      0.74 * Math.sin(a),
      0,
      0.74 * Math.cos(a),
      0.56,
      1.57,
      0.56,
    );
  }
  cyl(balloon, red, 0, -1.53, 0, 0.42, 0.27);
  for (const s of [-1, 1]) cyl(balloon, navy, 0.29 * s, -1.93, 0, 0.021, 0.62);
  box(balloon, 0xb75c23, 0, -2.35, 0, 0.69, 0.48, 0.69, 0.07);

  const milestones = [3, 9, 18];
  const riders = friends.map((friend, i) => {
    const pet = friend.clone();
    pet.scale.setScalar(0.67);
    pet.position.set([0, -0.87, 0.87][i], 2.46, -1.36);
    pet.rotation.y = Math.PI / 2;
    pet.visible = false;
    body.add(pet);
    return pet;
  });
  const dust = Array.from({ length: 20 }, () => {
    const puff = oval(road, 0xffcf8a, 0, 0, 0, 1, 1, 1);
    puff.castShadow = false;
    puff.visible = false;
    return puff;
  });
  let nextPuff = 0;
  const items = [],
    sections = [];

  function course() {
    grain(0xc28249, 1, 85);
    for (let d = 0; d <= finish + 24; d += 24) {
      const strip = group(road);
      sections.push(strip);
      const bridge = d === 96 || d === 240 || d === 264;
      box(
        strip,
        bridge ? 0x29bde8 : 0x90d642,
        0,
        bridge ? -1.5 : -0.42,
        -d - 12,
        130,
        0.7,
        24,
      );
      const autumn = d >= 144 && d < 240;
      for (let j = d; j < d + 24; j += 2) {
        const x = center(j + 1),
          turn = -Math.atan(slope(j + 1));
        const segment = group(strip, x, 0, -j - 1);
        segment.rotation.y = turn;
        box(segment, bridge ? 0xaa6032 : 0xc28249, 0, -0.17, 0, 12, 0.33, 2.24);
        for (const s of [-1, 1]) {
          box(segment, j % 4 ? red : white, s * 6, 0.06, 0, 0.57, 0.2, 2.11);
          if (j % 4) box(segment, white, s * 2, 0.003, 0, 0.09, 0.016, 1.2);
          if (bridge) {
            box(segment, 0x843d1c, s * 6, 0.62, 0, 0.18, 0.24, 2.13);
            box(segment, gold, s * 6, 0.37, 0, 0.28, 1.1, 0.28);
            oval(
              segment,
              0x9ee9ff,
              s * (10 + Math.sin(j) * 2),
              -1.14,
              0,
              1.5,
              0.01,
              0.09,
            );
            continue;
          }
          if (j % 6 === 0) {
            const treeX = x + s * (9 + 2 * Math.sin(j));
            if (autumn) {
              cyl(strip, 0x914826, treeX, 1, -j, 0.28, 2.4);
              oval(
                strip,
                j % 4 ? 0xff7823 : lemon,
                treeX,
                2.6,
                -j,
                1.55,
                1.86,
                1.55,
              );
            } else pine(strip, treeX, -j, 3 + 1.7 * Math.cos(j));
          }
          if (j % 4 === 0) {
            const flower = group(segment, s * 6.85, 0, 0);
            cyl(flower, 0x509430, 0, 0.15, 0, 0.03, 0.39);
            oval(flower, j % 8 ? white : lemon, 0, 0.38, 0, 0.19, 0.11, 0.19);
          }
          if (j % 8 === 0)
            oval(strip, 0x77bc32, x + 13 * s, -0.3, -j, 5, 2.2, 6);
        }
      }
      batch(strip);
    }
    box(road, 0x90d642, 0, -0.42, 10, 130, 0.7, 20);
    box(road, 0xc28249, 0, -0.17, 5, 12, 0.33, 10);
    for (const s of [-1, 1]) box(road, white, s * 6, 0.06, 5, 0.57, 0.2, 10);
    const holder = group(road);
    for (const d of ramps) {
      const ramp = group(holder, center(d - 3), 0, 3 - d);
      ramp.rotation.y = -Math.atan(slope(d - 3));
      const deck = group(ramp, 0, rampSlope * 3, 0);
      deck.rotation.x = Math.atan(rampSlope);
      box(deck, 0xe35c18, 0, -0.14, 0, 11.7, 0.28, 6.4);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const s of [-1, 1])
            box(
              deck,
              lemon,
              i * 3.7 + s * 0.64,
              0.015,
              j * 1.74,
              1.64,
              0.05,
              0.46,
            ).rotation.y = -s * 0.52;
    }
    const gate = group(holder, center(finish), 0, -finish);
    for (const s of [-1, 1]) cyl(gate, red, s * 6, 3.5, 0, 0.24, 7);
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 3; j++)
        box(
          gate,
          (i + j) % 2 ? white : navy,
          i * 0.5 - 5.75,
          6 + j * 0.5,
          0,
          0.5,
          0.5,
          0.32,
        );
    batch(holder);
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 3; j++) {
        const obj = star(road, 0, 0, 0, 0.89);
        mesh(obj, starGeo, 0xeb6400, 0, 0, -0.17).scale.set(1.12, 1.12, 1);
        items.push({ obj, section: i, ...target(i, j) });
      }
      items.push({ obj: addCone(road, 0, 0), section: i, ...target(i) });
    }
    $("total").textContent = "/ 36";
  }
  let t,
    score,
    paused,
    racing = false,
    last,
    elapsed,
    remaining,
    frame,
    messageUntil;
  const keys = new Set();
  let jump = false,
    dragX = null;
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 68 : 56;
    camera.updateProjectionMatrix();
  }
  function race() {
    audio();
    enter("rally");
    cancelAnimationFrame(frame);
    if (!items.length) course();
    startEngine();
    racing = true;
    paused = false;
    t = newTruck();
    score = elapsed = remaining = nextPuff = 0;
    $("points").textContent = 0;
    $("distance").max = finish;
    $("distance").value = 0;
    keys.clear();
    jump = false;
    dragX = null;
    for (const puff of dust) puff.visible = false;
    for (const pet of riders) pet.visible = false;
    const side = Math.random() < 0.5 ? -1 : 1;
    const lanes = [0, side, 0];
    for (let i = 3; i < 12; i++) {
      const choices = [-1, 0, 1].filter((x) => x !== lanes[i - 1]);
      lanes[i] = choices[Math.floor(Math.random() * choices.length)];
    }
    for (const item of items) {
      const { obj, section: i, cone } = item;
      const lane = lanes[i];
      item.x = cone ? (lane === 0 ? -3.7 * side : 0) : lane * 3.7;
      obj.position.set(
        center(item.d) + item.x,
        item.y + (cone ? 0 : 1.55),
        -item.d,
      );
      obj.rotation.set(0, 0, 0);
      item.hit = false;
      obj.visible = true;
    }
    resize();
    feedback("Ambil bintang!");
    last = performance.now();
    draw(last);
  }
  function feedback(text) {
    $("feedback").textContent = text;
    messageUntil = elapsed + 1.15;
  }
  function step() {
    const steer =
      dragX === null
        ? Number(keys.has("right")) - Number(keys.has("left"))
        : T.MathUtils.clamp((dragX - t.x) * 0.8, -1, 1);
    if (jump && !t.air) tone(190, 610, 0.22);
    const impact = advance(t, steer, jump);
    jump = false;
    elapsed += stepTime;
    if (impact) tone(98, 32, 0.19, "triangle");
    if (elapsed > messageUntil) {
      $("feedback").textContent = "";
      messageUntil = Infinity;
    }
    if (
      !reduced.matches &&
      !t.air &&
      t.speed > 4 &&
      (impact || nextPuff <= elapsed)
    ) {
      nextPuff = elapsed + 0.06;
      for (const side of [-1, 1]) {
        const puff = dust.find((p) => !p.visible);
        if (!puff) break;
        puff.position.set(
          center(t.d) + t.x + side * 1.32,
          t.y + 0.2,
          1.6 - t.d,
        );
        puff.visible = true;
        puff.scale.setScalar(impact ? 0.61 : 0.31);
      }
    }
    for (const puff of dust)
      if (puff.visible) {
        puff.position.y += stepTime * 0.85;
        puff.scale.multiplyScalar(0.94);
        if (puff.scale.x < 0.055) puff.visible = false;
      }
    for (const item of items) {
      const { obj, d, x, cone } = item;
      if (item.hit) {
        if (cone && obj.visible) {
          item.vy -= 9.81 * stepTime;
          obj.position.y += item.vy * stepTime;
          obj.position.x += item.vx * stepTime;
          obj.position.z -= 6 * stepTime;
          obj.rotation.z += item.vx * stepTime;
          if (obj.position.y < 0) obj.visible = false;
        }
        continue;
      }
      if (item.high && d - t.d > 14 && d - t.d < 14.4) feedback("Lompat!");
      if (!touches(t, item)) continue;
      item.hit = true;
      if (cone) {
        item.vy = 6;
        item.vx = t.x > x ? -6 : 6;
        t.speed *= 0.78;
        tone(164, 42, 0.16, "triangle");
      } else {
        obj.visible = false;
        $("points").textContent = ++score;
        if (!reduced.matches)
          $("points").animate([{ scale: 1.55 }, { scale: 1 }], 230);
        tone(620 + (score % 3) * 125, 1350, 0.14);
        burst(innerWidth * 0.5, innerHeight * 0.54, 4);
        if (score % 3 === 0) {
          t.boost = 1.32;
          const rider = milestones.indexOf(score);
          if (rider >= 0) riders[rider].visible = true;
          feedback(
            rider < 0
              ? "Makin cepat!"
              : ["Kelinci ikut!", "Dino ikut!", "Gajah ikut!"][rider],
          );
        }
      }
    }
  }
  function draw(now) {
    const a = reduced.matches ? 0 : now * 0.001;
    remaining += Math.min(0.15, (now - last) * 0.001);
    last = now;
    while (remaining >= stepTime && t.d < finish) {
      step();
      remaining -= stepTime;
    }
    rev(t.speed * 0.32);
    for (const [i, pet] of riders.entries())
      if (pet.visible) {
        pet.position.y =
          2.46 + 0.09 * Math.sin(a * 8 + i) + Math.min(t.y * 0.11, 0.4);
        pet.getObjectByName("paw").rotation.z = 0.55 + 0.45 * Math.sin(a * 6);
      }
    const x = center(t.d) + t.x;
    truck.position.set(x, t.y, -t.d);
    truck.rotation.set(
      -t.pitch,
      Math.PI - Math.atan(slope(t.d) + t.vx * 0.038),
      0,
      "YXZ",
    );
    body.position.y = -t.compression;
    body.rotation.z = reduced.matches ? 0 : -t.roll;
    for (const wheel of wheels) wheel.rotation.x = t.d / 0.81;
    backdrop.position.set(x, 0, -t.d - 39);
    balloon.position.set(17 + Math.sin(a) * 2, 7, -t.d - 27);
    balloon.scale.setScalar(1.14);
    sun.target.position.set(x, 0, -t.d);
    sun.position.set(x - 6, 11, 7 - t.d);
    camera.position.set(x - slope(t.d) * 12, 8.2 + t.y * 0.48, 12 - t.d);
    camera.lookAt(center(t.d + 7) + t.x * 0.69, 1.45 + t.y * 0.55, -t.d - 9);
    for (let i = 0; i < sections.length; i++)
      sections[i].visible = i * 24 >= t.d - 32 && i * 24 < t.d + 60;
    for (const item of items)
      if (!item.hit) {
        item.obj.visible = item.d > t.d - 6 && item.d < t.d + 55;
        if (!item.cone) item.obj.rotation.y = 0.57 * Math.sin(a * 4 + item.d);
      }
    $("distance").value = t.d;
    renderer.render(scene, camera);
    if (t.d >= finish) return pause(true);
    frame = requestAnimationFrame(draw);
  }
  function pause(done = false) {
    if (paused) return;
    paused = true;
    stopEngine();
    cancelAnimationFrame(frame);
    keys.clear();
    dragX = null;
    jump = false;
    $("goOn").hidden = done;
    $("pitTitle").textContent = done
      ? score > options.record
        ? "Rekor baru!"
        : "Sampai finis!"
      : "Istirahat dulu";
    $("result").textContent = score + " / 36 bintang";
    $("best").textContent = done
      ? "Rekor " + Math.max(score, options.record)
      : matchMedia("(pointer: coarse)").matches
        ? "Geser untuk belok"
        : "← →  Belok   •   Spasi  Lompat";
    if (done) {
      options.record = Math.max(options.record, score);
      save();
      confetti();
      tone(420, 1050, 0.43);
    }
    $("pit").showModal();
  }
  function resume() {
    $("pit").close();
    startEngine();
    paused = false;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }
  $("pause").onclick = () => pause();
  $("goOn").onclick = resume;
  $("pit").oncancel = (e) => {
    e.preventDefault();
    if (t.d < finish) resume();
  };
  $("exitRace").onclick = () => {
    $("pit").close();
    racing = false;
    home();
  };
  $("again").onclick = () => {
    $("pit").close();
    race();
  };
  for (const id of ["left", "right"]) {
    const b = $(id);
    let pressed;
    b.onpointerdown = (e) => {
      pressed = e.timeStamp;
      dragX = null;
      b.setPointerCapture(e.pointerId);
      keys.add(id);
    };
    // Taps change one lane. Holding keeps steering until release.
    b.onclick = (e) => {
      if (e.detail === 0 || e.timeStamp - pressed < 190) {
        const lane = Math.round(t.x / 3.7) + (id === "left" ? -1 : 1);
        dragX = 3.7 * T.MathUtils.clamp(lane, -1, 1);
      }
    };
    b.onlostpointercapture = () => keys.delete(id);
  }
  $("jump").onclick = () => (jump = true);
  window.addEventListener("keydown", (e) => {
    if (!racing || paused) return;
    if (e.key === "Escape") {
      e.preventDefault();
      return pause();
    }
    if (e.key === "ArrowLeft" || e.key === "a") {
      dragX = null;
      keys.add("left");
    }
    if (e.key === "ArrowRight" || e.key === "d") {
      dragX = null;
      keys.add("right");
    }
    if (e.code === "Space" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!e.repeat) jump = true;
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") keys.delete("left");
    if (e.key === "ArrowRight" || e.key === "d") keys.delete("right");
  });
  const canvas = renderer.domElement;
  function aim(e) {
    dragX = (e.clientX / innerWidth - 0.5) * 13;
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!racing || paused) return;
    canvas.setPointerCapture(e.pointerId);
    aim(e);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (racing && canvas.hasPointerCapture(e.pointerId)) aim(e);
  });
  canvas.addEventListener("lostpointercapture", () => (dragX = null));
  window.addEventListener("blur", () => {
    if (racing) pause();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && racing) pause();
  });
  return {
    race,
    resize() {
      resize();
      if (paused) renderer.render(scene, camera);
    },
  };
}
