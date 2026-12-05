/* =====================================================================
 * sat.js — Solveur SAT basé sur l'algorithme DPLL
 *          (Davis–Putnam–Logemann–Loveland, 1962)
 * ---------------------------------------------------------------------
 * ENTRÉE : une formule en CNF au format "DIMACS" :
 *     - nbVariables : les variables sont numérotées de 1 à nbVariables ;
 *     - clauses : tableau de clauses, chaque clause est un tableau
 *       d'entiers : 5 signifie « x5 », -5 signifie « ¬x5 ».
 *       Exemple : [[1, -2], [2]]  représente  (x1 ∨ ¬x2) ∧ x2
 *
 * SORTIE : { satisfiable: true,  modele: [ , true, false, ...] }
 *          ou { satisfiable: false }
 *   modele[v] donne la valeur de vérité de la variable n° v.
 *
 * PRINCIPE (une CNF est vraie ⇔ CHAQUE clause a au moins un littéral vrai)
 *   1. Propagation unitaire : si, dans une clause, tous les littéraux sont
 *      faux sauf un seul encore inconnu, ce dernier est OBLIGATOIREMENT
 *      vrai (sinon la clause, une disjonction, serait fausse).
 *      Si tous les littéraux d'une clause sont faux : CONFLIT.
 *   2. Si rien n'est forcé, on fait un CHOIX : on donne une valeur à une
 *      variable inconnue, puis on recommence.
 *   3. Si ce choix mène à un conflit, on revient en arrière
 *      (« backtracking ») et on essaie la valeur opposée.
 *   4. Si toutes les clauses sont vraies : la formule est SATISFIABLE.
 *      Si les deux valeurs échouent pour le tout premier choix : elle est
 *      INSATISFIABLE (c'est une contradiction, au sens du cours).
 * ===================================================================== */

"use strict";

function resoudreSAT(nbVariables, clauses) {
  // valeur[v] : 0 = inconnue, 1 = vraie, -1 = fausse
  var valeur = new Int8Array(nbVariables + 1);
  // pile des variables affectées, dans l'ordre ; sert à revenir en arrière
  var pile = [];

  // occurrences[indice(lit)] = liste des clauses qui contiennent le littéral lit.
  // Ainsi, quand un littéral devient faux, on ne réexamine que les clauses concernées.
  var occurrences = [];
  for (var k = 0; k < 2 * nbVariables + 2; k++) occurrences.push([]);
  function indice(lit) {
    return lit > 0 ? 2 * lit : -2 * lit + 1;
  }
  clauses.forEach(function (clause, c) {
    clause.forEach(function (lit) { occurrences[indice(lit)].push(c); });
  });

  // Valeur d'un littéral : celle de sa variable, inversée si le littéral est négatif.
  function valeurLitteral(lit) {
    var v = valeur[Math.abs(lit)];
    return lit > 0 ? v : -v;
  }

  // Rend le littéral lit vrai.
  function affecter(lit) {
    valeur[Math.abs(lit)] = lit > 0 ? 1 : -1;
    pile.push(Math.abs(lit));
  }

  // Revient en arrière : efface toutes les affectations faites après "taille".
  function annulerJusqua(taille) {
    while (pile.length > taille) valeur[pile.pop()] = 0;
  }

  // Examine une clause. Renvoie false en cas de conflit (tous les littéraux
  // faux). Si un seul littéral est encore inconnu, il est forcé à vrai.
  function examinerClause(clause) {
    var inconnus = 0, dernierInconnu = 0;
    for (var k = 0; k < clause.length; k++) {
      var v = valeurLitteral(clause[k]);
      if (v === 1) return true;       // clause déjà vraie
      if (v === 0) { inconnus++; dernierInconnu = clause[k]; }
    }
    if (inconnus === 0) return false; // tous faux : conflit
    if (inconnus === 1) affecter(dernierInconnu); // clause unitaire
    return true;
  }

  // Propagation unitaire à partir de la position "debut" de la pile.
  // Pour chaque variable affectée, le littéral qui vient de devenir FAUX peut
  // rendre des clauses unitaires ou en conflit : on examine uniquement celles-là.
  function propager(debut) {
    for (var p = debut; p < pile.length; p++) {
      var v = pile[p];
      var litDevenuFaux = valeur[v] === 1 ? -v : v;
      var liste = occurrences[indice(litDevenuFaux)];
      for (var k = 0; k < liste.length; k++) {
        if (!examinerClause(clauses[liste[k]])) return false;
      }
    }
    return true;
  }

  // Choix de la prochaine variable (heuristique).
  // Remarque : une clause qui contient un littéral négatif inconnu ¬x devient
  // vraie si l'on met x à Faux. Les seules clauses « difficiles » sont donc
  // celles qui ont encore un littéral POSITIF inconnu. Parmi elles, on prend
  // celle qui a le moins de littéraux inconnus (la plus « urgente ») et on
  // renvoie son littéral positif.
  // Renvoie 0 s'il n'y en a aucune : il suffit alors de mettre toutes les
  // variables encore inconnues à Faux pour rendre toutes les clauses vraies.
  function choisirLitteral() {
    var meilleur = 0, meilleurNb = Infinity;
    for (var c = 0; c < clauses.length; c++) {
      var clause = clauses[c], inconnus = 0, positif = 0, vraie = false;
      for (var k = 0; k < clause.length; k++) {
        var v = valeurLitteral(clause[k]);
        if (v === 1) { vraie = true; break; }
        if (v === 0) {
          inconnus++;
          if (clause[k] > 0 && positif === 0) positif = clause[k];
        }
      }
      if (!vraie && positif !== 0 && inconnus < meilleurNb) {
        meilleurNb = inconnus;
        meilleur = positif;
      }
    }
    return meilleur;
  }

  // Cœur récursif de DPLL. Pré-condition : la propagation est déjà faite.
  function dpll() {
    var lit = choisirLitteral();
    if (lit === 0) return true; // les variables inconnues à Faux rendent tout vrai

    // On essaie lit = vrai, puis, en cas d'échec, lit = faux (backtracking).
    var essais = [lit, -lit];
    for (var e = 0; e < essais.length; e++) {
      var taille = pile.length;
      affecter(essais[e]);
      if (propager(taille) && dpll()) return true;
      annulerJusqua(taille);
    }
    return false;
  }

  // Démarrage : on examine chaque clause une fois (clause vide → insatisfiable,
  // clause d'un seul littéral → affectation forcée), puis on propage.
  for (var c = 0; c < clauses.length; c++) {
    if (!examinerClause(clauses[c])) return { satisfiable: false };
  }
  if (!propager(0) || !dpll()) return { satisfiable: false };

  // Construction du modèle. Une variable restée inconnue est mise à Faux
  // (voir la remarque de choisirLitteral : cela rend vraies les clauses restantes).
  var modele = [undefined];
  for (var v = 1; v <= nbVariables; v++) modele.push(valeur[v] === 1);
  return { satisfiable: true, modele: modele };
}
