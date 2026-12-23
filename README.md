# SALADE2FRUITS · V5.1

Le générateur et les résultats fonctionnent dans le navigateur. Cette révision corrige la reprise des contraintes du jour, la saisie séparée de plusieurs metcons, la comparaison des récupérations mesurées et corrigées, les départs de force trop rapprochés et la sauvegarde en cas de conflit entre onglets.

## Mise à jour et historique

Sur le site hébergé, la première ouverture lit les données disponibles dans le navigateur à cette adresse, en priorité celles de la V4.1. Les profils V1 et V2 sont également pris en charge. La V5.1 utilise ensuite sa propre clé s2f.app.v5. Les anciennes copies restent en lecture seule. La reprise conserve les séances, les favoris et le bilan en cours. Les deux sites ont des historiques distincts.

En cas de modification depuis un autre onglet, la sauvegarde de l’onglet resté en arrière est bloquée. Si le navigateur refuse l’écriture, garde le bilan ouvert et conserve les valeurs saisies avant de recharger. L’export des résultats ne comprend pas une séance en cours.

## Premier essai

Ouvre le fichier HTML autonome téléchargé dans un navigateur. Pour utiliser le dossier source, sers le fichier index.html avec ses ressources dans un dossier de test distinct. En fichier autonome, l’application utilise la clé locale s2f.app.v5.preview. Les données de la V4.1 restent séparées.

1. Dans **Activité → Progression**, touche **Voir un exemple de progression** pour explorer les vues Force et Metcon quand ton historique est vide. Cet exemple ne modifie aucune donnée.
2. Pour utiliser tes résultats, exporte une copie depuis **Profil → Exporter une sauvegarde** sur ton site habituel. Dans le fichier d’essai, choisis **Importer la V4.1** sur l’accueil ou **Profil → Restaurer une sauvegarde**. Une confirmation est requise. L’import remplace le profil et l’historique de l’essai. Termine d’abord toute séance en cours.
3. Depuis **Comment te sens-tu ?**, indique ton énergie, ton sommeil, ta motivation et les zones à écarter. Le bilan génère une nouvelle proposition. « Varier les mouvements » réduit la probabilité de retrouver les exercices de la veille. Les contraintes et les exclusions du profil restent prioritaires.
4. Avant de commencer, ouvre **Matériel à préparer**. Dans **Réglages du chrono**, choisis un départ à 3, 5, 10 ou 15 secondes. La voix est facultative et dépend des voix locales de l’appareil. Le mode silencieux coupe la voix et les bips.
5. Pour une série, sélectionne la case de charge, puis utilise les touches − kg et + kg. Copier une série reporte la charge et les répétitions de la dernière série cochée sur la suivante. Coche-la quand elle est terminée.

## Lire les résultats

- **Force** indique le meilleur résultat par bloc et le volume par groupe principal. Le RIR est le nombre de répétitions encore possibles à la fin de la dernière série. La comparaison de répétitions utilise le même mouvement, le même type de bloc, la même méthode, la même charge, le même tempo enregistré et le même RIR. Les anciennes données sans RIR alimentent les records.
- **Metcon** présente les temps d’effort et de récupération issus de « Tour terminé ». Sans mesure, le repos déclaré au bilan est identifié comme tel. L’écart est calculé par rapport au repos visé. Les durées cumulées utilisent les chronos des blocs réellement effectués.
- **WOD repères** propose six tests de 12 min dans une séance de 35 min, ou un repère personnel depuis le détail d’une activité terminée. Les comparaisons portent sur le metcon. Conserve les mêmes consignes et les mêmes charges. Les séances partielles, les ajustements en cours de bloc détectés et les relevés incomplets sont écartés. Le contexte de la séance et la fatigue peuvent varier.
- Pour un AMRAP, saisis tours et répétitions. Pour un For Time, termine le bloc au dernier tour et confirme le nombre de tours au bilan. En EMOM, E2MOM et E3MOM, mesure chaque passage. Le bilan donne priorité à la régularité des efforts.

## Confidentialité

Le code à six chiffres masque l’application sur ce navigateur au rechargement et au verrouillage manuel. Le stockage local reste en clair. Cette option ne remplace pas un contrôle d’accès au site. Le code est propre au navigateur et reste hors des sauvegardes.

L’export chiffré est facultatif. Conserve séparément le mot de passe, nécessaire pour relire le fichier. L’export en clair est également disponible. Une invitation à sauvegarder apparaît après trois séances sans export. Les sauvegardes contiennent les résultats enregistrés, les favoris et le profil. Le chrono actif est exclu. Il n’y a pas de synchronisation automatique entre appareils. Ne publie jamais tes sauvegardes.

## Planifier sa progression

Dans « Programme », sélectionne une semaine pour consulter son contenu. L’aperçu laisse la séance du jour intacte. « Début du cycle » permet de choisir le lundi de référence. Sans date personnalisée, la première séance maison terminée sert de repère. Une nouvelle semaine commence le lundi et le cycle reprend après six semaines.

1. Calibration des charges et des temps.
2. Volume supplémentaire si le dernier effort le permet.
3. Palier de charge suivant quand il est disponible et adapté au dernier résultat.
4. Intensification avec des cibles plus exigeantes.
5. Consolidation et possibilité de refaire un entraînement de référence depuis « Activité ».
6. Décharge avec moins de travail et davantage de récupération.

La cible varie selon l’objectif hebdomadaire de trois ou quatre séances, la semaine, l’énergie et les efforts récents. Les séances partielles et en box ne comptent pas dans le nombre de séances maison terminées. « Box demain » limite la cible à 7/10 et réduit le volume proposé.

## Ajuster la séance

- En force classique, priorité aux mouvements polyarticulaires. Les exercices d’isolation sont surtout proposés en renforcement. Une séance centrée sur les bras ou le tronc reste possible.
- Avant de commencer, « Variante » propose un tempo, une pause, une répétition et demie ou une version unilatérale selon l’exercice et l’équipement. La charge d’une nouvelle variante est libre.
- La sélection du stimulus dans « Personnaliser » guide le choix des mouvements et du format automatique. Un format explicitement choisi dans les options avancées reste prioritaire.
- La fiche du metcon contient les repères estimés et « Stratégie et variantes ». Les consignes pour un effort chronométré respectent la durée initiale. Les temps de travail et les temps de repos réels peuvent varier.
- Pendant la force, « Ajuster · RIR » concerne les répétitions qu’il serait encore possible de faire. Enregistre aussi les séries effectivement réalisées et les charges pour les séances futures.
- En EMOM, E2MOM et E3MOM, utilise « Tour terminé » dès la fin de chaque effort. Le bouton indique le repos disponible, sans interrompre le chrono. Après trois mesures consécutives du même côté de la cible (au minimum un passage par mouvement pour un EMOM), le coach peut proposer un réglage si l’écart est suffisant et qu’il reste un tour. Les modifications nécessitent un choix de ta part. Tu peux conserver le volume ou le personnaliser.
- Le bilan permet de renseigner la difficulté et le repos moyen. Dans « Activité », « Renseigner mon ressenti » complète les données. « Adapter cette séance » crée une nouvelle proposition. « Refaire à l’identique » réutilise la prescription enregistrée. Les éventuels changements intervenus au cours du bloc figurent dans son compte rendu.

## Pendant la séance

Utilise le site depuis ton navigateur ou son raccourci installé.

1. Choisis « Personnaliser » pour régler le temps, le bloc de force et les contraintes du jour. Une séance automatique ou hybride inclut force, metcon et renfo. Les séances spécialisées restent disponibles sur demande.
2. La durée inclut les transitions. La course se fait avant ou après, et peut être incluse ou ajoutée. L’échauffement, le retour au calme et le finisher sont en supplément.
3. Depuis la séance, utilise le crayon pour modifier un mouvement, la charge par haltère, les répétitions, le tempo ou une note. Le bouton « Bloc » donne accès aux séries, au repos et aux autres réglages du bloc. Les intervalles chronométrés suivent la durée de leur format.
4. Si tu ajoutes ou retires un bloc, le bas de la page propose de rééquilibrer le temps des blocs disponibles ou de garder la nouvelle durée. Les blocs passés, en cours ou verrouillés gardent leur durée lors d’un rééquilibrage.
5. Le chrono reste visible pendant le défilement. Touche « Bloc en cours » pour revenir à l’effort en cours. Les modifications et la saisie des séries laissent le chrono tourner. Utilise « Pause » pour arrêter le décompte. Valide les changements avant la fin du bloc concerné.
6. Si tu as déjà choisi un finisher, tu peux le lancer, le changer ou passer directement au bilan. Sinon, tu peux encore en choisir un à ce moment-là. L’attente sur cet écran ne compte pas dans le temps d’entraînement.
7. Le bilan permet de corriger les performances, le ressenti et les notes avant l’enregistrement.

## Réglages et données

Les haltères sont réglables jusqu’à 10 kg, puis disponibles par paires de 12,5, 15, 17,5, 20 et 25 kg. Le profil propose aussi le banc, les élastiques, la kettlebell de 20 kg et la box de 24 pouces. Dans « Profil », active le mur et l’espace au sol s’ils sont disponibles. La corde s’active au cas par cas.

Les données sont conservées dans le navigateur, séparément par appareil, profil et adresse. Aucune séance n’est envoyée par l’application vers un serveur. Les démonstrations vidéo disponibles ouvrent YouTube. Les navigateurs peuvent suspendre les signaux sonores en arrière-plan.

Les séances enregistrées en V1 conservent leur structure d’origine. Conserve les sauvegardes JSON hors de tout dépôt public.

## Fichiers

Cette version utilise HTML, CSS et JavaScript sans étape de compilation. Pour un hébergement ultérieur, conserve les fichiers à la racine du dossier et sers-les en HTTPS pour l’installation et la mise en cache. Ce dossier ne contient aucune sauvegarde personnelle. La reprise automatique est prévue à adresse identique et en dehors du fichier d’essai.

La police Inter est fournie sous licence SIL Open Font License, reproduite dans OFL.txt.
