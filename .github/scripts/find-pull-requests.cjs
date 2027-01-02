// Which open pull requests should this run look at? The caller was started by
// the "PR event" doorbell (workflow_run), the hourly sweep (schedule) or by
// hand (workflow_dispatch). Same rules as esphome/workflows
// scripts/find-pull-requests/find-pull-requests.cjs, which the shared doorbell
// callers use.
//
// Only numbers come back: each caller reads the pull request again with
// pulls.get, so it decides on the current state, not on a list entry that may
// be minutes old. A wrong match therefore only costs a read-only check.
//
// The open-PR list is read in full on every run. The repo has few open pull
// requests, so that is a handful of API calls.

// The sweep looks at everything updated within this window. It runs hourly,
// so a doorbell run that was held for approval is picked up on the next pass;
// twice the cron period rides out a delayed scheduled run. A PR older than the
// window is picked up again by its next update.
const SWEEP_WINDOW_MS = 2 * 60 * 60 * 1000;

async function findPullRequests({ github, context, prNumber }) {
  if (context.eventName === "workflow_dispatch") {
    const number = Number(prNumber);
    if (!Number.isInteger(number) || number <= 0) {
      throw new Error(`"${prNumber}" is not a pull request number.`);
    }
    return [number];
  }
  const open = await github.paginate(github.rest.pulls.list, {
    ...context.repo,
    state: "open",
    sort: "updated",
    direction: "desc",
    per_page: 100,
  });
  if (context.eventName === "workflow_run") {
    // A fork's run does not name its pull request, so match the head
    // repository and the exact commit. Both are set by GitHub on the run,
    // and intake checks each match again on its own.
    const run = context.payload.workflow_run;
    return open
      .filter(
        (pr) =>
          pr.head.sha === run.head_sha &&
          pr.head.repo?.id === run.head_repository?.id
      )
      .map((pr) => pr.number);
  }
  // Scheduled: everything touched within the sweep window.
  const since = Date.now() - SWEEP_WINDOW_MS;
  return open
    .filter((pr) => Date.parse(pr.updated_at) >= since)
    .map((pr) => pr.number);
}

module.exports = { findPullRequests, SWEEP_WINDOW_MS };
