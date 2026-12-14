/*
 * Maquette pédagogique, générée par tools/build_config.py.
 * Pour la modifier : régénérer depuis les CSV de l'école, ou éditer à la main.
 * ⚠ Garder les mêmes id (UE, ECUE, évaluation) pour ne pas effacer les notes déjà saisies par les étudiants.
 * evals : évaluations de l'ECUE, coef = pondération en %. Sans evals, l'ECUE a une seule note.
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
          { id: "ACF", name: "Anglais Communication Formel", coef: 3, seuil: 1, evals: [
            { id: "e1", name: "Rédaction", type: "Exercices", coef: 30 },
            { id: "e2", name: "Oral - Débats", type: "Exercices", coef: 40 },
            { id: "e3", name: "Compréhension de lecture", type: "Examen final", coef: 30 },
          ] },
          { id: "DDRS1", name: "DDRS : Atelier système Terre", coef: 1, seuil: 1, evals: [
            { id: "e1", name: "QCM", type: "Examen final", coef: 100 },
          ] },
          { id: "IA", name: "IA générative au sens large", coef: 1, seuil: 1 },
        ] },
        { id: "CN", name: "Concevoir S1", type: "ressources", ects: 12, ecues: [
          { id: "TAA", name: "Types Algébriques Abstraits", coef: 2, seuil: 1, evals: [
            { id: "e1", name: "Tests Moodle", type: "Devoir maison", coef: 30 },
            { id: "e2", name: "Épreuve écrite", type: "Examen final", coef: 70 },
          ] },
          { id: "OAC", name: "Outils d'analyse de circuits : Définitions, Lois et Théorèmes", coef: 1, seuil: 1, evals: [
            { id: "e1", name: "Tests Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen 1", type: "Examen", coef: 45 },
            { id: "e3", name: "Examen 2", type: "Examen", coef: 45 },
          ] },
          { id: "PC_MECA", name: "Mécanique du point - Dynamique en référentiel galiléen cinématique en coordonnées cartésiennes et cylindriques.", coef: 1, seuil: 1, evals: [
            { id: "e1", name: "Tests Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen 1", type: "Examen", coef: 45 },
            { id: "e3", name: "Examen 2", type: "Examen", coef: 45 },
          ] },
          { id: "PC_OBM", name: "Outils de base mathématiques", coef: 3, seuil: 1, evals: [
            { id: "e1", name: "QCM (1h30)", type: "Examen", coef: 20 },
            { id: "e2", name: "Contrôle de cours (30 min)", type: "Examen", coef: 20 },
            { id: "e3", name: "Épreuve écrite (2h30)", type: "Examen", coef: 60 },
          ] },
          { id: "PC_DP", name: "Dénombrement et probabilités", coef: 4, seuil: 1, evals: [
            { id: "e1", name: "Test moodle", type: "Devoir maison", coef: 20 },
            { id: "e2", name: "Contrôle de cours (30 min)", type: "Examen", coef: 20 },
            { id: "e3", name: "Épreuve écrite (2h)", type: "Examen", coef: 60 },
          ] },
          { id: "PC_APIS", name: "Analyse : primitives, intégrales et suites", coef: 4, seuil: 1, evals: [
            { id: "e1", name: "Tests moodle", type: "Devoir maison", coef: 20 },
            { id: "e2", name: "Contrôle de cours (1h)", type: "Examen", coef: 20 },
            { id: "e3", name: "Épreuve écrite (3h)", type: "Examen", coef: 60 },
          ] },
        ] },
        { id: "PI", name: "Piloter S1", type: "ressources", ects: 3, ecues: [
          { id: "ADP", name: "Étude de la grammaire Conjugaison et écriture spontanée.", coef: 3, seuil: 1, evals: [
            { id: "e1", name: "TOEIC 1", type: "Examen", coef: 10 },
            { id: "e2", name: "Rédaction", type: "Exercices", coef: 30 },
            { id: "e3", name: "Présentation Oral", type: "Exercices", coef: 30 },
            { id: "e4", name: "Partiel", type: "Examen final", coef: 30 },
          ] },
          { id: "MDT", name: "Méthodologie de Travail", coef: 3, seuil: 1, evals: [
            { id: "e1", name: "QCM final", type: "Examen final", coef: 100 },
          ] },
          { id: "GDG", name: "Méthodologie - Gestion du groupe", coef: 3, seuil: 1, evals: [
            { id: "e1", name: "QCM Final", type: "Examen final", coef: 100 },
          ] },
          { id: "ATEXE", name: "Méthodologie de la Communication Écrite", coef: 3, seuil: 1, evals: [
            { id: "e1", name: "Rédaction", type: "Rapport", coef: 100 },
          ] },
          { id: "ATEXO", name: "Méthodologie de la Communication Orale", coef: 3, seuil: 1, evals: [
            { id: "e1", name: "Présentation", type: "Face à face d'évaluation", coef: 100 },
          ] },
        ] },
        { id: "PR", name: "Produire S1", type: "ressources", ects: 11, ecues: [
          { id: "CAML", name: "Caml et récursivité", coef: 3, seuil: 1, evals: [
            { id: "e1", name: "QCMs séminaire", type: "Examen", coef: 30 },
            { id: "e2", name: "Epreuve écrite", type: "Examen final", coef: 70 },
          ] },
          { id: "LIMA", name: "Listes et Matrices", coef: 3, seuil: 1, evals: [
            { id: "e1", name: "Tests Moodle", type: "Devoir maison", coef: 20 },
            { id: "e2", name: "Epreuve écrite", type: "Examen final", coef: 80 },
          ] },
          { id: "PET", name: "Python et Environnement de Travail", coef: 2, seuil: 1, evals: [
            { id: "e1", name: "Exercices", type: "Exercices", coef: 20, detail: "La première section de chaque TP mets en pratique un AAV de l’ECUE, obtenir 100% sur les tests de cette section garanti une note ≥12. Elle correspond au temps de travail attendu (environ 6h). La seconde section est pour ceux qui souhaitent aller plus loin et dépasser les objectifs, elle permet d’atteindre la note maximale mais ne sont pas requises pour valider l’ECUE." },
            { id: "e2", name: "TP en condition d'exam", type: "Face à face d'évaluation", coef: 20 },
            { id: "e3", name: "Examen final", type: "Examen final", coef: 60, detail: "Examen en salle machine d’évaluation de l'ensemble des AAVs de l’ECUE" },
          ] },
          { id: "C", name: "C - Les bases", coef: 4, seuil: 1, evals: [
            { id: "e1", name: "Exercices", type: "Exercices", coef: 20, detail: "La première section de chaque TP mets en pratique un AAV de l’ECUE, obtenir 100% sur les tests de cette section garanti une note ≥12. Elle correspond au temps de travail attendu (environ 6h). La seconde section est pour ceux qui souhaitent aller plus loin et dépasser les objectifs, elle permet d’atteindre la note maximale mais ne sont pas requises pour valider l’ECUE." },
            { id: "e2", name: "TP en condition d'exam", type: "Examen", coef: 20 },
            { id: "e3", name: "Examen final", type: "Examen final", coef: 60, detail: "Examen en salle machine d’évaluation de l'ensemble des AAVs de l’ECUE" },
          ] },
          { id: "NUM", name: "Numération", coef: 1, seuil: 1, evals: [
            { id: "e1", name: "Tests Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen", type: "Examen", coef: 90 },
          ] },
          { id: "BOOL", name: "Algèbre de Boole", coef: 2, seuil: 1, evals: [
            { id: "e1", name: "Tests Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen", type: "Examen", coef: 90 },
          ] },
        ] },
        { id: "CDC", name: "Cahier des spécifications", type: "sae", ects: 2, ecues: [
          { id: "CDSF_MT", name: "cahier des spécifications fonctionnelles", coef: 1, seuil: 10, evals: [
            { id: "e1", name: "Soutenance finale + rapport", type: "Projet", coef: 100 },
          ] },
        ] },
      ],
    },
    {
      id: "S2", name: "Semestre 2",
      ues: [
        { id: "AGIR", name: "Agir S2", type: "ressources", ects: 5, ecues: [
          { id: "AG_CEO", name: "Compréhension et Expression Orale", coef: 3, seuil: 5, evals: [
            { id: "e1", name: "Rédaction", type: "Exercices", coef: 20 },
            { id: "e2", name: "Présentation Orale", type: "Face à face d'évaluation", coef: 40 },
            { id: "e3", name: "Soutenance Projet en anglais", type: "Projet", coef: 40 },
          ] },
          { id: "AG_RESOG", name: "Rédaction, synthèse et explication orale de graphique", coef: 3, seuil: 5, evals: [
            { id: "e1", name: "Présentation Orale - Groupe", type: "Exercices", coef: 30 },
            { id: "e2", name: "Rédaction", type: "Exercices", coef: 30 },
            { id: "e3", name: "Toeic 2", type: "Examen", coef: 5 },
            { id: "e4", name: "Toeic 3", type: "Examen", coef: 5 },
            { id: "e5", name: "Partiel", type: "Examen final", coef: 30 },
          ] },
          { id: "AG_ANAC", name: "Activités Non Académiques", coef: 1, seuil: 8, evals: [
            { id: "e1", name: "ANAC", type: "Examen", coef: 100 },
          ] },
          { id: "AG_DDRS2", name: "DDRS : atelier création d'entreprise à mission", coef: 3, seuil: 5, evals: [
            { id: "e1", name: "QCM Final", type: "Examen final", coef: 100 },
          ] },
          { id: "AG_COM", name: "Communication professionnelle", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Dossier CV et LM", type: "Rapport", coef: 50 },
            { id: "e2", name: "Documentaire professionnel", type: "Projet", coef: 50 },
          ] },
          { id: "AG_ASS", name: "Assertivité", coef: 2, seuil: 5, evals: [
            { id: "e1", name: "QCM", type: "Examen final", coef: 100 },
          ] },
          { id: "AG_CNUM", name: "Culture du Numérique", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "QCM 1", type: "Examen", coef: 10 },
            { id: "e2", name: "QCM 2", type: "Examen", coef: 10 },
            { id: "e3", name: "QCM 3", type: "Examen", coef: 10 },
            { id: "e4", name: "QCM 4", type: "Examen", coef: 10 },
            { id: "e5", name: "Partiel", type: "Examen final", coef: 60 },
          ] },
        ] },
        { id: "CONCEVOIR", name: "Concevoir S2", type: "ressources", ects: 10, ecues: [
          { id: "CN_PA_MECA", name: "Mécanique du point - Dynamique en référentiel galiléen cinématique en", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Test Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen 1", type: "Examen", coef: 45 },
            { id: "e3", name: "Examen 2", type: "Examen", coef: 45 },
          ] },
          { id: "CN_PC_THERMO", name: "Thermodynamique - Equations d'état bilans énergétiques.", coef: 2, seuil: 5, evals: [
            { id: "e1", name: "Test Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen", type: "Examen", coef: 90 },
          ] },
          { id: "CN_PC_ELM", name: "Electromagnétisme", coef: 2, seuil: 5, evals: [
            { id: "e1", name: "Test Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen", type: "Examen", coef: 90 },
          ] },
          { id: "CN_FIL", name: "Études des filtres", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Tests Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen", type: "Examen", coef: 90 },
          ] },
          { id: "CN_ERT", name: "Études des régimes transitoires", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Test Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen", type: "Examen", coef: 90 },
          ] },
          { id: "CN_PA_EFDP", name: "Ensembles fonctions dénombrement et probabilités", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Contrôle de cours (1h)", type: "Examen", coef: 30 },
            { id: "e2", name: "Test moodle", type: "Devoir maison", coef: 10 },
            { id: "e3", name: "Examen (3h)", type: "Examen", coef: 60 },
          ] },
          { id: "CN_PA_APIS", name: "Analyse : primitives intégrales et suites", coef: 6, seuil: 7, evals: [
            { id: "e1", name: "Test moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Contrôle continu (1h15)", type: "Examen", coef: 30 },
            { id: "e3", name: "Épreuve écrite (3h)", type: "Examen", coef: 60 },
          ] },
          { id: "CN_PC_AEDF", name: "Analyse (équations différentielles étude locale de fonctions)", coef: 6, seuil: 7, evals: [
            { id: "e1", name: "Test moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Épreuve écrite (2h)", type: "Examen", coef: 60 },
            { id: "e3", name: "Contrôle continu (1h)", type: "Examen", coef: 30 },
          ] },
        ] },
        { id: "PRODUIRE", name: "Produire S2", type: "ressources", ects: 10, ecues: [
          { id: "CN_PC_AL", name: "Algèbre linéaire", coef: 4, seuil: 7, evals: [
            { id: "e1", name: "Contrôle de cours (1h)", type: "Examen", coef: 20 },
            { id: "e2", name: "Épreuve écrite 1 (1h30)", type: "Examen", coef: 30 },
            { id: "e3", name: "Épreuve écrite 2 (3h)", type: "Examen", coef: 40 },
            { id: "e4", name: "Tests moodle", type: "Devoir maison", coef: 10 },
          ] },
          { id: "PR_ABG", name: "Arbres Binaires et Généraux", coef: 6, seuil: 7, evals: [
            { id: "e1", name: "Tests Moodle", type: "Devoir maison", coef: 20 },
            { id: "e2", name: "Épreuve écrite", type: "Examen final", coef: 80 },
          ] },
          { id: "PR_AR", name: "Arbres de Recherche", coef: 2, seuil: 8, evals: [
            { id: "e1", name: "Tests Moodle", type: "Devoir maison", coef: 20 },
            { id: "e2", name: "Épreuve écrite", type: "Examen final", coef: 80 },
          ] },
          { id: "PR_GM", name: "C - Gestion Mémoire", coef: 2, seuil: 7, evals: [
            { id: "e1", name: "Exercices", type: "Exercices", coef: 20, detail: "La première section de chaque TP mets en pratique un AAV de l’ECUE, obtenir 100% sur les tests de cette section garanti une note ≥12. Elle correspond au temps de travail attendu (environ 6h). La seconde section est pour ceux qui souhaitent aller plus loin et dépasser les objectifs, elle permet d’atteindre la note maximale mais ne sont pas requises pour valider l’ECUE." },
            { id: "e2", name: "TP en condition d'examen", type: "Examen", coef: 20 },
            { id: "e3", name: "Examen final", type: "Examen final", coef: 60, detail: "Examen en salle machine d’évaluation de l'ensemble des AAVs de l’ECUE" },
          ] },
          { id: "PR_CTD", name: "C – Traitement des données", coef: 2, seuil: 7, evals: [
            { id: "e1", name: "Exercices", type: "Exercices", coef: 20, detail: "La première section de chaque TP mets en pratique un AAV de l’ECUE, obtenir 100% sur les tests de cette section garanti une note ≥12. Elle correspond au temps de travail attendu (environ 6h). La seconde section est pour ceux qui souhaitent aller plus loin et dépasser les objectifs, elle permet d’atteindre la note maximale mais ne sont pas requises pour valider l’ECUE." },
            { id: "e2", name: "TP en condition d'examen", type: "Examen", coef: 20 },
            { id: "e3", name: "Examen final", type: "Examen final", coef: 60, detail: "Examen en salle machine d’évaluation de l'ensemble des AAVs de l’ECUE" },
          ] },
          { id: "PR_LSBC", name: "Logique Séquentielle", coef: 2, seuil: 5, evals: [
            { id: "e1", name: "Test Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen", type: "Examen", coef: 90 },
          ] },
          { id: "PR_MEM", name: "Mémoires", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Test Moodle", type: "Devoir maison", coef: 10 },
            { id: "e2", name: "Examen", type: "Examen", coef: 90 },
          ] },
        ] },
        { id: "JEU3D", name: "Jeu 3D", type: "sae", ects: 2, ecues: [
          { id: "PC_J3D_PL2", name: "Piloter Novice - SAE PC Jeu3D", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Soutenance sur grille critériée", type: "Face à face d'évaluation", coef: 100, detail: "Soutenance sur grille critériée, niveau « Attendu » à atteindre pour chaque ligne de la grille critériée pour validation" },
          ] },
          { id: "PC_J3D_PR1", name: "Produire Néophyte - SAE PC Jeu3D", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Soutenance sur grille critériée", type: "Face à face d'évaluation", coef: 100, detail: "Soutenance sur grille critériée, niveau « Attendu » à atteindre pour chaque ligne de la grille critériée pour validation" },
          ] },
          { id: "PA_J3D_PL2", name: "Piloter Novice - SAE PA Jeu3D", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Soutenance sur grille critériée", type: "Face à face d'évaluation", coef: 100, detail: "Soutenance sur grille critériée, niveau « Attendu » à atteindre pour chaque ligne de la grille critériée pour validation" },
          ] },
          { id: "PA_J3D_PR1", name: "Produire Néophyte - SAE PA Jeu3D", coef: 1, seuil: 5, evals: [
            { id: "e1", name: "Soutenance sur grille critériée", type: "Face à face d'évaluation", coef: 100, detail: "Soutenance sur grille critériée, niveau « Attendu » à atteindre pour chaque ligne de la grille critériée pour validation" },
          ] },
        ] },
        { id: "PPEX1", name: "PPEX 1", type: "sae", ects: 1, ecues: [
          { id: "PR1", name: "Produire Néophyte - SAE MiniMake", coef: 1, seuil: 10, evals: [
            { id: "e1", name: "Rendu sur intra", type: "Exercices", coef: 100 },
          ] },
        ] },
        { id: "PFA", name: "PFA", type: "sae", ects: 1, ecues: [
          { id: "CONCEVOIRNEOPHYTESAEPROBABILITEFINANCEETASSURANCE", name: "Concevoir Néophyte - SAE Probabilité Finance et Assurance", coef: 1, seuil: 10 },
        ] },
        { id: "OBJECTIFMARS", name: "Objectif Mars", type: "sae", ects: 1, ecues: [
          { id: "PRODUIRENEOPHYTESAEPROBABILITEFINANCEETASSURANCE", name: "Produire Néophyte - SAE Probabilité Finance et Assurance", coef: 1, seuil: 10 },
          { id: "CONCEVOIRNEOPHYTESAEOBJECTIFMARS", name: "Concevoir Néophyte - SAE Objectif Mars", coef: 1, seuil: 10 },
          { id: "AGIRNEOPHYTESAEOBJECTIFMARS", name: "Agir Néophyte - SAE Objectif Mars", coef: 1, seuil: 10 },
        ] },
      ],
    },
  ],
};
