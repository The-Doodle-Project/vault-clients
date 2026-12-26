import { ServerConfig } from "@bitwarden/common/platform/abstractions/config/server-config";
import { Environment } from "@bitwarden/common/platform/abstractions/environment.service";

/**
 * TDPVault: whether the sign-in page offers single sign-on only. True when the server refuses everything else, or
 * (upstream) when this email address needed single sign-on on this server before.
 *
 * After a switch of servers a late answer from the previous one can still arrive, so its settings are ignored.
 */
export function ssoRequiredFor(
  email: string | null | undefined,
  env: Pick<Environment, "getApiUrl" | "getWebVaultUrl">,
  config: Pick<ServerConfig, "environment" | "settings"> | null | undefined,
  cache: { email: string; webVaultUrl: string }[] | null | undefined,
): boolean {
  if (config?.settings?.tdpSsoOnly && config.environment?.api === env.getApiUrl()) {
    return true;
  }
  const value = email?.toLowerCase();
  const webVaultUrl = env.getWebVaultUrl();
  return (
    !!value && !!cache && cache.some((e) => e.email === value && e.webVaultUrl === webVaultUrl)
  );
}
