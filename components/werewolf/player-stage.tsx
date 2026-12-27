'use client';
import { useEffect, useState, type CSSProperties } from 'react';
import {
  Pause,
  Play,
  ChevronDown,
  ChevronUp,
  Users,
  Sun,
  Moon,
  Skull,
  HeartCrack,
  Trophy,
  Eye,
  PawPrint,
  Sparkles,
  Shield,
  Flower2,
  Flame,
  Music,
  Feather,
  Swords,
  TreePine,
  Compass,
  Gem,
  Drama,
  Link2,
  Heart,
  LockKeyhole,
  Gavel,
  Theater,
  HandHeart,
  VolumeX,
  Search,
  Dumbbell,
  HelpCircle,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ROLES, campNames, type RoleId } from '@/lib/werewolf/roles';
import type { View } from '@/lib/werewolf/engine';
import { cardBack, promo } from '@/lib/werewolf/media';
import { RoleCard, PersonalCard } from './cards';

function Roster({ room }: { room: View }) {
  return (
    <div className="v-roster-public">
      {room.players.map((p, i) => (
        <div
          className={`v-person ${!p.alive ? 'v-dead' : ''}`}
          key={p.id}
          style={{ '--i': i } as CSSProperties}
        >
          {p.role ? <RoleCard role={p.role} small /> : <span className="v-avatar">{i + 1}</span>}
          <div>
            <strong>
              {p.name}
              {room.mode === 'player' && p.id === room.you ? ' · toi' : ''}
              {p.mute && <VolumeX size={13} />}
            </strong>
            <small>
              {p.role
                ? `${ROLES[p.role].name}${p.graced ? ' · ne vote plus' : ''}`
                : ['lobby', 'configuration'].includes(room.phase)
                  ? room.online.includes(p.id)
                    ? 'Connecté'
                    : 'Reconnexion…'
                  : p.alive
                    ? p.mute
                      ? 'Muet'
                      : 'Vivant'
                    : 'Mort'}
            </small>
          </div>
        </div>
      ))}
    </div>
  );
}

const roleMarks: Record<RoleId, typeof Eye> = {
  wolf: PawPrint,
  villager: Sun,
  seer: Eye,
  witch: Sparkles,
  hunter: Compass,
  cupid: Heart,
  girl: Moon,
  protector: Shield,
  bear: PawPrint,
  fox: Flame,
  elder: TreePine,
  angel: Feather,
  piper: Music,
  wild: Flower2,
  whitewolf: Moon,
  infect: Flame,
  sisters: Link2,
  knight: Swords,
  idiot: Drama,
  scapegoat: Gem,
  thief: LockKeyhole,
  judge: Gavel,
  actor: Theater,
  servant: HandHeart,
  puppeteer: VolumeX,
  monkey: Search,
  colossus: Dumbbell,
};

function Reveal({ room, clock }: { room: View; clock: number }) {
  const reveal = room.reveal!;
  const elapsed = clock - reveal.at;
  const i = Math.max(0, Math.min(reveal.deaths.length - 1, Math.floor(elapsed / 5200)));
  const d = reveal.deaths[i];
  const flip = elapsed >= 0 && elapsed - i * 5200 > 1500;
  const previous = d.linked ? reveal.deaths.find((x) => x.id === d.linked) : null;
  const Mark = d.role ? roleMarks[d.role] : HelpCircle;
  const color = d.role ? ROLES[d.role].color : '#6d6a75';
  useEffect(() => {
    if (elapsed >= 0) navigator.vibrate?.(22);
  }, [reveal.id, i, elapsed >= 0]);
  return (
    <section className="v-revelation">
      {reveal.deaths.length > 1 && (
        <p className="v-count">
          {i + 1} sur {reveal.deaths.length}
        </p>
      )}
      <h1 key={d.id} className="v-reveal-in">
        {d.name} {reveal.grace ? 'est gracié…' : 'a été éliminé…'}
      </h1>
      <div
        key={`card-${d.id}`}
        className={`v-reveal-flip ${flip ? 'v-show' : ''}`}
        style={{ '--role': color } as CSSProperties}
      >
        {flip && (
          <div className="v-aura" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <Mark key={k} style={{ '--k': k } as CSSProperties} />
            ))}
          </div>
        )}
        <div className="v-flip-inner">
          <div className="v-flip-back">
            <RoleCard back shape="tall" />
          </div>
          <div className="v-flip-front">
            <RoleCard role={d.role} shape="tall" className="v-kenburns" />
          </div>
        </div>
      </div>
      <h2 style={{ opacity: flip ? 1 : 0 }}>{d.role ? ROLES[d.role].name : 'Rôle inconnu'}</h2>
      <p style={{ opacity: flip ? 1 : 0 }}>
        {d.role && d.camp
          ? campNames[d.camp]
          : d.takenBy
            ? `${d.takenBy}, la Servante Dévouée, a pris sa place.`
            : ''}
      </p>
      {d.linked && flip && (
        <div className="v-lover-link">
          {previous && <RoleCard role={previous.role} small />}
          <HeartCrack size={26} />
          <span>Liés par l’amour, jusqu’au bout.</span>
        </div>
      )}
    </section>
  );
}

export function Finale({
  room,
  restart,
  leave,
}: {
  room: View;
  restart: () => void;
  leave: () => void;
}) {
  const host = room.mode === 'narrator';
  const actions = (
    <div className="v-actions end-buttons">
      {host && (
        <button className="v-button v-glow" onClick={restart}>
          Rejouer avec les mêmes joueurs
        </button>
      )}
      <button className="v-button v-ghost" onClick={leave}>
        Retour à l’accueil
      </button>
    </div>
  );
  return (
    <section className="v-finale">
      <div className="v-trophy">
        <Trophy size={36} />
      </div>
      <h1 className="v-reveal-in">
        {room.winner?.camp === 'Aucun survivant' ? (
          'Personne ne survit.'
        ) : (
          <>
            {room.winner?.camp}
            <br />
            <span>
              remporte
              {room.winner?.camp === 'Les Loups-Garous' || room.winner?.camp === 'Les Amoureux'
                ? 'nt'
                : ''}{' '}
              la partie
            </span>
          </>
        )}
      </h1>
      <p>{room.winner?.reason}</p>
      {host && actions}
      <div className="v-final-cards">
        {room.final?.players.map((p, i) => (
          <article
            className={`v-final-card ${room.winner?.ids.includes(p.id) ? 'v-winner' : ''}`}
            key={p.id}
            style={{ '--i': i } as CSSProperties}
          >
            <RoleCard role={p.role} />
            <strong>{p.name}</strong>
            <span>{p.role && ROLES[p.role].name}</span>
            <small>
              {campNames[p.camp]} · {p.alive ? 'survivant' : 'mort'}
            </small>
          </article>
        ))}
      </div>
      <div className="v-log">
        <h3>Les moments de la partie</h3>
        {room.final?.events.map((e) => (
          <div className="v-log-item" key={e.id}>
            <small>{e.label}</small>
            <p>{e.text}</p>
          </div>
        ))}
      </div>
      {!host && actions}
    </section>
  );
}

export function PlayerStage({
  room,
  clock,
  onAcknowledge,
  onReview,
}: {
  room: View & { mode: 'player' };
  clock: number;
  onAcknowledge: () => void;
  onReview: () => void;
}) {
  const revelation = room.phase === 'reveal' && room.reveal;
  const revealActive = !!revelation && clock < revelation.at + revelation.deaths.length * 5200;
  const dead = !room.me.alive && !room.awakening;
  const night = room.phase === 'night';

  if (revealActive) return <Reveal room={room} clock={clock} />;
  if (dead)
    return (
      <div className="v-sleep v-dead-screen">
        <Skull size={38} />
        <h1>Tu es mort.</h1>
        <p>Reste silencieux : tu suis la partie en spectateur jusqu’à la fin.</p>
      </div>
    );
  if (night)
    return (
      <div className="v-sleep">
        <h1>Ferme les yeux</h1>
        <p>
          Le narrateur guide la nuit.
          <br />
          Garde le jeu ouvert et l’écran allumé.
        </p>
      </div>
    );
  if (room.phase === 'discovery' && room.me.role)
    return (
      <PersonalCard
        key={room.dealId ?? room.me.role}
        role={room.me.role}
        camp={room.me.camp}
        acknowledged={room.me.read}
        onAcknowledge={onAcknowledge}
      />
    );
  return <Village room={room} onReview={onReview} />;
}

export function ReviewRole({
  room,
  open,
  onOpenChange,
}: {
  room: View | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  return (
    <Dialog open={open && room?.mode === 'player'} onOpenChange={onOpenChange}>
      <DialogContent className="v-dialog v-review sensitive">
        <DialogTitle>Revoir mon rôle</DialogTitle>
        <DialogDescription className="sr-only">
          Ta carte reste secrète. Un toucher la révèle pendant trois secondes.
        </DialogDescription>
        {room?.mode === 'player' && room.me.role && (
          <PersonalCard
            key={room.dealId ?? room.me.role}
            role={room.me.role}
            camp={room.me.camp}
            compact
            acknowledged
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// Même décor pour tous les joueurs : le choix ne dépend d'aucune carte secrète.
const dayScenes = ['fete', 'masques', 'jour', 'bouclier', 'marche', 'enquete', 'pont'];
function DayViews({ day }: { day: number }) {
  const start = ((Math.max(1, day) - 1) * 3) % dayScenes.length;
  return (
    <div className="day-views" key={start}>
      {dayScenes.map((_, i) => {
        const file = dayScenes[(start + i) % dayScenes.length];
        return (
          <img
            key={file}
            className="scene-image"
            src={promo(file + '.webp')}
            alt=""
            style={{
              animationDelay: i ? 12 * i - 2 + 's' : undefined,
              objectPosition: file === 'bouclier' ? '50% 9%' : undefined,
            }}
          />
        );
      })}
    </div>
  );
}

function Village({ room, onReview }: { room: View & { mode: 'player' }; onReview: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const lobby = ['lobby', 'configuration'].includes(room.phase);
  const present = room.players.filter((p) => room.online.includes(p.id)).length;
  const living = room.players.filter((p) => p.alive).length;
  const meMute = room.players.find((p) => p.id === room.you)?.mute;
  const vote = room.phase === 'vote';
  const status = lobby
    ? present < room.expected
      ? 'Les habitants arrivent au village.'
      : room.compositionReady
        ? 'Les rôles sont prêts !'
        : 'Tout le monde est là !'
    : room.awakening
      ? 'Écoute les annonces du narrateur.'
      : vote
        ? room.secondVote
          ? 'Le Juge a fait son signe. On revote sans débat.'
          : 'Désigne ton suspect au signal du narrateur.'
        : room.voteClosed
          ? 'Attends que le narrateur appelle la nuit.'
          : 'Écoute les autres et défends ton point de vue.';
  useEffect(() => setExpanded(false), [room.phase]);
  return (
    <section
      className={'waiting village-scene ' + (lobby ? 'tavern' : 'square') + (paused ? ' still' : '')}
    >
      <div className="panorama" aria-hidden="true">
        {lobby ? (
          <div className="inn-view">
            <img className="inn-art" src={promo('auberge.webp')} alt="" />
            <div className="inn-deal">
              {[0, 1, 2].map((i) => (
                <img key={i} src={cardBack} alt="" draggable={false} />
              ))}
            </div>
          </div>
        ) : (
          <DayViews day={room.day} />
        )}
        <div className="sun-dust">
          {Array.from({ length: 15 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + '%',
                top: 18 + ((i * 19) % 65) + '%',
                animationDelay: -i * 1.35 + 's',
              }}
            />
          ))}
        </div>
      </div>
      <div className="scene-head">
        <span>
          {lobby ? 'Salle' : 'Jour'} <b>{lobby ? room.code : Math.max(1, room.day)}</b>
        </span>
        {lobby && room.me.badge && (
          <span className="scene-connection">
            Connexion <b>n° {room.me.badge}</b>
          </span>
        )}
        <button
          aria-label={paused ? 'Lire l’animation' : 'Mettre en pause'}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={17} fill="currentColor" /> : <Pause size={17} fill="currentColor" />}
        </button>
      </div>
      <div className="scene-foot">
        <h1>
          {lobby
            ? 'Le village prend vie…'
            : vote
              ? room.secondVote
                ? 'Second vote !'
                : 'Le village vote'
              : room.voteClosed
                ? 'Le vote est terminé'
                : 'Le village est réveillé'}
        </h1>
        <p role="status">{status}</p>
        {!lobby && (
          <div className="day-news">
            {meMute && (
              <p>
                <VolumeX size={16} /> Tu es muet. Gestes et vote uniquement.
              </p>
            )}
            {room.announcement && room.phase === 'day' && <p>{room.announcement}</p>}
          </div>
        )}
        <button
          className="members-toggle"
          aria-expanded={expanded}
          aria-haspopup="dialog"
          onClick={() => setExpanded(true)}
        >
          <Users size={20} />
          {lobby ? 'Membres de la partie' : 'Joueurs en vie'}
          <span>
            {lobby ? present : living}/{room.expected}
          </span>
          <ChevronUp size={21} />
        </button>
        {!lobby && (
          <button className="review-link" onClick={onReview}>
            <Eye size={18} /> Revoir mon rôle
          </button>
        )}
      </div>
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent showCloseButton={false} className="v-dialog members-sheet">
          <div>
            <DialogTitle>Membres de la partie</DialogTitle>
            <DialogDescription>
              {lobby
                ? present + ' sur ' + room.expected + ' en ligne'
                : living + ' sur ' + room.expected + ' en vie'}
            </DialogDescription>
          </div>
          <button
            className="v-icon-button"
            aria-label="Replier la liste"
            onClick={() => setExpanded(false)}
          >
            <ChevronDown size={20} />
          </button>
          {lobby ? (
            <ul>
              {room.players.map((p, i) => {
                const online = room.online.includes(p.id);
                return (
                  <li key={p.id}>
                    <span className="v-avatar">{i + 1}</span>
                    <strong>
                      {p.name}
                      {p.id === room.you ? ' · toi' : ''}
                    </strong>
                    <small className={online ? 'connected' : ''}>
                      {online ? 'Connecté' : 'Reconnexion en cours'}
                    </small>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Roster room={room} />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
