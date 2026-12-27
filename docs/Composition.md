# Préparer la partie

Depuis Rôles, ouvre Composition. Conseillée adapte les cartes à la taille du groupe. Classique se limite aux personnages familiers. Aléatoire propose un nouveau mélange ; Expert, disponible dès huit joueurs, privilégie les pouvoirs spéciaux. Relancer refait le tirage, Appliquer remplace les cartes et, s’il y a un Comédien, prépare sa réserve. La croix ferme l’aperçu sans rien changer. Tout vider demande confirmation.

La jauge compare les Loups à gauche et le Village à droite. Tant que le nombre de cartes ne correspond pas au nombre de joueurs, le curseur reste masqué. Touche la jauge pour consulter les explications et, si un échange utile est trouvé, le prévisualiser puis l’appliquer.

Le calcul dans lib/werewolf/roles.ts utilise des coefficients de jeu, ajustés notamment pour les enquêteurs, protections, ripostes, changements de camp et variantes de protection et de potions. Le Loup Blanc participe à la chasse, mais peut gagner seul. Les solitaires sont signalés séparément. La zone centrale est une indication théorique, sans mesure du taux de victoire réel. Les choix des joueurs, l’expérience de la table et les pouvoirs empruntés peuvent changer le rapport de force.

Pour lancer les tests après installation des dépendances : npm run test:werewolf.
