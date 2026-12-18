const N_MAX = 30;
const N_MAX_COMPTAGE = 8;

const element = id => document.getElementById(id);

function lireN() {
  const n = Number(element("n").value);
  if (Number.isInteger(n) && n >= 1 && n <= N_MAX) return n;
  element("message").textContent = "Entrez un entier entre 1 et " + N_MAX + ".";
  element("resultat").hidden = true;
  return null;
}

function afficherEchiquier(n, reines) {
  element("echiquier").style.gridTemplateColumns = "repeat(" + n + ", 1fr)";
  element("echiquier").style.fontSize = 300 / n + "px";
  element("echiquier").innerHTML = "";
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= n; j++) {
      const caseEchiquier = document.createElement("div");
      caseEchiquier.className = (i + j) % 2 === 0 ? "claire" : "foncee";
      caseEchiquier.textContent = reines.some(r => r.i === i && r.j === j) ? "♛" : "";
      element("echiquier").append(caseEchiquier);
    }
  }
}

function afficherClauses(n, contraintes) {
  const total = contraintes.reduce((somme, c) => somme + c.clauses.length, 0);
  element("clauses").innerHTML = contraintes
    .map(c => "<tr><td>" + c.nom + "</td><td>" + c.clauses.length + "</td></tr>")
    .join("") + "<tr><th>Total (" + n * n + " variables)</th><th>" + total + "</th></tr>";
}

// montre les étapes de la CNF sur la case (1,1)
function afficherConversion(n) {
  element("conversion").hidden = n === 1;
  if (n === 1) return;
  const depart = auPlusUne(regrouper(n, (i, j) => i)[0]).membres[0];
  const sansImplication = eliminerImplications(depart);
  const negationsPoussees = pousserNegations(sansImplication);
  const clauses = distribuer(negationsPoussees);
  const enTexte = litteral => (litteral < 0 ? "¬" : "") + nomVariable(n, Math.abs(litteral));

  element("etape0").textContent = formuleEnTexte(depart);
  element("etape1").textContent = formuleEnTexte(sansImplication);
  element("etape2").textContent = formuleEnTexte(negationsPoussees);
  element("etape3").textContent = clauses.map(c => "(" + c.map(enTexte).join(" ∨ ") + ")").join(" ∧ ");
}

function resoudre() {
  const n = lireN();
  if (n === null) return;

  const debut = performance.now();
  const contraintes = construireContraintes(n);
  contraintes.forEach(c => c.clauses = convertirEnCNF(c.formule));
  const modele = resoudreSAT(contraintes.flatMap(c => c.clauses));
  const duree = Math.round(performance.now() - debut);

  const reines = modele ? decoder(n, modele) : [];
  if (!modele) {
    element("message").textContent = "n = " + n + " : aucune solution, la CNF est insatisfiable.";
  } else if (estValide(n, reines)) {
    element("message").textContent = "n = " + n + " : solution trouvée et vérifiée en " + duree + " ms.";
  } else {
    element("message").textContent = "Erreur : solution invalide.";
  }

  element("resultat").hidden = false;
  afficherEchiquier(n, reines);
  afficherClauses(n, contraintes);
  afficherConversion(n);
}

function compter() {
  const n = lireN();
  if (n === null) return;
  if (n > N_MAX_COMPTAGE) {
    element("message").textContent = "Le comptage est limité à n ≤ " + N_MAX_COMPTAGE + ".";
    return;
  }
  resoudre();
  const clauses = construireContraintes(n).flatMap(c => convertirEnCNF(c.formule));
  element("message").textContent = "n = " + n + " : " + compterSolutions(clauses) + " solution(s) distincte(s).";
}

element("formulaire").addEventListener("submit", evenement => {
  evenement.preventDefault();
  resoudre();
});
element("compter").addEventListener("click", compter);
