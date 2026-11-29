/* =====================================================================
   NOTRE CONTRAT — fichier de configuration
   C'est le seul fichier à modifier pour changer les thèmes ou les propositions.
   - « id » : identifiant technique (minuscules, sans espace). Ne le change pas
     après avoir commencé, sinon les idées et règles déjà écrites ne s'afficheront plus.
   - « titre » : le titre affiché, et celui de l'article dans le contrat.
   - « propositions » : les idées qu'on peut toucher sur le téléphone pour les ajouter.
   ===================================================================== */
window.CONTRAT = {
  api: 'https://n8n.srv1593357.hstgr.cloud/webhook/contrat-',
  couple: 'Rémi & Célia',
  depuis: 'Ensemble depuis le 16 septembre 2023',
  personnes: { remi: 'Rémi', celia: 'Célia' },

  themes: [
    {
      id: 'argent',
      titre: "L'argent et les dépenses",
      propositions: [
        'Une cagnotte commune pour les dépenses du foyer, remplie chaque mois (moitié-moitié, ou selon les revenus).',
        'Toute dépense commune au-dessus d’un montant fixé ensemble se décide à deux.',
        'Un point budget de 15 minutes, ensemble, une fois par mois.',
        'Chacun garde une somme à soi, dont il n’a pas à rendre compte.'
      ]
    },
    {
      id: 'maison',
      titre: 'Les tâches de la maison',
      propositions: [
        'Les tâches réparties selon les goûts et le temps de chacun.',
        'Pendant une garde, celui qui est au repos en fait plus, et on rééquilibre ensuite.',
        'Celui qui cuisine ne fait pas la vaisselle.',
        'Un rangement express ensemble le dimanche.'
      ]
    },
    {
      id: 'temps',
      titre: 'Le temps à deux et le temps pour soi',
      propositions: [
        'Une soirée à deux par semaine, sans téléphone.',
        'Un week-end rien qu’à deux chaque trimestre.',
        'Chacun a du temps seul ou avec ses amis, sans avoir à se justifier.',
        'On fête notre date chaque 16 septembre.'
      ]
    },
    {
      id: 'gardes',
      titre: 'Les gardes et le travail',
      propositions: [
        'Le planning du mois est partagé dès qu’il tombe.',
        'Pas de travail perso (EventLyx, ordi) pendant le temps à deux.',
        'Le lendemain de garde, on se laisse le temps de récupérer.',
        'Un message court pendant la garde pour dire que tout va bien.'
      ]
    },
    {
      id: 'parler',
      titre: 'Se parler, se disputer',
      propositions: [
        'Quand l’un est submergé, on fait une pause d’au moins 20 minutes, puis on reprend.',
        'On commence en douceur : « je ressens… » plutôt que « tu fais toujours… ».',
        'Pas de dispute par message : on en parle en face.',
        'Un petit point « comment ça va entre nous » chaque semaine.'
      ]
    },
    {
      id: 'famille',
      titre: 'La famille et les amis',
      propositions: [
        'On ne dit pas oui à une invitation sans en avoir parlé à deux.',
        'On équilibre les week-ends entre nos deux familles.',
        'Chacun voit aussi ses amis seul.',
        'Ce qui se passe entre nous reste entre nous.'
      ]
    },
    {
      id: 'projets',
      titre: 'Nos projets',
      propositions: [
        'On écrit ensemble nos 3 projets de l’année.',
        'Les gros choix (appart, voyage, gros achat) se décident à deux.',
        'Un voyage par an, choisi ensemble.',
        'Un créneau fixe par semaine pour l’appartement.'
      ]
    },
    {
      id: 'ecrans',
      titre: 'Les téléphones et les écrans',
      propositions: [
        'Pas de téléphone à table.',
        'Pas d’écran dans la chambre après une heure fixée ensemble.',
        'Quand l’autre parle, on lâche l’écran.',
        'Pas de réseaux sociaux en rentrant le soir.'
      ]
    }
  ],

  /* Article 9, toujours présent à la fin du contrat. */
  article9: {
    titre: 'Faire vivre ce contrat',
    regles: [
      'Nous relisons ce contrat ensemble une fois par mois.',
      'Une règle ne change que si nous sommes d’accord tous les deux.',
      'Chaque changement crée une nouvelle version datée de ce contrat.'
    ]
  }
};
