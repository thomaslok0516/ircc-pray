import { useEffect, useRef } from 'react';

const maplePath = 'M32 4 38 19 46 14 43 31 55 28 51 38 56 43 35 48 36 60 31 60 32 48 11 43 16 38 12 28 24 31 21 14 29 19Z';
const colors = ['#a83124', '#c64729', '#d9652e', '#e6a33b', '#b8552c', '#8f3a2a'];

/** One canvas keeps the full-screen celebration light on the DOM. */
export function MapleRain() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;

    let width = 0;
    let height = 0;
    let animation = 0;
    let cancelled = false;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.round(width * scale);
      element.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const leaves = Array.from({ length: width < 600 ? 110 : 210 }, (_, index) => ({
      // Evenly spread the rain across the viewport, then jitter each lane.
      x: (index + Math.random()) / (width < 600 ? 110 : 210),
      y: -.12 - Math.random() * 1.25,
      speed: .23 + Math.random() * .18,
      size: (width < 600 ? 22 : 28) + Math.random() * (width < 600 ? 26 : 38),
      drift: .02 + Math.random() * .06,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - .5) * 2.5,
      flutter: .8 + Math.random() * 1.4,
      color: colors[index % colors.length],
      alpha: .65 + Math.random() * .3,
    }));
    const leaf = new Path2D(maplePath);
    const started = performance.now();
    function draw(now: number) {
      if (!element || !context || cancelled) return;
      const seconds = (now - started) / 1000;
      context.clearRect(0, 0, width, height);
      if (seconds > 10) return;
      const ending = Math.min(1, (10 - seconds) / 1.5);
      for (const particle of leaves) {
        const y = (particle.y + seconds * particle.speed) * height;
        if (y < -particle.size || y > height + particle.size) continue;
        const x = (particle.x + Math.sin(seconds * particle.flutter + particle.phase) * particle.drift) * width;
        context.save();
        context.translate(x, y);
        context.rotate(particle.phase + seconds * particle.spin);
        context.scale((particle.size / 64) * (.65 + .35 * Math.sin(seconds * 2 + particle.phase)), particle.size / 64);
        context.translate(-32, -32);
        context.globalAlpha = particle.alpha * ending;
        context.fillStyle = particle.color;
        context.fill(leaf);
        context.restore();
      }
      animation = requestAnimationFrame(draw);
    }
    const stop = () => {
      if (reducedMotion.matches) {
        cancelled = true;
        cancelAnimationFrame(animation);
        context.clearRect(0, 0, width, height);
      }
    };
    reducedMotion.addEventListener('change', stop);
    animation = requestAnimationFrame(draw);
    return () => {
      cancelled = true;
      cancelAnimationFrame(animation);
      window.removeEventListener('resize', resize);
      reducedMotion.removeEventListener('change', stop);
    };
  }, []);

  return <canvas ref={canvas} className="pointer-events-none fixed inset-0 z-30 h-full w-full motion-reduce:hidden" aria-hidden="true"/>;
}
