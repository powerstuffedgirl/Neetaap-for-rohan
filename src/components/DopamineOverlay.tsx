import { useEffect, useRef } from 'react';
import { Award, Coins, Sparkles, X, Zap } from 'lucide-react';
import type { DopamineBurst } from '../types/neet';

interface DopamineOverlayProps {
  bursts: DopamineBurst[];
  celebrationSeed: number;
  levelUpBanner: { level: number; rankTitle: string } | null;
  onDismissLevelUp: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rotation: number;
  vr: number;
}

const COLORS = ['#FF3E00', '#111113', '#F8F7F4', '#FF784E', '#52525B'];

export function DopamineOverlay({
  bursts,
  celebrationSeed,
  levelUpBanner,
  onDismissLevelUp,
}: DopamineOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (celebrationSeed === 0) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const originX = width * 0.55;
    const originY = Math.min(220, height * 0.28);
    const particles: Particle[] = Array.from({ length: 40 }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / 40 + (Math.random() - 0.5) * 0.4;
      const speed = 3.2 + Math.random() * 6.2;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        size: 4 + Math.random() * 5,
        color: COLORS[idx % COLORS.length],
        alpha: 1,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.24,
      };
    });

    let rafId = 0;
    let frames = 0;

    const tick = () => {
      frames += 1;
      ctx.clearRect(0, 0, width, height);
      let alive = false;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.18;
        p.vx *= 0.985;
        p.rotation += p.vr;
        p.alpha = Math.max(0, p.alpha - 0.017);

        if (p.alpha > 0.01) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      }

      if (alive && frames < 75) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [celebrationSeed]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50"
      />

      {/* Non-blocking floating XP reward stream */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-16 z-40 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6"
      >
        {bursts.map((burst) => (
          <div
            key={burst.id}
            className="flex w-full items-center gap-3 border-[1.5px] border-[#111113] bg-[#111113] px-4 py-3 text-[#F8F7F4] sm:w-auto dark:border-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]"
          >
            <Zap className="h-4 w-4 shrink-0 text-[#FF3E00]" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.08em]">
                {burst.label}
              </span>
              {burst.subtitle ? (
                <span className="mt-0.5 font-mono text-[11px] font-bold tabular-nums text-[#FF6B3D] dark:text-[#D93400]">
                  {burst.subtitle}
                </span>
              ) : (
                <span className="mt-0.5 font-mono text-[11px] font-bold tabular-nums text-[#FF6B3D] dark:text-[#D93400]">
                  +{burst.xp} XP · +{burst.coins} Coins
                  {burst.multiplier > 1 ? ` · ${burst.multiplier}x Combo` : ''}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Rank Up Celebration Modal */}
      {levelUpBanner && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="level-up-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111113]/75 p-4"
        >
          <div className="ed-card relative w-full max-w-md p-7">
            <button
              type="button"
              onClick={onDismissLevelUp}
              aria-label="Close level up announcement"
              className="ed-btn absolute top-5 right-5 p-1.5 text-[#111113] dark:text-[#F8F7F4]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-[#FF3E00]">
              <Award className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em]">
                Rank Promotion Unlocked
              </span>
            </div>

            <h2
              id="level-up-heading"
              className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#111113] uppercase dark:text-[#F8F7F4]"
            >
              Lv.{levelUpBanner.level} · {levelUpBanner.rankTitle}
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-[#45454C] dark:text-zinc-300">
              Your consistency is compounding. Keep stacking NCERT revisions, lectures, and mocks
              to stay ahead of the NEET curve.
            </p>

            <div className="mt-6 flex items-center justify-between border-t border-[#111113]/20 pt-5 dark:border-zinc-700">
              <div className="flex items-center gap-2 font-mono text-xs text-[#45454C] dark:text-zinc-400">
                <Sparkles className="h-3.5 w-3.5 text-[#FF3E00]" aria-hidden="true" />
                <span>Combo active</span>
                <span aria-hidden="true">·</span>
                <Coins className="h-3.5 w-3.5 text-[#111113] dark:text-[#F8F7F4]" aria-hidden="true" />
                <span>+40 Bonus</span>
              </div>
              <button
                type="button"
                onClick={onDismissLevelUp}
                className="ed-btn-primary px-4 py-2 text-xs whitespace-nowrap shrink-0"
              >
                Keep Studying
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
