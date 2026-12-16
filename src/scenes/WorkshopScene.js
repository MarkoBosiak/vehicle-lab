import Phaser from 'phaser';
import { config } from '../config.js';
import { parts, starterDesign } from '../vehicle/parts.js';
import { designCost } from '../vehicle/design.js';

const garageStorageKey = 'vehicle-lab-garage';
const trackStorageKey = 'vehicle-lab-track';

// Workshop scaffold. Keep editable designs as plain data.
export class WorkshopScene extends Phaser.Scene {
  constructor() { super('Workshop'); }
  create() {
    this.cameras.main.setBackgroundColor('#eee8da');
    this.design = (this.registry.get('design') ?? starterDesign).map(part => ({ ...part }));
    this.garageSlots = this.loadGarageSlots();
    if (!this.garageSlots) {
      this.garageSlots = [this.copyDesign(this.design), null, null, null, null];
      this.storeGarageSlots();
    }
    this.activeGarageSlot = 0;
    this.design = this.garageSlots[0] ? this.copyDesign(this.garageSlots[0]) : this.design;
    this.registry.set('design', this.copyDesign(this.design));
    this.trackTiles = this.loadTrackTiles();
    this.registry.set('track', this.copyTrack(this.trackTiles));
    this.undoStack = [];
    this.redoStack = [];
    this.selectedType = 'frame';
    const grid = this.add.graphics();
    this.art = this.add.graphics();
    this.trackArt = this.add.graphics().setDepth(1);
    this.origin = { x: 0, y: 0 };
    this.message = this.add.text(20, 122, '', {
      color: '#263f36', fontFamily: 'system-ui, sans-serif', fontSize: '15px',
      backgroundColor: '#fff9e9', padding: { x: 10, y: 7 },
    }).setDepth(2);

    const makeButton = (type, x, label, y = 70) => {
      const button = this.add.text(x, y, label, {
        color: '#263f36', fontFamily: 'system-ui, sans-serif', fontSize: '15px',
        fontStyle: 'bold', backgroundColor: '#fff9e9', padding: { x: 14, y: 10 },
      }).setOrigin(0, 0).setDepth(2).setInteractive({ useHandCursor: true });
      button.on('pointerdown', (_pointer, _localX, _localY, event) => {
        event.stopPropagation();
        if (['frame', 'wheel', 'erase', 'booster', 'track', 'erase-track'].includes(type)) {
          this.selectedType = type;
          this.updateControls();
        }
      });
      button.setData('type', type);
      return button;
    };
    this.buttons = [
      makeButton('frame', 20, 'Frame'),
      makeButton('wheel', 120, 'Wheel'),
      makeButton('erase', 220, 'Erase'),
      makeButton('booster', 620, 'Booster'),
      makeButton('track', 740, 'Track'),
      makeButton('erase-track', 850, 'Erase Track'),
    ];
    this.undoButton = makeButton('undo', 420, 'Undo');
    this.undoButton.on('pointerdown', () => this.undo());
    this.redoButton = makeButton('redo', 520, 'Redo');
    this.redoButton.on('pointerdown', () => this.redo());
    const clearButton = makeButton('clear', 320, 'Clear');
    clearButton.on('pointerdown', (_pointer, _localX, _localY, event) => {
      event.stopPropagation();
      this.selectedType = 'frame';
      this.applyDesign([]);
    });
    const clearTrackButton = makeButton('clear-track', 990, 'Clear Track');
    clearTrackButton.on('pointerdown', (_pointer, _localX, _localY, event) => {
      event.stopPropagation();
      this.trackTiles = [];
      this.saveTrackTiles();
      this.drawTrack();
      this.updateControls();
    });
    this.garageButtons = Array.from({ length: 5 }, (_, index) => {
      const button = makeButton(`garage-${index}`, 20 + index * 145, '', 165);
      button.on('pointerdown', () => this.selectGarageSlot(index));
      return button;
    });
    this.garagePreviewGraphics = this.add.graphics().setDepth(2);
    this.saveGarageButton = makeButton('save-garage', 780, 'Save', 165);
    this.saveGarageButton.on('pointerdown', () => this.saveGarageSlot());
    this.refreshGarageButtons();

    const resize = ({ width, height }) => {
      grid.clear().lineStyle(1, 0xd8d1c0);
      for (let x = 0; x < width; x += config.gridSize) grid.lineBetween(x, 0, x, height);
      for (let y = 0; y < height; y += config.gridSize) grid.lineBetween(0, y, width, y);
      this.origin = { x: Math.round(width / 2 / config.gridSize) * config.gridSize, y: Math.round(height / 2 / config.gridSize) * config.gridSize };
      this.drawDesign();
      this.drawTrack();
    };
    resize(this.scale.gameSize);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));
    this.placeHandler = pointer => this.placePart(pointer);
    this.input.on('pointerdown', this.placeHandler);
    this.events.once('shutdown', () => this.input.off('pointerdown', this.placeHandler));
    this.updateControls();
    this.drawDesign();
  }

  updateControls() {
    this.buttons.forEach(button => {
      button.setBackgroundColor(button.getData('type') === this.selectedType ? '#e9bd50' : '#fff9e9');
    });
    this.message.setText(this.selectedType === 'track' || this.selectedType === 'erase-track'
      ? `Track tool: ${this.selectedType === 'track' ? 'place' : 'erase'} | Tiles: ${this.trackTiles.length} | No budget`
      : `Selected: ${this.selectedType} | Parts: ${this.design.length} | Cost: ${designCost(this.design)} / ${config.budget}`);
    this.undoButton.setAlpha(this.undoStack.length ? 1 : 0.5);
    this.redoButton.setAlpha(this.redoStack.length ? 1 : 0.5);
  }

  copyDesign(design) {
    return design.map(part => ({ ...part }));
  }

  copyTrack(tiles) {
    return tiles.map(tile => ({ x: tile.x, y: tile.y }));
  }

  loadTrackTiles() {
    try {
      const saved = JSON.parse(localStorage.getItem(trackStorageKey));
      return Array.isArray(saved) ? saved.filter(tile => Number.isInteger(tile?.x) && Number.isInteger(tile?.y)) : [];
    } catch {
      return [];
    }
  }

  saveTrackTiles() {
    try {
      localStorage.setItem(trackStorageKey, JSON.stringify(this.trackTiles));
      this.registry.set('track', this.copyTrack(this.trackTiles));
      return true;
    } catch {
      this.message.setText('Could not save track. Browser storage may be unavailable.');
      return false;
    }
  }

  drawTrack() {
    if (!this.trackArt || !this.origin) return;
    this.trackArt.clear();
    for (const tile of this.trackTiles) {
      const x = this.origin.x + tile.x * config.gridSize;
      const y = this.origin.y + tile.y * config.gridSize;
      this.trackArt.fillStyle(config.trackColor).fillRect(x - config.gridSize / 2, y - 6, config.gridSize, 12);
      this.trackArt.fillStyle(0xe9b86c).fillRect(x - config.gridSize / 2, y - 6, config.gridSize, 3);
    }
  }

  editTrackTile(x, y) {
    const index = this.trackTiles.findIndex(tile => tile.x === x && tile.y === y);
    if (this.selectedType === 'track') {
      if (index < 0) this.trackTiles.push({ x, y });
    } else if (index >= 0) {
      this.trackTiles.splice(index, 1);
    }
    this.saveTrackTiles();
    this.drawTrack();
    this.updateControls();
  }

  loadGarageSlots() {
    try {
      const saved = JSON.parse(localStorage.getItem(garageStorageKey));
      return Array.isArray(saved) && saved.length === 5
        ? saved.map(design => Array.isArray(design) ? this.copyDesign(design) : null)
        : null;
    } catch {
      return null;
    }
  }

  storeGarageSlots() {
    try {
      localStorage.setItem(garageStorageKey, JSON.stringify(this.garageSlots));
      return true;
    } catch {
      this.message.setText('Could not save garage. Browser storage may be unavailable.');
      return false;
    }
  }

  refreshGarageButtons() {
    this.garageButtons.forEach((button, index) => {
      button.setText(`Slot ${index + 1}`);
      button.setBackgroundColor(index === this.activeGarageSlot ? '#e9bd50' : '#fff9e9');
    });
    this.drawGaragePreviews();
  }

  drawGaragePreviews() {
    if (!this.garagePreviewGraphics) return;
    const graphics = this.garagePreviewGraphics;
    graphics.clear();
    this.garageButtons.forEach((_button, index) => {
      const design = index === this.activeGarageSlot ? this.design : this.garageSlots[index];
      if (!design?.length) return;
      const x = 20 + index * 145 + 55;
      const y = 235;
      const minX = Math.min(...design.map(part => part.x));
      const maxX = Math.max(...design.map(part => part.x));
      const minY = Math.min(...design.map(part => part.y));
      const maxY = Math.max(...design.map(part => part.y));
      const scale = Math.min(10, 96 / (maxX - minX + 1), 38 / (maxY - minY + 1));
      graphics.fillStyle(0xfff9e9, 0.55).fillRoundedRect(x - 58, y - 28, 116, 56, 6);
      graphics.lineStyle(2, index === this.activeGarageSlot ? 0xb46a3c : 0x9c927e).strokeRoundedRect(x - 58, y - 28, 116, 56, 6);
      for (const part of design) {
        const px = x + (part.x - (minX + maxX) / 2) * scale;
        const py = y + (part.y - (minY + maxY) / 2) * scale;
        if (part.type === 'wheel') graphics.fillStyle(parts.wheel.color).fillCircle(px, py, Math.max(2, scale * 0.34));
        else if (part.type === 'booster') graphics.fillStyle(parts.booster.color).fillRect(px - scale * 0.4, py - scale * 0.25, scale * 0.8, scale * 0.5);
        else graphics.fillStyle(parts.frame.color).fillRect(px - scale * 0.42, py - scale * 0.42, scale * 0.84, scale * 0.84);
      }
    });
  }

  selectGarageSlot(index) {
    if (index === this.activeGarageSlot) return;
    this.garageSlots[this.activeGarageSlot] = this.design.length ? this.copyDesign(this.design) : null;
    if (!this.storeGarageSlots()) return;
    this.activeGarageSlot = index;
    this.design = this.garageSlots[index] ? this.copyDesign(this.garageSlots[index]) : [];
    this.undoStack = [];
    this.redoStack = [];
    this.registry.set('design', this.copyDesign(this.design));
    this.drawDesign();
    this.updateControls();
    this.refreshGarageButtons();
  }

  saveGarageSlot() {
    this.garageSlots[this.activeGarageSlot] = this.design.length ? this.copyDesign(this.design) : null;
    if (this.storeGarageSlots()) {
      this.refreshGarageButtons();
      this.message.setText(this.design.length
        ? `Saved car to slot ${this.activeGarageSlot + 1}.`
        : `Slot ${this.activeGarageSlot + 1} is empty.`);
    }
  }

  applyDesign(design) {
    if (JSON.stringify(this.design) === JSON.stringify(design)) return;
    this.undoStack.push(this.design.map(part => ({ ...part })));
    if (this.undoStack.length > 50) this.undoStack.shift();
    this.redoStack = [];
    this.design = design.map(part => ({ ...part }));
    this.registry.set('design', this.design.map(part => ({ ...part })));
    this.drawDesign();
    this.updateControls();
  }

  undo() {
    if (!this.undoStack.length) return;
    this.redoStack.push(this.design.map(part => ({ ...part })));
    this.design = this.undoStack.pop();
    this.registry.set('design', this.design.map(part => ({ ...part })));
    this.drawDesign();
    this.updateControls();
  }

  redo() {
    if (!this.redoStack.length) return;
    this.undoStack.push(this.design.map(part => ({ ...part })));
    this.design = this.redoStack.pop();
    this.registry.set('design', this.design.map(part => ({ ...part })));
    this.drawDesign();
    this.updateControls();
  }

  placePart(pointer) {
    const x = Math.round((pointer.worldX - this.origin.x) / config.gridSize);
    const y = Math.round((pointer.worldY - this.origin.y) / config.gridSize);
    if (this.selectedType === 'track' || this.selectedType === 'erase-track') {
      this.editTrackTile(x, y);
      return;
    }
    if (this.selectedType === 'erase') {
      const nextDesign = this.design.filter(part => part.x !== x || part.y !== y);
      if (nextDesign.length === this.design.length) {
        this.message.setText('There is no part to erase in that cell.');
        return;
      }
      this.applyDesign(nextDesign);
      return;
    }
    const candidate = { type: this.selectedType, x, y, rotation: 0 };
    if (this.design.some(part => part.x === x && part.y === y)) {
      this.message.setText('That grid cell is already occupied.');
      return;
    }
    const nextDesign = [...this.design, candidate];
    if (nextDesign.length > 60 || Math.abs(x) > 12 || Math.abs(y) > 8) {
      this.message.setText('Parts must fit within the workshop grid and 60 part limit.');
      return;
    }
    if (designCost(nextDesign) > config.budget) {
      this.message.setText('That part would exceed the budget.');
      return;
    }
    this.applyDesign(nextDesign);
  }

  drawDesign() {
    if (!this.art || !this.origin) return;
    this.art.clear();
    for (const part of this.design) {
      const x = this.origin.x + part.x * config.gridSize;
      const y = this.origin.y + part.y * config.gridSize;
      if (part.type === 'wheel') {
        this.art.fillStyle(parts.wheel.color).fillCircle(x, y, config.wheelRadius);
      } else if (part.type === 'booster') {
        this.art.fillStyle(parts.booster.color).fillRect(x - config.gridSize * 0.32, y - config.gridSize * 0.2, config.gridSize * 0.64, config.gridSize * 0.4);
      } else {
        this.art.fillStyle(parts.frame.color).fillRect(x - config.gridSize / 2 + 2, y - config.gridSize / 2 + 2, config.gridSize - 4, config.gridSize - 4);
      }
    }
    this.drawGaragePreviews();
  }
}
