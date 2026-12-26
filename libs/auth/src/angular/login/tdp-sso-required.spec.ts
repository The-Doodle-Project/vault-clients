import { ServerSettings } from "@bitwarden/common/platform/models/domain/server-settings";
import { ServerSettingsResponse } from "@bitwarden/common/platform/models/response/server-config.response";

import { ssoRequiredFor } from "./tdp-sso-required";

const server = (url: string) => ({ getApiUrl: () => `${url}/api`, getWebVaultUrl: () => url });
const env = server("https://vault.test.invalid");
const other = server("https://other.test.invalid");
const cache = [{ email: "a@test.invalid", webVaultUrl: env.getWebVaultUrl() }];
const config = (settings: object, from = env) =>
  ({
    environment: { api: from.getApiUrl() },
    settings: new ServerSettings(new ServerSettingsResponse(settings)),
  }) as Parameters<typeof ssoRequiredFor>[2];

describe("ssoRequiredFor", () => {
  it("requires single sign-on for everyone, even before an email is typed, when the server says so", () => {
    expect(ssoRequiredFor(null, env, config({ tdpSsoOnly: true }), null)).toBe(true);
    expect(ssoRequiredFor("b@test.invalid", env, config({ tdpSsoOnly: true }), [])).toBe(true);
  });

  it.each([
    ["off", config({ tdpSsoOnly: false })],
    ["not sent by the server", config({})],
    ["not loaded yet", null],
    ["from the server used before a switch", config({ tdpSsoOnly: true }, other)],
  ])("keeps the upstream rule when the setting is %s", (_, current) => {
    expect(ssoRequiredFor("A@test.invalid", env, current, cache)).toBe(true);
    expect(ssoRequiredFor("b@test.invalid", env, current, cache)).toBe(false);
    expect(ssoRequiredFor("", env, current, cache)).toBe(false);
    expect(ssoRequiredFor("a@test.invalid", env, current, null)).toBe(false);
  });

  it("keeps the upstream rule to the server the address was used on", () => {
    expect(ssoRequiredFor("a@test.invalid", other, null, cache)).toBe(false);
  });
});
