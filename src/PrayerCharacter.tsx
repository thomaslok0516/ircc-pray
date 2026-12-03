import { useEffect, useRef, useState } from 'react';
import sequence from './bow-sequence.json';
import { sampleBow } from './bow-motion';
import { createRenderer, type Renderer } from './prayer-renderer';

export function PrayerCharacter({ run, onReady, onError, onStep, onComplete }: {
  run: number; onReady: (ready: boolean) => void; onError: (error: boolean) => void;
  onStep: (step: number) => void; onComplete: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallbackCanvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const renderer = useRef<Renderer | null>(null);
  const current = useRef(sampleBow(0));
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    const target = canvas.current!;
    const contextLost = (event: Event) => { event.preventDefault(); setLost(true); };
    target.addEventListener('webglcontextlost', contextLost);
    Promise.all(sequence.frames.map(async ({ src }) => {
      const image = new Image(); image.src = src; await image.decode(); return image;
    })).then(images => {
      if (cancelled) return;
      renderer.current = createRenderer(target, fallbackCanvas.current!, images);
      const surface = renderer.current.canvas;
      setFallback(surface !== target);
      const resize = () => {
        const rect = surface.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        surface.width = Math.max(1, Math.round(rect.width * dpr));
        surface.height = Math.max(1, Math.round(rect.height * dpr));
        renderer.current?.draw(current.current);
      };
      observer = new ResizeObserver(resize); observer.observe(surface); resize();
      setReady(true); onError(false); onReady(true);
    }).catch(error => {
      if (!cancelled) { console.error('Prayer character setup failed:', error); onError(true); }
    });
    return () => {
      cancelled = true; observer?.disconnect(); renderer.current?.dispose(); renderer.current = null;
      target.removeEventListener('webglcontextlost', contextLost);
    };
  }, [onReady, onError]);
  useEffect(() => {
    if (!ready || run === 0) return;
    const start = performance.now();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, previousStep = -1;
    const animate = (now: number) => {
      const sample = sampleBow(now - start);
      current.current = reduced.matches ? sampleBow(0) : sample;
      renderer.current?.draw(current.current);
      if (previousStep !== sample.step) { previousStep = sample.step; onStep(sample.step); }
      if (sample.done) { onComplete(); return; }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [run, ready, onStep, onComplete]);
  return <span className="character-poses" aria-hidden="true">
    {(!ready || lost) && <img className="character" src={sequence.frames[0].src} alt="" draggable="false"/>}
    <canvas ref={canvas} className={`character character-canvas ${!ready || lost || fallback ? 'canvas-hidden' : ''}`}/>
    <canvas ref={fallbackCanvas} className={`character character-canvas ${!ready || lost || !fallback ? 'canvas-hidden' : ''}`}/>
  </span>;
}
