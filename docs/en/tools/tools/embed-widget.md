# Embeddable ticker widget

ZENKUU offers dedicated embed routes (`/embed/ticker` and `/embed/chart`) designed for `<iframe>` integration inside blogs, internal dashboards, and media sites.

## Integration example

```html
<iframe
  src="https://zenkuu.com/embed/ticker"
  width="100%"
  height="52"
  frameborder="0"
  loading="lazy"
  title="ZENKUU Live Market Ticker"
></iframe>
```

## Security policy

To prevent clickjacking, ZENKUU disallows framing across the main site (`frame-ancestors 'self'`). Only `/embed/*` routes explicitly allow external embedding (`frame-ancestors *`).
