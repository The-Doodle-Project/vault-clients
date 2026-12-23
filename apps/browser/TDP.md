# TDPVault browser extension

This is a fork of the Bitwarden browser extension (bitwarden/clients, tag `browser-v2026.11.0`), licensed GPL-3.0. Upstream license headers and the "(c) Bitwarden Inc." line in the About dialog are kept on purpose. We have no rights in the Bitwarden name or marks.

## Name

The product is **TDPVault**. English text says so in `src/_locales/en/messages.json`. The other languages stay as upstream wrote them in the sources; `scripts/tdp/brand-locales.mjs` puts our name in them after each build. `extName` must stay under 40 characters and `extDesc` under 112 (Safari).

## Server

The default server is **https://app.tdpvault.app**, set in `libs/common/src/platform/services/default-environment.service.ts`. Plain help links go to `https://tdpvault.app/how-it-works/`.

## After every build

1. `node scripts/tdp/brand-postbuild.mjs --icons-only apps/browser/build`: names, theme, links and the GPL text. Run it once per fresh build.
2. `node scripts/tdp/scan-upstream.mjs apps/browser/build`: fails on an upstream logo, colour, name or link. What may stay is listed there, each with a reason. CI runs it too.

## Turned off

- The phishing check. Its list lives on assets.bitwarden.com, which we do not call (`blocklistHosted` is false). Host our own list before turning it on.
- The Rate, Download apps and More from entries in Settings, until we have listings and other apps.

## Still upstream's

- Store art under `store/` and the unused Xcode project under `src/safari/`. Neither is in our packages; `safari.yml` builds its own project.
- Some promo and carousel pictures under `src/images/`. Check them by eye.

Store listing text and open questions: `docs/tdp/extension-listing.md` in the vault repo.
