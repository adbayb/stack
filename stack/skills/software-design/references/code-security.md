# Code: Security

Apply at every trust boundary and in generated code. Sections follow the OWASP Top 10:2025 categories, which raise awareness but do not form a complete checklist: repository and organization security rules still apply. Skip controls for surfaces the change does not have.

## Access control (A01)

- Authenticate callers where required, then authorize the operation and the target resource, including tenant and ownership scope, on the server. Deny missing or ambiguous authority. A valid identifier, a hard-to-guess URL, a hidden UI control, a client-side check, or CORS is not permission.
- Place each check once: the handler, driver adapter, or controller authenticates and passes the caller as plain data; the flat behavior, use case, or interactor authorizes the resource, so every entry point gets the same check. Scope the data query by owner or tenant where the store allows it.
- Apply least privilege to tokens, roles, scripts, and CI jobs.
- Protect cookie-authenticated state changes with framework CSRF protection or server-validated tokens; `SameSite` and CORS alone are insufficient. Never change state on `GET`.
- Redirect only to allowlisted or relative same-origin targets.
- Do not fetch arbitrary caller-supplied URLs (SSRF). When a request needs one, allow HTTPS only and the hosts the host configuration lists. Accept any public host only when the requirement is explicitly open-ended; say so in the closing note. In both cases, block loopback, private, link-local, and metadata addresses on the address actually connected to, and recheck or refuse every redirect.
- For untrusted paths, verify canonical containment and account for symlinks and check/use races; string prefixes alone do not prove containment. Keep file writes scoped to the narrowest path set.

## Configuration (A02)

- Ship secure defaults: no default credentials, debug endpoints, sample routes, or directory listings. A missing or invalid security setting stops startup instead of falling back to a weaker mode.
- Allow explicit CORS origins; never reflect an arbitrary origin together with credentials.
- For web hosts, set HSTS, `X-Content-Type-Options: nosniff`, and a CSP with `frame-ancestors`. CSP is defense in depth, not a replacement for safe rendering.
- Disable external entity resolution in XML parsers.

## Supply chain (A03)

- Lock dependency resolution and install from the lockfile. Before adding or upgrading a package, check its exact name, maintenance, advisories, and install scripts; remove unused ones.
- Pin third-party CI actions and images to an immutable reference.

## Cryptography and secrets (A04)

- Use TLS for traffic and the platform's or a maintained library's cryptography; never design algorithms or protocols. Use authenticated encryption, and never reuse a nonce with the same key.
- Hash passwords with a slow salted algorithm (Argon2id, scrypt, or bcrypt), never a general-purpose hash. Generate tokens with a cryptographically secure source, never `Math.random`, and compare secrets in constant time.
- Keep secrets out of code, browser bundles, URLs, logs, and error messages. Inject them at runtime from a secret store and rotate any that leak.
- Collect and retain only the sensitive data the current contract requires, and encrypt it at rest where its classification demands it.

## Injection (A05)

- Validate untrusted input (requests, CLI args, env, files, messages, third-party and model responses) once at the boundary: schema, allowed values, and size limits; fail fast with actionable errors. Validation does not replace safe APIs, and stripping characters is not a defense.
- Parameterize database queries and allowlist dynamic identifiers. Call processes with an argument array, never a shell string. Do not use `eval`, `new Function`, or user-controlled templates.
- Keep framework escaping on and encode for the output context. Never pass untrusted content to raw HTML APIs (`innerHTML`, `dangerouslySetInnerHTML`); when user HTML is required, use a maintained sanitizer. Reject `javascript:` URLs in links.
- Bind requests to an explicit list of fields, so callers cannot set `role` or `ownerId` (mass assignment). Reject `__proto__` and similar keys when merging untrusted objects.

## Insecure design (A06)

- For a sensitive flow (payment, sign-in, account recovery, export), name the abuse cases first and test the ones that matter: replay, skipped step, negative quantity, enumeration, excessive volume.
- Enforce business limits and step order on the server. Rate-limit expensive or guessable operations.
- For uploads, allowlist types by content rather than the declared type, limit size, generate the storage name, and store outside the web root.

## Authentication (A07)

- Prefer an approved identity provider or framework over custom authentication. Support multi-factor authentication where the risk warrants it, throttle attempts, and return the same response for an unknown account and a wrong password.
- Set session cookies `Secure`, `HttpOnly`, and an appropriate `SameSite`; rotate the identifier after sign-in or privilege change; invalidate it on sign-out and expiry.
- Verify a token's signature with a fixed algorithm, plus its issuer, audience, and expiry. Decoding is not verifying.

## Integrity (A08)

- Never deserialize untrusted data into executable or arbitrary types; parse to plain data and validate.
- Verify webhook signatures against the raw body and reject replays. Verify the checksum or signature of downloaded artifacts, and use subresource integrity for third-party scripts.

## Logging and alerting (A09)

- Record sign-in failures, denied access, privilege changes, and high-value actions with actor, action, resource, outcome, and time, so an alert can use them. Hosts and adapters emit these, not the domain (`code-style.md`).
- Redact credentials, tokens, and personal data before logging, and encode untrusted values so they cannot forge log lines.

## Exceptional conditions (A10)

- Fail closed: an error, timeout, or missing answer in an authorization, validation, or payment check denies the operation. Destructive operations with an ambiguous scope stop.
- Roll back or compensate partial work, release resources on every path, and bound memory, time, and retries (`design-principles.md`).
- Return a stable error code without stack traces, queries, or internal names; keep the cause in the protected log. One top-level handler per host catches what remains.

## Resources

Optional background: consult these only when in doubt about a rule above, which takes precedence.

- OWASP Top 10:2025: https://owasp.org/Top10/2025/
- OWASP Cheat Sheet Series, for implementation detail: https://cheatsheetseries.owasp.org/
