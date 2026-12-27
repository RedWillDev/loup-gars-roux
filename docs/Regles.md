# Loup-Garou

## Utilisation

Le narrateur crée une salle de 5 à 20 joueurs, partage le code public de six caractères et conserve son code secret de douze caractères. Il ne reçoit pas de carte. Les joueurs rejoignent avec des pseudos uniques. Le narrateur choisit la composition, confirme les places dans le sens des aiguilles d’une montre, puis distribue. Un toucher révèle immédiatement la carte pendant trois secondes ; son recachage enregistre automatiquement la découverte. La carte peut être revue autant de fois que nécessaire. L’aide reste ouverte indépendamment du recachage.

Les choix de nuit et les votes se font physiquement autour de la table. Seul le narrateur les saisit. Il peut revenir à un appel, consulter le journal, annuler la dernière action, corriger les statuts et choisir le moment des révélations. Les victoires détectées nécessitent son annonce. Rejouer conserve la salle et les places ; la prochaine distribution est nouvelle et secrète.

## Décisions de règles

Les 27 fiches du registre `lib/werewolf/roles.ts` précisent les limites et interactions. Les réglages sont accessibles avant la distribution.

- Joueur de Flûte : exactement une nouvelle personne charmée par nuit, jamais lui-même. Victoire si tous les autres survivants sont charmés.
- Sorcière : deux potions dans la même nuit autorisées par défaut ; option pour l’interdire. La potion de mort vise une autre personne que la victime de la meute.
- Salvateur : protection répétée interdite par défaut ; option pour l’autoriser.
- Ange : victoire au premier vote fatal. La victoire pendant la première nuit est optionnelle. S’il survit au premier vote, il devient Villageois.
- Deux Sœurs : reconnaissance la première nuit ; retrouvailles toutes les trois nuits en option.
- Loup Blanc : attaque collective chaque nuit et attaque supplémentaire contre un autre Loup les nuits paires. Doit être le dernier survivant.
- Infect Père : l’infection échoue face à une protection ou un sauvetage. Elle n’est consommée qu’en cas de réussite et conserve les pouvoirs de la cible.
- Ancien : résiste à la première attaque effective de la meute. Une potion de vie restaure sa résistance. Une mort par vote, poison ou tir retire les pouvoirs d’origine villageoise et tue l’Idiot déjà gracié.
- Chevalier : contamine le premier Loup vivant rencontré dans le sens des places, au moment de sa mort par la meute. Ce Loup meurt au réveil suivant.
- Idiot : gracié au premier vote fatal ; perd le droit de vote. Une seconde condamnation le tue.
- Bouc Émissaire : règle d’égalité activée par défaut ; désigne les votants du prochain vote, éventuellement personne.
- Le Voleur peut échanger sa carte avec un joueur vivant au premier appel de chaque nuit. Le joueur volé devient le Voleur de la nuit suivante.
- Les Loups gagnent après élimination de tous leurs adversaires, plutôt qu’à une simple égalité numérique. Les camps actuels, solitaires et amoureux de camps opposés sont pris en compte.

