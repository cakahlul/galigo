import { loadFor } from "../cargo.js";
import assert from "node:assert/strict";
import {
  simulation,
  drive,
  order,
  clamp,
  ground,
  heights,
} from "../physics.js";
import { journey, mission, finishLine } from "../journey.js";
const car = { x: 0, z: 0, heading: 0, speed: 0 };
for (let j = 0; j < 40; j++) drive(car, 1, 0.4);
assert.ok(car.z > 0 && car.speed > 0);
for (let j = 0; j < 100; j++) drive(car, 0, 0);
assert.ok(car.speed < 0.001);
for (let j = 0; j < 300; j++) drive(car, 1, 0);
assert.equal(car.x, 22);
for (const speed of [1, 60, 180]) {
  const piles = [];
  for (let step = 0; step < finishLine + 9; step++) {
    const bonus = step - finishLine;
    const {
      pile: slot,
      job,
      part,
      story,
    } = bonus < 0
      ? journey(step)
      : mission(6 + Math.floor(bonus / 3), bonus % 3);
    const vehicle = order[job];
    const transfer = vehicle === 0 && story === 1;
    const sim = simulation(
      vehicle,
      undefined,
      part,
      piles[slot],
      transfer,
      loadFor(story, vehicle),
    );
    for (let j = 0; j < 60; j++) sim.step(0);
    assert.ok(!sim.done);
    if (vehicle === 1 && !sim.crate)
      assert.ok(sim.bodies.every((b) => b.position.y > 3));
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
    if (transfer) {
      assert.equal(sim.cargo.length, 6);
      assert.ok(
        sim.cargo.every((b) => b.position.x > 3.9 && b.position.y === 2),
      );
    }
    if (vehicle === 1) {
      if (story === 8) assert.ok(sim.crate.x < -2.9 && sim.crate.y < 0.33);
      else assert.ok(sim.returning && sim.position < 0.005);
    }
    if (vehicle === 1 && slot !== null)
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

for (let step = 0; step < 15; step += 3) {
  const sequence = [0, 1, 2].map((i) => journey(step + i).job);
  assert.equal(new Set(sequence).size, 3);
}

const dig = simulation(0);
for (let j = 0; j < 240; j++) dig.step(0.75);
const lifted = dig.bodies.filter((b) => b.position.y > 2);
assert.ok(lifted.length >= 6);
assert.equal(dig.done, false);
const released = new Set();
for (let j = 0; j < 180; j++) {
  dig.step(1);
  released.add(dig.released);
}
assert.deepEqual([...released], [0, 1, 2, 3, 4, 5, 6]);
assert.ok(dig.done && lifted.every((b) => b.position.y < 1.3));
