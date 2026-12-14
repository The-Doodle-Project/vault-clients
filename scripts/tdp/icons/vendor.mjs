#!/usr/bin/env node
// Copies the SVGs named in mapping.json from unpacked npm packages into brand/icons/.
//   node scripts/tdp/icons/vendor.mjs <@phosphor-icons/core dir> [<@tabler/icons dir>]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { iconSource, loadMapping } from "./generate.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ICONS = path.join(HERE, "..", "..", "..", "brand", "icons");

export function vendor(pkgDirs) {
  const { icons } = loadMapping();
  let n = 0;
  for (const spec of Object.values(icons)) {
    const { rel, srcRel } = iconSource(spec);
    const pkg = pkgDirs[spec.set];
    if (!pkg) throw new Error(`no package dir given for set ${spec.set}`);
    const dest = path.join(ICONS, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(pkg, srcRel), dest);
    n += 1;
  }
  return n;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [ph, tb] = process.argv.slice(2);
  console.log(
    `vendored ${vendor({ phosphor: ph && path.join(ph, "assets"), tabler: tb && path.join(tb, "icons") })} mappings`,
  );
}
