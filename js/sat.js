function simplifier(clauses, litteral) {
  return clauses
    .filter(clause => !clause.includes(litteral))
    .map(clause => clause.filter(l => l !== -litteral));
}

function choisirLitteral(clauses) {
  const positives = clauses.filter(clause => clause[0] > 0);
  const candidates = positives.length > 0 ? positives : clauses;
  const plusCourte = candidates.reduce((a, b) => (b.length < a.length ? b : a));
  return plusCourte[0];
}

function resoudreSAT(clauses, modele = []) {
  if (clauses.length === 0) return modele;
  if (clauses.some(clause => clause.length === 0)) return null;

  const unitaire = clauses.find(clause => clause.length === 1);
  if (unitaire) {
    return resoudreSAT(simplifier(clauses, unitaire[0]), [...modele, unitaire[0]]);
  }

  const litteral = choisirLitteral(clauses);
  return resoudreSAT(simplifier(clauses, litteral), [...modele, litteral])
    || resoudreSAT(simplifier(clauses, -litteral), [...modele, -litteral]);
}
