import Phaser from 'phaser';
import './style.css';
import { config } from './config.js';
import { DriveScene } from './scenes/DriveScene.js';
import { WorkshopScene } from './scenes/WorkshopScene.js';
import { validateDesign } from './vehicle/design.js';
import { playSound, unlockAudio } from './audio.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: config.width,
  height: config.height,
  backgroundColor: '#e8eee6',
  physics: { default: 'matter', matter: { gravity: { y: config.gravity }, enableSleeping: false, positionIterations: 10, velocityIterations: 8 } },
  scale: { mode: Phaser.Scale.RESIZE },
  scene: [DriveScene, WorkshopScene],
});

let activeScene = 'Drive';
const status = document.querySelector('#status');

function showDriveError(error) {
  status.textContent = `Cannot drive yet: ${error}`;
  status.classList.remove('sr-only');
  status.classList.add('drive-error');
}

function clearDriveError() {
  status.classList.remove('drive-error');
  status.classList.add('sr-only');
  status.textContent = '';
}

// Recheck visible feedback as the student repairs or undoes a design.
game.registry.events.on('changedata-design', (_registry, design) => {
  if (!status.classList.contains('drive-error')) return;
  const error = validateDesign(design);
  if (error) showDriveError(error);
  else clearDriveError();
});

function switchScene(key) {
  // Return keyboard input to the game: Space must brake, not click a focused tab.
  document.querySelector('#game').focus({ preventScroll: true });
  if (key === activeScene) return;
  if (key === 'Drive') {
    const error = validateDesign(game.registry.get('design') ?? undefined);
    if (error) {
      showDriveError(error);
      return;
    }
  }
  clearDriveError();
  game.scene.stop(activeScene);
  game.scene.start(key);
  activeScene = key;
  for (const [id, scene] of [['drive', 'Drive'], ['workshop', 'Workshop']]) {
    const button = document.querySelector(`#${id}`);
    button.setAttribute('aria-pressed', String(key === scene));
  }
  const driveActive = key === 'Drive';
  for (const id of ['build-track', 'erase-track', 'clear-track', 'camera-follow']) {
    const button = document.querySelector(`#${id}`);
    button.hidden = !driveActive;
    button.setAttribute('aria-pressed', id === 'camera-follow' ? 'true' : 'false');
  }
  document.querySelector('#status').textContent = key === 'Drive'
    ? 'Take the buggy for a test drive, or open your workshop.'
    : 'Your workshop is ready for your ideas.';
}

document.querySelector('#drive').onclick = () => switchScene('Drive');
document.querySelector('#workshop').onclick = () => switchScene('Workshop');
document.querySelector('#camera-follow').onclick = () => {
  game.scene.getScene('Drive').toggleCameraFollow();
  document.querySelector('#game').focus({ preventScroll: true });
};
function selectTrackMode(mode) {
  game.scene.getScene('Drive').toggleTrackMode(mode);
  document.querySelector('#game').focus({ preventScroll: true });
}
document.querySelector('#build-track').onclick = () => selectTrackMode('build');
document.querySelector('#erase-track').onclick = () => selectTrackMode('erase');
document.querySelector('#clear-track').onclick = () => {
  playSound('clear');
  game.scene.getScene('Drive').clearTrack();
  game.scene.getScene('Drive').setTrackMode('build');
  document.querySelector('#game').focus({ preventScroll: true });
};
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);
// Prevent page scrolling while driving, but preserve normal keyboard navigation elsewhere.
document.querySelector('#game').addEventListener('keydown', event => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  if (event.key === 'Escape') event.currentTarget.blur();
});
