# Notre contrat

Site pour écrire à deux, thème par thème, les règles de notre couple, puis imprimer le contrat en PDF.

- `config.js` : **le seul fichier à modifier** (thèmes, propositions, article 9).
- `index.html` : écran commun (ordi). `tel.html` : espace téléphone. `contrat.html` : contrat A4 à imprimer.
- `n8n/moteur.js` : logique serveur, collée dans le nœud « Logique » des 4 workflows n8n « Notre contrat – … ».

Aucune donnée n'est stockée ici : tout est dans la data table n8n `notre_contrat`, et l'accès se fait avec un jeton secret placé dans le lien (`#k=…`).
