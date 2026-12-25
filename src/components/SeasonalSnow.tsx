import type { CSSProperties } from 'react';

/** Decorative only: never intercepts clicks or appears in printed documents. */
export function SeasonalSnow({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return <div className="seasonal-snow" aria-hidden="true" data-testid="seasonal-snow">
    {Array.from({ length: 32 }, (_, i) => <span key={i} className="seasonal-snowflake" style={{
      left: `${(i * 37) % 100}%`,
      width: `${3 + i % 4}px`,
      height: `${3 + i % 4}px`,
      '--snow-duration': `${14 + i % 11}s`,
      '--snow-delay': `${-(i * 3 % 25)}s`,
      '--snow-drift': `${i % 2 ? 35 : -35}px`,
    } as CSSProperties} />)}
  </div>;
}