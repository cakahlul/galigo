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
