'use client';
import { useState, useEffect, useRef, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import {
  Target,
  Sparkles,
  ShieldCheck,
  Link2,
  Users,
  Clock3,
  HelpCircle,
  LockKeyhole,
  X,
  Fingerprint,
  EyeOff,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ROLES, campNames, type RoleId, type Camp } from '@/lib/werewolf/roles';
import { CardRevealTimer } from '@/lib/werewolf/card-reveal';
import { portrait, thumb, video, cardBack, faceY } from '@/lib/werewolf/media';

type Shape = 'tile' | 'tall' | 'wide';

/** object-position (percent) that puts the face at `anchor` of a box whose height is `ratio` of the 9:16 portrait. */
function focus(face: number, ratio: number, anchor: number) {
  return Math.round(Math.min(100, Math.max(0, ((face / 100 - anchor * ratio) / (1 - ratio)) * 100)));
}

/**
 * A role shown with its portrait. `tile` is a 3:4 card (lists), `tall` the full 9:16 card,
 * `wide` a banner cropped on the face, `small` a round avatar. No role (or `back`) shows the card back.
 */
export function RoleCard({
  role,
  back = false,
  small = false,
  shape = 'tile',
  named = false,
  className = '',
  label,
}: {
  role?: RoleId | null;
  back?: boolean;
  small?: boolean;
  shape?: Shape;
  named?: boolean;
  className?: string;
  label?: string;
}) {
  const face = !back && role ? role : null;
  const alt = face ? (label ?? ROLES[face].name) : 'Carte face cachée';
  const y = face ? faceY[face] : 42;
  if (small)
    return (
      <span className={`lg-role-card lg-small-card ${face ? '' : 'lg-back'} ${className}`}>
        <img
          src={face ? thumb(face) : cardBack}
          alt={alt}
          draggable={false}
          style={{ objectPosition: `50% ${face ? focus(y, 0.5625, 0.5) : 42}%` }}
        />
      </span>
    );
  const src = face ? (shape === 'tile' ? thumb(face) : portrait(face)) : cardBack;
  return (
    <div
      className={`lg-role-card lg-${shape} ${face ? '' : 'lg-back'} ${className}`}
      style={face ? ({ '--role': ROLES[face].color } as CSSProperties) : undefined}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        style={
          shape === 'tall' || !face
            ? undefined
            : {
                objectPosition: `50% ${shape === 'wide' ? focus(y, 0.3, 0.42) : focus(y, 0.75, 0.36)}%`,
              }
        }
      />
      {named && face && <span className="lg-card-name">{ROLES[face].name}</span>}
    </div>
  );
}

const campTone: Record<Camp, string> = {
  village: 'v-camp-village',
  wolves: 'v-camp-wolves',
  solo: 'v-camp-solo',
};
export function CampBadge({ camp }: { camp: Camp }) {
  return <span className={`v-camp ${campTone[camp]}`}>{campNames[camp]}</span>;
}

/** Full explanation sheet of a role: same structure for the 27 cards. */
export function RoleHelp({
  role,
  camp,
  onClose,
  locked,
  personal = false,
}: {
  personal?: boolean;
  role: RoleId | null;
  camp?: Camp;
  onClose: () => void;
  locked?: number;
}) {
  const r = role ? ROLES[role] : null;
  return (
    <Dialog open={!!r} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="v-dialog v-role-sheet sensitive story-sheet"
        style={r ? ({ '--role': r.color } as CSSProperties) : undefined}
      >
        {r && role && (
          <>
            <div className="v-sheet-hero">
              <RoleCard role={role} shape="wide" />
              <div className="v-sheet-title">
                <DialogTitle>{r.name}</DialogTitle>
                <CampBadge camp={camp ?? r.camp} />
                {locked !== undefined && (
                  <p className="v-lock-line">
                    <LockKeyhole size={14} />
                    Conseillé à partir de {r.minimum} joueurs
                  </p>
                )}
              </div>
              <button
                className="v-icon-button v-sheet-close"
                onClick={onClose}
                aria-label="Fermer la fiche"
              >
                <X size={20} />
              </button>
            </div>
            <div className="v-sheet-body" tabIndex={0}>
              <DialogDescription>
                <Clock3 size={16} />
                {r.timing}
              </DialogDescription>
              <dl>
                <div>
                  <dt>
                    <Target />
                    {personal ? 'Ton objectif' : 'Objectif'}
                  </dt>
                  <dd>{r.goal}</dd>
                </div>
                <div>
                  <dt>
                    <Sparkles />
                    {personal ? 'Ton pouvoir' : 'Pouvoir'}
                  </dt>
                  <dd>{r.power}</dd>
                </div>
                <div>
                  <dt>
                    <ShieldCheck />À respecter
                  </dt>
                  <dd>{r.limits}</dd>
                </div>
                <div>
                  <dt>
                    <Link2 />
                    Interactions
                  </dt>
                  <dd>{r.interactions}</dd>
                </div>
                {!personal && (
                  <div>
                    <dt>
                      <Users />
                      Table conseillée
                    </dt>
                    <dd>À partir de {r.minimum} joueurs.</dd>
                  </div>
                )}
              </dl>
            </div>
            <button className="v-button v-wide" onClick={onClose}>
              J’ai compris
            </button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function vibrate() {
  try {
    navigator.vibrate?.(18);
  } catch {
    /* Optional on phones. */
  }
}

type Stage = 'hidden' | 'video' | 'portrait';

/**
 * Tap the card: it turns over. First time, the role's video plays (muted) to the end, then the portrait
 * stays three seconds. Afterwards a tap shows the portrait only, three seconds. The card hides by itself,
 * or earlier with a tap on it or the "Cacher la carte" button. Discovery is recorded on the first deliberate tap, even if the film is skipped. The "?" opens the explanation from the bottom without turning the card. A missing video
 * falls back to the portrait.
 */
export function PersonalCard({
  role,
  camp,
  onAcknowledge,
  acknowledged = false,
  compact = false,
}: {
  role: RoleId;
  camp: Camp;
  onAcknowledge?: () => void;
  acknowledged?: boolean;
  compact?: boolean;
}) {
  const [stage, setStageState] = useState<Stage>('hidden');
  const stageRef = useRef<Stage>('hidden');
  const setStage = (v: Stage) => {
    stageRef.current = v;
    setStageState(v);
  };
  const [face, setFace] = useState(false);
  const [help, setHelp] = useState(false);
  const timer = useRef<CardRevealTimer | null>(null);
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  const film = useRef<HTMLVideoElement | null>(null);
  const filmBroken = useRef(false);
  const seen = useRef(false);
  const latest = useRef({ onAcknowledge, acknowledged });
  latest.current = { onAcknowledge, acknowledged };
  const clearWatchdog = () => {
    if (watchdog.current !== null) clearTimeout(watchdog.current);
    watchdog.current = null;
  };
  const clearClosing = () => {
    if (closing.current !== null) clearTimeout(closing.current);
    closing.current = null;
  };
  /** Turn the card back without changing its discovery status. */
  const close = useRef<(() => void) | null>(null);
  useEffect(() => {
    seen.current = false;
    filmBroken.current = false;
    const finish = () => {
      const wasPortrait = stageRef.current === 'portrait';
      setStage('hidden');
      film.current?.pause();
      clearWatchdog();
      clearClosing();
      closing.current = setTimeout(() => {
        setFace(false);
        closing.current = null;
      }, 850);
      if (wasPortrait) vibrate();
    };
    close.current = () => {
      clock.cancel();
      finish();
    };
    const clock = new CardRevealTimer(() => {
      clearClosing();
      clearWatchdog();
      setFace(true);
      setStage('portrait');
      vibrate();
    }, finish);
    timer.current = clock;
    // Flush before a possible app-switcher snapshot.
    const hide = () => {
      clock.cancel();
      clearClosing();
      clearWatchdog();
      film.current?.pause();
      flushSync(() => {
        setStage('hidden');
        setFace(false);
        setHelp(false);
      });
    };
    const mask = () => {
      if (document.hidden) hide();
    };
    document.addEventListener('visibilitychange', mask);
    window.addEventListener('pagehide', hide);
    window.addEventListener('blur', hide);
    return () => {
      clock.cancel();
      clearClosing();
      clearWatchdog();
      timer.current = null;
      close.current = null;
      document.removeEventListener('visibilitychange', mask);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('blur', hide);
    };
  }, [role]);

  function toPortrait() {
    clearWatchdog();
    timer.current?.open();
  }
  function tap() {
    if (stageRef.current !== 'hidden') {
      close.current?.();
      return;
    }
    const v = film.current;
    // The film plays for the first discovery only; reviews show the portrait.
    const first = !compact && !acknowledged && !seen.current;
    if (first) {
      seen.current = true;
      latest.current.onAcknowledge?.();
    }
    if (!first || filmBroken.current || !v) {
      toPortrait();
      return;
    }
    clearClosing();
    setFace(true);
    setStage('video');
    vibrate();
    try {
      v.currentTime = 0;
    } catch {
      /* Not loaded yet. */
    }
    // play() must start inside the tap for mobile browsers.
    v.play().catch(() => {
      filmBroken.current = true;
      if (stageRef.current === 'video') toPortrait();
    });
    watchdog.current = setTimeout(() => {
      filmBroken.current = true;
      if (stageRef.current === 'video') toPortrait();
    }, 12000);
  }
  const open = stage !== 'hidden';
  return (
    <section className={`v-personal ${compact ? 'v-personal-compact' : ''} sensitive`}>
      {!compact && (
        <header className="v-reveal-in">
          <h1>{acknowledged ? 'Ta carte' : 'Découvre ton rôle'}</h1>
          <p className="v-muted">
            {open ? 'Touche la carte pour la cacher.' : 'Cache ton écran, puis touche la carte.'}
          </p>
        </header>
      )}
      <div className="v-personal-stage">
        <button
          className={`v-flip ${open ? 'v-flip-open' : ''}`}
          aria-label={
            open
              ? 'Cacher ma carte'
              : acknowledged || compact
                ? 'Revoir ma carte pendant trois secondes'
                : 'Découvrir mon rôle'
          }
          aria-pressed={open}
          onClick={tap}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="v-flip-inner">
            <div className="v-flip-back">
              <RoleCard back shape="tall" />
              {!open && (
                <span className="v-tap-hint">
                  <Fingerprint size={28} />
                </span>
              )}
            </div>
            <div className="v-flip-front sensitive">
              {!compact && (
                <video
                  ref={film}
                  className={`v-film ${stage === 'video' ? 'v-on' : ''}`}
                  src={video(role)}
                  muted
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  disableRemotePlayback
                  onEnded={() => { if (stageRef.current === 'video') toPortrait(); }}
                  onError={() => {
                    filmBroken.current = true;
                    if (stageRef.current === 'video') toPortrait();
                  }}
                  aria-hidden="true"
                />
              )}
              {face && (
                <RoleCard
                  role={role}
                  shape="tall"
                  className={`v-still ${stage === 'portrait' ? 'v-on' : ''}`}
                />
              )}
              {stage === 'portrait' && (
                <div className="v-still-name">
                  <strong>{ROLES[role].name}</strong>
                  <CampBadge camp={camp} />
                </div>
              )}
            </div>
          </div>
        </button>
      </div>
      <div className="v-countdown" aria-hidden="true">
        {stage === 'portrait' && <span key={`${role}-${seen.current}`} />}
      </div>
      <div className="v-card-controls">
        <button
          className="v-icon-button v-help-round"
          aria-label="Comprendre mon rôle"
          onClick={() => setHelp(true)}
        >
          <HelpCircle size={22} />
        </button>
        {open ? (
          <button className="v-button v-ghost v-hide-card" onClick={() => close.current?.()}>
            <EyeOff size={18} /> Cacher la carte
          </button>
        ) : (
          <p className="v-card-hint">
            <LockKeyhole size={15} />
            {acknowledged || compact
              ? 'Touche la carte pour la revoir'
              : 'Personne ne doit voir ton écran'}
          </p>
        )}
      </div>
      {!compact && (
        <p className="v-muted v-center v-small" role="status">
          {acknowledged
            ? 'Carte découverte. Le narrateur est prévenu.'
            : seen.current
              ? 'Confirmation en cours…'
              : 'La carte se recache automatiquement.'}
        </p>
      )}
      <RoleHelp personal role={help ? role : null} camp={camp} onClose={() => setHelp(false)} />
    </section>
  );
}
