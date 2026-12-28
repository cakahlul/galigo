import { DistanceConstraint, World, Body, Vec3, Box, Sphere } from "cannon-es";

const dt = 1 / 60;
export const stroke = (t) => Math.sin(Math.PI * Math.min(1, t * 1.5)) ** 2;
export const duration = 3600;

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
  const stick = 0.78 - 0.71 * pull + 0.71 * reset;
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
export function simulation(vehicle, impact) {
  const world = new World({ gravity: new Vec3(0, -9.81, 0), allowSleep: true });
  world.defaultContactMaterial.friction = 0.48;
  world.defaultContactMaterial.restitution = 0.09;
  const bodies = [];
  function add(shape, x, y, z, mass = 0) {
    const b = new Body({
      mass,
      shape,
      position: new Vec3(x, y, z),
      linearDamping: 0.18,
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
  let driver;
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
    driver = add(new Sphere(0.02), 2.13, 3.74, -0.44);
    const load = add(new Box(new Vec3(0.5, 0.42, 0.5)), 2.13, 1.14, -0.44, 4);
    load.linearDamping = 0.73;
    load.fixedRotation = true;
    load.updateMassProperties();
    world.addConstraint(new DistanceConstraint(driver, load, 2.6));
  } else if (vehicle === 4) {
    for (let j = 0; j < 9; j++)
      add(
        new Box(new Vec3(0.29, 0.31, 0.34)),
        3.15,
        0.32 + 0.63 * Math.floor(j / 3),
        0.7 * ((j % 3) - 1),
        0.48,
      );
    for (let j = 0; j < 36; j++) {
      const drop = add(new Sphere(0.102), 0, -10 - j, 0, 0.115);
      drop.collisionFilterGroup = 2;
      drop.collisionFilterMask = 1;
      drop.linearDamping = 0.02;
      drop.sleep();
    }
  } else if (vehicle === 3) {
    driver = add(new Box(new Vec3(0.135, 0.72, 1.59)), 0.26, 0.75, 0);
    for (let j = 0; j < 12; j++)
      add(
        new Box(new Vec3(0.365, 0.315, 0.485)),
        2.1,
        0.32 + Math.floor(j / 3) * 0.65,
        (j % 3) - 1,
        2,
      );
  } else {
    driver = add(new Box(new Vec3(1.315, 0.08, 1.115)), -0.55, 1.79, 0);
    driver.shapeOffsets[0].set(1.18, 1.23, 0);
    driver.addShape(
      new Box(new Vec3(0.08, 0.42, 1.1)),
      new Vec3(2.56, 1.65, 0),
    );
    driver.updateBoundingRadius();
    for (let j = 0; j < 24; j++) {
      const b = add(
        new Sphere(0.219),
        -0.42 + (j % 6) * 0.45,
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
  let step = 0;
  return {
    bodies,
    advance(t) {
      while (step < Math.round((t * duration) / 1000 / dt)) {
        const time = (++step * dt * 1000) / duration;
        const amount = stroke(time);
        if (vehicle === 0 || vehicle === 2) {
          const angle = 0.48 * amount;
          const pose =
            vehicle === 0
              ? excavator(time)
              : {
                  x: -0.96 + 3.09 * Math.cos(angle) - 1.93 * Math.sin(angle),
                  y: 1.81 + 3.09 * Math.sin(angle) + 1.93 * Math.cos(angle),
                };
          driver.velocity.x = (pose.x - driver.position.x) / dt;
          driver.velocity.y = (pose.y - driver.position.y) / dt;
          if (vehicle === 0)
            driver.angularVelocity.z =
              (pose.curl -
                2 * Math.atan2(driver.quaternion.z, driver.quaternion.w)) /
              dt;
        } else if (vehicle === 4) {
          if (step % 2 === 0 && step <= 156) {
            const drop = bodies[9 + ((step / 2) % 36)];
            drop.wakeUp();
            drop.position.set(0.81, 2.46, 0);
            drop.velocity.set(
              4.1,
              0.3 + Math.sin(time * 14) * 0.68,
              1.5 * Math.sin(time * 19),
            );
          }
        } else if (vehicle === 3)
          driver.velocity.x = (0.26 + 2.55 * amount - driver.position.x) / dt;
        else {
          const angle =
            2 * Math.atan2(driver.quaternion.z, driver.quaternion.w);
          driver.angularVelocity.z = (0.94 * amount - angle) / dt;
        }
        world.step(dt);
      }
    },
  };
}
