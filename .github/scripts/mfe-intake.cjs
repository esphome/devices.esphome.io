// Intake for Made for ESPHome submissions. When a pull request adds
// `made-for-esphome: true` to a device page it is labeled `made-for-esphome`
// and converted to a draft, with a comment explaining what happens next.
//
// The draft state is the gate: the PR stays a draft until the automated review
// and the rest of the checks are green, at which point mfe-promote.cjs marks it
// ready for review and labels it for a human reviewer.
//
// Loaded by the intake job in .github/workflows/made-for-esphome-pr.yml via
// actions/github-script, once per pull request that find-pull-requests.cjs
// returns (the "PR event" doorbell, the hourly sweep or a manual dispatch). It
// runs in two steps so the sweep never mints the app token for nothing:
//
//   check()  reads only, with GITHUB_TOKEN, and returns the head SHA when the
//            pull request needs intake ("" otherwise).
//   apply()  writes, with the ESPHome GitHub App token (esphome[bot]), after
//            reading the pull request again and confirming it is still open,
//            unlabeled and at the head SHA that check() looked at.
//
// The `made-for-esphome` label is the one-shot guard: a labeled PR is never
// touched again. A PR that doesn't need intake gets no write at all, because
// any write bumps `updated_at` and would keep the PR in every hourly sweep.
// Path filtering happens here, since workflow_run has no `paths` filter.
//
// The PR author is not checked: any author, human or bot, who flags a device
// page goes through the same review. Nothing here trusts the PR beyond its
// number: the page contents are only matched against the flag, never run.
//
// It reads the diff and the pages through the API and never checks out the
// PR's code. Exported as functions so it can be linted (`node --check`) and
// unit-tested with a mocked GitHub client.
const MFE_LABEL = "made-for-esphome";

// Hidden marker so a retried intake finds its own comment and doesn't post
// it twice.
const MARKER = "<!-- made-for-esphome-intake -->";

// Device pages are `src/docs/devices/<device>/index.md`.
const DEVICE_PAGE = /^src\/docs\/devices\/[^/]+\/index\.mdx?$/i;

// Cheap negative filter over a diff: adding the flag to the frontmatter always
// shows up as an added `made-for-esphome:` line, whatever its value.
const FLAG_TOUCHED = /^\+\s*made-for-esphome:/m;

// Frontmatter is the leading `---` block. A truthy flag is the YAML boolean or
// the rare quoted string form, matching isMadeForEsphome() in
// scripts/review-made-for-esphome.ts.
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;
const FLAG_TRUE = /^made-for-esphome:[ \t]*(?:"true"|'true'|true)[ \t]*$/im;

const CHECKLIST =
  "https://github.com/esphome/esphome-devices/blob/main/.github/made-for-esphome-checklist.md";

const COMMENT =
  `${MARKER}\n` +
  "This pull request flags a device as **Made for ESPHome**, so it goes through the automated " +
  "Made for ESPHome review: the linked configuration is compiled and checked against the " +
  `[Made for ESPHome checklist](${CHECKLIST}) on every push.\n\n` +
  "I have converted the PR to a draft while that runs, which takes a few minutes. Once it and " +
  "the rest of the checks pass I will mark it ready for review and label it " +
  "`made-for-esphome-pending` so a human reviewer picks it up. If something needs fixing I will " +
  "leave a review here instead.";

function isMadeForEsphome(content) {
  const frontmatter = FRONTMATTER.exec(content);
  return Boolean(frontmatter && FLAG_TRUE.test(frontmatter[1]));
}

// For a fork PR, `ref` is a head SHA that lives in the fork. GitHub serves it
// through the base repository too (it is on refs/pull/<n>/head).
async function readPage({ github, owner, repo, path, ref }) {
  try {
    const { data } = await github.rest.repos.getContent({
      owner,
      repo,
      path,
      ref,
      mediaType: { format: "raw" },
    });
    return String(data);
  } catch (error) {
    // A page that doesn't exist on that ref (the usual answer for a new page
    // on the base) is information, not a failure.
    if (error.status === 404) return null;
    throw error;
  }
}

// A page is a new submission when it carries the flag at the PR head and did
// not already carry it on the base. The diff alone can't answer this: GitHub
// omits `patch` once a file's diff is large, and the largest device page added
// to this repo so far (3,911 lines) already comes back without one.
async function addsTheFlag({ github, owner, repo, pr, file }) {
  const head = await readPage({
    github,
    owner,
    repo,
    path: file.filename,
    ref: pr.head.sha,
  });
  if (!head || !isMadeForEsphome(head)) return false;
  if (file.status === "added") return true;
  const base = await readPage({
    github,
    owner,
    repo,
    // A renamed page lived under its old path on the base.
    path: file.previous_filename || file.filename,
    ref: pr.base.sha,
  });
  return !(base && isMadeForEsphome(base));
}

const hasLabel = (pr) => pr.labels.some((label) => label.name === MFE_LABEL);

// Whether `pr` (a pulls.get object) is a new submission that intake hasn't
// handled yet. Reads only.
async function needsIntake({ github, core, owner, repo, pr }) {
  if (pr.state !== "open") {
    core.info(`PR #${pr.number} is ${pr.state}; nothing to do.`);
    return false;
  }
  // Intake runs once per PR: the label is what records that it already ran.
  if (hasLabel(pr)) {
    core.info(`PR #${pr.number} is already labeled ${MFE_LABEL}; nothing to do.`);
    return false;
  }

  const files = await github.paginate(github.rest.pulls.listFiles, {
    owner,
    repo,
    pull_number: pr.number,
    per_page: 100,
  });
  // A page whose patch is present but never touches the flag is settled right
  // here, without fetching anything; the rest are confirmed against the file.
  const candidates = files.filter(
    (file) =>
      DEVICE_PAGE.test(file.filename) &&
      file.status !== "removed" &&
      (!file.patch || FLAG_TOUCHED.test(file.patch))
  );

  for (const file of candidates) {
    if (await addsTheFlag({ github, owner, repo, pr, file })) {
      core.info(`PR #${pr.number} adds ${MFE_LABEL} to ${file.filename}.`);
      return true;
    }
  }
  core.info(`PR #${pr.number} does not add a made-for-esphome device page; nothing to do.`);
  return false;
}

// Converts `pr` to a draft, explains why and labels it. Writes only what is
// missing: the caller has already decided with needsIntake(). The label goes
// last because it is the one-shot guard, so if anything before it fails the
// next run tries again, and the comment marker keeps a retry from commenting
// twice.
async function applyIntake({ github, core, owner, repo, pr }) {
  // Draft state is GraphQL-only; the REST pulls API cannot toggle it.
  if (!pr.draft) {
    await github.graphql(
      `mutation ($id: ID!) {
        convertPullRequestToDraft(input: { pullRequestId: $id }) {
          clientMutationId
        }
      }`,
      { id: pr.node_id }
    );
    core.info(`Converted PR #${pr.number} to a draft.`);
  }

  const comments = await github.paginate(github.rest.issues.listComments, {
    owner,
    repo,
    issue_number: pr.number,
    per_page: 100,
  });
  // Only a bot's comment counts, so an author who pastes the marker can't
  // suppress the explanation.
  const explained = comments.some(
    (comment) =>
      comment.user && comment.user.type === "Bot" && comment.body && comment.body.includes(MARKER)
  );
  if (!explained) {
    await github.rest.issues.createComment({
      owner,
      repo,
      issue_number: pr.number,
      body: COMMENT,
    });
  }

  await github.rest.issues.addLabels({
    owner,
    repo,
    issue_number: pr.number,
    labels: [MFE_LABEL],
  });
  core.info(`Labeled PR #${pr.number} and explained the review process.`);
}

// Step one: the head SHA when PR `prNumber` needs intake, "" otherwise.
async function check({ github, core, owner, repo, prNumber }) {
  const { data: pr } = await github.rest.pulls.get({ owner, repo, pull_number: prNumber });
  return (await needsIntake({ github, core, owner, repo, pr })) ? pr.head.sha : "";
}

// Step two: intake for PR `prNumber`, as long as it is still the open,
// unlabeled pull request at `headSha` that check() looked at. Anything else
// is left for the next doorbell or sweep run to decide again.
async function apply({ github, core, owner, repo, prNumber, headSha }) {
  const { data: pr } = await github.rest.pulls.get({ owner, repo, pull_number: prNumber });
  if (pr.state !== "open" || hasLabel(pr) || pr.head.sha !== headSha) {
    core.info(`PR #${prNumber} changed since it was checked; leaving it for the next run.`);
    return;
  }
  await applyIntake({ github, core, owner, repo, pr });
}

module.exports = { needsIntake, applyIntake, check, apply };
