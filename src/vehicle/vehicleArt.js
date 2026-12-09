import { config } from '../config.js';

// Rendering stays separate from the important physics and design data.
export function loadVehicleArt(scene) {
  for (const name of ['frame', 'wheel', 'desert-background']) {
    if (!scene.textures.exists(name)) scene.load.image(name, `assets/${name}.png`);
  }
}

export function createVehicleArt(scene, vehicle) {
  return {
    frames: vehicle.blockOffsets.map(() => scene.add.image(0, 0, 'frame').setDisplaySize(config.gridSize * 1.22, config.gridSize * 1.22)),
    wheels: vehicle.wheels.map(() => scene.add.image(0, 0, 'wheel').setDisplaySize(config.wheelRadius * 2.04, config.wheelRadius * 2.04)),
    boosters: vehicle.boosterOffsets.map(() => scene.add.rectangle(0, 0, config.gridSize * 0.65, config.gridSize * 0.4, 0xfe795d).setStrokeStyle(3, 0x7d3527)),
  };
}

export function updateVehicleArt(art, vehicle) {
  const { chassis, blockOffsets, wheels, boosterOffsets } = vehicle;
  const cos = Math.cos(chassis.angle), sin = Math.sin(chassis.angle);
  art.frames.forEach((sprite, index) => {
    const offset = blockOffsets[index];
    sprite.setPosition(chassis.position.x + offset.x * cos - offset.y * sin, chassis.position.y + offset.x * sin + offset.y * cos);
    sprite.setRotation(chassis.angle);
  });
  art.wheels.forEach((sprite, index) => sprite.setPosition(wheels[index].position.x, wheels[index].position.y).setRotation(wheels[index].angle));
  art.boosters.forEach((sprite, index) => {
    const offset = boosterOffsets[index];
    sprite.setPosition(chassis.position.x + offset.x * cos - offset.y * sin, chassis.position.y + offset.x * sin + offset.y * cos).setRotation(chassis.angle);
  });
}
