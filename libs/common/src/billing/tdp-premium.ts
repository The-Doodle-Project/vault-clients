/**
 * TDPVault: the server (Vaultwarden) has no paid tier. Every account has every feature and there is
 * no billing, so the clients treat every user as premium and hide all upsell and billing UI.
 *
 * This is the one switch. Set it to `false` to get upstream Bitwarden behavior back.
 * See docs/tdp/premium-hidden.md.
 */
export const TDP_PREMIUM_FOR_ALL = true;
