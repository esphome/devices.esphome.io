#!/usr/bin/env tsx
/**
 * Unit tests for .github/scripts/date-published.cjs, the date-published
 * suggestion-review helpers. Run with `npm test`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  MARKER,
  utcToday,
  newDevicePages,
  findDatePublished,
  rewriteDatePublished,
  activeReviews,
  acceptedDates,
  reviewBody,
  syncReview,
  commitDateUpdate,
  updateOnApproval,
  dismissIfApplied,
  refreshSuggestions,
} = require("../.github/scripts/date-published.cjs");

const TODAY = "2026-12-07";
const HEAD = "headsha";
const dateMarker = (d: string) => `<!-- date-published: ${d} -->`;

type Call = { method: string; args: any };

interface Opts {
  reviews?: any[];
  reviewsByPull?: Record<number, any[]>;
  files?: any[];
  pulls?: any[];
  pages?: Record<string, any>; // path -> content string, or { content, encoding }
  contentError?: number; // status thrown for every getContent
  headSha?: string; // pulls.get head sha
  headShas?: string[]; // pulls.get head sha per call (overrides headSha)
  headRepo?: unknown; // pulls.get head repo (null for a deleted fork)
  graphqlError?: Error; // thrown by every graphql call
  createReviewError?: Error; // thrown by createReview
}

// A GitHub client mock that records every call. The list functions are tagged
// so paginate can dispatch reviews vs files vs pulls.
function makeGithub(opts: Opts = {}) {
  const calls: Call[] = [];
  const listReviews = Object.assign(() => {}, { _kind: "reviews" });
  const listFiles = Object.assign(() => {}, { _kind: "files" });
  const list = Object.assign(() => {}, { _kind: "list" });
  const github = {
    paginate: async (fn: { _kind?: string }, args: any) => {
      calls.push({ method: `paginate:${fn._kind}`, args });
      if (fn._kind === "list") return opts.pulls ?? [];
      if (fn._kind === "files") return opts.files ?? [];
      if (opts.reviewsByPull) return opts.reviewsByPull[args.pull_number] ?? [];
      return opts.reviews ?? [];
    },
    graphql: async (query: string, args: any) => {
      calls.push({ method: "graphql", args: { query, ...args } });
      if (opts.graphqlError) throw opts.graphqlError;
      return { createCommitOnBranch: { commit: { oid: "newoid", url: "https://example.test/c" } } };
    },
    rest: {
      pulls: {
        listReviews,
        listFiles,
        list,
        get: async (args: any) => {
          calls.push({ method: "get", args });
          const n = calls.filter((c) => c.method === "get").length - 1;
          const sha = opts.headShas ? opts.headShas[n] : opts.headSha;
          return { data: prFor(sha ?? HEAD, 7, "headRepo" in opts ? opts.headRepo : undefined) };
        },
        dismissReview: async (args: any) => {
          calls.push({ method: "dismissReview", args });
          return { data: {} };
        },
        createReview: async (args: any) => {
          calls.push({ method: "createReview", args });
          if (opts.createReviewError) throw opts.createReviewError;
          return { data: {} };
        },
      },
      repos: {
        getContent: async (args: any) => {
          calls.push({ method: "getContent", args });
          if (opts.contentError) {
            throw Object.assign(new Error("boom"), { status: opts.contentError });
          }
          const page = opts.pages?.[args.path];
          if (page === undefined) throw Object.assign(new Error("Not Found"), { status: 404 });
          if (typeof page === "string") {
            return { data: { content: Buffer.from(page).toString("base64"), encoding: "base64" } };
          }
          return { data: page };
        },
      },
    },
  };
  return { github, calls };
}

function makeCore() {
  const infos: string[] = [];
  const warnings: string[] = [];
  return {
    core: {
      info: (m: string) => infos.push(m),
      warning: (m: string) => warnings.push(m),
    },
    infos,
    warnings,
  };
}

const context = { repo: { owner: "esphome", repo: "esphome-devices" } };

function prFor(
  sha: string,
  number = 7,
  headRepo: unknown = { owner: { login: "fork" }, name: "fork-repo", full_name: "fork/fork-repo" }
) {
  return {
    number,
    head: { sha, ref: "feature", repo: headRepo },
    base: { repo: { owner: { login: "esphome" }, name: "esphome-devices" } },
  };
}

const pagePath = (n: string) => `src/docs/devices/${n}/index.md`;
const page = (date: string, eol = "\n") =>
  ["---", "title: Dev", `date-published: ${date}`, "type: plug", "---", "", "# Dev", ""].join(eol);

const BOT = { login: "esphome[bot]", type: "Bot" };
const marked = (id: number, sha: string, date: string, state = "CHANGES_REQUESTED", user: unknown = BOT) => ({
  id,
  state,
  commit_id: sha,
  user,
  body: `${MARKER}\n${dateMarker(date)}\nbody`,
});

const addedA = [{ filename: pagePath("A"), status: "added" }];

const calls_of = (calls: Call[], method: string) => calls.filter((c) => c.method === method);

// utcToday

test("utcToday gives the UTC date, not the local one", () => {
  assert.equal(utcToday(new Date("2026-12-07T00:30:00+10:00")), "2026-12-06");
});

test("utcToday defaults to the current date", () => {
  assert.match(utcToday(), /^\d{4}-\d{2}-\d{2}$/);
});

// newDevicePages

test("newDevicePages keeps only added device index pages", () => {
  const files = [
    { filename: pagePath("A"), status: "added" },
    { filename: pagePath("B"), status: "modified" },
    { filename: "src/docs/devices/C/config.yaml", status: "added" },
    { filename: "src/docs/devices/D/sub/index.md", status: "added" },
    { filename: "README.md", status: "added" },
    { filename: pagePath("E"), status: "added" },
  ];
  assert.deepEqual(newDevicePages(files), [pagePath("A"), pagePath("E")]);
});

// findDatePublished

test("findDatePublished locates the line and builds a replacement", () => {
  assert.deepEqual(findDatePublished(page("2026-01-02"), TODAY), {
    line: 3,
    value: "2026-01-02",
    replacement: `date-published: ${TODAY}`,
  });
});

test("findDatePublished drops a time suffix and keeps spacing", () => {
  const found = findDatePublished("---\ndate-published:   2026-01-02 10:00:00 +0000\n---\n", TODAY);
  assert.deepEqual(found, {
    line: 2,
    value: "2026-01-02",
    replacement: `date-published:   ${TODAY}`,
  });
});

test("findDatePublished handles CRLF lines", () => {
  const found = findDatePublished(page("2026-01-02", "\r\n"), TODAY);
  assert.equal(found?.line, 3);
  assert.equal(found?.value, "2026-01-02");
  assert.equal(found?.replacement, `date-published: ${TODAY}`);
});

test("findDatePublished returns null when the field is missing", () => {
  assert.equal(findDatePublished("---\ntitle: x\n---\n", TODAY), null);
});

// rewriteDatePublished

test("rewriteDatePublished rewrites the date line only", () => {
  assert.equal(
    rewriteDatePublished(page("2026-01-02"), TODAY),
    page(TODAY)
  );
});

test("rewriteDatePublished keeps CRLF endings and spacing", () => {
  const input = "---\r\ndate-published:  2026-01-02\r\ntype: plug\r\n---\r\n";
  assert.equal(
    rewriteDatePublished(input, TODAY),
    `---\r\ndate-published:  ${TODAY}\r\ntype: plug\r\n---\r\n`
  );
});

test("rewriteDatePublished returns null when already today", () => {
  assert.equal(rewriteDatePublished(page(TODAY), TODAY), null);
});

test("rewriteDatePublished returns null when the field is missing", () => {
  assert.equal(rewriteDatePublished("---\ntitle: x\n---\n", TODAY), null);
});

// activeReviews

test("activeReviews keeps only our unresolved reviews", () => {
  const ours = marked(1, HEAD, TODAY);
  const reviews = [
    ours,
    marked(2, HEAD, TODAY, "DISMISSED"),
    marked(3, HEAD, TODAY, "APPROVED"),
    { id: 4, state: "CHANGES_REQUESTED", body: "someone else's review" },
    { id: 5, state: "CHANGES_REQUESTED", body: null },
    { id: 6, state: "CHANGES_REQUESTED", body: "" },
    { id: 7, state: "CHANGES_REQUESTED", user: BOT, body: null }, // ours, no marker
    marked(8, HEAD, TODAY, "CHANGES_REQUESTED", { login: "maintainer", type: "User" }), // copied markers
    marked(9, HEAD, TODAY, "CHANGES_REQUESTED", { login: "other[bot]", type: "Bot" }), // another bot
    marked(10, HEAD, TODAY, "CHANGES_REQUESTED", { login: "esphome[bot]", type: "User" }), // not a bot account
    marked(11, HEAD, TODAY, "CHANGES_REQUESTED", null), // deleted account
  ];
  assert.deepEqual(activeReviews(reviews), [ours]);
});

// reviewBody

test("reviewBody carries both markers and the date", () => {
  const body = reviewBody(TODAY);
  assert.ok(body.includes(MARKER));
  assert.ok(body.includes(dateMarker(TODAY)));
  assert.ok(body.includes(`**${TODAY}**`));
});

// syncReview

test("syncReview dismisses active reviews when every page is on today", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(11, HEAD, "2026-12-06"), marked(12, HEAD, "2026-12-06")],
    files: [{ filename: pagePath("A"), status: "added" }],
    pages: { [pagePath("A")]: page(TODAY) },
  });
  const { core, infos } = makeCore();
  const result = await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY });
  assert.equal(result, "dismissed");
  const dismissed = calls_of(calls, "dismissReview");
  assert.deepEqual(
    dismissed.map((c) => c.args.review_id),
    [11, 12]
  );
  assert.equal(dismissed[0].args.message, "date-published was updated.");
  assert.equal(dismissed[0].args.pull_number, 7);
  assert.equal(calls_of(calls, "createReview").length, 0);
  assert.deepEqual(infos, ["Dismissed the date-published review on PR #7."]);
});

test("syncReview does nothing when there are no active reviews and nothing is stale", async () => {
  const { github, calls } = makeGithub({
    reviews: [],
    files: [{ filename: pagePath("A"), status: "added" }],
    pages: { [pagePath("A")]: page(TODAY) },
  });
  const { core, infos } = makeCore();
  const result = await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY });
  assert.equal(result, "dismissed");
  assert.equal(calls_of(calls, "dismissReview").length, 0);
  assert.equal(calls_of(calls, "createReview").length, 0);
  assert.deepEqual(infos, []);
});

test("syncReview leaves an up-to-date review and dismisses only duplicates", async () => {
  const { github, calls } = makeGithub({
    files: [{ filename: pagePath("A"), status: "added" }],
    pages: { [pagePath("A")]: page("2026-01-02") },
  });
  const { core, infos } = makeCore();
  const reviews = [marked(21, HEAD, TODAY), marked(22, "old", "2026-12-06"), marked(23, HEAD, TODAY)];
  const result = await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY, reviews });
  assert.equal(result, "unchanged");
  // Supplied reviews are used, so none are fetched.
  assert.equal(calls_of(calls, "paginate:reviews").length, 0);
  const dismissed = calls_of(calls, "dismissReview");
  assert.deepEqual(
    dismissed.map((c) => c.args.review_id),
    [22, 23]
  );
  assert.equal(dismissed[0].args.message, "Superseded by a newer date-published suggestion.");
  assert.equal(calls_of(calls, "createReview").length, 0);
  assert.deepEqual(infos, [`PR #7 already has a date-published suggestion for ${TODAY}.`]);
});

test("syncReview replaces a stale review with a suggestion per stale page", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(31, HEAD, "2026-12-06"), marked(32, "old", TODAY)],
    files: [
      { filename: pagePath("A"), status: "added" },
      { filename: pagePath("B"), status: "added" },
      { filename: pagePath("C"), status: "added" },
      { filename: pagePath("M"), status: "modified" },
    ],
    pages: {
      [pagePath("A")]: page("2026-01-02"),
      [pagePath("B")]: page(TODAY),
      [pagePath("C")]: "---\ntitle: C\nfoo: bar\ndate-published: 2026-01-03 09:00:00 +0000\n---\n",
    },
  });
  const { core, infos } = makeCore();
  const result = await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY });
  assert.equal(result, "posted");
  assert.deepEqual(
    calls_of(calls, "dismissReview").map((c) => c.args.review_id),
    [31, 32]
  );
  const created = calls_of(calls, "createReview");
  assert.equal(created.length, 1);
  const args = created[0].args;
  assert.equal(args.commit_id, HEAD);
  assert.equal(args.event, "REQUEST_CHANGES");
  assert.equal(args.pull_number, 7);
  assert.equal(args.body, reviewBody(TODAY));
  assert.deepEqual(args.comments, [
    {
      path: pagePath("A"),
      line: 3,
      side: "RIGHT",
      body: `\`\`\`suggestion\ndate-published: ${TODAY}\n\`\`\``,
    },
    {
      path: pagePath("C"),
      line: 4,
      side: "RIGHT",
      body: `\`\`\`suggestion\ndate-published: ${TODAY}\n\`\`\``,
    },
  ]);
  assert.deepEqual(infos, [`Suggested date-published ${TODAY} on PR #7.`]);
});

test("syncReview posts when the active review is for the same sha but another date", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(41, HEAD, "2026-12-06")],
    files: [{ filename: pagePath("A"), status: "added" }],
    pages: { [pagePath("A")]: page("2026-01-02") },
  });
  const { core } = makeCore();
  assert.equal(await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY }), "posted");
  assert.equal(calls_of(calls, "createReview").length, 1);
});

test("syncReview fetches reviews via paginate when none are passed", async () => {
  const { github, calls } = makeGithub({ reviews: [], files: [] });
  const { core } = makeCore();
  await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY });
  const fetched = calls_of(calls, "paginate:reviews");
  assert.equal(fetched.length, 1);
  assert.deepEqual(fetched[0].args, {
    owner: "esphome",
    repo: "esphome-devices",
    pull_number: 7,
    per_page: 100,
  });
  assert.equal(calls_of(calls, "paginate:files").length, 1);
});

test("syncReview reads head files from the head repo at the head sha", async () => {
  const { github, calls } = makeGithub({
    files: [{ filename: pagePath("A"), status: "added" }],
    pages: { [pagePath("A")]: page(TODAY) },
  });
  const { core } = makeCore();
  await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY, reviews: [] });
  assert.deepEqual(calls_of(calls, "getContent")[0].args, {
    owner: "fork",
    repo: "fork-repo",
    path: pagePath("A"),
    ref: HEAD,
  });
});

test("syncReview falls back to the base repo when the head repo is gone", async () => {
  const { github, calls } = makeGithub({
    files: [{ filename: pagePath("A"), status: "added" }],
    pages: { [pagePath("A")]: page(TODAY) },
  });
  const { core } = makeCore();
  await syncReview({ github, context, core, pr: prFor(HEAD, 7, null), today: TODAY, reviews: [] });
  const args = calls_of(calls, "getContent")[0].args;
  assert.equal(args.owner, "esphome");
  assert.equal(args.repo, "esphome-devices");
});

test("syncReview warns and skips a page that 404s", async () => {
  const { github, calls } = makeGithub({
    files: [
      { filename: pagePath("Gone"), status: "added" },
      { filename: pagePath("A"), status: "added" },
    ],
    pages: { [pagePath("A")]: page("2026-01-02") },
  });
  const { core, warnings } = makeCore();
  const result = await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY, reviews: [] });
  assert.equal(result, "posted");
  assert.deepEqual(warnings, [`No date-published field in ${pagePath("Gone")} at ${HEAD}`]);
  assert.equal(calls_of(calls, "createReview")[0].args.comments.length, 1);
});

test("syncReview warns and skips a page with no date-published field", async () => {
  const { github } = makeGithub({
    files: [{ filename: pagePath("A"), status: "added" }],
    pages: { [pagePath("A")]: "---\ntitle: A\n---\n" },
  });
  const { core, warnings } = makeCore();
  const result = await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY, reviews: [] });
  assert.equal(result, "dismissed");
  assert.equal(warnings.length, 1);
});

test("syncReview rethrows non-404 content errors", async () => {
  const { github } = makeGithub({
    files: [{ filename: pagePath("A"), status: "added" }],
    contentError: 500,
  });
  const { core } = makeCore();
  await assert.rejects(
    syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY, reviews: [] }),
    /boom/
  );
});

test("syncReview decodes content with the stated encoding, defaulting to base64", async () => {
  const text = page("2026-01-02");
  const { github } = makeGithub({
    files: [
      { filename: pagePath("A"), status: "added" },
      { filename: pagePath("B"), status: "added" },
    ],
    pages: {
      [pagePath("A")]: { content: Buffer.from(text).toString("base64") }, // no encoding
      [pagePath("B")]: { content: text, encoding: "utf8" },
    },
  });
  const { core } = makeCore();
  const calls: Call[] = [];
  const wrapped = {
    ...github,
    rest: {
      ...github.rest,
      pulls: {
        ...github.rest.pulls,
        createReview: async (args: any) => {
          calls.push({ method: "createReview", args });
        },
      },
    },
  };
  const result = await syncReview({ github: wrapped, context, core, pr: prFor(HEAD), today: TODAY, reviews: [] });
  assert.equal(result, "posted");
  assert.deepEqual(
    calls[0].args.comments.map((c: any) => c.path),
    [pagePath("A"), pagePath("B")]
  );
});

// commitDateUpdate

const decode = (b64: string) => Buffer.from(b64, "base64").toString("utf8");

test("commitDateUpdate commits only pages that are not on today and returns their paths", async () => {
  const { github, calls } = makeGithub({
    files: [
      { filename: pagePath("A"), status: "added" },
      { filename: pagePath("B"), status: "added" },
    ],
    pages: { [pagePath("A")]: page("2026-01-02"), [pagePath("B")]: page(TODAY) },
  });
  const { core, infos } = makeCore();
  const changed = await commitDateUpdate({ github, context, core, pr: prFor(HEAD), today: TODAY });
  assert.deepEqual(changed, [pagePath("A")]);
  const gql = calls_of(calls, "graphql");
  assert.equal(gql.length, 1);
  assert.ok(gql[0].args.query.includes("createCommitOnBranch"));
  const { input } = gql[0].args;
  assert.deepEqual(input.branch, { repositoryNameWithOwner: "fork/fork-repo", branchName: "feature" });
  assert.equal(input.expectedHeadOid, HEAD);
  assert.equal(input.fileChanges.additions.length, 1);
  assert.equal(input.fileChanges.additions[0].path, pagePath("A"));
  assert.equal(decode(input.fileChanges.additions[0].contents), page(TODAY));
  assert.deepEqual(infos, ["Created verified commit newoid: https://example.test/c"]);
});

test("commitDateUpdate returns an empty list without calling graphql when nothing changes", async () => {
  const { github, calls } = makeGithub({ files: addedA, pages: { [pagePath("A")]: page(TODAY) } });
  const { core } = makeCore();
  assert.deepEqual(await commitDateUpdate({ github, context, core, pr: prFor(HEAD), today: TODAY }), []);
  assert.equal(calls_of(calls, "graphql").length, 0);
});

// updateOnApproval

const approve = (github: any, core: any, extra: Record<string, unknown> = {}) =>
  updateOnApproval({ github, context, core, pullNumber: 9, headSha: HEAD, today: TODAY, ...extra });

test("updateOnApproval does nothing when the branch moved past the approved commit", async () => {
  const { github, calls } = makeGithub({ headSha: "newer" });
  const { core, infos } = makeCore();
  assert.equal(await approve(github, core), "moved");
  assert.deepEqual(infos, ["PR #9 moved past the approved commit; nothing to do."]);
  assert.equal(calls_of(calls, "graphql").length, 0);
  assert.equal(calls_of(calls, "createReview").length, 0);
});

test("updateOnApproval pushes the date and dismisses active reviews", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(51, HEAD, "2026-12-06"), { id: 52, state: "COMMENTED", body: "x" }, marked(53, HEAD, "2026-12-06")],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-01-02") },
  });
  const { core } = makeCore();
  assert.equal(await approve(github, core), "pushed");
  const { input } = calls_of(calls, "graphql")[0].args;
  assert.deepEqual(input.branch, { repositoryNameWithOwner: "fork/fork-repo", branchName: "feature" });
  assert.equal(input.expectedHeadOid, HEAD);
  assert.equal(decode(input.fileChanges.additions[0].contents), page(TODAY));
  assert.deepEqual(
    calls_of(calls, "dismissReview").map((c) => c.args),
    [51, 53].map((id) => ({
      owner: "esphome",
      repo: "esphome-devices",
      pull_number: 9,
      review_id: id,
      message: "date-published was updated on the branch.",
    }))
  );
  assert.equal(calls_of(calls, "createReview").length, 0);
});

test("updateOnApproval falls back to a suggestion review when the push throws", async () => {
  const { github, calls } = makeGithub({
    reviews: [],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-01-02") },
    graphqlError: new Error("not allowed"),
  });
  const { core, warnings } = makeCore();
  assert.equal(await approve(github, core), "posted");
  assert.deepEqual(warnings, [
    "Could not push the date-published update to PR #9 (not allowed); suggesting it in a review.",
  ]);
  const created = calls_of(calls, "createReview");
  assert.equal(created.length, 1);
  assert.equal(created[0].args.event, "REQUEST_CHANGES");
  assert.equal(created[0].args.body, reviewBody(TODAY));
});

test("updateOnApproval posts no review when the branch moves during a refused push", async () => {
  const { github, calls } = makeGithub({
    headShas: [HEAD, "newer"],
    reviews: [],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-01-02") },
    graphqlError: new Error("expectedHeadOid mismatch"),
  });
  const { core, infos, warnings } = makeCore();
  assert.equal(await approve(github, core), "moved");
  assert.equal(warnings.length, 1);
  assert.deepEqual(infos, ["PR #9 moved past the approved commit; nothing to do."]);
  assert.equal(calls_of(calls, "get").length, 2);
  assert.equal(calls_of(calls, "createReview").length, 0);
  assert.equal(calls_of(calls, "dismissReview").length, 0);
});

test("updateOnApproval makes no push and dismisses our review when pages are already on today", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(61, HEAD, "2026-12-06")],
    files: addedA,
    pages: { [pagePath("A")]: page(TODAY) },
  });
  const { core } = makeCore();
  assert.equal(await approve(github, core), "dismissed");
  assert.equal(calls_of(calls, "graphql").length, 0);
  assert.deepEqual(
    calls_of(calls, "dismissReview").map((c) => c.args.review_id),
    [61]
  );
});

test("updateOnApproval skips the push and reads the base repo when the head repo is gone", async () => {
  const { github, calls } = makeGithub({
    reviews: [],
    headRepo: null,
    files: addedA,
    pages: { [pagePath("A")]: page("2026-01-02") },
  });
  const { core } = makeCore();
  assert.equal(await approve(github, core), "posted");
  assert.equal(calls_of(calls, "graphql").length, 0);
  const args = calls_of(calls, "getContent")[0].args;
  assert.equal(args.owner, "esphome");
  assert.equal(args.repo, "esphome-devices");
});

test("updateOnApproval suggests nothing new when a failed push meets a previously applied date", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(71, HEAD, "2026-12-06", "DISMISSED")],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-12-06") },
    graphqlError: new Error("denied"),
  });
  const { core, warnings } = makeCore();
  assert.equal(await approve(github, core), "dismissed");
  assert.equal(warnings.length, 1);
  assert.equal(calls_of(calls, "createReview").length, 0);
});

test("updateOnApproval defaults today to the current UTC date", async () => {
  const { github, calls } = makeGithub({
    reviews: [],
    files: addedA,
    pages: { [pagePath("A")]: page("2000-01-01") },
  });
  const { core } = makeCore();
  assert.equal(await updateOnApproval({ github, context, core, pullNumber: 9, headSha: HEAD }), "pushed");
  const { input } = calls_of(calls, "graphql")[0].args;
  assert.equal(decode(input.fileChanges.additions[0].contents), page(utcToday()));
});

// syncReview ordering

test("syncReview posts the replacement review before dismissing the old one", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(81, HEAD, "2026-12-05")],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-01-02") },
  });
  const { core } = makeCore();
  assert.equal(await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY }), "posted");
  const order = calls.map((c) => c.method).filter((m) => m === "createReview" || m === "dismissReview");
  assert.deepEqual(order, ["createReview", "dismissReview"]);
});

test("syncReview leaves the old review active when createReview fails", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(82, HEAD, "2026-12-05")],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-01-02") },
    createReviewError: new Error("create failed"),
  });
  const { core } = makeCore();
  await assert.rejects(syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY }), /create failed/);
  assert.equal(calls_of(calls, "dismissReview").length, 0);
});

// dismissIfApplied


test("dismissIfApplied returns none without an active review and reads nothing", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(80, HEAD, TODAY, "DISMISSED"), { id: 81, state: "CHANGES_REQUESTED", body: "human" }],
    files: addedA,
    pages: { [pagePath("A")]: page(TODAY) },
  });
  const { core } = makeCore();
  const result = await dismissIfApplied({ github, context, core, pr: prFor(HEAD), today: TODAY });
  assert.equal(result, "none");
  assert.equal(calls_of(calls, "paginate:reviews").length, 1);
  assert.equal(calls_of(calls, "paginate:files").length, 0);
  assert.equal(calls_of(calls, "getContent").length, 0);
  assert.equal(calls_of(calls, "dismissReview").length, 0);
});

test("dismissIfApplied dismisses every active review once pages are on the suggested date", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(91, HEAD, "2026-12-06"), marked(92, HEAD, "2026-12-06")],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-12-06") },
  });
  const { core, infos } = makeCore();
  const result = await dismissIfApplied({ github, context, core, pr: prFor(HEAD), today: TODAY });
  assert.equal(result, "dismissed");
  assert.deepEqual(
    calls_of(calls, "dismissReview").map((c) => c.args),
    [91, 92].map((id) => ({
      owner: "esphome",
      repo: "esphome-devices",
      pull_number: 7,
      review_id: id,
      message: "date-published was updated.",
    }))
  );
  assert.deepEqual(infos, ["Dismissed the date-published review on PR #7."]);
});

test("dismissIfApplied accepts pages on today", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(93, HEAD, "2026-12-06")],
    files: addedA,
    pages: { [pagePath("A")]: page(TODAY) },
  });
  const { core } = makeCore();
  assert.equal(await dismissIfApplied({ github, context, core, pr: prFor(HEAD), today: TODAY }), "dismissed");
  assert.equal(calls_of(calls, "dismissReview").length, 1);
});

test("dismissIfApplied stays pending while any page is on an unaccepted date", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(94, HEAD, "2026-12-06")],
    files: [
      { filename: pagePath("A"), status: "added" },
      { filename: pagePath("B"), status: "added" },
    ],
    pages: { [pagePath("A")]: page("2026-12-06"), [pagePath("B")]: page("2026-01-02") },
  });
  const { core, infos } = makeCore();
  assert.equal(await dismissIfApplied({ github, context, core, pr: prFor(HEAD), today: TODAY }), "pending");
  assert.equal(calls_of(calls, "dismissReview").length, 0);
  assert.deepEqual(infos, ["PR #7 still needs its date-published suggestion."]);
});

test("dismissIfApplied only accepts today when a review has no date marker", async () => {
  const noDate = { id: 95, state: "CHANGES_REQUESTED", commit_id: HEAD, user: BOT, body: MARKER };
  const stale = makeGithub({ reviews: [noDate], files: addedA, pages: { [pagePath("A")]: page("2026-12-06") } });
  const { core } = makeCore();
  assert.equal(
    await dismissIfApplied({ github: stale.github, context, core, pr: prFor(HEAD), today: TODAY }),
    "pending"
  );
  const fresh = makeGithub({ reviews: [noDate], files: addedA, pages: { [pagePath("A")]: page(TODAY) } });
  assert.equal(
    await dismissIfApplied({ github: fresh.github, context, core, pr: prFor(HEAD), today: TODAY }),
    "dismissed"
  );
  assert.deepEqual(
    calls_of(fresh.calls, "dismissReview").map((c) => c.args.review_id),
    [95]
  );
});

test("dismissIfApplied stays pending when no new page can be read", async () => {
  const gone = makeGithub({ reviews: [marked(96, HEAD, TODAY)], files: addedA, pages: {} });
  const { core, warnings } = makeCore();
  assert.equal(await dismissIfApplied({ github: gone.github, context, core, pr: prFor(HEAD), today: TODAY }), "pending");
  assert.equal(warnings.length, 1);
  assert.equal(calls_of(gone.calls, "dismissReview").length, 0);

  const noField = makeGithub({
    reviews: [marked(97, HEAD, TODAY)],
    files: addedA,
    pages: { [pagePath("A")]: "---\ntitle: A\n---\n" },
  });
  assert.equal(
    await dismissIfApplied({ github: noField.github, context, core, pr: prFor(HEAD), today: TODAY }),
    "pending"
  );

  const noPages = makeGithub({ reviews: [marked(98, HEAD, TODAY)], files: [] });
  assert.equal(
    await dismissIfApplied({ github: noPages.github, context, core, pr: prFor(HEAD), today: TODAY }),
    "pending"
  );
});

test("dismissIfApplied accepts the date of any active review", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(101, HEAD, "2026-12-05"), marked(102, HEAD, "2026-12-06")],
    files: [
      { filename: pagePath("A"), status: "added" },
      { filename: pagePath("B"), status: "added" },
    ],
    pages: { [pagePath("A")]: page("2026-12-05"), [pagePath("B")]: page("2026-12-06") },
  });
  const { core } = makeCore();
  assert.equal(await dismissIfApplied({ github, context, core, pr: prFor(HEAD), today: TODAY }), "dismissed");
  assert.deepEqual(
    calls_of(calls, "dismissReview").map((c) => c.args.review_id),
    [101, 102]
  );
});

test("dismissIfApplied defaults today to the current UTC date", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(103, HEAD, "2000-01-01")],
    files: addedA,
    pages: { [pagePath("A")]: page(utcToday()) },
  });
  const { core } = makeCore();
  assert.equal(await dismissIfApplied({ github, context, core, pr: prFor(HEAD) }), "dismissed");
  assert.equal(calls_of(calls, "dismissReview").length, 1);
});

// acceptedDates

test("acceptedDates collects today and every marker date, ignoring non-marker reviews", () => {
  const reviews = [
    marked(1, HEAD, "2026-12-05", "DISMISSED"),
    marked(2, HEAD, "2026-12-06"),
    { id: 3, state: "CHANGES_REQUESTED", body: dateMarker("2026-11-01") }, // no MARKER
    { id: 4, state: "COMMENTED", body: null },
    { id: 5, state: "COMMENTED", user: BOT, body: MARKER }, // MARKER but no date
    marked(6, HEAD, "2026-10-01", "COMMENTED", { login: "contributor", type: "User" }), // copied markers
  ];
  assert.deepEqual([...acceptedDates(reviews, TODAY)].sort(), ["2026-12-05", "2026-12-06", TODAY]);
});

test("dismissIfApplied ignores a contributor review that copies our markers", async () => {
  const { github, calls } = makeGithub({
    reviews: [
      marked(121, HEAD, "2026-12-05"),
      marked(122, HEAD, "2026-01-02", "COMMENTED", { login: "contributor", type: "User" }),
    ],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-01-02") },
  });
  const { core } = makeCore();
  assert.equal(await dismissIfApplied({ github, context, core, pr: prFor(HEAD), today: TODAY }), "pending");
  assert.equal(calls_of(calls, "dismissReview").length, 0);
});

// previously suggested dates

test("syncReview treats a page on a dismissed suggestion's date as fine", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(111, HEAD, "2026-12-06", "DISMISSED")],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-12-06") },
  });
  const { core } = makeCore();
  assert.equal(await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY }), "dismissed");
  assert.equal(calls_of(calls, "createReview").length, 0);
  assert.equal(calls_of(calls, "dismissReview").length, 0);
});

test("syncReview still suggests for a date that was never suggested", async () => {
  const { github, calls } = makeGithub({
    reviews: [marked(112, HEAD, "2026-12-06", "DISMISSED")],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-01-02") },
  });
  const { core } = makeCore();
  assert.equal(await syncReview({ github, context, core, pr: prFor(HEAD), today: TODAY }), "posted");
  assert.equal(calls_of(calls, "createReview").length, 1);
});

test("refreshSuggestions dismisses a stale review whose page is on a previously suggested date", async () => {
  const { github, calls } = makeGithub({
    pulls: [prFor("sha2", 2)],
    reviews: [marked(121, "sha2", "2026-12-06")],
    files: addedA,
    pages: { [pagePath("A")]: page("2026-12-06") },
  });
  const { core } = makeCore();
  await refreshSuggestions({ github, context, core, today: TODAY });
  assert.equal(calls_of(calls, "createReview").length, 0);
  const dismissed = calls_of(calls, "dismissReview");
  assert.deepEqual(dismissed.map((c) => c.args.review_id), [121]);
  assert.equal(dismissed[0].args.message, "date-published was updated.");
});

// refreshSuggestions

test("refreshSuggestions only syncs PRs that have an active marker review", async () => {
  const { github, calls } = makeGithub({
    pulls: [prFor("sha1", 1), prFor("sha2", 2)],
    reviewsByPull: {
      1: [{ id: 1, state: "CHANGES_REQUESTED", body: "human review" }],
      2: [marked(61, "sha2", "2026-12-06")],
    },
    files: [{ filename: pagePath("A"), status: "added" }],
    pages: { [pagePath("A")]: page("2026-01-02") },
  });
  const { core } = makeCore();
  await refreshSuggestions({ github, context, core, today: TODAY });
  assert.deepEqual(calls_of(calls, "paginate:list")[0].args, {
    owner: "esphome",
    repo: "esphome-devices",
    state: "open",
    per_page: 100,
  });
  // Only PR 2 is synced: one files listing, one new review, old one dismissed.
  assert.equal(calls_of(calls, "paginate:files").length, 1);
  const created = calls_of(calls, "createReview");
  assert.equal(created.length, 1);
  assert.equal(created[0].args.pull_number, 2);
  assert.equal(created[0].args.commit_id, "sha2");
  assert.deepEqual(
    calls_of(calls, "dismissReview").map((c) => c.args.review_id),
    [61]
  );
  // The reviews fetched for the filter are reused, not re-fetched by syncReview.
  assert.equal(calls_of(calls, "paginate:reviews").length, 2);
});

test("refreshSuggestions defaults today to the current UTC date", async () => {
  const { github, calls } = makeGithub({
    pulls: [prFor("sha2", 2)],
    reviews: [marked(71, "sha2", "2000-01-01")],
    files: [{ filename: pagePath("A"), status: "added" }],
    pages: { [pagePath("A")]: page("1999-01-01") },
  });
  const { core } = makeCore();
  await refreshSuggestions({ github, context, core });
  assert.ok(calls_of(calls, "createReview")[0].args.body.includes(dateMarker(utcToday())));
});
