/* =====================================================================
 * app.js — Interface : lit n, lance la résolution, affiche le résultat
 * ---------------------------------------------------------------------
 * Enchaînement complet pour un n donné :
 *   construireModele(n)   (nreines.js)  formules logiques + conversion CNF
 *   resoudreSAT(...)      (sat.js)      recherche d'une affectation
 *   decoderSolution(...)  (nreines.js)  variables vraies → positions des reines
 *   verifierSolution(...) (nreines.js)  contrôle indépendant
 *   afficher...           (ici)         échiquier et statistiques
 * ===================================================================== */

"use strict";

var N_MAX = 30;          // au-delà, le calcul devient long dans le navigateur
var N_MAX_COMPTAGE = 8;  // le comptage relance le solveur une fois par solution

// Récupération des éléments de la page (une seule fois).
var formulaire = document.getElementById("formulaire");
var champN = document.getElementById("champ-n");
var boutonCompter = document.getElementById("bouton-compter");
var zoneResultat = document.getElementById("zone-resultat");
var message = document.getElementById("message");
var echiquier = document.getElementById("echiquier");
var tableauStats = document.getElementById("tableau-stats");
var zoneExemple = document.getElementById("zone-exemple");

/* Lit et contrôle la valeur saisie. Renvoie n, ou null si elle est invalide. */
function lireN() {
  var n = Number(champN.value);
  if (!Number.isInteger(n) || n < 1 || n > N_MAX) {
    afficherErreur("Veuillez saisir un nombre entier entre 1 et " + N_MAX + ".");
    return null;
  }
  return n;
}

/* Affiche un message d'erreur et efface l'ancien résultat (échiquier, tableau, exemple). */
function afficherErreur(texte) {
  zoneResultat.hidden = false;
  zoneExemple.hidden = true;
  echiquier.innerHTML = "";
  tableauStats.innerHTML = "";
  afficherMessage(texte, false);
}

function afficherMessage(texte, succes) {
  message.textContent = texte;
  message.className = "message " + (succes ? "succes" : "echec");
}

/* Dessine l'échiquier n × n et place une reine (♛) sur chaque case occupée. */
function afficherEchiquier(n, reines) {
  echiquier.innerHTML = "";
  echiquier.style.setProperty("--n", n); // utilisé par le CSS (grid-template-columns)

  // Tableau à 2 dimensions : occupee[i][j] vaut true s'il y a une reine en (i, j).
  var occupee = [];
  for (var i = 0; i < n; i++) occupee.push(new Array(n).fill(false));
  reines.forEach(function (r) { occupee[r.i][r.j] = true; });

  for (var i2 = 0; i2 < n; i2++) {
    for (var j = 0; j < n; j++) {
      var caseDiv = document.createElement("div");
      caseDiv.className = "case";
      if ((i2 + j) % 2 === 1) caseDiv.classList.add("foncee"); // alternance des couleurs
      if (occupee[i2][j]) {
        caseDiv.classList.add("reine");
        caseDiv.textContent = "♛";
        caseDiv.title = "Reine en (" + (i2 + 1) + "," + (j + 1) + ")";
      }
      echiquier.appendChild(caseDiv);
    }
  }
}

/* Remplit le tableau : nombre de clauses par contrainte + totaux. */
function afficherStatistiques(modele, dureeMs) {
  tableauStats.innerHTML = "";
  modele.contraintes.forEach(function (c) {
    ajouterLigneStats(c.nom, c.clauses.length, false);
  });
  ajouterLigneStats("Total des clauses", modele.clauses.length, true);
  ajouterLigneStats("Variables booléennes (n × n)", modele.nbVariables, true);
  ajouterLigneStats("Temps de calcul (modèle + solveur)", dureeMs + " ms", true);
}

function ajouterLigneStats(libelle, valeur, total) {
  var tr = document.createElement("tr");
  if (total) tr.className = "total";
  var td1 = document.createElement("td");
  var td2 = document.createElement("td");
  td1.textContent = libelle;
  td2.textContent = valeur;
  tr.appendChild(td1);
  tr.appendChild(td2);
  tableauStats.appendChild(tr);
}

/* Affiche les étapes de conversion en CNF d'une contrainte d'exemple. */
function afficherExemple(n) {
  var ex = exempleConversion(n);
  if (ex === null) {        // n = 1 : une seule case par ligne, aucune contrainte de ligne
    zoneExemple.hidden = true;
    return;
  }
  document.getElementById("ex-depart").textContent = ex.depart;
  document.getElementById("ex-etape1").textContent = ex.etape1;
  document.getElementById("ex-etape2").textContent = ex.etape2;
  document.getElementById("ex-etape3").textContent = ex.etape3;
  zoneExemple.hidden = false;
}

/* Résolution : clic sur « Résoudre » (ou touche Entrée dans le champ). */
function resoudre(n) {
  var debut = performance.now();
  var modele = construireModele(n);
  var resultat = resoudreSAT(modele.nbVariables, modele.clauses);
  var duree = Math.round(performance.now() - debut);

  zoneResultat.hidden = false;

  if (!resultat.satisfiable) {
    // Le solveur a prouvé que la CNF est insatisfiable (cas n = 2 et n = 3).
    afficherMessage("Aucune solution n'existe pour n = " + n +
      " : le solveur SAT a prouvé que la CNF est insatisfiable.", false);
    afficherEchiquier(n, []);
  } else {
    var reines = decoderSolution(n, resultat.modele);
    if (verifierSolution(n, reines)) {
      afficherMessage("Solution trouvée pour n = " + n +
        " (vérifiée : " + n + (n > 1 ? " reines, aucune ne se menace)." : " reine)."), true);
    } else {
      afficherMessage("Erreur : la solution renvoyée n'est pas valide.", false);
    }
    afficherEchiquier(n, reines);
  }
  afficherStatistiques(modele, duree);
  afficherExemple(n);
}

/* Lance une tâche longue après avoir désactivé les boutons et affiché
 * « Calcul en cours… ». setTimeout laisse le navigateur redessiner la page
 * AVANT que le calcul ne bloque l'affichage. */
function lancerCalcul(tache) {
  var boutons = document.querySelectorAll("button");
  boutons.forEach(function (b) { b.disabled = true; });
  zoneResultat.hidden = false;
  afficherMessage("Calcul en cours…", true);
  setTimeout(function () {
    tache();
    boutons.forEach(function (b) { b.disabled = false; });
  }, 20);
}

formulaire.addEventListener("submit", function (evenement) {
  evenement.preventDefault(); // empêche le rechargement de la page
  var n = lireN();
  if (n === null) return;
  lancerCalcul(function () { resoudre(n); });
});

boutonCompter.addEventListener("click", function () {
  var n = lireN();
  if (n === null) return;
  if (n > N_MAX_COMPTAGE) {
    afficherErreur("Le comptage est limité à n ≤ " + N_MAX_COMPTAGE +
      " (le nombre de solutions croît très vite : 14 200 pour n = 12).");
    return;
  }
  lancerCalcul(function () {
    resoudre(n); // affiche aussi une solution et les statistiques
    var debut = performance.now();
    var nombre = compterSolutions(n);
    var duree = Math.round(performance.now() - debut);
    var attendu = SOLUTIONS_CONNUES[n];
    afficherMessage(nombre + " solution(s) distincte(s) pour n = " + n +
      " (valeur attendue : " + attendu + ", " + duree + " ms).", nombre === attendu);
  });
});
