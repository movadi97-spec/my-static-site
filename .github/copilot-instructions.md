# Copilot instructions for this repository

## Project summary

- This is a mobile-first, Spanish-language PWA for the Algarrobo Norte 2027 mission.
- It is dependency-free: use browser APIs and plain HTML/CSS/JavaScript. Do not introduce a package manager or framework for routine changes.
- The root app must work offline and over `file://` as well as from an HTTP origin.
- Preserve Chilean Spanish copy, high-contrast/mobile styling, accessible controls, safe-area insets, and the existing UI structure unless the request explicitly changes them.
- Use current repository conventions and make the smallest complete change that preserves existing behavior.

## Repository map

- [`index.html`](../index.html): main PWA UI, campaign loading, rendering, contact registry, and manual update flow.
- [`Data/contenido_mision.json`](../Data/contenido_mision.json): source of truth for published campaign content.
- [`Data/contenido_mision.js`](../Data/contenido_mision.js): mirrored `window.MISION_DATA_FALLBACK` object for direct `file://` loading.
- [`sw.js`](../sw.js): service-worker precache and cache-first offline behavior.
- [`manifest.json`](../manifest.json): PWA install metadata.
- [`config/index.html`](../config/index.html): campaign editor, local drafts, JSON import/export, and publication UI.
- [`config/app-config.json`](../config/app-config.json): public owner, repository, branch, data path, and OAuth proxy configuration.
- [`backend/worker.js`](../backend/worker.js): OAuth, encrypted session tickets, destination checks, GitHub API calls, and repository dispatch.
- [`backend/wrangler.toml`](../backend/wrangler.toml) and [`backend/README.md`](../backend/README.md): Worker deployment configuration.
- [`.github/workflows/update-campaign.yml`](../.github/workflows/update-campaign.yml): dispatch receiver that validates and writes the published JSON.
- [`README.md`](../README.md) and [`MANUAL_DE_USUARIO.md`](../MANUAL_DE_USUARIO.md): deployment and user-facing behavior context.

## Architecture and data rules

- Treat [`Data/contenido_mision.json`](../Data/contenido_mision.json) as the source of truth.
- When campaign content changes, update both the JSON and [`Data/contenido_mision.js`](../Data/contenido_mision.js) fallback to the same JavaScript object.
- Do not duplicate campaign content as application constants in [`index.html`](../index.html); update the data sources and reuse existing render and clone helpers.
- Preserve `meta` and these required top-level arrays: `esquemaPuertaAPuerta`, `rutinaDiaria`, `distribucionDias`, `comisiones`, `cronogramaPrevio`, `modulosGuia`, `situacionesVisita`, `ritosLiturgia`, `cancionero`, and `faqFe`.
- Keep `meta.capillas` as an array of strings and preserve checked types, especially numeric `paso`/`numero`, boolean `esVersionBolsillo`, and array fields.
- Keep campaign validation consistent across [`index.html`](../index.html), [`config/index.html`](../config/index.html), [`backend/worker.js`](../backend/worker.js), and [`.github/workflows/update-campaign.yml`](../.github/workflows/update-campaign.yml).
- Preserve pending-field handling. Detect "por definir", "por confirmar", "por estimar", "por completar", and standalone "pendiente" consistently in the editor and PWA.
- Keep contact-registry data in `localStorage` under the existing keys; never send participant or contact records to GitHub or the backend.
- Keep publishing separate: [`config/index.html`](../config/index.html) administers and drafts content; [`index.html`](../index.html) downloads and applies published updates.
- Preserve the last valid locally applied campaign configuration. Invalid bundled or locally saved campaign data must not silently replace a valid fallback or show a success-shaped state.

## HTML, CSS, and JavaScript conventions

- Follow the existing IIFE pattern in inline scripts and reuse helpers such as `$()`, `escapeHtml()`, `cloneCampaignData()`, and `campaignDataError()`.
- Escape campaign and user text before inserting it into `innerHTML`; this includes JSON, localStorage, file imports, and URL-backed values.
- Preserve safe placeholder substitution for `[Nombre de familia]` and `[Nombre]`; show the placeholders visibly when no names are provided.
- Use browser-compatible APIs already used by the project. Do not add runtime dependencies, a framework, or a package/build runner for routine changes.
- Preserve keyboard and touch usability, visible focus states, labels, and small-screen layouts.
- Maintain existing Chilean Spanish action and status language.
- Do not collect or log participant details, contact records, OAuth tickets, GitHub tokens, session secrets, or private keys.
- Prefer preserving existing DOM IDs and event/listener structure when changing an editor or PWA screen.

## Offline and cache rules

- Preserve the PWA fallback order: fetch published JSON, then `window.MISION_DATA_FALLBACK`, then a clear user-facing error.
- Any campaign JSON or deployable PWA asset change requires bumping `CACHE_NAME` in [`sw.js`](../sw.js).
- Keep `PRECACHE_URLS` synchronized when a deployable asset is added or removed.
- Preserve same-origin checks and cache-first behavior in the service worker.
- Do not change service-worker navigation behavior so the app stops recovering to `./index.html` while offline.
- Verify direct `file://` behavior: the fallback script must load and the app must remain usable without a server.

## Publishing and backend rules

- Never commit OAuth secrets, GitHub private keys, session secrets, access tokens, or credentials.
- Limit [`config/app-config.json`](../config/app-config.json) to documented public fields; do not add secrets or private endpoints.
- Destination checks in [`backend/worker.js`](../backend/worker.js) must continue to require the configured owner, repository, branch, file path, and allowed origin.
- Preserve payload size, JSON shape, session expiration, OAuth state, and repository write-permission checks.
- Do not alter the `campaign-config-update` dispatch type or client payload without updating both the Worker and workflow.
- Keep Cloudflare APIs and secrets under [`backend/`](../backend/); do not expose credentials from static pages.
- Do not weaken CORS, OAuth state, return-URL, destination, session, or repository permission checks.
- Publication is asynchronous: the Worker dispatches GitHub Actions, and the workflow writes the JSON. Do not present dispatch acceptance as an immediate JSON update.

## Editing and validation

- Before finishing, validate every changed JSON file with:
  `python3 -m json.tool <file> >/dev/null`
- For campaign changes, compare the JSON and JS fallback objects with `json.load()`; do not add a test dependency.
- After campaign or PWA asset changes, bump `CACHE_NAME` in [`sw.js`](../sw.js).
- Start a local HTTP origin with `python3 -m http.server 8080`.
- At minimum verify `/` and `/config/` over HTTP. For PWA changes, use browser DevTools to verify the service worker and offline mode.
- For campaign changes, verify required lists, `meta.capillas`, field types, pending-field handling, JSON import/export, update application, and direct `file://` fallback.
- For backend or workflow changes, validate payload and configuration expectations without real OAuth credentials or tokens.
- There is no package/build/test runner in this repository. Run direct JSON checks and targeted manual browser verification; do not claim a build or test suite ran.
