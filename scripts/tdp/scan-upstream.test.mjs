// node --test scripts/tdp/scan-upstream.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { brandLocale, brandLocales } from "./brand-locales.mjs";
import { patchLinks } from "./brand-postbuild.mjs";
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
  assert.ok(!allowed('{sourceName:"Bitwarden"},{title:"Bitwarden"}'));
  assert.ok(!allowed('rp:{name:"Bitwarden"}'));
  assert.ok(allowed("/**\n * the Bitwarden app\n */"));
  assert.ok(!allowed('/*! banner */var t="Bitwarden"'));
});

test("the store summary is our English text in every language", () => {
  const en = { extDesc: { message: "Ours" } };
  assert.equal(
    brandLocale({ extDesc: { message: "Kostenlos" } }, en).locale.extDesc.message,
    "Ours",
  );
  assert.equal(brandLocale(en, en).changed, 0);
});

test("padding, punctuation, template strings and tight blues cannot hide", () => {
  [
    '" Bitwarden "',
    '"Bitwarden."',
    '"Bitwarden-Konto"',
    "`Bitwarden${x}`",
    "otpauth://totp/Bitwarden:",
  ].forEach((t) => assert.deepEqual(kinds("a.js", t), ["name"], t));
  ["rgb(23,93,220)", "#175ddc1a"].forEach((b) => assert.deepEqual(kinds("a.css", b), ["blue"], b));
});

test("upstream links are redirected, their authenticator app is not", () => {
  const src =
    'a("https://bitwarden.com/browser-start/");b("https://bitwarden.com/help/x/#y");c("https://chromewebstore.google.com/detail/bitwarden-password-manage/nngceckbapebfimnlniiiahkandclblb");d("https://apps.apple.com/us/app/bitwarden/id1352778147?mt=12")';
  assert.equal(kinds("a.js", src).filter((k) => k === "link").length, 4);
  const { js, n } = patchLinks(src);
  assert.equal(n, 4);
  assert.deepEqual(kinds("a.js", js), []);
  const auth = '"https://bitwarden.com/products/authenticator/"';
  assert.equal(patchLinks(auth).js, auth);
  assert.equal(
    patchLinks('"https://bitwarden.com/terms/#x";"https://bitwarden.com/privacy/"').js,
    '"https://tdpvault.app/terms/";"https://tdpvault.app/privacy/"',
  );
});

test("ignores code identifiers", () => {
  assert.deepEqual(
    kinds("a.js", 'import"@bitwarden/common";setBitwardenThing("toggleBitwardenVaultOverlay")'),
    [],
  );
});

test("any video in a build is a finding", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tdp-scan-"));
  fs.mkdirSync(path.join(dir, "videos"));
  fs.writeFileSync(path.join(dir, "index.html"), "<title>TDPVault</title>");
  assert.equal(scanDir(dir).bad.length, 0);
  fs.writeFileSync(path.join(dir, "videos", "new-login-item.mp4"), "x");
  assert.deepEqual(
    scanDir(dir).bad.map((f) => [f.kind, f.file]),
    [["video", "videos/new-login-item.mp4"]],
  );
});
