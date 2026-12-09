# Widget bandeau intégrable

ZENKUU propose des vues d'intégration dédiées (`/embed/ticker` et `/embed/graphique`) conçues pour être affichées dans une `<iframe>` sur un blog, un tableau de bord interne ou un site média.

## Exemple d'intégration

```html
<iframe
  src="https://zenkuu.com/fr/embed/ticker"
  width="100%"
  height="52"
  frameborder="0"
  loading="lazy"
  title="Cours en direct ZENKUU"
></iframe>
```

## Politique de sécurité

Par mesure de protection contre le *clickjacking*, l'ensemble du site ZENKUU interdit l'intégration en iframe (`frame-ancestors 'self'`). Seules les routes `/embed/*` autorisent explicitement l'affichage embarqué (`frame-ancestors *`).
