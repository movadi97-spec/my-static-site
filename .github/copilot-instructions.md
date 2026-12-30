# Copilot instructions for this repository

## Project summary

- This is a mobile-first, Spanish-language PWA for the Algarrobo Norte 2027 mission.
- It is dependency-free: use browser APIs and plain HTML/CSS/JavaScript. Do not introduce a package manager or framework for routine changes.
- The root app is a static site and must remain usable offline and over `file://` as well as from an HTTP origin.
- Preserve Chilean Spanish copy, high-contrast/mobile styling, accessible controls, safe-area insets, and the existing UI structure unless the requested change explicitly alters them.

## Repository map

- [`index.html`](../index.html): main PWA UI and application logic.
- [`Data/contenido_mision.json`](../Data/contenido_mision.json): source of truth for published campaign content.
- [`Data/contenido_mision.js`](../Data/contenido_mision.js): direct-file fallback mirroring the JSON as `window.MISION_DATA_FALLBACK`.
- [`sw.js`](../sw.js): service-worker precache and cache-first offline behavior.
- [`manifest.json`](../manifest.json): PWA install metadata.
- [`config/index.html`](../config/index.html): campaign editor, import/export, and publishing interface.
- [`config/app-config.json`](../config/app-config.json): public repository and OAuth proxy configuration.
- [`backend/worker.js`](../backend/worker.js): Cloudflare OAuth and authenticated publication flow.
- [`backend/wrangler.toml`](../backend/wrangler.toml) and [`backend/README.md`](../backend/README.md): deployment setup.
- [`.github/workflows/update-campaign.yml`](../.github/workflows/update-campaign.yml): dispatch validation and JSON publication.

## Architecture and data rules

- Treat [`Data/contenido_mision.json`](../Data/contenido_mision.json) as the source of truth.
- When campaign content changes, update both the JSON and [`Data/contenido_mision.js`](../Data/contenido_mision.js) fallback to the same JavaScript object.
- Do not duplicate campaign content as application constants in [`index.html`](../index.html); update the data and let existing render functions consume it.
- Preserve `meta` and these required top-level arrays: `esquemaPuertaAPuerta`, `rutinaDiaria`, `distribucionDias`, `comisiones`, `cronogramaPrevio`, `modulosGuia`, `situacionesVisita`, `ritosLiturgia`, `cancionero`, and `faqFe`.
- Keep `meta.capillas` as an array of strings.
- Preserve pending-field handling. Detect terms such as "por definir", "por confirmar", "por estimar", "por completar", and "pendiente" consistently across the editor and PWA.
- Keep contact-registry records in `localStorage`; do not send them to GitHub or the backend.
- Keep publishing separate: [`config/index.html`](../config/index.html) administers content; [`index.html`](../index.html) downloads and applies published updates.

## HTML, CSS, and JavaScript conventions

- Follow the existing IIFE pattern in inline scripts and reuse helpers such as `$()`, `escapeHtml()`, and `cloneCampaignData()`.
- Escape campaign or user text before inserting it into `innerHTML`.
- Preserve safe placeholder substitution for `[Nombre de familia]` and `[Nombre]`.
- Use browser-compatible APIs already used in the project. Do not add runtime dependencies, a framework, or a package/build runner for routine changes.
- Preserve keyboard and touch usability, visible focus states, labels, and small-screen layouts.
- Maintain existing Chilean Spanish action and status language.
- Do not collect or log participant details, local contact records, OAuth tickets, GitHub tokens, or private keys.

## Offline and cache rules

- Preserve the fallback order: published JSON, then `window.MISION_DATA_FALLBACK`, then a clear user-facing error.
- Any campaign JSON or PWA asset change requires bumping `CACHE_NAME` in [`sw.js`](../sw.js).
- Keep `PRECACHE_URLS` synchronized when a deployable asset is added or removed.
- Preserve same-origin checks and cache-first behavior for the service worker.
- When changing fetch/update behavior, preserve the last valid locally applied campaign configuration.

## Publishing and backend rules

- Never commit OAuth secrets, GitHub private keys, session secrets, access tokens, or credentials.
- Limit [`config/app-config.json`](../config/app-config.json) to the documented public fields.
- Destination checks in [`backend/worker.js`](../backend/worker.js) must continue to require the configured owner, repository, branch, file path, and allowed origin.
- Preserve payload size, JSON shape, session expiration, OAuth state, and repository write-permission checks.
- Keep campaign validation consistent across [`index.html`](../index.html), [`config/index.html`](../config/index.html), [`backend/worker.js`](../backend/worker.js), and [`.github/workflows/update-campaign.yml`](../.github/workflows/update-campaign.yml).
- Do not alter the `campaign-config-update` dispatch type or client payload without updating both the Worker and workflow.
- Keep Cloudflare APIs and secrets in `backend/`; do not expose secrets or credentials from static pages.

## Editing and validation

- Before finishing, validate every changed JSON file with `python3 -m json.tool <file> >/dev/null`.
- For campaign changes, verify the JSON and JS fallback contain the same object:
  `python3 - <<'PY'` with `json.load()` comparisons is appropriate; do not add a new test dependency.
- After campaign or PWA asset changes, bump `CACHE_NAME` in [`sw.js`](../sw.js).
- Start a local HTTP origin with `python3 -m http.server 8080`.
- At minimum verify `/` and `/config/` over HTTP. Use browser DevTools to test the service worker and offline mode.
- For campaign changes, verify required lists, `meta.capillas`, pending-field handling, JSON import/export, and direct `file://` fallback.
- For backend or workflow changes, validate payload and configuration expectations without real OAuth credentials or tokens.
- There is no package/build/test runner in this repository. Report direct JSON checks and manual browser verification accurately; do not claim a build or test suite ran.
