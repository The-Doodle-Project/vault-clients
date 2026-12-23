# TDPVault: changes in libs/

## Changed

- `libs/common/src/platform/services/default-environment.service.ts`: `PRODUCTION_REGIONS` is now one region
  (key `US`, kept so the `Region` enum and stored state still work) at `https://app.tdpvault.app`
  (`/api`, `/identity`, `/icons`, `/notifications`, `/events`; web vault and send on the bare host; scim null).
  EU and Gov definitions removed. Stored `EU`/`Gov` state falls back to self-hosted handling and then the default region.
  The `send.bitwarden.com` vanity special case in `getSendUrl()` was removed.
- `apps/web/config/cloud.json`, `euprd.json`: icons, notifications, scim and dev proxy URLs point at the pw host.
- Self-hosted / custom base URL code paths are untouched.

## Outbound calls to Bitwarden-hosted services (libs)

| file:line                             | what                                                                  | change                                                                                                                                                          | risk                                                                      |
| ------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| default-environment.service.ts:86     | api/identity/icons/notifications/events/scim/send/web vault base URLs | now the pw host                                                                                                                                                 | none expected; events goes to `/events/collect`, which Vaultwarden serves |
| autofill/constants/index.ts:194       | `DEFAULT_FILL_ASSIST_RULES_URL`                                       | none. It is a sentinel, never fetched. The real URL comes from server config `environment.fillAssistRules`, which Vaultwarden does not send, so no call is made | changing it would flip saved "Default" policies; leave                    |
| enums/feature-flag.enum.ts:158        | `PhishingDetection` default                                           | none, already `FALSE`; also needs server flag plus premium or org grant                                                                                         | none                                                                      |
| services/audit.service.ts:13          | `api.pwnedpasswords.com` (HIBP, third party, k-anonymity)             | none                                                                                                                                                            | not Bitwarden; only used on breach-check; decide product policy           |
| services/config/config-api.service.ts | `GET /config`                                                         | none, goes to our server                                                                                                                                        | none                                                                      |

No telemetry, crash reporting, analytics, update check or status-page URL exists in libs. The phishing blocklist URL and
update checks live in apps/ (not touched).

## Remaining Bitwarden references in libs (non-test)

- Help, marketing and legal links (`bitwarden.com/help/...`, `/terms`, `/privacy`, `/contact`, `/download`, `/blog`): about 70, left.
  Needs a separate pass once TDP help pages exist.
- `"homepage": "https://bitwarden.com"` in 17 libs `package.json` files, left.
- Comments and READMEs pointing at contributing/components.bitwarden.com, left.
- Billing keys (`stripeKey`, `braintreeKey`, `paypal`) in apps/web/config/cloud.json and euprd.json, left. Remove with the billing UI.
- `libs/key-management*`: `bitwarden.com` appears only in package.json homepage (key-management, key-management-ui) and one help link in
  `key-management-ui/src/key-rotation/key-rotation-dialog.component.ts:165` and `trust/emergency-access-trust.component.html:13`. Off limits, not touched.
- Specs that assert the old regions (e.g. `default-environment.service.spec.ts`) were not updated and not run.
