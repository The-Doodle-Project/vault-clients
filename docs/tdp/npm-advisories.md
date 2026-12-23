# npm advisories (TDP-1048, audit finding M9)

Checked 2026-12-13 with `npm audit --package-lock-only`.

|                                       | critical | high | moderate | low | total |
| ------------------------------------- | -------- | ---- | -------- | --- | ----- |
| Before                                | 8        | 23   | 95       | 2   | 128   |
| After                                 | 7        | 12   | 90       | 2   | 111   |
| After, production only (`--omit=dev`) | 0        | 0    | 2        | 0   | 2     |

## Fixed (semver-compatible patch or minor bumps, exact pins kept)

| Package                                                                                                                                                                                                 | From    | To              | Advisories                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@angular/core`, `compiler`, `common`, `router`, `forms`, `platform-browser`, `animations`, `platform-browser-dynamic`, `compiler-cli`                                                                  | 21.2.17 | 21.2.27         | XSS through i18n event-handler attributes, host-binding sanitisation bypass (GHSA-jhpw-976m-542j, GHSA-p297-fm68-3q8c, GHSA-jj27-h5hq-8x99, GHSA-hh8m-fm6v-7cvg) |
| `node-forge` (root and `apps/cli`)                                                                                                                                                                      | 1.4.0   | 1.4.4           | GHSA-4642-5mcj-2rqw, GHSA-6wvx-3r32-xmcg, GHSA-525v-9gp9-w22h                                                                                                    |
| `multer` (root and `apps/cli`)                                                                                                                                                                          | 2.4.0   | 2.5.0           | GHSA-q7qp-rjg7-q26m                                                                                                                                              |
| `ws` (transitive; not pinned in any `package.json`)                                                                                                                                                     | 8.22.0  | 8.23.2          | GHSA-37g9-w4hg-h9qr                                                                                                                                              |
| `axios`, `body-parser`, `follow-redirects`, `joi`, `cross-spawn`, `undici` (root 7.30.0 to 7.30.5 and node-gyp's 6.29.0 to 6.29.2), `tar` 7.5.22 to 7.5.24 (still flagged, no fix offered) (transitive) | various | latest in range | lockfile-only bumps                                                                                                                                              |
| `@microsoft/signalr`'s nested `ws` 7.5.13 to 7.5.15; `@babel/parser`, `@babel/types` and their helpers; compiler-cli's nested `@babel/core` 7.29.0 to 7.29.7                                            | various | latest in range | lockfile-only bumps pulled in by the Angular update                                                                                                              |

The Angular packages move together because each peer-pins the others exactly.

## Left alone, with reason

All remaining high and critical items are in development tooling and are not in the web vault or extension bundle
(`npm audit --omit=dev` reports no high or critical).

| Package                                                                                                                                   | Fix                        | Why not bumped                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@angular/cli`, `@angular-devkit/build-angular`, `@angular/build`, `piscina`, `http-proxy-middleware`, `zod`, `@modelcontextprotocol/sdk` | 21.2.33                    | Patch bump, but it rewrites about 1,700 lockfile lines and trips an npm peer-resolution bug with `@angular/localize`. Do it as its own change with a real build. Build tooling only. |
| `storybook`                                                                                                                               | 10.6.10                    | Part of a lockstep `@storybook/*` set; needs a Storybook build to verify. Dev only.                                                                                                  |
| `@storybook/angular`, `@storybook/builder-webpack5`, `webpack-dev-middleware`                                                             | 11.0.5                     | Major bump. Dev only.                                                                                                                                                                |
| `concurrently`, `shell-quote`                                                                                                             | 9.2.5                      | Dev script runner. Bump with the tooling change.                                                                                                                                     |
| `svgo`                                                                                                                                    | 4.1.0                      | Build-time icon optimisation. Bump with the tooling change.                                                                                                                          |
| `picomatch`                                                                                                                               | `@compodoc/compodoc` 2.0.0 | Major bump of a docs generator. Dev only.                                                                                                                                            |
| `sockjs`, `websocket-driver`                                                                                                              | `webpack-dev-server` 6.2.1 | Major bump; dev server only.                                                                                                                                                         |
| `undici`                                                                                                                                  | `nx` 24.1.1                | Major bump; monorepo tooling only.                                                                                                                                                   |
| `tar`                                                                                                                                     | none offered               | Transitive of build tooling; no non-breaking fix.                                                                                                                                    |

## Accepted by Derek, with an end date

| Package                        | Advisories                               | Until      | Why                                                                                                                                               |
| ------------------------------ | ---------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domutils` 1.7.0, 2.8.0, 3.2.2 | GHSA-42h4-gpjh-8xhf, GHSA-67qx-9g9r-35qr | 2027-01-22 | Build and test tools only, in no package we ship. The fix (4.1.0) is ESM-only and the tools still ask for 1.x to 3.x. Entries: `osv-scanner.toml` |

Note: `npm audit fix --package-lock-only` aborts on this tree (`Unable to resolve reference $tailwindcss`, an npm
override-reference bug), so the bumps were made by editing the pins and running targeted `npm install/update --package-lock-only`.
