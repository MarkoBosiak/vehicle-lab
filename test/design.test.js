import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDesign, designCost } from '../src/vehicle/design.js';
import { starterDesign } from '../src/vehicle/parts.js';

test('starter can be built and has a predictable cost', () => {
  assert.equal(validateDesign(starterDesign), null);
  assert.equal(designCost(starterDesign), 120);
});
test('rejects disconnected frames and unsupported wheel attachments', () => {
  assert.match(validateDesign([{ type: 'frame', x: 0, y: 0 }, { type: 'frame', x: 3, y: 0 }]), /Connect/);
  assert.match(validateDesign([{ type: 'frame', x: 0, y: 0 }, { type: 'wheel', x: 2, y: 1 }]), /below a frame/);
});
test('rejects overlaps, malformed data and features not implemented yet', () => {
  assert.ok(validateDesign(null));
  assert.ok(validateDesign([null]));
  assert.ok(validateDesign([...starterDesign, starterDesign[0]]));
  assert.ok(validateDesign([{ type: 'booster', x: 0, y: 0 }]));
});
test('allows a booster attached beside a frame', () => {
  const design = [...starterDesign, { type: 'booster', x: 0, y: -1 }];
  assert.equal(validateDesign(design), null);
  assert.equal(designCost(design), 170);
});
