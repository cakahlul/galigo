import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Each physics body represents a small volume of material, not a single grain.
const samples = {
  soil: [
    55,
    "Tanah",
    "Tanah bisa menggumpal saat basah.",
    ["#92461f", "#c77b42", "#602f1c"],
  ],
  sand: [
    56,
    "Pasir",
    "Butir pasir lebih kecil dari kerikil.",
    ["#ffcf75", "#fff1af", "#bc7a32"],
  ],
  gravel: [
    57,
    "Kerikil",
    "Kerikil adalah batu kecil.",
    ["#85939d", "#c7c1ad", "#495462"],
  ],
  compost: [
    58,
    "Kompos",
    "Sisa daun yang membusuk bisa menjadi kompos.",
    ["#442517", "#81502d", "#bd933d"],
  ],
  stone: [
    59,
    "Batu",
    "Batu besar bisa dipecah menjadi kerikil.",
    ["#53596a", "#989baa", "#343543"],
  ],
  fossil: [
    60,
    "Fosil",
    "Fosil rapuh. Kita angkat dengan peti.",
    ["#ffe7b9", "#fff8e0", "#ba9564"],
  ],
};
export function loadFor(story, vehicle) {
  if (vehicle === 0 && [3, 5, 8].includes(story)) return "soil";
  return [
    "soil",
    "sand",
    "gravel",
    "compost",
    "stone",
    "gravel",
    "stone",
    "stone",
    "fossil",
  ][story];
}
const cache = new Map();
export function sample(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const [clip, name, fact, colors] = samples[kind];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, 256, 256);
  let seed = 29;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6200; i++) {
    const coarse = i < 450 && kind !== "sand";
    const size = 1 + random() * (coarse ? 18 : 3);
    ctx.globalAlpha = coarse ? 0.18 : 0.66;
    ctx.fillStyle = colors[1 + (i % 2)];
    ctx.beginPath();
    ctx.ellipse(
      random() * 256,
      random() * 256,
      size,
      kind === "compost" ? 1 : size * 0.68,
      random() * Math.PI,
      0,
      2 * Math.PI,
    );
    ctx.fill();
  }
  if (kind === "compost") {
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 ? "#c6984c" : "#736125";
      ctx.fillRect(random() * 256, random() * 256, 12, 4);
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const surface = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: kind === "sand" ? 0.012 : 0.055,
    roughness: 0.96,
  });
  const wet = surface.clone();
  wet.color.setScalar(0.45);
  wet.roughness = 0.48;
  const shapes = [];
  for (let variant = 0; variant < 5; variant++) {
    const pieces = [];
    function add(g, x, y, z, a, b, c) {
      g.scale(a, b, c);
      if (kind !== "fossil")
        g.rotateY(random() * 6).rotateZ(random() * 0.6 - 0.3);
      g.translate(x, y, z);
      pieces.push(g.index ? g.toNonIndexed() : g);
    }
    if (kind === "fossil") {
      add(new T.CylinderGeometry(1, 1, 1, 10), 0, 0, 0, 0.22, 1.5, 0.22);
      for (const s of [-1, 1])
        for (const x of [-0.16, 0.16])
          add(new T.SphereGeometry(1, 8, 6), x, s * 0.77, 0, 0.3, 0.28, 0.34);
    } else if (kind === "stone") {
      const g = new T.IcosahedronGeometry(1, 1);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const v = new T.Vector3().fromBufferAttribute(p, j);
        v.multiplyScalar(
          1 + 0.19 * Math.sin(v.x * 6 + v.z * 4 + variant) * Math.cos(v.y * 5),
        );
        p.setXYZ(j, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
      add(g, 0, 0, 0, 1.14, 0.81 + random() * 0.22, 0.95);
    } else {
      if (kind !== "gravel" && kind !== "sand") {
        const r = 1.04;
        add(new T.SphereGeometry(1, 12, 8), 0, 0, 0, r, 0.96, r);
      }
      const count = { sand: 95, gravel: 23, compost: 36, soil: 10 }[kind];
      for (let j = 0; j < count; j++) {
        const a = random() * Math.PI * 2,
          y = random() * 2 - 1;
        const radius =
          kind === "gravel" || kind === "sand" ? Math.cbrt(random()) * 0.96 : 1;
        const h = Math.sqrt(1 - y * y) * radius * (kind === "sand" ? 1.42 : 1);
        const x = h * Math.cos(a),
          z = h * Math.sin(a);
        const r = 0.19 + random() * 0.25;
        if (kind === "compost")
          add(new T.BoxGeometry(), x, y, z, 0.7, 0.09, 0.17);
        else if (kind === "sand")
          add(
            new T.OctahedronGeometry(),
            x,
            y * radius * 1.7,
            z,
            0.13,
            0.09,
            0.13,
          );
        else add(new T.IcosahedronGeometry(), x, y * radius, z, r, r * 0.84, r);
      }
    }
    shapes.push(mergeGeometries(pieces));
  }
  const result = { name, fact, clip, shapes, surface, wet };
  cache.set(kind, result);
  return result;
}
export function dress(group, kind) {
  const { shapes, surface } = sample(kind);
  group.children.forEach((m, j) => {
    m.geometry = shapes[j % shapes.length];
    m.material = surface;
  });
}

// Blend nearby grains into a continuous surface while keeping airborne grains separate.
export function sandPile(width, depth) {
  const geometry = new T.PlaneGeometry(
    width,
    depth,
    Math.ceil(width * 10),
    Math.ceil(depth * 10),
  );
  geometry.rotateX(-Math.PI / 2);
  const uv = geometry.attributes.uv;
  for (let j = 0; j < uv.count; j++)
    uv.setXY(j, uv.getX(j) * width, uv.getY(j) * depth);
  const pile = new T.Mesh(geometry, sample("sand").surface);
  pile.castShadow = pile.receiveShadow = true;
  pile.frustumCulled = false;
  const p = geometry.attributes.position;
  const density = new Float32Array(p.count);
  pile.updateSurface = (points) => {
    density.fill(0);
    for (const { x, z } of points) {
      for (let i = 0; i < p.count; i++) {
        const r2 = (p.getX(i) - x) ** 2 + (p.getZ(i) - z) ** 2;
        if (r2 < 0.64) density[i] += (1 - r2 / 0.64) ** 2;
      }
    }
    for (let i = 0; i < p.count; i++) {
      const edge = Math.min(
        width / 2 - Math.abs(p.getX(i)),
        depth / 2 - Math.abs(p.getZ(i)),
      );
      p.setY(i, Math.min(edge * 2, density[i] * 0.135) - 0.035);
    }
    p.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  return pile;
}
