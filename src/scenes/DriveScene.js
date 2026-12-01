import Phaser from 'phaser';
import { config } from '../config.js';
import { starterDesign } from '../vehicle/parts.js';
import { createVehicle } from '../vehicle/createVehicle.js';
import { createTestTrack, trackWidth } from '../tracks/testTrack.js';
import { loadVehicleArt, createVehicleArt, updateVehicleArt } from '../vehicle/vehicleArt.js';

export class DriveScene extends Phaser.Scene {
  constructor() { super('Drive'); }

  preload() { loadVehicleArt(this); }

  create() {
    this.add.image(config.width / 2, config.height / 2, 'desert-background')
      .setDisplaySize(config.width, config.height).setScrollFactor(0);
    createTestTrack(this);
    this.vehicle = createVehicle(this, this.registry.get('design') ?? starterDesign);
    this.art = createVehicleArt(this, this.vehicle);
    this.keys = this.input.keyboard.addKeys({ left: 'A', right: 'D', arrowLeft: 'LEFT', arrowRight: 'RIGHT', brake: 'SPACE', reset: 'R' }, false);
    this.input.keyboard.on('keydown-R', () => this.scene.restart());
    this.cameras.main.setBounds(0, -240, trackWidth, 840);
    this.cameras.main.setZoom(1.2);
    updateVehicleArt(this.art, this.vehicle);
  }

  update(_time, delta) {
    const { Body } = Phaser.Physics.Matter.Matter;
    const { chassis, wheels } = this.vehicle;
    const direction = Number(this.keys.right.isDown || this.keys.arrowRight.isDown)
      - Number(this.keys.left.isDown || this.keys.arrowLeft.isDown);
    for (const wheel of wheels) {
      if (this.keys.brake.isDown) Body.setAngularVelocity(wheel, wheel.angularVelocity * config.brakeStrength);
      else if (direction) Body.setAngularVelocity(wheel, Phaser.Math.Clamp(
        wheel.angularVelocity + direction * config.motorAcceleration * Math.min(delta, 33) / 16.67,
        -config.maxWheelSpeed, config.maxWheelSpeed,
      ));
    }
    if (chassis.position.y > 1100) { this.scene.restart(); return; }
    this.cameras.main.centerOn(chassis.position.x + 180, 350);
    updateVehicleArt(this.art, this.vehicle);
  }
}
