#!/usr/bin/env tsx
/**
 * Unit tests for the Dependabot update classifier used by the auto-merge
 * workflow:
 *   .github/scripts/dependabot-update-type.cjs
 *
 * Covers the `updateType` function on realistic unified diffs and the CLI
 * path (diff on stdin, result on stdout). No network. Run with `npm test`.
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
  updateType: (diff: string) => string;
  UNKNOWN: string;
};

// A one-line change inside a hunk.
const change = (removed: string, added: string): string => `@@ -1 +1 @@\n-${removed}\n+${added}\n`;

test("UNKNOWN is exported as 'unknown'", () => {
  assert.equal(UNKNOWN, "unknown");
});

test("pin jumps are classified by the first differing component", () => {
  const cases: [string, string, string][] = [
    ["ruff==0.17.4", "ruff==0.17.5", "patch"],
    ["ruff==0.17.4", "ruff==0.18.0", "minor"],
    ["ruff==1.9.0", "ruff==2.0.0", "major"],
    ["ruff==1.2", "ruff==1.2.1", "patch"],
    ["esphome==2026.11.0", "esphome==2026.11.1", "patch"],
  ];
  for (const [removed, added, expected] of cases) {
    assert.equal(updateType(change(removed, added)), expected, `${removed} -> ${added}`);
  }
});

test("a four-part version jump past the third component is a patch", () => {
  assert.equal(updateType(change("x==1.2.3.4", "x==1.2.3.5")), "patch");
});

test("a github-actions bump of lock and workflow lines is a patch", () => {
  const diff = [
    "diff --git a/.github/workflows/actions.lock b/.github/workflows/actions.lock",
    "index 1111111..2222222 100644",
    "--- a/.github/workflows/actions.lock",
    "+++ b/.github/workflows/actions.lock",
    "@@ -4,5 +4,5 @@",
    "     '.github/workflows/ci.yml':",
    "-        - 'actions/checkout@v7.0.1'",
    "+        - 'actions/checkout@v7.0.2'",
    "diff --git a/.github/workflows/ci.yml b/.github/workflows/ci.yml",
    "index 3333333..4444444 100644",
    "--- a/.github/workflows/ci.yml",
    "+++ b/.github/workflows/ci.yml",
    "@@ -10,3 +10,3 @@",
    "       - name: Check out",
    "-        uses: actions/checkout@v7.0.1",
    "+        uses: actions/checkout@v7.0.2",
    "",
  ].join("\n");
  assert.equal(updateType(diff), "patch");
});

test("a codspeedhq/action bump with commit lines is a minor", () => {
  const diff = [
    "diff --git a/.github/workflows/actions.lock b/.github/workflows/actions.lock",
    "--- a/.github/workflows/actions.lock",
    "+++ b/.github/workflows/actions.lock",
    "@@ -20,4 +20,4 @@",
    "-        - 'codspeedhq/action@v5.6.3'",
    "-          commit: 'sha1-0123456789abcdef0123456789abcdef01234567'",
    "+        - 'codspeedhq/action@v5.8.0'",
    "+          commit: 'sha1-fedcba9876543210fedcba9876543210fedcba98'",
    "diff --git a/.github/workflows/bench.yml b/.github/workflows/bench.yml",
    "--- a/.github/workflows/bench.yml",
    "+++ b/.github/workflows/bench.yml",
    "@@ -8,1 +8,1 @@",
    "-        uses: codspeedhq/action@v5.6.3",
    "+        uses: codspeedhq/action@v5.8.0",
    "",
  ].join("\n");
  assert.equal(updateType(diff), "minor");
});

test("an npm bump of package.json and package-lock.json is a patch", () => {
  const diff = [
    "diff --git a/package.json b/package.json",
    "--- a/package.json",
    "+++ b/package.json",
    "@@ -20,1 +20,1 @@",
    '-    "astro": "^7.4.12",',
    '+    "astro": "^7.4.13",',
    "diff --git a/package-lock.json b/package-lock.json",
    "--- a/package-lock.json",
    "+++ b/package-lock.json",
    "@@ -30,5 +30,5 @@",
    '     "node_modules/astro": {',
    '-      "version": "7.4.12",',
    '-      "resolved": "https://registry.npmjs.org/astro/-/astro-7.4.12.tgz",',
    '-      "integrity": "sha512-AAAA",',
    '+      "version": "7.4.13",',
    '+      "resolved": "https://registry.npmjs.org/astro/-/astro-7.4.13.tgz",',
    '+      "integrity": "sha512-BBBB",',
    "",
  ].join("\n");
  assert.equal(updateType(diff), "patch");
});

test("an npm lockfile bump of js-yaml is a minor", () => {
  const diff = [
    "diff --git a/package-lock.json b/package-lock.json",
    "--- a/package-lock.json",
    "+++ b/package-lock.json",
    "@@ -1,5 +1,5 @@",
    '-      "version": "4.2.0",',
    '-      "resolved": "https://registry.npmjs.org/js-yaml/-/js-yaml-4.2.0.tgz",',
    '-      "integrity": "sha512-AAAA",',
    '+      "version": "4.3.2",',
    '+      "resolved": "https://registry.npmjs.org/js-yaml/-/js-yaml-4.3.2.tgz",',
    '+      "integrity": "sha512-BBBB",',
    "",
  ].join("\n");
  assert.equal(updateType(diff), "minor");
});

test("the largest jump across file diffs wins", () => {
  const diff = [
    "diff --git a/a.txt b/a.txt",
    "@@ -1 +1 @@",
    "-x==1.0.0",
    "+x==1.0.1",
    "diff --git a/b.txt b/b.txt",
    "@@ -1 +1 @@",
    "-y==1.9.0",
    "+y==2.0.0",
    "diff --git a/c.txt b/c.txt",
    "@@ -1 +1 @@",
    "-z==1.0.0",
    "+z==1.1.0",
    "",
  ].join("\n");
  assert.equal(updateType(diff), "major");
});

test("diff header lines are ignored", () => {
  const diff = [
    "diff --git a/v1.0.0 b/v2.0.0",
    "--- a/v1.0.0",
    "+++ b/v2.0.0",
    "@@ -1 +1 @@",
    "-x==1.0.0",
    "+x==1.0.1",
    "",
  ].join("\n");
  assert.equal(updateType(diff), "patch");
});

test("'No newline at end of file' markers are ignored", () => {
  const diff = [
    "@@ -1 +1 @@",
    "-x==1.0.0",
    "\\ No newline at end of file",
    "+x==1.0.1",
    "\\ No newline at end of file",
  ].join("\n");
  assert.equal(updateType(diff), "patch");
});

test("CRLF line endings, a bare CR and a missing trailing newline are handled", () => {
  assert.equal(updateType("@@ -1 +1 @@\r\n-x==1.0.0\r\n+x==1.1.0\r\n"), "minor");
  assert.equal(updateType("@@ -1 +1 @@\r-x==1.0.0\r+x==2.0.0"), "major");
});

test("an unpaired change block is unknown", () => {
  const diff = ["@@ -1,2 +1 @@", "-x==1.0.0", "-y==1.0.0", "+x==1.0.1", ""].join("\n");
  assert.equal(updateType(diff), "unknown");
});

test("an unpaired block at the very end of the diff is unknown", () => {
  assert.equal(updateType("@@ -1 +1,2 @@\n-x==1.0.0\n+x==1.0.1\n+y==1.0.0"), "unknown");
});

test("a differing version count is unknown", () => {
  assert.equal(updateType(change("x==1.0.0", "x==1.0.1 y==2.0.0")), "unknown");
  assert.equal(updateType(change("x==1.0.0", "x")), "unknown");
});

test("no version, an unchanged version and an empty diff are unknown", () => {
  assert.equal(updateType(""), "unknown");
  assert.equal(updateType(change("sha: abc", "sha: def")), "unknown");
  assert.equal(updateType(change("x==1.0.0", "x==1.0.0  # pinned")), "unknown");
});

test("a downgrade is still classified by the size of the jump", () => {
  assert.equal(updateType(change("x==2.0.0", "x==1.0.0")), "major");
  assert.equal(updateType(change("x==1.2.1", "x==1.2")), "patch");
});

test("the CLI reads the diff from stdin and prints the update type", () => {
  const run = (input: string) =>
    spawnSync(process.execPath, [scriptPath], { input, encoding: "utf8" });

  const minor = run(change("x==0.17.4", "x==0.18.0"));
  assert.equal(minor.status, 0);
  assert.equal(minor.stdout, "minor\n");

  const unknown = run("");
  assert.equal(unknown.status, 0);
  assert.equal(unknown.stdout, "unknown\n");
});
