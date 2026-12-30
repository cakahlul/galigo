import assert from "node:assert/strict";
import {
  advance,
  newTruck,
  finish,
  ramps,
  floorAt,
  target,
  touches,
} from "../rally-physics.js";

const truck = newTruck();
let landings = 0,
  peak = 0;
for (let i = 0; i < 2000 && truck.d < finish; i++) {
  if (advance(truck, i < 300 ? 1 : -1, i === 25)) landings++;
  peak = Math.max(peak, truck.y);
  assert.ok(Math.abs(truck.x) <= 4.65 && truck.y >= 0);
}
assert.ok(truck.d >= finish && peak > 2.3);
assert.equal(landings, ramps.length + 1);
assert.ok(Math.abs(truck.compression) < 0.01);

// A full turbo run must leave time to land and jump for every high star.
const run = newTruck();
const lanes = [0, 1, 0, -1, 1, -1, 1, 0, 1, -1, 0, -1];
const stars = lanes.flatMap((lane, i) =>
  [0, 1, 2].map((slot) => ({ ...target(i, slot), x: lane * 3.7 })),
);
for (let i = 0; i < 2000 && run.d < finish; i++) {
  const jump = stars.some(
    (star) => star.high && star.d - run.d > 9 && star.d - run.d < 9.4,
  );
  const steer = Math.max(-1, Math.min(1, ((stars[0]?.x ?? 0) - run.x) * 0.8));
  advance(run, steer, jump);
  assert.ok(run.y >= floorAt(run.d));
  if (stars.length && touches(run, stars[0])) {
    stars.shift();
    if (stars.length % 3 === 0) run.boost = 1.32;
  }
}
assert.deepEqual(stars, []);
