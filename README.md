<p align="center">
  <img src="assets/favicon.svg" width="64" alt="">
</p>

<h1 align="center">rosée</h1>

<p align="center">
  Suis tes notes, ECUE par ECUE, et sache ce qu'il te faut pour valider ton semestre.<br>
  Site statique, sans compte ni serveur : tes notes ne quittent jamais ton navigateur.
</p>

---

## Pourquoi

Le règlement des études tient en plusieurs pages : moyennes pondérées, notes seuils, UE Ressources et SAE, FX et F, compensation entre semestres… Savoir où l'on en est demande vite un tableur.

rosée applique ces règles à ta place. Tu saisis les notes que tu as déjà, et le site t'affiche tes moyennes, les UE validées, les ECTS obtenus et la note à viser sur les évaluations qui restent.

> **rosée est une estimation.** Ce n'est pas un outil officiel de l'école. Seuls les résultats publiés et la décision du jury font foi.

## Fonctionnalités

| Page | Ce qu'elle fait |
|---|---|
| **Accueil** (`index.html`) | Présente le site et ses règles en un coup d'œil |
| **Calculateur** (`calculateur/`) | Saisie des notes par semestre : moyenne de chaque UE, notes seuils, statut (validée, FX, F) et ECTS. Un onglet *Année* apparaît dès qu'il y a deux semestres |
| **Saisie guidée** (`saisie/`) | Saisie en plein écran, une note à la fois, matière par matière, avec la moyenne qui se met à jour en direct. On choisit le semestre, les UE et « seulement les notes manquantes » ou « toutes » |
| **Prévision** (`prevision/`) | Note minimale à obtenir sur chaque note manquante pour valider chaque UE |
| **Bilan** (`bilan/`) | Toutes les données sur une page : ECTS de l'année, notes saisies, chaque UE et chaque matière avec ses notes, compensation S1 / S2. Imprimable ou exportable en PDF |
| **Aide** (`aide/`) | Explication de chaque calcul avec des exemples à refaire à la main, plus une FAQ |

Et aussi :
- **Graphiques**
  - une jauge en forme de goutte par UE : le trait pointillé marque 10/20 ;
  - une barre par matière, qui affiche la note seuil ;
  - la barre des ECTS ;
  - un graphique des moyennes par UE.
- **Assistant** dans la goutte en bas à droite : questions toutes prêtes, réponses calculées à partir de tes notes.
- **Tutoriel** à la première visite. On peut le revoir depuis l'assistant ou la page Aide.
- **Sauvegarder / Restaurer** : un fichier pour retrouver ses notes sur un autre appareil.
- **Accessible** : thème clair et sombre, respect de « réduire la transparence », navigation au clavier.

## Confidentialité

- Les notes sont stockées dans le `localStorage` du navigateur, sur l'appareil de l'étudiant.
- Aucune donnée n'est envoyée, il n'y a ni compte ni traceur.
- Les bibliothèques et les polices sont servies avec le site : la page ne fait **aucun appel externe**.

## Lancer en local

Aucune installation : ouvre `index.html` dans un navigateur. En local, les liens pointent vers `dossier/index.html` ; une fois en ligne, ils restent courts (`/calculateur/`).

Pour un rendu identique à la mise en ligne, sers le dossier :
```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

## Mettre en ligne

Le site est 100 % statique : n'importe quel hébergeur convient (GitHub Pages, Netlify, un serveur nginx…).

Publie uniquement ces fichiers :
```
index.html  calculateur/  saisie/  prevision/  bilan/  aide/  config.js  assets/
```
Ne publie pas `tools/`, les CSV ni le PDF du règlement.

## Mettre à jour les coefficients (chaque semestre)

Le script `tools/build_config.py` assemble `config.js` à partir de deux sources de l'école :

- **une maquette par semestre** (`maquette_s01.csv`, `maquette_s02.csv`…) : UE, type (Ressources / SAÉ), ECTS, ECUE, coefficient, note seuil. La colonne « UE Code » est facultative ; sans elle, le semestre est lu dans le nom du fichier ;
- **le fichier des évaluations** (`grading.csv`) : pour chaque cours, ses évaluations et leur pondération en %.

```bash
python3 tools/build_config.py maquette_s01.csv maquette_s02.csv --grading grading.csv -o config.js
```

Le script affiche le rattachement de chaque ECUE à son cours, par code si la maquette en a, sinon par ressemblance du libellé. Il signale aussi :
- les notes seuils vides : il reprend celle de l'UE, ou 10 pour une SAÉ ;
- les ECTS qui diffèrent d'une ligne à l'autre ;
- les cours du fichier d'évaluations qui ne sont dans aucune maquette.

Une ECUE sans évaluation garde une seule note. Les évaluations à 0 % (rattrapages) sont ignorées.

Après la génération :
1. Vérifie le résultat dans le Calculateur.
2. Change le numéro de version des fichiers (voir ci-dessous).
3. Remets `config.js` en ligne.

> Garde les mêmes codes d'UE et d'ECUE d'une version à l'autre : les notes déjà saisies y sont rattachées.

Les étudiants ne peuvent pas modifier la configuration : `config.js` est servi en lecture seule et seule la personne qui héberge le site le remplace.

### Forcer le rechargement des navigateurs

Chaque lien vers un fichier porte un numéro de version (`?v=…`). Après toute modification, change-le dans les 4 pages pour que les navigateurs ne gardent pas les anciens fichiers en cache :
```bash
sed -i 's/?v=[0-9a-z]*/?v=NOUVELLE_VERSION/g' index.html */index.html
```

## Règles appliquées

- **UE Ressources** : validée si la moyenne pondérée est ≥ 10 **et** si chaque ECUE atteint sa note seuil.
  - Sinon **FX** : moyenne entre 8 et 10, ou note seuil ratée.
  - Ou **F** : moyenne sous 8.
- **UE SAE** : validée si chaque ECUE atteint sa note de validation.
- **ECTS** : une UE validée rapporte tous ses crédits. Un semestre compte 30 ECTS.
- **Prévision** : rosée cherche la plus petite note *x* qui valide l'UE si on l'obtient sur toutes les notes manquantes.
- **Compensation S1 / S2** : elle est possible si le S2 est entièrement validé et si chaque UE a une moyenne (S1 + S2) ÷ 2 d'au moins 10. Elle reste une décision du jury.

Le détail, avec des exemples, est sur la page Aide.

## Structure

```
├── index.html             # accueil
├── calculateur/index.html
├── saisie/index.html
├── prevision/index.html
├── bilan/index.html
├── aide/index.html
├── config.js              # généré : UE, ECUE, évaluations, coefficients, seuils
├── assets/
│   ├── core.js            # moteur de calcul, stockage, composants partagés
│   ├── calculateur.js     # page Calculateur
│   ├── prevision.js       # page Prévision
│   ├── saisie.js          # saisie guidée en plein écran
│   ├── bilan.js           # page Bilan
│   ├── site.js            # animations de l'accueil et de l'aide
│   ├── assistant.js       # assistant dans la goutte
│   ├── loader.js          # animation d'ouverture « Perles de rosée »
│   ├── transition.js      # transition « Marée » entre les pages
│   ├── style.css
│   ├── fonts/             # Sora, Figtree, IBM Plex Mono
│   └── vendor/            # GSAP, ScrollTrigger, SplitText, Lenis
└── tools/
    └── build_config.py    # maquettes + évaluations (CSV) → config.js
```

## Technologies

- HTML, CSS et JavaScript, sans framework ni étape de build.
- [GSAP](https://gsap.com) 3.13, avec ScrollTrigger et SplitText, pour les animations.
- [Lenis](https://lenis.darkroom.engineering) pour le défilement fluide.
- Polices [Sora](https://fonts.google.com/specimen/Sora), [Figtree](https://fonts.google.com/specimen/Figtree) et [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono), sous licence SIL Open Font License.
- Python 3 (bibliothèque standard uniquement) pour le script de configuration.

## Avertissement

rosée est un projet étudiant indépendant, sans lien avec l'établissement. Les calculs suivent le guide « Comprendre ses notes », mais ils peuvent contenir des erreurs ou ne plus correspondre au règlement s'il change. En cas de doute, demande à la scolarité.
