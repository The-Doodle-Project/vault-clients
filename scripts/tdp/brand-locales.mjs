// Our name in every language. Upstream's translations (60+ languages) say "Bitwarden"; only English is edited in
// the sources, so upstream syncs stay clean. This runs on the BUILT locale files, from brand-postbuild.mjs.
//   - English says TDPVault, or has no such key: swap the name and address inside the translation.
//   - English was reworded without the name: use the English entry (the translation says something we removed).
//   - attribution keys are left alone: the licence notice must name the upstream project.
import fs from "node:fs";
import path from "node:path";

export const ATTRIBUTION_KEYS = new Set(["basedOnBitwarden", "gplAttribution"]);

// The store summary. Upstream's translations of it say "free", and we make no price claims, so English is used everywhere.
export const ENGLISH_ONLY_KEYS = new Set(["extDesc"]);

const NAME = /bitwarden/i;

export function swapName(text) {
  return text
    .replace(/bitwarden\.company\.com/gi, "vault.company.com")
    .replace(/bitwarden\.(?:com|net|eu)/gi, "tdpvault.app")
    .replace(/bitwarden/gi, "TDPVault");
}

/** Returns a branded copy of one locale and how many entries changed. */
export function brandLocale(locale, en) {
  const out = {};
  let changed = 0;
  for (const [key, entry] of Object.entries(locale)) {
    out[key] = entry;
    if (ENGLISH_ONLY_KEYS.has(key) && en[key]) {
      changed += entry?.message === en[key].message ? 0 : 1;
      out[key] = en[key];
      continue;
    }
    if (ATTRIBUTION_KEYS.has(key) || !NAME.test(entry?.message ?? "")) {
      continue;
    }
    changed++;
    const reworded = en[key] && !/tdpvault/i.test(en[key].message);
    out[key] = reworded ? en[key] : { ...entry, message: swapName(entry.message) };
  }
  return { locale: out, changed };
}

/** Brands every locale file in a build. Throws when there are none: a silent no-op is worse than a failure. */
export function brandLocales(buildDir) {
  const dir = ["_locales", "locales"]
    .map((d) => path.join(buildDir, d))
    .find((d) => fs.existsSync(d));
  if (!dir) {
    throw new Error(`brand-locales: no locale folder in ${buildDir}`);
  }
  const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
  const en = read(path.join(dir, "en", "messages.json"));
  let files = 0;
  let strings = 0;
  for (const lang of fs.readdirSync(dir)) {
    const file = path.join(dir, lang, "messages.json");
    if (!fs.existsSync(file)) {
      continue;
    }
    const { locale, changed } = brandLocale(read(file), en);
    if (changed) {
      fs.writeFileSync(file, JSON.stringify(locale));
      files++;
      strings += changed;
    }
  }
  return { files, strings };
}
