'use client';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Moon,
  Sun,
  Eye,
  EyeOff,
  Check,
  ArrowLeft,
  HelpCircle,
  History,
  RotateCcw,
  Pencil,
  Heart,
  HeartCrack,
  Skull,
  Gavel,
  Theater,
  Megaphone,
  VolumeX,
  Search,
  ShieldAlert,
  Swords,
  Trophy,
  Crown,
  Vote,
  Users,
  NotebookPen,
  ScrollText,
  ChevronRight,
  Ban,
  LockKeyhole,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogFooter,
} from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ROLES, campNames, actorEligible, type RoleId, type Camp } from '@/lib/werewolf/roles';
import { isWolf, monkeyVerdict, type NarratorView, type Player } from '@/lib/werewolf/engine';
import { nightScript, dayScript } from '@/lib/werewolf/script';
import { RoleCard, RoleHelp, CampBadge } from './cards';
import { RoleSelect, type Act } from './configurator';

type Confirmation = { title: string; text: string; button: string; run: () => void };
export function Confirm({ value, onClose }: { value: Confirmation | null; onClose: () => void }) {
  return (
    <AlertDialog open={!!value} onOpenChange={(v) => !v && onClose()}>
      <AlertDialogContent className="v-dialog">
        <AlertDialogTitle>{value?.title}</AlertDialogTitle>
        <AlertDialogDescription>{value?.text}</AlertDialogDescription>
        <AlertDialogFooter className="v-dialog-actions">
          <AlertDialogCancel className="v-button v-ghost">Retour</AlertDialogCancel>
          <AlertDialogAction
            className="v-button"
            onClick={() => {
              value?.run();
              onClose();
            }}
          >
            {value?.button}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PlayerEditor({
  p,
  lobby,
  act,
  busy,
  onClose,
  onNotice,
}: {
  p: Player | null;
  lobby: boolean;
  act: Act;
  busy: boolean;
  onClose: () => void;
  onNotice: (s: string) => void;
}) {
  const [name, setName] = useState('');
  const [role, setRole] = useState<RoleId>('villager');
  const [camp, setCamp] = useState<Camp>('village');
  const [alive, setAlive] = useState(true);
  const [power, setPower] = useState(true);
  const [charmed, setCharmed] = useState(false);

  useEffect(() => {
    if (p) {
      setName(p.name);
      setRole(p.role ?? 'villager');
      setCamp(p.camp);
      setAlive(p.alive);
      setPower(p.power);
      setCharmed(p.charmed);
    }
  }, [p?.id]);
  async function save() {
    if (!p) return;
    const result = await act(
      lobby
        ? { type: 'rename', id: p.id, name }
        : { type: 'correct', id: p.id, role, camp, alive, power, charmed },
    );
    if (result) onClose();
  }
  return (
    <>
      <Dialog open={!!p} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="v-dialog sensitive">
          <DialogTitle>
            {lobby ? 'La place de' : 'Corriger'} {p?.name}
          </DialogTitle>
          <DialogDescription>
            {lobby
              ? 'Modifie le pseudo ou autorise cette personne à reprendre sa place sur un autre téléphone.'
              : 'Toute correction est inscrite dans l’historique. Une nuit en cours sera interrompue ; utilise plutôt Retour pour corriger un choix nocturne.'}
          </DialogDescription>
          <div className="v-form">
            {lobby ? (
              <label>
                Pseudo
                <input
                  className="v-input"
                  value={name}
                  maxLength={20}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            ) : (
              <>
                <label>
                  Rôle
                  <RoleSelect
                    value={role}
                    onChange={(r) => {
                      setRole(r);
                      setCamp(ROLES[r].camp);
                    }}
                  />
                </label>
                <label>
                  Camp actuel
                  <Select value={camp} onValueChange={(v) => setCamp(v as Camp)}>
                    <SelectTrigger className="v-select" aria-label="Camp actuel">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="v-select-menu">
                      {Object.entries(campNames).map(([id, name]) => (
                        <SelectItem value={id} key={id}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <label className="v-check-row">
                  <Checkbox checked={alive} onCheckedChange={(v) => setAlive(v === true)} />
                  Vivant
                </label>
                <label className="v-check-row">
                  <Checkbox checked={power} onCheckedChange={(v) => setPower(v === true)} />
                  Pouvoir encore actif
                </label>
                <label className="v-check-row">
                  <Checkbox checked={charmed} onCheckedChange={(v) => setCharmed(v === true)} />
                  Charmé par le Joueur de Flûte
                </label>
              </>
            )}
            <button className="v-button v-wide" disabled={busy} onClick={() => void save()}>
              Enregistrer
            </button>
            <div className="v-dialog-actions">
              <button
                className="v-button v-ghost"
                disabled={busy}
                onClick={async () => {
                  if (p && (await act({ type: 'transfer', id: p.id }))) {
                    onNotice(
                      `${p.name} peut rejoindre avec le même pseudo sur le nouvel appareil pendant 5 minutes.`,
                    );
                    onClose();
                  }
                }}
              >
                Autoriser la reconnexion
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Selectable living players, in seat order. */
export function Targets({
  players,
  selected,
  onChange,
  max = 1,
  allowed = () => true,
  order = false,
}: {
  players: Player[];
  selected: string[];
  onChange: (v: string[]) => void;
  max?: number;
  allowed?: (p: Player) => boolean;
  order?: boolean;
}) {
  return (
    <div className="v-targets">
      {players
        .map((p, seat) => ({ p, seat }))
        .filter(({ p }) => p.alive)
        .map(({ p, seat }, i) => {
          const on = selected.includes(p.id);
          const rank = selected.indexOf(p.id);
          return (
            <button
              key={p.id}
              className={`v-target ${on ? 'v-on' : ''}`}
              style={{ '--i': i } as CSSProperties}
              aria-pressed={on}
              disabled={!allowed(p)}
              onClick={() =>
                onChange(
                  on
                    ? selected.filter((id) => id !== p.id)
                    : max === 1
                      ? [p.id]
                      : selected.length < max
                        ? [...selected, p.id]
                        : selected,
                )
              }
            >
              <span className="v-avatar">{order && on ? rank + 1 : seat + 1}</span>
              <span className="v-target-name">{p.name}</span>
              {on && <Check size={16} className="v-pop" />}
              {p.mute && <VolumeX size={14} className="v-mute-icon" />}
            </button>
          );
        })}
    </div>
  );
}

function Peek({ p, all, discovery }: { p: Player; all: boolean; discovery: boolean }) {
  const [peek, setPeek] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function stop() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    setPeek(false);
  }
  function start() {
    if (!all && timer.current === null) timer.current = setTimeout(() => setPeek(true), 450);
  }
  useEffect(() => {
    document.addEventListener('visibilitychange', stop);
    window.addEventListener('blur', stop);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', stop);
      window.removeEventListener('blur', stop);
    };
  }, [all, p.role]);
  const visible = all || peek;
  return (
    <button
      className="v-peek"
      onPointerDown={(e) => {
        if (e.isPrimary && e.button === 0) {
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ([' ', 'Enter'].includes(e.key)) {
          e.preventDefault();
          if (!e.repeat) start();
        }
      }}
      onKeyUp={stop}
    >
      <RoleCard role={p.role} back={!visible} small />
      <span className="peek-copy">
        <strong>
          {p.name}
          {p.mute && <VolumeX size={13} />}
        </strong>
        <small className={visible ? 'peek-name' : ''}>
          {visible && p.role
            ? ROLES[p.role].name + ' · ' + campNames[p.camp]
            : 'Maintiens le prénom ou la carte'}
        </small>
        <small>
          {!p.alive
            ? 'Mort'
            : discovery
              ? p.read
                ? 'Carte découverte'
                : 'Découvre sa carte'
              : !p.power
                ? 'Pouvoir perdu'
                : p.graced
                  ? 'Ne vote plus'
                  : p.mute
                    ? 'Muet'
                    : 'Vivant'}
        </small>
      </span>
    </button>
  );
}

function Say({ children, tone = 'wake' }: { children: ReactNode; tone?: 'wake' | 'sleep' | 'day' }) {
  return (
    <blockquote className={`v-say v-say-${tone}`}>
      <Megaphone size={16} />
      <p>{children}</p>
    </blockquote>
  );
}

const phaseTitle = (n: NarratorView) =>
  n.phase === 'discovery'
    ? 'Distribution'
    : n.phase === 'night'
      ? `Nuit ${n.night}`
      : n.phase === 'vote'
        ? n.secondVote
          ? 'Second vote'
          : 'Le vote'
        : n.phase === 'resolution'
          ? 'Les conséquences'
          : n.phase === 'reveal'
            ? 'La révélation'
            : `Jour ${n.day}`;

export function Narrator({
  n,
  act,
  busy,
  onEdit,
  simulateReads,
}: {
  simulateReads?: () => void;
  n: NarratorView & { serverTime: number };
  act: Act;
  busy: boolean;
  onEdit: (p: Player) => void;
}) {
  const [panel, setPanel] = useState<'players' | 'memo' | 'log'>('players');
  const [targets, setTargets] = useState<string[]>([]);
  const [life, setLife] = useState(false);
  const [actorPick, setActorPick] = useState<RoleId | null>(null);
  const [servantNo, setServantNo] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [help, setHelp] = useState<RoleId | null>(null);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  useEffect(() => {
    setTargets([]);
    setLife(false);
    setActorPick(null);
  }, [n.phase, n.cursor, n.night, n.loversPending, n.interrupt?.id]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    document.querySelector('.v-stage')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [n.phase, n.cursor, n.loversPending, n.interrupt?.id]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        setShowAll(false);
        setHelp(null);
        setConfirm(null);
      }
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
  const [progress, setProgress] = useState({ id: '', index: -1 });
  const revealWaiting =
    !n.reveal || progress.id !== n.reveal.id || progress.index < n.reveal.deaths.length;
  useEffect(() => {
    if (n.phase !== 'reveal' || !n.reveal) return;
    const reveal = n.reveal;
    const offset = n.serverTime - Date.now();
    const update = () => {
      const index = Math.min(
        reveal.deaths.length,
        Math.floor((Date.now() + offset - reveal.at) / 5200),
      );
      setProgress((old) =>
        old.id === reveal.id && old.index === index ? old : { id: reveal.id, index },
      );
    };
    update();
    const timer = setInterval(update, 200);
    return () => clearInterval(timer);
  }, [n.phase, n.reveal?.id]);
  const name = (id: string | null) => n.full.find((p) => p.id === id)?.name ?? 'Personne';
  const names = (ids: string[]) => ids.map(name).join(', ') || 'Personne';
  const step = n.step;
  const r = step?.role;
  const actor = step?.actors[0];
  const previewTarget =
    (r === 'seer' || r === 'thief') && targets.length === 1
      ? n.full.find((p) => p.id === targets[0] && p.alive && p.id !== actor)
      : undefined;
  const comedian = n.full.find((p) => p.alive && p.role === 'actor');
  function validate() {
    if (!step) return;
    void act({
      type: 'step',
      key: step.key,
      targets,
      life,
      ...(r === 'infect' ? { infect: true } : {}),
      ...(r === 'actor' ? { role: actorPick } : {}),
    });
  }
  function skip() {
    if (step) void act({ type: 'step', key: step.key, none: true });
  }
  function vote(mode: string, id?: string) {
    setConfirm({
      title:
        mode === 'none'
          ? 'Personne ne meurt ?'
          : mode === 'tie'
            ? 'Appliquer le Bouc Émissaire ?'
            : `Éliminer ${name(id ?? null)} ?`,
      text: 'Le moteur calcule les conséquences. Tu choisis ensuite le moment de la révélation.',
      button: 'Confirmer',
      run: () => {
        void act({ type: 'vote', mode, id });
      },
    });
  }
  function rewind(index: number) {
    setConfirm({
      title: 'Revenir à cet appel ?',
      text: 'Les choix de cette étape et des suivantes seront annulés. Ils restent visibles dans le journal.',
      button: 'Revenir à cette étape',
      run: () => {
        void act({ type: 'rewind', index });
      },
    });
  }
  function judge() {
    setConfirm({
      title: 'Le Juge Bègue fait son signe ?',
      text: `${n.judgeName ?? 'Le Juge'} impose un second vote immédiat, sans débat. Ce pouvoir ne sert qu’une fois.`,
      button: 'Lancer le second vote',
      run: () => {
        void act({ type: 'judge' });
      },
    });
  }
  const servantAsk = !!n.servantAvailable && servantNo !== n.voteTarget;
  const servantQuestion = servantAsk && (
    <ServantPrompt n={n} busy={busy} act={act} name={name} onNo={() => setServantNo(n.voteTarget)} />
  );
  const judgeButton = n.judgeAvailable && (
    <button className="v-power-button v-judge v-reveal-in" disabled={busy} onClick={judge}>
      <Gavel size={20} />
      <span>
        <strong>Le Juge fait son signe ?</strong>
        <small>{n.judgeName} · second vote immédiat, une seule fois</small>
      </span>
      <ChevronRight size={18} />
    </button>
  );

  // Monkey chain: computed live from the private roster.
  const chainInfo = targets.map((id) => {
    const p = n.full.find((x) => x.id === id)!;
    return { p, verdict: monkeyVerdict(p) };
  });
  const chainOver = chainInfo.some((c) => c.verdict !== 'village');

  const stage = (() => {
    if (n.phase === 'discovery')
      return (
        <div className="v-stage-body">
          <p className="v-eyebrow">Chacun découvre son rôle</p>
          <h2>Un secret bien gardé</h2>
          <p>La carte compte dès son ouverture, même si le joueur coupe la vidéo.</p>
          <div
            className="v-ring"
            style={{ '--p': n.full.filter((p) => p.read).length / n.expected } as CSSProperties}
          >
            <strong>{n.full.filter((p) => p.read).length}</strong>
            <span>/{n.expected}</span>
          </div>
          <div className="v-read-list">
            {n.full.map((p) => (
              <span key={p.id} className={p.read ? 'v-on' : ''}>
                {p.read && <Check size={13} />}
                {p.name}
              </span>
            ))}
          </div>
          {n.full.some((p) => p.role === 'judge') && (
            <Say tone="day">
              Pense à convenir en secret d’un signe avec le Juge Bègue (
              {name(n.full.find((p) => p.role === 'judge')?.id ?? null)}).
            </Say>
          )}
          {n.full.some((p) => !p.read) &&
            (simulateReads ? (
              <button className="v-button v-ghost v-wide sim-read" onClick={simulateReads}>
                <Eye size={18} />
                Démo · Simuler les cartes vues
              </button>
            ) : (
              <p className="v-muted">Attends que tout le monde ait vu sa carte.</p>
            ))}
          <button
            className="v-button v-wide v-glow"
            disabled={busy || !n.full.every((p) => p.read)}
            onClick={() => void act({ type: 'sleep' })}
          >
            <Moon size={18} /> Lancer la première nuit
          </button>
        </div>
      );

    if (n.phase === 'day')
      return (
        <div className="v-stage-body">
          <p className="v-eyebrow">Le village est réveillé</p>
          <h2>{n.voteClosed ? 'Le vote est terminé' : 'La parole est à la table'}</h2>
          {n.announcement && (
            <div className="v-announce v-reveal-in">
              <Megaphone size={18} />
              <div>
                <small>À annoncer</small>
                <p>{n.announcement}</p>
              </div>
            </div>
          )}
          {n.voters !== null && (
            <p className="v-notice">
              Pour ce vote, seules ces personnes votent : <strong>{names(n.voters)}</strong>.
            </p>
          )}
          {n.full.some((p) => p.alive && p.mute) && (
            <p className="v-notice">
              <VolumeX size={15} /> Muet :{' '}
              {n.full
                .filter((p) => p.alive && p.mute)
                .map((p) => p.name)
                .join(', ')}{' '}
              (gestes et vote seulement).
            </p>
          )}
          {judgeButton}
          <div className="v-actions">
            {!n.voteClosed && n.night > 0 && (
              <button
                className="v-button v-glow"
                disabled={busy}
                onClick={() => void act({ type: 'voteOpen' })}
              >
                <Vote size={18} /> Passer au vote
              </button>
            )}
            <button
              className="v-button v-night"
              disabled={busy}
              onClick={() => void act({ type: 'sleep' })}
            >
              <Moon size={18} /> Le village s’endort
            </button>
          </div>
          <Say tone="day">{n.voteClosed || !n.night ? dayScript.sleep : dayScript.vote}</Say>
        </div>
      );

    if (n.phase === 'vote')
      return (
        <div className="v-stage-body">
          {n.secondVote ? (
            <div className="v-banner v-banner-judge v-reveal-in">
              <Gavel size={18} />
              <strong>Second vote, sans débat</strong>
            </div>
          ) : (
            <p className="v-eyebrow">Vote oral · résultat manuel</p>
          )}
          <h2>Qui est désigné ?</h2>
          {n.secondVote && <Say tone="day">{dayScript.judge}</Say>}
          <Targets players={n.full} selected={targets} onChange={setTargets} />
          <button
            className="v-button v-wide"
            disabled={busy || targets.length !== 1}
            onClick={() => vote('eliminate', targets[0])}
          >
            Confirmer l’éliminé
          </button>
          {n.config.variants.scapegoatTie &&
            n.full.some((p) => p.role === 'scapegoat' && p.power && p.alive) && (
              <button className="v-button v-ghost v-wide" disabled={busy} onClick={() => vote('tie')}>
                Égalité : le Bouc Émissaire meurt
              </button>
            )}
          <div className="v-inline-links">
            <button className="v-link" onClick={() => vote('none')}>
              Personne ne meurt
            </button>
            {!n.secondVote && (
              <button className="v-link" onClick={() => void act({ type: 'voteCancel' })}>
                <ArrowLeft size={15} /> Retour au débat
              </button>
            )}
          </div>
          <p className="v-hint">
            Égalité sans Bouc Émissaire : sélectionne le joueur retenu par la table, puis confirme.
          </p>
        </div>
      );

    if (n.phase === 'night' && n.loversPending)
      return (
        <div className="v-stage-body cupid-break">
          <p className="v-eyebrow">
            <Heart size={16} /> Cupidon · Les amoureux
          </p>
          <h2>{n.lovers.map(name).join(' et ')}</h2>
          <Say>Cupidon, rendors-toi. Je vais toucher les deux amoureux.</Say>
          <p>
            Touche discrètement leur épaule, sans prononcer leurs prénoms. Rien ne s’affiche sur leur
            téléphone.
          </p>
          <Say>Les amoureux, ouvrez les yeux, reconnaissez-vous… puis rendormez-vous.</Say>
          <button
            className="v-button v-wide"
            disabled={busy}
            onClick={() => void act({ type: 'loversReady' })}
          >
            Ils se sont reconnus <ChevronRight size={17} />
          </button>
          <button className="v-link" disabled={busy} onClick={() => rewind(n.cursor - 1)}>
            <ArrowLeft size={16} /> Modifier le couple
          </button>
        </div>
      );

    if (n.phase === 'night' && step) {
      const line = nightScript[step.borrowed ? r! : step.role];
      const borrowed = step.borrowed;
      return (
        <div className="v-stage-body v-step" key={step.key}>
          <div className="v-step-hero">
            <RoleCard role={r} shape="wide" />
            <div className="v-step-title">
              <small className="v-step-count">
                Appel {n.cursor + 1} sur {n.steps.length}
                {borrowed && (
                  <span className="v-step-badge">
                    <Theater size={13} />
                    joué par le Comédien
                  </span>
                )}
              </small>
              <h2>{step.title}</h2>
              <p className="v-actors">{names(step.actors)}</p>
            </div>
            <button
              className="v-icon-button v-step-help"
              onClick={() => setHelp(r!)}
              aria-label="Fiche du rôle"
            >
              <HelpCircle size={19} />
            </button>
          </div>
          {line && (
            <Say>
              {borrowed
                ? `Comédien, réveille-toi. Tu joues ${ROLES[r!].name} cette nuit. `
                : line.wake + ' '}
              {line.ask}
            </Say>
          )}

          {r === 'actor' && (
            <div className="v-actor-pick">
              <p>Montre ces cartes au Comédien. Touche celle qu’il désigne.</p>
              <div className="v-actor-cards">
                {n.actorCards.map((c, i) => (
                  <button
                    key={c}
                    className={`v-actor-card ${actorPick === c ? 'v-on' : ''}`}
                    style={{ '--i': i } as CSSProperties}
                    onClick={() => setActorPick(actorPick === c ? null : c)}
                    aria-pressed={actorPick === c}
                  >
                    <RoleCard role={c} named />
                  </button>
                ))}
                {n.config.actorMode === 'free' &&
                  actorEligible
                    .filter((c) => !(n.config.counts[c] ?? 0) && n.expected < ROLES[c].minimum)
                    .map((c) => (
                      <div key={c} className="v-actor-card v-locked" aria-disabled="true">
                        <RoleCard role={c} named />
                        <span className="v-lock">
                          <LockKeyhole size={14} />
                          {ROLES[c].minimum}+
                        </span>
                      </div>
                    ))}
              </div>
              {actorPick && (
                <p className="v-notice v-reveal-in">
                  Ce rôle sera appelé à sa place dans la nuit, avec {name(actor ?? null)}.
                </p>
              )}
            </div>
          )}

          {r === 'wolf' &&
            (n.full.some((p) => p.alive && p.role === 'girl' && p.power) ||
              (n.actorRole === 'girl' && comedian)) && (
              <p className="v-notice">
                <Eye size={15} />{' '}
                {n.actorRole === 'girl' && comedian
                  ? `Le Comédien (${comedian.name}) joue la Petite Fille : il peut entrouvrir les yeux.`
                  : 'La Petite Fille peut entrouvrir les yeux.'}{' '}
                Aucune action sur le téléphone.
              </p>
            )}
          {r === 'protector' && n.lastProtection && (
            <p className="v-notice">Nuit précédente : {name(n.lastProtection)}.</p>
          )}
          {r === 'piper' && (
            <p className="v-notice">
              Une seule personne cette nuit. Déjà charmés : {names(n.charmed)}.
            </p>
          )}
          {r === 'witch' && (
            <>
              <div className="v-victim">
                <Skull size={18} />
                Victime des Loups : <strong>{name(n.wolfTarget)}</strong>
              </div>
              <label className="v-option">
                <span>
                  <strong>Potion de vie</strong>
                  <small>{n.potions.life ? 'Disponible · sauve la victime' : 'Déjà utilisée'}</small>
                </span>
                <Switch
                  checked={life}
                  disabled={!n.potions.life || !n.wolfTarget}
                  onCheckedChange={setLife}
                />
              </label>
              <p className="v-hint">
                <strong>Potion de mort :</strong>{' '}
                {n.potions.death ? 'choisis une autre personne, ou laisse vide.' : 'déjà utilisée.'}
              </p>
            </>
          )}
          {r === 'infect' && (
            <div className="v-victim">
              <ShieldAlert size={18} />
              La meute a désigné <strong>{name(n.wolfTarget)}</strong>. L’infection remplace une attaque
              réussie.
            </div>
          )}
          {r === 'monkey' && (
            <div className="v-monkey">
              <p className="v-hint">
                Touche le joueur désigné, montre discrètement son rôle au Singe. S’il est du Village, le
                Singe peut en désigner un autre.
              </p>
              <div className="v-chain">
                {chainInfo.map(({ p, verdict }, i) => (
                  <div key={p.id} className={`v-chain-step v-${verdict} v-reveal-in`}>
                    <RoleCard role={p.role} small />
                    <div>
                      <strong>
                        {i + 1}. {p.name}
                      </strong>
                      <span>{p.role && ROLES[p.role].name}</span>
                      <small>
                        {verdict === 'village'
                          ? 'Village : il peut continuer'
                          : verdict === 'wolf'
                            ? 'Loup : le Singe meurt'
                            : 'Solitaire actif : le Singe devient Villageois'}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
              {!chainOver && (
                <Targets
                  players={n.full}
                  selected={targets}
                  onChange={setTargets}
                  max={n.full.length}
                  order
                  allowed={(p) => p.id !== actor}
                />
              )}
              {chainOver && (
                <button className="v-link" onClick={() => setTargets(targets.slice(0, -1))}>
                  <ArrowLeft size={15} /> Annuler le dernier choix
                </button>
              )}
            </div>
          )}

          {step.kind !== 'meeting' && !['infect', 'actor', 'monkey'].includes(r!) && (
            <Targets
              players={n.full}
              selected={targets}
              onChange={setTargets}
              max={r === 'cupid' ? 2 : 1}
              allowed={(p) =>
                r === 'wolf'
                  ? !isWolf(p)
                  : r === 'whitewolf'
                    ? isWolf(p) && p.id !== actor
                    : r === 'seer' || r === 'wild' || r === 'thief'
                      ? p.id !== actor
                      : r === 'piper'
                        ? !p.charmed && p.id !== actor
                        : r === 'witch'
                          ? n.potions.death && p.id !== n.wolfTarget
                          : true
              }
            />
          )}
          {previewTarget?.role && (
            <div className="v-seer-result v-reveal-in sensitive" role="status" key={previewTarget.id}>
              <RoleCard role={previewTarget.role} small />
              <div>
                <strong>{previewTarget.name}</strong>
                <span>
                  {ROLES[previewTarget.role].name}
                  {previewTarget.camp !== ROLES[previewTarget.role].camp
                    ? ` · camp ${campNames[previewTarget.camp]}`
                    : ''}
                </span>
              </div>
            </div>
          )}

          <div className="v-actions">
            <button
              className="v-button v-glow"
              disabled={
                busy ||
                (r === 'cupid' && targets.length !== 2) ||
                (r === 'actor' && !actorPick) ||
                (r === 'monkey' && !targets.length)
              }
              onClick={validate}
            >
              {step.kind === 'meeting'
                ? 'Ils se sont reconnus'
                : r === 'infect'
                  ? 'Infecter la victime'
                  : r === 'actor'
                    ? 'Jouer ce rôle cette nuit'
                    : r === 'monkey'
                      ? 'Valider l’espionnage'
                      : 'Valider'}
            </button>
            <button className="v-button v-ghost" disabled={busy} onClick={skip}>
              <Ban size={16} /> {r === 'actor' ? 'Il ne joue rien' : 'Aucune action'}
            </button>
          </div>
          {line && r !== 'cupid' && (
            <Say tone="sleep">{borrowed ? 'Comédien, rendors-toi.' : line.sleep}</Say>
          )}
          <div className="v-inline-links">
            <button
              className="v-link"
              disabled={busy || n.cursor === 0}
              onClick={() => rewind(n.cursor - 1)}
            >
              <ArrowLeft size={15} /> Appel précédent
            </button>
          </div>
        </div>
      );
    }
    if (n.phase === 'night')
      return (
        <div className="v-stage-body">
          <p className="v-eyebrow">Tous les appels sont terminés</p>
          <h2>Le silence avant l’aube</h2>
          <p>Les choix sont enregistrés. Calcule les conséquences avant de réveiller le village.</p>
          <button
            className="v-button v-wide v-glow"
            disabled={busy}
            onClick={() => void act({ type: 'resolveNight' })}
          >
            <Sun size={18} /> Résoudre la nuit
          </button>
          {n.cursor > 0 && (
            <button className="v-link" onClick={() => rewind(n.cursor - 1)}>
              <ArrowLeft size={15} /> Revenir au dernier appel
            </button>
          )}
        </div>
      );

    if (n.phase === 'resolution' && n.interrupt) {
      const k = n.interrupt.kind;
      const earlier = n.pending.slice(
        0,
        Math.max(
          0,
          n.pending.findIndex((d) => d.id === n.interrupt?.id),
        ),
      );
      return (
        <div className="v-stage-body">
          <p className="v-eyebrow">
            {k === 'scapegoat' ? 'Une conséquence à résoudre' : 'Le village se réveille'}
          </p>
          {!!earlier.length && !servantAsk && (
            <div className="prior-deaths">
              <strong>À annoncer d’abord</strong>
              <ol>
                {earlier.map((d) => (
                  <li key={d.id}>
                    {d.name} {d.linked ? 'succombe au chagrin' : 'a perdu la vie'}.
                  </li>
                ))}
              </ol>
              <small>Ensuite, annonce la mort suivante.</small>
            </div>
          )}
          <h2>
            {k === 'hunter'
              ? `${name(n.interrupt.id)}, le Chasseur, est tué`
              : k === 'colossus'
                ? `${name(n.interrupt.id)}, le Colosse, est tombé`
                : `Le choix de ${name(n.interrupt.id)}`}
          </h2>
          {servantQuestion}
          <p>
            {k === 'hunter'
              ? 'Annonce sa mort. Il désigne la personne qu’il emporte : sélectionne-la et confirme.'
              : k === 'colossus'
                ? 'Annonce sa mort. Il désigne un joueur : si c’est un Loup, il l’emporte avec lui. Sinon, il meurt seul.'
                : 'Le Bouc Émissaire désigne les joueurs qui voteront au prochain jour. Il peut ne choisir personne.'}
          </p>
          {!servantAsk && (
            <>
              <Targets
                players={n.full}
                selected={targets}
                onChange={setTargets}
                max={k === 'scapegoat' ? n.full.length : 1}
                allowed={(p) => p.id !== n.interrupt?.id}
              />
              {k === 'colossus' &&
                targets.length === 1 &&
                (() => {
                  const p = n.full.find((x) => x.id === targets[0])!;
                  const wolf = isWolf(p);
                  return (
                    <p className={`v-notice v-reveal-in ${wolf ? 'v-danger-note' : ''}`}>
                      {wolf ? (
                        <>
                          <Swords size={15} /> {p.name} est un Loup : il meurt avec le Colosse.
                        </>
                      ) : (
                        <>{p.name} n’est pas un Loup : le Colosse meurt seul.</>
                      )}
                    </p>
                  );
                })()}
              <button
                className="v-button v-wide"
                disabled={busy || (k !== 'scapegoat' && targets.length !== 1)}
                onClick={() => void act({ type: 'interrupt', targets })}
              >
                {k === 'hunter'
                  ? 'Confirmer le tir'
                  : k === 'colossus'
                    ? 'Confirmer le choix du Colosse'
                    : 'Valider'}
              </button>
              {k !== 'scapegoat' && (
                <button className="v-link" onClick={() => void act({ type: 'interrupt', none: true })}>
                  Il ne désigne personne
                </button>
              )}
            </>
          )}
        </div>
      );
    }

    if (n.phase === 'resolution')
      return (
        <div className="v-stage-body">
          <p className="v-eyebrow">Rien n’est encore révélé</p>
          <h2>
            {n.gracePending
              ? 'L’Idiot est gracié'
              : n.pending.length
                ? `${n.pending.length} mort${n.pending.length > 1 ? 's' : ''} à annoncer`
                : 'Personne ne meurt'}
          </h2>
          {servantQuestion}
          <div className="v-deaths">
            {n.pending.map((d, i) => (
              <div className="v-death" key={d.id} style={{ '--i': i } as CSSProperties}>
                <RoleCard role={d.hidden ? null : d.role} small />
                <div>
                  <p>
                    <strong>{d.name}</strong> ·{' '}
                    {d.hidden ? `rôle gardé secret (pris par ${d.takenBy})` : ROLES[d.role].name}
                  </p>
                  <small>
                    {d.reason}
                    {d.linked ? ` — amoureux de ${name(d.linked)}` : ''}
                  </small>
                </div>
                {d.linked && <HeartCrack size={18} />}
              </div>
            ))}
          </div>
          {!n.pending.length && !n.gracePending && judgeButton}
          {servantAsk ? null : n.pending.length || n.gracePending ? (
            <button
              className="v-button v-wide v-glow"
              disabled={busy}
              onClick={() => void act({ type: 'reveal' })}
            >
              <Eye size={18} /> Révéler {n.pending.length > 1 ? 'les cartes' : 'la carte'}
            </button>
          ) : (
            <button
              className="v-button v-wide v-glow"
              disabled={busy}
              onClick={() => void act({ type: 'wake' })}
            >
              <Sun size={18} />{' '}
              {n.resolutionSource === 'vote' ? 'Terminer le vote' : 'Réveiller le village'}
            </button>
          )}
          {n.pending.length > 0 && (
            <p className="v-hint">
              Tu gardes le suspense : les joueurs ne voient rien avant ton signal.
            </p>
          )}
        </div>
      );

    if (n.phase === 'reveal')
      return (
        <div className="v-stage-body">
          <p className="v-eyebrow">Les cartes se retournent</p>
          <h2>La vérité se dévoile</h2>
          <p>La révélation passe sur tous les téléphones.</p>
          <div className="v-deaths">
            {n.reveal?.deaths.map((d, i) => (
              <div className="v-death" key={d.id} style={{ '--i': i } as CSSProperties}>
                <RoleCard role={d.role} small />
                <p>
                  <strong>{d.name}</strong>
                  <br />
                  {d.role ? ROLES[d.role].name : `Rôle inconnu · ${d.takenBy} a pris sa place`}
                </p>
              </div>
            ))}
          </div>
          {!revealWaiting && n.judgeAvailable ? (
            <div className="v-question v-judge v-reveal-in">
              <h3>
                <Gavel size={19} /> Le Juge a-t-il fait son signe ?
              </h3>
              <p>
                Regarde {n.judgeName}. S’il fait le signe convenu, un second vote a lieu tout de suite,
                sans débat. Une seule fois par partie.
              </p>
              <div className="v-actions">
                <button
                  className="v-button"
                  disabled={busy}
                  onClick={() => void act({ type: 'judge' })}
                >
                  Oui, second vote
                </button>
                <button
                  className="v-button v-ghost"
                  disabled={busy}
                  onClick={() => void act({ type: 'wake' })}
                >
                  Non, terminer le vote
                </button>
              </div>
            </div>
          ) : (
            <button
              className="v-button v-wide"
              disabled={busy || revealWaiting}
              onClick={() => void act({ type: 'wake' })}
            >
              {revealWaiting
                ? 'Révélation en cours…'
                : n.resolutionSource === 'vote'
                  ? 'Terminer le vote'
                  : 'Terminer et rendre la parole'}
            </button>
          )}
        </div>
      );
    return null;
  })();

  const memo: [string, ReactNode][] = [
    ['Amoureux', names(n.lovers)],
    ['Modèle de l’Enfant', name(n.model)],
    ['Protection', name(n.protection)],
    [
      'Potions',
      `${n.potions.life ? 'Vie' : 'Vie épuisée'} · ${n.potions.death ? 'Mort' : 'Mort épuisée'}`,
    ],
    ['Charmés', names(n.charmed)],
    [
      'Morts différées',
      n.deferred.length
        ? n.deferred.map((d) => `${name(d.id)} · après la nuit ${d.due}`).join(', ')
        : 'Aucune',
    ],
  ];
  if (n.full.some((p) => p.originalRole === 'actor'))
    memo.push([
      'Comédien',
      n.actorCards.length
        ? `Reste : ${n.actorCards.map((r) => ROLES[r].name).join(', ')}`
        : 'Tous les rôles joués',
    ]);
  if (n.full.some((p) => p.originalRole === 'monkey'))
    memo.push(['Singe Savant', n.monkeyUsed ? 'Pouvoir utilisé' : 'Pouvoir disponible']);
  if (n.full.some((p) => p.originalRole === 'judge'))
    memo.push([
      'Juge Bègue',
      n.judgeName
        ? n.judgeAvailable
          ? 'Peut agir maintenant'
          : 'En attente d’une élimination'
        : 'Pouvoir utilisé ou perdu',
    ]);
  if (n.full.some((p) => p.mute))
    memo.push([
      'Muets',
      n.full
        .filter((p) => p.mute)
        .map((p) => p.name)
        .join(', '),
    ]);

  const night = n.phase === 'night';
  return (
    <section className={`v-narrator ${night ? 'v-is-night' : 'v-is-day'}`}>
      <header className="v-scene-head">
        <div className="v-scene-icon">
          {night ? (
            <Moon size={22} />
          ) : n.phase === 'vote' ? (
            <Vote size={22} />
          ) : n.phase === 'reveal' ? (
            <Eye size={22} />
          ) : (
            <Sun size={22} />
          )}
        </div>
        <div>
          <p className="v-eyebrow">Écran du narrateur, à garder pour toi</p>
          <h1 key={phaseTitle(n)} className="v-reveal-in">
            {phaseTitle(n)}
          </h1>
        </div>
        <span className="v-chip">
          <Users size={14} />
          {n.full.filter((p) => p.alive).length}/{n.expected}
        </span>
      </header>

      {n.victory && (
        <div className="v-victory v-reveal-in sensitive">
          <Trophy size={26} />
          <div>
            <h3>{n.victory.camp === 'L’Ange' ? 'L’Ange a gagné' : 'Victoire possible'}</h3>
            <p>
              <strong>{n.victory.camp}.</strong> {n.victory.reason}
            </p>
            {n.pending.length > 0 && <small>Termine les révélations pour annoncer la victoire.</small>}
          </div>
          <div className="v-actions">
            <button
              className="v-button v-glow"
              disabled={busy || n.pending.length > 0}
              onClick={() => void act({ type: 'win' })}
            >
              <Crown size={17} /> Annoncer la victoire
            </button>
            <button className="v-link" disabled={busy} onClick={() => void act({ type: 'continue' })}>
              Continuer la partie
            </button>
          </div>
        </div>
      )}

      {night && !n.loversPending && n.steps.length > 0 && (
        <nav className="v-timeline" aria-label="Appels de la nuit">
          {n.steps.map((s, i) => (
            <button
              key={s.key}
              className={i < n.cursor ? 'v-done' : i === n.cursor ? 'v-now' : ''}
              disabled={i >= n.cursor || busy}
              onClick={() => rewind(i)}
              title={i < n.cursor ? 'Revenir à cet appel' : s.title}
            >
              <RoleCard role={s.role} small />
              <span>{s.borrowed ? 'Comédien' : ROLES[s.role].name}</span>
              {i < n.cursor && <Check size={12} />}
            </button>
          ))}
          <span className={`v-timeline-end ${n.cursor >= n.steps.length ? 'v-now' : ''}`}>
            <Sun size={16} />
          </span>
        </nav>
      )}

      <div className="v-layout">
        <article className="v-stage sensitive" key={`${n.phase}-${n.cursor}-${n.interrupt?.id ?? ''}`}>
          {stage}
        </article>
        <aside className="v-side">
          <div className="v-tabs" role="tablist">
            {(
              [
                ['players', 'Joueurs', Users],
                ['memo', 'Mémo', NotebookPen],
                ['log', 'Journal', ScrollText],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                role="tab"
                aria-selected={panel === id}
                className={panel === id ? 'v-active' : ''}
                onClick={() => setPanel(id)}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>
          {panel === 'players' && (
            <div className="v-roster sensitive">
              <button className="v-link" onClick={() => setShowAll(!showAll)}>
                {showAll ? <EyeOff size={16} /> : <Eye size={16} />}{' '}
                {showAll ? 'Masquer les rôles' : 'Afficher tous les rôles'}
              </button>
              {n.full.map((p, i) => (
                <div className={`v-person ${!p.alive ? 'v-dead' : ''}`} key={p.id}>
                  <span className="v-seat-number">{i + 1}</span>
                  <Peek p={p} all={showAll} discovery={n.phase === 'discovery'} />
                  <button
                    className="v-icon-button"
                    aria-label={`Corriger ${p.name}`}
                    onClick={() => onEdit(p)}
                  >
                    <Pencil size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {panel === 'memo' && (
            <dl className="v-memo sensitive">
              {memo.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {panel === 'log' && (
            <div className="v-log sensitive">
              {[...n.history]
                .reverse()
                .slice(0, 80)
                .map((e) => (
                  <div className="v-log-item" key={e.id}>
                    <small>{e.label}</small>
                    <p>{e.text}</p>
                  </div>
                ))}
            </div>
          )}
          <button
            className="v-link"
            disabled={busy || !n.canUndo}
            onClick={() =>
              setConfirm({
                title: 'Annuler la dernière action ?',
                text: 'L’état précédent sera restauré. Ce qui a déjà été annoncé reste connu des joueurs ; la correction figure dans le journal.',
                button: 'Annuler cette action',
                run: () => {
                  void act({ type: 'undo' });
                },
              })
            }
          >
            <RotateCcw size={15} /> Annuler la dernière action
          </button>
        </aside>
      </div>
      <RoleHelp role={help} onClose={() => setHelp(null)} />
      <Confirm value={confirm} onClose={() => setConfirm(null)} />
    </section>
  );
}

function ServantPrompt({
  n,
  busy,
  act,
  name,
  onNo,
}: {
  n: NarratorView;
  busy: boolean;
  act: Act;
  name: (id: string | null) => string;
  onNo: () => void;
}) {
  const [ask, setAsk] = useState(false);
  return (
    <>
      <div className="v-question v-servant v-reveal-in">
        <h3>
          <ShieldAlert size={19} /> La Servante se dévoile ?
        </h3>
        <p>
          Avant de révéler {name(n.voteTarget)}, regarde si {n.servantName} se dévoile pour prendre sa
          place.
        </p>
        <div className="v-actions">
          <button className="v-button" disabled={busy} onClick={() => setAsk(true)}>
            Oui, elle prend sa place
          </button>
          <button className="v-button v-ghost" disabled={busy} onClick={onNo}>
            Non, on continue
          </button>
        </div>
      </div>
      <Confirm
        value={
          ask
            ? {
                title: `${n.servantName} prend la place de ${name(n.voteTarget)} ?`,
                text: `${name(n.voteTarget)} mourra sans que son rôle soit révélé. ${n.servantName} jouera désormais avec ce rôle, et change de camp si c’était un Loup. À dire : « ${dayScript.servant} »`,
                button: 'La Servante prend le rôle',
                run: () => {
                  void act({ type: 'servant' });
                },
              }
            : null
        }
        onClose={() => setAsk(false)}
      />
    </>
  );
}
