'use client';
import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Shuffle,
  Layers,
  Trash2,
  X,
  Check,
  LockKeyhole,
  Info,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from '@/components/ui/dialog';
import {
  ROLES,
  roleIds,
  assessBalance,
  makeDeck,
  spareRoles,
  suggestSwap,
  totalCards,
  type Counts,
  type Balance,
  type Style,
} from '@/lib/werewolf/roles';
import type { NarratorView } from '@/lib/werewolf/engine';
import { RoleCard } from './cards';

type Props = { n: NarratorView; busy: boolean; commit: (counts: Counts, reset: boolean) => void };
const styles = {
  advice: { name: 'Conseillée', role: 'seer', hint: 'Des rôles adaptés à la taille du groupe.' },
  classic: { name: 'Classique', role: 'villager', hint: 'Des rôles familiers pour débuter.' },
  random: { name: 'Aléatoire', role: 'cupid', hint: 'Un tirage surprise à relancer à volonté.' },
  expert: { name: 'Expert', role: 'whitewolf', hint: 'Des pouvoirs qui bousculent la partie.' },
} as const;

export function Sheet({
  title,
  subtitle,
  back,
  close,
  children,
  actions,
}: {
  title: string;
  subtitle: string;
  back?: () => void;
  close: () => void;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent className="v-dialog comp-sheet" showCloseButton={false}>
        <header>
          {back && (
            <button aria-label="Retour aux compositions" onClick={back}>
              <ArrowLeft size={20} />
            </button>
          )}
          <div>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{subtitle}</DialogDescription>
          </div>
          <DialogClose aria-label="Fermer">
            <X size={20} />
          </DialogClose>
        </header>
        <div className="comp-scroll">{children}</div>
        {actions && <div className="comp-actions">{actions}</div>}
      </DialogContent>
    </Dialog>
  );
}

function Meter({ b }: { b: Balance }) {
  return (
    <div className={'camp-meter ' + (!b.complete ? 'is-pending' : b.verdict)} aria-hidden="true">
      <RoleCard small role="wolf" />
      <div>
        <div className="camp-labels">
          <span>Loups</span>
          <strong>{b.label}</strong>
          <span>Village</span>
        </div>
        <div className="camp-track">
          <i style={{ left: 50 + 46 * b.gauge + '%' } as CSSProperties} />
        </div>
      </div>
      <RoleCard small role="villager" />
    </div>
  );
}

export function DeckPicker({ n, busy, commit }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ style: Style | 'empty'; cards: Counts } | null>(null);
  const {
    expected,
    config: { variants, counts },
  } = n;
  const close = () => {
    setOpen(false);
    setDraft(null);
  };
  function preview(style: Style | 'empty') {
    const cards = style === 'empty' ? {} : makeDeck(style, expected, draft?.cards ?? counts, variants);
    setDraft({ style, cards });
  }
  const empty = draft?.style === 'empty';
  const b = draft && assessBalance(draft.cards, expected, variants);
  const rolling = draft?.style === 'random' || draft?.style === 'expert';
  const title = !draft
    ? 'Composition'
    : draft.style === 'empty'
      ? 'Retirer les cartes ?'
      : styles[draft.style].name;
  const subtitle = !draft
    ? expected + ' joueurs · Choisis une formule'
    : empty
      ? 'Tu pourras composer ta partie carte par carte.'
      : 'Aperçu pour ' + expected + ' joueurs · ' + b?.wolves + (b?.wolves === 1 ? ' Loup' : ' Loups');
  return (
    <>
      <button
        className="comp-trigger"
        disabled={busy}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <Layers size={17} />
        Composition
        <ChevronDown size={16} />
      </button>
      {open && (
        <Sheet
          key={draft?.style ?? 'menu'}
          title={title}
          subtitle={subtitle}
          close={close}
          back={draft ? () => setDraft(null) : undefined}
          actions={
            draft ? (
              <>
                {rolling && (
                  <button className="v-button v-ghost" onClick={() => preview(draft.style)}>
                    <Shuffle size={17} />
                    Relancer
                  </button>
                )}
                <button
                  className="v-button"
                  disabled={busy}
                  onClick={() => {
                    commit(draft.cards, true);
                    close();
                  }}
                >
                  {empty ? 'Tout retirer' : 'Appliquer'}
                  <Check size={18} />
                </button>
              </>
            ) : undefined
          }
        >
          {!draft ? (
            <div className="comp-list">
              {(Object.keys(styles) as Style[]).map((id) => {
                const option = styles[id],
                  locked = id === 'expert' && expected < 8;
                return (
                  <button
                    className={'comp-choice ' + id}
                    key={id}
                    disabled={locked}
                    onClick={() => preview(id)}
                  >
                    <RoleCard role={id === 'expert' && expected < 13 ? 'judge' : option.role} />
                    <span>
                      <strong>{option.name}</strong>
                      <small>{locked ? 'Dès 8 joueurs' : option.hint}</small>
                    </span>
                    {locked ? <LockKeyhole size={18} /> : <ChevronRight size={20} />}
                  </button>
                );
              })}
              <button
                className="comp-erase"
                disabled={!totalCards(counts)}
                onClick={() => preview('empty')}
              >
                <Trash2 size={16} />
                Tout vider
              </button>
            </div>
          ) : empty ? (
            <p className="comp-note">
              Les {totalCards(counts)} cartes sélectionnées seront retirées. Les joueurs, leurs places
              et les règles de la partie seront conservés.
            </p>
          ) : (
            <>
              <Meter b={b!} />
              <div className="comp-preview" aria-live="polite">
                {roleIds
                  .filter((id) => draft.cards[id])
                  .map((id) => (
                    <div key={id}>
                      <RoleCard small role={id} />
                      <span>{ROLES[id].name}</span>
                      {draft.cards[id]! > 1 && <b>×{draft.cards[id]}</b>}
                    </div>
                  ))}
              </div>
              {draft.cards.actor ? (
                <p className="comp-note">
                  {n.config.actorMode === 'free'
                    ? 'Comédien : choix libre parmi les rôles compatibles non distribués.'
                    : 'Réserve du Comédien : ' +
                      spareRoles(draft.cards, expected)
                        .map((r) => ROLES[r].name)
                        .join(', ') +
                      '.'}
                </p>
              ) : null}
              {b!.solos > 0 && (
                <p className="comp-note">
                  Attention aux solitaires : ils ont leur propre condition de victoire.
                </p>
              )}
            </>
          )}
        </Sheet>
      )}
    </>
  );
}

export function BalanceStrip({ n, busy, commit }: Props) {
  const [open, setOpen] = useState(false);
  const {
    expected,
    config: { counts, variants, actorMode, actorRoles },
  } = n;
  const b = assessBalance(counts, expected, variants);
  const swap = open
    ? suggestSwap(counts, expected, variants, actorMode === 'free' ? [] : actorRoles)
    : undefined;
  return (
    <>
      <button
        className="camp-trigger"
        onClick={() => setOpen(true)}
        aria-label={b.label + ' · Comprendre l’équilibre'}
        aria-haspopup="dialog"
      >
        <Meter b={b} />
        <Info size={17} />
        <span className="sr-only" aria-live="polite">
          {b.label}
        </span>
      </button>
      {open && (
        <Sheet
          title="Équilibre des camps"
          subtitle="Estimation selon les rôles et les règles actives."
          close={() => setOpen(false)}
          actions={
            swap ? (
              <button
                className="v-button"
                disabled={busy}
                onClick={() => {
                  commit(swap.counts, false);
                  setOpen(false);
                }}
              >
                Appliquer l’échange
                <Check size={18} />
              </button>
            ) : undefined
          }
        >
          <Meter b={b} />
          {swap && (
            <section className="comp-swap">
              <strong>Échange proposé</strong>
              <div>
                <span>
                  <RoleCard small role={swap.from} />
                  {ROLES[swap.from].name}
                </span>
                <ArrowRight size={22} />
                <span>
                  <RoleCard small role={swap.to} />
                  {ROLES[swap.to].name}
                </span>
              </div>
              <p>
                Après échange : <b>{swap.balance.label}</b>
              </p>
            </section>
          )}
          <ul className="comp-reasons">
            {b.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <p className="comp-note">
            La zone centrale indique un rapport de force proche. Ce n’est pas une probabilité de
            victoire.
          </p>
        </Sheet>
      )}
    </>
  );
}
