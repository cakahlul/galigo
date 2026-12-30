import { DistanceConstraint, World, Body, Vec3, Box, Sphere } from "cannon-es";

const dt = 1 / 60;
export const order = [0, 1, 3, 4, 2];
export const clamp = (x) => Math.min(1, Math.max(0, x));
export const heights = [0.32, 1.55, 0.88];
export const ground = [0, 0.32, 1.87];
export const stepTime = dt;
export function drive(car, x, z) {
  car.speed += (x * 5.4 - car.speed) * dt * (x ? 3 : 6);
  car.x = Math.max(0, Math.min(22, car.x + car.speed * dt));
  car.heading += (z * 0.55 - car.heading) * dt * 4;
  car.z = Math.max(
    -2,
    Math.min(2, car.z + Math.sin(car.heading) * car.speed * dt),
  );
}

// Joint angles drive both the rendered linkage and its contact surfaces.
export function excavator(t) {
  const ramp = (a, b) =>
    0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, (t - a) / (b - a))));
  const lower = ramp(0, 0.2),
    pull = ramp(0.18, 0.36),
    lift = ramp(0.34, 0.59),
    tip = ramp(0.58, 0.74),
    reset = ramp(0.78, 1);
  const boom = -0.16 * lower + 0.46 * lift - 0.3 * reset;
  const stick = 0.78 - 0.71 * pull + 0.71 * ramp(0.45, 0.62);
  const curl = -0.45 * ramp(0.29, 0.42) + 1.56 * tip - 1.11 * reset;
  const a = boom + stick;
  return {
    boom,
    stick,
    curl,
    x:
      -0.86 +
      3.09 * Math.cos(boom) -
      1.93 * Math.sin(boom) +
      0.34 * Math.cos(a) +
      2.35 * Math.sin(a),
    y:
      1.81 +
      3.09 * Math.sin(boom) +
      1.93 * Math.cos(boom) +
      0.34 * Math.sin(a) -
      2.35 * Math.cos(a),
  };
}
export function simulation(
  vehicle,
  impact = () => {},
  section = 0,
  gravel = [],
  transfer = false,
  kind = "gravel",
) {
  const world = new World({ gravity: new Vec3(0, -9.81, 0), allowSleep: true });
  world.defaultContactMaterial.friction = 0.48;
  world.defaultContactMaterial.restitution = 0.09;
  const bodies = [];
  const crate = vehicle === 1 && kind === "fossil";
  const fine = kind === "compost" || kind === "sand";
  if (fine) world.defaultContactMaterial.restitution = 0;
  function add(shape, x, y, z, mass = 0) {
    const b = new Body({
      mass,
      shape,
      position: new Vec3(x, y, z),
      linearDamping: fine ? 0.44 : 0.18,
      angularDamping: 0.4,
    });
    world.addBody(b);
    if (mass) {
      bodies.push(b);
      b.addEventListener("collide", (e) => {
        const speed = Math.abs(e.contact.getImpactVelocityAlongNormal());
        if (speed > 1.6) impact(speed);
      });
    }
    return b;
  }
  add(new Box(new Vec3(30, 0.5, 30)), 0, -0.5, 0);
  let driver, gate;
  let loadInBucket = [];
  let rope,
    landed = false;
  const wet = [0, 0, 0, 0];
  const top = ground[section],
    half = heights[section] / 2;
  if (vehicle === 0) {
    const pose = excavator(0);
    driver = add(new Box(new Vec3(0.65, 0.1, 0.62)), pose.x, pose.y, -0.44);
    driver.shapeOffsets[0].set(-0.55, -0.82, 0);
    driver.addShape(new Box(new Vec3(0.14, 0.49, 0.6)), new Vec3(0, -0.36, 0));
    for (const side of [-1, 1])
      driver.addShape(
        new Box(new Vec3(0.45, 0.2, 0.06)),
        new Vec3(-0.5, -0.56, 0.56 * side),
      );
    for (let layer = 0; layer < 3; layer++)
      for (let j = 0; j < 5 - layer; j++)
        for (let k = 0; k < 4 - layer; k++) {
          const b = add(
            new Sphere(0.21),
            1.62 + j * 0.425 + layer * 0.2125,
            0.22 + layer * 0.31,
            -1.08 + k * 0.425 + layer * 0.2125,
            0.35,
          );
          b.angularDamping = 0.93;
        }
  } else if (vehicle === 2) {
    add(new Box(new Vec3(1.82, 0.1, 1.3)), 2.13, top - 0.1, -0.44);
    driver = add(new Sphere(0.02), 2.13, 6, -0.44);
    const load = add(
      new Box(new Vec3(1.61, half, 1.13)),
      2.13,
      top + half + 1.95,
      -0.44,
      9,
    );
    load.linearDamping = 0.78;
    load.fixedRotation = true;
    load.allowSleep = false;
    load.updateMassProperties();
    rope = new DistanceConstraint(driver, load, 6 - load.position.y);
    world.addConstraint(rope);
  } else if (vehicle === 4) {
    for (let j = 0; j < 4; j++) {
      const pad = add(
        new Box(new Vec3(0.46, 0.1, 1.27)),
        1.64 + j * 0.92,
        0.1,
        0,
      );
      pad.addEventListener("collide", (e) => {
        if (e.body.collisionFilterGroup === 2) wet[j] = Math.min(5, wet[j] + 1);
      });
    }
    for (let j = 0; j < 36; j++) {
      const b = add(new Sphere(0.09), 0, -10 - j, 0, 0.08);
      b.collisionFilterGroup = 2;
      b.collisionFilterMask = 1;
      b.linearDamping = 0.02;
      b.sleep();
    }
  } else if (vehicle === 3) {
    driver = add(new Box(new Vec3(0.135, 0.72, 1.59)), 0.26, 0.75, 0);
    for (const side of [-1, 1])
      add(new Box(new Vec3(2.1, 0.52, 0.08)), 2, 0.52, side * 1.58);
    for (let j = 0; j < 24; j++) {
      const [x, y, z] = gravel[j] || [
        0.9 + (j % 4) * 0.45,
        0.24 + Math.floor(j / 12) * 0.46,
        ((j % 3) - 1) * 0.49,
      ];
      const b = add(new Sphere(0.219), x, y, z, 0.6);
      b.angularDamping = 0.9;
    }
    add(new Box(new Vec3(0.06, 0.34, 1.65)), 4.14, 0.34, 0);
  } else if (crate) {
    // A hoist lifts the protected fossil clear of the level truck bed.
    driver = add(new Box(new Vec3(1.08, 0.31, 0.84)), 0.11, 3.41, 0);
  } else {
    add(new Box(new Vec3(0.08, 0.48, 1.6)), -4.08, 0.48, 0);
    driver = add(new Box(new Vec3(1.315, 0.08, 1.115)), -0.55, 1.79, 0);
    driver.shapeOffsets[0].set(1.18, 1.23, 0);
    driver.addShape(
      new Box(new Vec3(0.08, 0.42, 1.1)),
      new Vec3(2.56, 1.65, 0),
    );
    gate = new Box(new Vec3(0.04, 0.32, 1.1));
    driver.addShape(gate, new Vec3(-0.2, 1.59, 0));
    driver.updateBoundingRadius();
    for (let j = 0; j < 24; j++) {
      const b = add(
        new Sphere(0.219),
        -0.46 + (j % 6) * 0.44,
        3.34,
        Math.floor(j / 6) * 0.46 - 0.69,
        0.6,
      );
      b.angularDamping = 0.85;
    }
  }
  if (driver) {
    driver.type = Body.KINEMATIC;
    driver.allowSleep = false;
  }
  let tick = 0,
    position = 0,
    velocity = 0,
    touched = false,
    returning = false;
  const state = {
    bodies,
    get cargo() {
      return loadInBucket;
    },
    released: 0,
    wet,
    get returning() {
      return returning;
    },
    get crate() {
      return crate ? driver.position : null;
    },
    position,
    progress: 0,
    done: false,
    step(input, spraying = false) {
      tick++;
      touched ||= input > 0.05 || spraying;
      if (returning) input = 0;
      const maxSpeed = [0.34, 0.62, 0.48, 0.46, 0.87][vehicle];
      const requested = Math.max(
        -maxSpeed,
        Math.min(maxSpeed, (clamp(input) - position) * 10),
      );
      velocity += (requested - velocity) * dt * 12;
      position = clamp(position + velocity * dt);
      state.position = position;
      if (vehicle === 0) {
        const t = position * 0.78;
        const pose = excavator(t);
        // Hold the nearest soil inside the curling bucket until it tips.
        if (!loadInBucket.length && t >= 0.29) {
          const mouth = new Vec3(pose.x - 0.61, pose.y - 0.5, -0.44);
          loadInBucket = bodies
            .slice()
            .sort(
              (a, b) =>
                a.position.distanceSquared(mouth) -
                b.position.distanceSquared(mouth),
            )
            .slice(0, 6);
        }
        // The front row spills first. Reversing the arm cannot pull it back.
        for (let j = state.released; j < loadInBucket.length; j++) {
          const b = loadInBucket[j];
          b.wakeUp();
          if (t >= 0.65 + j * 0.014) {
            state.released++;
            b.collisionFilterMask = transfer ? 0 : -1;
            b.velocity.set(1.6, -1, 0);
            continue;
          }
          b.collisionFilterMask = 0;
          const x = j < 3 ? -0.85 : -0.4;
          b.position.set(
            pose.x + x * Math.cos(pose.curl) + 0.5 * Math.sin(pose.curl),
            pose.y + x * Math.sin(pose.curl) - 0.5 * Math.cos(pose.curl),
            -0.88 + (j % 3) * 0.44,
          );
          b.velocity.setZero();
        }
        driver.velocity.x = (pose.x - driver.position.x) / dt;
        driver.velocity.y = (pose.y - driver.position.y) / dt;
        driver.angularVelocity.z =
          (pose.curl -
            2 * Math.atan2(driver.quaternion.z, driver.quaternion.w)) /
          dt;
      } else if (crate) {
        const lift = clamp(position * 4);
        const travel = clamp((position - 0.25) * 2.5);
        const lower = clamp((position - 0.65) / 0.35);
        driver.velocity.set(
          (0.11 - 3.1 * travel - driver.position.x) / dt,
          (3.41 + 0.84 * lift - 3.94 * lower - driver.position.y) / dt,
          0,
        );
      } else if (vehicle === 1) {
        if (gate && position > 0.14) {
          driver.removeShape(gate);
          gate = null;
        }
        driver.angularVelocity.z =
          (position * 1.04 -
            2 * Math.atan2(driver.quaternion.z, driver.quaternion.w)) /
          dt;
      } else if (vehicle === 3) {
        driver.velocity.x = (0.26 + position * 2.55 - driver.position.x) / dt;
      } else if (vehicle === 4) {
        if (spraying && tick % 2 === 0) {
          const b = bodies[(tick / 2) % 36];
          b.wakeUp();
          b.position.set(0.81, 2.46, 0);
          b.velocity.set(
            1 + 4.75 * position,
            0.08,
            1.55 * Math.sin(tick * 0.21),
          );
        }
      } else if (!landed) {
        rope.distance = 6 - top - half - 1.95 + position * 1.95;
        if (position > 0.99 && bodies[0].position.y <= top + half + 0.025) {
          world.removeConstraint(rope);
          landed = true;
        }
      }
      world.step(dt);
      if (vehicle === 0) {
        state.progress = position;
        if (transfer) {
          // Guide the falling load into the smaller truck bed.
          for (let j = 0; j < state.released; j++) {
            const b = loadInBucket[j];
            const slot = j < 3 ? 4.05 : 4.5;
            b.velocity.x = (slot - b.position.x) * 12;
            if (b.position.y <= 2) {
              b.position.y = 2;
              b.velocity.y = 0;
            }
          }
        }
        state.done =
          state.released === loadInBucket.length &&
          position > 0.95 &&
          loadInBucket.every((b) =>
            transfer
              ? b.position.y === 2 && b.position.x > 3.91
              : b.position.y < 1.3,
          );
      } else if (crate) {
        state.progress = position;
        state.done = driver.position.y < 0.33;
      } else if (vehicle === 1) {
        const emptied =
          bodies.filter((b) => b.position.y < 1).length / bodies.length;
        returning ||= touched && emptied === 1;
        state.progress = returning ? 1 - 0.2 * position : emptied * 0.8;
        state.done =
          returning &&
          position < 0.005 &&
          bodies.every((b) => Math.abs(b.velocity.y) < 0.4);
      } else if (vehicle === 3) {
        state.progress = Math.min(
          position / 0.93,
          bodies.filter((b) => b.position.x > 2.62).length / 17,
        );
        state.done = state.progress >= 1;
      } else if (vehicle === 4) {
        state.progress = wet.reduce((a, b) => a + b) / 20;
        state.done = state.progress === 1;
      } else {
        state.progress = position;
        state.done =
          landed &&
          Math.abs(bodies[0].position.y - top - half) < 0.02 &&
          Math.abs(bodies[0].velocity.y) < 0.07;
      }
      state.done &&= touched;
    },
  };
  return state;
}
