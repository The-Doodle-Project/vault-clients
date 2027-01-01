#!/usr/bin/env node
// Proves the built web vault obeys the server's hide rules (css/vaultwarden.css): with SENDS_ALLOWED=false there is
// no Send entry in the menu, with it on there is one. Starts a real server on localhost, twice, each on an empty
// database with a throwaway account.
//   node scripts/tdp/check-server-css.mjs <vaultwarden binary, built with sqlite> [apps/web/build]
// AUDIT=1 also lists which of the server's rules hide something on the pages visited.
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { chromium } from "@playwright/test";

const [binary, build = "apps/web/build"] = process.argv.slice(2);
if (!binary) {
  console.error("usage: check-server-css.mjs <vaultwarden binary> [web build folder]");
  process.exit(2);
}
const port = 18598;
const url = `https://localhost:${port + 1}`;
let failed = 0;
const check = (name, good) => {
  good || failed++;
  console.log(`${good ? "yes" : "NO "} ${name}`);
};

async function run(sends) {
  const dir = mkdtempSync(join(tmpdir(), "server-css-"));
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-days",
      "1",
      "-subj",
      "/CN=localhost",
      "-keyout",
      join(dir, "k.pem"),
      "-out",
      join(dir, "c.pem"),
    ],
    { stdio: "ignore" },
  );
  // The web vault refuses plain http, so TLS in front of the server
  const proxy = https
    .createServer(
      { key: readFileSync(join(dir, "k.pem")), cert: readFileSync(join(dir, "c.pem")) },
      (q, s) => {
        const u = http.request(
          { host: "127.0.0.1", port, path: q.url, method: q.method, headers: q.headers },
          (r) => {
            s.writeHead(r.statusCode, r.headers);
            r.pipe(s);
          },
        );
        u.on("error", () => s.destroy());
        q.pipe(u);
      },
    )
    .listen(port + 1);
  const server = spawn(resolve(binary), {
    cwd: dir,
    stdio: "ignore",
    env: {
      PATH: process.env.PATH,
      ROCKET_ADDRESS: "127.0.0.1",
      ROCKET_PORT: String(port),
      DOMAIN: url,
      DATA_FOLDER: dir,
      DATABASE_URL: "sqlite://" + join(dir, "db.sqlite3"),
      WEB_VAULT_FOLDER: resolve(build),
      SENDS_ALLOWED: String(sends),
    },
  });
  let browser;
  try {
    for (
      let i = 0;
      i < 100 &&
      !(await fetch(`http://127.0.0.1:${port}/alive`).then(
        (r) => r.ok,
        () => false,
      ));
      i++
    ) {
      await new Promise((r) => setTimeout(r, 200));
    }
    browser = await chromium.launch({ channel: "chrome" });
    const page = await browser.newPage({
      viewport: { width: 1300, height: 900 },
      ignoreHTTPSErrors: true,
    });
    await page.goto(url + "/#/signup");
    await page.locator("input[type=email]").fill("check@example.invalid");
    await page.getByLabel(/^name/i).fill("Check");
    await page.getByRole("button", { name: /continue/i }).click();
    const password = page.locator("input[type=password]");
    await password.first().waitFor({ timeout: 30000 });
    await password.nth(0).fill("local-css-check-7391");
    await password.nth(1).fill("local-css-check-7391");
    const leaked = page.getByRole("checkbox", { name: /data breaches/i });
    if (await leaked.count()) await leaked.uncheck();
    await page.getByRole("button", { name: /create account/i }).click();
    await page.getByText("Add it later").click({ timeout: 60000 });
    await page.waitForTimeout(2000);
    const skip = page
      .getByRole("link", { name: /skip to web/i })
      .or(page.getByRole("button", { name: /skip to web/i }));
    if (await skip.count()) await skip.first().click();
    const skipTour = page.getByRole("button", { name: /^skip$/i });
    await skipTour.click({ timeout: 20000 }).catch(() => {});
    const items = page.locator("bit-nav-item");
    await items.first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(2000);
    const menu = await items.evaluateAll((list) =>
      list
        .filter((e) => e.checkVisibility())
        .map((e) => e.innerText.trim())
        .filter(Boolean),
    );
    console.log(`SENDS_ALLOWED=${sends}: menu is ${menu.join(", ")}`);
    check("the menu is on screen", menu.includes("Vaults"));
    check(
      sends
        ? "Send is in the menu when Sends are on"
        : "Send is not in the menu when Sends are off",
      menu.includes("Send") === sends,
    );
    if (process.env.AUDIT && !sends) await audit(page);
  } catch (e) {
    check(`the run finished (${e.message.split("\n")[0]})`, false);
  } finally {
    await browser?.close();
    server.kill();
    await new Promise((r) => server.on("exit", r));
    proxy.close();
    proxy.closeAllConnections();
    rmSync(dir, { recursive: true, force: true });
  }
}

async function audit(page) {
  for (const route of [
    "vault",
    "settings/account",
    "settings/security/password",
    "settings/security/two-factor",
    "settings/preferences",
    "create-organization",
  ]) {
    await page.goto(`${url}/#/${route}`);
    await page.waitForTimeout(4000);
    const hidden = await page.evaluate(() => {
      const sheet = [...document.styleSheets].find((s) => s.href?.endsWith("/css/vaultwarden.css"));
      if (!sheet) return ["the server stylesheet did not load"];
      const found = [];
      for (const rule of sheet.cssRules) {
        if (rule.style?.display !== "none") continue;
        for (const selector of rule.selectorText.split(/,(?![^(]*\))/).map((s) => s.trim())) {
          if (selector === "head" || selector === ".vw-hide") continue;
          for (const e of document.querySelectorAll(selector)) {
            found.push(
              `${selector} => "${e.textContent.trim().replace(/\s+/g, " ").slice(0, 60)}"`,
            );
          }
        }
      }
      return found;
    });
    console.log(`-- ${route}: ${hidden.length ? "" : "nothing hidden"}`);
    for (const line of hidden) console.log("   " + line);
    await page.screenshot({ path: join(tmpdir(), `server-css-${route.replaceAll("/", "-")}.png`) });
  }
}

await run(false);
await run(true);
process.exit(failed ? 1 : 0);
