function nomVariable(n, numero) {
  const { i, j } = position(n, numero);
  return "x(" + i + "," + j + ")";
}

// numéro de variable -> case (i, j)
function position(n, numero) {
  return { i: Math.ceil(numero / n), j: (numero - 1) % n + 1 };
}

// met ensemble les cases qui ont la même clé
function regrouper(n, cle) {
  const groupes = {};
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= n; j++) {
      const numero = (i - 1) * n + j;
      const c = cle(i, j);
      groupes[c] = groupes[c] || [];
      groupes[c].push(variable(numero, nomVariable(n, numero)));
    }
  }
  return Object.values(groupes);
}

// reine → ¬(les cases suivantes du groupe)
function auPlusUne(groupe) {
  const implications = groupe.slice(0, -1).map((reine, k) =>
    implique(reine, non(ou(groupe.slice(k + 1)))));
  return et(implications);
}

function construireContraintes(n) {
  const lignes = regrouper(n, (i, j) => i);
  const colonnes = regrouper(n, (i, j) => j);
  // i - j est constant sur une diagonale descendante, i + j sur une montante
  const diagonalesDescendantes = regrouper(n, (i, j) => i - j);
  const diagonalesMontantes = regrouper(n, (i, j) => i + j);

  return [
    { nom: "Ligne", formule: et(lignes.map(auPlusUne)) },
    { nom: "Colonne", formule: et(colonnes.map(auPlusUne)) },
    { nom: "Diagonale descendante", formule: et(diagonalesDescendantes.map(auPlusUne)) },
    { nom: "Diagonale montante", formule: et(diagonalesMontantes.map(auPlusUne)) },
    { nom: "Existence", formule: et(lignes.map(ou)) }
  ];
}

function decoder(n, modele) {
  return modele.filter(litteral => litteral > 0).map(numero => position(n, numero));
}

// vérification sans passer par la logique
function estValide(n, reines) {
  const cles = [r => r.i, r => r.j, r => r.i - r.j, r => r.i + r.j];
  return reines.length === n && cles.every(cle => new Set(reines.map(cle)).size === n);
}

// comme resoudreSAT mais on additionne les deux branches
function compterSolutions(clauses) {
  if (clauses.length === 0) return 1;
  if (clauses.some(clause => clause.length === 0)) return 0;

  const unitaire = clauses.find(clause => clause.length === 1);
  if (unitaire) return compterSolutions(simplifier(clauses, unitaire[0]));

  const litteral = choisirLitteral(clauses);
  return compterSolutions(simplifier(clauses, litteral))
    + compterSolutions(simplifier(clauses, -litteral));
}
