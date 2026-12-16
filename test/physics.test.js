import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createVehicle } from '../src/vehicle/createVehicle.js';
import { starterDesign } from '../src/vehicle/parts.js';
import { config } from '../src/config.js';
import { applyBoost } from '../src/vehicle/boost.js';

const require = createRequire(import.meta.url);
const base = 'phaser/src/physics/matter-js/lib/';
const Body = require(base + 'body/Body.js');
const Bodies = require(base + 'factory/Bodies.js');
const Engine = require(base + 'core/Engine.js');
const Composite = require(base + 'body/Composite.js');
const Constraint = require(base + 'constraint/Constraint.js');

function makeSimulation(design = starterDesign) {
  const engine = Engine.create({ gravity: { y: config.gravity }, positionIterations: 10, velocityIterations: 8 });
  const add = object => { Composite.add(engine.world, object); return object; };
  add(Bodies.rectangle(1700, 580, 3400, 80, { isStatic: true, friction: 0.9 }));
  // The small adapter exposes the same Matter factories used by the real scene.
  const scene = { matter: {
    body: Body, bodies: Bodies, world: { add },
    add: {
      circle: (...args) => add(Bodies.circle(...args)),
      constraint: (bodyA, bodyB, length, stiffness, options) => add(Constraint.create({ ...options, bodyA, bodyB, length, stiffness })),
    },
  } };
  return { engine, vehicle: createVehicle(scene, design) };
}

test('booster is included as a collision part on the vehicle body', () => {
  const design = [...starterDesign, { type: 'booster', x: 2, y: 0 }];
  const { vehicle } = makeSimulation(design);
  assert.equal(vehicle.boosterOffsets.length, 1);
  assert.equal(vehicle.boosterOffsets[0].rotation, Math.PI);
  assert.equal(vehicle.chassis.parts.length, 5); // Compound root, three frames, and booster hitbox.
});

test('idle buggy settles on the floor without spinning or launching itself', () => {
  const { engine, vehicle } = makeSimulation();
  for (let frame = 0; frame < 600; frame++) Engine.update(engine, 1000 / 60);
  assert.ok(Math.abs(vehicle.chassis.position.x - config.spawn.x) < 2);
  assert.ok(Math.abs(vehicle.chassis.angle) < 0.1);
  assert.ok(vehicle.chassis.position.y > 460 && vehicle.chassis.position.y < 500);
  for (const wheel of vehicle.wheels) assert.ok(wheel.position.y > 510 && wheel.position.y < 525);
});

test('powered wheels move the attached chassis forward', () => {
  const { engine, vehicle } = makeSimulation();
  for (let frame = 0; frame < 120; frame++) Engine.update(engine, 1000 / 60);
  const startX = vehicle.chassis.position.x;
  for (let frame = 0; frame < 180; frame++) {
    for (const wheel of vehicle.wheels) Body.setAngularVelocity(wheel, 0.15);
    Engine.update(engine, 1000 / 60);
  }
  assert.ok(vehicle.chassis.position.x > startX + 100);
  assert.ok(Number.isFinite(vehicle.chassis.angle));
});

test('airborne boost accelerates along the rotated nose without spinning the body', () => {
  for (const [angle, xDirection, yDirection] of [[0, 1, 0], [-Math.PI / 2, 0, -1], [Math.PI, -1, 0]]) {
    const engine = Engine.create({ gravity: { x: 0, y: 0 } });
    const chassis = Bodies.rectangle(0, 0, 120, 40, { frictionAir: 0 });
    Body.setAngle(chassis, angle);
    Composite.add(engine.world, chassis);
    applyBoost(chassis, config.boosterForce);
    Engine.update(engine, 1000 / 60);
    if (xDirection) assert.ok(chassis.velocity.x * xDirection > 0);
    else assert.ok(Math.abs(chassis.velocity.x) < 1e-8);
    if (yDirection) assert.ok(chassis.velocity.y * yDirection > 0);
    else assert.ok(Math.abs(chassis.velocity.y) < 1e-8);
    assert.ok(Math.abs(chassis.angularVelocity) < 1e-8);
  }
});
