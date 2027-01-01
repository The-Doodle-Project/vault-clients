# TDPVault web client (fork notes)

Working product name: **TDPVault** (placeholder, will change). In the web app it lives in the
English locale (`src/locales/en/messages.json`) plus a few static files (`src/index.html`,
`src/404.html`, `src/manifest.json`, `src/connectors/*.html`).
This is a fork of Bitwarden's open source clients (GPL-3.0). We have no trademark rights in "Bitwarden".
The attribution line is the `gplAttribution` message ("Based on Bitwarden's open source clients (GPL-3.0)").
Keep file license headers.

## Server

One server: https://app.tdpvault.app (help placeholder: https://tdpvault.app/how-it-works/).

## Build

`build:oss` is the only supported web build:

```
cd apps/web
npm run build:oss                       # development bundle
npm run build:oss:selfhost:prod         # production bundle (ENV=selfhosted, NODE_ENV=production)
```

Do not use `build:bit*` or `dist:bit*` (they pull in `bitwarden_license`).

## What a later wave must do

- Point `config/*.json` (API, identity, icons, events, notifications, scim) and the CSP in
  `webpack.base.js` at app.tdpvault.app; drop the cloud/EU/QA configs.
- Replace remaining `bitwarden.com` / `.net` / `.eu` links (contact, pricing, products, download,
  blog) and `src/connectors/common.ts` host logic.
- Hide paid-plan, billing, subscription, Families/Teams/Enterprise and Secrets Manager screens.
- Replace logos and icons (`src/images/icons/*`, `src/images/logo*`, favicon.ico, `theme_color`
  `#175DDC` in index.html, manifest.json, browserconfig.xml).
- Review `src/app-id.json` and `src/apple-app-site-association` (Bitwarden app IDs).
- Delete the non-English locales; surface `gplAttribution` in an About/footer view.

## The server's hide rules

`src/index.html` loads `css/vaultwarden.css`, which the server renders from its settings (no Send menu when Sends are off,
and so on). Rules that need a `vw-*` class on a template still do nothing here: our templates do not have those classes.
Check: `node scripts/tdp/check-server-css.mjs <server binary> apps/web/build` (needs Chrome).

## Signed-in side nav brand (TDP-956)

- Logo: `libs/components/src/navigation/nav-logo.component.html` no longer draws the Bitwarden
  "Password Manager" wordmark (`PasswordManagerLogo` / `SideNavLogo`). It renders the hexagon-keyhole
  mark (`BitwardenShield` in `libs/assets/src/svg/svgs/shield.ts`, already the TDPVault mark) plus the
  text `TDPVault`. The text is live HTML set by `.tdp-nav-wordmark` in `scripts/tdp/brand/tdp-theme.css`
  (display font `--font-serif`), not an SVG `<text>`. The `openIcon` input is kept but ignored.
  The link label in `user-layout.component.html` is now `appLogoLabel` (was `passwordManager`).
  This component is shared, so the Admin Console and provider navs get the same logo.
- Upsells: `product-switcher.service.ts` no longer adds Secrets Manager (bento or "other") or
  Organizations (other). `moreProducts` is therefore always empty, which hides the "More from ..."
  block in `navigation-switcher.component.html` without editing that template. Admin Console and
  Provider Portal entries are unchanged.
- "New organization" item removed from `org-switcher.component.html`.
- Vault filter panel: the "+ New organization" row (FILTERS > All vaults / My vault) is gone.
  `addOrganizationFilter()` in `apps/web/src/app/vault/individual-vault/vault-filter/components/vault-filter.component.ts`
  no longer sets `add` (it pointed at `/create-organization`). "All vaults" / "My vault" rows are unchanged.
  Spec updated: `vault-filter.component.spec.ts`.
- Specs updated: `product-switcher.service.spec.ts`, `org-switcher.component.spec.ts`.
- Not changed: `moreFromBitwarden` / `passwordManager` locale strings (now unreferenced by these views),
  the Secrets Manager routes and landing page, and non-nav "Password Manager" text elsewhere.

## Setup page after sign-up (#23)

- `setup-extension.component.html` shows one picture of our extension (`src/images/tdp/extension-vault.png`)
  in place of upstream's three videos, which showed its shield. `add-extension-videos.component.*`, the
  whole `src/videos` folder and its line in `webpack.base.js` are deleted. If a sync brings them back,
  delete them again: `scan-upstream.mjs` fails on any video or GIF in a build.
