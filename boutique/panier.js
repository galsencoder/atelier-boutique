import { REGLAGES } from "./reglages.js";

/** Le total des articles, sans la livraison. Un article : { nom, prix, quantite }. */
export function sousTotal(articles) {
  let total = 0;
  for (const article of articles) {
    total += article.prix;
  }
  return total;
}

/** Le prix de la livraison, selon le total des articles. */
export function fraisLivraison(total) {
  if (total > REGLAGES.livraisonOfferteDes) return 0;
  return REGLAGES.livraison;
}
