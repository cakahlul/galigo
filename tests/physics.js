import assert from "node:assert/strict";
import { simulation } from "../physics.js";
for (const vehicle of [1, 3]) {
  const run = (frames) => {
    const sim = simulation(vehicle, () => {});
    for (let j = 1; j <= frames; j++) sim.advance(j / frames);
    return sim.bodies.map((b) => b.position);
  };
  const positions = run(30);
  assert.deepEqual(positions, run(144));
  assert.ok(positions.every((p) => p.y > 0.18 && Number.isFinite(p.x)));
  assert.ok(
    positions.filter((p) => (vehicle === 1 ? p.x < -0.6 : p.x > 3)).length >=
      positions.length * 0.75,
  );
}
for (const i of [0, 2, 4]) {
  const sim = simulation(i, () => {});
  const positions = () => sim.bodies.map((b) => b.position);
  sim.advance(0.55);
  if (i === 0) assert.ok(positions().some((p) => p.y > 1.5));
  if (i === 2) {
    const p = positions()[0];
    assert.ok(p.y > 1.4 && p.x < 1.5);
  }
  if (i === 4)
    assert.ok(
      positions()
        .slice(0, 9)
        .some((p) => p.x > 3.8),
    );
  sim.advance(1);
  const check = simulation(i, () => {});
  for (let k = 0; k <= 144; k++) check.advance(k / 144);
  assert.deepEqual(
    positions(),
    check.bodies.map((b) => b.position),
  );
  if (i === 0) assert.ok(positions().every((p) => p.y < 1));
}
