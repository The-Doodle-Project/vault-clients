import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildCss, iconSource, loadMapping, svgToDataUri, ICON_DIR } from "./generate.mjs";
import { iconsOnly } from "../brand-postbuild.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const mapping = loadMapping();
const upstream = [
  ...fs
    .readFileSync(path.join(ROOT, "libs/angular/src/scss/bwicons/styles/style.scss"), "utf8")
    .matchAll(/^\s*"([a-z0-9-]+)": "\\f[0-9a-f]+",/gm),
].map((m) => m[1]);

test("upstream defines 171 bwi names and the mapping covers exactly those", () => {
  assert.equal(upstream.length, 171);
  assert.deepEqual(Object.keys(mapping.icons).sort(), [...upstream].sort());
});

test("every mapped name resolves to an existing vendored svg without fonts or hex colours", () => {
  for (const [name, spec] of Object.entries(mapping.icons)) {
    const f = path.join(ICON_DIR, iconSource(spec).rel);
    assert.ok(fs.existsSync(f), `${name}: missing ${f}`);
    const svg = fs.readFileSync(f, "utf8");
    assert.match(svg, /<svg[\s>]/, name);
    assert.doesNotMatch(svg, /font-family|#[0-9a-fA-F]{3,8}\b/, name);
  }
});

test("licence files exist for both sets and NOTICE names their versions", () => {
  for (const f of ["LICENSE-phosphor.txt", "LICENSE-tabler.txt"])
    assert.match(fs.readFileSync(path.join(ROOT, "brand/licenses", f), "utf8"), /MIT License/);
  const notice = fs.readFileSync(path.join(ROOT, "scripts/tdp/icons/NOTICE.md"), "utf8");
  assert.match(notice, /@phosphor-icons\/core.*2\.1\.1/);
  assert.match(notice, /@tabler\/icons.*3\.58\.0/);
});

test("needsApproval entries name real bwi classes with a proposal and a location", () => {
  assert.ok(Array.isArray(mapping.needsApproval));
  for (const e of mapping.needsApproval) {
    assert.ok(mapping.icons[e.bwi], e.bwi);
    assert.ok(e.proposed && e.where, e.bwi);
  }
});

test("generated css has a class for all 171 names, masks, and no @font-face", () => {
  const css = buildCss();
  for (const n of upstream) assert.match(css, new RegExp(`\\.bwi-${n}[,{]`), n);
  assert.doesNotMatch(css, /@font-face|font-family|\.woff|\.ttf/);
  assert.match(css, /-webkit-mask-image:var\(--bwi-img\)/);
  assert.match(css, /mask-image:var\(--bwi-img\)/);
  assert.match(css, /background-color:currentColor/);
  // paint is gated on a glyph class; the bare base rule must not set a background
  assert.match(css, /:where\(\.bwi\[class\*="bwi-"\]\)\{background-color:currentColor/);
  assert.doesNotMatch(css, /:where\(\.bwi\)\{[^}]*background-color/);
  assert.match(css, /:where\(\.bwi\)\{[^}]*box-sizing:content-box/);
  assert.match(css, /:where\(\.bwi\)\{[^}]*flex-shrink:0/);
  assert.match(
    css,
    /-webkit-mask-origin:content-box;mask-origin:content-box;-webkit-mask-clip:content-box;mask-clip:content-box/,
  );
  assert.match(
    css,
    /@media \(forced-colors:active\)\{:where\(\.bwi\[class\*="bwi-"\]\)\{forced-color-adjust:none;background-color:CanvasText\}\}/,
  );
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
});

test("svgToDataUri escapes what url() cannot hold", () => {
  const u = svgToDataUri('<svg a="#1"> <path d="M0 0"/></svg>');
  assert.equal(u, "data:image/svg+xml,%3Csvg a='%231'%3E%3Cpath d='M0 0'/%3E%3C/svg%3E");
});

test("iconsOnly drops the font, its rules and files, and links the stylesheet", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tdpicons-"));
  fs.mkdirSync(path.join(dir, "popup"));
  fs.writeFileSync(path.join(dir, "popup", "index.html"), "<html><head></head></html>");
  fs.writeFileSync(path.join(dir, "background.html"), "<html><head></head></html>");
  fs.writeFileSync(path.join(dir, "bwi-font.abc.woff2"), "x");
  fs.writeFileSync(
    path.join(dir, "popup", "styles.css"),
    '@font-face{font-family:bwi-font;src:url(bwi-font.abc.woff2) format("woff2")}.bwi{font-family:bwi-font!important}.bwi-lock:before{content:"\\f135"}.bwi-eye:before,.bwi-visibility:before{content:"\\f104"}a{color:red}',
  );
  iconsOnly(dir);
  const css = fs.readFileSync(path.join(dir, "popup", "styles.css"), "utf8");
  assert.doesNotMatch(css, /@font-face|bwi-font|:before/);
  assert.match(css, /a\{color:red\}/);
  assert.ok(!fs.existsSync(path.join(dir, "bwi-font.abc.woff2")));
  assert.match(
    fs.readFileSync(path.join(dir, "popup", "index.html"), "utf8"),
    /href="\.\.\/tdp-icons\.[0-9a-f]{10}\.css"/,
  );
  assert.doesNotMatch(fs.readFileSync(path.join(dir, "background.html"), "utf8"), /tdp-icons/);
  assert.throws(
    () => iconsOnly(fs.mkdtempSync(path.join(os.tmpdir(), "tdpicons-"))),
    /did not apply/,
  );
});
