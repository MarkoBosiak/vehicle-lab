import Phaser from 'phaser';
import { config } from '../config.js';

// Workshop scaffold. Keep editable designs as plain data.
export class WorkshopScene extends Phaser.Scene {
  constructor() { super('Workshop'); }
  create() {
    this.cameras.main.setBackgroundColor('#eee8da');
    const grid = this.add.graphics();
    const resize = ({ width, height }) => {
      grid.clear().lineStyle(1, 0xd8d1c0);
      for (let x = 0; x < width; x += config.gridSize) grid.lineBetween(x, 0, x, height);
      for (let y = 0; y < height; y += config.gridSize) grid.lineBetween(0, y, width, y);
    };
    resize(this.scale.gameSize);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));
  }
}
