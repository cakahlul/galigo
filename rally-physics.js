import { stepTime as dt } from "./physics.js";

export const finish = 360;
export const ramps = [43, 130, 217, 304];
export const center = (d) => 4 * (1 - Math.cos(d / 18));
export const slope = (d) => (4 / 18) * Math.sin(d / 18);
export const rampSlope = 0.29;

export function floorAt(d) {
  const lip = ramps.find((x) => d >= x - 6 && d < x);
  return lip ? (d - lip + 6) * rampSlope : 0;
}

// Three trails per stretch. The middle trail follows the ramp, the last rewards a jump.
export function target(section, slot) {
  const cone = slot === undefined;
  const d = 12 + section * 29 + (cone ? 2 : slot * 5);
  const high = section % 3 === 2 && slot === 1;
  const lip = ramps[Math.floor(section / 3)];
  const u = d - lip;
  const y = high
    ? 2.62
    : cone || u < 0
      ? floorAt(d)
      : Math.max(0, (6 + u) * rampSlope - (9.81 / (2 * 15 ** 2)) * u ** 2);
  return { d, y, high, cone };
}

export function touches(t, item) {
  return (
    Math.abs(t.d - item.d) <= 2.1 &&
    Math.abs(t.x - item.x) <= 1.98 &&
    t.y <= item.y + (item.cone ? 1.12 : 2.3) &&
    t.y >= item.y - 2.15
  );
}

export function newTruck() {
  return {
    d: 0,
    x: 0,
    vx: 0,
    y: 0,
    vy: 0,
    speed: 0,
    air: false,
    pitch: 0,
    roll: 0,
    spring: 0,
    compression: 0,
    boost: 0,
  };
}

// Forward motion follows the road. Steering acts across it, with less grip in flight.
export function advance(t, steer, jump) {
  t.boost = Math.max(0, t.boost - dt);
  const lip = ramps.find((d) => t.d >= d - 6 && t.d < d);
  const incline = lip && !t.air ? rampSlope : 0;
  t.speed +=
    ((t.boost && !t.air ? 20 : 14) - t.speed) * dt * 1.6 - 9.81 * incline * dt;
  t.vx += (steer * 9 - t.vx) * dt * (t.air ? 2 : 8);
  t.x += t.vx * dt;
  if (Math.abs(t.x) > 4.65) {
    t.x = Math.sign(t.x) * 4.65;
    t.vx *= -0.25;
  }
  t.d += t.speed * dt;
  if (!t.air && (jump || (lip && t.d >= lip))) {
    t.air = true;
    t.vy = jump ? 6.6 : t.speed * rampSlope;
  }
  let impact = 0;
  const floor = floorAt(t.d);
  if (t.air) {
    t.vy -= 9.81 * dt;
    t.y += t.vy * dt;
    if (t.y <= floor) {
      impact = Math.max(0, (floor ? t.speed * rampSlope : 0) - t.vy);
      t.spring = impact * 0.62;
      t.y = floor;
      t.vy = 0;
      t.air = false;
    }
  } else {
    t.y = floor;
  }
  t.spring -= (115 * t.compression + 12 * t.spring) * dt;
  t.compression += t.spring * dt;
  t.pitch += ((t.air ? t.vy * 0.04 : Math.atan(incline)) - t.pitch) * dt * 10;
  t.roll += ((steer * 9 - t.vx) * 0.021 - t.roll) * dt * 6;
  return impact;
}
