# Website verification

`npm run verify:release -- --keep-artifacts` runs source checks and complete CN, IO, and
Preview builds. It writes command outcomes, build durations, failures, and static-export
inventories to `.release-artifacts/release-verification.json`. `--source-only` runs the
source checks on development machines; full export requires a case-sensitive filesystem.

PR Preview runs one CRM-disabled build through `npm run build:preview`, packages its export,
and verifies the artifact handoff before deployment. Guide Release Verification is a manually
dispatched Linux workflow for the CN, IO, and Preview release configurations. It verifies
shared source once and reuses that record for each build with the same revision and toolchain.

The release gate focuses on current source data, content generation, lint/type checks, completed
HTML, route and metadata behavior, security, and artifact integrity. Guide source content is
checked once. FAQ route verification includes the registry check; the full alias HTTP check
includes case-only routes. The production FAQ SEO graph verifies route and sitemap coverage;
Preview retains its separate FAQ HTML count check.

Development regression suites and historical G1/G2 acceptance run on demand through their
existing npm commands or `node --test scripts/<name>.test.js`. For release changes, run:

```bash
npm run verify:release-regression
npm run verify:site-artifact
```

Historical acceptance remains available through `npm run verify:guide-release`,
`npm run verify:guide-g2-release`, and their regression commands. These suites have a separate
execution lifecycle from the default publication gate.

Every release build uses `npm run build`, including Content Collections, robots/LLMs generation,
locale and redirect processing, RSC cleanup, HTML language correction, and Pagefind generation.
Sealing requires successful records for every remaining source and variant check. The CN Docker
image copies the sealed export and runtime configuration, checks the CN identity and Nginx
configuration, and receives an HTTP check against the packaged container. Artifact consumers
retain identity, checksum, regular-file, and trusted-configuration validation.

External Solutions and documentation HTTP checks run separately against explicitly supplied
targets.

## Documentation host owner-routing evidence

`npm run verify:documentation-host -- --cn-target <https-url> --io-target <https-url> \
  --contract scripts/fixtures/documentation-host-contract.json --output <json>` runs the
external docs black-box contract with production targets supplied by the release operator. The
contract checks unprefixed owner HTTP 200/self-canonical pages, direct same-host and cross-host 301s with query
preservation, reciprocal `zh-CN`/`en`/`x-default` hreflang, owner robots/sitemap signals, and the 224-path
English audit sample. Responses are captured under `<output-basename>-responses/`.

Pass `--rollback-input <json>` to provide the tested host-scoped rollback unit when it is kept in
a separate release artifact. The contract fixture records the previous revision and restore paths;
the runner never assumes an external docs production target.

## Technical content

Technical pages are authored in `src/content/tech-center/`. The article registry is
`src/components/tech-center/entries.json`; the Chinese and English search indexes are
`public/tech-center/search-index.json` and `search-index.en.json`.

```bash
npm run verify:technical-content
npm run verify:technical-content-regression
npm run verify:technical-export-regression
npm run build
```

Source verification checks every indexed body, normalized unique route, public source URL,
and locale search projection. The completed export checks owner routes, canonical URLs,
hreflang, robots, sitemap coverage, redirects, and the Technical Center JavaScript budget.
Git records content revisions and batch history.

Stage pages declare `page_type: Issue list` (English) or `page_type: 问题清单聚合页`
(Chinese) in front matter. `src/content/tech-center/stage-returns.json` supplies each
article's designated return. Source checks enforce full route ownership, resolvable
same-language return targets, and the stage page's landscape link; the article body may
use any section or link layout. Completed-export checks verify visible links and
destination reachability.

An explicit JSON or XLSX delivery can be imported with
`npm run import:technical-content -- --write --source <delivery-directory>`.
Use `--check` in place of `--write` to compare the delivery with committed content.

PR Preview publishes its single CRM-disabled build. The manual Guide workflow covers the
full release configurations and Docker runtime.

## China Site rollout and search notifications

The image workflow on upstream `main` requests deployment by digest. A green run confirms
the request succeeded. Check the run summary for the rollout and each search provider.

- **Rollout** checks the deployment UID, generation, and image digest every 15 seconds for
  up to ten minutes. Pending means the controller or replicas are catching up. Ready means
  the controller observed this generation and all desired replicas are updated and available.
  During the wait, a failed read gets one more check. Two consecutive read failures skip
  delivery. The fresh check before Baidu must succeed on its first try.
  If the image is unchanged, the check uses the UID and generation read before the update.
  Notifications are skipped if the target cannot be verified, is being deleted, has been replaced,
  exceeds its progress deadline, or does not become ready in time.
- **IndexNow and Baidu** each get at most one POST per run attempt, using the original
  pre-deployment sitemap and verified export. The summary reports accepted versus planned
  URLs and truncation. Submitted means API acceptance. Partial or failed delivery leaves
  publication intact. Check skipped reasons for invalid inputs, missing credentials or a
  changed rollout. A lost response can mean delivery is uncertain. Check the provider before
  resubmitting. A rerun takes a fresh snapshot.

## Customer migration release evidence

`npm run verify:customer-migration-release -- --contract <json> --output <json>` runs the
manifest-derived 231-source contract against both the approved preview and production origins.
The release contract records the repository revision, approved origin pair for each environment,
the tested previous ingress revision and migration digest, and a 72-hour observation containing
404, 5xx, redirect, canonical, and crawl-file metrics. The runner retains response headers and
metadata in the JSON output and response bodies in `<output-basename>-responses/<environment>/`.

Use `scripts/fixtures/customer-migration-release-contract.json` as the reproducible contract
shape. Replace its environment targets and observation values with the release-approved inputs,
then retain the JSON output and response directories as the production evidence bundle.

## Delivery evidence lifecycle

Retire a one-time importer and its batch ledgers after retaining the raw inputs, immutable
base and candidate revisions, executable checkout, reproduction commands and successful
initial acceptance. Verify restoration from the archive before removing the files. Keep
execution logs and source hashes with that evidence; maintain current articles, registries,
route rules and source/export checks in this repository. Run historical tools from their
original checkout so relative imports and repository-root paths keep their meaning.

For PR #299, the archive is `fastgpt-data/Week08/pr299-retirement-evidence/` in the owner's
content-data workspace. It includes all 38 original inputs, a self-contained Git bundle,
seven retired files, reproduction instructions, checksums, preservation results and the
review experiment. Its source revision is
[`405b02ff210b90cac0b5e4a19660c5fdb044f800`](https://github.com/yangchuansheng/fastgpt-home/tree/405b02ff210b90cac0b5e4a19660c5fdb044f800).
Retrieve that archive for initial or post-publication acceptance; daily verification uses
`npm run verify:release`. Preserve the archive through production acceptance and any later
audit retention period. Week06 G1/G2 acceptance commands remain available on demand.

PR #299 requires explicit owner approval before merge or production publication, with
automatic merge disabled. After approval, use the existing image workflow and record the
candidate image digest plus the previous known-good digest. Run the archived bounded-live
checks from the acceptance checkout after deployment and retain their results there. Roll
back by restoring the previous image digest and verifying the rollout and affected routes.
