import Phaser from 'phaser';
import { completeLevel, failLevel } from '../core/flow.js';

/** A level: knows its index in LEVELS; finishes with complete() or fail(). */
export class LevelScene extends Phaser.Scene {
  init(data) {
    this.levelIndex = data.index ?? 0;
    this.levelData = data;
    this.finished = false;
  }
  complete() { if (this.finished) return; this.finished = true; completeLevel(this, this.levelIndex); }
  fail() { if (this.finished) return; this.finished = true; failLevel(this, this.levelIndex); }
}
