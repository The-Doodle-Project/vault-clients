import { logoIcon, logoLockedIcon } from "./svg-icons";

// The notification bar mark (icons/shield.ts) is covered by scripts/tdp/scan-upstream.mjs on the built output.
// These marks are drawn on other people's web pages and are compiled into JavaScript, where the brand
// check does not look. An upstream sync must not bring the upstream shield or its blue back.
const HEXAGON = "M32 4 55 17.5v29L32 60 9 46.5v-29Z";
const UPSTREAM = /M12\.66|175DDC/i;

describe("TDPVault mark on web pages", () => {
  it.each([
    ["inline button", logoIcon],
    ["locked inline button", logoLockedIcon],
  ])("draws our mark in the %s", (_name, svg) => {
    expect(svg).toContain(HEXAGON);
    expect(svg).not.toMatch(UPSTREAM);
  });
});
