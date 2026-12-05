/* =====================================================================
 * logique.js — Formules de logique propositionnelle et conversion en CNF
 * ---------------------------------------------------------------------
 * Ce fichier ne connaît rien au problème des reines : il sait seulement
 *   1. représenter une formule construite avec ¬, ∧, ∨, → ;
 *   2. l'afficher avec ces symboles ;
 *   3. la convertir en forme normale conjonctive (CNF) en appliquant,
 *      dans l'ordre, les règles vues en cours :
 *        étape 1 — élimination des implications   p → q  ≡  ¬p ∨ q
 *        étape 2 — négations poussées vers les variables :
 *                  double négation                ¬¬p     ≡  p
 *                  lois de De Morgan              ¬(p ∧ q) ≡ ¬p ∨ ¬q
 *                                                 ¬(p ∨ q) ≡ ¬p ∧ ¬q
 *        étape 3 — distributivité de ∨ sur ∧      (p ∧ q) ∨ r ≡ (p ∨ r) ∧ (q ∨ r)
 *
 * Représentation d'une formule : un objet JavaScript avec un champ "type".
 *   { type: "var", id: 3, nom: "x(1,3)" }        variable propositionnelle
 *   { type: "non", a: F }                          ¬F
 *   { type: "et",  args: [F1, F2, ...] }           F1 ∧ F2 ∧ ...
 *   { type: "ou",  args: [F1, F2, ...] }           F1 ∨ F2 ∨ ...
 *   { type: "implique", a: F, b: G }               F → G
 * Une formule est donc un ARBRE : chaque connecteur est un nœud, chaque
 * variable une feuille. Toutes les fonctions ci-dessous parcourent cet
 * arbre de façon récursive (elles s'appellent elles-mêmes sur les fils).
 * ===================================================================== */

"use strict";

/* ---------- Constructeurs : fabriquer des formules ---------- */

function variable(id, nom) {
  return { type: "var", id: id, nom: nom };
}

function non(a) {
  return { type: "non", a: a };
}

function et(args) {
  return { type: "et", args: args };
}

function ou(args) {
  return { type: "ou", args: args };
}

function implique(a, b) {
  return { type: "implique", a: a, b: b };
}

/* ---------- Affichage d'une formule avec les symboles du cours ---------- */

function formuleEnTexte(f) {
  switch (f.type) {
    case "var":
      return f.nom;
    case "non":
      // Pas de parenthèses pour ¬x, mais ¬(...) pour une sous-formule composée.
      return "¬" + (f.a.type === "var" ? formuleEnTexte(f.a) : "(" + formuleEnTexte(f.a) + ")");
    case "et":
      return f.args.map(enParentheses).join(" ∧ ");
    case "ou":
      return f.args.map(enParentheses).join(" ∨ ");
    case "implique":
      return enParentheses(f.a) + " → " + enParentheses(f.b);
  }
}

// Entoure de parenthèses une sous-formule composée pour lever toute ambiguïté.
function enParentheses(f) {
  var composee = (f.type === "et" || f.type === "ou" || f.type === "implique") && !(f.args && f.args.length === 1);
  return composee ? "(" + formuleEnTexte(f) + ")" : formuleEnTexte(f);
}

/* ---------- Étape 1 : élimination des implications ----------
 * Règle : p → q  ≡  ¬p ∨ q
 * (vérifiable par table de vérité : les deux ne sont fausses que si p = V et q = F)
 */
function eliminerImplications(f) {
  switch (f.type) {
    case "var":
      return f;
    case "non":
      return non(eliminerImplications(f.a));
    case "et":
      return et(f.args.map(eliminerImplications));
    case "ou":
      return ou(f.args.map(eliminerImplications));
    case "implique":
      return ou([non(eliminerImplications(f.a)), eliminerImplications(f.b)]);
  }
}

/* ---------- Étape 2 : pousser les négations jusqu'aux variables ----------
 * Pré-condition : la formule ne contient plus de "→" (étape 1 faite).
 * Résultat : une formule où ¬ ne s'applique plus qu'à des variables.
 */
function pousserNegations(f) {
  switch (f.type) {
    case "var":
      return f;
    case "et":
      return et(f.args.map(pousserNegations));
    case "ou":
      return ou(f.args.map(pousserNegations));
    case "non":
      var g = f.a; // la formule qui est niée
      switch (g.type) {
        case "var":
          return f; // ¬x est déjà un littéral : rien à faire
        case "non":
          return pousserNegations(g.a); // double négation : ¬¬p ≡ p
        case "et":
          // De Morgan : ¬(p ∧ q ∧ ...) ≡ ¬p ∨ ¬q ∨ ...
          return ou(g.args.map(function (h) { return pousserNegations(non(h)); }));
        case "ou":
          // De Morgan : ¬(p ∨ q ∨ ...) ≡ ¬p ∧ ¬q ∧ ...
          return et(g.args.map(function (h) { return pousserNegations(non(h)); }));
      }
  }
  throw new Error("pousserNegations : appeler eliminerImplications d'abord");
}

/* ---------- Étape 3 : distributivité → liste de clauses ----------
 * Pré-condition : négations déjà poussées (étape 2 faite).
 * Une CNF est une conjonction (∧) de clauses, une clause étant une
 * disjonction (∨) de littéraux (x ou ¬x). On la représente par un tableau
 * de clauses, chaque clause étant un tableau de littéraux :
 *     [[a, b], [c]]   signifie   (a ∨ b) ∧ c
 */
function distribuer(f) {
  if (f.type === "var" || f.type === "non") {
    return [[f]]; // un littéral seul = une clause d'un seul littéral
  }
  if (f.type === "et") {
    // (A) ∧ (B) : on met simplement bout à bout les clauses de A et celles de B.
    var clauses = [];
    f.args.forEach(function (arg) {
      clauses = clauses.concat(distribuer(arg));
    });
    return clauses;
  }
  if (f.type === "ou") {
    // Distributivité : (a1 ∧ a2) ∨ (b1 ∧ b2) ≡ (a1∨b1) ∧ (a1∨b2) ∧ (a2∨b1) ∧ (a2∨b2)
    // On combine chaque clause de chaque membre avec chaque clause des autres.
    var resultat = [[]]; // élément neutre : une seule clause vide
    f.args.forEach(function (arg) {
      var clausesArg = distribuer(arg);
      var combinaisons = [];
      resultat.forEach(function (c1) {
        clausesArg.forEach(function (c2) {
          combinaisons.push(c1.concat(c2));
        });
      });
      resultat = combinaisons;
    });
    return resultat;
  }
  throw new Error("distribuer : appeler eliminerImplications et pousserNegations d'abord");
}

/* ---------- Conversion complète ----------
 * Enchaîne les 3 étapes puis traduit chaque littéral en nombre entier
 * (convention DIMACS utilisée par tous les solveurs SAT) :
 *     variable n°7  →  7        ¬(variable n°7)  →  -7
 * Les clauses en double sont supprimées : (p ∨ q) ∧ (p ∨ q) ≡ (p ∨ q).
 */
function convertirEnCNF(f) {
  var clausesLitteraux = distribuer(pousserNegations(eliminerImplications(f)));
  var dejaVues = new Set();
  var clauses = [];
  clausesLitteraux.forEach(function (clause) {
    var entiers = clause.map(function (lit) {
      return lit.type === "var" ? lit.id : -lit.a.id;
    });
    entiers.sort(function (x, y) { return x - y; });
    var cle = entiers.join(" ");
    if (!dejaVues.has(cle)) {
      dejaVues.add(cle);
      clauses.push(entiers);
    }
  });
  return clauses;
}
