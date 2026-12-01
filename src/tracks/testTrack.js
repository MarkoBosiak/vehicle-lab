import { config } from '../config.js';

export const trackWidth = 3400;

export function createTestTrack(scene) {
  const graphics = scene.add.graphics();
  const sections = [
    { x: 1700, y: 580, width: 3400, height: 80, angle: 0 },
    { x: 820, y: 516, width: 310, height: 28, angle: -0.15 },
    { x: 1150, y: 514, width: 160, height: 32, angle: 0 },
  ];
  for (const section of sections) {
    scene.matter.add.rectangle(section.x, section.y, section.width, section.height, {
      isStatic: true, angle: section.angle, friction: 0.9,
    });
    graphics.save();
    graphics.translateCanvas(section.x, section.y);
    graphics.rotateCanvas(section.angle);
    graphics.fillStyle(config.trackColor);
    graphics.fillRect(-section.width / 2, -section.height / 2, section.width, section.height);
    graphics.fillStyle(0xe9b86c);
    graphics.fillRect(-section.width / 2, -section.height / 2, section.width, 6);
    graphics.fillStyle(0x5c4235, 0.3);
    for (let x = -section.width / 2 + 12; x < section.width / 2; x += 38) {
      graphics.fillRoundedRect(x, -section.height / 2 + 16, 14, 4, 2);
    }
    graphics.restore();
  }
  scene.matter.add.rectangle(-30, 300, 60, 1200, { isStatic: true });
  scene.matter.add.rectangle(trackWidth + 30, 300, 60, 1200, { isStatic: true });
  // Signs are visual landmarks; they do not add gameplay rules.
  scene.add.text(640, 430, 'TEST RAMP', { fontFamily: 'monospace', fontSize: '13px', color: '#76553d', backgroundColor: '#f7e6bd', padding: { x: 10, y: 7 } });
}
