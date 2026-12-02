# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ioBroker.web is a web server adapter for ioBroker (home automation platform). It provides an Express 5 HTTP server that serves static files, handles authentication via Passport.js, exposes a REST API for state read/write, and supports real-time WebSocket communication. Other ioBroker adapters can extend it via the web extensions system.

## Commands

### Build
```bash
npm run build              # Full build: TypeScript backend + all React frontends
npm run build-backend      # Backend only: TypeScript compile + copy i18n files
```

Individual frontend build steps (via tasks.ts):
```bash
npm run 0-clean            # Clean admin build artifacts
npm run 1-npm              # Install src-admin dependencies
npm run 2-build            # Build admin React app (Vite)
npm run 3-copy             # Copy admin build to admin/
npm run 4-login            # Build login page (src-login -> www/login/)
npm run www                # Build welcome page (src-www -> www/)
```

### Test
```bash
npm test                   # Integration tests (Mocha + Axios, HTTP-level)
npm run test:integration   # Same as above
npm run test:package       # Validate io-package.json structure
```

Tests use `@iobroker/legacy-testing` to spin up a real ioBroker instance. The first test in the suite has a 29-second startup delay. No unit test framework is used.

### Lint
```bash
npm run lint               # ESLint across all 4 projects (src, src-admin, src-login, src-www)
```

ESLint uses `@iobroker/eslint-config` (flat config). Each sub-project has its own `eslint.config.mjs`.

### Install all dependencies
```bash
npm run npm                # Runs npm install in root + all 3 frontend sub-projects
```

## Architecture

### Backend (`src/` -> `build/`)

- **`src/main.ts`** - Single-file adapter (~2800 lines). Exports `WebAdapter` class extending `Adapter` from `@iobroker/adapter-core`. Contains all server logic: Express setup, authentication, routing, WebSocket distribution, extension loading.
- **`src/lib/utils.ts`** - Link replacement utilities for adapter instance URLs.
- **`src/types.d.ts`** - TypeScript interfaces (ExtAPI, WebAdapterConfig, etc.).
- **`src/i18n/`** - Backend translation files (copied to `build/i18n/` during build).

TypeScript compiles with `tsconfig.build.json` (extends `tsconfig.json` but enables emit). Target: ES2022, module: Node16, strict mode.

### Frontend Sub-Projects

Three independent Vite + React apps, each with their own `package.json` and `node_modules`:

| Source | Build Output | Purpose |
|--------|-------------|---------|
| `src-admin/` | `admin/` | Adapter settings UI (Material UI) |
| `src-login/` | `www/login/` | Login page |
| `src-www/` | `www/` | Welcome/intro page with adapter list |

### Web Server Stack

- **Express 5** with compression, body-parser, cookie-parser middleware
- **Passport.js** with LocalStrategy for authentication
- **express-session** with custom ioBroker Store
- **WebSocket**: always the integrated socket of `@iobroker/ws-server-library` (pure web sockets, or none with `socketio: 'none'`); socket.io and the socket of another instance are no longer supported, an older setting for one gets the integrated socket
- **`@iobroker/webserver`** handles SSL, Let's Encrypt, OAuth2

### Key Routes

- `GET /state/:stateId` - Read state value (returns plain value or JSON)
- `POST /state/:stateId` - Write state value (accepts text/plain or JSON body)
- `GET /object/:objectId` - Read objects (pattern with wildcards supported); always returns an array. By default each object contains only `_id`, `type`, `common`. Query params: `type` (filter by object type — defaults to `state`; pass `all` for every type), `commonType` (filter by `common.type`), `depth` (absolute max dot-separated parts in IDs — with this set, deeper matches yield synthetic `type: "virtual"` placeholders at exactly that depth), `extended` (include `acl`, `from`, `ts`, `user`, `enums`, `_rev`, ...), `native` (include `native` part), `system` (include `system.*` / `script.*` namespaces — hidden by default). Disabled by `disableObjects` config option.
- `GET /adapter/:name/*` - Serve other adapter's admin files
- `GET /` - Welcome page (index.html with injected settings)
- `GET /config.json` - Web adapter settings for frontend consumption
- `GET /sso`, `GET /sso-callback`, `POST /sso-token` - OpenID Connect single sign-on; only exist when `auth` and `ssoActive` are on and issuer and client ID are set (routes come from `@iobroker/webserver`)

### Single sign-on (OIDC)

The OIDC client is the one of `@iobroker/webserver` (`oidc` and `ssoHandoff: 'code'` options of `createOAuth2Server`, see `initAuth()` and `getOidcConfig()` in `src/main.ts`). The identity (`sub`) is matched with `common.externalAuthentication.oidc.sub` of an existing user; web never creates users or links. SSO and the user list exclude each other: `getOidcConfig()` returns nothing while `userListEnabled` is on (SSO stays off, the user list still applies, `initAuth()` logs a warning), and the settings UI lets only one of them be switched on. Reason: "access web interface as" would put another user into the token, and tokens are valid for admin and every other adapter as well. The login page (`src-login`) shows the SSO button when `@@loginSso@@` is true and exchanges `?ssoCode=` via `POST /sso-token`. `test/testOidc.js` runs against a fake identity provider.

### Two-factor authentication (TOTP)

Done by `@iobroker/webserver` (`src/lib/totp.ts` there): the secret is stored encrypted in `common.externalAuthentication.totp` of the user and set up in admin (routes `/2fa/*`, which web serves as well). `/oauth/token` takes `otp`. Web's own login paths go through `checkUser()` with an `otp` argument: `undefined` (basic authentication, sockets) refuses users with a second factor, `''` asks for it. The login form (`POST /login`) answers with a redirect to the login page with `?otp=<ticket>` (`otpTickets`, 5 minutes), and the page posts `otpTicket` + `otp`; `/loginApp` answers `401 {error: 'otp_required' | 'otp_invalid'}`. `test/testTotp.js` covers it.

### Extensions System

Other adapters register as web extensions via `webExtension` in their `io-package.json`. The `WebAdapter` loads them in `getExtensionsAndSettings()` and starts each one with `startExtension()`. An extension does not get the Express app itself but a proxy of it whose routes land in a router of its own (`src/lib/extensions.ts`); `ExtensionRouters` dispatches to these routers behind web's own routes, so an extension can be stopped (`stopExtension()`) by dropping its router. Changes of an extension's instance object go through `applyExtensionChange()`: ignored when nothing relevant changed, started/stopped/reloaded in place for extensions that set `supportsHotReload`, otherwise web restarts.

Subscriptions are shared through `src/lib/subscriptions.ts`: js-controller keeps one database subscription per pattern for the whole process, so web counts the holders per pattern. The constructor replaces web's own `(un)subscribe…` methods (caller `web`); the socket server and every extension get a proxy of the adapter (`adapterFor(name)`) with their own caller, and `stopExtension()` releases what an extension still holds. The proxy binds all other methods to the real adapter, because js-controller's `Adapter` uses `#private` fields.

### Build Pipeline (`tasks.ts`)

Uses `@iobroker/build-tools` for React builds with Vite, HTML patching, and file copying. The `prepublishOnly` script runs `node tasks.ts` (full build; executed by Node's native TypeScript type stripping) before npm publish.

## Configuration

- **Default port:** 8082
- **Adapter metadata:** `io-package.json` (adapter type, dependencies, default settings)
- **Node.js requirement:** >= 22.19.0
