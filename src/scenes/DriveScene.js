import Phaser from 'phaser';
import { config } from '../config.js';
import { starterDesign } from '../vehicle/parts.js';
import { createVehicle } from '../vehicle/createVehicle.js';
import { applyBoost } from '../vehicle/boost.js';
import { addTrackLine, createCustomTrack, drawGround, drawTrackLine } from '../tracks/testTrack.js';
import { loadVehicleArt, createVehicleArt, updateVehicleArt } from '../vehicle/vehicleArt.js';
import { playSound } from '../audio.js';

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
    this.trackLines = this.loadTrackLines();
    this.customTrack = createCustomTrack(this, this.trackLines);
    this.cameraFollow = true;
    document.querySelector('#camera-follow').setAttribute('aria-pressed', 'true');
    this.trackMode = null;
    this.lastTrackPoint = null;
    this.trackStrokeChanged = false;
    this.trackPointerHandler = pointer => {
      if (this.trackMode) {
        this.lastTrackPoint = null;
        this.trackStrokeChanged = false;
        playSound(this.trackMode === 'build' ? 'track' : 'erase');
        this.drawTrackLine(pointer);
      } else if (!this.cameraFollow) {
        this.cameraDrag = { id: pointer.id, x: pointer.x, y: pointer.y };
        this.game.canvas.style.cursor = 'grabbing';
      }
    };
    this.trackMoveHandler = pointer => {
      if (!pointer.isDown) return;
      if (this.trackMode) {
        this.drawTrackLine(pointer);
      } else if (this.cameraDrag?.id === pointer.id && !this.cameraFollow) {
        const zoom = this.cameras.main.zoom;
        this.cameras.main.scrollX -= (pointer.x - this.cameraDrag.x) / zoom;
        this.cameras.main.scrollY -= (pointer.y - this.cameraDrag.y) / zoom;
        this.cameraDrag.x = pointer.x;
        this.cameraDrag.y = pointer.y;
      }
    };
    this.trackUpHandler = pointer => {
      this.finishTrackStroke();
      if (this.cameraDrag?.id === pointer.id) {
        this.cameraDrag = null;
        this.game.canvas.style.cursor = this.cameraFollow ? 'default' : 'grab';
      }
    };
    this.input.on('pointerdown', this.trackPointerHandler);
    this.input.on('pointermove', this.trackMoveHandler);
    this.input.on('pointerup', this.trackUpHandler);
    this.events.once('shutdown', () => {
      this.finishTrackStroke();
      this.input.off('pointerdown', this.trackPointerHandler);
      this.input.off('pointermove', this.trackMoveHandler);
      this.input.off('pointerup', this.trackUpHandler);
      this.game.canvas.style.cursor = 'default';
    });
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
      if (Phaser.Input.Keyboard.JustDown(this.keys.boost)) playSound('boost');
      applyBoost(chassis, config.boosterForce);
      this.boosterCharge = Math.max(0, this.boosterCharge - delta / 1000);
      this.drawBoosterMeter();
    }
    if (this.cameraFollow) this.cameras.main.centerOn(chassis.position.x + 180, Math.min(350, chassis.position.y - 100));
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
    this.finishTrackStroke();
    this.cameraDrag = null;
    this.trackMode = mode;
    for (const [id, buttonMode] of [['build-track', 'build'], ['erase-track', 'erase']]) {
      const button = document.querySelector(`#${id}`);
      button.setAttribute('aria-pressed', String(this.trackMode === buttonMode));
    }
  }

  toggleCameraFollow() {
    this.cameraFollow = !this.cameraFollow;
    this.cameraDrag = null;
    this.game.canvas.style.cursor = this.cameraFollow ? 'default' : 'grab';
    document.querySelector('#camera-follow').setAttribute('aria-pressed', String(this.cameraFollow));
  }

  toggleTrackMode(mode) {
    this.setTrackMode(this.trackMode === mode ? null : mode);
  }

  loadTrackLines() {
    try {
      const saved = JSON.parse(localStorage.getItem('vehicle-lab-track'));
      if (!Array.isArray(saved)) return [];
      return saved.flatMap(item => {
        if ([item?.x1, item?.y1, item?.x2, item?.y2].every(Number.isFinite)) return [item];
        if (Number.isInteger(item?.x) && Number.isInteger(item?.y)) {
          const x = item.x * config.gridSize, y = item.y * config.gridSize;
          return [{ x1: x - config.gridSize / 2, y1: y, x2: x + config.gridSize / 2, y2: y }];
        }
        return [];
      });
    } catch {
      return [];
    }
  }

  drawTrackLine(pointer) {
    const point = { x: pointer.worldX - config.spawn.x, y: pointer.worldY - config.spawn.y };
    if (this.trackMode === 'erase') {
      this.eraseTrackAt(point);
      return;
    }
    if (!this.lastTrackPoint) {
      this.lastTrackPoint = point;
      return;
    }

    const distance = Math.hypot(point.x - this.lastTrackPoint.x, point.y - this.lastTrackPoint.y);
      const steps = Math.ceil(distance / 8);
    for (let step = 1; step <= steps; step++) {
      const nextPoint = {
        x: this.lastTrackPoint.x + (point.x - this.lastTrackPoint.x) * step / steps,
        y: this.lastTrackPoint.y + (point.y - this.lastTrackPoint.y) * step / steps,
      };
      const line = { x1: this.lastTrackPoint.x, y1: this.lastTrackPoint.y, x2: nextPoint.x, y2: nextPoint.y };
      this.trackLines.push(line);
      this.customTrack.bodies.push(addTrackLine(this, line));
      drawTrackLine(this.customTrack.graphics, line);
      this.lastTrackPoint = nextPoint;
      this.trackStrokeChanged = true;
    }
  }

  eraseTrackAt(point) {
    let erased = false;
    for (let index = this.trackLines.length - 1; index >= 0; index--) {
      const line = this.trackLines[index];
      const dx = line.x2 - line.x1, dy = line.y2 - line.y1;
      const lengthSquared = dx * dx + dy * dy;
      const amount = lengthSquared ? Phaser.Math.Clamp(((point.x - line.x1) * dx + (point.y - line.y1) * dy) / lengthSquared, 0, 1) : 0;
      const distance = Math.hypot(point.x - line.x1 - amount * dx, point.y - line.y1 - amount * dy);
      if (distance <= 20) {
        this.matter.world.remove(this.customTrack.bodies[index]);
        this.trackLines.splice(index, 1);
        this.customTrack.bodies.splice(index, 1);
        erased = true;
      }
    }
    if (erased) {
      this.trackStrokeChanged = true;
      this.redrawCustomTrack();
    }
  }

  clearTrack() {
    this.finishTrackStroke();
    this.customTrack.bodies.forEach(body => this.matter.world.remove(body));
    this.customTrack.bodies = [];
    this.trackLines = [];
    this.redrawCustomTrack();
    this.saveTrackLines();
  }

  redrawCustomTrack() {
    this.customTrack.graphics.clear();
    drawGround(this.customTrack.graphics);
    this.trackLines.forEach(line => drawTrackLine(this.customTrack.graphics, line));
  }

  finishTrackStroke() {
    if (this.trackStrokeChanged) this.saveTrackLines();
    this.trackStrokeChanged = false;
    this.lastTrackPoint = null;
  }

  saveTrackLines() {
    try {
      localStorage.setItem('vehicle-lab-track', JSON.stringify(this.trackLines));
      this.registry.set('track', this.trackLines.map(line => ({ ...line })));
    } catch {
      document.querySelector('#status').textContent = 'Could not save track in browser storage.';
    }
  }

  updateDriveTimer() {
    const totalSeconds = Math.floor(this.elapsedDriveTime / 1000);
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    this.driveTimer.textContent = `${minutes}:${seconds}`;
  }
}
