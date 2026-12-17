import { useEffect, useState } from 'react';
import { speechDuration } from '../../host/voice';

/** Animateur virtuel : portrait animé et bulle de dialogue. La bouche bouge pendant la réplique. */
export function HostAvatar({ talking, size = 96 }: { talking: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden className="drop-shadow-[0_0_18px_rgba(246,201,69,0.35)]">
      <defs>
        <radialGradient id="hostBg" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#1e2f6b" />
          <stop offset="100%" stopColor="#060b1f" />
        </radialGradient>
        <linearGradient id="hostGold" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#e3a71a" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="58" fill="url(#hostBg)" stroke="url(#hostGold)" strokeWidth="3" />
      {/* costume */}
      <path d="M22 118c4-22 20-32 38-32s34 10 38 32" fill="#0b1433" stroke="url(#hostGold)" strokeWidth="1.5" />
      <path d="M52 88l8 14 8-14" fill="#f8fafc" />
      <path d="M58 92h4l1 10h-6z" fill="#e3a71a" />
      {/* visage */}
      <ellipse cx="60" cy="56" rx="22" ry="26" fill="#8d5a3b" />
      <path d="M38 50c0-18 10-26 22-26s22 8 22 26c-4-8-10-12-22-12s-18 4-22 12z" fill="#1b130e" />
      <ellipse cx="51" cy="56" rx="2.6" ry="3" fill="#1b130e">
        <animate attributeName="ry" values="3;3;0.4;3" keyTimes="0;0.92;0.96;1" dur="4s" repeatCount="indefinite" />
      </ellipse>
      <ellipse cx="69" cy="56" rx="2.6" ry="3" fill="#1b130e">
        <animate attributeName="ry" values="3;3;0.4;3" keyTimes="0;0.92;0.96;1" dur="4s" repeatCount="indefinite" />
      </ellipse>
      <path d="M46 50q5-3 10 0M64 50q5-3 10 0" stroke="#1b130e" strokeWidth="1.6" fill="none" />
      <ellipse cx="60" cy="71" rx="7" ry={talking ? 4 : 1.4} fill="#3b1d12">
        {talking && <animate attributeName="ry" values="1.2;4.5;2;5;1.5" dur="0.45s" repeatCount="indefinite" />}
      </ellipse>
    </svg>
  );
}

export function HostBubble({ text, compact = false }: { text: string | null; compact?: boolean }) {
  const [talking, setTalking] = useState(false);
  useEffect(() => {
    if (!text) return;
    setTalking(true);
    const id = setTimeout(() => setTalking(false), speechDuration(text));
    return () => clearTimeout(id);
  }, [text]);

  return (
    <div className="flex items-center gap-3">
      <HostAvatar talking={talking} size={compact ? 56 : 84} />
      <div className="relative min-h-12 flex-1 rounded-2xl border border-or-400/40 bg-nuit-800/80 px-4 py-3 shadow-[0_0_30px_rgba(246,201,69,0.12)] backdrop-blur">
        <div className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rotate-45 border-b border-l border-or-400/40 bg-nuit-800" />
        <p className="text-xs font-semibold uppercase tracking-widest text-or-400">L’animateur</p>
        <p key={text ?? ''} className={`animate-fade-in ${compact ? 'text-sm' : 'text-base sm:text-lg'} leading-snug text-white`}>
          {text ?? '…'}
        </p>
      </div>
    </div>
  );
}
