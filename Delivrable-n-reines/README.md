# Résolveur du problème des n reines — Logique propositionnelle → CNF → SAT

Application web (HTML / CSS / JavaScript, sans aucune dépendance) qui place
n reines sur un échiquier n × n sans qu'aucune ne se menace, en suivant la
démarche imposée :

1. **Formalisation** des contraintes en logique propositionnelle (¬, ∧, ∨, →) ;
2. **Conversion en CNF** (élimination de →, lois de De Morgan, distributivité) ;
3. **Résolution par un solveur SAT** (algorithme DPLL écrit dans `js/sat.js`),
   puis interprétation du modèle pour reconstruire l'échiquier.

## Lancer le programme

Ouvrir `index.html` dans un navigateur (double-clic). Saisir n (1 à 30) puis :

- **Résoudre** : affiche une solution (ou indique qu'il n'y en a pas), le nombre
  de clauses de chaque contrainte et un exemple de conversion en CNF ;
- **Compter toutes les solutions** (n ≤ 8) : valide le modèle en comparant le
  nombre de solutions trouvées avec les valeurs connues (92 pour n = 8).

## Organisation du code

| Fichier          | Rôle |
|------------------|------|
| `index.html`     | Structure de la page (formulaire, échiquier, tableau, exemple) |
| `css/style.css`  | Mise en forme, échiquier en grille CSS |
| `js/logique.js`  | Formules propositionnelles et conversion générique en CNF |
| `js/nreines.js`  | Modélisation des n reines : variables, contraintes, décodage, vérification |
| `js/sat.js`      | Solveur SAT DPLL (propagation unitaire + retour arrière) |
| `js/app.js`      | Interface : lecture de n, appel du modèle et du solveur, affichage |

## Modélisation

**Variables** : `x(i,j)` est vraie ⇔ une reine est sur la case (ligne i, colonne j).
n² variables, numérotées `i × n + j + 1` pour le solveur.

**Contraintes** — pour chaque groupe de cases (ligne, colonne, diagonale ↘ où
i − j est constant, diagonale ↗ où i + j est constant) et chaque case c du groupe :

```
c → ¬(c1 ∨ c2 ∨ … ∨ ck)        (c1…ck : les autres cases du groupe)
```

**Existence** : `x(i,1) ∨ … ∨ x(i,n)` pour chaque ligne i. Au moins une reine
par ligne et au plus une par ligne donnent exactement n reines.

**Conversion en CNF** (exemple affiché par l'application pour n = 4) :

```
départ      x(1,1) → ¬(x(1,2) ∨ x(1,3) ∨ x(1,4))
étape 1     ¬x(1,1) ∨ ¬(x(1,2) ∨ x(1,3) ∨ x(1,4))                   p → q ≡ ¬p ∨ q
étape 2     ¬x(1,1) ∨ (¬x(1,2) ∧ ¬x(1,3) ∧ ¬x(1,4))                 De Morgan
étape 3     (¬x(1,1) ∨ ¬x(1,2)) ∧ (¬x(1,1) ∨ ¬x(1,3)) ∧ (¬x(1,1) ∨ ¬x(1,4))   distributivité
```

## Exemples d'exécution

### n = 4 — 16 variables, 80 clauses

```
 . Q . .
 . . . Q
 Q . . .
 . . Q .
Reines : (1,2) (2,4) (3,1) (4,3)
Lignes 24 · Colonnes 24 · Diagonales ↘ 14 · Diagonales ↗ 14 · Existence 4
Comptage : 2 solutions (attendu : 2)
```

### n = 8 — 64 variables, 736 clauses

```
 Q . . . . . . .
 . . . . Q . . .
 . . . . . . . Q
 . . . . . Q . .
 . . Q . . . . .
 . . . . . . Q .
 . Q . . . . . .
 . . . Q . . . .
Reines : (1,1) (2,5) (3,8) (4,6) (5,3) (6,7) (7,2) (8,4)
Lignes 224 · Colonnes 224 · Diagonales ↘ 140 · Diagonales ↗ 140 · Existence 8
Comptage : 92 solutions (attendu : 92)
```

### Cas sans solution

```
n = 2 : Aucune solution — le solveur SAT a prouvé que la CNF est insatisfiable.
n = 3 : Aucune solution — le solveur SAT a prouvé que la CNF est insatisfiable.
```

### Performances mesurées (navigateur)

| n  | Clauses | Temps (modèle + solveur) |
|----|---------|--------------------------|
| 8  | 736     | ≈ 10 ms                  |
| 20 | 12 560  | ≈ 100 ms                 |
| 30 | 43 240  | ≈ 300 ms                 |

Chaque solution est contrôlée par `verifierSolution`, qui vérifie sans logique
propositionnelle qu'aucune paire de reines ne partage ligne, colonne ou diagonale.
