# TDPVault browser extension

This is a fork of the Bitwarden browser extension (bitwarden/clients, tag `browser-v2026.11.0`), licensed GPL-3.0. Upstream license headers and the "(c) Bitwarden Inc." line in the About dialog are kept on purpose. We have no rights in the Bitwarden name or marks.

## Working name

The working product name is **TDPVault**. It is a placeholder and will change.

- Manifests do not hard-code it: `name`, `short_name` and `action.default_title` use `__MSG_extName__` / `__MSG_appName__`.
- The only places the literal name lives in this app are `src/_locales/en/messages.json` (every user-visible string) and `src/sidepanel-disabled.html` (`<title>`). To rename, search-and-replace `TDPVault` in those two files. `extName` and `extNameBeta` must stay under 40 characters (Safari).
- Other locales under `src/_locales/` still say "Bitwarden" and fall back to upstream text. They are untouched on purpose (English only for now).

## Server

One hosted server: **https://app.tdpvault.app**. The extension does not hard-code server URLs. Defaults for web vault, API, identity, icons, events and notifications live in `libs/` (environment service and region config), so they are a later-wave change (below).

Placeholder help URL used for plain help links in this app: `https://tdpvault.app/how-it-works/`.

## What later waves must do

Asset wave (do not edit here until the assets exist):

- Replace icons: `src/images/icon*.png` (16/19/32/38/48/96/128, `_gray`, `_beta`, `_locked` variants), `src/images/icon18_safari*.png`, `src/images/berry19.png`, `src/images/berry38.png`, `src/popup/images/logo-dark@2x.png`, `src/popup/images/logo-white@2x.png`.
- Replace store art: `store/icons/*`, `store/locales/en/assets/*`, `store/locales/en/screenshots/**`.
- Safari app icon: `src/safari/desktop/Assets.xcassets/AppIcon.appiconset/*`.
- Carousel and promo images: `src/images/at-risk-password-carousel/*`, `src/images/health-tab/*`, `src/images/new-experience/*`, `src/images/app-store.png`, `src/images/google-play.png`, `src/images/download-qr.png`.

Shared libs defaults (`libs/`, not touched by this wave):

- Default environment URLs (`vault.bitwarden.com`, `api.bitwarden.com`, `identity.bitwarden.com`, `icons.bitwarden.net`, `events.bitwarden.com`, notifications) set to the TDP server; remove region choice (US/EU).
- `@bitwarden/components` strings, product names in shared i18n, and `bwi` logo in shared components.
- Telemetry, event upload and update-check code paths.

Phishing blocklist: `src/dirt/phishing-detection/phishing-resources.ts` downloads from `assets.bitwarden.com`. Either host a copy on our server or disable the feature. It currently leaks a request to Bitwarden.

Store listings:

- Firefox gecko id `{446900e4-71c2-419f-a6a7-df9c091e268b}` (`__firefox__browser_specific_settings`) is Bitwarden's. Generate our own id before any AMO submission.
- Rewrite `store/locales/*/copy.resx` (listing text) and screenshots for Chrome Web Store, Edge Add-ons and AMO. Do not use "Bitwarden" in titles, keywords or descriptions.
- Safari: bundle ids and Xcode project under `src/safari/` still carry upstream names.
- Billing/Premium UI (`src/billing/`, "Premium" message keys) is untouched. Decide whether to hide it.

The manifests contain no `update_url`, no `externally_connectable` and no Bitwarden `host_permissions` (MV3 uses `https://*/*` and `http://*/*`).
