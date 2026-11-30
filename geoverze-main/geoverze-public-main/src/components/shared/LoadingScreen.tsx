import { useEffect, useRef, useState } from "react";

import { EARTH_GLOBE_TEXTURES_2K } from "@/components/geoverze/earthGlobeAssets";
import { GvrzeWordmark } from "@/components/shared/GvrzeWordmark";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

const ORBIT_RX = 118;
const ORBIT_RY = 37;
const ORBIT_DURATION_MS = 5500;

type OrbitFrame = {
  x: number;
  y: number;
  inFront: boolean;
  scale: number;
};

function orbitFrameAt(elapsedMs: number): OrbitFrame {
  const t = ((elapsedMs % ORBIT_DURATION_MS) / ORBIT_DURATION_MS) * Math.PI * 2;
  const x = ORBIT_RX * Math.cos(t);
  const y = ORBIT_RY * Math.sin(t);
  const inFront = Math.sin(t) > 0;
  const scale = 0.9 + 0.1 * ((Math.sin(t) + 1) / 2);
  return { x, y, inFront, scale };
}

function useEllipticalOrbit(enabled: boolean): OrbitFrame {
  const [frame, setFrame] = useState<OrbitFrame>(() => orbitFrameAt(0));
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      setFrame(orbitFrameAt(0));
      return;
    }

    let raf = 0;
    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      setFrame(orbitFrameAt(now - startRef.current));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);

  return frame;
}

function LoadingEarthOrb({ animateSurface }: { animateSurface: boolean }) {
  const [textureReady, setTextureReady] = useState(false);
  const [textureFailed, setTextureFailed] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setTextureReady(true);
    img.onerror = () => setTextureFailed(true);
    img.src = EARTH_GLOBE_TEXTURES_2K.day;
  }, []);

  const showTexture = textureReady && !textureFailed;

  return (
    <div className="gvrze-ldr-earth" aria-hidden="true">
      <div className="gvrze-ldr-earth__atmo" />
      {showTexture ? (
        <>
          <div
            className={cn(
              "gvrze-ldr-earth__surface",
              animateSurface && "gvrze-ldr-earth__surface--spin",
            )}
            style={{ backgroundImage: `url("${EARTH_GLOBE_TEXTURES_2K.day}")` }}
          />
          <div
            className={cn(
              "gvrze-ldr-earth__clouds",
              animateSurface && "gvrze-ldr-earth__clouds--spin",
            )}
            style={{ backgroundImage: `url("${EARTH_GLOBE_TEXTURES_2K.clouds}")` }}
          />
        </>
      ) : (
        <div className="gvrze-ldr-earth__fallback" />
      )}
      <div className="gvrze-ldr-earth__shade" />
      <div className="gvrze-ldr-earth__specular" />
    </div>
  );
}

/**
 * Full-screen planetary loading screen.
 *
 * The GVRZE wordmark sits at the centre; a photorealistic Earth texture orbits
 * along the elliptical path using requestAnimationFrame. The globe layers behind
 * or in front of the wordmark depending on orbital position.
 *
 * Used as `defaultPendingComponent` by the TanStack Router (router.tsx).
 */
export function LoadingScreen({ className }: { className?: string }) {
  const reducedMotion = useReducedMotion();
  const motionEnabled = !reducedMotion;

  const { x, y, inFront, scale } = useEllipticalOrbit(motionEnabled);

  return (
    <div
      id="gvrze-light"
      className={cn(
        "gvrze-ldr-root flex min-h-screen w-full items-center justify-center bg-[#f5f6f8]",
        className,
      )}
    >
      <style>{`
        @keyframes gvrze-ldr-earth-spin {
          from { background-position: 0% center; }
          to   { background-position: 200% center; }
        }
        @keyframes gvrze-ldr-cloud-spin {
          from { background-position: 10% center; }
          to   { background-position: 210% center; }
        }
        .gvrze-ldr-earth {
          position: relative;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          overflow: hidden;
          isolation: isolate;
          box-shadow:
            0 0 10px rgba(72, 156, 235, 0.42),
            0 2px 6px rgba(12, 28, 48, 0.28);
        }
        .gvrze-ldr-earth__atmo {
          position: absolute;
          inset: -18%;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(120, 190, 255, 0.28) 0%,
            rgba(120, 190, 255, 0.12) 42%,
            transparent 68%
          );
          pointer-events: none;
          z-index: 0;
        }
        .gvrze-ldr-earth__surface,
        .gvrze-ldr-earth__clouds,
        .gvrze-ldr-earth__fallback,
        .gvrze-ldr-earth__shade,
        .gvrze-ldr-earth__specular {
          position: absolute;
          inset: 0;
          border-radius: 50%;
        }
        .gvrze-ldr-earth__surface {
          background-size: 220% 100%;
          background-position: 36% center;
          z-index: 1;
        }
        .gvrze-ldr-earth__surface--spin {
          animation: gvrze-ldr-earth-spin 28s linear infinite;
        }
        .gvrze-ldr-earth__clouds {
          background-size: 240% 100%;
          background-position: 20% center;
          opacity: 0.42;
          mix-blend-mode: screen;
          z-index: 2;
        }
        .gvrze-ldr-earth__clouds--spin {
          animation: gvrze-ldr-cloud-spin 34s linear infinite;
        }
        .gvrze-ldr-earth__fallback {
          z-index: 1;
          background: radial-gradient(circle at 32% 28%, #b8daf0 0%, #3f8fb8 38%, #1a5070 72%, #081c2a 100%);
        }
        .gvrze-ldr-earth__shade {
          z-index: 3;
          background: radial-gradient(circle at 68% 72%, rgba(4, 12, 24, 0.55) 0%, transparent 58%);
          pointer-events: none;
        }
        .gvrze-ldr-earth__specular {
          z-index: 4;
          background: radial-gradient(circle at 28% 24%, rgba(255, 255, 255, 0.55) 0%, transparent 42%);
          pointer-events: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .gvrze-ldr-earth__surface--spin,
          .gvrze-ldr-earth__clouds--spin {
            animation: none !important;
          }
        }
      `}</style>

      <div className="relative flex items-center justify-center">
        <svg
          viewBox="0 0 260 108"
          width="260"
          height="108"
          aria-hidden="true"
          className={cn(
            "gvrze-ldr-orbit pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
            !motionEnabled && "opacity-0",
          )}
          style={{ overflow: "visible", zIndex: 0 }}
        >
          <ellipse
            cx="130"
            cy="54"
            rx={ORBIT_RX}
            ry={ORBIT_RY}
            fill="none"
            stroke="rgba(0,0,0,0.065)"
            strokeWidth="0.75"
          />
        </svg>

        <div
          className="pointer-events-none absolute left-1/2 top-1/2"
          style={{
            zIndex: inFront ? 30 : 10,
            transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${scale})`,
            willChange: motionEnabled ? "transform" : undefined,
          }}
        >
          <LoadingEarthOrb animateSurface={motionEnabled} />
        </div>

        <GvrzeWordmark className="relative z-20 block h-auto w-[174px] select-none" />
      </div>
    </div>
  );
}