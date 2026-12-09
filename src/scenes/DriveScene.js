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
    const background = this.add.image(0, 0, 'desert-background').setScrollFactor(0);
    // Keep the same visible world height on any window size, without stretching physics.
    const resize = ({ width, height }) => {
      const zoom = height / config.height;
      this.cameras.main.setZoom(zoom);
      background.setPosition(width / 2, height / 2).setDisplaySize(width / zoom, height / zoom);
    };
    resize(this.scale.gameSize);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));
    createTestTrack(this);
    this.vehicle = createVehicle(this, this.registry.get('design') ?? starterDesign);
    this.art = createVehicleArt(this, this.vehicle);
    this.keys = this.input.keyboard.addKeys({ left: 'A', right: 'D', arrowLeft: 'LEFT', arrowRight: 'RIGHT', brake: 'SPACE', boost: 'SHIFT', reset: 'R' }, false);
    this.boosterCharge = this.vehicle.boosterOffsets.length ? config.boosterPower : 0;
    this.boosterMeter = this.add.graphics().setScrollFactor(0).setDepth(10);
    this.boosterLabel = this.add.text(0, 0, '', { color: '#263f36', fontFamily: 'system-ui, sans-serif', fontSize: '13px', backgroundColor: '#fff9e9', padding: { x: 8, y: 5 } }).setScrollFactor(0).setDepth(10);
    this.drawBoosterMeter();
    const meterResize = ({ width, height }) => {
      this.boosterMeterPosition = { x: width - 260, y: height - 54 };
      this.drawBoosterMeter();
    };
    this.scale.on('resize', meterResize);
    this.events.once('shutdown', () => this.scale.off('resize', meterResize));
    this.cameras.main.setBounds(0, -240, trackWidth, 840);
    updateVehicleArt(this.art, this.vehicle);
  }

  update(_time, delta) {
    const { Body } = Phaser.Physics.Matter.Matter;
    if (Phaser.Input.Keyboard.JustDown(this.keys.reset)) { this.scene.restart(); return; }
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
    if (this.keys.boost.isDown && this.boosterCharge > 0) {
      const boostDirection = direction || (chassis.velocity.x < 0 ? -1 : 1);
      chassis.force.x += boostDirection * config.boosterForce;
      this.boosterCharge = Math.max(0, this.boosterCharge - delta / 1000);
      this.drawBoosterMeter();
    }
    this.cameras.main.centerOn(chassis.position.x + 180, Math.min(350, chassis.position.y - 100));
    updateVehicleArt(this.art, this.vehicle);
  }

  drawBoosterMeter() {
    if (!this.boosterMeter) return;
    const x = this.boosterMeterPosition?.x ?? this.scale.width - 260;
    const y = this.boosterMeterPosition?.y ?? this.scale.height - 54;
    const width = 240, height = 24;
    const ratio = Phaser.Math.Clamp(this.boosterCharge / config.boosterPower, 0, 1);
    this.boosterMeter.clear().fillStyle(0xffffff, 0.85).fillRoundedRect(x, y, width, height, 5)
      .lineStyle(2, 0x263f36).strokeRoundedRect(x, y, width, height, 5);
    if (ratio > 0) this.boosterMeter.fillStyle(0xfe795d).fillRoundedRect(x + 3, y + 3, (width - 6) * ratio, height - 6, 3);
    const energy = Math.round(ratio * 100);
    this.boosterLabel.setPosition(x, y - 30).setText(this.vehicle.boosterOffsets.length ? `Booster energy: ${energy}%` : 'No booster installed');
  }
}
