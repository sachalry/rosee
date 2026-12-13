/*
 * Maquette pédagogique, générée par tools/build_config.py.
 * Pour la modifier : régénérer depuis les CSV de l'école, ou éditer à la main.
 * ⚠ Garder les mêmes id pour ne pas effacer les notes déjà saisies par les étudiants.
 */
window.GRADE_CONFIG = {
  title: "Cycle préparatoire, 1re année",
  version: "2026-2027",
  passMark: 10,
  fxMark: 8,
  semesters: [
    {
      id: "S1", name: "Semestre 1",
      ues: [
        { id: "AG", name: "Agir S1", type: "ressources", ects: 2, ecues: [
          { id: "ACF", name: "Anglais Communication Formel", coef: 3, seuil: 1 },
          { id: "DDRS1", name: "DDRS : Atelier système Terre", coef: 1, seuil: 1 },
          { id: "IA", name: "IA générative au sens large", coef: 1, seuil: 1 },
        ] },
        { id: "CN", name: "Concevoir S1", type: "ressources", ects: 12, ecues: [
          { id: "TAA", name: "Types Algébriques Abstraits", coef: 2, seuil: 1 },
          { id: "OAC", name: "Outils d'analyse de circuits : Définitions, Lois et Théorèmes", coef: 1, seuil: 1 },
          { id: "PC_MECA", name: "Mécanique du point - Dynamique en référentiel galiléen cinématique en coordonnées cartésiennes et cylindriques.", coef: 1, seuil: 1 },
          { id: "PC_OBM", name: "Outils de base mathématiques", coef: 3, seuil: 1 },
          { id: "PC_DP", name: "Dénombrement et probabilités", coef: 4, seuil: 1 },
          { id: "PC_APIS", name: "Analyse : primitives, intégrales et suites", coef: 4, seuil: 1 },
        ] },
        { id: "PI", name: "Piloter S1", type: "ressources", ects: 3, ecues: [
          { id: "ADP", name: "Étude de la grammaire Conjugaison et écriture spontanée.", coef: 3, seuil: 1 },
          { id: "MDT", name: "Méthodologie de Travail", coef: 3, seuil: 1 },
          { id: "GDG", name: "Méthodologie - Gestion du groupe", coef: 3, seuil: 1 },
          { id: "ATEXE", name: "Méthodologie de la Communication Écrite", coef: 3, seuil: 1 },
          { id: "ATEXO", name: "Méthodologie de la Communication Orale", coef: 3, seuil: 1 },
        ] },
        { id: "PR", name: "Produire S1", type: "ressources", ects: 11, ecues: [
          { id: "CAML", name: "Caml et récursivité", coef: 3, seuil: 1 },
          { id: "LIMA", name: "Listes et Matrices", coef: 3, seuil: 1 },
          { id: "PET", name: "Python et Environnement de Travail", coef: 2, seuil: 1 },
          { id: "C", name: "C - Les bases", coef: 4, seuil: 1 },
          { id: "NUM", name: "Numération", coef: 1, seuil: 1 },
          { id: "BOOL", name: "Algèbre de Boole", coef: 2, seuil: 1 },
        ] },
        { id: "CDC", name: "Cahier des spécifications", type: "sae", ects: 2, ecues: [
          { id: "CDSF_MT", name: "cahier des spécifications fonctionnelles", coef: 1, seuil: 10 },
        ] },
      ],
    },
  ],
};
