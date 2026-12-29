import { LOGO } from "./logo.js";

const $ = (id) => document.getElementById(id);
const OUI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5 9.500 18 20 6.500"/></svg>';
const NON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg>';

/** Crée un élément. Les textes passent par textContent : le code de l'élève ne peut rien injecter ici. */
function el(nom, options = {}, ...enfants) {
  const e = document.createElement(nom);
  const { html, ...reste } = options;
  Object.assign(e, reste);
  if (html) e.innerHTML = html;
  e.append(...enfants.filter(Boolean));
  return e;
}
/** `code` et **gras** dans les textes des étapes. Un montant ne se coupe pas en fin de ligne. */
const riche = (texte) =>
  texte.replace(/(\d) (?=\d{3}|F\b)/g, "$1\u00a0").replace(/ (?=[:!?»+])/g, "\u00a0").split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((m) => (m.startsWith("`") ? el("code", { textContent: m.slice(1, -1) }) : m.startsWith("**") ? el("strong", { textContent: m.slice(2, -2) }) : m));

$("logo").innerHTML = LOGO;
const etapes = await (await fetch("/etapes")).json();
let bilan = null;
let choisie = null; // étape relue par l'élève, sinon l'étape en cours
let plusLoin = null;
const indices = {};

function dessinerEtapes() {
  const vue = choisie ?? bilan.index;
  $("etapes").replaceChildren(
    ...etapes.map((etape, i) => {
      const faite = i < bilan.index;
      const bouton = el("button", { type: "button", title: etape.titre, disabled: i > bilan.index, onclick: () => { choisie = i === bilan.index ? null : i; dessiner(); } });
      bouton.innerHTML = faite ? OUI : String(i + 1);
      bouton.setAttribute("aria-label", `Étape ${i + 1}, ${etape.titre}${faite ? ", réussie" : ""}`);
      if (i === vue) bouton.setAttribute("aria-current", "step");
      return el("li", { className: faite ? "faite" : i === bilan.index ? "ici" : "" }, bouton);
    }),
  );
}

function blocCommande(texte) {
  const bouton = el("button", { type: "button", textContent: "Copier" });
  bouton.onclick = async () => {
    try {
      await navigator.clipboard.writeText(texte);
      bouton.textContent = "Copié";
    } catch {
      // L'aperçu de VS Code interdit cette façon de copier : on passe par la sélection.
      getSelection().selectAllChildren(bouton.previousSibling);
      bouton.textContent = document.execCommand("copy") ? "Copié" : "Ctrl + C";
    }
    setTimeout(() => { bouton.textContent = "Copier"; }, 2500);
  };
  return el("div", { className: "commande" }, el("pre", { textContent: texte }), bouton);
}

function dessinerMission(index) {
  const etape = etapes[index];
  const encours = index === bilan.index;
  const vus = indices[etape.id] ?? 0;
  const parties = [
    el("h1", { textContent: etape.titre }),
    el("div", { className: "message" },
      el("p", { className: "auteur" }, el("b", { textContent: etape.qui.nom }), el("span", { textContent: etape.qui.role })),
      ...etape.message.map((p) => el("p", {}, ...riche(p)))),
    el("h2", { textContent: "À faire" }),
    el("ol", { className: "taches" }, ...etape.taches.map((t) => el("li", {}, ...riche(t)))),
    etape.fichier && el("p", { className: "fichier" }, "Fichier à ouvrir : ", el("code", { textContent: etape.fichier })),
    etape.commande && blocCommande(etape.commande),
  ];
  if (encours) {
    parties.push(
      el("h2", { textContent: "Correction" }),
      el("ul", { className: "controles" }, ...bilan.controles.map(ligneControle)),
      bilan.console && el("h2", { textContent: "Affiché par votre code" }),
      bilan.console && el("pre", { textContent: bilan.console }),
    );
    if (vus) parties.push(el("ol", { className: "indices" }, ...etape.aide.slice(0, vus).map((t) => el("li", {}, ...riche(t)))));
    if (vus < etape.aide.length)
      parties.push(el("button", { type: "button", id: "indice", className: "action", textContent: vus ? "Un autre indice" : "Voir un indice", onclick: () => { indices[etape.id] = vus + 1; dessiner(); $("indice")?.focus(); } }));
  } else {
    parties.push(el("button", { type: "button", className: "action", textContent: "Revenir à l'étape en cours", onclick: () => { choisie = null; dessiner(); } }));
  }
  $("mission").replaceChildren(...parties.filter(Boolean));
}

function ligneControle({ titre, reussi, message }) {
  const ligne = el("li", { className: reussi ? "oui" : "non" });
  ligne.innerHTML = reussi ? OUI : NON;
  ligne.append(el("div", {}, el("b", { textContent: titre }), el("span", { className: "sr", textContent: reussi ? " : réussi" : " : à revoir" }), !reussi && el("small", { textContent: message })));
  return ligne;
}

function dessinerFin() {
  $("mission").replaceChildren(
    ...[
      el("h1", { textContent: "Mission réussie" }),
      el("div", { className: "message" },
        el("p", { className: "auteur" }, el("b", { textContent: "Moussa" }), el("span", { textContent: "Chef de projet" })),
        el("p", { textContent: "Le panier compte juste, la livraison suit les nouvelles règles et le travail d'Awa est intégré. Fatou vous remercie." }),
        el("p", { textContent: "Dernière habitude d'équipe : ouvrez une pull request. Expliquez en trois lignes le problème, votre solution et comment la vérifier." })),
      bilan.pull && el("a", { className: "action forte", href: bilan.pull, target: "_blank", rel: "noopener", textContent: "Ouvrir la pull request" }),
      bilan.actions && el("a", { className: "action", href: bilan.actions, target: "_blank", rel: "noopener", textContent: "Voir la correction sur GitHub" }),
      bilan.depot && el("h2", { textContent: "Garder votre réussite" }),
      bilan.depot && el("p", { textContent: "Quand la correction est verte sur GitHub, validez la mission dans votre espace Galsen Code. C'est facultatif et gratuit." }),
      bilan.depot && el("a", { className: "action", href: `https://espace.galsencode.com/ateliers?copie=${encodeURIComponent(bilan.depot)}`, target: "_blank", rel: "noopener", textContent: "Valider ma mission" }),
      el("h2", { textContent: "Ce que vous savez faire maintenant" }),
      el("ul", { className: "controles" }, ...etapes.map(({ competence }) => ligneControle({ titre: competence, reussi: true }))),
    ].filter(Boolean),
  );
}

function dessiner() {
  if (bilan.index === null) {
    // Le code bloque la correction elle-même : on garde l'étape affichée.
    bilan.index = plusLoin ?? 0;
  }
  if (choisie !== null && choisie > bilan.index) choisie = null;
  dessinerEtapes();
  if (choisie === null && bilan.fini) dessinerFin();
  else dessinerMission(choisie ?? bilan.index);
  const heure = new Date(bilan.le).toLocaleTimeString("fr-FR");
  $("etat").textContent = bilan.fini ? "Toutes les étapes sont réussies" : `Étape ${bilan.index + 1} sur ${etapes.length}, vérifiée à ${heure}`;
}

function annoncer(avant, apres) {
  let texte = "";
  if (avant !== null && apres > avant) texte = `Étape ${apres} réussie : ${etapes[apres - 1].titre.toLowerCase()}.`;
  else if (avant !== null && apres < avant) texte = `L'étape ${apres + 1} ne passe plus. Votre dernier changement a cassé quelque chose qui marchait.`;
  if (texte || apres !== avant) {
    $("annonce").textContent = texte;
    $("annonce").hidden = !texte;
  }
}

const suivi = new EventSource("/suivi");
suivi.onmessage = ({ data }) => {
  const avant = bilan?.index ?? null;
  bilan = JSON.parse(data);
  if (bilan.index !== null) {
    if (avant !== null && bilan.index !== avant) choisie = null;
    annoncer(avant, bilan.index);
    plusLoin = bilan.index;
  }
  dessiner();
  if (avant !== null && bilan.index > avant) for (const zone of [document.scrollingElement, document.querySelector("main")]) zone.scrollTop = 0;
  if (avant !== null) $("boutique").contentWindow.location.reload();
};
suivi.onerror = () => { $("etat").textContent = "L'atelier est arrêté. Relancez-le dans le terminal : npm start"; };

for (const bouton of $("onglets").querySelectorAll("button"))
  bouton.onclick = () => {
    $("cadre").dataset.vue = bouton.dataset.vue;
    for (const autre of $("onglets").querySelectorAll("button")) autre.setAttribute("aria-pressed", String(autre === bouton));
  };
