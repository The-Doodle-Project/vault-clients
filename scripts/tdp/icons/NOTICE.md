# Icon sources

The web vault and extension draw their icons (the `.bwi-*` classes) from these MIT-licensed sets, vendored under `brand/icons/` (only the files `mapping.json` uses). They are not repo dependencies: `vendor.mjs` copies them from an unpacked `npm pack` tarball.

| Set | Package | Version | Licence | Licence file |
|---|---|---|---|---|
| Phosphor Icons | `@phosphor-icons/core` | 2.1.1 | MIT, copyright 2023 Phosphor Icons | `brand/licenses/LICENSE-phosphor.txt` |
| Tabler Icons | `@tabler/icons` | 3.58.0 | MIT, copyright 2020-2026 Paweł Kuna | `brand/licenses/LICENSE-tabler.txt` |

Licence files are copied from each package's `LICENSE` at the pinned version. The built output carries them in `licenses/`.

Update: unpack new tarballs outside the repo, run `node scripts/tdp/icons/vendor.mjs <phosphor-pkg-dir> [<tabler-pkg-dir>]`, update the versions here, and re-copy the LICENSE files.
