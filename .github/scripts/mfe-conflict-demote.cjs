// Takes `made-for-esphome-pending` off every open pull request that also has
// `has-conflicts`. Runs in stale.yml right after the shared stale workflow has
// labelled the PRs that no longer merge cleanly into main.
//
// mfe-promote.cjs already keeps a conflicting PR from being promoted, but it
// only runs when CI or the Made for ESPHome review finishes on the PR. A push
// to main that creates the conflict starts neither, so without this a PR would
// keep asking for a human review while it cannot be merged. Promotion after
// the conflict is resolved still waits for the next CI or review run.
//
// Exported as a function so it can be linted (`node --check`) and unit-tested
// with a mocked GitHub client.
const { removeLabelIfPresent } = require("./labels.cjs");

const CONFLICT_LABEL = "has-conflicts";
const PENDING_LABEL = "made-for-esphome-pending";

module.exports = async ({ github, context, core }) => {
  const { owner, repo } = context.repo;
  // A comma-separated `labels` filter matches items carrying all of them.
  const items = await github.paginate(github.rest.issues.listForRepo, {
    owner,
    repo,
    state: "open",
    labels: `${CONFLICT_LABEL},${PENDING_LABEL}`,
    per_page: 100,
  });
  const pulls = items.filter((item) => item.pull_request);
  if (pulls.length === 0) {
    core.info(`No open pull request has both \`${CONFLICT_LABEL}\` and \`${PENDING_LABEL}\`.`);
    return;
  }
  for (const pull of pulls) {
    await removeLabelIfPresent(github, {
      owner,
      repo,
      issue_number: pull.number,
      name: PENDING_LABEL,
    });
    core.info(`PR #${pull.number} has merge conflicts; removed \`${PENDING_LABEL}\`.`);
  }
};
