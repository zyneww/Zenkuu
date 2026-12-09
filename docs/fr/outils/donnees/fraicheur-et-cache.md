# Fraîcheur, cache et temps réel

Pour concilier rapidité d'affichage, fiabilité et respect strict des quotas API, ZENKUU combine plusieurs niveaux de mise en cache et de rafraîchissement.

## Architecture à trois niveaux

1. **Temps réel (WebSocket)** — Sur les fiches crypto cotées sur Binance, le cours affiché dans l'en-tête se met à jour en direct sans recharger la page.
2. **Cache serveur partagé (TTL 180 secondes)** — Les classements, statistiques globales et historiques sont mis en cache côté serveur avec déduplication des requêtes simultanées (*in-flight deduplication*) et éviction LRU.
3. **Filet de sécurité (Stale-While-Revalidate)** — Si un fournisseur externe répond lentement ou subit une panne temporaire, ZENKUU sert la dernière donnée valide en cache (jusqu'à 6 heures maximum) plutôt que d'afficher une erreur brute, et rafraîchit en arrière-plan dès le retour à la normale.

## Rafraîchissement automatique dans l'onglet

La page d'accueil et les fiches d'actifs actualisent leurs données automatiquement toutes les trois minutes lorsque l'onglet est actif, et se mettent en pause lorsque l'onglet passe en arrière-plan afin d'économiser bande passante et batterie.
