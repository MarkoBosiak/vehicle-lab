import { config } from '../config.js';

export function createCustomTrack(scene, tiles = []) {
  const graphics = scene.add.graphics();
  const groundWidth = 10000, groundHeight = 80;
  const groundX = config.spawn.x, groundY = config.spawn.y + 140;
  scene.matter.add.rectangle(groundX, groundY, groundWidth, groundHeight, { isStatic: true, friction: 0.9 });
  graphics.fillStyle(config.trackColor).fillRect(groundX - groundWidth / 2, groundY - groundHeight / 2, groundWidth, groundHeight);
  graphics.fillStyle(0xe9b86c).fillRect(groundX - groundWidth / 2, groundY - groundHeight / 2, groundWidth, 6);
  for (const tile of tiles) {
    const x = config.spawn.x + tile.x * config.gridSize;
    const y = config.spawn.y + tile.y * config.gridSize;
    const width = config.gridSize, height = 12;
    scene.matter.add.rectangle(x, y, width, height, { isStatic: true, friction: 0.9 });
    graphics.fillStyle(config.trackColor).fillRect(x - width / 2, y - height / 2, width, height);
    graphics.fillStyle(0xe9b86c).fillRect(x - width / 2, y - height / 2, width, 3);
  }
}
