import {DEMO_IMAGES, TREE_GALLERY} from '../config/adventConfig';
import {AdventProfile, DaySurprise} from '../types/advent';

function createDayRecord(
  items: Array<Omit<DaySurprise, 'hasContent'>>
): Record<number, DaySurprise> {
  const map: Record<number, DaySurprise> = {};
  for (let d = 1; d <= 24; d++) {
    const found = items.find((item) => item.day === d);
    if (found) {
      map[d] = {
        ...found,
        hasContent: Boolean(
          found.imageUrl || found.text || found.voucherText || found.miniGame
        ),
      };
    } else {
      map[d] = {day: d, hasContent: false};
    }
  }
  return map;
}

export function getDemoProfiles(): AdventProfile[] {
  return [
    {
      id: 'demo-lea',
      name: 'Léa',
      treeImageUrl: TREE_GALLERY[0],
      treeFallbackIndex: 0,
      isCustomDriveTree: false,
      loaded: true,
      days: createDayRecord([
        {
          day: 1,
          imageUrl: DEMO_IMAGES.cocoa,
          text: "Bienvenue dans ton mois de décembre, ma grande ! Ce soir, on inaugure la saison avec un grand chocolat chaud fumant à la cannelle et aux guimauves.",
        },
        {
          day: 2,
          text: "Petite devinette du matin : je tombe du ciel sans me faire mal, je suis blanche et silencieuse. Qui suis-je ? Regarde dans ta poche de manteau avant de partir !",
          miniGame: {
            type: 'riddle',
            title: 'Énigme d’hiver',
            riddleQuestion:
              'Je tombe du ciel sans me faire mal, je suis toute blanche et je fonds au soleil. Qui suis-je ?',
            riddleAnswer: 'NEIGE',
            hint: 'On en fait des bonshommes en hiver.',
          },
        },
        {
          day: 3,
          text: "Tu as déjà lu deux chapitres de ton roman d'hiver — ce soir, c'est lecture à la bougie sous le plaid écossais.",
          miniGame: {
            type: 'crossword',
            title: 'Mots fléchés de Noël',
            theme: 'noel',
          },
        },
        {
          day: 4,
          voucherText:
            "Bon pour une soirée cinéma à la maison : c'est toi qui choisis le film, avec pop-corn au caramel beurre salé à volonté.",
          miniGame: {
            type: 'memory',
            title: 'Memory de Noël',
            theme: 'noel',
          },
        },
        {
          day: 5,
          imageUrl: DEMO_IMAGES.lantern,
          text: "Si le brouillard s'installe ce soir, nous irons faire une petite promenade avec la lanterne au bout du chemin pour observer les premières étoiles.",
          miniGame: {
            type: 'sliding',
            title: 'Puzzle photo de la lanterne',
            gridSize: 3,
          },
        },
        {
          day: 6,
          imageUrl: DEMO_IMAGES.cookies,
          text: "Atelier sablés aux épices cet après-midi ! L'emporte-pièce en forme d'étoile t'attend sur le plan de travail.",
        },
        {
          day: 7,
          text: "Un joli marque-page en cuir doré est glissé dans ton cahier de dessin pour accompagner toutes tes histoires.",
        },
        {
          day: 8,
          voucherText:
            "Bon privilège : dispense exceptionnelle de rangement de table ce soir, remplacée par 20 minutes de musique ensemble.",
        },
        {
          day: 9,
          text: "Souvenir d'hiver : te rappelles-tu de la bataille de boules de neige de l'an dernier devant le vieux sapin ? On remet ça dès les premiers flocons !",
        },
        {
          day: 10,
          text: "Une playlist de chansons de Noël acoustiques a été préparée rien que pour tes devoirs du soir.",
        },
        {
          day: 11,
          voucherText:
            "Bon pour choisir le dessert de dimanche prochain — tarte aux pommes caramélisées ou fondant au chocolat noir !",
        },
        {
          day: 12,
          imageUrl: DEMO_IMAGES.cocoa,
          text: "Mi-parcours avant Noël ! Prends cinq minutes pour écrire trois petits vœux que tu aimerais voir se réaliser l'année prochaine.",
        },
        {
          day: 13,
          text: "Un carnet d'aquarelle miniature est caché derrière les livres du salon.",
        },
        {
          day: 14,
          text: "Ce samedi, on fabrique des couronnes de branches de sapin et d'oranges séchées pour parfumer toute la maison.",
        },
        {
          day: 15,
          voucherText:
            "Bon pour une session jeux de société en famille avec mise en jeu de la boîte de chocolats pralinés.",
        },
        {
          day: 16,
          imageUrl: DEMO_IMAGES.lantern,
          text: "Plus que huit dodos ! Ce soir on écoute un conte audio d'hiver les lumières tamisées.",
        },
        {
          day: 17,
          text: "Petit mot doux : ton sourire illumine la maison autant que toutes les guirlandes du sapin.",
        },
        {
          day: 18,
          imageUrl: DEMO_IMAGES.cookies,
          text: "Deuxième fournée de pain d'épices : cette fois, c'est toi la cheffe pâtissière qui gère le glaçage !",
        },
        {
          day: 19,
          voucherText:
            "Bon pour un réveil en douceur avec brioche tiède et jus d'orange pressé apportés au lit samedi matin.",
        },
        {
          day: 20,
          text: "Prépare tes crayons dorés : on écrit nos cartes de vœux pour Papi et Mamie ce soir.",
        },
        {
          day: 21,
          text: "Solstice d'hiver : la nuit la plus longue de l'année mérite deux bougies allumées à la fenêtre.",
        },
        {
          day: 22,
          text: "On vérifie les chaussettes près de la cheminée — il paraît que les lutins inspecteurs passent ce soir.",
        },
        {
          day: 23,
          imageUrl: DEMO_IMAGES.cocoa,
          text: "Veille du réveillon : préparation du grand sapin, playlist de fête et papillotes cachées dans les branches.",
        },
        {
          day: 24,
          imageUrl: DEMO_IMAGES.lantern,
          text: "Joyeux Réveillon Léa ! L'étoile au sommet du sapin est enfin allumée.",
          voucherText:
            "Grand Bon de Noël : une journée complète d'excursion en montagne ou au musée de ton choix pendant les vacances d'hiver !",
        },
      ]),
    },
    {
      id: 'demo-lucas',
      name: 'Lucas',
      treeImageUrl: TREE_GALLERY[1],
      treeFallbackIndex: 1,
      isCustomDriveTree: false,
      loaded: true,
      days: createDayRecord([
        {
          day: 1,
          imageUrl: DEMO_IMAGES.lantern,
          text: "C'est parti pour l'expédition de décembre, Lucas ! Une lanterne s'est allumée au pied de ton sapin pour guider tes 24 découvertes.",
        },
        {
          day: 2,
          text: "Mission secrète du jour : retrouve les 3 pommes de pin dorées cachées dans l'entrée.",
          miniGame: {
            type: 'wordsearch',
            title: 'Mots mêlés d’hiver',
            theme: 'hiver',
          },
        },
        {
          day: 3,
          voucherText:
            "Bon pour veiller une heure plus tard vendredi soir devant un documentaire ou un film d'aventure !",
          miniGame: {
            type: 'wordle',
            title: 'Mot mystère du jour',
            targetWord: 'LUTIN',
            hint: 'Petit assistant malicieux du Père Noël.',
          },
        },
        {
          day: 4,
          imageUrl: DEMO_IMAGES.cocoa,
          text: "Ravitaillement d'explorateur après l'école : chocolat chaud épais et tartine grillée.",
        },
        {
          day: 5,
          text: "Un défi logique t'attend aujourd'hui ! Sers-toi de ton sens de l'observation.",
          miniGame: {
            type: 'sudoku',
            title: 'Sudoku de l’Avent',
            difficulty: 'facile',
          },
        },
        {
          day: 6,
          imageUrl: DEMO_IMAGES.cookies,
          text: "Pause gourmande : goûter spécial étoiles à la cannelle tout juste sorties du four.",
        },
        {
          day: 7,
          text: "Défi construction : réalise la plus haute tour en bois sans qu'elle touche la table basse !",
        },
        {
          day: 8,
          voucherText:
            "Bon pour choisir le menu complet du dîner de ce soir (même si c'est pizza maison ou crêpes salées !).",
        },
        {
          day: 9,
          text: "Une petite boussole de randonnée est glissée sous ton oreiller pour nos prochaines balades en forêt.",
        },
        {
          day: 10,
          text: "Ce soir on observe la constellation d'Orion depuis le balcon si le ciel est dégagé.",
        },
        {
          day: 11,
          text: "Bravo pour ta persévérance cette semaine — un petit sachet de billes en verre givré est caché près de tes chaussures.",
        },
        {
          day: 12,
          imageUrl: DEMO_IMAGES.lantern,
          voucherText:
            "Bon pour une sortie à la patinoire en famille suivie d'une gaufre chaude au chocolat.",
        },
        {
          day: 13,
          text: "Énigme du lutin : multiplie le nombre de rennes par 2 et retire l'âge du sapin... indice dans le buffet du salon !",
        },
        {
          day: 14,
          text: "Tournoi de ping-pong ou de dames en famille cet après-midi !",
        },
        {
          day: 15,
          imageUrl: DEMO_IMAGES.cocoa,
          text: "Pause hivernale bien méritée au coin du feu avec un bouquin d'aventures polaires.",
        },
        {
          day: 16,
          voucherText:
            "Bon pour une partie de jeu vidéo ou de plateau en duo avec Papa/Maman sans limite de revanche.",
        },
        {
          day: 17,
          text: "Nouvelle mission : prépare une blague secrète à raconter demain au petit-déjeuner.",
        },
        {
          day: 18,
          text: "Une paire de chaussettes ultra-chaudes en laine mérinos t'attend pour affronter le grand froid.",
        },
        {
          day: 19,
          imageUrl: DEMO_IMAGES.cookies,
          text: "Atelier cuisine : on prépare ensemble des truffes au chocolat noir à offrir à toute la famille.",
        },
        {
          day: 20,
          text: "Plus que quatre jours : on accroche les dernières décorations en bois sculpté.",
        },
        {
          day: 21,
          voucherText:
            "Bon pour construire une cabane géante dans le salon avec tous les coussins et couvertures.",
        },
        {
          day: 22,
          text: "Soirée musique et devinettes de films de Noël autour d'une tisane aux agrumes.",
        },
        {
          day: 23,
          text: "Prépare une carotte pour les rennes et un petit verre de lait avant d'aller dormir !",
        },
        {
          day: 24,
          imageUrl: DEMO_IMAGES.lantern,
          text: "Joyeux Noël Lucas ! Merci pour ton énergie et ta curiosité tout au long de l'année.",
          voucherText:
            "Super Bon d'Aventurier : une grande sortie nocturne aux flambeaux ou en luge pendant les vacances !",
        },
      ]),
    },
    {
      id: 'demo-parents',
      name: 'Maman & Papa',
      treeImageUrl: TREE_GALLERY[2],
      treeFallbackIndex: 2,
      isCustomDriveTree: false,
      loaded: true,
      days: createDayRecord([
        {
          day: 1,
          imageUrl: DEMO_IMAGES.cocoa,
          text: "Un doux mois de décembre à savourer ensemble, une petite attention à la fois, loin du tumulte quotidien.",
        },
        {
          day: 2,
          text: "Prenez dix minutes ce soir, téléphones posés, pour écouter votre album de jazz d'hiver préféré.",
          miniGame: {
            type: 'quiz',
            title: 'Quiz de Noël en famille',
          },
        },
        {
          day: 3,
          voucherText:
            "Bon pour un petit-déjeuner au lit préparé par les enfants samedi matin (café brûlant et croissants tièdes inclus).",
        },
        {
          day: 4,
          text: "Un sachet de thé noir aux épices de Noël et écorces d'orange attend dans le placard du haut.",
          miniGame: {
            type: 'crossword',
            title: 'Mots fléchés Gourmands',
            theme: 'gourmandise',
          },
        },
        {
          day: 5,
          imageUrl: DEMO_IMAGES.lantern,
          text: "Balade nocturne en amoureux dans les rues illuminées dès que les enfants seront couchés.",
        },
        {
          day: 6,
          imageUrl: DEMO_IMAGES.cookies,
          text: "Dégustation clandestine de sablés à la cannelle réservée aux grands après 21h !",
        },
        {
          day: 7,
          voucherText:
            "Bon privilège : soirée « Zéro corvée » — la vaisselle et le rangement sont entièrement pris en charge.",
        },
        {
          day: 8,
          text: "Souvenir partagé : retrouvez la photo de notre tout premier sapin il y a quelques années et racontez l'anecdote aux enfants.",
        },
        {
          day: 9,
          text: "Une bougie parfumée au cèdre et au pin sylvestre est prête à être allumée ce soir.",
        },
        {
          day: 10,
          text: "Petit mot des enfants : « Merci de rendre chaque hiver aussi magique et chaleureux ! »",
        },
        {
          day: 11,
          voucherText:
            "Bon pour un dîner aux chandelles à la maison avec playlist acoustique et menu surprise.",
        },
        {
          day: 12,
          text: "Pause café tranquille de 20 minutes en milieu d'après-midi, garanti sans interruption.",
        },
        {
          day: 13,
          imageUrl: DEMO_IMAGES.cocoa,
          text: "Recette du week-end : vin chaud aux agrumes ou chocolat viennois épicé au coin du feu.",
        },
        {
          day: 14,
          text: "On note trois beaux souvenirs de cette année écoulée dans le carnet familial.",
        },
        {
          day: 15,
          voucherText:
            "Bon pour une grasse matinée royale dimanche matin : interdit de se lever avant 9h30 !",
        },
        {
          day: 16,
          text: "Derniers préparatifs sereins : ce soir, aucun paquet cadeau à emballer, juste du repos.",
        },
        {
          day: 17,
          imageUrl: DEMO_IMAGES.lantern,
          text: "Un grand merci pour toute votre patience et votre amour au quotidien.",
        },
        {
          day: 18,
          text: "Soirée dégustation de fromages d'hiver et noix fraîches devant un bon feu.",
        },
        {
          day: 19,
          voucherText:
            "Bon pour une séance de massage des épaules de 20 minutes après une longue journée.",
        },
        {
          day: 20,
          imageUrl: DEMO_IMAGES.cookies,
          text: "Les enfants ont préparé un petit spectacle secret ou une chanson rien que pour vous !",
        },
        {
          day: 21,
          text: "Premier soir d'hiver officiel : trinquez aux belles choses qui arrivent.",
        },
        {
          day: 22,
          text: "Plus que deux jours avant la magie du réveillon en famille.",
        },
        {
          day: 23,
          text: "Dernier soir calme avant le tourbillon des fêtes — profitez de la lueur du sapin.",
        },
        {
          day: 24,
          imageUrl: DEMO_IMAGES.lantern,
          text: "Joyeux Noël à tous les deux ! Que cette veillée soit remplie de rires et de douceur.",
          voucherText:
            "Bon d'Évasion : un week-end en amoureux au chalet ou au spa à planifier dès janvier !",
        },
      ]),
    },
  ];
}
