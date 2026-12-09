import { config } from '../config.js';

// Rendering stays separate from the important physics and design data.
export function loadVehicleArt(scene) {
  for (const name of ['frame', 'wheel', 'desert-background']) {
    if (!scene.textures.exists(name)) scene.load.image(name, `assets/${name}.png`);
  }
}

export function createVehicleArt(scene, vehicle) {
  const boosters = vehicle.boosterOffsets.map(() => {
    const body = scene.add.rectangle(0, 0, config.gridSize * 0.62, config.gridSize * 0.46, 0xe8753f).setStrokeStyle(3, 0x713b2b);
    const nozzle = scene.add.rectangle(0, 0, config.gridSize * 0.22, config.gridSize * 0.3, 0x48515b).setStrokeStyle(2, 0x202832);
    const core = scene.add.rectangle(0, 0, config.gridSize * 0.16, config.gridSize * 0.12, 0xffd166);
    const container = scene.add.container(0, 0, [body, nozzle, core]);
    nozzle.setPosition(-config.gridSize * 0.32, 0);
    core.setPosition(config.gridSize * 0.08, 0);
    return container;
  });
  return {
    frames: vehicle.blockOffsets.map(() => scene.add.image(0, 0, 'frame').setDisplaySize(config.gridSize * 1.22, config.gridSize * 1.22)),
    wheels: vehicle.wheels.map(() => scene.add.image(0, 0, 'wheel').setDisplaySize(config.wheelRadius * 2.04, config.wheelRadius * 2.04)),
    boosters,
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
