#!/usr/bin/env tsx
/**
 * Unit tests for .github/scripts/find-pull-requests.cjs, which decides which
 * open pull requests a doorbell, sweep or manual run should look at. Run with
 * `npm test`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { findPullRequests, SWEEP_WINDOW_MS } = require("../.github/scripts/find-pull-requests.cjs");

const REPO = { owner: "esphome", repo: "esphome-devices" };

type Pr = {
  number: number;
  head: { sha: string; repo: { id: number } | null };
  updated_at: string;
};

const pr = (number: number, sha: string, repoId: number | null, updatedAt = "2026-01-01T00:00:00Z"): Pr => ({
  number,
  head: { sha, repo: repoId === null ? null : { id: repoId } },
  updated_at: updatedAt,
});

function call(
  context: { eventName: string; payload?: unknown },
  opts: { pulls?: Pr[]; prNumber?: string } = {}
) {
  const seen: Record<string, unknown>[] = [];
  const list = () => undefined;
  const github = {
    paginate: async (fn: unknown, args: Record<string, unknown>) => {
      assert.equal(fn, list);
      seen.push(args);
      return opts.pulls ?? [];
    },
    rest: { pulls: { list } },
  };
  return findPullRequests({
    github,
    context: { repo: REPO, payload: {}, ...context },
    prNumber: opts.prNumber,
  }).then((r: number[]) => ({ r, seen }));
}

test("dispatch: a valid number is returned without listing", async () => {
  const { r, seen } = await call({ eventName: "workflow_dispatch" }, { prNumber: "123" });
  assert.deepEqual(r, [123]);
  assert.equal(seen.length, 0);
});

for (const bad of ["abc", "0", "-1", "1.5", ""]) {
  test(`dispatch: "${bad}" is not a pull request number`, async () => {
    await assert.rejects(
      () => call({ eventName: "workflow_dispatch" }, { prNumber: bad }),
      /is not a pull request number/
    );
  });
}

test("workflow_run: matches by head sha and head repository id", async () => {
  const run = { head_sha: "abc", head_repository: { id: 7 } };
  const { r, seen } = await call(
    { eventName: "workflow_run", payload: { workflow_run: run } },
    {
      pulls: [
        pr(1, "abc", 7),
        pr(2, "other", 7), // wrong commit
        pr(3, "abc", 8), // same commit on another repository
        pr(4, "abc", null), // deleted fork
        pr(5, "abc", 7), // a second PR on the same commit
      ],
    }
  );
  assert.deepEqual(r, [1, 5]);
  assert.deepEqual(seen[0], {
    ...REPO,
    state: "open",
    sort: "updated",
    direction: "desc",
    per_page: 100,
  });
});

test("workflow_run: a run with no head repository matches nothing", async () => {
  const run = { head_sha: "abc", head_repository: null };
  const { r } = await call(
    { eventName: "workflow_run", payload: { workflow_run: run } },
    { pulls: [pr(1, "abc", 7)] }
  );
  assert.deepEqual(r, []);
});

test("schedule: only PRs updated within the sweep window", async () => {
  const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
  const { r, seen } = await call(
    { eventName: "schedule" },
    {
      pulls: [
        pr(1, "a", 1, ago(60 * 1000)),
        pr(2, "b", 1, ago(SWEEP_WINDOW_MS - 60 * 1000)),
        pr(3, "c", 1, ago(SWEEP_WINDOW_MS + 60 * 1000)),
        pr(4, "d", 1, ago(10 * SWEEP_WINDOW_MS)),
      ],
    }
  );
  assert.deepEqual(r, [1, 2]);
  assert.deepEqual(seen[0], {
    ...REPO,
    state: "open",
    sort: "updated",
    direction: "desc",
    per_page: 100,
  });
});

test("the sweep window is two hours", () => {
  assert.equal(SWEEP_WINDOW_MS, 2 * 60 * 60 * 1000);
});
