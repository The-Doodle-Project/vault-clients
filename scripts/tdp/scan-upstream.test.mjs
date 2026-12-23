// node --test scripts/tdp/scan-upstream.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { brandLocale, brandLocales } from "./brand-locales.mjs";
import { ALLOWED, MARKS, scanDir, scanText } from "./scan-upstream.mjs";

const kinds = (rel, text) => scanText(rel, text).map((f) => f.kind);

test("translations: swaps the name, uses reworded English, keeps attribution and placeholders", () => {
  const en = {
    a: { message: "Unlock TDPVault" },
    b: { message: "Reworded" },
    c: { message: "$N$ in TDPVault" },
  };
  const de = {
    a: { message: "Bitwarden entsperren, bitwarden.com" },
    b: { message: "Alt Bitwarden" },
    c: { message: "$N$ in Bitwarden", placeholders: { n: { content: "$1" } } },
    d: { message: "Unberührt" },
    old: { message: "Bitwardens Tresor" },
    basedOnBitwarden: { message: "Basiert auf Bitwarden" },
  };
  const { locale, changed } = brandLocale(de, en);
  assert.equal(changed, 4);
  assert.equal(locale.a.message, "TDPVault entsperren, tdpvault.app");
  assert.equal(locale.b.message, "Reworded");
  assert.deepEqual(locale.c, {
    message: "$N$ in TDPVault",
    placeholders: { n: { content: "$1" } },
  });
  assert.equal(locale.d.message, "Unberührt");
  assert.equal(locale.old.message, "TDPVaults Tresor");
  assert.equal(locale.basedOnBitwarden.message, "Basiert auf Bitwarden");
});

test("a build without locale files is an error, not a pass", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tdp-scan-"));
  assert.throws(() => brandLocales(dir));
  assert.throws(() => scanDir(dir));
});

test("finds every logo drawing, the blues, and visible names", () => {
  MARKS.forEach((m) => assert.ok(kinds("a.js", `d="${m}h1"`).includes("logo"), m));
  ["#175DDC", "rgba(23, 93, 220)", "23 93 220"].forEach((b) =>
    assert.deepEqual(kinds("a.css", b), ["blue"]),
  );
  assert.deepEqual(kinds("a.js", 'menu({title:"Bitwarden"})'), ["name"]);
  assert.deepEqual(kinds("a.html", "<title>Bitwarden vault</title>"), ["name"]);
  assert.deepEqual(kinds("_locales/de/messages.json", '{"x":{"message":"Bitwarden"}}'), ["name"]);
  assert.deepEqual(
    kinds("_locales/de/messages.json", '{"basedOnBitwarden":{"message":"Bitwarden"}}'),
    ["attribution"],
  );
});

test("a bare name is allowed only as an import source, never as a menu title", () => {
  const allowed = (text) =>
    scanText("a.js", text).every((f) =>
      ALLOWED.some((a) => a.kind === f.kind && a.file.test(f.file) && a.what.test(f.what)),
    );
  assert.ok(allowed('{id:"x",sourceName:"Bitwarden"}'));
  assert.ok(!allowed('{id:"root",title:"Bitwarden"}'));
  assert.ok(!allowed('const i="Bitwarden"+t'));
});

test("ignores code identifiers", () => {
  assert.deepEqual(
    kinds("a.js", 'import"@bitwarden/common";setBitwardenThing("toggleBitwardenVaultOverlay")'),
    [],
  );
});
