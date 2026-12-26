#!/usr/bin/env node
// Scans BUILT output (a folder; unzip a package first) for upstream's logo, brand blues and visible name.
//   node scripts/tdp/scan-upstream.mjs <build-dir> [more dirs]
// The fleet brand check reads HTML and CSS; this one also reads the JavaScript, SVG, locale files and images.
// What stays on purpose is in ALLOWED, each with its reason, and is printed on every run.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ATTRIBUTION_KEYS } from "./brand-locales.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const IMAGES = JSON.parse(fs.readFileSync(path.join(HERE, "upstream-images.json"), "utf8"));

// Path data that starts each upstream logo drawing: shields (3 sizes and their right halves) and wordmarks.
export const MARKS = [
  "M22.01 17.055",
  "M32.041 24.546",
  "M69.799 10.713",
  "M28.916 4.484",
  "M12.66.175",
  "M7 12.365",
  "M13.469.2",
  "M47.948 7.444", // the lettering in the product logos
];
export const BLUES =
  /#(?:175ddc|1252a3|1a41ac|020f66|0e3781|6f9df1)(?=[0-9a-f]{2}\b|\b)|\b23(?:, ?| )93(?:, ?| )220\b|\b26(?:, ?| )65(?:, ?| )172\b|\b2(?:, ?| )15(?:, ?| )102\b/gi;
const NAME = /bitwarden/i;

// The name as a word in JavaScript. Code names (launchBitwardenUrl, @bitwarden/common) are not capitalised words, so no
// quote matching is needed and template strings, padding and punctuation cannot hide it.
const JS_NAME = /(?<![A-Za-z$_])(?:Bitwarden|BITWARDEN)(?![A-Za-z_])/g;
// Upstream's website pages and store listings that a person could be sent to.
const LINKS =
  /https:\/\/(?:www\.)?bitwarden\.com\/(?:help|contact|blog|resources|learning|download|browser-start|products(?!\/authenticator)|pricing|terms|privacy|email-preferences)|nngceckbapebfimnlniiiahkandclblb|jbkfoedolllekgbhcbcoahefnbanhhlh|id1352778147|id1137397744|com\.x8bit\.bitwarden/g;

export const ALLOWED = [
  {
    kind: "name",
    file: /\.js$/,
    what: /Based on «Bitwarden»'s open source clients|© «Bitwarden» Inc\. 2015-/,
    why: "licence attribution and copyright (GPL-3.0)",
  },
  {
    kind: "name",
    file: /^about\.html$/,
    what: /trademark of Bitwarden Inc\.|derived from the Bitwarden clients/,
    why: "trademark and licence notice",
  },
  {
    kind: "name",
    file: /\.js$/,
    what: /(?:sourceName|displayName):"«Bitwarden»"|"«Bitwarden» \((?:json|csv)\)"|\bbitwarden:\{name:"«Bitwarden»"|\bid:[\w$.]+\.bitwarden,name:"«Bitwarden»"/,
    why: "import source: the file format comes from that product",
  },
  {
    kind: "name",
    file: /\.js$/,
    what: /"«Bitwarden» Authenticator"/,
    why: "two-step setup links to that company's real app by its own name",
  },
  {
    kind: "name",
    file: /\.js$/,
    what: /\.set\("«Bitwarden»-(?:Client-Name|Client-Version|Package-Type)"/,
    why: "request header the server reads",
  },
  {
    kind: "name",
    file: /\.js$/,
    what: /\[(?:Native Messaging )?IPC\][^"'`]*«Bitwarden» Desktop/,
    why: "developer log line, never shown",
  },
];

const TEXT = /\.(?:js|mjs|css|html|svg|json|xml|webmanifest|txt)$/i;
// By extension. An animated .webp passes: we ship still ones.
const VIDEO = /\.(?:mp4|m4v|webm|mov|ogv|ogg|avi|mkv|mpe?g|gif|apng)$/i;
const IMAGE = /\.(?:png|ico|svg|jpe?g|icns)$/i;

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      yield* walk(p);
    } else if (e.isFile()) {
      yield p;
    }
  }
}

export function scanText(rel, text) {
  const found = [];
  const add = (kind, what) =>
    found.push({ kind, file: rel, what: what.replace(/\s+/g, " ").slice(0, 220) });
  MARKS.filter((m) => text.includes(m)).forEach((m) => add("logo", m));
  new Set((text.match(BLUES) ?? []).map((b) => b.toLowerCase())).forEach((b) => add("blue", b));
  if (/messages\.json$/.test(rel)) {
    for (const [key, entry] of Object.entries(JSON.parse(text))) {
      if (NAME.test(entry?.message ?? "")) {
        add(ATTRIBUTION_KEYS.has(key) ? "attribution" : "name", `${key}: ${entry.message}`);
      }
    }
  } else if (/\.html$/.test(rel)) {
    const visible = text.replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, " ");
    for (const m of visible.matchAll(
      />([^<]*bitwarden[^<]*)<|\b(?:title|alt|content|aria-label|placeholder)="([^"]*bitwarden[^"]*)"/gi,
    )) {
      add("name", m[1] ?? m[2]);
    }
  } else if (/manifest\.json$|\.webmanifest$|\.xml$/.test(rel)) {
    for (const m of text.matchAll(/"[^"]*bitwarden[^"]*"/gi)) {
      add("name", m[0]);
    }
  } else if (/\.m?js$/.test(rel)) {
    for (const m of text.matchAll(JS_NAME)) {
      // Comments survive in the content scripts. Code after a closing banner comment still counts.
      const line = text.slice(text.lastIndexOf("\n", m.index) + 1, m.index).trimStart();
      if (/^(?:\*|\/\*|\/\/)/.test(line) && !line.includes("*/")) {
        continue;
      }
      // «» marks the word that was found, so an allowed string next to it cannot excuse it.
      const end = m.index + m[0].length;
      add(
        "name",
        `${text.slice(Math.max(0, m.index - 80), m.index)}«${m[0]}»${text.slice(end, end + 50)}`,
      );
    }
    new Set(text.match(LINKS) ?? []).forEach((l) => add("link", l));
  }
  return found;
}

export function scanDir(dir) {
  const found = [];
  let files = 0;
  for (const file of walk(dir)) {
    const rel = path.relative(dir, file);
    if (/\.map$|LICENSE/i.test(rel)) {
      continue;
    }
    files++;
    // We ship no video. Upstream's show its logo, which this scan cannot see inside a video.
    if (VIDEO.test(rel)) {
      found.push({
        kind: "video",
        file: rel,
        what: "a video or animation. Look at it, then add it to ALLOWED if it is ours",
      });
      continue;
    }
    const bytes = fs.readFileSync(file);
    if (IMAGE.test(rel)) {
      const was = IMAGES[crypto.createHash("sha256").update(bytes).digest("hex")];
      if (was) {
        found.push({ kind: "logo", file: rel, what: `same bytes as upstream ${was}` });
      }
      if (/bitwarden/i.test(path.basename(rel))) {
        found.push({ kind: "logo", file: rel, what: "file name" });
      }
    }
    if (TEXT.test(rel)) {
      found.push(...scanText(rel, bytes.toString("utf8")));
    }
  }
  if (files === 0) {
    throw new Error(`scan-upstream: nothing to scan in ${dir}`);
  }
  const allowed = (f) =>
    ALLOWED.find((a) => a.kind === f.kind && a.file.test(f.file) && a.what.test(f.what));
  const kept = found.filter((f) => f.kind === "attribution" || allowed(f));
  return {
    files,
    bad: found.filter((f) => !kept.includes(f)),
    kept: kept.map((f) => ({ ...f, why: allowed(f)?.why ?? "licence attribution" })),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dirs = process.argv.slice(2);
  if (dirs.length === 0) {
    console.error("usage: scan-upstream.mjs <build-dir> [more dirs]");
    process.exit(2);
  }
  for (const dir of dirs) {
    const { files, bad, kept } = scanDir(dir);
    kept.forEach((f) => console.log(`KEPT [${f.why}] ${f.file}: ${f.what}`));
    bad.forEach((f) => console.log(`FAIL [${f.kind}] ${f.file}: ${f.what}`));
    console.log(
      `scan-upstream: ${dir}: ${files} files, ${bad.length} findings, ${kept.length} kept on purpose`,
    );
    process.exitCode ||= bad.length ? 1 : 0;
  }
}
