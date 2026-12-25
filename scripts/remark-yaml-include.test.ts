#!/usr/bin/env tsx
/**
 * Unit tests for src/integrations/remark-yaml-include.ts - the `packageSnippet`
 * helper and the `url=` allowlist behaviour of the remark plugin itself. Run
 * with:
 *
 *   npm test
 *
 * Uses Node's built-in test runner (node:test), so no test framework is
 * added to the project.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { VFile } from "vfile";
import type { Root } from "mdast";

import remarkYamlInclude, {
  packageSnippet,
} from "../src/integrations/remark-yaml-include.ts";

test("packageSnippet handles the canonical GitHub shapes", () => {
  assert.equal(
    packageSnippet("https://github.com/o/r/blob/main/path/x.yaml"),
    "packages:\n  device: github://o/r/path/x.yaml@main"
  );
  assert.equal(
    packageSnippet("https://github.com/o/r/blob/refs/heads/dev/x.yaml"),
    "packages:\n  device: github://o/r/x.yaml@dev"
  );
  assert.equal(
    packageSnippet("https://raw.githubusercontent.com/o/r/main/x.yaml"),
    "packages:\n  device: github://o/r/x.yaml@main"
  );
});

test("packageSnippet handles the canonical Codeberg shapes", () => {
  assert.equal(
    packageSnippet("https://codeberg.org/o/r/src/branch/main/x.yaml"),
    "packages:\n  device: codeberg://o/r/x.yaml@main"
  );
  assert.equal(
    packageSnippet("https://codeberg.org/o/r/raw/tag/v1.2.3/x.yaml"),
    "packages:\n  device: codeberg://o/r/x.yaml@v1.2.3"
  );
});

test("packageSnippet returns null for Codeberg with too few segments", () => {
  assert.equal(packageSnippet("https://codeberg.org/o/r/src/branch/main"), null);
});

test("packageSnippet returns null for Codeberg with the wrong type segment", () => {
  assert.equal(
    packageSnippet("https://codeberg.org/o/r/src/blob/main/x.yaml"),
    null
  );
});

test("packageSnippet handles the canonical GitLab shape", () => {
  assert.equal(
    packageSnippet("https://gitlab.com/o/r/-/blob/main/x.yaml"),
    "packages:\n  device: gitlab://o/r/x.yaml@main"
  );
  assert.equal(
    packageSnippet("https://gitlab.com/o/r/-/raw/v1.2.3/dir/x.yaml"),
    "packages:\n  device: gitlab://o/r/dir/x.yaml@v1.2.3"
  );
});

test("packageSnippet returns null for a GitLab URL with a nested namespace", () => {
  // ESPHome's `gitlab://<owner>/<repo>/…` shorthand takes a single-segment
  // owner, so a nested namespace can't be expressed as a snippet.
  assert.equal(
    packageSnippet("https://gitlab.com/group/sub/proj/-/blob/main/x.yaml"),
    null
  );
});

test("packageSnippet returns null for a GitLab URL without a `-` separator", () => {
  assert.equal(
    packageSnippet("https://gitlab.com/o/r/blob/main/x.yaml"),
    null
  );
});

test("packageSnippet returns null for an unknown host and malformed input", () => {
  assert.equal(
    packageSnippet("https://bitbucket.org/o/r/raw/main/x.yaml"),
    null
  );
  assert.equal(packageSnippet("not a url"), null);
});

test("packageSnippet round-trips a %2F-encoded Codeberg branch name", () => {
  assert.equal(
    packageSnippet(
      "https://codeberg.org/o/r/src/branch/feature%2Ffoo/x.yaml"
    ),
    "packages:\n  device: codeberg://o/r/x.yaml@feature/foo"
  );
});

test("packageSnippet returns null for a segment with a bad percent-escape", () => {
  assert.equal(
    packageSnippet("https://codeberg.org/o/r/src/branch/%E0%A4%A/x.yaml"),
    null
  );
});

test("packageSnippet returns null for a percent-decoded path with a space", () => {
  // parseUpstreamUrl decodes %20 to a literal space, which ESPHome's
  // shorthand grammar rejects in the filename.
  assert.equal(
    packageSnippet("https://github.com/o/r/blob/main/a%20b/x.yaml"),
    null
  );
});

test("packageSnippet returns null for an owner outside ESPHome's grammar", () => {
  // ESPHome's owner class is [a-zA-Z0-9-]+: no underscore, no dot.
  assert.equal(
    packageSnippet("https://codeberg.org/o_x/r/src/branch/main/x.yaml"),
    null
  );
});

test("packageSnippet allows a closing bracket in the ref", () => {
  // ESPHome's GIT_REF_PATTERN excludes only the opening bracket, and git
  // refs may contain ']'. parseUpstreamUrl decodes %5D to ']'.
  assert.equal(
    packageSnippet("https://github.com/o/r/blob/release%5D/x.yaml"),
    "packages:\n  device: github://o/r/x.yaml@release]"
  );
});

// ---------------------------------------------------------------------------
// Plugin end-to-end: run the transformer over a small mdast tree so the
// allowlist behaviour is exercised through the real call site rather than
// only via the pure helper above.
// ---------------------------------------------------------------------------

function codeRoot(meta: string): Root {
  return {
    type: "root",
    children: [{ type: "code", lang: "yaml", meta, value: "" }],
  } as unknown as Root;
}

function renderedHtml(tree: Root): string {
  return (tree.children as unknown as { type: string; value?: string }[])
    .filter((n) => n.type === "html")
    .map((n) => n.value ?? "")
    .join("\n");
}

function runTransform(tree: Root, file: VFile): void {
  const transformer = remarkYamlInclude.call(undefined as never) as (
    tree: Root,
    file: VFile
  ) => void;
  transformer(tree, file);
}

test("plugin renders a remote-yaml-include + copy action for an allowed Codeberg url", () => {
  const tree = codeRoot(
    "url=https://codeberg.org/o/r/src/branch/main/x.yaml"
  );
  const file = new VFile({ path: "src/docs/devices/Foo/index.md" });
  runTransform(tree, file);

  const html = renderedHtml(tree);
  assert.match(
    html,
    /<remote-yaml-include url="https:\/\/codeberg\.org\/o\/r\/src\/branch\/main\/x\.yaml">/
  );
  assert.match(
    html,
    /<yaml-include-action data-include="packages:\n  device: codeberg:\/\/o\/r\/x\.yaml@main">/
  );
  assert.doesNotMatch(html, /!include/);
  assert.equal(file.messages.length, 0);
});

test("plugin renders a remote-yaml-include + copy action for an allowed GitLab url", () => {
  const tree = codeRoot("url=https://gitlab.com/o/r/-/blob/main/x.yaml");
  const file = new VFile({ path: "src/docs/devices/Foo/index.md" });
  runTransform(tree, file);

  const html = renderedHtml(tree);
  assert.match(
    html,
    /<remote-yaml-include url="https:\/\/gitlab\.com\/o\/r\/-\/blob\/main\/x\.yaml">/
  );
  assert.match(
    html,
    /<yaml-include-action data-include="packages:\n  device: gitlab:\/\/o\/r\/x\.yaml@main">/
  );
  assert.equal(file.messages.length, 0);
});

test("plugin renders a source header + packages snippet for a file= fence", () => {
  const tree = codeRoot("file=config.yaml");
  const file = new VFile({ path: "src/docs/devices/geekmagic-ultra/index.md" });
  runTransform(tree, file);

  const html = renderedHtml(tree);
  assert.match(html, /yaml-source-header/);
  assert.match(
    html,
    /<yaml-include-action data-include="packages:\n  device: github:\/\/esphome\/devices\.esphome\.io\/src\/docs\/devices\/geekmagic-ultra\/config\.yaml@main">/
  );
  assert.doesNotMatch(html, /!include/);
  assert.equal(file.messages.length, 0);
});

test("plugin rejects a disallowed host and leaves the code node in place", () => {
  const tree = codeRoot("url=https://bitbucket.org/o/r/raw/main/x.yaml");
  const file = new VFile({ path: "src/docs/devices/Foo/index.md" });
  runTransform(tree, file);

  assert.equal(tree.children.length, 1);
  assert.equal((tree.children[0] as { type: string }).type, "code");
  assert.equal(file.messages.length, 1);
  assert.match(file.messages[0].reason, /is not allowed/);
});

test("plugin warns on a non-canonical shape from an allowed host and leaves the code node in place", () => {
  for (const url of [
    "https://codeberg.org/o/r/src/main/x.yaml", // legacy Gitea shape
    "https://gitlab.com/o/r/blob/main/x.yaml", // no `-` separator
    "https://github.com/o/r/tree/main", // directory listing
  ]) {
    const tree = codeRoot(`url=${url}`);
    const file = new VFile({ path: "src/docs/devices/Foo/index.md" });
    runTransform(tree, file);

    assert.equal(tree.children.length, 1, url);
    assert.equal((tree.children[0] as { type: string }).type, "code", url);
    assert.equal(file.messages.length, 1, url);
    assert.match(file.messages[0].reason, /not a recognised upstream yaml file URL/, url);
  }
});

test("plugin renders a nested-namespace GitLab url without a copy action", () => {
  const tree = codeRoot("url=https://gitlab.com/group/sub/proj/-/blob/main/x.yaml");
  const file = new VFile({ path: "src/docs/devices/Foo/index.md" });
  runTransform(tree, file);

  const html = renderedHtml(tree);
  assert.match(html, /<remote-yaml-include url="https:\/\/gitlab\.com\/group\/sub\/proj\/-\/blob\/main\/x\.yaml">/);
  assert.doesNotMatch(html, /<yaml-include-action/);
  assert.equal(file.messages.length, 0);
});

test("plugin renders a percent-decoded path url without a copy action", () => {
  const tree = codeRoot("url=https://github.com/o/r/blob/main/a%20b/x.yaml");
  const file = new VFile({ path: "src/docs/devices/Foo/index.md" });
  runTransform(tree, file);

  const html = renderedHtml(tree);
  assert.match(
    html,
    /<remote-yaml-include url="https:\/\/github\.com\/o\/r\/blob\/main\/a%20b\/x\.yaml">/
  );
  assert.doesNotMatch(html, /<yaml-include-action/);
  assert.equal(file.messages.length, 0);
});
