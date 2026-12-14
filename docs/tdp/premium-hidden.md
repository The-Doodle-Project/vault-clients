# Premium, upgrade and billing UI hidden (TDP-956)

The server has no paid tier: every account has every feature and there is no billing. The clients
treat every user as premium and show no upsell. One switch drives it.

## The switch

`libs/common/src/billing/tdp-premium.ts` exports `TDP_PREMIUM_FOR_ALL = true`. Set it to `false` to
restore upstream behavior everywhere below.

## Changes

| What | Where | How |
|---|---|---|
| Every user is premium | `libs/common/src/billing/services/account/billing-account-profile-state.service.ts` | `hasPremiumFromAnySource$` and `hasPremiumPersonally$` return `of(true)` when the switch is on. |
| Premium badges, "Upgrade" chips, upgrade callouts, vault premium spotlight, send/attachment/TOTP/archive/reports/emergency-access/2FA premium locks (browser and web) | no template edits | They already read `hasPremiumFromAnySource$` (`appPremium`/`appNotPremium` directives, `PremiumUpsellService`, `ProductSwitcherService.shouldShowPremiumUpgradeButton$`, settings `hasPremium$`), so the central change turns them off. |
| Web "Subscription" nav item | `apps/web/src/app/billing/individual/services/premium-subscription-routing.service.ts` | `getSubscriptionRoute$()` returns `of(null)` when on; `user-layout.component.html` already hides the item on null. |
| Web "Add plan" nav item | `apps/web/src/app/layouts/user-layout.component.{ts,html}` | `@if (!singleOrgPolicyApplies() && !tdpPremiumForAll)`. |
| Web "Sponsored families" nav and org Sponsored Families dropdown | `apps/web/src/app/billing/services/free-families-policy.service.ts` | `showFreeFamilies$` and `showSponsoredFamiliesDropdown$` return `of(false)` when on (also makes the sponsored-families route guard deny). |
| Secrets Manager, "More from", Organizations upsells, "New organization" entries | earlier TDP-956 work, see `apps/web/TDP.md` | unchanged here. |

Specs: `billing-account-profile-state.service.spec.ts` gains a switch test; the routing, free-families and
user-layout specs mock the switch to `false` so they keep covering upstream behavior.

## Not changed

Routes and components under `apps/web/src/app/billing/` and `apps/browser/src/billing/` still exist but are
unreachable from the UI (direct URL only). The browser Premium page (`premium-v2`) has no nav entry once
upsells are off. Locale strings are untouched.

## Re-check on upstream sync

1. `git grep -n "hasPremiumFromAnySource\$\|hasPremiumPersonally\$" libs/common` : confirm the two getters still short-circuit.
2. `git grep -ln "getSubscriptionRoute\$\|showFreeFamilies\$\|addPlan"` : confirm the three guarded spots.
3. Look for new upsell UI that does not read the premium state: `git grep -in "upgrade\|go premium\|families\|teams\|enterprise" -- '*.html'` in `apps/browser/src` and `apps/web/src/app`, and new nav entries in `user-layout.component.html` and browser `settings-v2.component.html`.
4. Run `billing-account-profile-state.service.spec.ts`.
