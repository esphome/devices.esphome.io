// Promotes a Made for ESPHome pull request once the automation is happy with
// it: the draft is marked ready for review and labeled
// `made-for-esphome-pending`, the "a human reviewer should look at this now"
// signal. While checks are failing or still running the label comes off again.
//
// A PR is only taken out of draft if the bot put it there (see mfe-intake.cjs),
// so an author's own work-in-progress draft is left alone.
//
// Runs from two jobs in made-for-esphome-pr.yml: after the Made for ESPHome
// review (the slowest check by a wide margin, it compiles the linked config,
// so the rest have settled by then), and again after CI, which covers CI
// finishing later or a failed CI job being re-run. The PR comes from the
// triggering run's head commit (workflow-run-pr.cjs), and everything else is
// re-derived from the check runs, so the review verdict needs no plumbing: a
// failed review is simply a failed check. Merge conflicts come from the PR's
// own `mergeable` flag; stale.yml takes the pending label off a PR that a push
// to main leaves conflicting (mfe-conflict-demote.cjs).
//
// Exported as a function so it can be linted (`node --check`) and unit-tested
// with a mocked GitHub client.
const { findRunPullRequest } = require("./workflow-run-pr.cjs");
const { removeLabelIfPresent } = require("./labels.cjs");

const MFE_LABEL = "made-for-esphome";
const PENDING_LABEL = "made-for-esphome-pending";
// Published on PR heads by the merge-conflicts workflow that stale.yml
// replaced. Old heads still carry it, and a failing one must not hold a PR back
// once `mergeable` says the conflict is gone.
const RETIRED_CONFLICT_CHECK = "Merge conflicts";
// GitHub works out `mergeable` in the background after a push to the PR or its
// base, and reports null until then; ask again this many times, this far apart.
const MERGEABLE_RETRIES = 5;
const MERGEABLE_RETRY_MS = 3000;

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Conclusions that don't stand in the way of a human review: `skipped` covers
// jobs excluded by a path/event filter and `neutral` is an explicit
// non-failure. Everything else (failure, cancelled, timed_out,
// action_required, stale) means the automation isn't happy yet.
const PASSING_CONCLUSIONS = new Set(["success", "neutral", "skipped"]);

// Did we put this PR into draft, rather than its author or a maintainer? The
// most recent draft-state change in the timeline answers that.
async function botConvertedToDraft({ github, owner, repo, prNumber }) {
  const events = await github.paginate(github.rest.issues.listEvents, {
    owner,
    repo,
    issue_number: prNumber,
    per_page: 100,
  });
  const last = events
    .filter((event) => event.event === "convert_to_draft" || event.event === "ready_for_review")
    .pop();
  return Boolean(
    last && last.event === "convert_to_draft" && last.actor && last.actor.type === "Bot"
  );
}

module.exports = async ({ github, context, core, sleep = defaultSleep }) => {
  const runPr = await findRunPullRequest({ github, context });
  if (!runPr) {
    core.info("No open pull request matches this run's head commit; nothing to do.");
    return;
  }
  const prNumber = runPr.number;

  const { owner, repo } = context.repo;
  await promote({
    github,
    core,
    owner,
    repo,
    prNumber,
    headSha: runPr.head.sha,
    sleep,
    onMarkedReady: (number) => core.setOutput("marked-ready", String(number)),
  });
};

const labelNames = (pr) => (pr.labels || []).map((label) => label.name);

// Why `pr` is not one to promote or demote, or null when it is.
function skipReason(pr, headSha) {
  // The run vouches for one commit; a newer push gets its own run.
  if (pr.head.sha !== headSha) return "moved past the run's commit";
  if (pr.state !== "open") return `is ${pr.state}`;
  if (!labelNames(pr).includes(MFE_LABEL)) return "is not made-for-esphome";
  return null;
}

// Promotes or demotes one PR from its current head check runs. With `headSha`,
// a PR whose head has moved past that commit is left alone. `onMarkedReady`
// gets the number of a PR just marked ready that wants a Copilot review,
// before anything later can fail: GITHUB_TOKEN's ready_for_review event starts
// no workflow, so the caller requests it.
async function promote({ github, core, owner, repo, prNumber, headSha, sleep, onMarkedReady }) {
  let { data: pr } = await github.rest.pulls.get({
    owner,
    repo,
    pull_number: prNumber,
  });
  let skip = skipReason(pr, headSha);
  if (skip) {
    core.info(`PR #${prNumber} ${skip}; nothing to do.`);
    return;
  }

  const checks = await github.paginate(github.rest.checks.listForRef, {
    owner,
    repo,
    ref: pr.head.sha,
    filter: "latest",
    per_page: 100,
  });

  // Only GitHub Actions check runs count. Runs from `workflow_run` and
  // `pull_request_target` workflows (including this one) attach their check
  // runs to the default/base branch commit rather than the PR head, so what is
  // left here is the CI and Made for ESPHome Review jobs.
  const relevant = checks.filter(
    (check) =>
      check.app && check.app.slug === "github-actions" && check.name !== RETIRED_CONFLICT_CHECK
  );
  const running = relevant.filter((check) => check.status !== "completed");
  const failed = relevant.filter(
    (check) => check.status === "completed" && !PASSING_CONCLUSIONS.has(check.conclusion)
  );
  // No checks at all (e.g. the runs have since expired) is not a pass.
  const validated = relevant.length > 0;
  const checksGreen = validated && running.length === 0 && failed.length === 0;

  // Mergeability only decides a PR whose checks pass, so only then is it
  // worth waiting for. Still unknown after that, the PR is left as it is
  // rather than promoted on a guess.
  for (let attempt = 0; checksGreen && pr.mergeable === null && attempt < MERGEABLE_RETRIES; attempt++) {
    await sleep(MERGEABLE_RETRY_MS);
    ({ data: pr } = await github.rest.pulls.get({ owner, repo, pull_number: prNumber }));
  }
  // Waiting gave the PR time to change: decide on what it is now.
  skip = skipReason(pr, headSha);
  if (skip) {
    core.info(`PR #${prNumber} ${skip}; nothing to do.`);
    return;
  }
  if (checksGreen && pr.mergeable === null) {
    core.info(`GitHub has not worked out whether PR #${prNumber} merges cleanly; leaving it as it is.`);
    return;
  }
  const conflicting = pr.mergeable === false;
  const green = checksGreen && !conflicting;
  const hasPending = labelNames(pr).includes(PENDING_LABEL);

  if (!green) {
    // The failing review posts its own REQUEST_CHANGES review; all that is
    // needed here is to take back the "ready for a reviewer" signal. The draft
    // state is left as it is so a PR a human is already reviewing doesn't get
    // pulled out from under them.
    const state =
      `${running.length} check(s) running, ${failed.length} failing` +
      (conflicting ? ", merge conflicts" : "");
    if (hasPending) {
      await removeLabelIfPresent(github, {
        owner,
        repo,
        issue_number: prNumber,
        name: PENDING_LABEL,
      });
      core.info(`${state}, removed \`${PENDING_LABEL}\` from PR #${prNumber}.`);
      return;
    }
    core.info(`${state} on PR #${prNumber}.`);
    return;
  }

  if (pr.draft) {
    if (await botConvertedToDraft({ github, owner, repo, prNumber })) {
      try {
        // Draft state is GraphQL-only; the REST pulls API cannot toggle it.
        await github.graphql(
          `mutation ($id: ID!) {
            markPullRequestReadyForReview(input: { pullRequestId: $id }) {
              clientMutationId
            }
          }`,
          { id: pr.node_id }
        );
        core.info(`All ${relevant.length} check(s) pass, marked PR #${prNumber} ready for review.`);
        if (pr.user?.type !== "Bot") onMarkedReady?.(prNumber);
      } catch (error) {
        // Both promotion jobs can reach this within seconds of each other when
        // CI and the review finish together, and the loser's mutation fails
        // because the PR is no longer a draft. Never worth failing over.
        core.warning(`Could not mark PR #${prNumber} ready for review: ${error.message}`);
      }
    } else {
      core.info(`PR #${prNumber} was drafted by a human; leaving it as a draft.`);
    }
  }

  if (!hasPending) {
    await github.rest.issues.addLabels({
      owner,
      repo,
      issue_number: prNumber,
      labels: [PENDING_LABEL],
    });
    core.info(`Added \`${PENDING_LABEL}\` to PR #${prNumber}.`);
    return;
  }
  core.info(`\`${PENDING_LABEL}\` already set on PR #${prNumber}.`);
}
