// Pure helpers: no browser or physics engine needed here.
import { parts } from './parts.js';

export function designCost(design) {
  return design.reduce((total, part) => total + (parts[part.type]?.cost ?? 0), 0);
}

export function validateDesign(design) {
  if (!Array.isArray(design) || design.length === 0 || design.length > 60) {
    return 'Use between 1 and 60 parts.';
  }
  const cells = new Set();
  for (const part of design) {
    if (!part || !['frame', 'wheel', 'booster'].includes(part.type)) return 'Only frames, wheels and boosters work in the starter.';
    if (!Number.isInteger(part.x) || !Number.isInteger(part.y) || Math.abs(part.x) > 12 || Math.abs(part.y) > 8) return 'Parts must use grid coordinates within the workshop.';
    if (part.rotation !== undefined && part.rotation !== 0) return 'This part does not support rotation yet.';
    const key = `${part.x},${part.y}`;
    if (cells.has(key)) return 'Two parts cannot occupy the same cell.';
    cells.add(key);
  }
  const frames = design.filter(part => part.type === 'frame');
  if (!frames.length) return 'Add at least one frame.';
  const connected = new Set([`${frames[0].x},${frames[0].y}`]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const part of frames) {
      const key = `${part.x},${part.y}`;
      if (connected.has(key)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => connected.has(`${part.x + dx},${part.y + dy}`))) {
        connected.add(key);
        changed = true;
      }
    }
  }
  if (connected.size !== frames.length) return 'Connect every frame edge-to-edge.';
  for (const wheel of design.filter(part => part.type === 'wheel')) {
    if (!frames.some(frame => frame.x === wheel.x && frame.y === wheel.y - 1)) return 'Place each wheel one cell below a frame.';
  }
  for (const booster of design.filter(part => part.type === 'booster')) {
    if (!frames.some(frame => Math.abs(frame.x - booster.x) + Math.abs(frame.y - booster.y) === 1)) return 'Attach each booster next to a frame.';
  }
  return null;
}
