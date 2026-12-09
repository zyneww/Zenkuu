# Security & privacy

ZENKUU minimizes risk by design: the platform never handles user funds, payment credentials, or private keys.

## Account protection

* **Modern authentication** — Powered by **Better Auth** with `HttpOnly` session cookies, CSRF protection, and secure password hashing.
* **Passwordless sign-in** — Short-lived 6-digit email OTP codes.
* **Full control** — Update your password, manage active sessions, or delete your account anytime from `/settings`.

## Application security & privacy

* **Strict HTTP headers** — `Strict-Transport-Security` (HSTS), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone, geolocation disabled), and `Content-Security-Policy` against clickjacking.
* **Rate limiting** — Abuse protection across all internal API routes.
* **Privacy-first browsing** — No personal data resale and protected external links (`rel="noopener noreferrer"`).
