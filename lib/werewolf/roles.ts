export const roleIds = [
  'wolf',
  'villager',
  'seer',
  'witch',
  'hunter',
  'cupid',
  'girl',
  'protector',
  'bear',
  'fox',
  'elder',
  'angel',
  'piper',
  'wild',
  'whitewolf',
  'infect',
  'sisters',
  'knight',
  'idiot',
  'scapegoat',
  'thief',
  'judge',
  'actor',
  'servant',
  'puppeteer',
  'monkey',
  'colossus',
] as const;
export type RoleId = (typeof roleIds)[number];
export type Camp = 'village' | 'wolves' | 'solo';
export type Role = {
  id: RoleId;
  name: string;
  camp: Camp;
  color: string;
  light: string;
  minimum: number;
  timing: string;
  power: string;
  limits: string;
  interactions: string;
  goal: string;
  strength: number;
};
const entries: Omit<Role, 'id'>[] = [
  {
    name: 'Loup-Garou',
    camp: 'wolves',
    color: '#9b202b',
    light: '#a11927',
    minimum: 5,
    timing: 'Chaque nuit, avec la meute.',
    power: 'Les Loups désignent ensemble une victime. Le narrateur enregistre leur choix.',
    limits: 'Une seule victime pour toute la meute ; pas un autre Loup.',
    interactions:
      'La protection, la potion de vie, la résistance de l’Ancien et l’infection peuvent empêcher cette mort. La Petite Fille peut entrouvrir les yeux.',
    goal: 'Éliminer tous les adversaires de la meute.',
    strength: -3,
  },
  {
    name: 'Villageois',
    camp: 'village',
    color: '#b39549',
    light: '#e4d5ab',
    minimum: 5,
    timing: 'Pendant le débat et le vote oral.',
    power: 'Observe, débats et participe au vote pour identifier les Loups.',
    limits: 'Aucun pouvoir nocturne.',
    interactions: 'Peut devenir amoureux, charmé ou infecté.',
    goal: 'Éliminer les Loups et les adversaires solitaires.',
    strength: 0,
  },
  {
    name: 'Voyante',
    camp: 'village',
    color: '#724296',
    light: '#7135a2',
    minimum: 5,
    timing: 'Chaque nuit, avant les Loups.',
    power:
      'Désigne un joueur. Le narrateur lui montre discrètement son rôle actuel et précise une éventuelle infection.',
    limits: 'Un joueur par nuit ; pas soi-même.',
    interactions:
      'Une infection change le camp mais conserve le pouvoir. La mort de l’Ancien par le Village peut retirer ce pouvoir.',
    goal: 'Aider le Village à identifier ses adversaires.',
    strength: 2,
  },
  {
    name: 'Sorcière',
    camp: 'village',
    color: '#c85431',
    light: '#08785d',
    minimum: 5,
    timing: 'Après l’attaque des Loups.',
    power:
      'Une potion de vie sauve la victime des Loups. Une potion de mort tue un autre joueur. Le narrateur mémorise les deux réserves.',
    limits:
      'Chaque potion ne sert qu’une fois. Utiliser les deux dans la même nuit dépend de l’option choisie. La vie ne sauve pas d’un poison ou du Loup Blanc.',
    interactions:
      'Peut se sauver. La potion de vie annule l’infection et restaure la résistance de l’Ancien. Une mort d’amoureux entraîne son partenaire.',
    goal: 'Faire gagner son camp actuel.',
    strength: 3,
  },
  {
    name: 'Chasseur',
    camp: 'village',
    color: '#747b38',
    light: '#737638',
    minimum: 5,
    timing: 'Immédiatement après sa mort.',
    power: 'Emporte un joueur vivant avec lui. Le narrateur résout ce tir avant les révélations.',
    limits: 'Un seul tir, y compris lors d’une mort par amour. Aucun tir si son pouvoir a été perdu.',
    interactions:
      'Son tir peut déclencher une autre mort d’amoureux ou le tir d’un autre Chasseur. S’il tue l’Ancien, les pouvoirs du Village disparaissent.',
    goal: 'Faire gagner son camp actuel.',
    strength: 1,
  },
  {
    name: 'Cupidon',
    camp: 'village',
    color: '#5b9fcb',
    light: '#449ecb',
    minimum: 6,
    timing: 'La première nuit uniquement.',
    power:
      'Lie deux joueurs, éventuellement lui-même. Le couple se reconnaît physiquement au signal du narrateur.',
    limits: 'Exactement deux personnes différentes. Le lien dure toute la partie.',
    interactions:
      'La mort de l’un tue immédiatement l’autre. Deux amoureux de camps opposés doivent être les deux derniers survivants.',
    goal: 'Village, sauf s’il appartient à un couple de camps opposés.',
    strength: 1,
  },
  {
    name: 'Petite Fille',
    camp: 'village',
    color: '#293965',
    light: '#27335d',
    minimum: 7,
    timing: 'Pendant l’appel collectif des Loups.',
    power: 'Peut entrouvrir discrètement les yeux pour observer les Loups.',
    limits:
      'Aucune sélection sur le téléphone ; elle ne se fait pas passer pour un Loup. Le narrateur rappelle ce risque.',
    interactions:
      'Les Loups peuvent la choisir comme victime s’ils la repèrent. Un pouvoir perdu interdit d’espionner.',
    goal: 'Aider le Village à identifier les Loups.',
    strength: 2,
  },
  {
    name: 'Salvateur',
    camp: 'village',
    color: '#2e587e',
    light: '#184876',
    minimum: 6,
    timing: 'Chaque nuit, avant l’attaque des Loups.',
    power: 'Protège un joueur, éventuellement lui-même, de l’attaque collective des Loups.',
    limits: 'Par défaut, pas la même personne deux nuits de suite. Cette variante est configurable.',
    interactions:
      'Ne protège ni du poison, ni du tir, ni du Loup Blanc, ni d’une mort d’amour. Empêche aussi l’infection liée à l’attaque.',
    goal: 'Protéger son camp actuel.',
    strength: 2,
  },
  {
    name: 'Montreur d’Ours',
    camp: 'village',
    color: '#9a4937',
    light: '#813d2e',
    minimum: 8,
    timing: 'À chaque réveil, après toutes les morts.',
    power:
      'Le narrateur annonce un grognement si un voisin vivant immédiat est Loup. L’ordre autour de la table est utilisé.',
    limits: 'Les joueurs morts sont ignorés. Aucune cible à sélectionner.',
    interactions:
      'Un Montreur infecté provoque lui-même le grognement. Le Loup Blanc compte comme Loup. Sans pouvoir, aucun grognement.',
    goal: 'Aider le Village grâce aux places voisines.',
    strength: 2,
  },
  {
    name: 'Renard',
    camp: 'village',
    color: '#bf6d30',
    light: '#23446c',
    minimum: 8,
    timing: 'Chaque nuit, avant l’attaque des Loups.',
    power:
      'Désigne un joueur : le narrateur vérifie cette personne et ses deux voisins vivants immédiats.',
    limits:
      'S’il n’y a aucun Loup parmi ces personnes, il perd définitivement son pouvoir. Passer ne fait pas perdre le pouvoir.',
    interactions:
      'Les Loups transformés, infectés et le Loup Blanc sont détectés. Les morts ne comptent pas comme voisins.',
    goal: 'Repérer les Loups sans perdre son pouvoir.',
    strength: 2,
  },
  {
    name: 'Ancien',
    camp: 'village',
    color: '#398567',
    light: '#296c53',
    minimum: 8,
    timing: 'Pouvoir passif à chaque résolution.',
    power: 'Survit à la première attaque des Loups qui devrait effectivement le tuer.',
    limits: 'Le poison, le vote, le Chasseur, le Loup Blanc et l’amour le tuent normalement.',
    interactions:
      'Tué par vote, poison ou Chasseur : les rôles d’origine villageoise perdent leurs pouvoirs, et l’Idiot déjà gracié meurt. Une potion de vie restaure sa résistance.',
    goal: 'Faire gagner le Village.',
    strength: 2,
  },
  {
    name: 'Ange',
    camp: 'solo',
    color: '#499dde',
    light: '#2872bf',
    minimum: 10,
    timing: 'Au premier vote ; éventuellement la première nuit selon l’option.',
    power:
      'Gagne seul s’il est éliminé au premier vote. L’option « Ange : première nuit » étend ce succès à une mort nocturne.',
    limits:
      'Par défaut, seule l’élimination au premier vote compte. S’il survit à ce vote, il devient Villageois.',
    interactions:
      'La victoire est proposée après résolution des conséquences. Une infection lui retire son objectif solitaire.',
    goal: 'Se faire éliminer au premier vote, puis Village s’il échoue.',
    strength: 0,
  },
  {
    name: 'Joueur de Flûte',
    camp: 'solo',
    color: '#b83c87',
    light: '#b82c85',
    minimum: 10,
    timing: 'Chaque nuit, après la Sorcière.',
    power:
      'Règle maison : charme exactement UNE personne par nuit. Les charmés se reconnaissent physiquement au signal du narrateur.',
    limits:
      'Ne peut pas se charmer ni recharmer quelqu’un. Peut passer. Aucun deuxième choix dans la même nuit.',
    interactions:
      'Gagne vivant lorsque tous les autres survivants sont charmés. Une infection change son objectif en victoire des Loups.',
    goal: 'Être vivant et avoir charmé tous les autres survivants.',
    strength: -1,
  },
  {
    name: 'Enfant Sauvage',
    camp: 'village',
    color: '#a84634',
    light: '#864333',
    minimum: 10,
    timing: 'Choisit un modèle la première nuit.',
    power:
      'Désigne un autre joueur comme modèle. Tant que le modèle vit, l’Enfant appartient au Village.',
    limits: 'Ne peut pas se choisir lui-même ; le modèle ne change plus après validation.',
    interactions:
      'À la mort du modèle, devient immédiatement Loup et rejoint les prochaines attaques. L’amour et le charme sont conservés.',
    goal: 'Village, puis Loups si le modèle meurt.',
    strength: 0,
  },
  {
    name: 'Loup Blanc',
    camp: 'solo',
    color: '#b55357',
    light: '#e6d9d5',
    minimum: 13,
    timing: 'Avec les Loups chaque nuit, puis seul les nuits paires.',
    power: 'Participe à l’attaque commune. Une nuit sur deux, peut tuer en plus un autre Loup vivant.',
    limits: 'L’attaque supplémentaire vise un Loup. Aucun bonus la première nuit.',
    interactions:
      'Détecté comme Loup par le Renard et l’Ours. Sa victime supplémentaire n’est pas sauvée par le Salvateur ou la potion de vie.',
    goal: 'Être le dernier survivant, ou gagner avec son amour de camp opposé.',
    strength: -3,
  },
  {
    name: 'Infect Père des Loups',
    camp: 'wolves',
    color: '#842d34',
    light: '#741d2b',
    minimum: 13,
    timing: 'Juste après le choix de la meute.',
    power:
      'Une fois dans la partie, peut transformer la victime de la meute en Loup au lieu de la tuer.',
    limits:
      'L’infection ne réussit pas si la cible est protégée ou sauvée. Le pouvoir est consommé seulement si l’infection réussit.',
    interactions:
      'La cible conserve son rôle et ses pouvoirs mais change de camp. L’Ancien infecté ne perd pas sa résistance.',
    goal: 'Faire gagner les Loups.',
    strength: -4,
  },
  {
    name: 'Deux Sœurs',
    camp: 'village',
    color: '#b19738',
    light: '#aa8732',
    minimum: 12,
    timing: 'Ensemble la première nuit, puis selon l’option choisie.',
    power: 'Les deux Sœurs ouvrent les yeux et se reconnaissent. Deux cartes sont nécessaires.',
    limits:
      'Aucune cible à sélectionner. La fréquence des rencontres peut être réglée à une seule fois ou toutes les trois nuits.',
    interactions:
      'Le lien n’entraîne aucune mort en chaîne. L’une peut être infectée sans changer le camp de l’autre.',
    goal: 'Faire gagner chacune son camp actuel.',
    strength: 1,
  },
  {
    name: 'Chevalier à l’Épée Rouillée',
    camp: 'village',
    color: '#b26d3b',
    light: '#8d512e',
    minimum: 12,
    timing: 'Après sa mort par attaque de la meute.',
    power:
      'Contamine le premier Loup vivant rencontré après lui dans le sens des places confirmé. Ce Loup mourra au réveil suivant.',
    limits: 'La mort est différée d’une nuit et seulement déclenchée par la meute.',
    interactions:
      'Protection et potion de vie n’arrêtent pas la maladie différée. Les morts et changements de camp sont pris en compte au moment de désigner le Loup.',
    goal: 'Faire gagner le Village.',
    strength: 1,
  },
  {
    name: 'Idiot du Village',
    camp: 'village',
    color: '#39877e',
    light: '#28776e',
    minimum: 8,
    timing: 'Lors d’un vote le visant.',
    power:
      'À son premier vote fatal, son rôle est révélé : il survit mais perd définitivement le droit de vote.',
    limits: 'Les autres causes de mort restent fatales. Variante : une seconde condamnation le tue.',
    interactions:
      'Si l’Ancien meurt par le Village alors que l’Idiot a été gracié, l’Idiot meurt aussi. Sans pouvoir, aucune grâce.',
    goal: 'Faire gagner son camp actuel.',
    strength: 1,
  },
  {
    name: 'Bouc Émissaire',
    camp: 'village',
    color: '#a4864a',
    light: '#856a35',
    minimum: 9,
    timing: 'Lors d’une égalité au vote, si cette option est active.',
    power:
      'Meurt à la place des ex æquo. Avant la révélation, désigne les joueurs qui pourront voter au prochain vote.',
    limits:
      'Peut ne désigner personne : personne ne votera au prochain vote. Le narrateur annonce la restriction à voix haute.',
    interactions:
      'Déclenche l’amour et les conséquences de mort. Sans pouvoir ou option désactivée, le narrateur choisit le traitement de l’égalité.',
    goal: 'Faire gagner son camp actuel.',
    strength: 0,
  },
  {
    name: 'Voleur',
    camp: 'village',
    color: '#56547d',
    light: '#423d6b',
    minimum: 8,
    timing: 'En premier, chaque nuit.',
    power:
      'Choisit un autre joueur vivant et échange sa carte avec lui. Le narrateur sélectionne cette personne.',
    limits:
      'Un échange possible par nuit. Le joueur volé devient Voleur et sera appelé en premier la nuit suivante.',
    interactions:
      'Le nouveau titulaire du rôle participe à son appel dès cette nuit. Chaque joueur peut revoir sa nouvelle carte.',
    goal: 'Faire gagner le camp de sa nouvelle carte.',
    strength: 0,
  },
  {
    name: 'Juge Bègue',
    camp: 'village',
    color: '#9b1f3a',
    light: '#7d1830',
    minimum: 8,
    timing: 'Juste après une élimination par le vote du Village.',
    power:
      'Une seule fois dans la partie, fait le signe convenu avec le narrateur : un second vote a lieu immédiatement, sans débat.',
    limits:
      'Une seule fois. Seulement juste après un vote qui a éliminé quelqu’un. Le Juge doit être vivant.',
    interactions:
      'Le second vote suit les règles normales (Idiot, Bouc Émissaire, Chasseur, amoureux). Le signe est convenu en secret pendant la première nuit ou avant la partie.',
    goal: 'Faire gagner le Village.',
    strength: 2,
  },
  {
    name: 'Comédien',
    camp: 'village',
    color: '#2c44a0',
    light: '#22368a',
    minimum: 10,
    timing: 'En début de nuit, pendant les trois premières nuits.',
    power:
      'Le narrateur lui montre des rôles du Village absents de la partie : 3 cartes mises de côté, ou tous les rôles débloqués selon le réglage. Chaque nuit, le Comédien en choisit un et utilise son pouvoir pendant cette nuit.',
    limits:
      'Chaque rôle ne sert qu’une fois. Après la troisième nuit, ou quand les trois rôles sont utilisés, il devient Simple Villageois.',
    interactions:
      'Rôles possibles : Voyante, Salvateur, Renard, Sorcière, Petite Fille, Montreur d’Ours, Singe Savant. Le rôle emprunté est appelé à sa place habituelle dans la nuit.',
    goal: 'Faire gagner le Village.',
    strength: 2,
  },
  {
    name: 'Servante Dévouée',
    camp: 'village',
    color: '#1f7480',
    light: '#185d66',
    minimum: 8,
    timing: 'Juste avant la révélation d’un joueur éliminé par le vote.',
    power:
      'Se dévoile pour prendre le rôle de l’éliminé. Il meurt sans que son rôle soit connu ; elle joue désormais avec ce rôle.',
    limits:
      'Une seule fois, uniquement après un vote du Village. Elle prend le rôle dans son état actuel (potions utilisées, pouvoir perdu…).',
    interactions:
      'Si l’éliminé était Loup, elle change de camp. Elle ne devient pas amoureuse à sa place. Le pouvoir de mort de l’éliminé (Chasseur…) ne se déclenche pas : c’est elle qui le possède désormais.',
    goal: 'Faire gagner son camp actuel.',
    strength: 1,
  },
  {
    name: 'Marionnettiste',
    camp: 'village',
    color: '#5e2a6e',
    light: '#4a2058',
    minimum: 7,
    timing: 'Pouvoir passif, à l’attaque des Loups.',
    power: 'La première fois que la meute le tue, sa marionnette prend le coup : il survit.',
    limits:
      'Il devient muet : gestes et vote uniquement. Une seconde attaque de la meute le tue. Le poison, le vote et les autres morts le tuent normalement.',
    interactions:
      'Au réveil, le narrateur annonce que sa marionnette est détruite. Protection et potion de vie empêchent l’attaque, la marionnette reste alors intacte.',
    goal: 'Faire gagner le Village.',
    strength: 1,
  },
  {
    name: 'Singe Savant',
    camp: 'village',
    color: '#5f8a22',
    light: '#4a6d1a',
    minimum: 8,
    timing: 'Une seule nuit dans la partie, au moment choisi.',
    power:
      'Espionne le rôle d’un joueur. S’il tombe sur un rôle du Village, il peut en espionner un autre, en chaîne.',
    limits:
      'S’il découvre un Loup (Loup Blanc, infecté et Enfant Sauvage compris), il meurt immédiatement. S’il découvre un solitaire encore actif (Ange avant le premier vote, Joueur de Flûte), il devient Simple Villageois.',
    interactions:
      'Un solitaire qui a perdu son objectif (Ange devenu Villageois) compte comme Village : la chaîne continue. Sa mort est annoncée au réveil.',
    goal: 'Faire gagner le Village.',
    strength: 1,
  },
  {
    name: 'Colosse',
    camp: 'village',
    color: '#c2561e',
    light: '#9e4518',
    minimum: 6,
    timing: 'Après sa mort par attaque de la meute.',
    power:
      'Désigne un joueur au réveil. Si c’est un Loup, il l’emporte avec lui. Sinon, il meurt seul.',
    limits:
      'Seulement s’il est tué par la meute. Aucun effet s’il meurt par vote, poison, amour ou tir.',
    interactions:
      'Fonctionne comme le Chasseur mais ne touche que les Loups (Loup Blanc, infectés et Enfant Sauvage transformé compris).',
    goal: 'Faire gagner le Village.',
    strength: 1,
  },
];
export const ROLES = Object.fromEntries(roleIds.map((id, i) => [id, { id, ...entries[i] }])) as Record<
  RoleId,
  Role
>;
export const campNames: Record<Camp, string> = {
  village: 'Village',
  wolves: 'Loups-Garous',
  solo: 'Solitaire',
};
export const defaultOrder: RoleId[] = [
  'thief',
  'actor',
  'cupid',
  'wild',
  'sisters',
  'protector',
  'seer',
  'monkey',
  'fox',
  'wolf',
  'infect',
  'whitewolf',
  'witch',
  'piper',
];
/** Village roles the Comédien can borrow: they act during the night. */
export const actorEligible: RoleId[] = ['seer', 'protector', 'fox', 'witch', 'girl', 'bear', 'monkey'];
export const defaultVariants = {
  doublePotion: true,
  repeatProtection: false,
  angelNight: false,
  sistersRepeat: false,
  scapegoatTie: true,
};
export type Variants = typeof defaultVariants;
export type Counts = Partial<Record<RoleId, number>>;
export type BalanceVerdict = 'wolves' | 'wolves-slight' | 'balanced' | 'village-slight' | 'village';
export type Balance = {
  verdict: BalanceVerdict;
  label: string;
  index: number;
  gauge: number;
  reasons: string[];
  locked: RoleId[];
  wolves: number;
  solos: number;
  complete: boolean;
};
const verdictLabel: Record<BalanceVerdict, string> = {
  wolves: 'Avantage Loups',
  'wolves-slight': 'Léger avantage Loups',
  balanced: 'Équilibré',
  'village-slight': 'Léger avantage Village',
  village: 'Avantage Village',
};
export const totalCards = (c: Counts) => roleIds.reduce((s, id) => s + (c[id] ?? 0), 0);
export const sameDeck = (a: Counts, b: Counts) => roleIds.every((r) => (a[r] ?? 0) === (b[r] ?? 0));
export const availablePowers = (counts: Counts, n: number) =>
  actorEligible.filter((r) => !counts[r] && ROLES[r].minimum <= n);
export const spareRoles = (counts: Counts, n: number, preferred: RoleId[] = []) => {
  const available = availablePowers(counts, n);
  return [...new Set([...preferred.filter((r) => available.includes(r)), ...available])].slice(0, 3);
};

// Relative pressure on the Village, not win probabilities. Solo win conditions are
// reported separately. White Wolf takes part in the hunt but also hunts wolves.
export const balanceWeight: Record<RoleId, number> = {
  wolf: -5.5,
  villager: 1,
  seer: 3,
  witch: 2.9,
  hunter: 1.9,
  cupid: 0.6,
  girl: 1.4,
  protector: 2.4,
  bear: 1.9,
  fox: 2,
  elder: 1.7,
  angel: 0,
  piper: -0.6,
  wild: -0.7,
  whitewolf: -3.7,
  infect: -8.5,
  sisters: 1.35,
  knight: 1.9,
  idiot: 1.2,
  scapegoat: 0.7,
  thief: 0.6,
  judge: 1.45,
  actor: 2.6,
  servant: 0.7,
  puppeteer: 1.5,
  monkey: 1.6,
  colossus: 1.65,
};
const info: RoleId[] = ['seer', 'fox', 'bear', 'girl', 'monkey'];
const shields: RoleId[] = ['witch', 'protector', 'elder', 'puppeteer'];
const counters: RoleId[] = ['hunter', 'colossus', 'knight'];
export function assessBalance(
  c: Counts,
  players: number,
  variants: Variants = defaultVariants,
): Balance {
  const n = Math.max(1, players),
    total = totalCards(c),
    has = (r: RoleId) => !!c[r];
  const wolves = (c.wolf ?? 0) + (c.infect ?? 0) + (c.whitewolf ?? 0);
  const locked = roleIds.filter((r) => has(r) && ROLES[r].minimum > n);
  const solo = roleIds.filter((r) => has(r) && ROLES[r].camp === 'solo');
  const clues = info.filter(has),
    guards = shields.filter(has),
    revenge = counters.filter(has);
  const names = (ids: RoleId[]) => ids.map((id) => ROLES[id].name).join(', ');
  let score = roleIds.reduce((s, r) => s + balanceWeight[r] * (c[r] ?? 0), 0);
  const reasons: string[] = [];
  // A cluster of independent leads or protections is stronger than each card alone.
  if (!clues.length && !c.actor) {
    score -= 1.4;
    reasons.push('Aucun enquêteur : le Village doit se fier aux débats.');
  }
  if (clues.length >= 3) {
    score += (clues.length - 2) * 1.6;
    reasons.push(
      'Les indices se recoupent : ' + names(clues) + '. Les Loups auront plus de mal à se cacher.',
    );
  } else if (clues.length) reasons.push('Pour démasquer les Loups : ' + names(clues) + '.');
  if (guards.length >= 2) {
    score += (guards.length - 1) * 0.7;
    reasons.push('Plusieurs protections peuvent ralentir la meute : ' + names(guards) + '.');
  }
  if (c.seer && c.protector) {
    score += variants.repeatProtection ? 1.55 : 0.5;
    reasons.push(
      variants.repeatProtection
        ? 'Le Salvateur peut protéger la Voyante chaque nuit.'
        : 'Le Salvateur peut couvrir la Voyante, mais pas deux nuits de suite.',
    );
  }
  if (c.witch && !variants.doublePotion) {
    score -= 0.45;
    reasons.push('La Sorcière doit répartir ses potions sur deux nuits.');
  }
  if (revenge.length >= 2) {
    score += 0.6 * (revenge.length - 1);
    reasons.push('Plusieurs rôles peuvent riposter à leur mort : ' + names(revenge) + '.');
  }
  if (c.infect || c.wild) {
    if (c.infect && c.wild) score -= 1.25;
    reasons.unshift(
      c.infect && c.wild
        ? 'L’infection et la perte du modèle de l’Enfant Sauvage peuvent ajouter deux Loups.'
        : c.infect
          ? 'L’Infect Père des Loups peut convertir une victime.'
          : 'Si son modèle meurt, l’Enfant Sauvage rejoint la meute.',
    );
  }
  if (c.whitewolf) reasons.push('Le Loup Blanc chasse avec les Loups, mais peut aussi les éliminer.');
  if (solo.length)
    reasons.push(
      'Victoire individuelle possible : ' +
        names(solo) +
        '. La jauge compare seulement les deux camps.',
    );
  const target = Math.max(1, Math.round(n / 4));
  reasons.unshift(
    wolves +
      (wolves === 1 ? ' Loup' : ' Loups') +
      ' pour ' +
      n +
      ' joueurs. Repère : environ ' +
      target +
      (target === 1 ? ' Loup.' : ' Loups.'),
  );
  if (locked.length) reasons.unshift('En dessous du nombre conseillé : ' + names(locked) + '.');
  const complete = total === n && wolves > 0 && wolves < n;
  const index = Math.round((100 * score) / n) / 100;
  const verdict: BalanceVerdict =
    index < -0.85
      ? 'wolves'
      : index < -0.35
        ? 'wolves-slight'
        : index <= 0.35
          ? 'balanced'
          : index <= 0.85
            ? 'village-slight'
            : 'village';
  const label =
    total !== n
      ? total < n
        ? 'À compléter'
        : 'Trop de cartes'
      : !complete
        ? 'Composition impossible'
        : verdictLabel[verdict];
  if (!complete)
    reasons.unshift(
      total !== n
        ? Math.abs(n - total) +
            (Math.abs(n - total) === 1 ? ' carte à ' : ' cartes à ') +
            (total < n ? 'ajouter.' : 'retirer.')
        : !wolves
          ? 'Ajoute au moins un Loup.'
          : 'Ajoute un adversaire à la meute.',
    );
  return {
    verdict,
    label,
    index,
    gauge: complete ? Math.max(-1, Math.min(1, index / 1.35)) : 0,
    reasons,
    locked,
    wolves,
    solos: solo.length,
    complete,
  };
}

// Stable starter decks, so the default order and role list never change on refresh.
const starters: Record<number, RoleId[]> = {
  5: ['seer', 'hunter'],
  6: ['seer', 'witch', 'hunter', 'protector'],
  7: ['seer', 'witch', 'hunter', 'protector', 'cupid'],
  8: ['seer', 'witch', 'hunter', 'protector', 'cupid', 'girl'],
  9: ['seer', 'witch', 'hunter', 'protector', 'cupid', 'girl', 'scapegoat'],
  10: ['seer', 'witch', 'hunter', 'protector', 'cupid', 'wild', 'scapegoat'],
  11: ['seer', 'witch', 'hunter', 'protector', 'cupid', 'bear', 'elder'],
};
const core: RoleId[] = [
  'seer',
  'witch',
  'hunter',
  'protector',
  'cupid',
  'bear',
  'elder',
  'idiot',
  'wild',
  'judge',
  'scapegoat',
  'knight',
  'servant',
  'colossus',
  'girl',
];
function starter(n: number): Counts {
  const wolf = n === 5 ? 1 : n <= 10 ? 2 : n <= 14 ? 3 : n <= 18 ? 4 : 5;
  const villager = n === 5 ? 2 : n >= 15 ? 2 : n >= 10 ? 1 : 0;
  const c: Counts = { wolf, ...(villager ? { villager } : {}) };
  for (const id of starters[n] ?? core.slice(0, n - wolf - villager)) c[id] = 1;
  return c;
}
export function recommended(n: number, random = false): Counts {
  return random ? drawDeck(n) : starter(n);
}
export type Style = 'classic' | 'advice' | 'random' | 'expert';
function shuffle<T>(values: T[]): T[] {
  const rng = crypto.getRandomValues(new Uint32Array(values.length));
  for (let i = values.length - 1; i > 0; i--) {
    const j = rng[i] % (i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
// Sample legal compositions (not player assignments), keep several strong fits.
export function drawDeck(
  n: number,
  avoid: Counts = {},
  variants: Variants = defaultVariants,
  expert = false,
): Counts {
  const options = roleIds.filter(
    (r) => ROLES[r].minimum <= n && !['wolf', 'infect', 'whitewolf', 'villager'].includes(r),
  );
  const pool: Counts[] = [];
  const sizes = Array.from(new Set([Math.floor(n / 4), Math.ceil(n / 4)]));
  for (let i = 0; i < 180; i++) {
    const pack = sizes[i % sizes.length];
    const special =
      n >= 13
        ? shuffle<RoleId>(expert ? ['whitewolf', 'infect'] : ['wolf', 'wolf', 'whitewolf', 'infect'])[0]
        : 'wolf';
    const c: Counts = { wolf: pack };
    if (special !== 'wolf') {
      c.wolf = pack - 1;
      c[special] = 1;
    }
    if (n >= 10) c.villager = n >= 15 ? 2 : 1;
    if (n === 5) {
      if (pack > 1) continue;
      c.villager = i % 4 ? 3 : 2;
    }
    if (n === 6 && pack === 1) c.villager = 3;
    let left = n - totalCards(c);
    for (const id of shuffle([...options])) {
      if (!left) break;
      const amount = id === 'sisters' ? 2 : 1;
      if (left < amount) continue;
      if (!expert && ROLES[id].camp === 'solo' && (c.angel || c.piper || c.whitewolf)) continue;
      c[id] = amount;
      left -= amount;
    }
    if (
      left ||
      sameDeck(c, avoid) ||
      !info.some((r) => c[r]) ||
      (c.actor && spareRoles(c, n).length < 3)
    )
      continue;
    if (
      expert &&
      !['actor', 'servant', 'thief', 'judge', 'monkey', 'infect', 'whitewolf'].some(
        (r) => c[r as RoleId],
      )
    )
      continue;
    const b = assessBalance(c, n, variants);
    if (b.complete && b.verdict === 'balanced' && !pool.some((d) => sameDeck(c, d))) pool.push(c);
    if (pool.length >= 6) break;
  }
  return shuffle(pool)[0] ?? starter(n);
}
export function makeDeck(style: Style, n: number, avoid: Counts, variants: Variants): Counts {
  if (style === 'random' || style === 'expert') return drawDeck(n, avoid, variants, style === 'expert');
  if (style === 'advice') {
    const c = starter(n);
    if (assessBalance(c, n, variants).index > 0.35 && c.protector) {
      delete c.protector;
      c.elder = 1;
    }
    return c;
  }
  const wolf = n === 7 ? 2 : Math.max(1, Math.floor(n / 4));
  const c: Counts = { wolf, seer: 1 };
  if (n >= 7) c.hunter = 1;
  if (n >= 7) c.witch = 1;
  if (n >= 7) c.cupid = 1;
  if (n >= 12) c.protector = 1;
  if (n >= 13) c.girl = 1;
  c.villager = n - totalCards(c);
  return c;
}

// Propose one concrete, legal swap. Keep pairs intact and leave the actor's reserve alone.
export function suggestSwap(c: Counts, n: number, v: Variants, reserved: RoleId[] = []) {
  const current = assessBalance(c, n, v);
  if (!current.complete || current.verdict === 'balanced') return;
  let best: { from: RoleId; to: RoleId; counts: Counts; balance: Balance } | undefined;
  let cost = Math.abs(current.index);
  for (const from of roleIds) {
    if (!c[from] || from === 'sisters') continue;
    for (const to of roleIds) {
      if (
        from === to ||
        to === 'sisters' ||
        to === 'actor' ||
        ROLES[to].minimum > n ||
        ROLES[to].camp === 'solo' ||
        to === 'infect'
      )
        continue;
      if ((c[to] && to !== 'wolf' && to !== 'villager') || (c.actor && reserved.includes(to))) continue;
      const next = { ...c, [from]: c[from]! - 1, [to]: (c[to] ?? 0) + 1 };
      if (next.actor && spareRoles(next, n).length < 3) continue;
      const b = assessBalance(next, n, v);
      if (
        !b.complete ||
        b.wolves > Math.ceil(n / 3) ||
        (b.verdict !== 'balanced' && Math.sign(b.index) !== Math.sign(current.index))
      )
        continue;
      // Prefer keeping the narrator's chosen powers if a simple villager swap suffices.
      const value =
        Math.abs(b.index) +
        (to === 'villager' || to === 'wolf' ? 0 : 0.05) +
        (from !== 'villager' && c.villager && b.verdict === 'balanced' && to === 'wolf' ? 0.31 : 0);
      if (value < cost) {
        best = { from, to, counts: next, balance: b };
        cost = value;
      }
    }
  }
  return best;
}
