import { config } from '../config.js';

export function drawGround(graphics) {
  const width = 10000, height = 80;
  const x = config.spawn.x, y = config.spawn.y + 140;
  graphics.fillStyle(config.trackColor).fillRect(x - width / 2, y - height / 2, width, height);
  graphics.fillStyle(0xe9b86c).fillRect(x - width / 2, y - height / 2, width, 6);
}

export function drawTrackLine(graphics, line) {
  const startX = config.spawn.x + line.x1, startY = config.spawn.y + line.y1;
  const endX = config.spawn.x + line.x2, endY = config.spawn.y + line.y2;
  graphics.lineStyle(14, config.trackColor).lineBetween(startX, startY, endX, endY);
  graphics.fillStyle(config.trackColor).fillCircle(startX, startY, 7).fillCircle(endX, endY, 7);
  graphics.lineStyle(3, 0xe9b86c).lineBetween(startX, startY - 4, endX, endY - 4);
}

export function addTrackLine(scene, line) {
  const startX = config.spawn.x + line.x1, startY = config.spawn.y + line.y1;
  const endX = config.spawn.x + line.x2, endY = config.spawn.y + line.y2;
  const length = Math.max(2, Math.hypot(endX - startX, endY - startY));
  const angle = Math.atan2(endY - startY, endX - startX);
  return scene.matter.add.rectangle((startX + endX) / 2, (startY + endY) / 2, length, 12, {
    isStatic: true, friction: 0.9, angle,
  });
}

export function createCustomTrack(scene, lines = []) {
  const graphics = scene.add.graphics();
  const groundWidth = 10000, groundHeight = 80;
  const groundX = config.spawn.x, groundY = config.spawn.y + 140;
  scene.matter.add.rectangle(groundX, groundY, groundWidth, groundHeight, { isStatic: true, friction: 0.9 });
  drawGround(graphics);
  const bodies = lines.map(line => addTrackLine(scene, line));
  lines.forEach(line => drawTrackLine(graphics, line));
  return { graphics, bodies };
}
