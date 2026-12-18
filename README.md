# Livrable 1 : problème des n reines

Démarche : logique propositionnelle → CNF → solveur SAT.

## Utilisation

Ouvrir `index.html` dans un navigateur, entrer n (1 à 30), puis cliquer sur **Résoudre**.
**Compter les solutions** donne le nombre total de solutions pour n ≤ 8.

## Organisation

| Fichier | Rôle |
|---|---|
| `js/logique.js` | Représente les formules et les convertit en CNF |
| `js/nreines.js` | Formalise les contraintes, décode et vérifie la solution |
| `js/sat.js` | Solveur SAT (algorithme DPLL) |
| `js/app.js` | Interface |

## 1. Formalisation

x(i,j) est vraie si et seulement si une reine est sur la case (i,j). Numéro de la variable : (i − 1) × n + j.

| Contrainte | Formule |
|---|---|
| Ligne, colonne, diagonales | pour chaque case c d'un groupe : c → ¬(c₁ ∨ c₂ ∨ …), où c₁, c₂… sont les cases suivantes du groupe |
| Existence | pour chaque ligne i : x(i,1) ∨ x(i,2) ∨ … ∨ x(i,n) |

Au moins une reine par ligne et au plus une par ligne donnent exactement n reines.

## 2. Conversion en CNF

| Étape | Fonction | Règle |
|---|---|---|
| 1 | `eliminerImplications` | p → q ≡ ¬p ∨ q |
| 2 | `pousserNegations` | De Morgan et ¬¬p ≡ p |
| 3 | `distribuer` | p ∨ (q ∧ r) ≡ (p ∨ q) ∧ (p ∨ r) |

Une clause est une liste d'entiers : 5 signifie x₅ et −5 signifie ¬x₅.

## 3. Résolution

`resoudreSAT` simplifie la CNF, traite d'abord les clauses à un seul littéral, sinon choisit un littéral et essaie vrai puis faux.

## Exemples d'exécution

n = 4 : 16 variables, 80 clauses, 2 solutions.

```
. Q . .
. . . Q
Q . . .
. . Q .
```

n = 8 : 64 variables, 736 clauses, 92 solutions.

```
Q . . . . . . .
. . . . Q . . .
. . . . . . . Q
. . . . . Q . .
. . Q . . . . .
. . . . . . Q .
. Q . . . . . .
. . . Q . . . .
```

n = 2 et n = 3 : aucune solution, la CNF est insatisfiable.
