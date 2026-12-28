declare module '@/engine/scenes/index.js' {
  export const SCENE_IDS: string[];
  export function renderScene(
    ctx: CanvasRenderingContext2D,
    sceneId: string,
    mode: 'question' | 'answer',
    t: number
  ): void;
}
