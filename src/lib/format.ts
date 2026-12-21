const fcfa = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** Montant FCFA entier (STD-1) -> « 12 500 FCFA » avec espaces insécables. */
export function formatFcfa(amount: number): string {
  if (!Number.isInteger(amount)) {
    throw new Error(`Montant FCFA non entier : ${amount}`);
  }
  // Intl sépare les milliers par une espace fine insécable (U+202F) : on uniformise.
  return `${fcfa.format(amount).replace(/\s/g, "\u00a0")}\u00a0FCFA`;
}

/** Remise en % arrondie, ou null s'il n'y a pas de prix barré supérieur au prix. */
export function discountPercent(
  price: number,
  compareAt: number | null | undefined,
): number | null {
  if (!compareAt || compareAt <= price) return null;
  const pct = Math.round((1 - price / compareAt) * 100);
  // Une remise arrondie à 0 % n'est pas affichée.
  return pct > 0 ? pct : null;
}
