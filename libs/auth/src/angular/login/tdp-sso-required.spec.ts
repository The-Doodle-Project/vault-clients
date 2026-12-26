import { ServerSettings } from "@bitwarden/common/platform/models/domain/server-settings";
import { ServerSettingsResponse } from "@bitwarden/common/platform/models/response/server-config.response";

import { ssoRequiredFor } from "./tdp-sso-required";

const url = "https://vault.test.invalid";
const cache = [{ email: "a@test.invalid", webVaultUrl: url }];
const from = (settings: object) => new ServerSettings(new ServerSettingsResponse(settings));

describe("ssoRequiredFor", () => {
  it("requires single sign-on for everyone, even before an email is typed, when the server says so", () => {
    const settings = from({ tdpSsoOnly: true });
    expect(ssoRequiredFor(null, url, settings, null)).toBe(true);
    expect(ssoRequiredFor("b@test.invalid", url, settings, [])).toBe(true);
  });

  it.each([
    ["off", from({ tdpSsoOnly: false })],
    ["not sent by the server", from({})],
    ["not loaded yet", null],
  ])("keeps the upstream rule when the setting is %s", (_, settings) => {
    expect(ssoRequiredFor("A@test.invalid", url, settings, cache)).toBe(true);
    expect(ssoRequiredFor("b@test.invalid", url, settings, cache)).toBe(false);
    expect(ssoRequiredFor("a@test.invalid", "https://other.invalid", settings, cache)).toBe(false);
    expect(ssoRequiredFor("", url, settings, cache)).toBe(false);
    expect(ssoRequiredFor("a@test.invalid", url, settings, null)).toBe(false);
  });
});
