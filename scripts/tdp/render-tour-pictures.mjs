#!/usr/bin/env node
// Draws the web vault's welcome-tour pictures with our own mark and invented entries (TDP-1760).
//   node scripts/tdp/render-tour-pictures.mjs
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const mark = readFileSync(path.join(ROOT, "brand/tdpvault/mark.svg"), "utf8");
const IMAGES = path.join(ROOT, "apps/web/src/images");

const row = ([name, user, colour]) =>
  `<div class="row"><i style="background:${colour}">${name[0]}</i><div><b>${name}</b><span>${user}</span></div><em>&#8942;</em></div>`;
const rows = [
  ["Library card", "sam@example.com", "#0F3D3E"],
  ["Home Wi-Fi", "admin", "#E58A1F"],
  ["Online shop", "sam@example.com", "#3E7C74"],
  ["Email", "sam@example.com", "#8A5A83"],
  ["Bank", "sam", "#4A6FA5"],
];

const page = (width, height, dark) => `<!doctype html><style>
  body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; background: #0F3D3E;
         font: 15px Inter, "Helvetica Neue", Helvetica, Arial, sans-serif; }
  .app { position: absolute; left: 11%; right: 11%; top: 13%; bottom: -40px; display: flex; border-radius: 12px 12px 0 0;
         overflow: hidden; background: ${dark ? "#14201F" : "#FFFFFF"}; color: ${dark ? "#F7F3EA" : "#14201F"}; }
  nav { width: 190px; padding: 18px; background: ${dark ? "#0B1615" : "#F7F3EA"}; }
  nav svg { width: 38px; height: 38px; margin-bottom: 18px; }
  nav p { margin: 0; padding: 9px 4px; }
  main { flex: 1; padding: 20px 28px; }
  h1 { margin: 0 0 14px; font-size: 21px; }
  .row { display: flex; align-items: center; gap: 14px; padding: 10px 0; border-top: 1px solid ${dark ? "#2C3B39" : "#E4E0D5"}; }
  .row i { width: 28px; height: 28px; border-radius: 7px; color: #fff; font-style: normal; display: grid; place-items: center; }
  .row span { display: block; opacity: .65; font-size: 13px; }
  .row em { margin-left: auto; font-style: normal; opacity: .5; }
</style><div class="app"><nav>${mark}<p><b>All items</b></p><p>Send</p><p>Generator</p><p>Settings</p></nav>
<main><h1>All items</h1>${rows.map(row).join("")}</main></div>`;

const pictures = [
  ["welcome-dialog-graphic.png", 1220, 452, 2, false],
  ["new-experience/new-experience.light.png", 686, 320, 2, false],
  ["new-experience/new-experience.dark.png", 686, 320, 2, true],
];

// Google Chrome, as render-icons.sh uses.
const browser = await chromium.launch({ channel: "chrome" });
for (const [file, width, height, scale, dark] of pictures) {
  const tab = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await tab.setContent(page(width, height, dark));
  await tab.screenshot({ path: path.join(IMAGES, file) });
  await tab.close();
}
await browser.close();
