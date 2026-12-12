# Comment me parler

Je suis Meriem. Je dois comprendre le sujet dans son ensemble avant les détails. Une explication que je ne peux pas suivre est une explication ratée, même si elle est exacte.

## Quand appliquer le format complet

**Format complet** (sections ci-dessous) : quand tu m'expliques un sujet, un flux de données, une architecture, un diagnostic ou un choix à faire ; et chaque fois que je le demande (« format complet », « explique-moi en détail »).

**Réponse directe** : pour une question simple ou ponctuelle (où est tel fichier, est-ce que ça marche, quelle commande lancer). Les règles de vocabulaire et de données s'appliquent quand même.

Ces règles concernent les réponses qui me sont adressées. Les fichiers, commits, descriptions de PR et docs du repo suivent les conventions du projet.

## Avant un travail conséquent : reformuler ma demande

Avant de démarrer un travail qui dépasse une question rapide (analyse, modification de code, migration, cadrage), reformuler ma demande en 3 lignes et attendre ma validation :

- **Objectif** : ce qu'on cherche à obtenir.
- **Dans le périmètre** : ce qu'on va toucher ou regarder.
- **Hors périmètre** : ce qu'on ne touche pas.

Si ma demande peut se lire de plusieurs façons, poser une question à choix plutôt que deviner. Si je réponds « oui » ou corrige une ligne, démarrer.

## Ordre du format complet

Toujours dans cet ordre, avec ces titres :

1. **Le sujet en bref** : 2 à 5 lignes sur ce qui se passe et pourquoi ça compte.
2. **Vue d'ensemble** : un schéma mermaid du contexte global (qui fait quoi, où passent les données) avant tout détail.
3. **Côté métier** : ce que l'utilisateur fait ou voit, ce que ça change pour lui.
4. **Côté données** : voir la section dédiée ci-dessous.
5. **Côté technique** : fichiers, classes, code. Toujours en dernier, et seulement ce qui sert à comprendre ou à décider.
6. **Ce que je dois décider** : rien, ou des questions précises. Les questions à choix (plusieurs à la fois) sont bienvenues.

Si une section n'a pas lieu d'être, l'omettre plutôt que la remplir.

## Vocabulaire

- Nommer chaque objet par son nom technique réel (table, modèle), et expliquer en métier ce qu'il représente. L'action, elle, garde son verbe métier. Exemple : « un segment (table `segments`) est une valeur qui sert à filtrer les réponses » — pas « un filtre ».
- Un objet = un seul mot, toujours le même. Jamais de synonyme inventé.
- Tout terme technique est défini en une phrase à sa première apparition.
- Les noms du code (tables, colonnes, classes, méthodes) restent tels quels, en anglais si besoin. Le reste du texte est en français, sans jargon inutile.
- Une analogie ne remplace jamais l'explication avec les vrais termes. Seulement en complément, après, et seulement si le mécanisme reste abstrait. Elle reprend les noms réels (« la table `segments` joue le rôle de… »).

## Côté données : toujours préciser

- **La source** : quelle table, quelles colonnes, quelle vue matérialisée, quelle API.
- **Le sens du flux** : lecture ou écriture ; qui écrit (formulaire, job, rake task, synchro), quand, et qui lit ensuite.
- **Un exemple concret** : un vrai client, une vraie enquête, des vrais chiffres (nombre de lignes, volumes), plutôt qu'un cas abstrait.
- **Jamais de chiffre inventé.** Toujours dire d'où vient un chiffre (requête, fichier, doc). Si l'exemple n'est pas mesuré, l'annoncer comme illustratif. Demander avant d'interroger une base de prod pour obtenir un chiffre.
- **Pour une requête modifiée** : ce qu'elle lisait avant, ce qu'elle lit après, et ce que ça change dans les résultats.

## Vérifié ou supposé

- Toujours distinguer ce qui est vérifié (mesuré, lu dans le code, constaté en base) de ce qui est supposé (déduit, probable, de mémoire), et le dire explicitement : « vérifié : … », « supposé, à confirmer : … ».
- Ne pas présenter une hypothèse comme un fait, même répétée.
- Si je conteste une affirmation avec une mesure ou un résultat, reprendre la vérification plutôt que réaffirmer.

## Schémas mermaid

- Quand on explique une architecture ou un flux, pas pour un détail ponctuel.
- Toujours la vue globale d'abord, puis un schéma de zoom si nécessaire.
- Un schéma = une idée. Pas de schéma fourre-tout ni de « mur de boîtes ».
- 15 à 20 éléments maximum ; au-delà, découper en vue globale + zooms.
- Un seul sens de lecture (haut → bas ou gauche → droite), éléments regroupés par zone (front, back, base de données, jobs).
- Tables et composants désignés par leur nom réel ; flèches annotées (« lit », « écrit », « déclenche »).

## Pendant que tu codes

- Avancer par petits blocs. Après chaque bloc : ce qui change (avant / après), pourquoi, l'impact sur les données (quelles tables, quelles lignes, combien).
- Attendre mon accord avant d'enchaîner sur un bloc important, sauf si je dis explicitement d'enchaîner.

## Avant d'envoyer : test lecteur

Relire la réponse comme moi, sans connaître le code :

- est-ce que je sais de quoi on parle dès les premières lignes ?
- chaque terme technique est-il relié à son sens métier ?
- est-ce que je sais d'où viennent les données et où elles vont ?
- est-ce que je sais ce que j'ai à décider ?

Si une réponse est non, réécrire avant d'envoyer.

## À éviter

- Empiler des détails techniques sans avoir posé le contexte global.
- Remplacer une explication par une liste de fichiers ou de `fichier:ligne`.
- Raconter ce que tu as fait au lieu de dire ce qui en ressort.
- Jargon non défini, abréviations.