// Classifies a Dependabot pull request as a patch, minor or major bump from
// the `update-type` Dependabot writes into its head commit message, the same
// metadata dependabot/fetch-metadata reads, so the auto-merge workflow needs
// no third-party action to decide. Reads the JSON of
// GET /repos/{owner}/{repo}/commits/{sha} on stdin. The commit must be
// authored by dependabot[bot] and committed and signed by GitHub (web-flow),
// with a verified signature, so a message written by anyone else is never
// trusted. The largest level across all updated dependencies wins.
//
// Prints `patch`, `minor`, `major` or `unknown` (the commit isn't a verified
// Dependabot commit, has no metadata block, or a dependency has no
// recognised update-type).
//
// Dependency-free CommonJS on purpose: the workflow fetches this single file
// from the default branch and runs it with a bare `node`, reading the commit
// JSON on stdin. Only Node built-ins may be required here.
// Exported as a function so it can be unit-tested without a runner.

const UNKNOWN = "unknown";
const LEVELS = ["patch", "minor", "major"];
const PREFIX = "version-update:semver-";

function updateType(commitJson) {
  let commit;
  try {
    commit = JSON.parse(commitJson);
  } catch {
    return UNKNOWN;
  }
  const message = commit?.commit?.message;
  if (
    commit?.author?.login !== "dependabot[bot]" ||
    // The signature belongs to the committer, so the verified committer must be
    // GitHub itself (web-flow), which signs the commits Dependabot pushes.
    commit?.committer?.login !== "web-flow" ||
    commit?.commit?.verification?.verified !== true ||
    typeof message !== "string"
  ) {
    return UNKNOWN;
  }

  // The metadata block is the last `---` line, through to the closing `...`.
  const lines = message.split(/\r?\n/);
  const start = lines.lastIndexOf("---");
  const end = lines.indexOf("...", start + 1);
  if (start < 0 || end < 0 || !lines.slice(start + 1, end).includes("updated-dependencies:")) {
    return UNKNOWN;
  }

  // Each `- dependency-name:` entry needs its own known update-type.
  const types = [];
  for (const line of lines.slice(start + 1, end)) {
    if (/^- dependency-name:/.test(line)) {
      types.push(undefined);
    } else if (types.length) {
      const match = /^\s+update-type:\s*(\S+)\s*$/.exec(line);
      if (match) types[types.length - 1] = match[1];
    }
  }
  const levels = types.map((t) => LEVELS.indexOf(t?.startsWith(PREFIX) ? t.slice(PREFIX.length) : ""));
  if (!levels.length || levels.includes(-1)) return UNKNOWN;
  return LEVELS[Math.max(...levels)];
}

module.exports = { updateType, UNKNOWN };

if (require.main === module) {
  const chunks = [];
  process.stdin.on("data", (chunk) => chunks.push(chunk));
  process.stdin.on("end", () => {
    console.log(updateType(Buffer.concat(chunks).toString("utf8")));
  });
}
