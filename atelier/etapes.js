// Les huit étapes de la mission. `verifier` reçoit l'outil `o` : o.controle(titre, fonction).
import { AWA, BRANCHE, branche, enConflit, existe, contient, fusionEnCours, git, missionFusionnee, surGitHub, travailAwaFusionne } from "./depot.js";

const MOUSSA = { nom: "Moussa", role: "Chef de projet" };
const FATOU = { nom: "Fatou", role: "Gérante de la boutique" };
const COLLEGUE = { nom: "Awa", role: "Développeuse" };

const f = (n) => (typeof n === "number" && Number.isFinite(n) ? `${n.toLocaleString("fr-FR").replace(/\s/g, " ")} F` : String(n));
const article = (prix, quantite, nom = "Tissu") => ({ nom, prix, quantite });
/** Compare deux montants et explique la différence. */
const montant = (recu, attendu, cas) => {
  if (recu !== attendu) throw new Error(`${cas} : attendu ${f(attendu)}, reçu ${f(recu)}.`);
};
const exiger = (vrai, message) => {
  if (!vrai) throw new Error(message);
};

const VAGUES = /^(update|maj|modif\w*|test|fix|corrections?|wip|commit|ok|changes?|changements?)\W*$/i;
/** Les messages des commits de l'élève qui touchent un fichier. */
const commits = (fichier) =>
  (git(["log", "--no-merges", "--min-parents=1", "--format=%ae%x09%s", "HEAD", "--", fichier]) ?? "")
    .split("\n")
    .filter((ligne) => ligne && !ligne.startsWith(AWA.email))
    .map((ligne) => ligne.split("\t").slice(1).join("\t"));
const enregistre = (o, fichier, exemple) =>
  o.controle(`${fichier} est enregistré dans un commit, avec un message clair`, () => {
    const messages = commits(fichier);
    exiger(messages.length, `Aucun commit ne contient encore votre changement de ${fichier}.`);
    exiger(
      messages.some((m) => m.length >= 12 && !VAGUES.test(m)),
      `Le message « ${messages[0]} » ne dit pas ce qui change. Essayez : git commit --amend -m "${exemple}"`,
    );
  });

export const ETAPES = [
  {
    id: "branche",
    titre: "Prendre le ticket",
    competence: "Créer une branche Git",
    qui: MOUSSA,
    message: [
      "Bienvenue dans l'équipe ! Une cliente a payé trop peu ce matin : le panier se trompe. Je vous confie ce ticket.",
      "Ici, personne ne travaille directement sur `main`, la version que voient les clients. Créez d'abord votre branche.",
    ],
    taches: ["Dans le panneau Terminal, cliquez sur `bash`. S'il n'y est pas, ouvrez un second terminal avec le bouton +.", "Tapez la commande, puis Entrée."],
    commande: `git switch -c ${BRANCHE}`,
    aide: [
      "Une branche est votre copie de travail. Les clients ne voient rien tant qu'elle n'est pas fusionnée.",
      `Vous avez choisi un autre nom ? Renommez la branche : git branch -m ${BRANCHE}`,
    ],
    verifier: (o) =>
      o.controle(`Vous êtes sur la branche ${BRANCHE}`, () => {
        const ici = branche();
        exiger(ici === BRANCHE || missionFusionnee(), ici ? `Vous êtes sur « ${ici} ».` : "Git ne trouve pas de branche ici.");
      }),
  },
  {
    id: "quantite",
    titre: "Corriger le total",
    competence: "Reproduire et corriger un bug",
    qui: FATOU,
    message: [
      "Bonjour, une cliente a pris 3 tissus wax à 9 000 F, et le site n'en a compté qu'un seul. J'ai perdu 18 000 F !",
      "Essayez dans la boutique : mettez 3 tissus wax et regardez le total.",
    ],
    taches: ["Reproduisez l'erreur dans la boutique.", "Trouvez la ligne fautive dans la fonction `sousTotal`.", "Corrigez, puis enregistrez avec Ctrl + S."],
    fichier: "boutique/panier.js",
    aide: ["Regardez ce que la boucle ajoute au total pour chaque article. Que manque-t-il ?", "Un article a un `prix` et une `quantite`. Pour 3 tissus à 9 000 F, il faut multiplier."],
    async verifier(o) {
      const { sousTotal } = await o.importer("boutique/panier.js");
      o.controle("Un article en un exemplaire", () => montant(sousTotal([article(9000, 1)]), 9000, "1 tissu à 9 000 F"));
      o.controle("Un article en trois exemplaires", () => montant(sousTotal([article(9000, 3)]), 27000, "3 tissus à 9 000 F"));
      o.controle("Plusieurs articles différents", () => montant(sousTotal([article(9000, 2), article(3000, 4)]), 30000, "2 tissus à 9 000 F et 4 foulards à 3 000 F"));
      o.controle("Un panier vide", () => montant(sousTotal([]), 0, "Aucun article"));
    },
  },
  {
    id: "commit",
    titre: "Enregistrer son travail",
    competence: "Écrire un commit clair",
    qui: COLLEGUE,
    message: [
      "Bravo pour la correction ! Enregistrez-la dans Git avant de continuer.",
      "Écrivez un message qui dit ce qui change. Dans six mois, c'est lui qui nous expliquera pourquoi cette ligne existe.",
    ],
    taches: ["Ajoutez le fichier, puis créez le commit."],
    commande: 'git add boutique/panier.js\ngit commit -m "Compte la quantité dans le total du panier"',
    aide: [
      "`git add` choisit les fichiers, `git commit` les enregistre avec un message.",
      'Git demande qui vous êtes ? Tapez git config user.name "Votre nom", puis git config user.email "votre@adresse", et recommencez.',
    ],
    verifier: (o) => enregistre(o, "boutique/panier.js", "Compte la quantité dans le total du panier"),
  },
  {
    id: "livraison",
    titre: "Respecter la règle exacte",
    competence: "Traiter les cas limites",
    qui: FATOU,
    message: [
      "Sur mes affiches, j'ai écrit : « Livraison offerte dès 25 000 F ». Une cliente à 25 000 F tout juste a payé la livraison. Elle n'est pas contente.",
      "Et quand le panier est vide, le site demande quand même 1 500 F de livraison !",
    ],
    taches: ["Corrigez la fonction `fraisLivraison` pour ces deux cas.", "Gardez les prix dans `reglages.js` : Fatou les change souvent."],
    fichier: "boutique/panier.js",
    aide: ["« Dès 25 000 F » veut dire que 25 000 F compte aussi. Quel signe faut-il ?", "Pour le panier vide, ajoutez une première condition : si le total vaut 0, la livraison vaut 0."],
    async verifier(o) {
      const { fraisLivraison } = await o.importer("boutique/panier.js");
      o.controle("Juste en dessous du seuil", () => montant(fraisLivraison(24999), 1500, "Panier de 24 999 F"));
      o.controle("Exactement au seuil", () => montant(fraisLivraison(25000), 0, "Panier de 25 000 F"));
      o.controle("Au-dessus du seuil", () => montant(fraisLivraison(40000), 0, "Panier de 40 000 F"));
      o.controle("Panier vide", () => montant(fraisLivraison(0), 0, "Panier vide"));
    },
  },
  {
    id: "relecture",
    titre: "Relire le code d'une IA",
    competence: "Relire et corriger du code écrit par une IA",
    qui: COLLEGUE,
    message: [
      "Un assistant IA a écrit `promo.js` en dix secondes. Le code a l'air propre, et le code BIENVENUE marche.",
      "Je n'ai pas confiance. Essayez de le casser : un code inconnu, un tout petit panier, un nombre qui ne tombe pas juste.",
    ],
    taches: ["Cherchez les erreurs dans la boutique avant de regarder les contrôles.", "Corrigez `reduction` pour que tous les cas passent."],
    fichier: "boutique/promo.js",
    aide: [
      "Un code inconnu donne `undefined`. Il faut alors une réduction de 0.",
      "`Math.min` empêche la réduction de dépasser le total. `Math.round` donne un nombre entier de francs.",
      "Le code peut manquer complètement : (code ?? \"\") remplace une valeur absente par un texte vide.",
    ],
    async verifier(o) {
      const { reduction } = await o.importer("boutique/promo.js");
      o.controle("Les deux codes marchent toujours", () => {
        montant(reduction(10000, "BIENVENUE"), 2000, "BIENVENUE sur 10 000 F");
        montant(reduction(10000, " teranga15 "), 1500, "teranga15 sur 10 000 F");
      });
      o.controle("Un code inconnu ne retire rien", () => montant(reduction(10000, "GRATUIT"), 0, "GRATUIT sur 10 000 F"));
      o.controle("Un code absent ne casse pas le site", () => {
        montant(reduction(10000, ""), 0, "Code vide");
        montant(reduction(10000, undefined), 0, "Code absent");
      });
      o.controle("La réduction ne dépasse jamais le total", () => montant(reduction(1500, "BIENVENUE"), 1500, "BIENVENUE sur 1 500 F"));
      o.controle("Le montant est un nombre entier de francs", () => montant(reduction(9990, "TERANGA15"), 1499, "TERANGA15 sur 9 990 F, soit 1 498,5 F arrondis"));
    },
  },
  {
    id: "changement",
    titre: "Le client change d'avis",
    competence: "Faire évoluer un code sans le casser",
    qui: MOUSSA,
    message: [
      "Fatou vient d'appeler : elle livre maintenant dans tout le pays. 1 500 F à Dakar, 3 000 F dans les autres régions.",
      "La livraison reste offerte dès 25 000 F, mais à Dakar seulement.",
    ],
    taches: [
      "Dans `reglages.js`, remplacez la ligne `livraison: 1500,` par `livraison: { dakar: 1500, regions: 3000 },`.",
      "Dans `panier.js`, donnez un deuxième paramètre à la fonction : `fraisLivraison(total, zone = \"dakar\")`.",
      "Enregistrez les trois fichiers changés dans un commit.",
    ],
    fichier: "boutique/reglages.js",
    commande: 'git add boutique\ngit commit -m "Ajoute la livraison dans les régions"',
    aide: ["Le prix d'une zone se lit avec des crochets : REGLAGES.livraison[zone].", "La livraison offerte a maintenant deux conditions : le total et la zone. Reliez-les avec &&."],
    async verifier(o) {
      const { REGLAGES } = await o.importer("boutique/reglages.js");
      const { fraisLivraison } = await o.importer("boutique/panier.js");
      o.controle("Les deux prix sont dans reglages.js", () => {
        exiger(REGLAGES.livraison && typeof REGLAGES.livraison === "object", "`livraison` doit contenir deux prix : dakar et regions.");
        montant(REGLAGES.livraison.dakar, 1500, "livraison.dakar");
        montant(REGLAGES.livraison.regions, 3000, "livraison.regions");
      });
      o.controle("Dakar garde ses règles", () => {
        montant(fraisLivraison(10000, "dakar"), 1500, "10 000 F à Dakar");
        montant(fraisLivraison(25000, "dakar"), 0, "25 000 F à Dakar");
      });
      o.controle("Les régions paient toujours la livraison", () => {
        montant(fraisLivraison(10000, "regions"), 3000, "10 000 F en région");
        montant(fraisLivraison(40000, "regions"), 3000, "40 000 F en région");
      });
      o.controle("Un panier vide ne paie rien", () => montant(fraisLivraison(0, "regions"), 0, "Panier vide en région"));
      enregistre(o, "boutique/reglages.js", "Ajoute la livraison dans les régions");
      enregistre(o, "boutique/promo.js", "Corrige les cas oubliés des codes promo");
    },
  },
  {
    id: "conflit",
    titre: "Régler un conflit",
    competence: "Résoudre un conflit de fusion",
    qui: COLLEGUE,
    message: [
      "Pendant ce temps, j'ai ajouté le retrait gratuit au marché. J'ai travaillé au même endroit que vous dans `reglages.js`.",
      "Prenez ma branche. Git va s'arrêter sur un conflit : c'est normal, il attend votre décision.",
    ],
    taches: [
      `Lancez la fusion de ma branche, ${AWA.branche}.`,
      "Dans `reglages.js`, gardez vos deux prix **et** ma ligne `retrait`. Effacez les trois lignes de marques.",
      "Enregistrez le fichier, puis terminez la fusion.",
    ],
    fichier: "boutique/reglages.js",
    commande: `git merge ${AWA.branche}\n\n# Après avoir corrigé et enregistré le fichier :\ngit add boutique/reglages.js\ngit commit -m "Fusionne le retrait au marché"`,
    aide: [
      "Entre <<<<<<< et ======= : votre version. Entre ======= et >>>>>>> : celle d'Awa.",
      "Ne gardez qu'une seule ligne `livraison`, la vôtre, puis la ligne `retrait` d'Awa en dessous.",
      "Vous êtes perdu ? git merge --abort revient à l'état d'avant.",
    ],
    async verifier(o) {
      o.controle("La branche d'Awa est arrivée chez vous", () => exiger(travailAwaFusionne() || fusionEnCours(), "La fusion n'est pas encore lancée."));
      const marques = o.controle("Il ne reste aucune marque de conflit", () => exiger(!enConflit(), "Il reste des lignes <<<<<<<, ======= ou >>>>>>> dans un fichier."));
      if (marques) {
        const { REGLAGES } = await o.importer("boutique/reglages.js");
        o.controle("Votre travail est toujours là", () => exiger(REGLAGES.livraison?.dakar === 1500 && REGLAGES.livraison?.regions === 3000, "Vos deux prix de livraison ont disparu."));
        o.controle("Le travail d'Awa est toujours là", () => exiger(String(REGLAGES.retrait ?? "").includes("Sandaga"), "La ligne `retrait` d'Awa manque."));
      }
      o.controle("La fusion est terminée par un commit", () => exiger(travailAwaFusionne() && !fusionEnCours(), "Il manque git add, puis git commit."));
    },
  },
  {
    id: "envoi",
    titre: "Livrer",
    competence: "Livrer son travail sur GitHub",
    qui: MOUSSA,
    message: ["Tout est corrigé et vous avez même intégré le travail d'Awa. Il ne reste qu'à l'envoyer sur GitHub.", "Là-bas, toutes les vérifications seront refaites sur une machine neuve. C'est ce que font les entreprises avant chaque mise en ligne."],
    taches: ["Envoyez votre branche."],
    commande: `git push -u origin ${BRANCHE}`,
    aide: [
      "Il reste un fichier non enregistré ? git status le montre. Faites un commit, puis envoyez.",
      "GitHub refuse ? Vérifiez que vous travaillez bien dans votre copie du projet, pas dans l'original.",
    ],
    verifier(o) {
      o.controle("Tout est enregistré dans un commit", () => {
        const reste = git(["status", "--porcelain", "--", "boutique"]);
        exiger(!reste, `Pas encore enregistré : ${(reste ?? "").split("\n").map((l) => l.trim().split(/\s+/).pop()).join(", ")}.`);
      });
      o.controle("Votre branche est sur GitHub, à jour", () => {
        if (surGitHub || missionFusionnee()) return;
        exiger(existe(`origin/${BRANCHE}`), "La branche n'a pas encore été envoyée.");
        exiger(contient(`origin/${BRANCHE}`, "HEAD"), "Vos derniers commits ne sont pas encore envoyés.");
      });
    },
  },
];
