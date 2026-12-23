import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  patchCss,
  patchSvg,
  main,
  shortenDescriptions,
  fixExtensionFonts,
} from "./brand-postbuild.mjs";

const UPSTREAM = `
@font-face { font-family: Inter; src: url(fonts/inter.abc.woff2) format("woff2") tech(variations), url(fonts/inter.abc.woff2) format("woff2-variations"); font-weight: 100 900; }
@font-face { font-family: "bwi-font"; src: url(fonts/bwi.svg) format("svg"), url(fonts/bwi.ttf) format("truetype"), url(fonts/bwi.woff) format("woff"), url(fonts/bwi.def.woff2) format("woff2"); }
:root { --font-sans: Inter, Helvetica, sans-serif, "Apple Color Emoji"; --font-serif: Georgia, Cambria, serif; --font-mono: Menlo, monospace; }
.bwi { font-family: "bwi-font" !important; display: inline-block; }
.bwi-lock:before { content: "\\f135"; }
.bwi-eye:before, .bwi-visibility:before { content: "\\f104"; }
button { font-family: inherit; }
* { --tw-ring-offset-color: #1f242e; box-shadow: 0 0 #0000; }
input::placeholder { color: #9ca3af; }
html.theme_dark hr { border-color: #4c525f; }
.tw-fill-black { fill: #000; }
.bit-tooltip-container::before { background: linear-gradient(135deg, transparent 50%, rgb(var(--color-text-main)) 50%); }
`;

test("patchCss rewrites every value the brand check rejects", () => {
  const { css, applied } = patchCss(UPSTREAM);
  assert.equal(applied.length, 14);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(css, /gradient|tech\(variations\)|format\("(svg|truetype|woff)"\)/);
  assert.match(css, /font-family: Inter; font-weight: 400/);
  assert.doesNotMatch(css, /bwi-font|\.bwi-[a-z]+:before|@font-face\s*\{\s*font-family:\s*"bwi/);
  assert.match(css, /\.bwi \{\s*display: inline-block;/);
  assert.match(css, /clip-path: polygon/);
});

test("patchCss is a no-op on css it does not recognise", () => {
  assert.deepEqual(patchCss("a { color: red; }"), { css: "a { color: red; }", applied: [] });
});

test("patchSvg replaces font stacks only", () => {
  assert.equal(patchSvg(`<text font-family="Inter, Arial">x</text>`).includes("system-ui"), true);
  assert.equal(patchSvg('<path d="M0 0"/>'), '<path d="M0 0"/>');
});

test("main applies the layer to a build dir and fails loudly when upstream changed", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tdpbrand-"));
  fs.mkdirSync(path.join(dir, "locales", "en"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "locales", "en", "messages.json"),
    '{"a":{"message":"TDPVault"}}',
  );
  fs.writeFileSync(path.join(dir, "index.html"), "<html><head></head><body></body></html>");
  fs.mkdirSync(path.join(dir, "fonts"));
  fs.writeFileSync(path.join(dir, "fonts", "bwi-font.x.ttf"), "x");
  fs.writeFileSync(path.join(dir, "styles.css"), UPSTREAM);
  main(dir);
  assert.match(
    fs.readFileSync(path.join(dir, "index.html"), "utf8"),
    /tdp-theme\.[0-9a-f]{10}\.css/,
  );
  assert.ok(fs.existsSync(path.join(dir, "fonts", "OFL-Inter.txt")));
  assert.ok(!fs.existsSync(path.join(dir, "fonts", "bwi-font.x.ttf")));
  assert.ok(fs.existsSync(path.join(dir, "licenses", "LICENSE-phosphor.txt")));
  assert.ok(fs.existsSync(path.join(dir, "licenses", "LICENSE-tabler.txt")));
  const iconCss = fs.readdirSync(dir).find((f) => /^tdp-icons\.[0-9a-f]{10}\.css$/.test(f));
  assert.ok(iconCss);
  assert.match(fs.readFileSync(path.join(dir, "index.html"), "utf8"), new RegExp(iconCss));
  assert.doesNotMatch(fs.readFileSync(path.join(dir, "styles.css"), "utf8"), /bwi-font/);
  const bad = fs.mkdtempSync(path.join(os.tmpdir(), "tdpbrand-"));
  fs.mkdirSync(path.join(bad, "locales", "en"), { recursive: true });
  fs.writeFileSync(
    path.join(bad, "locales", "en", "messages.json"),
    '{"a":{"message":"TDPVault"}}',
  );
  fs.writeFileSync(path.join(bad, "index.html"), "<html><head></head></html>");
  fs.writeFileSync(path.join(bad, "styles.css"), "a{color:red}");
  assert.throws(() => main(bad), /did not apply/);
});

test("shortens only the locales whose description Apple would reject", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "desc-"));
  fs.mkdirSync(path.join(dir, "locales", "en"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "locales", "en", "messages.json"),
    '{"a":{"message":"TDPVault"}}',
  );
  const write = (l, message) => {
    fs.mkdirSync(path.join(dir, "_locales", l), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "_locales", l, "messages.json"),
      JSON.stringify({ extDesc: { message } }),
    );
  };
  const read = (l) =>
    JSON.parse(fs.readFileSync(path.join(dir, "_locales", l, "messages.json"), "utf8")).extDesc
      .message;
  write("en", "x".repeat(113));
  write("de", "y".repeat(112));
  assert.equal(shortenDescriptions(dir), 1);
  assert.ok([...read("en")].length <= 112);
  assert.equal(read("de"), "y".repeat(112));
});

test("extension CSS loses the unapproved faces and reaches Inter from its own folder", () => {
  const css =
    '@font-face { font-family: "Open Sans"; src: url(data:font/woff2;base64,AAAA); }\n' +
    '@font-face { font-family: Inter; src: url(fonts/inter-latin-400-normal.woff2) format("woff2"); }';
  const out = fixExtensionFonts(css, "../popup/fonts");
  assert.ok(!out.includes("Open Sans"));
  assert.match(out, /url\(\.\.\/popup\/fonts\/inter-latin-400-normal\.woff2\)/);
});

test("patchCss drops the scroll fade gradient, every copy of it", () => {
  const rule = ".a::after { background-image: linear-gradient(to top, var(--tw-gradient-stops)); }";
  const { css, applied } = patchCss(`${rule}\n${rule}`);
  assert.doesNotMatch(css, /gradient\(/);
  assert.ok(applied.includes("fade-gradient"));
});
