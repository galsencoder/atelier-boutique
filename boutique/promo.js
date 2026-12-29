// Écrit par un assistant IA. Personne ne l'a encore relu.

const CODES = { BIENVENUE: 2000, TERANGA15: 15 };

/** Le montant à retirer pour un code promo : 2 000 F avec BIENVENUE, 15 % avec TERANGA15. */
export function reduction(total, code) {
  const valeur = CODES[code.trim().toUpperCase()];
  if (valeur < 100) return (total * valeur) / 100;
  return valeur;
}
