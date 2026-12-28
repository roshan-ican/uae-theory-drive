'use client';

import { useEffect, useRef } from 'react';
import { renderScene } from '@/engine/scenes/index.js';

interface GifStageProps {
  sceneId: string;
  mode: 'question' | 'answer';
  alt: string;
}

const LOGICAL_W = 800;
const LOGICAL_H = 500;

export function GifStage({ sceneId, mode, alt }: GifStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== LOGICAL_W * dpr || canvas.height !== LOGICAL_H * dpr) {
      canvas.width = LOGICAL_W * dpr;
      canvas.height = LOGICAL_H * dpr;
    }

    const animMs = mode === 'answer' ? 3800 : 2800;
    const holdMs = mode === 'answer' ? 1100 : 500;
    const cycleMs = animMs + holdMs;

    const drawAt = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      renderScene(ctx, sceneId, mode, t);
    };

    // Draw frame 0 immediately on mount/change — zero blank flash ever
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      drawAt(mode === 'answer' ? 0.85 : 0.75);
      return;
    }

    drawAt(0);

    let rafId = 0;
    let visible = true;
    let startTime = performance.now();

    const tick = (now: number) => {
      if (!visible) return;
      const elapsed = (now - startTime) % cycleMs;
      const t = elapsed >= animMs ? 1 : elapsed / animMs;
      drawAt(t);
      rafId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const isIn = entries[0]?.isIntersecting ?? true;
        if (isIn && !visible) {
          visible = true;
          startTime = performance.now();
          rafId = requestAnimationFrame(tick);
        } else if (!isIn && visible) {
          visible = false;
          cancelAnimationFrame(rafId);
        }
      },
      { rootMargin: '120px' }
    );
    observer.observe(canvas);

    rafId = requestAnimationFrame(tick);

    return () => {
      visible = false;
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [sceneId, mode]);

  return (
    <div className="gif-stage">
      <canvas
        ref={canvasRef}
        className="gif-canvas"
        role="img"
        aria-label={alt}
      />
    </div>
  );
}
