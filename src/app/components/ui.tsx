import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { updateSettings, useSettings } from '../settings';

export const AVATARS = ['🙂', '😀', '🧑🏾', '👩🏾', '👨🏿', '👩🏿', '🧑🏻', '👩🏼', '👨🏽', '👵🏾', '👴🏿', '🧕🏾', '👱🏾‍♀️', '🧔🏾', '👸🏾', '🤴🏿'];

export function Logo({ size = 'lg' }: { size?: 'sm' | 'lg' }) {
  if (size === 'sm') {
    return (
      <Link to="/" className="font-display text-lg font-bold tracking-[0.2em] text-or-gradient">
        LE MAÎTRE DE LA PAROLE
      </Link>
    );
  }
  return (
    <div className="flex flex-col items-center text-center">
      <svg viewBox="0 0 64 64" className="mb-3 h-16 w-16 animate-float" aria-hidden>
        <defs>
          <linearGradient id="logoGold" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="55%" stopColor="#f6c945" />
            <stop offset="100%" stopColor="#b7800c" />
          </linearGradient>
        </defs>
        {/* livre ouvert surmonté d'une couronne */}
        <path d="M14 20l6 6 6-10 6 10 6-10 6 10 6-6-3 14H17z" fill="url(#logoGold)" />
        <path d="M8 38c8-3 16-3 24 2 8-5 16-5 24-2v18c-8-3-16-3-24 2-8-5-16-5-24-2z" fill="none" stroke="url(#logoGold)" strokeWidth="3" strokeLinejoin="round" />
        <path d="M32 40v18" stroke="url(#logoGold)" strokeWidth="3" />
      </svg>
      <h1 className="font-display text-4xl font-bold leading-tight tracking-[0.12em] text-or-gradient drop-shadow-[0_2px_20px_rgba(246,201,69,0.35)] sm:text-6xl">
        LE MAÎTRE
        <br />
        DE LA PAROLE
      </h1>
    </div>
  );
}

export function Page({ title, children, back = '/' }: { title: string; children: ReactNode; back?: string }) {
  return (
    <div className="relative mx-auto min-h-screen max-w-5xl px-4 pb-16 pt-6">
      <div className="plateau-lights" />
      <header className="relative z-10 mb-8 flex items-center justify-between gap-4">
        <Link to={back} className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 hover:border-or-400 hover:text-or-300">
          ← Retour
        </Link>
        <Logo size="sm" />
        <SoundToggle />
      </header>
      <h2 className="relative z-10 mb-6 font-display text-3xl font-bold tracking-wider text-or-gradient">{title}</h2>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function SoundToggle() {
  const s = useSettings();
  return (
    <button
      type="button"
      onClick={() => updateSettings({ sound: !s.sound })}
      className="rounded-full border border-white/15 px-3 py-2 text-sm hover:border-or-400"
      aria-label={s.sound ? 'Couper le son' : 'Activer le son'}
      title={s.sound ? 'Couper le son' : 'Activer le son'}
    >
      {s.sound ? '🔊' : '🔇'}
    </button>
  );
}

export function GoldButton({ children, onClick, disabled, type = 'button', className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit'; className?: string }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl bg-gradient-to-b from-or-300 to-or-500 px-6 py-3 font-bold uppercase tracking-wider text-nuit-900 shadow-[0_0_24px_rgba(246,201,69,0.35)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, onClick, className = '' }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border border-white/20 px-5 py-3 font-semibold text-white/90 transition hover:border-or-400 hover:text-or-300 active:scale-[0.98] ${className}`}
    >
      {children}
    </button>
  );
}

export const LEVEL_NAMES = { facile: 'Facile', intermediaire: 'Intermédiaire', expert: 'Expert' } as const;
