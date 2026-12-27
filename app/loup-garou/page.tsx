'use client';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Link as LinkIcon,
  Wifi,
  WifiOff,
  LockKeyhole,
  X,
  Monitor,
  PawPrint,
} from 'lucide-react';
import type { Player } from '@/lib/werewolf/engine';
import { Entrance } from '@/components/werewolf/entrance';
import { Finale, PlayerStage, ReviewRole } from '@/components/werewolf/player-stage';
import { useRoom } from '@/components/werewolf/use-room';
import { Sky, PhaseCurtain } from '@/components/werewolf/sky';
import { Configurator } from '@/components/werewolf/configurator';
import { Confirm, Narrator, PlayerEditor } from '@/components/werewolf/narrator';
export type RoomApi = ReturnType<typeof useRoom>;
export default function Werewolf() {
  return <WerewolfApp api={useRoom()} />;
}
/** The game screens; `api` is the server connection, or a local simulation for the preview. */
export function WerewolfApp({ api, simulateReads }: { api: RoomApi; simulateReads?: () => void }) {
  const { room, ready, busy, error, connected } = api;
  const [notice, setNotice] = useState('');
  const [edit, setEdit] = useState<Player | null>(null);
  const [removing, setRemoving] = useState<Player | null>(null);
  const [review, setReview] = useState(false);
  const [ambient, setAmbient] = useState('#ffffff');
  const [now, setNow] = useState(Date.now());
  const [wake, setWake] = useState(false);
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const offset = useRef(0);
  useEffect(() => {
    if (room) offset.current = room.serverTime - Date.now();
  }, [room?.serverTime]);
  useEffect(() => {
    if (!room) return;
    const wait = Math.max(0, room.ambient.at - Date.now() - offset.current);
    const timer = setTimeout(() => setAmbient(room.ambient.color), wait);
    return () => clearTimeout(timer);
  }, [room?.ambient.at, room?.ambient.color]);
  useEffect(() => {
    if (room?.phase !== 'reveal') return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [room?.phase, room?.reveal?.id]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 6500);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    function hide() {
      if (document.hidden) {
        document.documentElement.dataset.lgHidden = 'true';
        setReview(false);
        setEdit(null);
        api.setPin(null);
      } else {
        document.documentElement.dataset.lgHidden = 'false';
        if (wake && 'wakeLock' in navigator)
          void navigator.wakeLock
            .request('screen')
            .then((l) => {
              wakeRef.current = l;
            })
            .catch(() => setWake(false));
      }
    }
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      delete document.documentElement.dataset.lgHidden;
    };
  }, [wake]);
  useEffect(() => setReview(false), [room?.phase, room?.session]);
  useEffect(() => {
    if (room?.mode === 'player' || ['discovery', 'end'].includes(room?.phase ?? ''))
      window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [room?.phase]);
  useEffect(
    () => () => {
      void wakeRef.current?.release();
    },
    [],
  );
  async function toggleWake() {
    if (wake) {
      await wakeRef.current?.release();
      setWake(false);
      return;
    }
    if (!('wakeLock' in navigator)) {
      setNotice(
        'Le maintien d’écran n’est pas disponible ici. Tu peux régler la veille dans les réglages du téléphone.',
      );
      return;
    }
    try {
      wakeRef.current = await navigator.wakeLock.request('screen');
      setWake(true);
    } catch {
      setNotice(
        'Le téléphone n’a pas autorisé le maintien de l’écran. Vérifie les réglages de veille.',
      );
    }
  }
  async function copy(v: string) {
    try {
      await navigator.clipboard.writeText(v);
      setNotice('Copié !');
    } catch {
      setNotice(`À copier : ${v}`);
    }
  }
  const target =
    room?.mode === 'narrator' && ['lobby', 'configuration'].includes(room.phase)
      ? room.full.find((p) => p.id === removing?.id && p.badge === removing.badge)
      : undefined;
  const isPlayer = room?.mode === 'player';
  const revelation = room?.phase === 'reveal' && room.reveal;
  const revealFinished =
    !!revelation && now + offset.current >= revelation.at + revelation.deaths.length * 5200;
  const dead = isPlayer && !room.me.alive && !room.awakening;
  const night = isPlayer && room.phase === 'night';
  const revealActive = isPlayer && !!revelation && !revealFinished;
  const dark = night || revealActive || (dead && room?.phase !== 'end');
  const phaseClass = !room
    ? 'v-entry-mode'
    : room.phase === 'end'
      ? 'v-end-mode'
      : dark ||
          (room.mode === 'narrator' &&
            (room.phase === 'night' ||
              (room.phase === 'resolution' && room.resolutionSource === 'night' && !room.awakening)))
        ? 'v-night-mode'
        : ['lobby', 'configuration'].includes(room.phase)
          ? 'v-dusk-mode'
          : 'v-day-mode';
  const tint = night
    ? ambient
    : revealActive
      ? '#5b1220'
      : dead && room?.phase !== 'end'
        ? '#3b111a'
        : undefined;
  return (
    <div
      className={`v-shell ${isPlayer && ((!dark && room.phase !== 'end') || (night && !dead)) ? 'v-player-fit' : ''} ${phaseClass} ${dead ? 'v-is-dead' : ''} ${room?.mode === 'narrator' ? 'v-narrator-mode' : ''}`}
      style={tint ? ({ '--tint': tint } as React.CSSProperties) : undefined}
    >
      {room && (
        <>
          {dark && <Sky blood={revealActive || dead} />}
          {isPlayer && <PhaseCurtain phase={room.phase} />}
          <header className="v-topbar">
            <button className="v-link" onClick={api.leaveView}>
              <ArrowLeft size={16} /> Accueil
            </button>
            <span className="v-brand">
              <PawPrint size={17} fill="currentColor" />
              Loup-Garou
            </span>
            <div className="v-topbar-right">
              <button
                className={`v-icon-button v-wake ${wake ? 'v-active' : ''}`}
                aria-label={wake ? 'Désactiver le maintien de l’écran' : 'Garder l’écran allumé'}
                onClick={() => void toggleWake()}
              >
                <Monitor size={16} />
              </button>
              <span className={`v-sync ${connected ? '' : 'v-offline'}`} role="status">
                {connected ? <Wifi size={16} /> : <WifiOff size={16} />}
                <span className="sr-only">{connected ? 'Synchronisé' : 'Reconnexion…'}</span>
              </span>
            </div>
          </header>
        </>
      )}
      {notice && (
        <div className="v-toast" role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className="v-error" role="alert">
          {error}
          <button aria-label="Fermer" onClick={() => api.setError('')}>
            <X size={16} />
          </button>
          {api.retry && (
            <button className="v-link" onClick={() => void api.retry?.()}>
              Réessayer l’action
            </button>
          )}
        </div>
      )}
      {!room ? (
        <Entrance api={api} />
      ) : (
        <main className="v-main">
          {room.mode === 'narrator' && room.phase !== 'end' && (
            <>
              {['lobby', 'configuration'].includes(room.phase) ? (
                <div className="v-invite v-reveal-in">
                  <div>
                    <p className="v-eyebrow">Code de la salle</p>
                    <button
                      className="v-room-code"
                      onClick={() => void copy(room.code)}
                      aria-label={`Copier le code ${room.code}`}
                    >
                      {room.code.split('').map((c, i) => (
                        <span key={i} style={{ '--i': i } as React.CSSProperties}>
                          {c}
                        </span>
                      ))}
                      <Copy size={18} />
                    </button>
                  </div>
                  <button
                    className="v-button v-ghost"
                    onClick={() => void copy(`${location.origin}/?salle=${room.code}`)}
                  >
                    <LinkIcon size={16} />
                    Inviter
                  </button>
                </div>
              ) : (
                <div className="v-mini-code">
                  <span>Salle</span>
                  <button onClick={() => void copy(room.code)}>
                    {room.code}
                    <Copy size={13} />
                  </button>
                </div>
              )}
              {api.pin && (
                <div className="v-secret-pin sensitive v-reveal-in">
                  <LockKeyhole size={20} />
                  <button
                    className="v-copy-secret"
                    aria-label="Copier le code narrateur"
                    onClick={() => void copy(api.pin!)}
                  >
                    <strong>{api.pin.match(/.{1,4}/g)?.join('-')}</strong>
                    <Copy size={16} />
                  </button>
                  <p>
                    <b>Code narrateur, garde-le secret.</b>
                    <br />
                    Copie-le avant de fermer pour reprendre la narration ailleurs.
                  </p>
                  <button
                    className="v-icon-button"
                    aria-label="J’ai noté le code narrateur"
                    onClick={() => api.setPin(null)}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}
            </>
          )}
          {room.phase === 'end' ? (
            <Finale
              leave={api.leaveView}
              room={room}
              restart={() => void api.action({ type: 'restart' })}
            />
          ) : room.mode === 'narrator' ? (
            ['lobby', 'configuration'].includes(room.phase) ? (
              <Configurator
                onRemove={setRemoving}
                n={room}
                online={room.online}
                act={api.action}
                busy={busy || !connected}
                onEdit={setEdit}
              />
            ) : (
              <Narrator
                simulateReads={simulateReads}
                n={room}
                act={api.action}
                busy={busy || !connected}
                onEdit={setEdit}
              />
            )
          ) : (
            <PlayerStage
              room={room}
              clock={now + offset.current}
              onAcknowledge={() => void api.acknowledge()}
              onReview={() => setReview(true)}
            />
          )}
        </main>
      )}
      {room?.mode === 'narrator' && (
        <PlayerEditor
          p={edit}
          lobby={['lobby', 'configuration'].includes(room.phase)}
          act={api.action}
          busy={busy}
          onClose={() => setEdit(null)}
          onNotice={setNotice}
        />
      )}
      <Confirm
        value={
          target
            ? {
                title: 'Déconnecter ' + target.name + ' ?',
                text:
                  (target.badge ? 'Connexion n° ' + target.badge + '. ' : '') +
                  'Sa place sera libérée. Les autres joueurs resteront connectés. Cette personne pourra rejoindre à nouveau avec le code de la salle.',
                button: 'Déconnecter',
                run: () => {
                  if (!busy && connected) void api.action({ type: 'remove', id: target.id });
                },
              }
            : null
        }
        onClose={() => setRemoving(null)}
      />
      <ReviewRole room={room} open={review} onOpenChange={setReview} />
    </div>
  );
}
