// une formule = un arbre, chaque connecteur contient ses sous-formules
const variable = (numero, nom) => ({ type: "var", numero, nom });
const non = contenu => ({ type: "non", contenu });
const et = membres => ({ type: "et", membres });
const ou = membres => ({ type: "ou", membres });
const implique = (gauche, droite) => ({ type: "implique", gauche, droite });

// p → q devient ¬p ∨ q
function eliminerImplications(f) {
  if (f.type === "var") return f;
  if (f.type === "non") return non(eliminerImplications(f.contenu));
  if (f.type === "et") return et(f.membres.map(eliminerImplications));
  if (f.type === "ou") return ou(f.membres.map(eliminerImplications));
  return ou([non(eliminerImplications(f.gauche)), eliminerImplications(f.droite)]);
}

// De Morgan + double négation, il reste des ¬ seulement devant les variables
function pousserNegations(f) {
  if (f.type === "var") return f;
  if (f.type === "et") return et(f.membres.map(pousserNegations));
  if (f.type === "ou") return ou(f.membres.map(pousserNegations));

  const g = f.contenu;
  if (g.type === "var") return f;
  if (g.type === "non") return pousserNegations(g.contenu);
  const membresNies = g.membres.map(membre => pousserNegations(non(membre)));
  return g.type === "et" ? ou(membresNies) : et(membresNies);
}

// renvoie la liste des clauses, ex : [[-1, -2], [-1, -3]]
function distribuer(f) {
  if (f.type === "var") return [[f.numero]];
  if (f.type === "non") return [[-f.contenu.numero]];
  if (f.type === "et") return f.membres.flatMap(distribuer);

  // cas du ∨ : on combine chaque clause avec toutes les autres
  let clauses = [[]];
  for (const membre of f.membres) {
    const clausesMembre = distribuer(membre);
    clauses = clauses.flatMap(c => clausesMembre.map(d => [...c, ...d]));
  }
  return clauses;
}

function convertirEnCNF(f) {
  return distribuer(pousserNegations(eliminerImplications(f)));
}

function formuleEnTexte(f) {
  if (f.type === "var") return f.nom;
  if (f.type === "non") return "¬" + formuleEnTexte(f.contenu);
  if (f.type === "implique") return formuleEnTexte(f.gauche) + " → " + formuleEnTexte(f.droite);
  return "(" + f.membres.map(formuleEnTexte).join(f.type === "et" ? " ∧ " : " ∨ ") + ")";
}
