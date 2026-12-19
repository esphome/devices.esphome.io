// Helpers for keeping a new device page's `date-published` on the day a
// maintainer approves it, always as a UTC date.
//
// commit-date-published.yml rewrites the frontmatter and pushes it to the pull
// request branch through the API, without checking out the pull request. When it can't push (the head branch belongs to an
// organization account, which never lets maintainers push to it, or the author
// turned off "Allow edits by maintainers"), it falls back to an esphome[bot]
// REQUEST_CHANGES review carrying a one-click suggestion per page instead.
// refresh-date-published.yml re-runs syncReview just after midnight UTC every
// day, so an unapplied suggestion always carries the current date, and after
// every push to a pull request it dismisses the review once the suggestion has
// been applied.
//
// Exported so it can be linted (`node --check`) and unit-tested with a mocked
// GitHub client.

// Hidden markers so we only ever touch our own reviews. DATE_MARKER records the
// date a review suggests, so an up-to-date review is left alone.
const MARKER = "<!-- date-published-suggestion -->";
const dateMarker = (date) => `<!-- date-published: ${date} -->`;
const DATE_MARKER_PATTERN = /<!-- date-published: (\d{4}-\d{2}-\d{2}) -->/;

const PAGE_PATTERN = /^src\/docs\/devices\/[^/]+\/index\.md$/;
const LINE_PATTERN = /^(date-published:[ \t]*)(\S*).*$/;

// Today's date in UTC as YYYY-MM-DD.
function utcToday(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

// The device pages a pull request adds, from its listFiles entries.
function newDevicePages(files) {
  return files
    .filter((f) => f.status === "added" && PAGE_PATTERN.test(f.filename))
    .map((f) => f.filename);
}

// Locates the date-published line of a page. Returns null when the page has
// none, otherwise its 1-based line number, current value, and the line
// rewritten to `today` (keeping the key and spacing, dropping any time part).
function findDatePublished(text, today) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].replace(/\r$/, "").match(LINE_PATTERN);
    if (match) {
      return { line: i + 1, value: match[2], replacement: `${match[1]}${today}` };
    }
  }
  return null;
}

// Rewrites a page's date-published to `today`. Returns the new text, or null
// when the page has no date-published or is already on `today`.
function rewriteDatePublished(text, today) {
  const found = findDatePublished(text, today);
  if (!found || found.value === today) return null;
  const lines = text.split("\n");
  const eol = lines[found.line - 1].endsWith("\r") ? "\r" : "";
  lines[found.line - 1] = found.replacement + eol;
  return lines.join("\n");
}

// The account our reviews are posted as. The markers are public, so a review
// only counts as ours when esphome[bot] wrote it; anyone could copy them.
const BOT_LOGIN = "esphome[bot]";

// Whether esphome[bot] wrote `review` and it carries our marker.
function isOurs(review) {
  return (
    review.user?.login === BOT_LOGIN &&
    review.user.type === "Bot" &&
    Boolean(review.body) &&
    review.body.includes(MARKER)
  );
}

// Our reviews that still request changes. listReviews returns them oldest-first.
function activeReviews(reviews) {
  return reviews.filter((r) => r.state === "CHANGES_REQUESTED" && isOurs(r));
}

// The dates a page may carry without needing a (new) suggestion: today, and
// every date any of our reviews on the pull request ever suggested, active or
// dismissed. Once the author has applied a suggestion, keeping the PR's date
// current is up to the maintainers, so it is never suggested again.
function acceptedDates(reviews, today) {
  const accepted = new Set([today]);
  for (const r of reviews) {
    const match = isOurs(r) && r.body.match(DATE_MARKER_PATTERN);
    if (match) accepted.add(match[1]);
  }
  return accepted;
}

function reviewBody(today) {
  return [
    MARKER,
    dateMarker(today),
    "## Update `date-published`",
    "",
    "A maintainer approved this pull request, but the `date-published` update could not be pushed to its " +
      "branch. That happens when the branch belongs to an organization account, or when " +
      '"Allow edits by maintainers" is turned off.',
    "",
    `Please set \`date-published\` to **${today}** (today, in UTC) by committing the suggestion below. ` +
      "It is refreshed just after midnight UTC every day until it is applied, so it always carries the " +
      "current date.",
  ].join("\n");
}

// Reads a file at the pull request's head commit, or null when it is missing.
async function readHeadFile({ github, pr, path }) {
  const source = pr.head.repo || pr.base.repo;
  try {
    const { data } = await github.rest.repos.getContent({
      owner: source.owner.login,
      repo: source.name,
      path,
      ref: pr.head.sha,
    });
    return Buffer.from(data.content, data.encoding || "base64").toString("utf8");
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

// The date-published line of each device page `pr` adds, read at its head
// commit. Pages without one are skipped with a warning.
async function readNewPages({ github, context, core, pr, today }) {
  const { owner, repo } = context.repo;
  const files = await github.paginate(github.rest.pulls.listFiles, {
    owner,
    repo,
    pull_number: pr.number,
    per_page: 100,
  });
  const pages = [];
  for (const path of newDevicePages(files)) {
    const text = await readHeadFile({ github, pr, path });
    const found = text === null ? null : findDatePublished(text, today);
    if (!found) {
      core.warning(`No date-published field in ${path} at ${pr.head.sha}`);
      continue;
    }
    pages.push({ path, text, found });
  }
  return pages;
}

// Brings our suggestion review on `pr` in line with its pages at the head
// commit: dismisses it when every new page is on `today` or on a date we
// already suggested, leaves an up-to-date one alone, and otherwise replaces
// it with a fresh review.
async function syncReview({ github, context, core, pr, today, reviews }) {
  const { owner, repo } = context.repo;
  const common = { owner, repo, pull_number: pr.number };
  const allReviews =
    reviews ||
    (await github.paginate(github.rest.pulls.listReviews, { ...common, per_page: 100 }));
  const active = activeReviews(allReviews);
  const accepted = acceptedDates(allReviews, today);

  const comments = [];
  for (const { path, found } of await readNewPages({ github, context, core, pr, today })) {
    if (accepted.has(found.value)) continue;
    comments.push({
      path,
      line: found.line,
      side: "RIGHT",
      body: `\`\`\`suggestion\n${found.replacement}\n\`\`\``,
    });
  }

  const dismiss = async (reviewsToDismiss, message) => {
    for (const r of reviewsToDismiss) {
      await github.rest.pulls.dismissReview({ ...common, review_id: r.id, message });
    }
  };

  if (comments.length === 0) {
    await dismiss(active, "date-published was updated.");
    if (active.length) core.info(`Dismissed the date-published review on PR #${pr.number}.`);
    return "dismissed";
  }

  const current = active.find(
    (r) => r.commit_id === pr.head.sha && r.body.includes(dateMarker(today))
  );
  if (current) {
    await dismiss(
      active.filter((r) => r !== current),
      "Superseded by a newer date-published suggestion."
    );
    core.info(`PR #${pr.number} already has a date-published suggestion for ${today}.`);
    return "unchanged";
  }

  // Post the replacement first, so a failure here leaves the old review
  // active for the next daily pass to retry.
  await github.rest.pulls.createReview({
    ...common,
    commit_id: pr.head.sha,
    event: "REQUEST_CHANGES",
    body: reviewBody(today),
    comments,
  });
  await dismiss(active, "Superseded by a newer date-published suggestion.");
  core.info(`Suggested date-published ${today} on PR #${pr.number}.`);
  return "posted";
}

// Commits today's date to every new page of `pr` that isn't on it, straight
// onto the approved commit through the API, so the pull request's code is
// never checked out. Returns the paths it changed (empty when none needed it).
// Throws when the push is refused, including when the branch moved on.
async function commitDateUpdate({ github, context, core, pr, today }) {
  const additions = [];
  for (const { path, text } of await readNewPages({ github, context, core, pr, today })) {
    const updated = rewriteDatePublished(text, today);
    if (updated === null) continue;
    additions.push({ path, contents: Buffer.from(updated, "utf8").toString("base64") });
  }
  if (additions.length === 0) return [];
  const result = await github.graphql(
    `mutation($input: CreateCommitOnBranchInput!) {
      createCommitOnBranch(input: $input) {
        commit { url oid }
      }
    }`,
    {
      input: {
        branch: {
          repositoryNameWithOwner: pr.head.repo.full_name,
          branchName: pr.head.ref,
        },
        message: { headline: "Update date-published to date of approval" },
        // Optimistic lock: fails rather than rewrite a commit nobody approved.
        expectedHeadOid: pr.head.sha,
        fileChanges: { additions },
      },
    }
  );
  const commit = result.createCommitOnBranch.commit;
  core.info(`Created verified commit ${commit.oid}: ${commit.url}`);
  return additions.map((a) => a.path);
}

// Runs once a maintainer has approved `headSha` of a pull request. Pushes the
// approval day's date when the branch accepts it, dismissing any earlier
// suggestion review; otherwise falls back to syncReview, which suggests the
// date in a review (or dismisses ours when nothing needs changing).
async function updateOnApproval({ github, context, core, pullNumber, headSha, today = utcToday() }) {
  const { owner, repo } = context.repo;
  // The pull request, or null once its head has moved past the approved commit.
  const approvedPr = async () => {
    const { data } = await github.rest.pulls.get({ owner, repo, pull_number: pullNumber });
    if (data.head.sha === headSha) return data;
    core.info(`PR #${pullNumber} moved past the approved commit; nothing to do.`);
    return null;
  };
  const pr = await approvedPr();
  if (!pr) return "moved";
  let pushed = [];
  try {
    pushed = pr.head.repo ? await commitDateUpdate({ github, context, core, pr, today }) : [];
  } catch (err) {
    core.warning(
      `Could not push the date-published update to PR #${pullNumber} (${err.message}); ` +
        "suggesting it in a review."
    );
  }
  if (pushed.length === 0) {
    // A push during the attempt makes expectedHeadOid refuse the commit. Don't
    // then suggest against the old head: that push's own run may already have
    // finished, which would leave the stale review blocking the PR.
    const current = await approvedPr();
    if (!current) return "moved";
    return syncReview({ github, context, core, pr: current, today });
  }
  const reviews = await github.paginate(github.rest.pulls.listReviews, {
    owner,
    repo,
    pull_number: pullNumber,
    per_page: 100,
  });
  for (const r of activeReviews(reviews)) {
    await github.rest.pulls.dismissReview({
      owner,
      repo,
      pull_number: pullNumber,
      review_id: r.id,
      message: "date-published was updated on the branch.",
    });
  }
  return "pushed";
}

// Runs after every push to a pull request. Once the suggestion has been
// applied (every new page is on a date one of our reviews suggested, or on
// today), the review is dismissed so it no longer blocks the PR. A push
// that leaves the date stale changes nothing; the daily pass refreshes it.
async function dismissIfApplied({ github, context, core, pr, today = utcToday() }) {
  const { owner, repo } = context.repo;
  const reviews = await github.paginate(github.rest.pulls.listReviews, {
    owner,
    repo,
    pull_number: pr.number,
    per_page: 100,
  });
  const active = activeReviews(reviews);
  if (active.length === 0) return "none";
  const accepted = acceptedDates(reviews, today);
  const pages = await readNewPages({ github, context, core, pr, today });
  if (pages.length === 0 || pages.some(({ found }) => !accepted.has(found.value))) {
    core.info(`PR #${pr.number} still needs its date-published suggestion.`);
    return "pending";
  }
  for (const r of active) {
    await github.rest.pulls.dismissReview({
      owner,
      repo,
      pull_number: pr.number,
      review_id: r.id,
      message: "date-published was updated.",
    });
  }
  core.info(`Dismissed the date-published review on PR #${pr.number}.`);
  return "dismissed";
}

// The daily pass: refreshes every open pull request that has an active
// suggestion review.
async function refreshSuggestions({ github, context, core, today = utcToday() }) {
  const { owner, repo } = context.repo;
  const pulls = await github.paginate(github.rest.pulls.list, {
    owner,
    repo,
    state: "open",
    per_page: 100,
  });
  for (const pr of pulls) {
    const reviews = await github.paginate(github.rest.pulls.listReviews, {
      owner,
      repo,
      pull_number: pr.number,
      per_page: 100,
    });
    if (activeReviews(reviews).length === 0) continue;
    await syncReview({ github, context, core, pr, today, reviews });
  }
}

module.exports = {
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
};
