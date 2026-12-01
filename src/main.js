import Phaser from 'phaser';
import './style.css';
import { config } from './config.js';
import { DriveScene } from './scenes/DriveScene.js';
import { WorkshopScene } from './scenes/WorkshopScene.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: config.width,
  height: config.height,
  backgroundColor: '#e8eee6',
  physics: { default: 'matter', matter: { gravity: { y: config.gravity }, enableSleeping: false, positionIterations: 10, velocityIterations: 8 } },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [DriveScene, WorkshopScene],
});

let activeScene = 'Drive';

function switchScene(key) {
  game.scene.stop(activeScene);
  game.scene.start(key);
  activeScene = key;
  for (const [id, scene] of [['drive', 'Drive'], ['workshop', 'Workshop']]) {
    const button = document.querySelector(`#${id}`);
    button.setAttribute('aria-pressed', String(key === scene));
  }
  document.querySelector('#status').textContent = key === 'Drive'
    ? 'Take the buggy for a test drive, or open your workshop.'
    : 'Your workshop is ready for your ideas.';
}

document.querySelector('#drive').onclick = () => switchScene('Drive');
document.querySelector('#workshop').onclick = () => switchScene('Workshop');
document.querySelector('#reset').onclick = () => switchScene(activeScene);
// Prevent page scrolling while driving, but preserve normal keyboard navigation elsewhere.
document.querySelector('#game').addEventListener('keydown', event => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  if (event.key === 'Escape') event.currentTarget.blur();
});
