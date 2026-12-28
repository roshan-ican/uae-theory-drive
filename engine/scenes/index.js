// Unified Scene Registry for all 45 Abu Dhabi Theory Questions (q01–q45)
import { SCENES as CH1 } from './chapter1.js';
import { CHAPTERS_2_TO_8 } from './chapters2to8.js';
import { clamp } from '../primitives/topdown.js';

export const SCENES = {
  ...CH1,
  ...CHAPTERS_2_TO_8,
};

export const SCENE_IDS = Object.keys(SCENES);

export function renderScene(ctx, sceneId, mode, t) {
  const fn = SCENES[sceneId];
  if (!fn) throw new Error(`Unknown sceneId: ${sceneId}`);
  fn(ctx, mode, clamp(t));
}
