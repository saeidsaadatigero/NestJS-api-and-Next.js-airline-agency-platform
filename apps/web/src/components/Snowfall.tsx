// apps/web/src/components/Snowfall.tsx
import type { CSSProperties } from 'react';

const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 2 + (i % 4),
  duration: 9 + ((i * 7) % 10),
  delay: -((i * 3) % 12),
  drift: ((i % 5) - 2) * 18,
  y: (i * 11) % 90,
}));

export function Snowfall() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={
            {
              left: f.left + '%',
              width: f.size + 'px',
              height: f.size + 'px',
              animationDuration: f.duration + 's',
              animationDelay: f.delay + 's',
              '--drift': f.drift + 'px',
              '--y': f.y + '%',
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
