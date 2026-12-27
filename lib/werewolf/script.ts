import type { RoleId } from './roles';

/** What the narrator says aloud when calling a role at night, then when sending it back to sleep. */
export type Line = { wake: string; ask: string; sleep: string };

export const nightScript: Partial<Record<RoleId, Line>> = {
  thief: {
    wake: 'Voleur, réveille-toi.',
    ask: 'Montre-moi le joueur dont tu veux prendre la carte, ou fais non de la tête.',
    sleep: 'Voleur, rendors-toi.',
  },
  actor: {
    wake: 'Comédien, réveille-toi.',
    ask: 'Voici les rôles qu’il te reste. Montre-moi celui que tu joues cette nuit.',
    sleep: 'Garde les yeux fermés : je t’appellerai avec ton rôle.',
  },
  cupid: {
    wake: 'Cupidon, réveille-toi.',
    ask: 'Désigne les deux joueurs qui tomberont amoureux.',
    sleep:
      'Cupidon, rendors-toi. Je touche les amoureux : ouvrez les yeux, reconnaissez-vous, puis rendormez-vous.',
  },
  wild: {
    wake: 'Enfant Sauvage, réveille-toi.',
    ask: 'Désigne ton modèle.',
    sleep: 'Enfant Sauvage, rendors-toi.',
  },
  sisters: {
    wake: 'Les Deux Sœurs, réveillez-vous.',
    ask: 'Regardez-vous et reconnaissez-vous.',
    sleep: 'Les Sœurs, rendormez-vous.',
  },
  protector: {
    wake: 'Salvateur, réveille-toi.',
    ask: 'Qui veux-tu protéger cette nuit ?',
    sleep: 'Salvateur, rendors-toi.',
  },
  seer: {
    wake: 'Voyante, réveille-toi.',
    ask: 'Désigne le joueur dont tu veux connaître le rôle.',
    sleep: 'Voyante, rendors-toi.',
  },
  monkey: {
    wake: 'Singe Savant, réveille-toi.',
    ask: 'Veux-tu espionner cette nuit ? Montre-moi un joueur, ou fais non de la tête.',
    sleep: 'Singe Savant, rendors-toi.',
  },
  fox: {
    wake: 'Renard, réveille-toi.',
    ask: 'Désigne un joueur : je te dirai si un Loup se cache parmi lui et ses voisins.',
    sleep: 'Renard, rendors-toi.',
  },
  wolf: {
    wake: 'Loups-Garous, réveillez-vous.',
    ask: 'Mettez-vous d’accord en silence et désignez votre victime.',
    sleep: 'Loups-Garous, rendormez-vous.',
  },
  infect: {
    wake: 'Infect Père des Loups, reste éveillé.',
    ask: 'Veux-tu infecter la victime plutôt que la dévorer ?',
    sleep: 'Infect Père, rendors-toi.',
  },
  whitewolf: {
    wake: 'Loup Blanc, réveille-toi.',
    ask: 'Veux-tu dévorer un autre Loup cette nuit ?',
    sleep: 'Loup Blanc, rendors-toi.',
  },
  witch: {
    wake: 'Sorcière, réveille-toi.',
    ask: 'Voici la victime de cette nuit. Veux-tu la sauver ? Veux-tu empoisonner quelqu’un ?',
    sleep: 'Sorcière, rendors-toi.',
  },
  piper: {
    wake: 'Joueur de Flûte, réveille-toi.',
    ask: 'Désigne la personne que tu charmes cette nuit.',
    sleep:
      'Joueur de Flûte, rendors-toi. Je touche les charmés : reconnaissez-vous, puis rendormez-vous.',
  },
};

/** Spoken lines used by the narrator at the key moments of the day. */
export const dayScript = {
  sleep: 'La nuit tombe sur le village. Tout le monde ferme les yeux.',
  wake: 'Le jour se lève. Tout le village ouvre les yeux…',
  vote: 'Le village doit désigner un suspect. Débattez, puis votez en pointant votre choix.',
  judge: 'Le Juge a fait son signe : on revote immédiatement, sans débat !',
  servant: 'La Servante Dévouée se dévoile et prend la place du condamné.',
};
