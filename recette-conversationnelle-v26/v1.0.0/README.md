# Banc DiagCore conversationnel V1.0.0

Prototype V26 indépendant, soumis à recette humaine. Les fichiers v1.3 historiques ne sont pas modifiés. Le candidat 1.4.0-v26.1 extrait la logique multi-interventions de V1.3 pour la partager entre deux présentations. Les fichiers ChatCore sont dérivés des sources V0.1.0 (commit 6daf345b96ce657e447f46d656859f5fcb5e7cbf), avec montage sur source externe, observations structurées, restauration et passage de l'animation. Les CSS historiques sont réutilisées. Le répertoire est autonome, sans dépendance distante. C2 et R2D3 non raccordés.

- index.html : démonstrateur DHCP fictif, dialogue et outils indépendants de la phase, choix clair/sombre et vue historique sur la même instance.
- tests.html : tests métier du banc ; tests-legacy.html : suite historique DiagCore V1.3 adaptée au chemin local du candidat.
- Capturer/restaurer : checkpoint versionné en mémoire de la page seulement. Le rechargement le perd. Aucun localStorage, IndexedDB, API ou serveur.
- Le serveur DHCP et le bail du poste sont indépendants ; démarrer le service ne répare pas automatiquement le poste. Le ping est un résultat du simulateur de banc, pas une preuve de conformité réseau R2D3.
- Les contrôles externes initiaux ne sont pas comptés comme contrôles DiagCore (contrat reportExternal existant). Ils sont possibles et leurs résultats sont visibles. Après hypothèse, les confirmations externes sont reportées sans réexécution.
- Les modes historiques arbre et vertical ancien restent accessibles par l'API candidate ; la nouvelle interface ne cible que le parcours multi-interventions.

Aucune intégration ni fusion ; aucune réussite Chromium/Firefox/smartphone annoncée avant recette.

La suite tests.html inclut également une vérification DOM de l'envoi direct, des observations techniques, de la bascule et de la reprise. La suite historique reste disponible à côté du banc.
