'use client';
import { useState, useEffect, useRef, type CSSProperties } from 'react';
import {
  Minus,
  Plus,
  Check,
  ArrowUp,
  ArrowDown,
  GripVertical,
  TriangleAlert,
  LockKeyhole,
  Users,
  Pencil,
  UserMinus,
  CircleHelp,
  ChevronRight,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ROLES,
  roleIds,
  recommended,
  defaultOrder,
  actorEligible,
  availablePowers,
  spareRoles,
  type Counts,
  type RoleId,
  type Variants,
} from '@/lib/werewolf/roles';
import type { NarratorView, Action, Player } from '@/lib/werewolf/engine';
import { BalanceStrip, DeckPicker, Sheet } from './compositions';
import { RoleCard, RoleHelp } from './cards';
export type Act = (a: Action) => Promise<unknown>;

export function RoleSelect({
  value,
  onChange,
  options = roleIds,
}: {
  value: RoleId;
  onChange: (v: RoleId) => void;
  options?: readonly RoleId[];
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as RoleId)}>
      <SelectTrigger className="v-select" aria-label="Choisir le rôle">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="v-select-menu">
        {options.map((r) => (
          <SelectItem key={r} value={r}>
            {ROLES[r].name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function Counter({
  value,
  min = 0,
  max = 20,
  onChange,
  label,
  disabled = false,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className="v-counter">
      <button
        type="button"
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
        aria-label={`Diminuer ${label}`}
      >
        <Minus size={16} />
      </button>
      <span key={value} className="v-pop">
        {value}
      </span>
      <button
        type="button"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        aria-label={`Ajouter ${label}`}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

type Filter = 'selected' | 'all' | 'village' | 'wolves' | 'solo';
export function Configurator({
  n,
  online,
  act,
  busy,
  onEdit,
  onRemove,
}: {
  n: NarratorView;
  online: string[];
  act: Act;
  busy: boolean;
  onEdit: (p: Player) => void;
  onRemove: (p: Player) => void;
}) {
  const [help, setHelp] = useState<RoleId | null>(null);
  const [warning, setWarning] = useState<RoleId | null>(null);
  const [step, setStep] = useState<'players' | 'roles' | 'options'>(
    n.full.length < n.expected ? 'players' : 'roles',
  );
  const [filter, setFilter] = useState<Filter>('all');
  const [seats, setSeats] = useState(n.full.map((p) => p.id));
  const dragging = useRef<string | null>(null);
  useEffect(() => {
    if (!dragging.current) setSeats(n.full.map((p) => p.id));
  }, [n.full.map((p) => p.id).join(',')]);
  const counts = n.config.counts;
  const total = Object.values(counts).reduce((s, v) => s + (v ?? 0), 0);
  const [actorDraft, setActorDraft] = useState<Counts | null>(null);
  const actorRoles = n.config.actorRoles ?? [];
  const actorFree = n.config.actorMode === 'free';
  const pool = availablePowers(counts, n.expected);
  const actorPlays = actorFree ? pool : actorRoles;
  const actorReady = actorPlays.length >= 3 && actorPlays.every((r) => pool.includes(r));
  const actorSettings = counts.actor ? (
    <button className="actor-summary" disabled={busy} onClick={() => setActorDraft(counts)}>
      <RoleCard small role="actor" />
      <span>
        <strong>Comédien · {actorFree ? 'Choix libre' : '3 rôles prédéfinis'}</strong>
        <small>{!actorReady ? 'Réserve à compléter' : actorFree
          ? actorPlays.length + ' rôles disponibles'
          : actorPlays.map((r) => ROLES[r].name).join(' · ')}</small>
      </span>
      <Pencil size={17} />
    </button>
  ) : null;
  function commit(cards: Counts, reset: boolean) {
    if (reset) setFilter('all');
    if (cards.actor && (reset || !counts.actor)) {
      setActorDraft(cards);
      return;
    }
    void act({ type: 'config', counts: cards,
      ...(!cards.actor ? {actorRoles: [], actorMode: 'reserved'} : {}) });
  }
  const visible = roleIds.filter((r) =>
    filter === 'all' ? true : filter === 'selected' ? (counts[r] ?? 0) > 0 : ROLES[r].camp === filter,
  );
  function count(r: RoleId, value: number) {
    if (value > (counts[r] ?? 0) && !counts[r] && n.expected < ROLES[r].minimum) {
      setWarning(r);
      return;
    }
    void changeCount(r, value);
  }
  function changeCount(r: RoleId, value: number) {
    const next = { ...counts, [r]: value };
    if (r === 'actor' && value > 0) {
      setActorDraft(next);
      return;
    }
    if (next.actor && !actorFree && value && actorRoles.includes(r)) {
      setActorDraft(next);
      return;
    }
    commit(next, false);
  }
  function move(id: string, to: number, save = true) {
    const next = [...seats];
    const from = next.indexOf(id);
    if (from < 0 || to < 0 || to >= next.length || from === to) return;
    next.splice(from, 1);
    next.splice(to, 0, id);
    setSeats(next);
    if (save) void act({ type: 'seats', ids: next });
  }
  const variants: { key: keyof Variants; label: string; hint: string }[] = [
    {
      key: 'doublePotion',
      label: 'Deux potions la même nuit',
      hint: 'La Sorcière peut utiliser ses deux potions ensemble.',
    },
    {
      key: 'repeatProtection',
      label: 'Protection répétée',
      hint: 'Le Salvateur peut protéger la même personne deux nuits de suite.',
    },
    {
      key: 'angelNight',
      label: 'Ange : première nuit',
      hint: 'Une mort pendant la première nuit peut aussi faire gagner l’Ange.',
    },
    {
      key: 'sistersRepeat',
      label: 'Les Sœurs se retrouvent',
      hint: 'Elles se reconnaissent à nouveau les nuits 4, 7, 10…',
    },
    {
      key: 'scapegoatTie',
      label: 'Bouc Émissaire en cas d’égalité',
      hint: 'Il meurt et choisit les votants du prochain jour.',
    },
  ];
  const connected = online.filter((id) => n.full.some((p) => p.id === id)).length;
  const steps = [
    {
      id: 'players' as const,
      label: 'Joueurs',
      meta: `${n.full.length}/${n.expected}`,
      done: n.full.length === n.expected && n.config.seatsConfirmed,
    },
    {
      id: 'roles' as const,
      label: 'Rôles',
      meta: `${total}/${n.expected}`,
      done: total === n.expected,
    },
    { id: 'options' as const, label: 'Réglages', meta: '', done: false },
  ];
  const hasPack = !!(counts.wolf || counts.whitewolf || counts.infect);
  const ready = hasPack && !n.errors.length && n.full.every((p) => online.includes(p.id));
  return (
    <div className="v-setup">
      <header className="v-setup-head">
        <h1>{step === 'players' ? 'Les joueurs' : step === 'roles' ? 'Les rôles' : 'Les réglages'}</h1>
        <div className="v-expected">
          {step === 'players' ? (
            <Counter
              value={n.expected}
              min={Math.max(5, n.full.length)}
              max={20}
              disabled={busy}
              label="joueur"
              onChange={(expected) => {
                const defaults = recommended(n.expected);
                const standard = roleIds.every((r) => (n.config.counts[r] ?? 0) === (defaults[r] ?? 0));
                void act({
                  type: 'config',
                  expected,
                  ...(standard ? { counts: recommended(expected) } : {}),
                  seatsConfirmed: false,
                });
              }}
            />
          ) : step === 'roles' ? (
            <DeckPicker n={n} busy={busy} commit={commit} key={n.expected} />
          ) : null}
        </div>
      </header>
      <nav className="v-stepper" aria-label="Étapes de préparation">
        {steps.map((s, i) => (
          <button
            key={s.id}
            className={step === s.id ? 'v-active' : ''}
            onClick={() => {
              setStep(s.id);
              window.scrollTo(0, 0);
            }}
            aria-current={step === s.id ? 'step' : undefined}
          >
            <span className="v-step-dot">{s.done ? <Check size={14} /> : i + 1}</span>
            <strong>{s.label}</strong>
            {s.meta && <small>{s.meta}</small>}
          </button>
        ))}
        <i
          className="v-stepper-ink"
          style={{ '--i': steps.findIndex((s) => s.id === step) } as CSSProperties}
        />
      </nav>

      {step === 'players' && (
        <section className="v-panel v-slide-in" key="players">
          <div className="v-section-head">
            <div>
              <h2>Autour de la table</h2>
              <p>
                Range les joueurs dans le sens des aiguilles d’une montre. Glisse la poignée ou utilise
                les flèches. Pour retirer un joueur, vérifie son numéro de connexion puis touche l’icône
                rouge.
              </p>
            </div>
            <span className="v-chip">
              {connected}/{n.expected} connectés
            </span>
          </div>
          <ol className="v-seats">
            {seats.map((id, i) => {
              const p = n.full.find((p) => p.id === id);
              if (!p) return null;
              const on = online.includes(id);
              return (
                <li
                  key={id}
                  className="v-seat"
                  data-seat-id={id}
                  style={{ '--i': i } as CSSProperties}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragging.current) move(dragging.current, i);
                    dragging.current = null;
                  }}
                >
                  <button
                    className="v-drag"
                    aria-label={`Déplacer ${p.name}`}
                    draggable
                    onDragStart={() => {
                      dragging.current = id;
                    }}
                    onDragEnd={() => {
                      dragging.current = null;
                    }}
                    onPointerDown={(e) => {
                      if (e.pointerType === 'mouse') return;
                      dragging.current = id;
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      if (e.pointerType === 'mouse' || !dragging.current) return;
                      const hit = document
                        .elementFromPoint(e.clientX, e.clientY)
                        ?.closest('[data-seat-id]')
                        ?.getAttribute('data-seat-id');
                      if (hit && hit !== id) move(id, seats.indexOf(hit), false);
                    }}
                    onPointerUp={(e) => {
                      if (e.pointerType === 'mouse' || !dragging.current) return;
                      dragging.current = null;
                      void act({ type: 'seats', ids: seats });
                    }}
                  >
                    <GripVertical size={19} />
                  </button>
                  <span className="v-seat-number">{i + 1}</span>
                  <div className="v-seat-person">
                    <strong>{p.name}</strong>
                    {p.badge && <small className="v-badge-id">Connexion n° {p.badge}</small>}
                    <small className={on ? 'v-online' : 'v-offline'}>
                      {on ? 'Connecté' : 'Reconnexion en attente'}
                    </small>
                  </div>
                  <div className="v-seat-actions">
                    <button
                      aria-label={`Monter ${p.name}`}
                      disabled={busy || i === 0}
                      onClick={() => move(id, i - 1)}
                    >
                      <ArrowUp size={17} />
                    </button>
                    <button
                      aria-label={`Descendre ${p.name}`}
                      disabled={busy || i === seats.length - 1}
                      onClick={() => move(id, i + 1)}
                    >
                      <ArrowDown size={17} />
                    </button>
                    <button aria-label={`Modifier ${p.name}`} onClick={() => onEdit(p)}>
                      <Pencil size={16} />
                    </button>
                    <button
                      className="v-disconnect"
                      disabled={busy}
                      aria-label={'Déconnecter ' + p.name}
                      title="Déconnecter"
                      onClick={() => onRemove(p)}
                    >
                      <UserMinus size={18} />
                    </button>
                  </div>
                </li>
              );
            })}
            {Array.from(
              { length: seats.length ? Math.max(0, n.expected - seats.length) : 0 },
              (_, i) => (
                <li key={`empty${i}`} className="v-seat v-seat-empty">
                  <span className="v-seat-number">{seats.length + i + 1}</span>
                  <span className="v-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <small>En attente d’un joueur</small>
                </li>
              ),
            )}
          </ol>
          {!seats.length && (
            <div className="v-empty">
              <Users size={26} />
              <p>Partage le code de salle : les joueurs apparaîtront ici.</p>
            </div>
          )}
          <label className="v-check-row">
            <Checkbox
              checked={n.config.seatsConfirmed}
              disabled={busy || n.full.length !== n.expected}
              onCheckedChange={(v) => void act({ type: 'config', seatsConfirmed: v === true })}
            />
            Je confirme les places, dans le sens des aiguilles d’une montre.
          </label>
        </section>
      )}

      {step === 'roles' && (
        <section className="v-panel v-slide-in" key="roles" data-picker="">
          <div className="v-role-tools">
            <div className="v-filters" aria-label="Filtrer par camp">
              {(
                [
                  ['all', 'Tous'],
                  ['village', 'Village'],
                  ['wolves', 'Loups'],
                  ['solo', 'Solo'],
                  ['selected', 'Choisis'],
                ] as [Filter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  aria-pressed={filter === id}
                  className={filter === id ? 'v-active' : ''}
                  onClick={() => setFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <p className="deck-hint">
            Touche un portrait pour choisir, le <CircleHelp size={15} /> pour lire la fiche.
          </p>
          {actorSettings}
          <div className="deck">
            {visible.map((r) => {
              const role = ROLES[r],
                value = counts[r] ?? 0,
                locked = n.expected < role.minimum,
                multiple = r === 'wolf' || r === 'villager';
              const next = multiple ? value + 1 : value ? 0 : r === 'sisters' ? 2 : 1;
              return (
                <article key={r} className={value ? 'chosen' : ''}>
                  <button
                    className="choose"
                    aria-label={role.name}
                    aria-pressed={!!value}
                    disabled={busy || next > 20}
                    onClick={() => count(r, next)}
                  >
                    <RoleCard role={r} named />
                    {locked && !value ? (
                      <span className="limit">
                        <LockKeyhole size={13} />
                        {role.minimum}+
                      </span>
                    ) : value > 0 ? (
                      <span className="tick">
                        {multiple || r === 'sisters' ? (
                          '×' + value
                        ) : (
                          <Check size={17} strokeWidth={3} />
                        )}
                      </span>
                    ) : null}
                  </button>
                  <button
                    className="explain"
                    aria-label={'Fiche : ' + role.name}
                    onClick={() => setHelp(r)}
                  >
                    <CircleHelp size={20} />
                  </button>
                  {r === 'actor' && value > 0 && (
                    <button className="actor-edit" disabled={busy} onClick={() => setActorDraft(counts)}>
                      Choisir les rôles <ChevronRight size={14} />
                    </button>
                  )}
                  {multiple && (
                    <Counter
                      value={value}
                      disabled={busy}
                      max={20}
                      label={role.name}
                      onChange={(v) => count(r, v)}
                    />
                  )}
                </article>
              );
            })}
            {!visible.length && (
              <div className="v-empty">
                Aucun rôle choisi.{' '}
                <button className="v-link" onClick={() => setFilter('all')}>
                  Voir tous les rôles
                </button>
              </div>
            )}
          </div>

        </section>
      )}

      {step === 'options' && (
        <section className="v-panel v-slide-in" key="options">
          {actorSettings}
          <div className="v-option-list">
            {variants.map((v) => (
              <label className="v-option" key={v.key}>
                <span>
                  <strong>{v.label}</strong>
                  <small>{v.hint}</small>
                </span>
                <Switch
                  checked={n.config.variants[v.key]}
                  disabled={busy}
                  onCheckedChange={(checked) =>
                    void act({ type: 'config', variants: { [v.key]: checked } })
                  }
                />
              </label>
            ))}
            <div className="v-house-rule">
              <strong>Joueur de Flûte : une personne par nuit.</strong>
              <p>Cette règle maison est toujours appliquée.</p>
            </div>
          </div>
          <section className="v-order">
            <div className="v-section-head">
              <div>
                <h2>Ordre des appels de nuit</h2>
                <p>
                  Seuls les rôles présents et actifs seront appelés. Le rôle joué par le Comédien est
                  appelé à sa place habituelle.
                </p>
              </div>
              <button
                className="v-link"
                onClick={() => void act({ type: 'config', order: defaultOrder })}
              >
                Ordre conseillé
              </button>
            </div>
            {n.config.order.map((r, i) => {
              const present =
                (counts[r] ?? 0) > 0 ||
                (r === 'wolf' && (counts.infect ?? 0) + (counts.whitewolf ?? 0) > 0) ||
                (actorPlays.includes(r) && (counts.actor ?? 0) > 0);
              return (
                <div className={`v-order-row ${present ? '' : 'v-dim'}`} key={r}>
                  <span>{i + 1}</span>
                  <RoleCard role={r} small />
                  <strong>{ROLES[r].name}</strong>
                  <button
                    disabled={busy || i === 0 || (i === 1 && n.config.order[0] === 'thief')}
                    aria-label={`Appeler ${ROLES[r].name} plus tôt`}
                    onClick={() => {
                      const order = [...n.config.order];
                      [order[i - 1], order[i]] = [order[i], order[i - 1]];
                      void act({ type: 'config', order });
                    }}
                  >
                    <ArrowUp size={17} />
                  </button>
                  <button
                    disabled={busy || (i === 0 && r === 'thief') || i === n.config.order.length - 1}
                    aria-label={`Appeler ${ROLES[r].name} plus tard`}
                    onClick={() => {
                      const order = [...n.config.order];
                      [order[i + 1], order[i]] = [order[i], order[i + 1]];
                      void act({ type: 'config', order });
                    }}
                  >
                    <ArrowDown size={17} />
                  </button>
                </div>
              );
            })}
          </section>
        </section>
      )}

      <div className="v-launch-bar">
        {step === 'roles' && <BalanceStrip n={n} busy={busy} commit={commit} />}
        <div className="v-launch-row">
          <div aria-live="polite">
            <strong>
              {total}/{n.expected} cartes · {connected}/{n.expected} en ligne
            </strong>
            <p className={ready ? 'v-ok' : ''}>
              {total !== n.expected
                ? (total < n.expected ? 'À ajouter : ' : 'À retirer : ') + Math.abs(total - n.expected)
                : !hasPack
                  ? 'Ajoute un loup à la meute.'
                  : (n.errors[0] ?? (ready ? 'Tout est prêt !' : 'En attente de connexion'))}
            </p>
          </div>
          {step === 'players' ? (
            <button
              className="v-button"
              onClick={() => {
                setStep('roles');
                window.scrollTo(0, 0);
              }}
            >
              Voir les rôles
            </button>
          ) : !n.config.seatsConfirmed ? (
            <button
              className="v-button"
              onClick={() => {
                setStep('players');
                window.scrollTo(0, 0);
              }}
            >
              Les places
            </button>
          ) : (
            <button
              className="v-button"
              disabled={busy || !ready}
              onClick={() => void act({ type: 'start' })}
            >
              Distribuer
            </button>
          )}
        </div>
        {(n.errors.length > 1 || total !== n.expected) && (
          <details className="v-errors">
            <summary>Voir les détails</summary>
            {n.errors.map((e) => (
              <p key={e}>
                <TriangleAlert size={14} />
                {e}
              </p>
            ))}
          </details>
        )}
      </div>
      {actorDraft && (
        <ActorSheet
          n={n}
          cards={actorDraft}
          busy={busy}
          close={() => setActorDraft(null)}
          act={act}
        />
      )}
      <RoleHelp
        role={help}
        onClose={() => setHelp(null)}
        locked={help && n.expected < ROLES[help].minimum ? ROLES[help].minimum : undefined}
      />
      <Dialog open={!!warning} onOpenChange={(v) => !v && setWarning(null)}>
        <DialogContent className="v-dialog">
          {warning && (
            <>
              <div className="v-dialog-icon">
                <LockKeyhole size={26} />
              </div>
              <DialogTitle>Pas assez de joueurs pour cette carte</DialogTitle>
              <DialogDescription>
                {ROLES[warning].name} est conseillé à partir de {ROLES[warning].minimum} joueurs. Vous
                êtes {n.expected} : cette carte risque de déséquilibrer la partie.
              </DialogDescription>
              <div className="v-dialog-actions">
                <button className="v-button v-ghost" onClick={() => setWarning(null)}>
                  Garder la composition
                </button>
                <button
                  className="v-button"
                  onClick={() => {
                    void changeCount(warning, warning === 'sisters' ? 2 : 1);
                    setWarning(null);
                  }}
                >
                  Ajouter quand même
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ActorSheet({ n, cards, busy, close, act }: {
  n: NarratorView;
  cards: Counts;
  busy: boolean;
  close: () => void;
  act: Act;
}) {
  const available = availablePowers(cards, n.expected);
  const current = n.config.counts.actor ? n.config.actorRoles ?? [] : [];
  const conflict = current.find((r) => !available.includes(r));
  const [free, setFree] = useState(!!n.config.counts.actor && n.config.actorMode === 'free');
  const [picked, setPicked] = useState(() => spareRoles(cards, n.expected, current));
  const [failed, setFailed] = useState(false);
  const selected = free ? available : picked;
  const enough = available.length >= 3;
  const valid = enough && (free || picked.length === 3 && picked.every((r) => available.includes(r)));
  async function save() {
    if (busy || !valid) return;
    const ok = await act({ type: 'config', counts: cards,
      actorMode: free ? 'free' : 'reserved', actorRoles: free ? [] : picked });
    if (ok) close();
    else setFailed(true);
  }
  return (
    <Sheet
      title="Le Comédien"
      subtitle="Un pouvoir différent par nuit, pendant les trois premières nuits."
      close={close}
      actions={<>
        <button className="v-button v-ghost" onClick={close}>Annuler</button>
        <button className="v-button" onClick={() => void save()} disabled={busy || !valid}>
          <Check size={17} /> Valider
        </button>
      </>}
    >
      <div className="actor-setup">
        <div className="actor-modes">
          <RoleCard role="actor" />
          <div>
            <button aria-pressed={!free} onClick={() => setFree(false)}>
              <span>3 rôles prédéfinis</span>
              <small>Tu choisis les trois cartes.</small>
            </button>
            <button aria-pressed={free} onClick={() => setFree(true)}>
              <span>Choix libre</span>
              <small>Il choisit parmi tous les rôles disponibles.</small>
            </button>
          </div>
        </div>
        <div className="actor-progress">
          <strong>{free ? 'Ses choix de nuit' : 'Ta sélection'}</strong>
          <span>{free ? available.length + ' disponibles' : picked.length + ' / 3'}</span>
        </div>
        <p aria-live="polite">
          {!enough ? 'Il faut 3 pouvoirs libres. Retire un rôle déjà distribué ou augmente le nombre de joueurs.'
            : free ? 'Chaque nuit, montre-lui les cartes restantes. Un pouvoir utilisé disparaît.'
            : conflict ? ROLES[conflict].name + ' n’est plus disponible. Vérifie le trio proposé.'
            : picked.length === 3 ? 'Pour changer une carte, touche-la puis choisis sa remplaçante.'
            : 'Sélectionne encore ' + (3 - picked.length) + (picked.length === 2 ? ' carte.' : ' cartes.')}
        </p>
        <div className="actor-powers">
          {[...available, ...actorEligible.filter((r) => !available.includes(r))].map((r) => {
            const on = selected.includes(r);
            const locked = !available.includes(r);
            return (
              <button key={r} aria-pressed={on}
                disabled={free || locked || (!on && picked.length >= 3)}
                onClick={() => setPicked(on ? picked.filter((x) => x !== r) : [...picked, r])}>
                <RoleCard small role={r} />
                <span>{ROLES[r].name}
                  {locked && <small>{cards[r] ? 'Déjà distribué' : ROLES[r].minimum + '+ joueurs'}</small>}
                </span>
                {on ? <Check size={16} /> : locked ? <LockKeyhole size={14} /> : null}
              </button>
            );
          })}
        </div>
        {failed && <p role="alert">Choix non enregistré. Vérifie ta connexion et réessaie.</p>}
      </div>
    </Sheet>
  );
}
