import { ServerSettings } from "@bitwarden/common/platform/models/domain/server-settings";

/**
 * TDPVault: whether the sign-in page offers single sign-on only. True when the server refuses everything else, or
 * (upstream) when this email address needed single sign-on on this server before.
 */
export function ssoRequiredFor(
  email: string | null | undefined,
  webVaultUrl: string,
  settings: ServerSettings | null | undefined,
  cache: { email: string; webVaultUrl: string }[] | null | undefined,
): boolean {
  if (settings?.tdpSsoOnly) {
    return true;
  }
  const value = email?.toLowerCase();
  return (
    !!value && !!cache && cache.some((e) => e.email === value && e.webVaultUrl === webVaultUrl)
  );
}
