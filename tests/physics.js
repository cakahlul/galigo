import assert from "node:assert/strict";
import {
  simulation,
  drive,
  order,
  clamp,
  ground,
  heights,
} from "../physics.js";
import { journey, finishLine } from "../journey.js";
const car = { x: 0, z: 0, heading: 0, speed: 0 };
for (let j = 0; j < 40; j++) drive(car, 1, 0.4);
assert.ok(car.z > 0 && car.speed > 0);
for (let j = 0; j < 100; j++) drive(car, 0, 0);
assert.ok(car.speed < 0.001);
for (let j = 0; j < 300; j++) drive(car, 1, 0);
assert.equal(car.x, 22);
for (const speed of [1, 60, 180]) {
  const piles = [];
  for (let step = 0; step < finishLine; step++) {
    const { story, job, part } = journey(step);
    const vehicle = order[job];
    const slot = story === 5 ? 3 : part;
    const sim = simulation(vehicle, undefined, part, piles[slot]);
    for (let j = 0; j < 60; j++) sim.step(0);
    assert.ok(!sim.done);
    for (let j = 0; j < 900 && !sim.done; j++)
      sim.step(
        vehicle === 4 ? Math.floor(j / 100) % 2 : clamp(j / speed),
        vehicle === 4,
      );
    assert.ok(
      sim.done,
      "step " + step + " speed " + speed + " progress " + sim.progress,
    );
    for (let j = 0; j < 39; j++) sim.step(1);
    if (vehicle === 1)
      piles[slot] = sim.bodies.map((b) => [
        4.65 + b.position.x,
        b.position.y,
        Math.max(-1.28, Math.min(1.28, b.position.z)),
      ]);
    if (vehicle === 4) assert.deepEqual(sim.wet, [5, 5, 5, 5]);
    if (vehicle === 2)
      assert.ok(
        Math.abs(sim.bodies[0].position.y - ground[part] - heights[part] / 2) <
          0.03,
      );
  }
}
assert.deepEqual(
  Array.from({ length: 16 }, (_, i) => journey(i).story),
  [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5],
);
assert.equal(journey(22).stars, 3);
