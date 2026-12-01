// Vehicle designs use grid cells relative to a fixed origin.
// Wheels attach beneath the nearest frame. Starter parts use zero rotation.
export const parts = {
  frame: { cost: 20, color: 0xffc857 },
  wheel: { cost: 30, color: 0x18202d },
  booster: { cost: 50, color: 0xfe795d },
};

export const starterDesign = [
  { type: 'frame', x: -1, y: 0, rotation: 0 },
  { type: 'frame', x: 0, y: 0, rotation: 0 },
  { type: 'frame', x: 1, y: 0, rotation: 0 },
  { type: 'wheel', x: -1, y: 1, rotation: 0 },
  { type: 'wheel', x: 1, y: 1, rotation: 0 },
];
