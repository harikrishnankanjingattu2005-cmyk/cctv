import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { LoveSymbol } from './components/LoveSymbol';

type MotionMode = 'orbit' | 'drift' | 'stream' | 'wave';
type SpeedLevel = 0.5 | 1 | 1.6;

interface BurstHeart {
  id: number;
  x: number;
  y: number;
  dxMid: number;
  dxEnd: number;
  rotStart: number;
  rotEnd: number;
  size: number;
}

const LETTERS = ['U', 'M', 'B', 'I', 'K', 'K', 'O'];

const MODES: { id: MotionMode; label: string }[] = [
  { id: 'orbit', label: 'Orbit' },
  { id: 'drift', label: 'Drift' },
  { id: 'stream', label: 'Stream' },
  { id: 'wave', label: 'Wave' },
];

const SPEEDS: SpeedLevel[] = [0.5, 1, 1.6];

const STREAM_ROWS = [
  { direction: 'left' as const, duration: 22, outlined: false },
  { direction: 'right' as const, duration: 28, outlined: true },
  { direction: 'left' as const, duration: 19, outlined: false },
  { direction: 'right' as const, duration: 25, outlined: true },
  { direction: 'left' as const, duration: 31, outlined: false },
];

export default function App() {
  const [mode, setMode] = useState<MotionMode>('orbit');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<SpeedLevel>(1);
  const [bursts, setBursts] = useState<BurstHeart[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);
  const moverRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const speedRef = useRef(speed);
  const isPlayingRef = useRef(isPlaying);
  const burstIdRef = useRef(0);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Continuous physics / orbital motion via GPU translate3d
  useEffect(() => {
    if (mode !== 'orbit' && mode !== 'drift') return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      if (moverRef.current) {
        moverRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      }
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let phase = 0;

    // Drift state relative to stage center
    let driftX = 0;
    let driftY = 0;
    let vx = 165;
    let vy = 120;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const stage = stageRef.current;
      const mover = moverRef.current;
      if (stage && mover) {
        const stageRect = stage.getBoundingClientRect();
        const moverRect = mover.getBoundingClientRect();

        // Safe travel bounds inside viewport (keeping bottom dock clear)
        const padX = 24;
        const padTop = 64;
        const padBottom = 112;
        const maxOffsetX = Math.max(20, (stageRect.width - moverRect.width) / 2 - padX);
        const maxOffsetY = Math.max(
          20,
          (stageRect.height - moverRect.height - padTop - padBottom) / 2
        );
        const centerBiasY = (padTop - padBottom) / 2;
        const currentSpeed = speedRef.current;

        if (isPlayingRef.current) {
          if (mode === 'orbit') {
            phase += dt * 0.85 * currentSpeed;
            const targetX = Math.sin(phase) * maxOffsetX * 0.88;
            const targetY = Math.sin(phase * 2) * maxOffsetY * 0.72 + centerBiasY;

            const pullX = pointerRef.current.active ? pointerRef.current.x * 28 : 0;
            const pullY = pointerRef.current.active ? pointerRef.current.y * 22 : 0;
            const tilt = Math.cos(phase) * 3.5;

            const finalX = targetX + pullX;
            const finalY = targetY + pullY;

            mover.style.transform = `translate3d(${finalX.toFixed(2)}px, ${finalY.toFixed(
              2
            )}px, 0) rotate(${tilt.toFixed(2)}deg)`;

            if (glowRef.current) {
              glowRef.current.style.transform = `translate3d(${(finalX * 0.7).toFixed(
                2
              )}px, ${(finalY * 0.7).toFixed(2)}px, 0)`;
            }
          } else if (mode === 'drift') {
            driftX += vx * currentSpeed * dt;
            driftY += vy * currentSpeed * dt;

            if (driftX > maxOffsetX) {
              driftX = maxOffsetX;
              vx = -Math.abs(vx);
            } else if (driftX < -maxOffsetX) {
              driftX = -maxOffsetX;
              vx = Math.abs(vx);
            }

            const minY = -maxOffsetY + centerBiasY;
            const maxY = maxOffsetY + centerBiasY;
            if (driftY > maxY) {
              driftY = maxY;
              vy = -Math.abs(vy);
            } else if (driftY < minY) {
              driftY = minY;
              vy = Math.abs(vy);
            }

            const tilt = (vx > 0 ? 1 : -1) * 2.2;
            mover.style.transform = `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(
              2
            )}px, 0) rotate(${tilt.toFixed(2)}deg)`;

            if (glowRef.current) {
              glowRef.current.style.transform = `translate3d(${(driftX * 0.75).toFixed(
                2
              )}px, ${(driftY * 0.75).toFixed(2)}px, 0)`;
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerRef.current = { x: nx, y: ny, active: true };
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
  }, []);

  const removeBurst = useCallback((id: number) => {
    setBursts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const spawnBurst = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-controls="true"]')) return;

    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const created: BurstHeart[] = Array.from({ length: 5 }, (_, idx) => {
      burstIdRef.current += 1;
      const spread = (idx - 2) * 24 + (Math.random() * 14 - 7);
      return {
        id: burstIdRef.current,
        x,
        y,
        dxMid: spread * 0.6,
        dxEnd: spread * 1.4,
        rotStart: (Math.random() - 0.5) * 24,
        rotEnd: (Math.random() - 0.5) * 40,
        size: 18 + Math.round(Math.random() * 14),
      };
    });

    setBursts((prev) => [...prev.slice(-25), ...created]);
  }, []);

  const cycleSpeed = useCallback(() => {
    setSpeed((prev) => {
      const idx = SPEEDS.indexOf(prev);
      return SPEEDS[(idx + 1) % SPEEDS.length];
    });
  }, []);

  const beatDuration = `${(1.45 / speed).toFixed(2)}s`;
  const topMarqueeDuration = `${(26 / speed).toFixed(2)}s`;
  const bottomMarqueeDuration = `${(30 / speed).toFixed(2)}s`;

  return (
    <main
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={spawnBurst}
      className={`relative h-[100dvh] w-full overflow-hidden bg-[#08080B] text-[#F7F5F2] select-none ${
        !isPlaying ? 'paused-animation' : ''
      }`}
    >
      {/* Subtle atmospheric glow behind the moving centerpiece */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div
          ref={glowRef}
          className="h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(225,29,72,0.18)_0%,rgba(225,29,72,0.04)_45%,transparent_72%)] blur-2xl will-change-transform sm:h-[560px] sm:w-[560px]"
        />
      </div>

      {/* Top & Bottom subtle kinetic marquee ribbons (active in Orbit, Drift, and Wave) */}
      {mode !== 'stream' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden border-b border-white/[0.06] py-3"
          >
            <div
              className="animate-marquee-left flex w-max items-center will-change-transform"
              style={{ '--marquee-duration': topMarqueeDuration } as React.CSSProperties}
            >
              {[0, 1].map((dup) => (
                <div key={dup} className="flex shrink-0 items-center">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span
                      key={i}
                      className="flex items-center gap-4 px-5 text-xs font-medium tracking-[0.26em] text-white/45 uppercase"
                    >
                      <LoveSymbol size={14} animateBeat={false} gradientId={`ribbon-top-${dup}-${i}`} />
                      <span>UMBIKKO</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[76px] overflow-hidden border-t border-white/[0.05] py-2.5 sm:bottom-[84px]"
          >
            <div
              className="animate-marquee-right flex w-max items-center will-change-transform"
              style={{ '--marquee-duration': bottomMarqueeDuration } as React.CSSProperties}
            >
              {[0, 1].map((dup) => (
                <div key={dup} className="flex shrink-0 items-center">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span
                      key={i}
                      className="flex items-center gap-4 px-5 text-xs font-medium tracking-[0.26em] text-white/35 uppercase"
                    >
                      <LoveSymbol size={13} animateBeat={false} gradientId={`ribbon-bot-${dup}-${i}`} />
                      <span>UMBIKKO</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Primary Kinetic Stage */}
      {(mode === 'orbit' || mode === 'drift') && (
        <div className="pointer-events-none relative z-10 flex h-full w-full items-center justify-center px-6">
          <div
            ref={moverRef}
            className="flex items-center gap-3.5 will-change-transform sm:gap-6"
          >
            <LoveSymbol
              size={72}
              beatDuration={beatDuration}
              gradientId="hero-heart-main"
              className="h-12 w-12 shrink-0 drop-shadow-[0_10px_28px_rgba(225,29,72,0.45)] sm:h-20 sm:w-20 md:h-24 md:w-24"
            />
            <h1 className="font-display text-[clamp(2.75rem,10vw,7.25rem)] leading-none font-extrabold tracking-[-0.03em] text-[#F7F5F2]">
              UMBIKKO
            </h1>
          </div>
        </div>
      )}

      {mode === 'stream' && (
        <div className="pointer-events-none relative z-10 flex h-full w-full flex-col justify-center gap-3 pb-16 sm:gap-5">
          <h1 className="sr-only">UMBIKKO</h1>
          {STREAM_ROWS.map((row, rowIdx) => {
            const dur = `${(row.duration / speed).toFixed(2)}s`;
            return (
              <div key={rowIdx} className="overflow-hidden">
                <div
                  className={`${
                    row.direction === 'left' ? 'animate-marquee-left' : 'animate-marquee-right'
                  } flex w-max items-center will-change-transform`}
                  style={{ '--marquee-duration': dur } as React.CSSProperties}
                >
                  {[0, 1].map((dup) => (
                    <div key={dup} className="flex shrink-0 items-center">
                      {Array.from({ length: 6 }).map((_, itemIdx) => (
                        <div
                          key={itemIdx}
                          className="flex items-center gap-5 px-6 sm:gap-8 sm:px-9"
                        >
                          <LoveSymbol
                            size={44}
                            beatDuration={beatDuration}
                            gradientId={`stream-heart-${rowIdx}-${dup}-${itemIdx}`}
                            className="h-8 w-8 shrink-0 sm:h-12 sm:w-12"
                          />
                          <span
                            className={`font-display text-[clamp(2.25rem,6.5vw,5.25rem)] leading-none font-extrabold tracking-[-0.03em] ${
                              row.outlined
                                ? 'text-transparent [-webkit-text-stroke:1.5px_rgba(247,245,242,0.55)]'
                                : 'text-[#F7F5F2]'
                            }`}
                          >
                            UMBIKKO
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mode === 'wave' && (
        <div className="pointer-events-none relative z-10 flex h-full w-full flex-col items-center justify-center gap-5 px-6 pb-16 sm:gap-8">
          <LoveSymbol
            size={96}
            beatDuration={beatDuration}
            gradientId="wave-heart-center"
            className="h-20 w-20 drop-shadow-[0_14px_36px_rgba(225,29,72,0.5)] sm:h-24 sm:w-24"
          />
          <h1
            aria-label="UMBIKKO"
            className="font-display flex items-center justify-center gap-1 text-[clamp(2.85rem,11vw,7.5rem)] leading-none font-extrabold tracking-[-0.02em] text-[#F7F5F2] sm:gap-2"
          >
            {LETTERS.map((char, idx) => (
              <span
                key={idx}
                className="animate-letter-float inline-block will-change-transform"
                style={
                  {
                    animationDelay: `${(idx * 0.12) / speed}s`,
                    '--wave-duration': `${(2.1 / speed).toFixed(2)}s`,
                  } as React.CSSProperties
                }
              >
                {char}
              </span>
            ))}
          </h1>
        </div>
      )}

      {/* Interactive click/tap heart bursts */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {bursts.map((b) => (
          <div
            key={b.id}
            onAnimationEnd={() => removeBurst(b.id)}
            className="animate-burst-rise absolute will-change-transform"
            style={
              {
                left: b.x - b.size / 2,
                top: b.y - b.size / 2,
                '--bx-start': '0px',
                '--bx-mid': `${b.dxMid}px`,
                '--bx-end': `${b.dxEnd}px`,
                '--b-rot': `${b.rotStart}deg`,
                '--b-rot-end': `${b.rotEnd}deg`,
              } as React.CSSProperties
            }
          >
            <LoveSymbol
              size={b.size}
              animateBeat={false}
              gradientId={`burst-heart-${b.id}`}
            />
          </div>
        ))}
      </div>

      {/* Minimal Bottom Control Bar */}
      <nav
        aria-label="Animation controls"
        data-controls="true"
        className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4"
      >
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl border border-white/10 bg-[#121218]/90 p-1.5 backdrop-blur-md">
          <div className="flex items-center gap-1" role="group" aria-label="Motion mode">
            {MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  aria-pressed={active}
                  className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FB7185] sm:px-3.5 ${
                    active
                      ? 'bg-[#E11D48] text-white'
                      : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="h-5 w-px bg-white/10" aria-hidden="true" />

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label={`Animation speed ${speed}x`}
            className="min-h-[40px] min-w-[44px] rounded-lg px-2.5 py-1.5 text-xs font-medium tabular-nums text-white/80 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FB7185]"
          >
            {speed}x
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-white/85 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FB7185]"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
        </div>
      </nav>
    </main>
  );
}
