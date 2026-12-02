// Classifies a Dependabot pull request as a patch, minor or major bump by
// reading its unified diff, so the auto-merge workflow needs no third-party
// action to decide. Every removed line is paired with the added line that
// replaced it, and the largest version jump across all pairs wins.
//
// Prints `patch`, `minor`, `major` or `unknown` (the diff can't be read as
// plain version bumps, e.g. uneven change blocks or no version in the change).
//
// Dependency-free CommonJS on purpose: the workflow fetches this single file
// from the default branch and runs it with a bare `node`, reading the diff on
// stdin. Only Node built-ins may be required here.
// Exported as a function so it can be unit-tested without a runner.

const UNKNOWN = "unknown";
const LEVELS = ["patch", "minor", "major"];
const VERSION_RE = /\d+(?:\.\d+)+/g;
// Python's str.splitlines() separators, so the port behaves the same.
const LINE_BREAK_RE = new RegExp("\\r\\n|[\\n\\r\\v\\f\\x1c-\\x1e\\x85\\u2028\\u2029]");

function splitLines(text) {
  const lines = text.split(LINE_BREAK_RE);
  // A trailing line break does not start another line.
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

// Returns each removed line with the added line that replaced it. Throws on a
// block with a different number of removed and added lines.
function changedPairs(diff) {
  const pairs = [];
  let removed = [];
  let added = [];
  let inHeader = false;
  for (const line of [...splitLines(diff), ""]) {
    if (line.startsWith("diff ")) inHeader = true;
    else if (line.startsWith("@@")) inHeader = false;
    if (inHeader || line.startsWith("\\")) continue;
    if (line.startsWith("-")) {
      removed.push(line.slice(1));
    } else if (line.startsWith("+")) {
      added.push(line.slice(1));
    } else {
      if (removed.length !== added.length) throw new Error("unpaired change block");
      removed.forEach((r, i) => pairs.push([r, added[i]]));
      removed = [];
      added = [];
    }
  }
  return pairs;
}

// Index into LEVELS of the jump from `oldVersion` to `newVersion`, or -1 if equal.
function jump(oldVersion, newVersion) {
  const o = oldVersion.split(".").map(Number);
  const n = newVersion.split(".").map(Number);
  const width = Math.max(o.length, n.length);
  for (let i = 0; i < width; i++) {
    const a = o[i] ?? 0;
    const b = n[i] ?? 0;
    if (a !== b) return Math.max(LEVELS.length - 1 - i, 0);
  }
  return -1;
}

function updateType(diff) {
  let level = -1;
  let pairs;
  try {
    pairs = changedPairs(diff);
  } catch {
    return UNKNOWN;
  }
  for (const [removed, added] of pairs) {
    const oldVersions = removed.match(VERSION_RE) ?? [];
    const newVersions = added.match(VERSION_RE) ?? [];
    if (oldVersions.length !== newVersions.length) return UNKNOWN;
    oldVersions.forEach((o, i) => {
      level = Math.max(level, jump(o, newVersions[i]));
    });
  }
  return level >= 0 ? LEVELS[level] : UNKNOWN;
}

module.exports = { updateType, UNKNOWN };

if (require.main === module) {
  const chunks = [];
  process.stdin.on("data", (chunk) => chunks.push(chunk));
  process.stdin.on("end", () => {
    console.log(updateType(Buffer.concat(chunks).toString("utf8")));
  });
}
