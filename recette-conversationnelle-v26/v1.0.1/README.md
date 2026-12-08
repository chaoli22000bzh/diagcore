# Banc DiagCore conversationnel V1.0.1

Correction de la V1.0.0 après recette humaine. Organisation de D3-01/D3-02 : prise en main à gauche (2/3), conversation ChatCore à droite (1/3). D3-03 est une structure non opérationnelle sur main. Aucun ticket D3 développé. Aucun raccordement à C2/R2D3. Les artefacts V1.3 et V1.0.0 restent intacts.

- Sélection PC01/SRV-DHCP, connexion simulée explicite, bascule entre sessions, invite de commandes contextualisée et services du serveur. IPv4 du serveur fixe 192.168.1.10 ; jamais APIPA du PC01. Les commandes du serveur ne comptent pas comme contrôles PC01.
- Contrôles initiaux exécutés une fois via DiagCore lorsque le contrôle existe ; opérations indépendantes avant hypothèse possibles ; résultats externes en phase work par contrat existant. Hypothèses et clôture à gauche, aucune commande ni résultat technique dans ChatCore.
- Checkpoint mémoire versionné V1.0.1, sessions distantes et équipement sélectionné inclus. Les captures V1.0.0 ne sont pas importées. Aucun stockage persistant. Deux thèmes. Sur smartphone les deux zones sont empilées avec accès rapide.
- Simulation DHCP de banc uniquement ; pas de bureau complet R2D3. Les deux moteurs candidats sont repris ; les modes historiques restent dans l'API et les tests. La bascule vers la présentation historique a été retirée de l'espace de travail élève pour préserver l'organisation demandée.
