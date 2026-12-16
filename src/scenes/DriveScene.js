import Phaser from 'phaser';
import { config } from '../config.js';
import { starterDesign } from '../vehicle/parts.js';
import { createVehicle } from '../vehicle/createVehicle.js';
import { applyBoost } from '../vehicle/boost.js';
import { addTrackTile, createCustomTrack, drawGround, drawTrackTile, trackTileKey } from '../tracks/testTrack.js';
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
    this.trackTiles = this.loadTrackTiles();
    this.customTrack = createCustomTrack(this, this.trackTiles);
    this.trackMode = null;
    this.trackPointerHandler = pointer => this.editTrackAt(pointer);
    this.input.on('pointerdown', this.trackPointerHandler);
    this.events.once('shutdown', () => this.input.off('pointerdown', this.trackPointerHandler));
    this.vehicle = createVehicle(this, this.registry.get('design') ?? starterDesign);
    this.art = createVehicleArt(this, this.vehicle);
    this.keys = this.input.keyboard.addKeys({ left: 'A', right: 'D', arrowLeft: 'LEFT', arrowRight: 'RIGHT', brake: 'SPACE', boost: 'SHIFT', reset: 'R' }, false);
    this.boosterCharge = this.vehicle.boosterOffsets.length ? config.boosterPower : 0;
    this.boosterMeter = document.querySelector('#booster-energy');
    this.boosterLabel = document.querySelector('#booster-energy-label');
    this.boosterFill = document.querySelector('#booster-energy-fill');
    this.driveTimer = document.querySelector('#drive-timer');
    this.elapsedDriveTime = 0;
    this.driveTimerStarted = false;
    this.driveTimer.hidden = false;
    this.updateDriveTimer();
    this.boosterMeter.hidden = false;
    this.drawBoosterMeter();
    this.events.once('shutdown', () => {
      this.boosterMeter.hidden = true;
      this.driveTimer.hidden = true;
    });
    this.cameras.main.setBounds(-5000, -1500, 10000, 3000);
    updateVehicleArt(this.art, this.vehicle);
  }

  update(_time, delta) {
    if (this.keys.left.isDown || this.keys.right.isDown || this.keys.arrowLeft.isDown || this.keys.arrowRight.isDown || this.keys.boost.isDown) {
      this.driveTimerStarted = true;
    }
    if (this.driveTimerStarted) this.elapsedDriveTime += delta;
    this.updateDriveTimer();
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
      applyBoost(chassis, config.boosterForce);
      this.boosterCharge = Math.max(0, this.boosterCharge - delta / 1000);
      this.drawBoosterMeter();
    }
    this.cameras.main.centerOn(chassis.position.x + 180, Math.min(350, chassis.position.y - 100));
    updateVehicleArt(this.art, this.vehicle);
  }

  drawBoosterMeter() {
    if (!this.boosterMeter) return;
    const ratio = Phaser.Math.Clamp(this.boosterCharge / config.boosterPower, 0, 1);
    const energy = Math.round(ratio * 100);
    this.boosterLabel.textContent = `Booster energy: ${energy}%`;
    this.boosterFill.style.width = `${energy}%`;
  }

  setTrackMode(mode) {
    this.trackMode = this.trackMode === mode ? null : mode;
    for (const [id, buttonMode] of [['build-track', 'build'], ['erase-track', 'erase']]) {
      const button = document.querySelector(`#${id}`);
      button.setAttribute('aria-pressed', String(this.trackMode === buttonMode));
    }
  }

  loadTrackTiles() {
    try {
      const tiles = JSON.parse(localStorage.getItem('vehicle-lab-track'));
      return Array.isArray(tiles) ? tiles.filter(tile => Number.isInteger(tile?.x) && Number.isInteger(tile?.y)) : [];
    } catch {
      return [];
    }
  }

  saveTrackTiles() {
    localStorage.setItem('vehicle-lab-track', JSON.stringify(this.trackTiles));
    this.registry.set('track', this.trackTiles.map(tile => ({ ...tile })));
  }

  editTrackAt(pointer) {
    if (!this.trackMode) return;
    const tile = {
      x: Math.round((pointer.worldX - config.spawn.x) / config.gridSize),
      y: Math.round((pointer.worldY - config.spawn.y) / config.gridSize),
    };
    const index = this.trackTiles.findIndex(existing => trackTileKey(existing) === trackTileKey(tile));
    if (this.trackMode === 'build' && index < 0) {
      this.trackTiles.push(tile);
      this.customTrack.bodies.set(trackTileKey(tile), addTrackTile(this, tile));
    } else if (this.trackMode === 'erase' && index >= 0) {
      const [removed] = this.trackTiles.splice(index, 1);
      this.matter.world.remove(this.customTrack.bodies.get(trackTileKey(removed)));
      this.customTrack.bodies.delete(trackTileKey(removed));
    } else {
      return;
    }
    this.customTrack.graphics.clear();
    drawGround(this.customTrack.graphics);
    this.trackTiles.forEach(savedTile => drawTrackTile(this.customTrack.graphics, savedTile));
    this.saveTrackTiles();
  }

  updateDriveTimer() {
    const totalSeconds = Math.floor(this.elapsedDriveTime / 1000);
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    this.driveTimer.textContent = `${minutes}:${seconds}`;
  }
}
