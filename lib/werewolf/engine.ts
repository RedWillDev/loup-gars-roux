import {
  ROLES,
  roleIds,
  defaultOrder,
  defaultVariants,
  recommended,
  actorEligible,
  availablePowers,
  type RoleId,
  type Camp,
  type Variants,
} from './roles';
export class RuleError extends Error {}
export type Phase =
  | 'lobby'
  | 'configuration'
  | 'distribution'
  | 'discovery'
  | 'day'
  | 'night'
  | 'resolution'
  | 'reveal'
  | 'vote'
  | 'end';
export type Player = {
  badge?: number;
  id: string;
  name: string;
  role: RoleId | null;
  originalRole: RoleId | null;
  camp: Camp;
  alive: boolean;
  power: boolean;
  read: boolean;
  publicRole: RoleId | null;
  infected: boolean;
  charmed: boolean;
  elderHits: number;
  graced: boolean;
  shot: boolean;
  mute?: boolean;
};
export type Death = {
  id: string;
  name: string;
  role: RoleId;
  camp: Camp;
  reason: string;
  linked?: string;
  hidden?: boolean;
  takenBy?: string;
};
export type Step = {
  key: string;
  role: RoleId;
  actors: string[];
  kind: 'choice' | 'meeting';
  title: string;
  borrowed?: boolean;
};
export type Victory = { camp: string; reason: string; ids: string[]; key: string };
export type Event = { id: string; text: string; label: string; at: number };
export type Room = {
  code: string;
  expected: number;
  phase: Phase;
  players: Player[];
  dealId?: string;
  voteClosed?: boolean;
  loversPending?: boolean;
  loversSignal?: { id: string; at: number; targets: string[] };
  config: {
    counts: Partial<Record<RoleId, number>>;
    spares: [RoleId, RoleId];
    order: RoleId[];
    variants: Variants;
    seatsConfirmed: boolean;
    actorRoles?: RoleId[];
    actorMode?: 'reserved' | 'free';
  };
  night: number;
  day: number;
  votes: number;
  lovers: string[];
  model: string | null;
  protection: string | null;
  lastProtection: string | null;
  potions: { life: boolean; death: boolean };
  infectUsed: boolean;
  thiefDone: boolean;
  cupidDone: boolean;
  wolfTarget: string | null;
  witchSave: boolean;
  poison: string | null;
  infectChoice: boolean;
  whiteTarget: string | null;
  deferred: { id: string; due: number }[];
  pending: Death[];
  interrupts: { kind: 'hunter' | 'scapegoat' | 'colossus'; id: string }[];
  judgeUsed?: boolean;
  judgeReady?: boolean;
  secondVote?: boolean;
  voteTarget?: string | null;
  servantWindow?: boolean;
  actorCards?: RoleId[];
  actorRole?: RoleId | null;
  monkeyUsed?: boolean;
  notes?: string[];
  voters: string[] | null;
  nextVoters: string[] | null;
  steps: Step[];
  cursor: number;
  choices: Record<string, unknown>;
  checkpoints: string[];
  history: Event[];
  undo: string[];
  resolutionSource?: 'night' | 'vote' | 'correction';
  villageAwake?: boolean;
  reveal: { id: string; at: number; deaths: Death[]; grace?: boolean } | null;
  ambient: { color: string; at: number };
  announcement: string;
  angelWin: string | null;
  angelWinCause?: 'vote' | 'night';
  ignoredVictory: string | null;
  winner: Victory | null;
};
export type Action = { type: string; [key: string]: unknown };
const clone = <T>(x: T): T => structuredClone(x);
function must(ok: unknown, text: string): asserts ok {
  if (!ok) throw new RuleError(text);
}
/** Rooms saved by version 12 lack the new calls: insert them at their default place. */
export function upgrade(g: Room): Room {
  const order = g.config.order.filter((r) => defaultOrder.includes(r));
  for (const r of defaultOrder)
    if (!order.includes(r)) {
      const i = defaultOrder.indexOf(r);
      const before = defaultOrder
        .slice(0, i)
        .reverse()
        .find((x) => order.includes(x));
      order.splice(before ? order.indexOf(before) + 1 : 0, 0, r);
    }
  g.config.order = order;
  if (g.voteClosed === undefined) g.voteClosed = g.resolutionSource === 'vote' && g.phase !== 'night';
  return g;
}
/** What the Singe Savant learns about a player. */
export function monkeyVerdict(p: Player): 'village' | 'wolf' | 'solo' {
  if (isWolf(p) || p.role === 'wild') return 'wolf';
  if (p.camp === 'solo' && p.power && (p.role === 'angel' || p.role === 'piper')) return 'solo';
  return 'village';
}
export function player(id: string, name: string): Player {
  return {
    id,
    name,
    role: null,
    originalRole: null,
    camp: 'village',
    alive: true,
    power: true,
    read: false,
    publicRole: null,
    infected: false,
    charmed: false,
    elderHits: 0,
    graced: false,
    shot: false,
    mute: false,
  };
}
export function newRoom(code: string, expected: number): Room {
  must(Number.isInteger(expected) && expected >= 5 && expected <= 20, 'Choisis entre 5 et 20 joueurs.');
  return {
    code,
    expected,
    phase: 'lobby',
    players: [],
    config: {
      counts: recommended(expected),
      spares: ['villager', 'villager'],
      order: [...defaultOrder],
      variants: { ...defaultVariants },
      seatsConfirmed: false,
      actorRoles: [],
    },
    judgeUsed: false,
    judgeReady: false,
    secondVote: false,
    voteTarget: null,
    servantWindow: false,
    actorCards: [],
    actorRole: null,
    monkeyUsed: false,
    notes: [],
    night: 0,
    day: 0,
    votes: 0,
    lovers: [],
    model: null,
    protection: null,
    lastProtection: null,
    potions: { life: true, death: true },
    infectUsed: false,
    thiefDone: false,
    cupidDone: false,
    wolfTarget: null,
    witchSave: false,
    poison: null,
    infectChoice: false,
    whiteTarget: null,
    deferred: [],
    pending: [],
    interrupts: [],
    voters: null,
    nextVoters: null,
    steps: [],
    cursor: 0,
    choices: {},
    checkpoints: [],
    history: [],
    undo: [],
    reveal: null,
    ambient: { color: '#ffffff', at: 0 },
    announcement: '',
    angelWin: null,
    ignoredVictory: null,
    winner: null,
  };
}
export function validName(value: unknown) {
  must(typeof value === 'string', 'Choisis un pseudo.');
  const name = value
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim();
  must(name.length >= 1 && name.length <= 20, 'Le pseudo doit contenir de 1 à 20 caractères.');
  return name;
}
function person(g: Room, id: unknown, living = false): Player {
  must(typeof id === 'string', 'Sélectionne un joueur.');
  const p = g.players.find((p) => p.id === id);
  must(p, 'Joueur introuvable.');
  if (living) must(p.alive, 'Ce joueur est déjà mort.');
  return p;
}
export function isWolf(p: Player) {
  return p.camp === 'wolves' || (p.role === 'whitewolf' && p.camp === 'solo');
}
const working = (p: Player, r: RoleId) => p.alive && p.power && p.role === r;
function log(g: Room, text: string, label = g.phase === 'night' ? `Nuit ${g.night}` : `Jour ${g.day}`) {
  g.history.push({ id: crypto.randomUUID(), text, label, at: Date.now() });
  if (g.history.length > 500) g.history.shift();
}
function snapshot(g: Room, withCheckpoints = false) {
  const { undo, checkpoints, history, ...base } = g;
  return JSON.stringify({ ...base, ...(withCheckpoints ? { checkpoints } : {}) });
}
function restore(g: Room, s: string) {
  const previous = JSON.parse(s);
  return {
    ...previous,
    history: g.history,
    undo: g.undo,
    checkpoints: previous.checkpoints ?? g.checkpoints.slice(0, previous.cursor + 1),
  } as Room;
}
function setAmbient(g: Room, color: string) {
  g.ambient = { color, at: Date.now() + 1200 };
}
function named(g: Room, ids: string[]) {
  return ids.map((id) => person(g, id).name).join(' et ');
}
function roleValue(x: unknown): RoleId {
  must(typeof x === 'string' && roleIds.includes(x as RoleId), 'Rôle inconnu.');
  return x as RoleId;
}
function selected(g: Room, value: unknown, min = 1, max = min): Player[] {
  must(Array.isArray(value), 'Sélectionne un joueur ou confirme « Aucune action ».');
  must(
    value.length > 0 || min === 0,
    'Aucun choix enregistré. Sélectionne un joueur ou confirme qu’aucune action n’a été effectuée.',
  );
  must(
    value.length >= min && value.length <= max && new Set(value).size === value.length,
    `Sélectionne ${min === max ? min : `${min} à ${max}`} joueur${max > 1 ? 's' : ''} différent${max > 1 ? 's' : ''}.`,
  );
  return value.map((id) => person(g, id, true));
}
function assign(p: Player, r: RoleId) {
  p.role = r;
  p.camp = ROLES[r].camp;
  p.power = true;
}
/** Roles the Comédien may play in "free" mode: eligible, not distributed, and unlocked for this table size. */
export function actorPool(g: Room): RoleId[] {
  return availablePowers(g.config.counts, g.expected);
}
export function configErrors(g: Room): string[] {
  upgrade(g);
  const e: string[] = [];
  const counts = g.config.counts;
  const total = Object.values(counts).reduce((s, n) => s + (n ?? 0), 0);
  if (g.players.length !== g.expected)
    e.push(`${g.players.length}/${g.expected} joueurs dans la salle.`);
  if (total !== g.expected) e.push(`${total}/${g.expected} cartes sélectionnées.`);
  if (!g.config.seatsConfirmed) e.push('Confirme le sens des places autour de la table.');
  for (const r of roleIds) {
    const n = counts[r] ?? 0;
    if (!Number.isInteger(n) || n < 0 || n > 20) e.push(`Nombre incorrect pour ${ROLES[r].name}.`);
    if (!['wolf', 'villager', 'sisters'].includes(r) && n > 1) e.push(`${ROLES[r].name} est unique.`);
  }
  if ((counts.sisters ?? 0) !== 0 && counts.sisters !== 2)
    e.push('Les Deux Sœurs se jouent avec exactement deux cartes.');
  const order = g.config.order;
  for (const [a, b] of [
    ['thief', 'cupid'],
    ['thief', 'wild'],
    ['thief', 'sisters'],
    ['thief', 'protector'],
    ['thief', 'seer'],
    ['thief', 'fox'],
    ['thief', 'wolf'],
    ['thief', 'witch'],
    ['thief', 'piper'],
    ['thief', 'actor'],
    ['thief', 'monkey'],
    ['actor', 'protector'],
    ['actor', 'seer'],
    ['actor', 'fox'],
    ['actor', 'witch'],
    ['actor', 'monkey'],
    ['actor', 'wolf'],
    ['seer', 'wolf'],
    ['fox', 'wolf'],
    ['wolf', 'whitewolf'],
    ['witch', 'piper'],
    ['protector', 'wolf'],
    ['wolf', 'infect'],
    ['infect', 'witch'],
    ['wolf', 'witch'],
  ] as [RoleId, RoleId][])
    if (order.indexOf(a) > order.indexOf(b))
      e.push(`${ROLES[a].name} doit être appelé avant ${ROLES[b].name}.`);
  if ((counts.actor ?? 0) > 0 && g.config.actorMode === 'free') {
    if (actorPool(g).length < 3)
      e.push('Comédien : il faut au moins 3 rôles libres et débloqués pour cette table.');
  } else if ((counts.actor ?? 0) > 0) {
    const spare = g.config.actorRoles ?? [];
    if (spare.length !== 3 || new Set(spare).size !== 3)
      e.push('Choisis les 3 rôles mis de côté pour le Comédien.');
    for (const r of spare) {
      if (!actorEligible.includes(r))
        e.push(`${ROLES[r]?.name ?? r} ne peut pas être joué par le Comédien.`);
      else if ((counts[r] ?? 0) > 0)
        e.push(`${ROLES[r].name} est déjà distribué : choisis un autre rôle pour le Comédien.`);
      else if (g.expected < ROLES[r].minimum)
        e.push(
          `${ROLES[r].name} est sous cadenas à ${g.expected} joueurs : choisis un autre rôle pour le Comédien.`,
        );
    }
  }
  return [...new Set(e)];
}
export function buildSteps(g: Room): Step[] {
  const result: Step[] = [];
  for (const role of g.config.order) {
    let actors = g.players.filter((p) => working(p, role));
    let kind: Step['kind'] = 'choice';
    if (role === 'wolf') actors = g.players.filter((p) => p.alive && isWolf(p));
    if (role === 'thief' && g.thiefDone) continue;
    if (role === 'cupid' && (g.night !== 1 || g.cupidDone)) continue;
    if (role === 'wild' && (g.night !== 1 || g.model !== null)) continue;
    if (role === 'sisters') {
      if (g.night !== 1 && !(g.config.variants.sistersRepeat && (g.night - 1) % 3 === 0)) continue;
      kind = 'meeting';
    }
    if (role === 'whitewolf' && g.night % 2 !== 0) continue;
    if (role === 'infect' && (g.infectUsed || !g.wolfTarget)) continue;
    if (role === 'witch' && !g.potions.life && !g.potions.death) actors = [];
    if (role === 'actor' && (g.night > 3 || !(g.actorCards ?? []).length)) continue;
    if (role === 'monkey' && g.monkeyUsed) actors = [];
    if (actors.length)
      result.push({
        key: role,
        role,
        actors: actors.map((p) => p.id),
        kind,
        title:
          role === 'wolf'
            ? 'Appelez les Loups-Garous'
            : `Appelez ${ROLES[role].name === 'Deux Sœurs' ? 'les Deux Sœurs' : ROLES[role].name}`,
      });
    if (g.actorRole === role) {
      const comedian = g.players.filter((p) => working(p, 'actor'));
      if (comedian.length)
        result.push({
          key: `actor-${role}`,
          role,
          actors: comedian.map((p) => p.id),
          kind: 'choice',
          borrowed: true,
          title: `Appelez le Comédien · ${ROLES[role].name}`,
        });
    }
  }
  return result;
}
function refreshSteps(g: Room) {
  const completed = g.steps.slice(0, g.cursor);
  const used = new Set(completed.map((s) => s.key));
  g.steps = [...completed, ...buildSteps(g).filter((s) => !used.has(s.key))];
  if (g.loversPending) return;
  if (g.cursor < g.steps.length) setAmbient(g, ROLES[g.steps[g.cursor].role].light);
  else setAmbient(g, '#182025');
}
export function neighbors(g: Room, id: string): Player[] {
  const alive = g.players.filter((p) => p.alive);
  const i = alive.findIndex((p) => p.id === id);
  if (i < 0 || alive.length < 2) return [];
  return [...new Set([alive[(i - 1 + alive.length) % alive.length], alive[(i + 1) % alive.length]])];
}
function changedModel(g: Room) {
  if (g.model && !person(g, g.model).alive)
    for (const p of g.players)
      if (working(p, 'wild') && !isWolf(p)) {
        p.camp = 'wolves';
        log(
          g,
          `${p.name} devient Loup : son modèle ${person(g, g.model).name} est mort.`,
          'Transformation',
        );
      }
}
type Cause =
  | 'wolves'
  | 'poison'
  | 'vote'
  | 'tie'
  | 'hunter'
  | 'love'
  | 'whitewolf'
  | 'rust'
  | 'elder'
  | 'correction'
  | 'colossus'
  | 'monkey';
const causeLabel: Record<Cause, string> = {
  wolves: 'attaque des Loups',
  poison: 'potion de mort',
  vote: 'vote du Village',
  tie: 'égalité au vote',
  hunter: 'tir du Chasseur',
  love: 'chagrin amoureux',
  whitewolf: 'attaque du Loup Blanc',
  rust: 'épée rouillée',
  elder: 'conséquence de la mort de l’Ancien',
  correction: 'correction du narrateur',
  colossus: 'emporté par le Colosse',
  monkey: 'curiosité du Singe Savant',
};
export function kill(g: Room, id: string, cause: Cause, linked?: string) {
  const queue: { id: string; cause: Cause; linked?: string }[] = [{ id, cause, linked }];
  while (queue.length) {
    const death = queue.shift()!;
    const p = person(g, death.id);
    if (!p.alive) continue;
    if (death.cause === 'wolves' && p.role === 'elder' && p.power && p.elderHits === 0) {
      p.elderHits++;
      log(g, `${p.name}, l’Ancien, résiste à sa première attaque des Loups.`);
      continue;
    }
    if (death.cause === 'wolves' && p.role === 'puppeteer' && p.power && p.elderHits === 0) {
      p.elderHits++;
      p.mute = true;
      g.notes = [
        ...(g.notes ?? []),
        `La marionnette de ${p.name} a été détruite : ${p.name} ne peut plus parler (gestes et vote seulement).`,
      ];
      log(g, `${p.name}, le Marionnettiste, survit : sa marionnette prend le coup. Il devient muet.`);
      continue;
    }
    p.alive = false;
    const r = p.role!;
    g.pending.push({
      id: p.id,
      name: p.name,
      role: r,
      camp: p.camp,
      reason: causeLabel[death.cause],
      ...(death.linked ? { linked: death.linked } : {}),
    });
    log(
      g,
      `${p.name} meurt : ${causeLabel[death.cause]}${death.linked ? ` ; amour de ${person(g, death.linked).name}` : ''}.`,
      death.linked ? 'Conséquence' : undefined,
    );
    if (
      r === 'angel' &&
      p.camp === 'solo' &&
      p.power &&
      ((death.cause === 'vote' && g.votes === 0) ||
        (g.config.variants.angelNight && g.night === 1 && g.phase === 'night'))
    ) {
      g.angelWin = p.id;
      g.angelWinCause = death.cause === 'vote' ? 'vote' : 'night';
    }
    if (r === 'hunter' && p.power && !p.shot) g.interrupts.push({ kind: 'hunter', id: p.id });
    if (r === 'scapegoat' && p.power && death.cause === 'tie')
      g.interrupts.push({ kind: 'scapegoat', id: p.id });
    if (r === 'colossus' && p.power && death.cause === 'wolves')
      g.interrupts.push({ kind: 'colossus', id: p.id });
    if (r === 'knight' && p.power && death.cause === 'wolves') {
      const pos = g.players.findIndex((x) => x.id === p.id);
      let target: Player | undefined;
      for (let i = 1; i < g.players.length; i++) {
        const q = g.players[(pos + i) % g.players.length];
        if (q.alive && isWolf(q)) {
          target = q;
          break;
        }
      }
      if (target) {
        g.deferred.push({ id: target.id, due: g.night + 1 });
        log(
          g,
          `${target.name} est contaminé par l’épée rouillée : mort au réveil suivant.`,
          'Mort différée',
        );
      }
    }
    if (r === 'elder' && p.power && ['vote', 'poison', 'hunter'].includes(death.cause)) {
      for (const q of g.players)
        if (q.role && ROLES[q.role].camp === 'village') {
          q.power = false;
          if (q.role === 'idiot' && q.graced && q.alive) queue.push({ id: q.id, cause: 'elder' });
        }
      g.interrupts = g.interrupts.filter((x) => x.kind === 'scapegoat' || person(g, x.id).power);
      log(
        g,
        'L’Ancien a été tué par le Village : les rôles d’origine villageoise perdent leurs pouvoirs.',
        'Conséquence',
      );
    }
    if (g.lovers.includes(p.id))
      for (const other of g.lovers)
        if (other !== p.id && person(g, other).alive)
          queue.push({ id: other, cause: 'love', linked: p.id });
    changedModel(g);
  }
}
function signature(g: Room) {
  return JSON.stringify([
    g.players.map((p) => [p.id, p.alive, p.role, p.camp, p.charmed, p.power]),
    g.lovers,
    g.angelWin,
  ]);
}
export function detectVictory(g: Room, includeIgnored = false): Victory | null {
  if (
    ['lobby', 'configuration', 'distribution', 'discovery', 'night', 'end'].includes(g.phase) ||
    g.interrupts.length
  )
    return null;
  const key = signature(g);
  if (!includeIgnored && g.ignoredVictory === key) return null;
  const alive = g.players.filter((p) => p.alive);
  const win = (camp: string, reason: string, ids: string[]): Victory => ({ camp, reason, ids, key });
  if (g.angelWin)
    return win(
      'L’Ange',
      `${person(g, g.angelWin).name} ${g.angelWinCause === 'vote' ? 'a été éliminé au premier vote du village.' : g.angelWinCause === 'night' ? 'a été éliminé la première nuit.' : 'a rempli la condition de victoire de l’Ange.'}`,
      [g.angelWin],
    );
  if (!alive.length)
    return win(
      'Aucun survivant',
      'Toutes les morts et leurs conséquences ont été résolues : personne ne survit.',
      [],
    );
  const couple = g.lovers.map((id) => person(g, id));
  const traitors = couple.length === 2 && couple[0].camp !== couple[1].camp;
  if (traitors && alive.length === 2 && couple.every((p) => p.alive))
    return win(
      'Les Amoureux',
      `${named(g, g.lovers)} appartiennent à des camps opposés et sont les deux derniers survivants.`,
      g.lovers,
    );
  const piper = alive.find((p) => p.role === 'piper' && p.camp === 'solo' && p.power);
  if (piper && alive.every((p) => p.id === piper.id || p.charmed))
    return win(
      'Le Joueur de Flûte',
      `${piper.name} est vivant et tous les autres survivants sont charmés.`,
      [piper.id],
    );
  const white = alive.find((p) => p.role === 'whitewolf' && p.camp === 'solo');
  if (white && alive.length === 1)
    return win('Le Loup Blanc', `${white.name} est le dernier survivant.`, [white.id]);
  if (alive.every((p) => p.camp === 'wolves') && !(traitors && couple.every((p) => p.alive)))
    return win(
      'Les Loups-Garous',
      'Tous les adversaires de la meute ont été éliminés.',
      g.players.filter((p) => p.camp === 'wolves').map((p) => p.id),
    );
  const hostile = alive.some((p) => isWolf(p) || (p.role === 'piper' && p.camp === 'solo' && p.power));
  if (!hostile && !(traitors && couple.every((p) => p.alive)))
    return win(
      'Le Village',
      `Tous les Loups et les adversaires solitaires ont été éliminés. ${alive.length} survivant${alive.length > 1 ? 's' : ''} au Village.`,
      g.players
        .filter((p) => p.camp === 'village' || (p.role === 'angel' && p.camp === 'solo'))
        .map((p) => p.id),
    );
  return null;
}
function finishNight(g: Room) {
  const target = g.wolfTarget ? person(g, g.wolfTarget) : null;
  if (target) {
    if (g.witchSave) {
      if (target.role === 'elder') target.elderHits = 0;
      log(g, `${target.name} a été attaqué puis sauvé par la Sorcière.`);
    } else if (target.id === g.protection)
      log(g, `${target.name} a été attaqué mais protégé par le Salvateur.`);
    else if (g.infectChoice) {
      target.camp = 'wolves';
      target.infected = true;
      g.infectUsed = true;
      log(
        g,
        `${target.name} est infecté et rejoint les Loups en conservant son pouvoir.`,
        'Transformation',
      );
    } else kill(g, target.id, 'wolves');
  }
  if (g.poison) kill(g, g.poison, 'poison');
  if (g.whiteTarget) kill(g, g.whiteTarget, 'whitewolf');
  const due = g.deferred.filter((d) => d.due <= g.night);
  g.deferred = g.deferred.filter((d) => d.due > g.night);
  for (const d of due) kill(g, d.id, 'rust');
  g.lastProtection = g.protection;
  g.phase = 'resolution';
  g.resolutionSource = 'night';
  if (g.interrupts.some((s) => s.kind !== 'scapegoat')) {
    g.villageAwake = true;
    setAmbient(g, '#ffffff');
  }
  if (!g.pending.length) log(g, 'Personne ne meurt cette nuit.', `Nuit ${g.night}`);
}
function dawn(g: Room) {
  const bears = g.players.filter(
    (p) => working(p, 'bear') || (g.actorRole === 'bear' && working(p, 'actor')),
  );
  const roar = bears.some((p) => isWolf(p) || neighbors(g, p.id).some(isWolf));
  const bear = roar ? 'L’Ours grogne.' : bears.length ? 'L’Ours ne grogne pas.' : '';
  g.announcement = [bear, ...(g.notes ?? [])].filter(Boolean).join(' ');
  g.notes = [];
  if (g.announcement) log(g, g.announcement, 'Réveil');
  for (const p of g.players)
    if (p.alive && p.role === 'actor' && (g.night >= 3 || !(g.actorCards ?? []).length)) {
      const power = p.power;
      assign(p, 'villager');
      p.power = power;
      log(
        g,
        `${p.name}, le Comédien, a joué ses rôles : il devient Simple Villageois.`,
        'Transformation',
      );
    }
  g.actorRole = null;
  g.phase = 'day';
  g.day = g.night;
  g.voteClosed = false;
  g.voters = g.nextVoters;
  g.nextVoters = null;
  g.steps = [];
  g.cursor = 0;
  g.checkpoints = [];
  setAmbient(g, '#ffffff');
}
function resolveStep(g: Room, a: Action) {
  must(g.phase === 'night', 'Le village n’est pas dans une étape de nuit.');
  const step = g.steps[g.cursor];
  must(step, 'Toutes les étapes ont été validées.');
  must(a.key === step.key, 'Cette étape a changé. Vérifie le rôle appelé.');
  const none = a.none === true;
  must(
    none ||
      step.kind === 'meeting' ||
      Array.isArray(a.targets) ||
      step.role === 'witch' ||
      step.role === 'infect' ||
      step.role === 'thief' ||
      step.role === 'actor',
    'Aucun choix enregistré. Sélectionne un joueur ou confirme « Aucune action ».',
  );
  const actor = person(g, step.actors[0], true);
  if (step.role === 'actor') {
    if (!none) {
      const chosen = roleValue(a.role);
      must((g.actorCards ?? []).includes(chosen), 'Ce rôle n’est plus disponible pour le Comédien.');
      g.actorCards = (g.actorCards ?? []).filter((r) => r !== chosen);
      g.actorRole = chosen;
      log(
        g,
        `${actor.name}, le Comédien, joue ${ROLES[chosen].name} cette nuit.${chosen === 'girl' ? ' Il peut entrouvrir les yeux pendant l’appel des Loups.' : chosen === 'bear' ? ' Le grognement sera calculé au réveil.' : ''}`,
      );
    }
  } else if (step.role === 'monkey') {
    if (!none) {
      const chain = selected(g, a.targets, 1, g.players.length);
      const seen = new Set<string>();
      for (const [i, target] of chain.entries()) {
        must(
          target.id !== actor.id && !seen.has(target.id),
          'Le Singe Savant espionne d’autres joueurs, une seule fois chacun.',
        );
        seen.add(target.id);
        const verdict = monkeyVerdict(target);
        log(
          g,
          `${actor.name}, le Singe Savant${step.borrowed ? ' (Comédien)' : ''}, espionne ${target.name} : ${ROLES[target.role!].name}.`,
        );
        if (verdict !== 'village') {
          must(
            i === chain.length - 1,
            'La chaîne s’arrête dès qu’un Loup ou un solitaire actif est découvert.',
          );
          if (verdict === 'wolf') {
            log(g, `${actor.name} a découvert un Loup : il meurt.`);
            kill(g, actor.id, 'monkey');
          } else {
            if (step.borrowed) g.actorCards = [];
            const power = actor.power;
            assign(actor, 'villager');
            actor.power = power;
            log(
              g,
              `${actor.name} a découvert un solitaire actif : il devient Simple Villageois.`,
              'Transformation',
            );
          }
        }
      }
      if (!step.borrowed) g.monkeyUsed = true;
    }
  } else if (step.role === 'thief') {
    if (!none) {
      const target = selected(g, a.targets)[0];
      must(target.id !== actor.id, 'Choisis une autre personne que le Voleur.');
      const stolen = target.role!;
      const previousCamp = target.camp;
      const previousPower = target.power;
      const thiefCamp = actor.camp;
      [actor.elderHits, target.elderHits] = [target.elderHits, actor.elderHits];
      [actor.infected, target.infected] = [target.infected, actor.infected];
      [actor.shot, target.shot] = [target.shot, actor.shot];
      assign(target, 'thief');
      target.camp = thiefCamp;
      assign(actor, stolen);
      actor.camp = previousCamp;
      actor.power = previousPower;
      log(
        g,
        `${actor.name} prend la carte ${ROLES[stolen].name} de ${target.name}, qui devient Voleur.`,
        'Échange',
      );
    }
    g.thiefDone = true;
  } else if (step.role === 'cupid') {
    if (!none) {
      g.lovers = selected(g, a.targets, 2).map((p) => p.id);
      g.loversPending = true;
      log(g, `${named(g, g.lovers)} sont amoureux. Faites-les se reconnaître.`);
    }
    g.cupidDone = true;
  } else if (step.role === 'wild') {
    if (!none) {
      const target = selected(g, a.targets)[0];
      must(target.id !== actor.id, 'L’Enfant ne peut pas être son propre modèle.');
      g.model = target.id;
      log(g, `${actor.name} choisit ${target.name} comme modèle.`);
    }
  } else if (step.role === 'sisters') {
    log(g, `${named(g, step.actors)} se reconnaissent : les Sœurs.`);
  } else if (step.role === 'protector') {
    if (!none) {
      const target = selected(g, a.targets)[0];
      must(
        g.config.variants.repeatProtection || target.id !== g.lastProtection,
        'Le Salvateur a déjà protégé cette personne la nuit précédente.',
      );
      g.protection = target.id;
      log(g, `${target.name} est protégé cette nuit.`);
    }
  } else if (step.role === 'seer') {
    if (!none) {
      const target = selected(g, a.targets)[0];
      must(target.id !== actor.id, 'La Voyante ne se choisit pas elle-même.');
      log(
        g,
        `${actor.name} examine ${target.name} : ${ROLES[target.role!].name}, camp ${target.camp === 'wolves' ? 'Loups' : target.camp === 'solo' ? 'Solitaire' : 'Village'}${target.infected ? ' (infecté)' : ''}.`,
      );
    }
  } else if (step.role === 'fox') {
    if (!none) {
      const target = selected(g, a.targets)[0];
      const group = [target, ...neighbors(g, target.id)];
      const found = group.some(isWolf);
      if (!found && !step.borrowed) actor.power = false;
      log(
        g,
        `${actor.name} sonde ${[...new Set(group.map((p) => p.name))].join(', ')} : ${found ? 'au moins un Loup' : 'aucun Loup — pouvoir du Renard perdu'}.`,
      );
    }
  } else if (step.role === 'wolf') {
    if (!none) {
      const target = selected(g, a.targets)[0];
      must(!isWolf(target), 'La meute ne peut pas attaquer un autre Loup.');
      g.wolfTarget = target.id;
      log(g, `La meute désigne ${target.name}.`);
    }
  } else if (step.role === 'infect') {
    must(none || a.infect === true, 'Choisis infecter ou aucune action.');
    g.infectChoice = !none;
    if (!none)
      log(g, `Infection demandée pour ${person(g, g.wolfTarget).name}, sous réserve des protections.`);
  } else if (step.role === 'whitewolf') {
    if (!none) {
      const target = selected(g, a.targets)[0];
      must(isWolf(target) && target.id !== actor.id, 'Le Loup Blanc doit choisir un autre Loup.');
      g.whiteTarget = target.id;
      log(g, `Le Loup Blanc désigne ${target.name}.`);
    }
  } else if (step.role === 'witch') {
    if (!none) {
      const life = a.life === true;
      const targets = selected(g, a.targets ?? [], 0, 1);
      must(life || targets.length, 'Choisis une potion ou confirme « Aucune action ».');
      must(
        !(life && targets.length) || g.config.variants.doublePotion,
        'La variante choisie interdit deux potions la même nuit.',
      );
      if (life) {
        must(g.potions.life, 'La potion de vie est déjà utilisée.');
        must(g.wolfTarget, 'La meute n’a désigné personne.');
        g.potions.life = false;
        g.witchSave = true;
        log(g, `Potion de vie utilisée sur ${person(g, g.wolfTarget).name}.`);
      }
      if (targets.length) {
        must(g.potions.death, 'La potion de mort est déjà utilisée.');
        must(
          targets[0].id !== g.wolfTarget,
          'La potion de mort vise un autre joueur que la victime des Loups.',
        );
        g.potions.death = false;
        g.poison = targets[0].id;
        log(g, `Potion de mort utilisée sur ${targets[0].name}.`);
      }
    }
  } else if (step.role === 'piper') {
    if (!none) {
      const target = selected(g, a.targets)[0];
      must(
        target.id !== actor.id && !target.charmed,
        'Choisis un autre joueur qui n’est pas déjà charmé.',
      );
      target.charmed = true;
      log(
        g,
        `${target.name} est charmé. Charmés vivants : ${g.players
          .filter((p) => p.alive && p.charmed)
          .map((p) => p.name)
          .join(', ')}.`,
      );
    }
  }
  if (none) log(g, `${ROLES[step.role].name} : aucune action confirmée.`);
  g.choices[step.key] = clone(a);
  g.cursor++;
  refreshSteps(g);
  g.checkpoints[g.cursor] = snapshot(g);
}
export function apply(given: Room, a: Action): Room {
  let g = upgrade(clone(given));
  must(typeof a.type === 'string', 'Action inconnue.');
  if (a.type === 'notifyLovers') {
    must(
      g.phase === 'night' && g.loversPending && g.cupidDone && g.lovers.length === 2,
      'Valide d’abord les deux amoureux pendant la nuit.',
    );
    must(
      g.lovers.every((id) => person(g, id).alive),
      'Les deux amoureux doivent être vivants.',
    );
    must(
      !g.loversSignal || Date.now() - g.loversSignal.at >= 5000,
      'Attends quelques secondes avant de renvoyer le signal.',
    );
    g.loversSignal = { id: crypto.randomUUID(), at: Date.now(), targets: [...g.lovers] };
    log(g, 'Signal privé envoyé aux amoureux.');
    return g;
  }
  if (a.type === 'undo') {
    must(g.undo.length, 'Aucune action à annuler.');
    const previous = g.undo.pop()!;
    g = restore(g, previous);
    log(g, 'La dernière action a été annulée ; état précédent restauré.', 'Correction');
    return g;
  }
  if (a.type === 'rewind') {
    must(g.phase === 'night', 'Le retour à une étape est disponible pendant la nuit.');
    must(
      Number.isInteger(a.index) && Number(a.index) >= 0 && Number(a.index) < g.cursor,
      'Étape précédente introuvable.',
    );
    const index = Number(a.index);
    must(g.checkpoints[index], 'Cette étape ne peut pas être restaurée.');
    g = restore(g, g.checkpoints[index]);
    g.undo = [];
    log(g, 'Retour à une étape nocturne : les choix suivants ont été annulés.', 'Correction');
    refreshSteps(g);
    return g;
  }
  const before = snapshot(g, true);
  const phase = (...values: Phase[]) =>
    must(values.includes(g.phase), 'Cette action est impossible à ce moment de la partie.');
  if (a.type === 'config') {
    phase('lobby', 'configuration');
    if (a.expected !== undefined) {
      must(
        Number.isInteger(a.expected) && Number(a.expected) >= 5 && Number(a.expected) <= 20,
        'Choisis entre 5 et 20 joueurs.',
      );
      g.expected = Number(a.expected);
    }
    if (a.counts !== undefined) {
      must(
        typeof a.counts === 'object' && a.counts !== null && !Array.isArray(a.counts),
        'Composition invalide.',
      );
      const counts: Partial<Record<RoleId, number>> = {};
      for (const [id, v] of Object.entries(a.counts)) {
        roleValue(id);
        must(Number.isInteger(v) && Number(v) >= 0 && Number(v) <= 20, 'Nombre de cartes invalide.');
        counts[id as RoleId] = Number(v);
      }
      g.config.counts = counts;
    }
    if (a.spares !== undefined) {
      must(Array.isArray(a.spares) && a.spares.length === 2, 'Il faut deux réserves.');
      g.config.spares = a.spares.map(roleValue) as [RoleId, RoleId];
    }
    if (a.variants !== undefined) {
      must(
        a.variants && typeof a.variants === 'object' && !Array.isArray(a.variants),
        'Options invalides.',
      );
      for (const [k, v] of Object.entries(a.variants)) {
        must(k in defaultVariants && typeof v === 'boolean', 'Option inconnue.');
        g.config.variants[k as keyof Variants] = v;
      }
    }
    if (a.order !== undefined) {
      must(
        Array.isArray(a.order) &&
          a.order.length === defaultOrder.length &&
          new Set(a.order).size === defaultOrder.length &&
          a.order.every((r) => defaultOrder.includes(r)),
        'L’ordre doit contenir chaque appel une seule fois.',
      );
      g.config.order = a.order;
    }
    if (a.seatsConfirmed !== undefined) g.config.seatsConfirmed = a.seatsConfirmed === true;
    if (a.actorRoles !== undefined) {
      must(Array.isArray(a.actorRoles) && a.actorRoles.length <= 3, 'Le Comédien reçoit 3 rôles.');
      g.config.actorRoles = a.actorRoles.map(roleValue);
    }
    if (a.actorMode !== undefined) {
      must(a.actorMode === 'reserved' || a.actorMode === 'free', 'Mode du Comédien inconnu.');
      g.config.actorMode = a.actorMode;
    }
  } else if (a.type === 'seats') {
    phase('lobby', 'configuration');
    must(
      Array.isArray(a.ids) &&
        a.ids.length === g.players.length &&
        new Set(a.ids).size === g.players.length,
      'Ordre des places invalide.',
    );
    g.players = a.ids.map((id) => person(g, id));
    g.config.seatsConfirmed = false;
  } else if (a.type === 'rename') {
    phase('lobby', 'configuration');
    const p = person(g, a.id);
    const name = validName(a.name);
    must(
      !g.players.some(
        (q) => q.id !== p.id && q.name.toLocaleLowerCase('fr') === name.toLocaleLowerCase('fr'),
      ),
      'Ce pseudo est déjà utilisé.',
    );
    log(g, `${p.name} devient ${name}.`, 'Salle');
    p.name = name;
  } else if (a.type === 'remove') {
    phase('lobby', 'configuration');
    const p = person(g, a.id);
    g.players = g.players.filter((q) => q.id !== p.id);
    g.config.seatsConfirmed = false;
    log(g, `${p.name} a été retiré de la salle.`, 'Salle');
  } else if (a.type === 'start') {
    phase('lobby', 'configuration');
    const errors = configErrors(g);
    must(!errors.length, errors.join(' '));
    const deck = roleIds.flatMap((id) => Array(g.config.counts[id] ?? 0).fill(id) as RoleId[]);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    g.players = g.players.map((p, i) => {
      const q = player(p.id, p.name);
      q.badge = p.badge;
      assign(q, deck[i]);
      q.originalRole = deck[i];
      return q;
    });
    g.actorCards =
      (g.config.counts.actor ?? 0) > 0
        ? g.config.actorMode === 'free'
          ? actorPool(g)
          : [...(g.config.actorRoles ?? [])]
        : [];
    g.actorRole = null;
    g.monkeyUsed = false;
    g.judgeUsed = false;
    g.judgeReady = false;
    g.secondVote = false;
    g.voteTarget = null;
    g.servantWindow = false;
    g.notes = [];
    g.voteClosed = false;
    g.dealId = crypto.randomUUID();
    g.phase = 'discovery';
    log(g, 'Les cartes ont été distribuées secrètement.', 'Distribution');
    g.undo = [];
  } else if (a.type === 'sleep' || a.type === 'day') {
    // Older hosts send 'day' after discovery. Always start with the first night.
    if (a.type === 'day') phase('discovery');
    phase('discovery', 'day');
    if (g.phase === 'discovery')
      must(
        g.players.every((p) => p.read),
        'Chaque joueur doit avoir découvert sa carte.',
      );
    g.villageAwake = false;
    g.loversPending = false;
    delete g.loversSignal;
    g.phase = 'night';
    g.night++;
    g.day = g.night;
    g.thiefDone = false;
    g.wolfTarget = null;
    g.witchSave = false;
    g.poison = null;
    g.whiteTarget = null;
    g.infectChoice = false;
    g.protection = null;
    g.steps = [];
    g.cursor = 0;
    g.choices = {};
    g.pending = [];
    g.reveal = null;
    g.announcement = '';
    g.checkpoints = [];
    g.actorRole = null;
    g.notes = [];
    g.judgeReady = false;
    g.secondVote = false;
    g.servantWindow = false;
    refreshSteps(g);
    g.checkpoints[0] = snapshot(g);
    log(g, 'Le village s’endort.');
  } else if (a.type === 'loversReady') {
    phase('night');
    must(g.loversPending, 'Les amoureux se sont déjà reconnus.');
    g.loversPending = false;
    delete g.loversSignal;
    refreshSteps(g);
    g.checkpoints[g.cursor] = snapshot(g);
    log(g, 'Les amoureux se sont reconnus et se rendorment.');
  } else if (a.type === 'step') {
    must(!g.loversPending, 'Laisse les amoureux se reconnaître.');
    resolveStep(g, a);
  } else if (a.type === 'resolveNight') {
    phase('night');
    must(!g.loversPending, 'Laisse les amoureux se reconnaître.');
    must(
      g.cursor === g.steps.length,
      'Valide chaque étape ou confirme qu’aucune action n’a été faite.',
    );
    finishNight(g);
  } else if (a.type === 'interrupt') {
    phase('resolution');
    const step = g.interrupts[0];
    must(step, 'Aucune conséquence à résoudre.');
    const actor = person(g, step.id);
    g.servantWindow = false;
    if (step.kind === 'hunter') {
      const target = a.none === true ? null : selected(g, a.targets)[0];
      g.villageAwake = true;
      setAmbient(g, '#ffffff');
      actor.shot = true;
      g.interrupts.shift();
      if (target) kill(g, target.id, 'hunter');
      else log(g, `${actor.name} : aucun tir confirmé par le narrateur.`, 'Conséquence');
    } else if (step.kind === 'colossus') {
      const target = a.none === true ? null : selected(g, a.targets)[0];
      g.villageAwake = true;
      setAmbient(g, '#ffffff');
      g.interrupts.shift();
      g.servantWindow = false;
      if (!target) log(g, `${actor.name}, le Colosse, ne désigne personne.`, 'Conséquence');
      else if (isWolf(target)) {
        log(
          g,
          `${actor.name}, le Colosse, désigne ${target.name} : c’est un Loup, il l’emporte avec lui.`,
          'Conséquence',
        );
        kill(g, target.id, 'colossus');
      } else
        log(
          g,
          `${actor.name}, le Colosse, désigne ${target.name} : ce n’est pas un Loup, le Colosse meurt seul.`,
          'Conséquence',
        );
    } else {
      g.nextVoters = selected(g, a.targets ?? [], 0, g.players.filter((p) => p.alive).length).map(
        (p) => p.id,
      );
      g.interrupts.shift();
      log(
        g,
        `Le Bouc Émissaire autorise le prochain vote à : ${g.nextVoters.length ? named(g, g.nextVoters) : 'personne'}.`,
        'Conséquence',
      );
    }
  } else if (a.type === 'voteOpen') {
    phase('day');
    must(g.night > 0, 'Commence par la première nuit.');
    must(!g.voteClosed, 'Le vote de ce jour est terminé.');
    g.phase = 'vote';
    g.judgeReady = false;
    g.secondVote = false;
  } else if (a.type === 'voteCancel') {
    phase('vote');
    must(!g.secondVote, 'Le second vote est immédiat.');
    g.phase = 'day';
  } else if (a.type === 'vote') {
    phase('vote');
    g.pending = [];
    g.reveal = null;
    let target: Player | null = null;
    if (a.mode === 'tie') {
      const goat = g.players.find((p) => working(p, 'scapegoat'));
      if (goat && g.config.variants.scapegoatTie) target = goat;
      else
        throw new RuleError(
          'Aucun Bouc Émissaire actif : relance le vote, ne tue personne ou départage manuellement.',
        );
    } else if (a.mode === 'none') {
      log(g, 'Le vote n’élimine personne.');
    } else target = person(g, a.id, true);
    if (
      g.voters !== null &&
      g.voters.filter((id) => person(g, id).alive && !person(g, id).graced).length === 0
    )
      must(
        a.mode === 'none',
        'Aucun joueur n’a le droit de voter : personne ne peut être éliminé par ce vote.',
      );
    if (target) {
      if (target.role === 'idiot' && target.power && !target.graced && a.mode !== 'tie') {
        target.graced = true;
        g.reveal = {
          id: crypto.randomUUID(),
          at: 0,
          grace: true,
          deaths: [
            {
              id: target.id,
              name: target.name,
              role: target.role,
              camp: target.camp,
              reason: 'gracié — perd son droit de vote',
            },
          ],
        };
        log(
          g,
          `${target.name}, l’Idiot, est gracié et perd son droit de vote. Le narrateur doit révéler son rôle.`,
        );
      } else {
        kill(g, target.id, a.mode === 'tie' ? 'tie' : 'vote');
        if (!target.alive) {
          g.voteTarget = target.id;
          g.judgeReady = !g.judgeUsed && !g.secondVote;
          g.servantWindow = g.players.some((p) => working(p, 'servant') && p.id !== target.id);
        }
      }
    }
    g.voteClosed = true;
    g.votes++;
    if (g.votes === 1)
      for (const p of g.players)
        if (p.alive && p.role === 'angel' && p.camp === 'solo') {
          assign(p, 'villager');
          log(g, `${p.name}, l’Ange, devient Villageois après le premier vote.`, 'Transformation');
        }
    if (!target || !g.pending.some((d) => d.id === target?.id)) {
      g.judgeReady = false;
      g.servantWindow = false;
    }
    g.secondVote = false;
    g.voters = null;
    g.phase = 'resolution';
    g.resolutionSource = 'vote';
  } else if (a.type === 'reveal') {
    phase('resolution');
    must(!g.interrupts.length, 'Résous d’abord les conséquences de mort.');
    must(g.pending.length || g.reveal?.grace, 'Il n’y a aucune carte à révéler.');
    const deaths = g.reveal?.grace ? g.reveal.deaths : clone(g.pending);
    g.reveal = {
      id: crypto.randomUUID(),
      at: Date.now() + 1600,
      deaths,
      ...(g.reveal?.grace ? { grace: true } : {}),
    };
    for (const d of deaths) if (!d.hidden) person(g, d.id).publicRole = d.role;
    g.servantWindow = false;
    g.phase = 'reveal';
    setAmbient(g, '#211317');
    log(g, 'Le narrateur révèle les cartes.', 'Révélation');
  } else if (a.type === 'wake') {
    phase('resolution', 'reveal');
    must(!g.interrupts.length, 'Résous d’abord les conséquences de mort.');
    must(!g.pending.length || g.phase === 'reveal', 'Révèle d’abord les morts.');
    must(!g.reveal?.grace || g.phase === 'reveal', 'Révèle d’abord la grâce de l’Idiot.');
    const fromNight = g.resolutionSource === 'night';
    g.servantWindow = false;
    g.judgeReady = false;
    g.pending = [];
    g.reveal = null;
    if (fromNight) {
      dawn(g);
      g.choices = {};
    } else {
      g.phase = 'day';
      setAmbient(g, '#ffffff');
    }
  } else if (a.type === 'servant') {
    phase('resolution');
    must(
      g.resolutionSource === 'vote' && g.servantWindow,
      'La Servante ne peut se dévoiler que juste après un vote, avant la révélation.',
    );
    const maid = g.players.find((p) => working(p, 'servant'));
    must(maid, 'Aucune Servante Dévouée active.');
    const death = g.pending.find((d) => d.id === g.voteTarget);
    must(death && !death.hidden, 'Le joueur éliminé par le vote est introuvable.');
    const target = person(g, death.id);
    must(target.id !== maid.id, 'La Servante ne peut pas prendre son propre rôle.');
    const power = target.power;
    assign(maid, target.role!);
    maid.camp = target.camp;
    maid.power = power;
    maid.elderHits = target.elderHits;
    maid.shot = target.shot;
    maid.infected = target.infected;
    if (maid.role === 'angel' && g.votes > 0) {
      assign(maid, 'villager');
    }
    death.hidden = true;
    death.takenBy = maid.name;
    g.interrupts = g.interrupts.filter((x) => x.id !== target.id);
    g.servantWindow = false;
    log(
      g,
      `${maid.name}, la Servante Dévouée, se dévoile et prend le rôle de ${target.name} : ${ROLES[maid.role!].name} (camp ${maid.camp === 'wolves' ? 'Loups' : maid.camp === 'solo' ? 'Solitaire' : 'Village'}). ${target.name} meurt sans que son rôle soit révélé.`,
      'Servante',
    );
  } else if (a.type === 'judge') {
    phase('day', 'resolution', 'reveal');
    must(
      g.judgeReady && !g.judgeUsed,
      'Le Juge Bègue ne peut agir que juste après une élimination par le vote, une seule fois.',
    );
    must(
      g.players.some((p) => working(p, 'judge')),
      'Aucun Juge Bègue vivant et actif.',
    );
    must(!g.interrupts.length, 'Résous d’abord les conséquences de mort.');
    if (g.phase === 'resolution')
      must(!g.pending.length && !g.reveal?.grace, 'Révèle d’abord le joueur éliminé.');
    g.pending = [];
    g.reveal = null;
    g.judgeUsed = true;
    g.judgeReady = false;
    g.servantWindow = false;
    g.secondVote = true;
    g.phase = 'vote';
    setAmbient(g, '#ffffff');
    log(g, 'Le Juge Bègue fait son signe : second vote immédiat, sans débat.', 'Juge');
  } else if (a.type === 'continue') {
    const v = detectVictory(g, true);
    must(v, 'Aucune victoire n’a été détectée.');
    g.ignoredVictory = v.key;
    log(g, 'Le narrateur poursuit la partie malgré une victoire potentielle.', 'Arbitrage');
  } else if (a.type === 'win') {
    must(
      !g.pending.length && !g.interrupts.length,
      'Termine les conséquences et les révélations avant d’annoncer la victoire.',
    );
    const v = detectVictory(g, true);
    must(
      v,
      'Aucune condition de victoire n’est remplie. Corrige les rôles ou les statuts si nécessaire.',
    );
    g.winner = v;
    g.phase = 'end';
    g.reveal = null;
    setAmbient(g, '#ffffff');
    for (const p of g.players) p.publicRole = p.role;
    log(g, `${v.camp} : ${v.reason}`, 'Fin');
  } else if (a.type === 'correct') {
    phase('day', 'night', 'vote', 'resolution', 'reveal', 'discovery');
    const p = person(g, a.id);
    if (a.role !== undefined) assign(p, roleValue(a.role));
    if (a.camp !== undefined) {
      must(['village', 'wolves', 'solo'].includes(String(a.camp)), 'Camp inconnu.');
      p.camp = a.camp as Camp;
    }
    if (a.power !== undefined) {
      must(typeof a.power === 'boolean', 'Statut de pouvoir invalide.');
      p.power = a.power;
    }
    if (a.charmed !== undefined) {
      must(typeof a.charmed === 'boolean', 'Statut de charme invalide.');
      p.charmed = a.charmed;
    }
    if (a.alive === true) {
      p.alive = true;
      p.publicRole = null;
      g.pending = g.pending.filter((x) => x.id !== p.id);
      g.interrupts = g.interrupts.filter((x) => x.id !== p.id);
    }
    if (a.alive === false && p.alive) kill(g, p.id, 'correction');
    if (g.phase === 'night') {
      g.steps = [];
      g.choices = {};
      g.cursor = 0;
      g.checkpoints = [];
      g.phase = g.pending.length ? 'resolution' : 'day';
      setAmbient(g, '#ffffff');
    }
    if (g.pending.length) {
      g.phase = 'resolution';
      g.resolutionSource = 'correction';
    }
    if (!p.alive && p.publicRole) p.publicRole = p.role;
    g.ignoredVictory = null;
    changedModel(g);
    log(
      g,
      `Rôle ou statut corrigé pour ${p.name}. Une nuit en cours est interrompue ; les choix déjà consommés restent dans l’historique.`,
      'Correction',
    );
  } else if (a.type === 'restart') {
    phase('end');
    const fresh = newRoom(g.code, g.expected);
    fresh.config = clone(g.config);
    fresh.config.seatsConfirmed = false;
    fresh.players = g.players.map((p) => ({ ...player(p.id, p.name), badge: p.badge }));
    g = fresh;
    log(
      g,
      'Nouvelle partie avec les mêmes joueurs. Les cartes seront redistribuées au lancement.',
      'Salle',
    );
  } else throw new RuleError('Action inconnue.');
  if (!['config', 'seats', 'rename', 'remove', 'start', 'restart'].includes(a.type)) {
    g.undo = [...g.undo, before].slice(-20);
  }
  return g;
}
export function playerView(g: Room, id: string) {
  const me = person(g, id);
  const common = publicView(g);
  return {
    ...common,
    mode: 'player' as const,
    you: id,
    loversSignal:
      g.phase === 'night' &&
      g.loversPending &&
      me.alive &&
      g.lovers.includes(id) &&
      g.loversSignal?.targets.includes(id) &&
      g.loversSignal.targets.every((target) => g.lovers.includes(target)) &&
      Date.now() - g.loversSignal.at < 30000
        ? { id: g.loversSignal.id, at: g.loversSignal.at }
        : null,
    me: {
      id: me.id,
      badge: me.badge,
      name: me.name,
      role: me.role,
      camp: me.camp,
      read: me.read,
      alive: me.alive || (g.pending.some((d) => d.id === me.id) && g.phase !== 'reveal'),
      power: me.power,
      charmed: me.charmed,
    },
    dealId: g.phase === 'discovery' ? g.dealId : undefined,
    canAcknowledge: me.alive && g.phase === 'discovery',
  };
}
export function publicView(g: Room) {
  const hiding = new Set(g.phase === 'reveal' ? [] : g.pending.map((d) => d.id));
  // Also supports older saved rooms. Latch the awakening through all consequences until reveal.
  const awakening =
    g.phase === 'resolution' &&
    (g.villageAwake === true || g.interrupts.some((s) => s.kind !== 'scapegoat'));
  const visiblePhase =
    g.phase === 'resolution'
      ? g.resolutionSource === 'night' && !awakening
        ? 'night'
        : 'day'
      : g.phase;
  return {
    code: g.code,
    expected: g.expected,
    phase: visiblePhase,
    awakening,
    voteClosed: !!g.voteClosed,
    day: g.day,
    night: g.night,
    ambient: awakening ? { color: '#ffffff', at: 0 } : g.ambient,
    announcement: g.announcement,
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      alive: p.alive || hiding.has(p.id),
      read: p.read,
      role: p.publicRole,
      graced: p.graced && p.publicRole !== null,
      mute: !!p.mute && p.alive,
    })),
    secondVote: !!g.secondVote && g.phase === 'vote',
    compositionReady: !configErrors(g).length,
    reveal:
      g.phase === 'reveal' && g.reveal
        ? {
            ...g.reveal,
            deaths: g.reveal.deaths.map((d) =>
              d.hidden
                ? { ...d, role: null as RoleId | null, camp: null as Camp | null }
                : { ...d, role: d.role as RoleId | null, camp: d.camp as Camp | null },
            ),
          }
        : null,
    winner: g.winner,
    final:
      g.phase === 'end'
        ? {
            players: g.players.map((p) => ({
              id: p.id,
              name: p.name,
              role: p.role,
              camp: p.camp,
              alive: p.alive,
            })),
            events: g.history.filter((e) => !['Correction', 'Arbitrage'].includes(e.label)).slice(-50),
          }
        : null,
  };
}
export function narratorView(g: Room) {
  upgrade(g);
  const judge = g.players.find((p) => working(p, 'judge'));
  const maid = g.players.find((p) => working(p, 'servant'));
  return {
    ...publicView(g),
    judgeAvailable: !!judge && !!g.judgeReady && !g.judgeUsed && !g.interrupts.length,
    judgeName: judge?.name ?? null,
    servantAvailable: g.phase === 'resolution' && !!g.servantWindow && !!maid,
    servantName: maid?.name ?? null,
    voteTarget: g.voteTarget ?? null,
    actorCards: g.actorCards ?? [],
    actorRole: g.actorRole ?? null,
    monkeyUsed: !!g.monkeyUsed,
    notes: g.notes ?? [],
    mode: 'narrator' as const,
    phase: g.phase,
    resolutionSource: g.resolutionSource,
    full: g.players,
    config: g.config,
    errors: configErrors(g),
    loversPending: !!g.loversPending,
    step: g.loversPending ? null : (g.steps[g.cursor] ?? null),
    steps: g.steps,
    cursor: g.cursor,
    pending: g.pending,
    interrupt: g.interrupts[0] ?? null,
    history: g.history,
    lovers: g.lovers,
    loversSignal: g.loversSignal ?? null,
    model: g.model,
    potions: g.potions,
    protection: g.protection,
    lastProtection: g.lastProtection,
    wolfTarget: g.wolfTarget,
    charmed: g.players.filter((p) => p.charmed).map((p) => p.id),
    deferred: g.deferred,
    voters: g.voters,
    nextVoters: g.nextVoters,
    canUndo: !!g.undo.length,
    victory: detectVictory(g),
    gracePending: g.phase === 'resolution' && g.reveal?.grace === true,
  };
}
export type NarratorView = ReturnType<typeof narratorView>;
export type PlayerView = ReturnType<typeof playerView>;
export type View = (NarratorView | PlayerView) & {
  revision: number;
  session: string;
  online: string[];
  serverTime: number;
};
