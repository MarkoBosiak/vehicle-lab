import { config } from '../config.js';

export function createCustomTrack(scene, tiles = []) {
  const graphics = scene.add.graphics();
  for (const tile of tiles) {
    const x = config.spawn.x + tile.x * config.gridSize;
    const y = config.spawn.y + tile.y * config.gridSize;
    const width = config.gridSize, height = 12;
    scene.matter.add.rectangle(x, y, width, height, { isStatic: true, friction: 0.9 });
    graphics.fillStyle(config.trackColor).fillRect(x - width / 2, y - height / 2, width, height);
    graphics.fillStyle(0xe9b86c).fillRect(x - width / 2, y - height / 2, width, 3);
  }
}
