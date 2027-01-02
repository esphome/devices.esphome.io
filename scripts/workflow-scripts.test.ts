#!/usr/bin/env tsx
/**
 * Unit tests for the extracted github-script handlers used by the Made for
 * ESPHome review workflows:
 *   .github/scripts/mfe-review-feedback.cjs  (supersede-and-repost / dismiss)
 *   .github/scripts/mfe-review-command.cjs   (`@esphome[bot] review` command)
 *   .github/scripts/mfe-intake.cjs           (draft + label a new submission, check/apply)
 *   .github/scripts/mfe-promote.cjs          (ready for review + pending label)
 *
 * They are exercised with a recording GitHub client mock — no network. Run
 * with `npm test`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const feedbackScript = require("../.github/scripts/mfe-review-feedback.cjs");
const commandScript = require("../.github/scripts/mfe-review-command.cjs");
const intakeScript = require("../.github/scripts/mfe-intake.cjs");
const promoteScript = require("../.github/scripts/mfe-promote.cjs");
const demoteScript = require("../.github/scripts/mfe-conflict-demote.cjs");

type Call = { method: string; args: unknown };

// A GitHub client mock that records every rest call. `reviews` seeds
// paginate(listReviews); `runs` seeds listWorkflowRuns; `head` seeds pulls.get.
function makeGithub(opts: {
  reviews?: unknown[];
  runs?: unknown[];
  headSha?: string;
  reactionError?: boolean;
  permission?: string; // legacy `permission` field
  roleName?: string; // granular `role_name` field
  permissionError?: boolean; // getCollaboratorPermissionLevel throws
  comments?: unknown[]; // issue comments for paginate(listComments)
} = {}) {
  const calls: Call[] = [];
  const record =
    (method: string) =>
    async (args: unknown) => {
      calls.push({ method, args });
      return { data: {} };
    };
  // Tag the list functions so paginate can dispatch reviews vs comments.
  const listReviews = Object.assign(() => {}, { _kind: "reviews" });
  const listComments = Object.assign(() => {}, { _kind: "comments" });
  const listPulls = Object.assign(() => {}, { _kind: "pulls" });
  const github = {
    paginate: async (fn: { _kind?: string }) =>
      fn && fn._kind === "pulls"
        ? runPulls()
        : fn && fn._kind === "comments"
          ? opts.comments ?? []
          : opts.reviews ?? [],
    rest: {
      repos: {
        getCollaboratorPermissionLevel: async (args: unknown) => {
          calls.push({ method: "getCollaboratorPermissionLevel", args });
          if (opts.permissionError) throw new Error("403 forbidden");
          return {
            data: {
              permission: opts.permission ?? "none",
              role_name: opts.roleName ?? opts.permission ?? "none",
            },
          };
        },
      },
      pulls: {
        list: listPulls,
        listReviews,
        createReview: record("createReview"),
        updateReview: record("updateReview"),
        dismissReview: record("dismissReview"),
        get: async (args: unknown) => {
          calls.push({ method: "pulls.get", args });
          return { data: { head: { sha: opts.headSha ?? "sha1" } } };
        },
      },
      actions: {
        listWorkflowRuns: async (args: unknown) => {
          calls.push({ method: "listWorkflowRuns", args });
          return { data: { workflow_runs: opts.runs ?? [] } };
        },
        reRunWorkflow: record("reRunWorkflow"),
      },
      reactions: {
        createForIssueComment: async (args: unknown) => {
          calls.push({ method: "reaction", args });
          if (opts.reactionError) throw new Error("no permission");
          return { data: {} };
        },
      },
      issues: {
        listComments,
        createComment: record("createComment"),
        updateComment: record("updateComment"),
        deleteComment: record("deleteComment"),
      },
    },
  };
  return { github, calls };
}

function freshCore() {
  return {
    info: () => {},
    warning(m: string) {
      (this._warned as string[]).push(m);
    },
    setFailed(m: string) {
      (this._failed as string[]).push(m);
    },
    setOutput(name: string, value: string) {
      (this._outputs as Record<string, string>)[name] = value;
    },
    _warned: [] as string[],
    _failed: [] as string[],
    _outputs: {} as Record<string, string>,
  };
}

// The PR the triggering run belongs to, as the scripts resolve it from
// context.payload.workflow_run (never from the artifact). null = no open PR.
let runPrNumber: number | null = 42;
const RUN = {
  head_sha: "sha1", // the PR head the mocks return
  head_branch: "add-device",
  head_repository: { full_name: "fork/esphome-devices", owner: { login: "fork" } },
};
const runPulls = () =>
  runPrNumber === null
    ? []
    : [{ number: runPrNumber, head: { sha: RUN.head_sha, ref: RUN.head_branch, repo: { full_name: RUN.head_repository.full_name } } }];

const context = {
  repo: { owner: "esphome", repo: "esphome-devices" },
  payload: { workflow_run: RUN },
};

// --- feedback script -------------------------------------------------------

// `prNumber` is the triggering run's PR (non-numeric means no matching PR); the
// artifact itself only gets a decoy number. `status` writes mfe-status.txt (the
// review verdict); pass `undefined` to omit it entirely (a crashed run).
function withArtifact(
  prNumber: string,
  report: string | null,
  status?: string
): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mfe-art-"));
  // A decoy: the scripts must take the PR from the run, never this file.
  fs.writeFileSync(path.join(dir, "pr-number.txt"), "999\n");
  runPrNumber = /^\d+$/.test(prNumber) ? Number(prNumber) : null;
  if (report !== null) fs.writeFileSync(path.join(dir, "mfe-review-report.md"), report);
  if (status !== undefined) fs.writeFileSync(path.join(dir, "mfe-status.txt"), status + "\n");
  process.env.MFE_ARTIFACT_DIR = dir;
  return dir;
}

const MARKER = "<!-- made-for-esphome-review -->";
const SUPERSEDED = "<!-- mfe-superseded -->";
const MARKER_PASS = "<!-- made-for-esphome-pass -->";

test("feedback: changes + no existing review -> creates a REQUEST_CHANGES review", async () => {
  withArtifact("42", "## report body", "changes");
  const { github, calls } = makeGithub({ reviews: [] });
  await feedbackScript({ github, context, core: freshCore() });
  const created = calls.filter((c) => c.method === "createReview");
  assert.equal(created.length, 1);
  const args = created[0].args as { event: string; body: string; pull_number: number };
  assert.equal(args.event, "REQUEST_CHANGES");
  assert.equal(args.pull_number, 42);
  assert.ok(args.body.startsWith(MARKER));
  assert.ok(args.body.includes("## report body"));
});

test("feedback: identical existing review -> no-op", async () => {
  withArtifact("42", "## report body", "changes");
  const body = `${MARKER}\n## report body`;
  const { github, calls } = makeGithub({
    reviews: [{ id: 1, state: "CHANGES_REQUESTED", body }],
  });
  await feedbackScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "createReview").length, 0);
  assert.equal(calls.filter((c) => c.method === "updateReview").length, 0);
  assert.equal(calls.filter((c) => c.method === "dismissReview").length, 0);
});

test("feedback: changed report -> supersedes old and posts new", async () => {
  withArtifact("7", "## new body", "changes");
  const { github, calls } = makeGithub({
    reviews: [
      { id: 9, state: "CHANGES_REQUESTED", body: `${MARKER}\n## old body` },
    ],
  });
  await feedbackScript({ github, context, core: freshCore() });
  const updated = calls.filter((c) => c.method === "updateReview");
  const dismissed = calls.filter((c) => c.method === "dismissReview");
  const created = calls.filter((c) => c.method === "createReview");
  assert.equal(updated.length, 1);
  assert.ok((updated[0].args as { body: string }).body.includes(SUPERSEDED));
  assert.equal(dismissed.length, 1);
  assert.equal(created.length, 1);
  assert.ok((created[0].args as { body: string }).body.includes("## new body"));
});

test("feedback: superseded/other-bot reviews are ignored", async () => {
  withArtifact("7", "## body", "changes");
  const { github, calls } = makeGithub({
    reviews: [
      { id: 1, state: "CHANGES_REQUESTED", body: `${MARKER}\n${SUPERSEDED}\nstub` },
      { id: 2, state: "CHANGES_REQUESTED", body: "<!-- device-config-validation -->\nother" },
      { id: 3, state: "APPROVED", body: `${MARKER}\napproved elsewhere` },
    ],
  });
  await feedbackScript({ github, context, core: freshCore() });
  // None of the above are "active" -> treated as first post (create only).
  assert.equal(calls.filter((c) => c.method === "updateReview").length, 0);
  assert.equal(calls.filter((c) => c.method === "dismissReview").length, 0);
  assert.equal(calls.filter((c) => c.method === "createReview").length, 1);
});

test("feedback: changes clears a stale pass comment", async () => {
  withArtifact("7", "## body", "changes");
  const { github, calls } = makeGithub({
    reviews: [],
    comments: [{ id: 88, body: `${MARKER_PASS}\nall good` }],
  });
  await feedbackScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "createReview").length, 1);
  const del = calls.filter((c) => c.method === "deleteComment");
  assert.equal(del.length, 1);
  assert.equal((del[0].args as { comment_id: number }).comment_id, 88);
});

test("feedback: changes with no report still removes a stale pass comment", async () => {
  withArtifact("7", null, "changes"); // status changes but report missing
  const { github, calls } = makeGithub({
    reviews: [{ id: 5, state: "CHANGES_REQUESTED", body: `${MARKER}\nx` }],
    comments: [{ id: 88, body: `${MARKER_PASS}\nall good` }],
  });
  const c = freshCore();
  await feedbackScript({ github, context, core: c });
  // No report -> don't touch the review, but still clear the contradictory ✅ comment.
  assert.equal(calls.filter((x) => x.method === "createReview").length, 0);
  assert.equal(calls.filter((x) => x.method === "dismissReview").length, 0);
  assert.equal(calls.filter((x) => x.method === "deleteComment").length, 1);
  assert.equal(c._warned.length, 1);
});

test("feedback: pass -> dismiss active review and post the green comment", async () => {
  withArtifact("7", "## ✅ all green", "pass");
  const { github, calls } = makeGithub({
    reviews: [{ id: 5, state: "CHANGES_REQUESTED", body: `${MARKER}\nx` }],
    comments: [],
  });
  await feedbackScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "dismissReview").length, 1);
  const created = calls.filter((c) => c.method === "createComment");
  assert.equal(created.length, 1);
  const body = (created[0].args as { body: string }).body;
  assert.ok(body.startsWith(MARKER_PASS));
  assert.ok(body.includes("## ✅ all green"));
});

test("feedback: pass with identical existing comment -> no rewrite", async () => {
  withArtifact("7", "## ✅ all green", "pass");
  const { github, calls } = makeGithub({
    reviews: [],
    comments: [{ id: 3, body: `${MARKER_PASS}\n## ✅ all green` }],
  });
  await feedbackScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "createComment").length, 0);
  assert.equal(calls.filter((c) => c.method === "updateComment").length, 0);
});

test("feedback: pass with changed comment -> update in place", async () => {
  withArtifact("7", "## ✅ new green", "pass");
  const { github, calls } = makeGithub({
    reviews: [],
    comments: [{ id: 3, body: `${MARKER_PASS}\n## ✅ old green` }],
  });
  await feedbackScript({ github, context, core: freshCore() });
  const upd = calls.filter((c) => c.method === "updateComment");
  assert.equal(upd.length, 1);
  assert.equal((upd[0].args as { comment_id: number }).comment_id, 3);
  assert.equal(calls.filter((c) => c.method === "createComment").length, 0);
});

test("feedback: no-mfe -> dismiss active review and remove pass comment", async () => {
  withArtifact("7", null, "no-mfe");
  const { github, calls } = makeGithub({
    reviews: [{ id: 5, state: "CHANGES_REQUESTED", body: `${MARKER}\nx` }],
    comments: [{ id: 9, body: `${MARKER_PASS}\ngreen` }],
  });
  await feedbackScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "dismissReview").length, 1);
  assert.equal(calls.filter((c) => c.method === "deleteComment").length, 1);
});

test("feedback: inconclusive status does NOT dismiss the blocking review", async () => {
  withArtifact("7", null, "inconclusive");
  const { github, calls } = makeGithub({
    reviews: [{ id: 5, state: "CHANGES_REQUESTED", body: `${MARKER}\nx` }],
  });
  const c = freshCore();
  await feedbackScript({ github, context, core: c });
  assert.equal(calls.filter((c) => c.method === "dismissReview").length, 0);
  assert.equal(calls.filter((c) => c.method === "createComment").length, 0);
  assert.equal(c._warned.length, 1);
});

test("feedback: crashed run (no status file) does NOT dismiss", async () => {
  withArtifact("7", null); // no report AND no status -> crash
  const { github, calls } = makeGithub({
    reviews: [{ id: 5, state: "CHANGES_REQUESTED", body: `${MARKER}\nx` }],
  });
  const c = freshCore();
  await feedbackScript({ github, context, core: c });
  assert.equal(calls.filter((c) => c.method === "dismissReview").length, 0);
  assert.equal(c._warned.length, 1);
});

test("feedback: no open PR matches the run's head -> nothing posted", async () => {
  withArtifact("not-a-number", "## body", "changes");
  const { github, calls } = makeGithub({ reviews: [] });
  const c = freshCore();
  await feedbackScript({ github, context, core: c });
  assert.equal(c._failed.length, 0);
  assert.equal(calls.length, 0);
});

test("feedback: the artifact's PR number is ignored in favour of the run's PR", async () => {
  withArtifact("999", "## report body", "changes");
  runPrNumber = 42;
  const { github, calls } = makeGithub({ reviews: [] });
  await feedbackScript({ github, context, core: freshCore() });
  const review = calls.find((c) => c.method === "createReview");
  assert.equal((review?.args as { pull_number: number }).pull_number, 42);
});

// --- command script --------------------------------------------------------

function commandContext(opts: {
  body: string;
  commenter?: string;
  author?: string;
}) {
  return {
    repo: { owner: "esphome", repo: "esphome-devices" },
    payload: {
      comment: {
        id: 100,
        body: opts.body,
        user: { login: opts.commenter ?? "someone" },
      },
      issue: {
        number: 55,
        user: { login: opts.author ?? "author" },
        pull_request: {},
      },
    },
  };
}

test("command: non-command comment is ignored", async () => {
  const { github, calls } = makeGithub();
  await commandScript({
    github,
    context: commandContext({ body: "just a normal comment" }),
    core: freshCore(),
  });
  assert.equal(calls.length, 0);
});

test("command: commenter without repo write is ignored", async () => {
  const { github, calls } = makeGithub({ permission: "read" });
  await commandScript({
    github,
    context: commandContext({
      body: "@esphome[bot] review",
      commenter: "stranger",
      author: "author",
    }),
    core: freshCore(),
  });
  // It checked the permission but did nothing else.
  assert.deepEqual(
    calls.map((c) => c.method),
    ["getCollaboratorPermissionLevel"]
  );
});

test("command: PR author triggers rerun without a permission check", async () => {
  const { github, calls } = makeGithub({
    headSha: "abc",
    runs: [
      { id: 1, status: "completed", created_at: "2026-01-01T00:00:00Z" },
      { id: 2, status: "completed", created_at: "2026-02-01T00:00:00Z" },
    ],
  });
  await commandScript({
    github,
    context: commandContext({
      body: "please @esphome review",
      commenter: "author",
      author: "author",
    }),
    core: freshCore(),
  });
  // Author fast-path: no permission lookup needed.
  assert.equal(
    calls.filter((c) => c.method === "getCollaboratorPermissionLevel").length,
    0
  );
  const rerun = calls.filter((c) => c.method === "reRunWorkflow");
  assert.equal(rerun.length, 1);
  assert.equal((rerun[0].args as { run_id: number }).run_id, 2); // newest by created_at
  assert.ok(
    calls.some((c) => c.method === "reaction" && (c.args as { content: string }).content === "rocket")
  );
});

test("command: write access authorises a non-author; in-progress run not re-run", async () => {
  const { github, calls } = makeGithub({
    permission: "write",
    runs: [{ id: 3, status: "in_progress", created_at: "2026-02-01T00:00:00Z" }],
  });
  await commandScript({
    github,
    context: commandContext({
      body: "@esphome[bot] review",
      commenter: "maintainer",
      author: "author",
    }),
    core: freshCore(),
  });
  assert.equal(
    calls.filter((c) => c.method === "getCollaboratorPermissionLevel").length,
    1
  );
  assert.equal(calls.filter((c) => c.method === "reRunWorkflow").length, 0);
  assert.ok(
    calls.some((c) => c.method === "reaction" && (c.args as { content: string }).content === "eyes")
  );
});

test("command: maintain role (via role_name) authorises", async () => {
  const { github, calls } = makeGithub({
    permission: "read", // legacy field collapses maintain oddly on some repos
    roleName: "maintain",
    runs: [{ id: 4, status: "completed", created_at: "2026-02-01T00:00:00Z" }],
  });
  await commandScript({
    github,
    context: commandContext({
      body: "@esphome[bot] review",
      commenter: "maintainer",
      author: "author",
    }),
    core: freshCore(),
  });
  assert.equal(calls.filter((c) => c.method === "reRunWorkflow").length, 1);
});

test("command: triage role is not authorised", async () => {
  const { github, calls } = makeGithub({ permission: "read", roleName: "triage" });
  await commandScript({
    github,
    context: commandContext({
      body: "@esphome[bot] review",
      commenter: "triager",
      author: "author",
    }),
    core: freshCore(),
  });
  assert.equal(calls.filter((c) => c.method === "reRunWorkflow").length, 0);
});

test("command: admin access authorises; no run found -> confused + comment", async () => {
  const { github, calls } = makeGithub({ permission: "admin", runs: [] });
  await commandScript({
    github,
    context: commandContext({
      body: "@esphome[bot] review",
      commenter: "maintainer",
      author: "author",
    }),
    core: freshCore(),
  });
  assert.equal(calls.filter((c) => c.method === "reRunWorkflow").length, 0);
  assert.equal(calls.filter((c) => c.method === "createComment").length, 1);
  assert.ok(
    calls.some((c) => c.method === "reaction" && (c.args as { content: string }).content === "confused")
  );
});

test("command: a permission lookup failure denies (fail-closed)", async () => {
  const { github, calls } = makeGithub({ permissionError: true });
  await commandScript({
    github,
    context: commandContext({
      body: "@esphome[bot] review",
      commenter: "maintainer",
      author: "author",
    }),
    core: freshCore(),
  });
  assert.equal(calls.filter((c) => c.method === "reRunWorkflow").length, 0);
});

// --- intake script ---------------------------------------------------------

type ChangedFile = {
  filename: string;
  status?: string;
  patch?: string;
  previous_filename?: string;
};

// A device page with the given frontmatter flag (null = no flag key at all).
const page = (flag: string | null) =>
  `---\ntitle: Some Device\n${flag === null ? "" : `made-for-esphome: ${flag}\n`}---\n\n# Some Device\n`;

type IntakePr = {
  number: number;
  state: string;
  node_id: string;
  draft: boolean;
  head: { sha: string };
  base: { sha: string };
  labels: { name: string }[];
};

// A pulls.get object as intake sees it.
const intakePr = (
  opts: { labels?: string[]; draft?: boolean; state?: string; sha?: string } = {}
): IntakePr => ({
  number: 42,
  state: opts.state ?? "open",
  node_id: "PR_node",
  draft: opts.draft ?? false,
  head: { sha: opts.sha ?? "head1" },
  base: { sha: "base1" },
  labels: (opts.labels ?? []).map((name) => ({ name })),
});

// Mock for the intake script. `pr` is what pulls.get returns (`prs` seeds
// successive answers, the last repeating, to model a PR that moves between
// check and apply). `files` seeds paginate(pulls.listFiles) and `pages` maps
// "<ref>:<path>" to file content for repos.getContent; a path that isn't in
// `pages` 404s the way GitHub does. `contentError` makes every getContent
// throw with that status instead.
function makeIntakeGithub(
  opts: {
    pr?: IntakePr;
    prs?: IntakePr[];
    files?: ChangedFile[];
    pages?: Record<string, string>;
    contentError?: number;
    comments?: unknown[]; // issue comments for paginate(listComments)
  } = {}
) {
  const calls: Call[] = [];
  const listFiles = Object.assign(() => {}, { _kind: "files" });
  const listComments = Object.assign(() => {}, { _kind: "comments" });
  let gets = 0;
  const github = {
    paginate: async (fn: { _kind?: string }, args: unknown) => {
      calls.push({ method: `paginate:${fn._kind}`, args });
      return fn._kind === "comments" ? opts.comments ?? [] : opts.files ?? [];
    },
    graphql: async (query: string, vars: unknown) => {
      calls.push({ method: "graphql", args: { query, vars } });
      return {};
    },
    rest: {
      pulls: {
        listFiles,
        get: async (args: unknown) => {
          calls.push({ method: "pulls.get", args });
          const seq = opts.prs ?? [opts.pr ?? intakePr()];
          return { data: seq[Math.min(gets++, seq.length - 1)] };
        },
      },
      repos: {
        getContent: async (args: unknown) => {
          calls.push({ method: "getContent", args });
          if (opts.contentError) {
            throw Object.assign(new Error("getContent failed"), {
              status: opts.contentError,
            });
          }
          const { ref, path: filePath } = args as { ref: string; path: string };
          const content = (opts.pages ?? {})[`${ref}:${filePath}`];
          if (content === undefined) {
            throw Object.assign(new Error("Not Found"), { status: 404 });
          }
          return { data: content };
        },
      },
      issues: {
        listComments,
        addLabels: async (args: unknown) => {
          calls.push({ method: "addLabels", args });
          return { data: {} };
        },
        createComment: async (args: unknown) => {
          calls.push({ method: "createComment", args });
          return { data: {} };
        },
      },
    },
  };
  return { github, calls };
}

const MFE = "made-for-esphome";
const PENDING = "made-for-esphome-pending";

const PAGE = "src/docs/devices/Some-Device/index.md";
const ADDS_FLAG = "@@ -1,3 +1,4 @@\n title: Some Device\n+made-for-esphome: true\n";

const WRITES = ["addLabels", "graphql", "createComment"];
const writeCalls = (calls: Call[]) => calls.filter((c) => WRITES.includes(c.method));
const getContentCalls = (calls: Call[]) => calls.filter((c) => c.method === "getContent");

// Drives intake the way the workflow does: check() with the read token, then
// apply() with the head SHA it returned. Returns what check() said.
async function runIntake(github: unknown): Promise<string> {
  const base = { github, core: freshCore(), owner: "esphome", repo: "esphome-devices", prNumber: 42 };
  const headSha: string = await intakeScript.check(base);
  if (headSha) await intakeScript.apply({ ...base, headSha });
  return headSha;
}

test("intake: a new made-for-esphome page is labeled, drafted and explained", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "added", patch: ADDS_FLAG }],
    pages: { [`head1:${PAGE}`]: page("true") },
  });
  assert.equal(await runIntake(github), "head1");
  const added = calls.filter((c) => c.method === "addLabels");
  assert.equal(added.length, 1);
  assert.deepEqual((added[0].args as { labels: string[] }).labels, [MFE]);
  const graphql = calls.filter((c) => c.method === "graphql");
  assert.equal(graphql.length, 1);
  const gql = graphql[0].args as { query: string; vars: { id: string } };
  assert.ok(gql.query.includes("convertPullRequestToDraft"));
  assert.equal(gql.vars.id, "PR_node");
  const comment = calls.filter((c) => c.method === "createComment");
  assert.equal(comment.length, 1);
  assert.ok((comment[0].args as { body: string }).body.includes("<!-- made-for-esphome-intake -->"));
  // An added file needs no base lookup.
  assert.equal(getContentCalls(calls).length, 1);
  // The PR is read again by apply() before any write.
  assert.equal(calls.filter((c) => c.method === "pulls.get").length, 2);
});

test("intake: a page too large for GitHub to return a patch is still detected", async () => {
  // What esphome/devices.esphome.io#419 (3,911 added lines) actually looks
  // like from pulls.listFiles: status added, no patch at all.
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "added" }],
    pages: { [`head1:${PAGE}`]: page("true") },
  });
  await runIntake(github);
  assert.equal(getContentCalls(calls).length, 1);
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
});

test("intake: a quoted 'true' counts as flagged", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "added" }],
    pages: { [`head1:${PAGE}`]: page("'true'") },
  });
  await runIntake(github);
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
});

test("intake: a patch that never touches the flag is settled without a fetch", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [
      { filename: PAGE, status: "modified", patch: "@@ -9,3 +9,3 @@\n-old\n+new\n" },
      // The flag added somewhere that isn't a device page.
      { filename: "src/docs/guides/index.md", status: "modified", patch: ADDS_FLAG },
      // A device page one level too deep.
      { filename: "src/docs/devices/Other/sub/index.md", status: "added", patch: ADDS_FLAG },
      // A device page being deleted.
      { filename: "src/docs/devices/Gone/index.md", status: "removed" },
    ],
    pages: { [`head1:${PAGE}`]: page("true") },
  });
  assert.equal(await runIntake(github), "");
  assert.equal(getContentCalls(calls).length, 0);
  assert.equal(writeCalls(calls).length, 0);
  // Not a submission, so apply() never even re-reads the PR.
  assert.equal(calls.filter((c) => c.method === "pulls.get").length, 1);
});

test("intake: a page that was already made-for-esphome is not a new submission", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "modified" }],
    pages: { [`head1:${PAGE}`]: page("true"), [`base1:${PAGE}`]: page("true") },
  });
  assert.equal(await runIntake(github), "");
  assert.equal(getContentCalls(calls).length, 2);
  assert.equal(writeCalls(calls).length, 0);
});

test("intake: a renamed page is compared against its old path", async () => {
  const OLD = "src/docs/devices/Old-Name/index.md";
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "renamed", previous_filename: OLD }],
    pages: { [`head1:${PAGE}`]: page("true"), [`base1:${OLD}`]: page("true") },
  });
  await runIntake(github);
  const base = getContentCalls(calls)[1].args as { path: string; ref: string };
  assert.equal(base.path, OLD);
  assert.equal(base.ref, "base1");
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
});

test("intake: a page that gains the flag on an existing device is a submission", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "modified", patch: ADDS_FLAG }],
    pages: { [`head1:${PAGE}`]: page("true"), [`base1:${PAGE}`]: page(null) },
  });
  await runIntake(github);
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
});

test("intake: a page missing at the head ref is skipped", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "modified" }],
    pages: {},
  });
  assert.equal(await runIntake(github), "");
  assert.equal(writeCalls(calls).length, 0);
});

test("intake: a page without a truthy flag is skipped", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [
      { filename: PAGE, status: "added" },
      { filename: "src/docs/devices/Two/index.md", status: "added" },
    ],
    pages: {
      [`head1:${PAGE}`]: page("false"),
      // The words appear, but not in the frontmatter block.
      "head1:src/docs/devices/Two/index.md": "# Two\n\nmade-for-esphome: true\n",
    },
  });
  assert.equal(await runIntake(github), "");
  assert.equal(getContentCalls(calls).length, 2);
  assert.equal(writeCalls(calls).length, 0);
});

test("intake: an already-labeled PR is left alone", async () => {
  const { github, calls } = makeIntakeGithub({
    pr: intakePr({ labels: [MFE] }),
    files: [{ filename: PAGE, status: "added", patch: ADDS_FLAG }],
    pages: { [`head1:${PAGE}`]: page("true") },
  });
  assert.equal(await runIntake(github), "");
  // Only the PR itself was read: no file list, no pages, no writes.
  assert.deepEqual(
    calls.map((c) => c.method),
    ["pulls.get"]
  );
});

test("intake: a closed PR is left alone", async () => {
  const { github, calls } = makeIntakeGithub({
    pr: intakePr({ state: "closed" }),
    files: [{ filename: PAGE, status: "added", patch: ADDS_FLAG }],
    pages: { [`head1:${PAGE}`]: page("true") },
  });
  assert.equal(await runIntake(github), "");
  assert.deepEqual(
    calls.map((c) => c.method),
    ["pulls.get"]
  );
});

test("intake: check returns the head SHA for a submission and nothing for the rest", async () => {
  const sub = makeIntakeGithub({
    pr: intakePr({ sha: "abc123" }),
    files: [{ filename: PAGE, status: "added" }],
    pages: { [`abc123:${PAGE}`]: page("true") },
  });
  const args = { core: freshCore(), owner: "esphome", repo: "esphome-devices", prNumber: 42 };
  assert.equal(await intakeScript.check({ ...args, github: sub.github }), "abc123");
  // check() only reads.
  assert.equal(writeCalls(sub.calls).length, 0);
  const getArgs = sub.calls[0].args as { owner: string; repo: string; pull_number: number };
  assert.deepEqual(getArgs, { owner: "esphome", repo: "esphome-devices", pull_number: 42 });

  const none = makeIntakeGithub({ files: [] });
  assert.equal(await intakeScript.check({ ...args, github: none.github }), "");
});

test("intake: needsIntake reads only and works from a PR object", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "added" }],
    pages: { [`head1:${PAGE}`]: page("true") },
  });
  const args = { github, core: freshCore(), owner: "esphome", repo: "esphome-devices" };
  assert.equal(await intakeScript.needsIntake({ ...args, pr: intakePr() }), true);
  assert.equal(await intakeScript.needsIntake({ ...args, pr: intakePr({ state: "closed" }) }), false);
  assert.equal(await intakeScript.needsIntake({ ...args, pr: intakePr({ labels: [MFE] }) }), false);
  assert.equal(writeCalls(calls).length, 0);
  assert.equal(calls.filter((c) => c.method === "pulls.get").length, 0);
});

test("intake: apply skips every write when the PR closed, got labeled or moved", async () => {
  const cases: [string, IntakePr][] = [
    ["closed", intakePr({ state: "closed" })],
    ["labeled", intakePr({ labels: [MFE] })],
    ["head moved", intakePr({ sha: "head2" })],
  ];
  for (const [name, pr] of cases) {
    const { github, calls } = makeIntakeGithub({ pr });
    const core = freshCore();
    await intakeScript.apply({
      github,
      core,
      owner: "esphome",
      repo: "esphome-devices",
      prNumber: 42,
      headSha: "head1",
    });
    assert.equal(writeCalls(calls).length, 0, name);
    // Only the fresh pulls.get happened.
    assert.deepEqual(
      calls.map((c) => c.method),
      ["pulls.get"],
      name
    );
  }
});

test("intake: a PR that moves between check and apply gets no writes", async () => {
  const { github, calls } = makeIntakeGithub({
    prs: [intakePr(), intakePr({ sha: "head2" })],
    files: [{ filename: PAGE, status: "added" }],
    pages: { [`head1:${PAGE}`]: page("true") },
  });
  assert.equal(await runIntake(github), "head1");
  assert.equal(writeCalls(calls).length, 0);
});

test("intake: a PR needing nothing produces no writes at all, however often it runs", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: "README.md", status: "modified", patch: "@@ -1 +1 @@\n-a\n+b\n" }],
  });
  for (let i = 0; i < 3; i++) assert.equal(await runIntake(github), "");
  assert.equal(writeCalls(calls).length, 0);
});

test("intake: the label is written last, after the draft and the comment", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "added", patch: ADDS_FLAG }],
    pages: { [`head1:${PAGE}`]: page("true") },
  });
  await runIntake(github);
  assert.deepEqual(
    writeCalls(calls).map((c) => c.method),
    ["graphql", "createComment", "addLabels"]
  );
});

test("intake: a retry after a failed label write doesn't comment twice", async () => {
  const { github, calls } = makeIntakeGithub({
    pr: intakePr({ draft: true }),
    files: [{ filename: PAGE, status: "added", patch: ADDS_FLAG }],
    pages: { [`head1:${PAGE}`]: page("true") },
    comments: [
      { user: { type: "User" }, body: "thanks" },
      { user: { type: "Bot" }, body: "<!-- made-for-esphome-intake -->\nexplained" },
    ],
  });
  await runIntake(github);
  assert.deepEqual(writeCalls(calls).map((c) => c.method), ["addLabels"]);
});

test("intake: a marker pasted by a person doesn't suppress the explanation", async () => {
  const { github, calls } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "added", patch: ADDS_FLAG }],
    pages: { [`head1:${PAGE}`]: page("true") },
    comments: [
      { user: { type: "User" }, body: "<!-- made-for-esphome-intake -->" },
      { user: null, body: "<!-- made-for-esphome-intake -->" },
      { user: { type: "Bot" }, body: null },
    ],
  });
  await runIntake(github);
  assert.equal(calls.filter((c) => c.method === "createComment").length, 1);
});

test("intake: an already-draft PR is labeled and explained but not re-drafted", async () => {
  const { github, calls } = makeIntakeGithub({
    pr: intakePr({ draft: true }),
    files: [{ filename: PAGE, status: "added", patch: ADDS_FLAG }],
    pages: { [`head1:${PAGE}`]: page("true") },
  });
  await runIntake(github);
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
  assert.equal(calls.filter((c) => c.method === "graphql").length, 0);
  assert.equal(calls.filter((c) => c.method === "createComment").length, 1);
});

test("intake: a non-404 error from the contents API propagates", async () => {
  const { github } = makeIntakeGithub({
    files: [{ filename: PAGE, status: "added" }],
    contentError: 500,
  });
  await assert.rejects(() => runIntake(github), /getContent failed/);
});

// --- promote script --------------------------------------------------------

type CheckRun = {
  name?: string;
  status: string;
  conclusion?: string | null;
  app?: { slug: string };
};

type PullRequest = {
  number?: number;
  state?: string;
  draft?: boolean;
  node_id?: string;
  head?: { sha: string };
  labels?: { name: string }[];
  user?: { type: string };
  mergeable?: boolean | null;
};

// Mock for the promote script. `pr` seeds pulls.get (`prs` seeds successive
// calls, the last one repeating), `checks` seeds
// paginate(checks.listForRef), `events` seeds paginate(issues.listEvents) and
// `removeError` makes removeLabel throw with that HTTP status.
function makePromoteGithub(
  opts: {
    pr?: PullRequest;
    prs?: PullRequest[];
    checks?: CheckRun[];
    events?: unknown[];
    removeError?: number;
    graphqlError?: string;
    addLabelsError?: string;
  } = {}
) {
  const calls: Call[] = [];
  const listForRef = Object.assign(() => {}, { _kind: "checks" });
  const listEvents = Object.assign(() => {}, { _kind: "events" });
  const github = {
    paginate: async (fn: { _kind?: string }, args: unknown) => {
      // The run-PR lookup isn't a promote decision; keep it out of `calls`.
      if (fn._kind === "pulls") return runPulls();
      calls.push({ method: `paginate:${fn._kind}`, args });
      return fn._kind === "checks" ? opts.checks ?? [] : opts.events ?? [];
    },
    graphql: async (query: string, vars: unknown) => {
      calls.push({ method: "graphql", args: { query, vars } });
      if (opts.graphqlError) throw new Error(opts.graphqlError);
      return {};
    },
    rest: {
      checks: { listForRef },
      pulls: {
        list: Object.assign(() => {}, { _kind: "pulls" }),
        get: async (args: unknown) => {
          calls.push({ method: "pulls.get", args });
          if (opts.prs) return { data: opts.prs.length > 1 ? opts.prs.shift() : opts.prs[0] };
          return { data: opts.pr ?? makePr([]) };
        },
        requestReviewers: async (args: unknown) => {
          calls.push({ method: "requestReviewers", args });
          return { data: {} };
        },
      },
      issues: {
        listEvents,
        addLabels: async (args: unknown) => {
          calls.push({ method: "addLabels", args });
          if (opts.addLabelsError) throw new Error(opts.addLabelsError);
          return { data: {} };
        },
        removeLabel: async (args: unknown) => {
          calls.push({ method: "removeLabel", args });
          if (opts.removeError) {
            throw Object.assign(new Error("removeLabel failed"), {
              status: opts.removeError,
            });
          }
          return { data: {} };
        },
      },
    },
  };
  return { github, calls };
}

function makePr(
  labelNames: string[],
  extra: { state?: string; draft?: boolean; authorType?: string; mergeable?: boolean | null } = {}
): PullRequest {
  return {
    mergeable: extra.mergeable === undefined ? true : extra.mergeable,
    number: 42,
    state: extra.state ?? "open",
    draft: extra.draft ?? false,
    node_id: "PR_node",
    head: { sha: "sha1" },
    labels: labelNames.map((name) => ({ name })),
    user: { type: extra.authorType ?? "User" },
  };
}

// A GitHub Actions check run in the given state.
const ga = (status: string, conclusion: string | null = null): CheckRun => ({
  status,
  conclusion,
  app: { slug: "github-actions" },
});

const draftedBy = (type: string) => [
  { event: "labeled" },
  { event: "convert_to_draft", actor: { type } },
];

// Sets the mocked run's PR; promote reads nothing from the artifact.
const withPrNumber = (prNumber: string) => withArtifact(prNumber, null, "pass");

test("promote: all checks green -> adds the pending label", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE]),
    checks: [
      ga("completed", "success"),
      ga("completed", "skipped"),
      ga("completed", "neutral"),
    ],
  });
  await promoteScript({ github, context, core: freshCore() });
  const added = calls.filter((c) => c.method === "addLabels");
  assert.equal(added.length, 1);
  assert.deepEqual((added[0].args as { labels: string[] }).labels, [PENDING]);
  assert.equal((added[0].args as { issue_number: number }).issue_number, 42);
  // Not a draft, so nothing to mark ready.
  assert.equal(calls.filter((c) => c.method === "graphql").length, 0);
});

test("promote: a green draft the bot created is marked ready for review", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE], { draft: true }),
    checks: [ga("completed", "success")],
    events: draftedBy("Bot"),
  });
  const core = freshCore();
  await promoteScript({ github, context, core });
  const graphql = calls.filter((c) => c.method === "graphql");
  assert.equal(graphql.length, 1);
  const gql = graphql[0].args as { query: string; vars: { id: string } };
  assert.ok(gql.query.includes("markPullRequestReadyForReview"));
  assert.equal(gql.vars.id, "PR_node");
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
  // Its ready_for_review event triggers no workflow, so the job asks Copilot.
  assert.deepEqual(core._outputs, { "marked-ready": "42" });
  assert.equal(calls.filter((c) => c.method === "requestReviewers").length, 0);
});

test("promote: a label write failing after the PR is marked ready keeps its Copilot handoff", async () => {
  withPrNumber("42");
  const { github } = makePromoteGithub({
    pr: makePr([MFE], { draft: true }),
    checks: [ga("completed", "success")],
    events: draftedBy("Bot"),
    addLabelsError: "HTTP 502",
  });
  const core = freshCore();
  await assert.rejects(promoteScript({ github, context, core }), /HTTP 502/);
  assert.deepEqual(core._outputs, { "marked-ready": "42" });
});

test("promote: a bot-authored draft is marked ready without a Copilot handoff", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE], { draft: true, authorType: "Bot" }),
    checks: [ga("completed", "success")],
    events: draftedBy("Bot"),
  });
  const core = freshCore();
  await promoteScript({ github, context, core });
  assert.equal(calls.filter((c) => c.method === "graphql").length, 1);
  assert.deepEqual(core._outputs, {});
});

test("promote: a draft a human created stays a draft", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE], { draft: true }),
    checks: [ga("completed", "success")],
    events: draftedBy("User"),
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "graphql").length, 0);
  // The label still goes on: the checks did pass.
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
});

test("promote: a draft with no draft-state history stays a draft", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE], { draft: true }),
    checks: [ga("completed", "success")],
    events: [{ event: "labeled" }],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "graphql").length, 0);
});

test("promote: a re-draft after the bot's is respected", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE], { draft: true }),
    checks: [ga("completed", "success")],
    // Bot drafted, bot marked ready, then someone drafted it again by hand.
    events: [
      { event: "convert_to_draft", actor: { type: "Bot" } },
      { event: "ready_for_review", actor: { type: "Bot" } },
      { event: "convert_to_draft" }, // no actor on the payload
    ],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "graphql").length, 0);
});

test("promote: a green PR that is already promoted is left alone", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE, PENDING]),
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
  assert.equal(calls.filter((c) => c.method === "graphql").length, 0);
  assert.equal(calls.filter((c) => c.method === "removeLabel").length, 0);
});

test("promote: a failing check removes an existing pending label", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE, PENDING]),
    checks: [ga("completed", "success"), ga("completed", "failure")],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
  const removed = calls.filter((c) => c.method === "removeLabel");
  assert.equal(removed.length, 1);
  assert.equal((removed[0].args as { name: string }).name, PENDING);
});

test("promote: a still-running check leaves the label off", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE]),
    checks: [ga("completed", "success"), ga("in_progress")],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
  assert.equal(calls.filter((c) => c.method === "removeLabel").length, 0);
});

test("promote: no check runs at all is not a pass", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE, PENDING]),
    checks: [],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "removeLabel").length, 1);
});

test("promote: merge conflicts remove the pending label from a green PR", async () => {
  withPrNumber("42");
  const infos: string[] = [];
  const core = { ...freshCore(), info: (m: string) => infos.push(m) };
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE, PENDING], { mergeable: false }),
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
  const removed = calls.filter((c) => c.method === "removeLabel");
  assert.equal(removed.length, 1);
  assert.equal((removed[0].args as { name: string }).name, PENDING);
  assert.ok(infos.some((m) => m.includes("merge conflicts, removed")));
});

test("promote: merge conflicts keep a green bot draft a draft", async () => {
  withPrNumber("42");
  const infos: string[] = [];
  const core = { ...freshCore(), info: (m: string) => infos.push(m) };
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE], { draft: true, mergeable: false }),
    checks: [ga("completed", "success")],
    events: draftedBy("Bot"),
  });
  await promoteScript({ github, context, core });
  assert.equal(calls.filter((c) => c.method === "graphql").length, 0);
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
  assert.ok(infos.some((m) => m.includes("merge conflicts on PR #42")));
});

// Records the delays the promote script waits for, without waiting.
function fakeSleep() {
  const waits: number[] = [];
  return { waits, sleep: async (ms: number) => void waits.push(ms) };
}

test("promote: a green PR waits for unknown mergeability, then is promoted", async () => {
  withPrNumber("42");
  const { waits, sleep } = fakeSleep();
  const { github, calls } = makePromoteGithub({
    prs: [
      makePr([MFE], { mergeable: null }),
      makePr([MFE], { mergeable: null }),
      makePr([MFE], { mergeable: true }),
    ],
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore(), sleep });
  assert.equal(waits.length, 2);
  assert.equal(calls.filter((c) => c.method === "pulls.get").length, 3);
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
});

test("promote: mergeability found to be a conflict after waiting holds the PR back", async () => {
  withPrNumber("42");
  const { sleep } = fakeSleep();
  const { github, calls } = makePromoteGithub({
    prs: [makePr([MFE, PENDING], { mergeable: null }), makePr([MFE, PENDING], { mergeable: false })],
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore(), sleep });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
  assert.equal(calls.filter((c) => c.method === "removeLabel").length, 1);
});

test("promote: mergeability still unknown after the retries leaves the PR as it is", async () => {
  withPrNumber("42");
  const infos: string[] = [];
  const core = { ...freshCore(), info: (m: string) => infos.push(m) };
  const { waits, sleep } = fakeSleep();
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE, PENDING], { draft: true, mergeable: null }),
    checks: [ga("completed", "success")],
    events: draftedBy("Bot"),
  });
  await promoteScript({ github, context, core, sleep });
  assert.deepEqual(waits, [3000, 3000, 3000, 3000, 3000]);
  assert.equal(calls.filter((c) => c.method === "pulls.get").length, 6);
  assert.equal(calls.filter((c) => c.method === "graphql").length, 0);
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
  assert.equal(calls.filter((c) => c.method === "removeLabel").length, 0);
  assert.ok(infos.some((m) => m.includes("leaving it as it is")));
});

test("promote: a head that moves while waiting for mergeability is left alone", async () => {
  withPrNumber("42");
  const { sleep } = fakeSleep();
  const moved = { ...makePr([MFE], { mergeable: true }), head: { sha: "sha2" } };
  const { github, calls } = makePromoteGithub({
    prs: [makePr([MFE], { mergeable: null }), moved],
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore(), sleep });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
  assert.equal(calls.filter((c) => c.method === "removeLabel").length, 0);
});

test("promote: a PR that loses made-for-esphome while waiting is left alone", async () => {
  withPrNumber("42");
  const { sleep } = fakeSleep();
  const { github, calls } = makePromoteGithub({
    prs: [makePr([MFE], { mergeable: null }), makePr([], { mergeable: true })],
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore(), sleep });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
});

test("promote: a pending label added while waiting is not added again", async () => {
  withPrNumber("42");
  const { sleep } = fakeSleep();
  const { github, calls } = makePromoteGithub({
    prs: [makePr([MFE], { mergeable: null }), makePr([MFE, PENDING], { mergeable: true })],
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore(), sleep });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
});

test("promote: failing checks do not wait for unknown mergeability", async () => {
  withPrNumber("42");
  const { waits, sleep } = fakeSleep();
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE, PENDING], { mergeable: null }),
    checks: [ga("completed", "failure")],
  });
  await promoteScript({ github, context, core: freshCore(), sleep });
  assert.equal(waits.length, 0);
  assert.equal(calls.filter((c) => c.method === "removeLabel").length, 1);
});

test("promote: by default it really waits before asking for mergeability again", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    prs: [makePr([MFE], { mergeable: null }), makePr([MFE], { mergeable: true })],
    checks: [ga("completed", "success")],
  });
  const started = Date.now();
  await promoteScript({ github, context, core: freshCore() });
  assert.ok(Date.now() - started >= 2900);
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
});

test("promote: a retired Merge conflicts check no longer counts", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE]),
    checks: [
      ga("completed", "success"),
      { ...ga("completed", "failure"), name: "Merge conflicts" },
    ],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
});

test("promote: a retired Merge conflicts check alone is not a pass", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE]),
    checks: [{ ...ga("completed", "success"), name: "Merge conflicts" }],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
});

// --- conflict demote script --------------------------------------------------

// Mock for the demote script: `items` seeds paginate(issues.listForRepo).
function makeDemoteGithub(items: unknown[], removeError?: number) {
  const calls: Call[] = [];
  const listForRepo = () => {};
  const github = {
    paginate: async (fn: unknown, args: unknown) => {
      assert.equal(fn, listForRepo);
      calls.push({ method: "listForRepo", args });
      return items;
    },
    rest: {
      issues: {
        listForRepo,
        removeLabel: async (args: unknown) => {
          calls.push({ method: "removeLabel", args });
          if (removeError) {
            throw Object.assign(new Error("removeLabel failed"), { status: removeError });
          }
          return { data: {} };
        },
      },
    },
  };
  return { github, calls };
}

test("demote: removes the pending label from conflicting pull requests only", async () => {
  const { github, calls } = makeDemoteGithub([
    { number: 7, pull_request: {} },
    { number: 8 }, // an issue that happens to carry both labels
    { number: 9, pull_request: {} },
  ]);
  await demoteScript({ github, context, core: freshCore() });
  const list = calls.find((c) => c.method === "listForRepo");
  assert.deepEqual(list?.args, {
    owner: "esphome",
    repo: "esphome-devices",
    state: "open",
    labels: "has-conflicts,made-for-esphome-pending",
    per_page: 100,
  });
  const removed = calls.filter((c) => c.method === "removeLabel").map((c) => c.args);
  assert.deepEqual(
    removed.map((a) => (a as { issue_number: number }).issue_number),
    [7, 9]
  );
  assert.ok(removed.every((a) => (a as { name: string }).name === PENDING));
});

test("demote: nothing to do when no pull request has both labels", async () => {
  const infos: string[] = [];
  const core = { ...freshCore(), info: (m: string) => infos.push(m) };
  const { github, calls } = makeDemoteGithub([]);
  await demoteScript({ github, context, core });
  assert.equal(calls.filter((c) => c.method === "removeLabel").length, 0);
  assert.ok(infos[0].startsWith("No open pull request"));
});

test("demote: a label already gone (404) is not an error", async () => {
  const { github } = makeDemoteGithub([{ number: 7, pull_request: {} }], 404);
  await demoteScript({ github, context, core: freshCore() });
});

test("promote: non-Actions check runs are ignored", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE]),
    checks: [
      ga("completed", "success"),
      { status: "in_progress", app: { slug: "netlify" } },
      { status: "completed", conclusion: "failure" }, // no app at all
    ],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
});

test("promote: a PR without the made-for-esphome label is left alone", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr(["new-device"]),
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method.startsWith("paginate:")).length, 0);
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
});

test("promote: a PR with no labels array is left alone", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: { state: "open", head: { sha: "sha1" } },
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
});

test("promote: a closed PR is left alone", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE], { state: "closed" }),
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
});

test("promote: no open PR matches the run's head -> nothing done", async () => {
  withPrNumber("not-a-number");
  const { github, calls } = makePromoteGithub({ pr: makePr([MFE]) });
  const core = freshCore();
  await promoteScript({ github, context, core });
  assert.equal(core._failed.length, 0);
  assert.equal(calls.length, 0);
});

test("promote: a 404 from removeLabel is swallowed", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE, PENDING]),
    checks: [ga("completed", "failure")],
    removeError: 404,
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "removeLabel").length, 1);
});

test("promote: any other removeLabel error propagates", async () => {
  withPrNumber("42");
  const { github } = makePromoteGithub({
    pr: makePr([MFE, PENDING]),
    checks: [ga("completed", "failure")],
    removeError: 500,
  });
  await assert.rejects(
    () => promoteScript({ github, context, core: freshCore() }),
    /removeLabel failed/
  );
});

test("promote: a failed ready-for-review mutation warns instead of throwing", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: makePr([MFE], { draft: true }),
    checks: [ga("completed", "success")],
    events: draftedBy("Bot"),
    graphqlError: "Pull request is not a draft",
  });
  const core = freshCore();
  await promoteScript({ github, context, core });
  assert.equal(core._warned.length, 1);
  assert.ok(core._warned[0].includes("not a draft"));
  // The label still goes on; the job that won the race requests the review.
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 1);
  assert.deepEqual(core._outputs, {});
});

test("promote: a PR that moved past the run's commit is left alone", async () => {
  withPrNumber("42");
  const { github, calls } = makePromoteGithub({
    pr: { ...makePr([MFE]), head: { sha: "newer" } },
    checks: [ga("completed", "success")],
  });
  await promoteScript({ github, context, core: freshCore() });
  assert.equal(calls.filter((c) => c.method === "addLabels").length, 0);
  assert.equal(calls.filter((c) => c.method.startsWith("paginate:")).length, 0);
});
