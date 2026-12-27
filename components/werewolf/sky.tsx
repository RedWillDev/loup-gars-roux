'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { promo } from '@/lib/werewolf/media';
import { Moon } from 'lucide-react';

/** Three claw slashes. */
export function Claws({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          style={{ '--c': i } as CSSProperties}
          d={`M${22 + i * 28} 8 C ${30 + i * 28} 44, ${36 + i * 28} 78, ${30 + i * 28} 112 C ${40 + i * 28} 78, ${42 + i * 28} 40, ${26 + i * 28} 8 Z`}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

const eyes = [
  { x: 8, y: 74, d: 0 },
  { x: 23, y: 81, d: 2.4 },
  { x: 71, y: 78, d: 4.1 },
  { x: 88, y: 84, d: 1.3 },
  { x: 32, y: 91, d: 6 },
];
const embers = Array.from({ length: 14 }, (_, i) => ({
  x: (i * 37) % 100,
  d: (i * 1.7) % 9,
  s: 6 + (i % 5) * 1.6,
}));

/** Background scenery: moonlit village, eyes in the shadows, embers. */
export function Sky({ blood = false }: { blood?: boolean }) {
  return (
    <div className={`v-sky ${blood ? 'v-blood' : ''}`} aria-hidden="true">
      <img className="moonlit" src={promo('lune.webp')} alt="" />
      <div className="v-stars" />
      <div className="v-stars v-stars-2" />
      <div className="v-embers">
        {embers.map((e, i) => (
          <i
            key={i}
            style={{ '--x': `${e.x}%`, '--d': `${e.d}s`, '--s': `${e.s}s` } as CSSProperties}
          />
        ))}
      </div>
      <div className="v-fog" />
      <div className="v-tint" />
      <div className="v-forest-eyes">
        {eyes.map((e, i) => (
          <span
            key={i}
            style={{ '--x': `${e.x}%`, '--y': `${e.y}%`, '--d': `${e.d}s` } as CSSProperties}
          >
            <i />
            <i />
          </span>
        ))}
      </div>
    </div>
  );
}

type Curtain = { id: number; kind: 'night' | 'day' | 'vote' | 'reveal' };
const curtainText: Record<Curtain['kind'], [string, string]> = {
  night: ['La nuit tombe', 'Le village s’endort…'],
  day: ['Le jour se lève', 'Le village se réveille'],
  vote: ['L’heure du vote', 'Le village désigne un suspect'],
  reveal: ['La vérité éclate', 'Les cartes se retournent'],
};

/** Short full-screen transition when the phase changes. It never blocks taps. */
export function PhaseCurtain({ phase }: { phase: string | undefined }) {
  const [curtain, setCurtain] = useState<Curtain | null>(null);
  const previous = useRef(phase);
  const count = useRef(0);
  useEffect(() => {
    const from = previous.current;
    previous.current = phase;
    if (!from || !phase || from === phase) return;
    setCurtain(null);
    const kind: Curtain['kind'] | null =
      phase === 'night'
        ? 'night'
        : phase === 'vote'
          ? 'vote'
          : phase === 'reveal'
            ? 'reveal'
            : phase === 'day' && ['night', 'resolution', 'discovery'].includes(from)
              ? 'day'
              : null;
    if (!kind) return;
    const id = ++count.current;
    setCurtain({ id, kind });
    const t = setTimeout(() => setCurtain((c) => (c?.id === id ? null : c)), 2100);
    return () => clearTimeout(t);
  }, [phase]);
  if (!curtain) return null;
  const [title, sub] = curtainText[curtain.kind];
  return (
    <div key={curtain.id} className={`v-curtain v-curtain-${curtain.kind}`} aria-hidden="true">
      <div className="v-curtain-inner">
        {curtain.kind === 'night' ? (
          <Moon size={58} strokeWidth={1.6} color="#fff4dd" />
        ) : (
          <Claws className="v-curtain-claws" />
        )}
        <strong>{title}</strong>
        <span>{sub}</span>
      </div>
    </div>
  );
}
