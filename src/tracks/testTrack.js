import { config } from '../config.js';

export const trackTileKey = tile => `${tile.x},${tile.y}`;

export function drawGround(graphics) {
  const width = 10000, height = 80;
  const x = config.spawn.x, y = config.spawn.y + 140;
  graphics.fillStyle(config.trackColor).fillRect(x - width / 2, y - height / 2, width, height);
  graphics.fillStyle(0xe9b86c).fillRect(x - width / 2, y - height / 2, width, 6);
}

export function drawTrackTile(graphics, tile) {
  const x = config.spawn.x + tile.x * config.gridSize;
  const y = config.spawn.y + tile.y * config.gridSize;
  graphics.fillStyle(config.trackColor).fillRect(x - config.gridSize / 2, y - 6, config.gridSize, 12);
  graphics.fillStyle(0xe9b86c).fillRect(x - config.gridSize / 2, y - 6, config.gridSize, 3);
}

export function addTrackTile(scene, tile) {
  const x = config.spawn.x + tile.x * config.gridSize;
  const y = config.spawn.y + tile.y * config.gridSize;
  return scene.matter.add.rectangle(x, y, config.gridSize, 12, { isStatic: true, friction: 0.9 });
}

export function createCustomTrack(scene, tiles = []) {
  const graphics = scene.add.graphics();
  const groundWidth = 10000, groundHeight = 80;
  const groundX = config.spawn.x, groundY = config.spawn.y + 140;
  scene.matter.add.rectangle(groundX, groundY, groundWidth, groundHeight, { isStatic: true, friction: 0.9 });
  drawGround(graphics);
  const bodies = new Map();
  for (const tile of tiles) {
    bodies.set(trackTileKey(tile), addTrackTile(scene, tile));
    drawTrackTile(graphics, tile);
  }
  return { graphics, bodies };
}
