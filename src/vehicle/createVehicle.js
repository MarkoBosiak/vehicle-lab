import { config } from '../config.js';
import { validateDesign } from './design.js';

// A rigid chassis + wheel constraints is deliberately simpler than breakable parts.
export function createVehicle(scene, design, origin = config.spawn) {
  const error = validateDesign(design);
  if (error) throw new Error(error);
  const { bodies: Bodies, body: Body } = scene.matter;
  const group = Body.nextGroup(true); // Parts of this vehicle do not collide with each other.
  const frameParts = design.filter(part => part.type === 'frame');
  const blocks = frameParts.map(part => Bodies.rectangle(
    origin.x + part.x * config.gridSize,
    origin.y + part.y * config.gridSize,
    config.gridSize, config.gridSize,
    { density: 0.002, friction: 0.6, collisionFilter: { group } },
  ));
  const boosterParts = design.filter(part => part.type === 'booster');
  const boosterBodies = boosterParts.map(part => Bodies.rectangle(
    origin.x + part.x * config.gridSize,
    origin.y + part.y * config.gridSize,
    config.gridSize * 0.8, config.gridSize * 0.7,
    { density: 0.001, friction: 0.6, collisionFilter: { group } },
  ));
  const chassis = Body.create({ parts: [...blocks, ...boosterBodies], friction: 0.6, collisionFilter: { group } });
  scene.matter.world.add(chassis);
  // Compound bodies use their center of mass as their local origin.
  const blockOffsets = blocks.map(block => ({ x: block.position.x - chassis.position.x, y: block.position.y - chassis.position.y }));
  const wheels = design.filter(part => part.type === 'wheel').map(part => {
    const x = origin.x + part.x * config.gridSize;
    const y = origin.y + part.y * config.gridSize;
    const wheel = scene.matter.add.circle(x, y, config.wheelRadius, {
      density: 0.003, friction: 1, frictionStatic: 2, frictionAir: 0.008,
      restitution: 0.05, collisionFilter: { group },
    });
    // Softer axle constraints avoid injecting energy when the tires hit the floor.
    scene.matter.add.constraint(chassis, wheel, 0, 0.2, {
      pointA: { x: x - chassis.position.x, y: y - chassis.position.y },
      pointB: { x: 0, y: 0 },
      damping: 0.05,
    });
    return wheel;
  });
  const boosterOffsets = boosterBodies.map((body, index) => ({
    x: body.position.x - chassis.position.x,
    y: body.position.y - chassis.position.y,
    rotation: boosterParts[index].x > 0 ? Math.PI : 0,
  }));
  return { chassis, wheels, blockOffsets, boosterOffsets };
}
