// Affiche la boutique. Cette page utilise les fonctions de panier.js et de promo.js.
const $ = (id) => document.getElementById(id);
const francs = (n) => (Number.isFinite(n) ? `${n.toLocaleString("fr-FR")} F` : "erreur");

const articles = [
  { id: "wax", nom: "Tissu wax, 6 yards", prix: 9000, quantite: 1, couleur: "#d97706" },
  { id: "bazin", nom: "Bazin brodé, 5 mètres", prix: 16000, quantite: 0, couleur: "#1c1c1e" },
  { id: "foulard", nom: "Foulard en coton", prix: 3000, quantite: 0, couleur: "#b45309" },
];

// Le panier reste rempli quand la page se recharge.
const MEMOIRE = "teranga-panier";
const garde = JSON.parse(sessionStorage.getItem(MEMOIRE) ?? "null");
if (garde) {
  for (const article of articles) article.quantite = garde.quantites[article.id] ?? article.quantite;
  $("zone").value = garde.zone;
  $("code").value = garde.code;
}

function panne(erreur) {
  $("panne").textContent = `La boutique est en panne : ${erreur.message}`;
  $("panne").hidden = false;
}

try {
  const [{ REGLAGES }, { sousTotal, fraisLivraison }, { reduction }] = await Promise.all([import("./reglages.js"), import("./panier.js"), import("./promo.js")]);

  const calculer = () => {
    $("panne").hidden = true;
    const quantites = Object.fromEntries(articles.map(({ id, quantite }) => [id, quantite]));
    sessionStorage.setItem(MEMOIRE, JSON.stringify({ quantites, zone: $("zone").value, code: $("code").value }));
    for (const { id, quantite } of articles) $(`q-${id}`).textContent = quantite;
    try {
      const total = sousTotal(articles.filter(({ quantite }) => quantite > 0));
      const moins = $("code").value ? reduction(total, $("code").value) : 0;
      const livraison = fraisLivraison(total, $("zone").value);
      $("sous-total").textContent = francs(total);
      $("reduction").textContent = moins ? `- ${francs(moins)}` : francs(moins);
      $("livraison").textContent = livraison === 0 ? "Offerte" : francs(livraison);
      $("total").textContent = francs(total - moins + livraison);
    } catch (erreur) {
      panne(erreur);
    }
  };

  $("nom").textContent = REGLAGES.nom;
  if (REGLAGES.retrait) {
    $("retrait").textContent = `Retrait gratuit : ${REGLAGES.retrait}`;
    $("retrait").hidden = false;
  }

  for (const article of articles) {
    const ligne = document.createElement("li");
    ligne.innerHTML = `<span class="tissu"></span><span class="nom"></span><span class="prix"></span>
      <span class="quantite"><button type="button">−</button><output id="q-${article.id}"></output><button type="button">+</button></span>`;
    ligne.querySelector(".tissu").style.background = article.couleur;
    ligne.querySelector(".nom").textContent = article.nom;
    ligne.querySelector(".prix").textContent = francs(article.prix);
    const [moins, plus] = ligne.querySelectorAll("button");
    moins.setAttribute("aria-label", `Retirer : ${article.nom}`);
    plus.setAttribute("aria-label", `Ajouter : ${article.nom}`);
    moins.onclick = () => { article.quantite = Math.max(0, article.quantite - 1); calculer(); };
    plus.onclick = () => { article.quantite += 1; calculer(); };
    $("articles").append(ligne);
  }
  $("zone").onchange = calculer;
  $("code").oninput = calculer;
  calculer();
} catch (erreur) {
  panne(erreur);
}
