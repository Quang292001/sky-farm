import Phaser from 'phaser';
import FarmScene from './FarmScene.js';
import { clearSave } from './state.js';

// Open the page with ?reset to start a fresh farm
if (new URLSearchParams(location.search).has('reset')) clearSave();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#6ec1ff',
  width: 480,
  height: 800,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { activePointers: 1 },
  scene: [FarmScene],
});

if (import.meta.env.DEV) window.__game = game;
