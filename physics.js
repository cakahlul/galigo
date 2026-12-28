import { World, Body, Vec3, Box, Sphere } from "cannon-es";

const dt = 1 / 60;
export const stroke = (t) => Math.sin(Math.PI * Math.min(1, t * 1.5)) ** 2;
export const duration = 3600;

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
  if (vehicle === 3) {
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
  driver.type = Body.KINEMATIC;
  driver.allowSleep = false;
  let step = 0;
  return {
    bodies,
    advance(t) {
      while (step < Math.round((t * duration) / 1000 / dt)) {
        const amount = stroke((++step * dt * 1000) / duration);
        if (vehicle === 3)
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
