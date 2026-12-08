#!/usr/bin/env tsx
/**
 * Unit tests for the Dependabot update classifier used by the auto-merge
 * workflow:
 *   .github/scripts/dependabot-update-type.cjs
 *
 * Covers the `updateType` function on commit JSON shaped like the GitHub
 * commits API and the CLI path (commit JSON on stdin, result on stdout). No
 * network. Run with `npm test`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import * as path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const scriptPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../.github/scripts/dependabot-update-type.cjs",
);
const { updateType, UNKNOWN } = require(scriptPath) as {
  updateType: (commitJson: string) => string;
  UNKNOWN: string;
};

// One `updated-dependencies` entry.
const dep = (name: string, type?: string): string =>
  `- dependency-name: ${name}\n  dependency-version: 1.2.3\n  dependency-type: direct:production\n` +
  (type === undefined ? "" : `  update-type: ${type}\n`);

// A Dependabot commit message with a metadata block around `entries`.
const message = (entries: string, body = "Bump things\n\nBumps stuff.\n"): string =>
  `${body}\n---\nupdated-dependencies:\n${entries}...\n\nSigned-off-by: dependabot[bot] <support@github.com>\n`;

// The commits API response for a commit with the given message.
const commit = (
  msg: unknown,
  {
    login = "dependabot[bot]",
    committer = "web-flow",
    verified = true,
  }: { login?: string; committer?: string; verified?: boolean } = {},
): string =>
  JSON.stringify({
    author: { login },
    committer: { login: committer },
    commit: { message: msg, verification: { verified } },
  });

const ASTRO = `Bump astro from 7.4.12 to 7.4.13

Bumps [astro](https://github.com/withastro/astro/tree/HEAD/packages/astro) from 7.4.12 to 7.4.13.
- [Release notes](https://github.com/withastro/astro/releases)
- [Changelog](https://github.com/withastro/astro/blob/main/packages/astro/CHANGELOG.md)
- [Commits](https://github.com/withastro/astro/commits/astro@7.4.13/packages/astro)

---
updated-dependencies:
- dependency-name: astro
  dependency-version: 7.4.13
  dependency-type: direct:production
  update-type: version-update:semver-patch
...

Signed-off-by: dependabot[bot] <support@github.com>
`;

test("UNKNOWN is exported as 'unknown'", () => {
  assert.equal(UNKNOWN, "unknown");
});

test("the real astro commit is a patch", () => {
  assert.equal(updateType(commit(ASTRO)), "patch");
});

test("a minor bump is minor", () => {
  assert.equal(updateType(commit(message(dep("a", "version-update:semver-minor")))), "minor");
});

test("a major bump is major", () => {
  assert.equal(updateType(commit(message(dep("a", "version-update:semver-major")))), "major");
});

test("a grouped update takes the largest level", () => {
  const entries = dep("a", "version-update:semver-patch") + dep("b", "version-update:semver-major");
  assert.equal(updateType(commit(message(entries))), "major");
});

test("a commit not authored by dependabot is unknown", () => {
  const msg = message(dep("a", "version-update:semver-patch"));
  assert.equal(updateType(commit(msg, { login: "someone" })), UNKNOWN);
});

test("a verified commit with a human committer is unknown", () => {
  const msg = message(dep("a", "version-update:semver-patch"));
  assert.equal(updateType(commit(msg, { committer: "someone" })), UNKNOWN);
});

test("an unverified commit is unknown", () => {
  const msg = message(dep("a", "version-update:semver-patch"));
  assert.equal(updateType(commit(msg, { verified: false })), UNKNOWN);
});

test("invalid JSON is unknown", () => {
  assert.equal(updateType("not json"), UNKNOWN);
  assert.equal(updateType(""), UNKNOWN);
});

test("JSON without commit fields is unknown", () => {
  assert.equal(updateType("null"), UNKNOWN);
  assert.equal(updateType("{}"), UNKNOWN);
});

test("a message that is not a string is unknown", () => {
  assert.equal(updateType(commit(42)), UNKNOWN);
});

test("a message without a metadata block is unknown", () => {
  assert.equal(updateType(commit("Bump a from 1.0.0 to 1.0.1\n")), UNKNOWN);
});

test("a block without the closing ... is unknown", () => {
  const msg = "Bump\n\n---\nupdated-dependencies:\n" + dep("a", "version-update:semver-patch");
  assert.equal(updateType(commit(msg)), UNKNOWN);
});

test("a --- not followed by updated-dependencies is unknown", () => {
  assert.equal(updateType(commit("Bump\n\n---\nsomething else\n...\n")), UNKNOWN);
});

test("an entry without update-type is unknown", () => {
  const entries = dep("a", "version-update:semver-patch") + dep("b");
  assert.equal(updateType(commit(message(entries))), UNKNOWN);
});

test("an unrecognised update-type is unknown", () => {
  assert.equal(updateType(commit(message(dep("a", "version-update:semver-foo")))), UNKNOWN);
});

test("a block with no entries is unknown", () => {
  assert.equal(updateType(commit(message(""))), UNKNOWN);
});

test("an update-type line before any entry is ignored", () => {
  const entries = "  update-type: version-update:semver-major\n" + dep("a", "version-update:semver-patch");
  assert.equal(updateType(commit(message(entries))), "patch");
});

test("an earlier --- in the body does not hide the real block", () => {
  const body = "Bump a\n\nRelease notes\n\n---\n\nMore notes\n";
  const msg = message(dep("a", "version-update:semver-minor"), body);
  assert.equal(updateType(commit(msg)), "minor");
});

test("CRLF line endings work", () => {
  const msg = message(dep("a", "version-update:semver-patch")).replace(/\n/g, "\r\n");
  assert.equal(updateType(commit(msg)), "patch");
});

test("CLI reads commit JSON on stdin and prints the result", () => {
  const run = (input: string) => spawnSync(process.execPath, [scriptPath], { input, encoding: "utf8" });
  const ok = run(commit(ASTRO));
  assert.equal(ok.status, 0);
  assert.equal(ok.stdout, "patch\n");
  assert.equal(run("").stdout, "unknown\n");
});
