/* =====================================================================
 * nreines.js — Modélisation du problème des n reines en logique
 *              propositionnelle (s'appuie sur logique.js)
 * ---------------------------------------------------------------------
 * VARIABLES BOOLÉENNES
 *   Pour chaque case (i, j) de l'échiquier (ligne i, colonne j), on crée
 *   une variable x(i,j) :
 *       x(i,j) = Vrai  ⇔  il y a une reine sur la case (i, j)
 *   Il y a donc n × n variables. Dans le code, les indices commencent à 0,
 *   mais on les affiche à partir de 1 pour qu'ils soient lisibles.
 *   Chaque variable reçoit un numéro unique (exigé par le solveur SAT) :
 *       numéro de x(i,j) = i × n + j + 1      (1, 2, ..., n²)
 *
 * CONTRAINTES (toutes doivent être vraies en même temps → elles sont
 * reliées par ∧)
 *   - au plus une reine par ligne
 *   - au plus une reine par colonne
 *   - au plus une reine par diagonale descendante (↘ : i − j constant)
 *   - au plus une reine par diagonale ascendante  (↗ : i + j constant)
 *   - existence : exactement n reines
 * ===================================================================== */

"use strict";

/* Numéro unique de la variable x(i,j). */
function numeroVariable(n, i, j) {
  return i * n + j + 1;
}

/* Variable x(i,j) sous forme de formule (affichée avec des indices à partir de 1). */
function caseVariable(n, i, j) {
  return variable(numeroVariable(n, i, j), "x(" + (i + 1) + "," + (j + 1) + ")");
}

/* ---------- Les groupes de cases ----------
 * Un "groupe" est une liste de cases {i, j} dans laquelle il ne doit y avoir
 * qu'au plus une reine : une ligne, une colonne ou une diagonale.
 */
function groupesLignes(n) {
  var groupes = [];
  for (var i = 0; i < n; i++) {
    var ligne = [];
    for (var j = 0; j < n; j++) ligne.push({ i: i, j: j });
    groupes.push(ligne);
  }
  return groupes;
}

function groupesColonnes(n) {
  var groupes = [];
  for (var j = 0; j < n; j++) {
    var colonne = [];
    for (var i = 0; i < n; i++) colonne.push({ i: i, j: j });
    groupes.push(colonne);
  }
  return groupes;
}

/* Diagonales descendantes ↘ : toutes les cases d'une même diagonale ont la
 * même différence d = i − j, qui va de −(n−1) à n−1. */
function groupesDiagonalesDescendantes(n) {
  var groupes = [];
  for (var d = -(n - 1); d <= n - 1; d++) {
    var diag = [];
    for (var i = 0; i < n; i++) {
      var j = i - d;
      if (j >= 0 && j < n) diag.push({ i: i, j: j });
    }
    groupes.push(diag);
  }
  return groupes;
}

/* Diagonales ascendantes ↗ : même somme s = i + j, qui va de 0 à 2n−2. */
function groupesDiagonalesAscendantes(n) {
  var groupes = [];
  for (var s = 0; s <= 2 * n - 2; s++) {
    var diag = [];
    for (var i = 0; i < n; i++) {
      var j = s - i;
      if (j >= 0 && j < n) diag.push({ i: i, j: j });
    }
    groupes.push(diag);
  }
  return groupes;
}

/* ---------- « Au plus une reine » dans un groupe ----------
 * Phrase : « s'il y a une reine sur une case du groupe, alors il n'y a de
 * reine sur AUCUNE des autres cases du groupe ».
 * Formule, pour chaque case c du groupe (c1, ..., ck étant les autres cases) :
 *       c → ¬(c1 ∨ c2 ∨ ... ∨ ck)
 * et on relie ces implications par ∧.
 * Un groupe d'une seule case (coin de diagonale) ne donne aucune contrainte.
 */
function formuleAuPlusUne(n, groupe) {
  if (groupe.length < 2) return null;
  var implications = groupe.map(function (c) {
    var autres = groupe
      .filter(function (autre) { return autre !== c; })
      .map(function (autre) { return caseVariable(n, autre.i, autre.j); });
    return implique(caseVariable(n, c.i, c.j), non(ou(autres)));
  });
  return et(implications);
}

/* Applique « au plus une » à tous les groupes d'une même famille et relie le tout par ∧. */
function formuleFamille(n, groupes) {
  var formules = groupes
    .map(function (g) { return formuleAuPlusUne(n, g); })
    .filter(function (f) { return f !== null; });
  return et(formules);
}

/* ---------- Contrainte d'existence : exactement n reines ----------
 * « Au moins une reine sur chaque ligne » : pour chaque ligne i,
 *       x(i,1) ∨ x(i,2) ∨ ... ∨ x(i,n)
 * Pourquoi cela suffit-il pour avoir EXACTEMENT n reines ?
 *   - au moins une reine dans chacune des n lignes  ⇒  au moins n reines ;
 *   - au plus une reine par ligne (contrainte de ligne) ⇒ au plus n reines.
 *   Donc exactement n reines.
 */
function formuleExistence(n) {
  return et(groupesLignes(n).map(function (ligne) {
    return ou(ligne.map(function (c) { return caseVariable(n, c.i, c.j); }));
  }));
}

/* ---------- Construction du modèle complet ----------
 * Pour chaque contrainte, on garde la formule logique ET sa conversion CNF.
 * La CNF totale est la conjonction (∧) de toutes ces CNF : il suffit de
 * mettre toutes les clauses dans un même tableau.
 */
function construireModele(n) {
  var contraintes = [
    { nom: "Lignes (au plus une reine)",                 formule: formuleFamille(n, groupesLignes(n)) },
    { nom: "Colonnes (au plus une reine)",               formule: formuleFamille(n, groupesColonnes(n)) },
    { nom: "Diagonales descendantes ↘ (au plus une)",    formule: formuleFamille(n, groupesDiagonalesDescendantes(n)) },
    { nom: "Diagonales ascendantes ↗ (au plus une)",     formule: formuleFamille(n, groupesDiagonalesAscendantes(n)) },
    { nom: "Existence (une reine par ligne → n reines)", formule: formuleExistence(n) }
  ];

  var toutesLesClauses = [];
  contraintes.forEach(function (c) {
    c.clauses = convertirEnCNF(c.formule);
    toutesLesClauses = toutesLesClauses.concat(c.clauses);
  });

  return {
    n: n,
    nbVariables: n * n,
    contraintes: contraintes,
    clauses: toutesLesClauses
  };
}

/* ---------- Interprétation de la solution du solveur ----------
 * Le solveur renvoie une valeur (Vrai/Faux) pour chaque numéro de variable.
 * On retrouve la case de chaque variable vraie :
 *       numéro − 1 = i × n + j   ⇒   i = quotient par n, j = reste.
 */
function decoderSolution(n, modeleSat) {
  var reines = [];
  for (var numero = 1; numero <= n * n; numero++) {
    if (modeleSat[numero] === true) {
      reines.push({ i: Math.floor((numero - 1) / n), j: (numero - 1) % n });
    }
  }
  return reines;
}

/* ---------- Vérification indépendante ----------
 * On vérifie la solution SANS utiliser la logique : exactement n reines et
 * aucune paire de reines sur la même ligne, colonne ou diagonale.
 * Cela permet de s'assurer que la modélisation et le solveur sont corrects.
 */
function verifierSolution(n, reines) {
  if (reines.length !== n) return false;
  for (var a = 0; a < reines.length; a++) {
    for (var b = a + 1; b < reines.length; b++) {
      var p = reines[a], q = reines[b];
      if (p.i === q.i || p.j === q.j || p.i - p.j === q.i - q.j || p.i + p.j === q.i + q.j) {
        return false;
      }
    }
  }
  return true;
}

/* ---------- Comptage de toutes les solutions (validation) ----------
 * Après chaque solution trouvée, on ajoute une « clause de blocage » qui
 * l'interdit, puis on relance le solveur, jusqu'à ce que la CNF devienne
 * insatisfiable. Si la solution place des reines sur les cases a, b, c, ...
 * on veut : ¬(a ∧ b ∧ c ∧ ...), qui devient par De Morgan la clause
 *       ¬a ∨ ¬b ∨ ¬c ∨ ...
 * (toute autre solution diffère forcément sur au moins une de ces cases).
 * Cette fonction nécessite sat.js (fonction resoudreSAT).
 */
function compterSolutions(n) {
  var modele = construireModele(n);
  var clauses = modele.clauses.slice(); // copie : on ne modifie pas le modèle
  var nombre = 0;
  while (true) {
    var resultat = resoudreSAT(modele.nbVariables, clauses);
    if (!resultat.satisfiable) break;
    nombre++;
    var reines = decoderSolution(n, resultat.modele);
    clauses.push(reines.map(function (r) { return -numeroVariable(n, r.i, r.j); }));
  }
  return nombre;
}

/* Nombres de solutions connus (suite OEIS A000170), indice = n.
 * Sert uniquement à comparer avec le résultat de compterSolutions. */
var SOLUTIONS_CONNUES = [0, 1, 0, 0, 2, 10, 4, 40, 92, 352, 724];

/* ---------- Exemple pédagogique ----------
 * Renvoie les étapes de conversion pour UNE implication (celle de la case
 * (1,1) dans la contrainte de ligne), afin de les afficher à l'écran.
 */
function exempleConversion(n) {
  if (n < 2) return null;
  var groupe = groupesLignes(n)[0];
  var autres = groupe.slice(1).map(function (c) { return caseVariable(n, c.i, c.j); });
  var depart = implique(caseVariable(n, 0, 0), non(ou(autres)));
  var etape1 = eliminerImplications(depart);
  var etape2 = pousserNegations(etape1);
  var clauses = distribuer(etape2);
  var etape3 = et(clauses.map(function (c) { return ou(c); }));
  return {
    depart: formuleEnTexte(depart),
    etape1: formuleEnTexte(etape1),
    etape2: formuleEnTexte(etape2),
    etape3: formuleEnTexte(etape3)
  };
}
