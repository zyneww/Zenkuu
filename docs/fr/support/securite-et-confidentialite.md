# Sécurité et confidentialité

La conception de ZENKUU minimise par nature la surface de risque : la plateforme ne manipule ni fonds, ni moyens de paiement, ni clés privées.

## Protection des comptes

* **Authentification moderne** — Gestion des sessions par **Better Auth** avec cookies `HttpOnly`, protection CSRF et hachage sécurisé des mots de passe.
* **Connexion sans mot de passe** — Codes OTP à usage unique envoyés par e-mail avec expiration courte.
* **Contrôle total** — Vous pouvez modifier votre mot de passe, gérer vos sessions ou supprimer votre compte à tout moment depuis `/fr/parametres`.

## Sécurité applicative et vie privée

* **En-têtes HTTP stricts** — `Strict-Transport-Security` (HSTS), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (caméra, micro et géolocalisation désactivés) et `Content-Security-Policy` contre le clickjacking.
* **Limitation de débit** — Protection contre les abus sur toutes les routes API internes.
* **Respect de la navigation** — Aucune vente de données personnelles et liens sortants protégés (`rel="noopener noreferrer"`).
