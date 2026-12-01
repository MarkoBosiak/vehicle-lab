import Phaser from 'phaser';
import { config } from '../config.js';

// Workshop scaffold. Keep editable designs as plain data.
export class WorkshopScene extends Phaser.Scene {
  constructor() { super('Workshop'); }
  create() {
    this.cameras.main.setBackgroundColor('#eee8da');
    const grid = this.add.graphics().lineStyle(1, 0xd8d1c0);
    for (let x = 0; x < config.width; x += config.gridSize) grid.lineBetween(x, 0, x, config.height);
    for (let y = 0; y < config.height; y += config.gridSize) grid.lineBetween(0, y, config.width, y);
    this.add.text(40, 40, 'Your next invention starts here.', { fontFamily: 'sans-serif', fontSize: '24px', color: '#26453d' });
  }
}
