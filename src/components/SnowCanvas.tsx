import React, {useEffect, useRef} from 'react';

interface SnowFlake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  phase: number;
}

interface SnowCanvasProps {
  className?: string;
  density?: number;
}

export const SnowCanvas: React.FC<SnowCanvasProps> = ({
  className = '',
  density = 56,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let animationId = 0;
    let width = 0;
    let height = 0;

    const flakes: SnowFlake[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const initFlakes = () => {
      flakes.length = 0;
      for (let i = 0; i < density; i++) {
        flakes.push({
          x: Math.random() * (width || 400),
          y: Math.random() * (height || 700),
          radius: 0.9 + Math.random() * 2.1,
          speedY: 0.25 + Math.random() * 0.65,
          speedX: (Math.random() - 0.5) * 0.22,
          opacity: 0.2 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    resize();
    initFlakes();

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 242, 254, ${f.opacity * 0.6})`;
        ctx.fill();
      }
    };

    if (prefersReducedMotion) {
      drawStatic();
      const observer = new ResizeObserver(() => {
        resize();
        drawStatic();
      });
      if (canvas.parentElement) observer.observe(canvas.parentElement);
      return () => observer.disconnect();
    }

    let tick = 0;
    const render = () => {
      tick += 0.012;
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(tick + f.phase) * 0.24;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        if (f.x < -6) f.x = width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 242, 254, ${f.opacity})`;
        ctx.fill();
      }

      animationId = window.requestAnimationFrame(render);
    };

    animationId = window.requestAnimationFrame(render);

    const observer = new ResizeObserver(() => {
      resize();
    });
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    return () => {
      window.cancelAnimationFrame(animationId);
      observer.disconnect();
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
};
