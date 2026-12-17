import { useEffect, useRef } from 'react';
import { play } from '../audio/sound';

/** Chronomètre géant circulaire. Alerte sonore à cinq secondes. */
export function RingTimer({
  remainingMs,
  totalMs,
  label,
  size = 120,
  running = true,
  alertKey,
}: {
  remainingMs: number;
  totalMs: number;
  label?: string;
  size?: number;
  running?: boolean;
  /** Identifiant du tour : l'alerte des 5 s ne sonne qu'une fois par tour. */
  alertKey?: string | number;
}) {
  const secs = Math.max(0, Math.ceil(remainingMs / 1000));
  const ratio = Math.max(0, Math.min(1, remainingMs / totalMs));
  const r = 52;
  const circ = 2 * Math.PI * r;
  const danger = running && remainingMs <= 5_000;
  const lastAlert = useRef<string | number | undefined>(undefined);
  const lastSec = useRef<number>(-1);

  useEffect(() => {
    if (!running || alertKey === undefined) return;
    if (danger && secs > 0 && secs !== lastSec.current) {
      lastSec.current = secs;
      if (lastAlert.current !== `${alertKey}-${secs}`) {
        lastAlert.current = `${alertKey}-${secs}`;
        play('alerte');
      }
    }
  }, [danger, secs, running, alertKey]);

  return (
    <div className="relative flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} className={danger ? 'animate-pulse' : ''}>
        <circle cx="60" cy="60" r={r} fill="rgba(6,11,31,0.85)" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={danger ? '#ef4444' : ratio < 0.5 ? '#f97316' : '#f6c945'}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - ratio)}
          transform="rotate(-90 60 60)"
          style={{ transition: 'stroke-dashoffset 0.2s linear, stroke 0.3s' }}
        />
        <text x="60" y="70" textAnchor="middle" className="font-display" fontSize="34" fontWeight="700" fill={danger ? '#fca5a5' : '#fef3c7'}>
          {secs}
        </text>
      </svg>
      {label && <p className="mt-1 text-center text-xs uppercase tracking-widest text-white/60">{label}</p>}
    </div>
  );
}
