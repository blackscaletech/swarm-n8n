# Dependency Exposure Review

Updated December 22, 2026 for version 0.2.1 and the pinned n8n 2.50.18
acceptance host. This is not a security
certification of n8n itself. Official CLI/scanner releases and the matching
workflow peer are updated without dependency overrides or scanner suppressions.

## What Ships

The tarball contains the compiled node, credential, static logo, README, license
and package metadata. It has no runtime, optional or bundled dependencies.
Its only external runtime import is the host API, `n8n-workflow`. The package
check parses compiled JavaScript to reject other external imports, computed
imports and relative imports outside the packaged files.

The native n8n installer removes development, peer and optional dependency
declarations before installation. Our acceptance test invokes that actual
installer with the exact local tarball; only the registry download is replaced
because the package is unpublished. It then runs n8n's real npm installation.
Zero dependency modules are added. Functional acceptance uses the host's normal
module resolution, without a manually supplied peer symlink.

Do not infer this from `npm audit --omit=dev` alone: npm can install peers in
other installation contexts. This package is intended for installation in n8n.

## Advisory Classification

The full development audit remains available through `npm run audit:dependencies`.
Affected parent entries often repeat the same root advisory; the count is not a
count of confirmed vulnerabilities in the Swarm node.

Review inputs are limited to the tagged repository, its packaged files and
the locked tooling. Do not run the release job against unreviewed sources.
The reviewed lock uses cross-spawn 7.1.2. The remaining advisory roots are:

| Package | Exposure in this release |
| --- | --- |
| css-what 7.0.0 | The official lint plugins use css-select for icon contrast. Our checked-in SVG has no embedded CSS selectors. No workflow supplies icons, selectors or a CSS output destination to the linter. See [parsing](https://github.com/advisories/GHSA-2xp8-p559-r942), [serialization](https://github.com/advisories/GHSA-9j36-46c5-8qff) and [delimiters](https://github.com/advisories/GHSA-4x64-245j-54h4). |
| glob 11.1.0 | CLI cleanup is limited to the reviewed tree. The job has an independent time limit and does not depend on [abort behavior](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) for isolation. |
| minimatch 10.2.6 | Tooling uses fixed build and lint patterns, not workflow data. No authorization decision relies on [escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4) or [matching arbitrary patterns](https://github.com/advisories/GHSA-g3hv-75wg-m249). |
| semver 7.7.3 | CLI dependencies pin @n8n/utils 2.7.1. Only reviewed version strings reach development [range parsing](https://github.com/advisories/GHSA-rfgr-cjwv-66j6). The qualified workflow peer resolves its own semver 7.8.6. |
| tmp 0.2.4 | The official scanner pins this version. Its call to tmp.dirSync passes only a constant cleanup option, not a [prefix or postfix](https://github.com/advisories/GHSA-ph9p-34f9-6g65). This high severity advisory remains in the scanner. |
| uuid 10.0.0 | Two development copies below LangChain classic and community. No Swarm node code calls UUID [buffer APIs](https://github.com/advisories/GHSA-w5hq-g745-h8pq). The workflow peer resolves uuid 11.1.1. |

Exact advisory IDs, versions, paths and severities are retained in the unfiltered
local npm audit report. Counts can change with the advisory feed.

## Review And Release Status

The node can be reviewed independently of the complete development dependency
tree. Official strict lint and scanner checks, native functional acceptance,
source/package checks and provenance requirements remain mandatory and unchanged.
No vulnerable package was renamed, overridden, forked or hidden from the audit.

The owner-approved `npm run review:dependencies` gate retains the unfiltered
audit and visibly reports the reviewed findings. Its six root-package reviews
are bound to exact versions, installation paths, advisory IDs and severities,
the qualified toolchain and the no-added-runtime-dependencies boundary. New or
changed findings, incomplete reports and an expired review block release.
This review expires December 31, 2026; rerun it on the exact release source.
`npm run audit:dependencies` remains unchanged and currently exits nonzero.

Publication and submission remain subject to final owner approval. Review
readiness does not mean the upstream libraries are patched or all host risk is
eliminated. No n8n verification requirement is waived by this custom review.

For self-hosted use, maintain n8n security updates, restrict workflow and
credential access, and apply execution-resource and data-retention limits.
n8n Cloud operators manage their platform libraries. A community node cannot
patch those host installations. Keep Swarm connections scoped and read-only
unless a workflow deliberately needs permitted writes.
