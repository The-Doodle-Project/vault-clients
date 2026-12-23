#!/usr/bin/env node
// TDPVault brand layer, applied to the built web vault (apps/web/build) so upstream sources stay untouched.
//   node scripts/tdp/brand-postbuild.mjs <build-dir>
// 1. copies the house theme (scripts/tdp/brand/tdp-theme.css) and the self-hosted fonts with their licences,
// 2. links the theme last in every HTML page,
// 3. swaps the handful of upstream CSS values that the fleet brand check rejects (fonts, hex, gradient),
// 4. drops the upstream icon font (bwi-font: files, @font-face, glyph rules) and adds the generated mask-image
//    icon stylesheet (scripts/tdp/icons, Phosphor and Tabler, MIT) in its place.
// The extension build has no theme yet: `--icons-only <dir>` applies step 4 alone.
// Every replacement must match, or the build fails: a layer that silently stops applying is worse than none.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brandLocales } from "./brand-locales.mjs";
import { buildCss, LICENSE_DIR } from "./icons/generate.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SANS =
  'Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** Removes the upstream icon font from one CSS file: its @font-face, font-family and `.bwi-*:before` glyph rules. */
export function stripBwiFont(css) {
  const applied = [];
  const drop = (name, re) => {
    if (re.test(css)) {
      css = css.replace(re, "");
      applied.push(name);
    }
  };
  drop("bwi-font-face-removed", /@font-face\s*\{[^}]*font-family:\s*["']?bwi-font["']?[^}]*\}/g);
  drop("bwi-font-family-removed", /font-family:\s*["']?bwi-font["']?[^;}]*(?:;|(?=\}))/g);
  drop("bwi-glyph-rules-removed", /(?:\.bwi-[a-z0-9-]+::?before\s*,?\s*)+\{[^}]*\}/g);
  return { css, applied };
}

/** Rewrites one upstream CSS file; returns the new text and the names of the rules that applied. */
export function patchCss(css) {
  const applied = [];
  const rule = (name, re, to) => {
    if (re.test(css)) {
      css = css.replace(re, to);
      applied.push(name);
    }
  };
  // Inter: upstream ships one variable woff2 with a `tech(variations)` source. Ours are two static woff2 files.
  rule(
    "inter-font-face",
    /@font-face\s*\{\s*font-family:\s*Inter;[^}]*\}/,
    ["400", "600"]
      .map(
        (w) =>
          `@font-face { font-family: Inter; font-weight: ${w}; font-style: normal; font-display: swap; src: url(fonts/inter-latin-${w}-normal.woff2) format("woff2"); }`,
      )
      .join("\n"),
  );
  // Upstream's blues, where a token of theirs is not already overridden by the house theme.
  rule("blue-600", /#175ddc(?=[0-9a-f]{2}\b|\b)/gi, "#0f3d3e");
  rule("blue-600-rgb", /\b23(,? ?)93(,? ?)220\b/g, "15$161$262");
  rule("blue-700-rgb", /\b26(,? ?)65(,? ?)172\b/g, "12$149$250");
  rule("blue-navy-rgb", /\b2(,? ?)15(,? ?)102\b/g, "8$136$237");
  const bwi = stripBwiFont(css);
  css = bwi.css;
  applied.push(...bwi.applied);
  rule("font-sans", /--font-sans:[^;]*;/, `--font-sans: ${SANS};`);
  rule(
    "font-serif",
    /--font-serif:[^;]*;/,
    '--font-serif: "Source Serif 4", Georgia, "Times New Roman", serif;',
  );
  rule("font-mono", /--font-mono:[^;]*;/, "--font-mono: ui-monospace, monospace;");
  rule("font-inherit", /font-family:\s*inherit;/g, "font-family: var(--font-sans);");
  // Hex values outside a token block become tokens (or the CSS keyword for transparent).
  rule(
    "ring-offset",
    /--tw-ring-offset-color:\s*#1f242e/g,
    "--tw-ring-offset-color: var(--surface)",
  );
  rule("placeholder", /color:\s*#9ca3af/g, "color: var(--muted)");
  rule("dark-hr", /border-color:\s*#4c525f/g, "border-color: var(--rule)");
  rule("shadow-transparent", /0 0 #0000/g, "0 0 transparent");
  rule("fill-black", /fill:\s*#000;/g, "fill: var(--ink);");
  // The tooltip arrow was a half-coloured square made with a gradient; a clipped solid square is the same shape.
  rule(
    "tooltip-arrow",
    /background:\s*linear-gradient\(135deg,\s*transparent 50%,\s*rgb\(var\(--color-text-main\)\) 50%\);/,
    "background: rgb(var(--color-text-main));\n    clip-path: polygon(100% 0, 100% 100%, 0 100%);",
  );
  // A decorative fade behind one dialog's scroll area (tw-bg-gradient-to-t): the brand allows no gradients.
  rule(
    "fade-gradient",
    /background-image:\s*linear-gradient\(to top,\s*var\(--tw-gradient-stops\)\);/g,
    "background-image: none;",
  );
  return { css, applied };
}

export function patchSvg(svg) {
  return svg.replace(/font-family="[^"]*"/g, `font-family="${SANS.replace(/"/g, "'")}"`);
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

/** Deletes every upstream icon font file (any hash, any format) from a build directory. */
function dropBwiFontFiles(dir) {
  let n = 0;
  for (const f of walk(dir)) {
    if (/(^|[\\/])bwi-font[^\\/]*\.(woff2?|ttf|eot|svg)$/.test(f)) {
      fs.rmSync(f);
      n += 1;
    }
  }
  return n;
}

/** Writes the content-hashed icon stylesheet and the icon licences into a build directory; returns the css name. */
function writeIcons(dir) {
  const css = buildCss();
  const name = `tdp-icons.${crypto.createHash("sha256").update(css).digest("hex").slice(0, 10)}.css`;
  fs.writeFileSync(path.join(dir, name), css);
  fs.mkdirSync(path.join(dir, "licenses"), { recursive: true });
  for (const f of fs.readdirSync(LICENSE_DIR)) {
    fs.copyFileSync(path.join(LICENSE_DIR, f), path.join(dir, "licenses", f));
  }
  return name;
}

function linkIcons(dir, file, name) {
  let h = fs.readFileSync(file, "utf8");
  if (/tdp-icons\.[0-9a-f]+\.css/.test(h) || !h.includes("</head>")) return;
  const href = path.relative(path.dirname(file), path.join(dir, name)).split(path.sep).join("/");
  h = h.replace("</head>", `<link rel="stylesheet" href="${href}">\n</head>`);
  fs.writeFileSync(file, h);
}

/** Apple rejects an extension description over 112 characters in any locale (90862); Chrome allows 132. */
export function shortenDescriptions(dir) {
  const root = path.join(dir, "_locales");
  if (!fs.existsSync(root)) return 0;
  const short =
    "A free, private password manager for your passwords, passkeys and sensitive data on all your devices.";
  let changed = 0;
  for (const locale of fs.readdirSync(root)) {
    const f = path.join(root, locale, "messages.json");
    if (!fs.existsSync(f)) continue;
    const m = JSON.parse(fs.readFileSync(f, "utf8"));
    if (m.extDesc && [...m.extDesc.message].length > 112) {
      m.extDesc.message = short;
      fs.writeFileSync(f, JSON.stringify(m, null, 2));
      changed += 1;
    }
  }
  return changed;
}

/** Drops the unapproved inlined faces (Open Sans, Source Code Pro) and points Inter at popup/fonts from any folder. */
export function fixExtensionFonts(css, fontsRel) {
  return css
    .replace(
      /@font-face\s*\{[^}]*font-family:\s*["']?(?:Open Sans|Source Code Pro)["']?[^}]*\}/g,
      "",
    )
    .replace(/url\(fonts\/inter-latin-/g, `url(${fontsRel || "."}/inter-latin-`);
}

const HELP = "https://tdpvault.app/how-it-works/";

/** Sends upstream's website and store listings to our own pages. Their Authenticator app stays: we link to it by name. */
export function patchLinks(js) {
  let n = 0;
  const to = (url) => () => {
    n += 1;
    return url;
  };
  const end = "[^\"'`\\s<>\\\\)]*";
  const out = js
    .replace(
      new RegExp(`https://bitwarden\\.com/privacy/?`, "g"),
      to("https://tdpvault.app/privacy/"),
    )
    .replace(
      new RegExp(
        `https://(?:www\\.)?bitwarden\\.com/(?:help|contact|blog|resources|learning|download|browser-start|products(?!/authenticator)|pricing|terms|email-preferences)${end}`,
        "g",
      ),
      to(HELP),
    )
    .replace(
      new RegExp(
        `https://(?:chromewebstore\\.google\\.com|chrome\\.google\\.com/webstore|addons\\.mozilla\\.org|addons\\.opera\\.com|microsoftedge\\.microsoft\\.com)/${end}(?:bitwarden|jbkfoedolllekgbhcbcoahefnbanhhlh)${end}`,
        "g",
      ),
      to(HELP),
    )
    .replace(
      new RegExp(`https://apps\\.apple\\.com/${end}/id(?:1352778147|1137397744)${end}`, "g"),
      to(HELP),
    )
    .replace(
      new RegExp(
        `https://play\\.google\\.com/store/apps/details\\?id=com\\.x8bit\\.bitwarden${end}`,
        "g",
      ),
      to(HELP),
    );
  return { js: out, n };
}

/** Links in every script, and the GPL text beside the other licences. */
function finishBuild(dir) {
  let links = 0;
  for (const f of walk(dir).filter((p) => /\.m?js$/.test(p))) {
    const { js, n } = patchLinks(fs.readFileSync(f, "utf8"));
    if (n) fs.writeFileSync(f, js);
    links += n;
  }
  fs.copyFileSync(
    path.join(HERE, "../../LICENSE_GPL.txt"),
    path.join(dir, "licenses", "LICENSE_GPL.txt"),
  );
  console.log(`links: ${links} upstream website and store links sent to tdpvault.app`);
}

/** Icons only (the extension build): swap the icon font for the generated stylesheet. */
export function iconsOnly(dir) {
  const all = walk(dir);
  let patched = 0;
  const seen = new Set();
  for (const f of all.filter((p) => p.endsWith(".css") && !/tdp-icons\.[0-9a-f]+\.css$/.test(p))) {
    const { css, applied } = stripBwiFont(fs.readFileSync(f, "utf8"));
    if (applied.length) {
      fs.writeFileSync(f, css);
      patched += 1;
      applied.forEach((a) => seen.add(a));
    }
  }
  if (!seen.has("bwi-font-face-removed"))
    throw new Error(
      `icon layer did not apply: no bwi-font @font-face in any CSS under ${dir} (upstream changed?)`,
    );
  const removed = dropBwiFontFiles(dir);
  const name = writeIcons(dir);
  // The manifest names are locale keys (__MSG_extName__) that every locale file sets to TDPVault; write the literal so
  // the brand check, and the stores, read the name directly.
  const mf = path.join(dir, "manifest.json");
  if (fs.existsSync(mf)) {
    const m = JSON.parse(fs.readFileSync(mf, "utf8"));
    m.name = "TDPVault";
    m.short_name = "TDPVault";
    fs.writeFileSync(mf, JSON.stringify(m, null, 2));
  }
  const names = brandLocales(dir);
  console.log(`names: ${names.strings} translated strings in ${names.files} languages`);
  shortenDescriptions(dir);
  // Only the extension's own pages need it: the popup and, when present, the options page.
  const pages = ["popup/index.html", "popup/options.html", "options/index.html"]
    .map((r) => path.join(dir, r))
    .filter((f) => fs.existsSync(f));
  for (const f of pages) linkIcons(dir, f, name);
  // House theme (tokens, light and dark), self-hosted fonts with their licences, and the same CSS value swaps
  // as the web build, so check-brand --app sees one palette. Linked last in every extension page.
  const popup = path.join(dir, "popup");
  fs.mkdirSync(path.join(popup, "fonts"), { recursive: true });
  for (const f of fs.readdirSync(path.join(HERE, "brand", "fonts")))
    fs.copyFileSync(path.join(HERE, "brand", "fonts", f), path.join(popup, "fonts", f));
  const themeSrc = fs.readFileSync(path.join(HERE, "brand", "tdp-theme.css"));
  const themeName = `tdp-theme.${crypto.createHash("sha256").update(themeSrc).digest("hex").slice(0, 10)}.css`;
  fs.writeFileSync(path.join(popup, themeName), themeSrc);
  const swaps = new Set();
  for (const f of walk(dir).filter(
    (p) => p.endsWith(".css") && !/tdp-(theme|icons)\.[0-9a-f]+\.css$/.test(p),
  )) {
    const { css, applied } = patchCss(fs.readFileSync(f, "utf8"));
    fs.writeFileSync(
      f,
      fixExtensionFonts(css, path.relative(path.dirname(f), path.join(popup, "fonts"))),
    );
    applied.forEach((a) => swaps.add(a));
  }
  for (const f of walk(dir).filter((p) => p.endsWith(".html"))) {
    let h = fs.readFileSync(f, "utf8").replace(/<title>\s*<\/title>/, "<title>TDPVault</title>");
    if (path.basename(f) === "background.html" && !h.includes("<title>"))
      h = h.replace("</head>", "<title>TDPVault</title>\n</head>");
    fs.writeFileSync(f, h);
    const rel = path.relative(path.dirname(f), path.join(popup, themeName));
    if (!/tdp-theme\.[0-9a-f]+\.css/.test(h) && h.includes("</head>")) {
      fs.writeFileSync(f, h.replace("</head>", `<link rel="stylesheet" href="${rel}">\n</head>`));
    }
  }
  finishBuild(dir);
  console.log(`extension theme ${themeName}; css swaps: ${[...swaps].sort().join(", ") || "none"}`);
  console.log(
    `icon layer applied to ${patched} CSS file(s), ${removed} font file(s) removed, ${name}`,
  );
}

export function main(dir) {
  if (!fs.existsSync(path.join(dir, "index.html"))) throw new Error(`${dir} has no index.html`);
  fs.mkdirSync(path.join(dir, "fonts"), { recursive: true });
  for (const f of fs.readdirSync(path.join(HERE, "brand", "fonts"))) {
    fs.copyFileSync(path.join(HERE, "brand", "fonts", f), path.join(dir, "fonts", f));
  }
  // The server marks static files immutable for a week, so the theme gets a content-hashed name like
  // the upstream bundles: a changed palette is a new URL and can never be served stale from an edge cache.
  const themeSrc = fs.readFileSync(path.join(HERE, "brand", "tdp-theme.css"));
  const themeName = `tdp-theme.${crypto.createHash("sha256").update(themeSrc).digest("hex").slice(0, 10)}.css`;
  fs.writeFileSync(path.join(dir, themeName), themeSrc);

  const names = brandLocales(dir);
  console.log(`names: ${names.strings} translated strings in ${names.files} languages`);
  const removedFonts = dropBwiFontFiles(dir);
  const iconsName = writeIcons(dir);
  const all = walk(dir);
  const seen = new Set();
  let cssFiles = 0;
  for (const f of all.filter(
    (p) => p.endsWith(".css") && !/tdp-(theme|icons)\.[0-9a-f]+\.css$/.test(p),
  )) {
    const { css, applied } = patchCss(fs.readFileSync(f, "utf8"));
    fs.writeFileSync(f, css);
    applied.forEach((a) => seen.add(a));
    cssFiles += 1;
  }
  for (const f of all.filter(
    (p) => p.endsWith(".svg") && !p.includes(`${path.sep}fonts${path.sep}`),
  )) {
    const s = fs.readFileSync(f, "utf8");
    const t = patchSvg(s);
    if (t !== s) fs.writeFileSync(f, t);
  }
  for (const f of all.filter((p) => p.endsWith(".html"))) {
    let h = fs.readFileSync(f, "utf8");
    if (!/tdp-theme\.[0-9a-f]+\.css/.test(h) && h.includes("</head>")) {
      h = h.replace(
        "</head>",
        `<link rel="stylesheet" href="${iconsName}">\n<link rel="stylesheet" href="${themeName}">\n</head>`,
      );
      fs.writeFileSync(f, h);
    }
  }
  finishBuild(dir);
  const must = [
    "inter-font-face",
    "bwi-font-face-removed",
    "bwi-font-family-removed",
    "bwi-glyph-rules-removed",
    "font-sans",
    "ring-offset",
    "placeholder",
    "dark-hr",
    "shadow-transparent",
    "fill-black",
    "tooltip-arrow",
  ];
  const missing = must.filter((m) => !seen.has(m));
  if (cssFiles === 0 || missing.length)
    throw new Error(
      `brand layer did not apply: ${cssFiles === 0 ? "no CSS found" : `no match for ${missing.join(", ")}`} (upstream changed? update scripts/tdp/brand-postbuild.mjs)`,
    );
  console.log(
    `brand layer applied to ${cssFiles} CSS file(s), ${removedFonts} icon font file(s) removed: ${[...seen].sort().join(", ")}`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv[2] === "--icons-only") iconsOnly(process.argv[3] ?? "apps/browser/build");
    else main(process.argv[2] ?? "apps/web/build");
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
