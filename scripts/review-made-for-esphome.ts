#!/usr/bin/env tsx
/**
 * Automated, deterministic Made-for-ESPHome (m4e) PR review.
 *
 * For every `src/docs/devices/<Device>/index.md` this PR adds or modifies
 * whose frontmatter carries `made-for-esphome: true`, this script:
 *
 *   1. Extracts the first ```yaml url=<URL>``` fence (the canonical link to
 *      the manufacturer's upstream config). If there is none, that is the
 *      only finding for the page — nothing to compile.
 *   2. Downloads the whole upstream repo tree at the pinned ref (not just the
 *      one file) so relative `!include`s and sibling packages resolve exactly
 *      as they do upstream.
 *   3. Writes a `secrets.yaml` next to the config containing placeholder
 *      `wifi_ssid` / `wifi_password`. Those placeholders are OURS, not the
 *      manufacturer's: they exist so that a config which (wrongly) references
 *      that pair still expands and compiles, letting us report the whole
 *      checklist instead of one opaque expansion error. A dependency on any
 *      OTHER `!secret` makes expansion fail, which is itself a valid "does
 *      not build without user secrets" finding. Either way, a shipped config
 *      must reference no secrets at all - see check 11.
 *   4. Runs `esphome config <file>` to fully expand packages/includes/removes
 *      and validate the schema, capturing the expanded document.
 *   5. If that succeeds, runs `esphome compile <file>` to prove the config
 *      builds out of the box.
 *   6. Runs the m4e checklist as pure structural checks against the EXPANDED
 *      config (expansion is what resolves the real, as-compiled shape).
 *   7. Verifies the http_request OTA manifest(s) and binaries are reachable
 *      (MFE_OTA_MANIFEST=0 to skip).
 *   8. Verifies `dashboard_import.package_import_url` resolves to a real file
 *      (case-sensitive, as the ESPHome Builder fetches it).
 *   9. Emits a structured markdown report (when there are blocking findings)
 *      for a follow-up `workflow_run` job to post as an esphome[bot] review.
 *
 * SECURITY: compiling a fork PR's linked YAML runs the ESPHome/PlatformIO
 * toolchain on contributor-controlled input (`external_components` can execute
 * arbitrary code at codegen time). This script is therefore designed to run
 * ONLY in the secret-free `pull_request` context with no secrets and minimal
 * permissions. It reads the tree, reaches out to GitHub/PlatformIO over the
 * network, and writes a report artifact — nothing else. The review-posting
 * job runs separately on `workflow_run` and never executes PR code.
 *
 * The checklist source of truth is `.github/made-for-esphome-checklist.md`.
 *
 * Modes:
 *   (default)   review changed m4e pages, write report to MFE_REVIEW_REPORT
 *   --detect    only report whether any changed page is m4e (for CI gating);
 *               writes `run=<bool>`/`count=<n>` to $GITHUB_OUTPUT (or stdout)
 *
 * Environment:
 *   BASE_SHA / HEAD_SHA  git diff range used to find changed device pages
 *   MFE_PAGES            explicit space/comma-separated page paths (bypasses
 *                        git detection — for local runs)
 *   MFE_REVIEW_REPORT    path to write the markdown report to (findings only)
 *   ESPHOME_BIN          esphome executable (default: "esphome")
 *   MFE_PIP              pip used to upgrade ESPHome for a config's
 *                        `esphome: min_version` (default: "pip")
 *   MFE_PYPI_URL         PyPI JSON endpoint for esphome releases (tests)
 *   MFE_COMPILE          "0" to skip the compile step (config + checks only)
 *   MFE_OTA_MANIFEST     "0" to skip the OTA manifest/binary checks
 *   MFE_DASHBOARD_IMPORT_CHECK  "0" to skip the dashboard_import URL check
 *   MFE_WORK_DIR         base dir for downloads (default: a fresh mkdtemp)
 *   CONFIG_TIMEOUT_MS    per-page `esphome config` timeout (default 180000)
 *   COMPILE_TIMEOUT_MS   per-page `esphome compile` timeout (default 1500000)
 *   DEVICES_ROOT         override src/docs/devices location (tests)
 */
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { execFileSync, spawn } from "child_process";
import { createHash } from "crypto";
import { fileURLToPath } from "url";
import matter from "gray-matter";
import * as yaml from "js-yaml";
import {
  parseUpstreamUrl,
  type UpstreamHost,
  type UpstreamRef,
} from "../src/lib/upstream-url.ts";
import { ESPHOME_SCHEMA } from "../src/lib/esphome-yaml-schema.ts";

// ---------------------------------------------------------------------------
// Shared conventions (kept in step with scripts/validate-yaml-configs.ts and
// src/lib/upstream-url.ts, the shared URL grammar module)
// ---------------------------------------------------------------------------

// Placeholder values this script injects into a `secrets.yaml` of its own so
// `esphome config` / `esphome compile` can run against the manufacturer's
// config at all. This is NOT an allowlist: a shipped config that references
// `!secret wifi_ssid` / `!secret wifi_password` still fails the "no secrets in
// the configuration" checklist item. The placeholders only keep the compile
// step meaningful, so that failure is reported alongside the rest of the
// checklist rather than replacing it. Any config referencing a secret we do
// not define fails `esphome config`, surfaced as a "depends on user secrets"
// finding instead.
const PLACEHOLDER_SECRETS: Record<string, string> = {
  wifi_ssid: "placeholder_ssid",
  wifi_password: "placeholder_password",
};

// Body of the `secrets.yaml` we drop next to the manufacturer's config.
function placeholderSecretsYaml(): string {
  return (
    Object.entries(PLACEHOLDER_SECRETS)
      .map(([k, v]) => `${k}: "${v}"`)
      .join("\n") + "\n"
  );
}

const CHECKLIST_URL =
  "https://github.com/esphome/esphome-devices/blob/main/.github/made-for-esphome-checklist.md";

// ---------------------------------------------------------------------------
// Improv-over-BLE key migration (two-phase)
// ---------------------------------------------------------------------------
// The `esp32_improv` component was renamed to `improv_ble` in ESPHome
// 2026.10.0 (esphome/esphome#19264). Nothing about the schema changed: the old
// key is kept as an alias that ESPHome rewrites internally while warning, and
// that alias is removed in 2027.4.0.
//
//   Phase 1 (now): both keys pass, the legacy one with a deprecation nudge.
//   Phase 2 (when 2027.4.0 nears): set LEGACY_IMPROV_BLE_KEY_ALLOWED to false
//     and a config that only has the legacy key FAILS, telling the
//     manufacturer to rename it. That flag is the entire switch - no other
//     line in this repo needs to change.
const IMPROV_BLE_KEY: string = "improv_ble";
const LEGACY_IMPROV_BLE_KEY: string = "esp32_improv";
const LEGACY_IMPROV_BLE_KEY_ALLOWED: boolean = true;
// ESPHome version that drops the legacy alias, quoted in the review detail.
const LEGACY_IMPROV_BLE_REMOVAL_VERSION: string = "2027.4.0";

// Made for ESPHome requires an `id:` on every component — not just named
// entities, but buses and hubs too (uart, i2c, spi, canbus, modbus, …). We
// therefore check EVERY top-level list domain rather than a curated entity
// allowlist. A handful of top-level list domains are platform/automation lists
// whose entries legitimately carry no id; those are exempted here. (Confirmed
// against known-good configs: e.g. the NeatoFx `ota:` platforms and `interval:`
// automations carry no ids, while its `canbus:` bus does.)
const NON_ID_LIST_DOMAINS = new Set([
  "ota", // list of OTA platforms (`- platform: esphome`, …) — no id
  "interval", // anonymous time automations — no id
  "external_components", // source specs (`- source: github://…`) — no id
  "packages", // mapping in practice, but guard anyway
]);

// Truthy `made-for-esphome` covers the YAML boolean and the rare string form.
function isMadeForEsphome(content: string): boolean {
  let data: Record<string, unknown>;
  try {
    data = matter(content).data as Record<string, unknown>;
  } catch {
    return false;
  }
  const v = data["made-for-esphome"];
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return /^true$/i.test(v.trim());
  return false;
}

function pageTitle(content: string): string | null {
  try {
    const t = (matter(content).data as Record<string, unknown>)["title"];
    return typeof t === "string" ? t : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// YAML fence extraction (mirrors validate-yaml-configs.ts:findYamlFences)
// ---------------------------------------------------------------------------

interface YamlFence {
  fileAttr: string | null;
  urlAttr: string | null;
  inline: boolean;
  lineNumber: number;
}

function findYamlFences(md: string): YamlFence[] {
  const lines = md.split(/\r?\n/);
  const fences: YamlFence[] = [];
  let inFence: { char: string; len: number } | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (inFence) {
      const closeRe = new RegExp(
        `^\\s*${inFence.char === "`" ? "`" : "~"}{${inFence.len},}\\s*$`
      );
      if (closeRe.test(line)) inFence = null;
      continue;
    }
    const m = line.match(/^(\s*)(`{3,}|~{3,})\s*([A-Za-z0-9_+\-]+)?\s*(.*)$/);
    if (!m || !m[2]) continue;
    const fenceChar = m[2][0];
    const fenceLen = m[2].length;
    const lang = (m[3] ?? "").toLowerCase();
    const meta = m[4] ?? "";
    inFence = { char: fenceChar, len: fenceLen };
    if (lang !== "yaml" && lang !== "yml") continue;
    const fileMatch = meta.match(
      /(^|\s)file=(?:"([^"]+)"|'([^']+)'|([^\s"']+))/
    );
    const fileAttr = fileMatch
      ? fileMatch[2] ?? fileMatch[3] ?? fileMatch[4] ?? ""
      : null;
    const urlMatch = meta.match(/(^|\s)url=(?:"([^"]+)"|'([^']+)'|([^\s"']+))/);
    const urlAttr = urlMatch
      ? urlMatch[2] ?? urlMatch[3] ?? urlMatch[4] ?? ""
      : null;
    const inline = /(^|\s)inline(?=\s|$)/.test(meta);
    fences.push({ fileAttr, urlAttr, inline, lineNumber: i + 1 });
  }
  return fences;
}

// ---------------------------------------------------------------------------
// Findings & per-page results
// ---------------------------------------------------------------------------

type CheckStatus = "OK" | "MISSING" | "NEEDS-HUMAN-CHECK" | "FAIL" | "N/A";

interface CheckResult {
  item: string;
  status: CheckStatus;
  detail: string;
}

type CompileOutcome = "PASS" | "FAIL" | "INCONCLUSIVE" | "SKIPPED";

interface PageResult {
  page: string; // repo-relative markdown path
  url: string | null; // upstream url= (null when fence missing)
  fenceMissing: boolean;
  fatalError: string | null; // repo/url/download problem — no compile possible
  configOk: boolean | null; // null when not attempted
  configInconclusive: boolean; // config could not run (network/toolchain) — non-blocking
  configError: string | null; // trimmed `esphome config` error
  compile: CompileOutcome;
  compileLog: string | null; // trimmed tail on FAIL
  checks: CheckResult[];
}

// A page needs a blocking review when it has a hard failure: a missing/broken
// fence, an unreachable repo, a config that will not expand, a failed compile,
// or any MISSING/FAIL checklist item. NEEDS-HUMAN-CHECK notes and an
// INCONCLUSIVE (timed-out) compile are informational and do not block on their
// own — they ride along in the report only when something else already blocks.
function pageBlocks(r: PageResult): boolean {
  if (r.fenceMissing || r.fatalError) return true;
  if (r.configOk === false) return true;
  if (r.compile === "FAIL") return true;
  return r.checks.some((c) => c.status === "MISSING" || c.status === "FAIL");
}

// ---------------------------------------------------------------------------
// Changed-page detection
// ---------------------------------------------------------------------------

// Device index.md files this PR adds/modifies/renames between BASE_SHA and
// HEAD_SHA. Returns null when the env vars are absent (local runs / push).
function findChangedDevicePages(devicesRoot: string): Set<string> | null {
  const base = process.env.BASE_SHA;
  const head = process.env.HEAD_SHA;
  if (!base || !head) return null;
  // Derive the git pathspec from devicesRoot so a DEVICES_ROOT override stays
  // consistent with the filter below.
  const relRoot = path.relative(process.cwd(), devicesRoot) || ".";
  let out: string;
  try {
    out = execFileSync(
      "git",
      ["diff", "--name-status", "-z", `${base}..${head}`, "--", relRoot],
      { encoding: "utf8" }
    );
  } catch (err) {
    console.error(`git diff failed: ${(err as Error).message}`);
    process.exit(1);
  }
  const changed = new Set<string>();
  const tokens = out.split("\0");
  let i = 0;
  while (i < tokens.length) {
    const status = tokens[i];
    if (!status) {
      i++;
      continue;
    }
    const code = status[0];
    let candidatePath: string | null = null;
    if (code === "R" || code === "C") {
      candidatePath = tokens[i + 2];
      i += 3;
    } else {
      const p = tokens[i + 1];
      i += 2;
      if (code === "A" || code === "M" || code === "T") candidatePath = p;
    }
    if (!candidatePath) continue;
    const abs = path.resolve(process.cwd(), candidatePath);
    if (!abs.startsWith(devicesRoot + path.sep)) continue;
    // Only depth-1 device pages: <devicesRoot>/<dir>/index.(md|mdx).
    if (!/^[^/\\]+[/\\]index\.(?:md|mdx)$/i.test(path.relative(devicesRoot, abs))) {
      continue;
    }
    changed.add(abs);
  }
  return changed;
}

// Resolve the list of in-scope m4e page absolute paths. Prefers an explicit
// MFE_PAGES list (local testing); otherwise diffs the PR and keeps pages whose
// head content is made-for-esphome.
function resolveScopePages(devicesRoot: string): string[] {
  const explicit = process.env.MFE_PAGES;
  if (explicit) {
    return explicit
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((p) => path.resolve(process.cwd(), p));
  }
  const changed = findChangedDevicePages(devicesRoot);
  if (changed === null) return [];
  const scope: string[] = [];
  for (const abs of changed) {
    if (!fs.existsSync(abs)) continue; // deleted at head
    const content = fs.readFileSync(abs, "utf8");
    if (isMadeForEsphome(content)) scope.push(abs);
  }
  return scope.sort();
}

// ---------------------------------------------------------------------------
// Upstream download
// ---------------------------------------------------------------------------

const MAX_TARBALL_BYTES = 300 * 1024 * 1024; // guard against abuse

// URL-encode a `/`-joined value (an `owner` namespace or a `ref` branch
// name) piece by piece so a literal `/` in it (a nested GitLab namespace, a
// branch like `feature/foo`) survives in the URL rather than being escaped
// to `%2F` or left to collide with the URL's own path separators.
function encodeUrlPath(value: string): string {
  return value.split("/").map(encodeURIComponent).join("/");
}

// The repo archive URL for the ref, on whichever host it lives. GitLab's
// `/-/archive/<ref>.tar.gz` short form (without the trailing
// `<repo>-<ref>.tar.gz` filename segment the web UI links to) is served
// directly as a tarball; verified against gitlab.com.
function archiveUrl(ref: UpstreamRef): string {
  const owner = encodeUrlPath(ref.owner);
  const repo = encodeURIComponent(ref.repo);
  const refPart = encodeUrlPath(ref.ref);
  if (ref.host === "codeberg.org") {
    return `https://codeberg.org/${owner}/${repo}/archive/${refPart}.tar.gz`;
  }
  if (ref.host === "gitlab.com") {
    return `https://gitlab.com/${owner}/${repo}/-/archive/${refPart}.tar.gz`;
  }
  return `https://codeload.github.com/${owner}/${repo}/tar.gz/${refPart}`;
}

// Download and extract the repo tarball at `ref`, returning the extracted root
// directory. Throws with a human-readable message on any failure.
async function downloadRepo(
  ref: UpstreamRef,
  workDir: string
): Promise<string> {
  const url = archiveUrl(ref);
  const tarPath = path.join(workDir, "repo.tar.gz");
  log(`  downloading ${ref.owner}/${ref.repo}@${ref.ref}`);

  let res: Response;
  try {
    res = await fetch(url, { redirect: "follow" });
  } catch (err) {
    throw new Error(`network error fetching ${url}: ${describeFetchError(err)}`);
  }
  if (!res.ok) {
    throw new Error(
      `could not download ${ref.owner}/${ref.repo}@${ref.ref} (HTTP ${res.status}) — ` +
        `is the repository public and the ref valid?`
    );
  }
  const declared = Number(res.headers.get("content-length") ?? "0");
  if (declared > MAX_TARBALL_BYTES) {
    throw new Error(
      `repository archive is ${(declared / 1e6).toFixed(0)} MB — too large to review automatically`
    );
  }
  if (!res.body) throw new Error("empty response body from archive download");

  const out = fs.createWriteStream(tarPath);
  let received = 0;
  try {
    // res.body is a web ReadableStream; async-iterable on Node 18+.
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      received += chunk.length;
      if (received > MAX_TARBALL_BYTES) {
        out.destroy();
        throw new Error("repository archive exceeded the size limit mid-download");
      }
      if (!out.write(chunk)) {
        await new Promise<void>((resolve) => out.once("drain", () => resolve()));
      }
    }
  } finally {
    await new Promise<void>((resolve) => out.end(() => resolve()));
  }

  log(`  downloaded ${(received / 1e6).toFixed(1)} MB, extracting`);
  const extractDir = path.join(workDir, "extracted");
  fs.mkdirSync(extractDir, { recursive: true });
  try {
    execFileSync("tar", ["xzf", tarPath, "-C", extractDir], {
      encoding: "utf8",
    });
  } catch (err) {
    throw new Error(`failed to extract archive: ${(err as Error).message}`);
  }
  fs.rmSync(tarPath, { force: true });

  // Every supported host's archive (codeload for GitHub, Codeberg, GitLab)
  // contains a single top-level directory.
  const tops = fs
    .readdirSync(extractDir, { withFileTypes: true })
    .filter((e) => e.isDirectory());
  if (tops.length !== 1) {
    throw new Error(
      `unexpected archive layout (${tops.length} top-level entries)`
    );
  }
  return path.join(extractDir, tops[0].name);
}

// ---------------------------------------------------------------------------
// esphome invocation
// ---------------------------------------------------------------------------

interface ExecResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

const RUN_START = Date.now();

// Elapsed-time prefix (mm:ss) so a live CI log shows where the time goes.
function stamp(): string {
  const secs = Math.floor((Date.now() - RUN_START) / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  return `[${mm}:${ss}]`;
}

function log(message: string): void {
  console.log(`${stamp()} ${message}`);
}

interface SpawnOptions {
  cwd?: string;
  timeoutMs: number;
  // Echo the child's output line by line as it arrives.
  stream: boolean;
  // Label for the periodic "still running" heartbeat, shown while the child is
  // silent (a long compile step can go minutes without printing).
  label: string;
  // Most characters of stdout and of stderr to keep in memory.
  captureLimit: number;
  // On reaching `captureLimit`: true drops the oldest output and keeps the
  // tail (diagnostics only need the last lines); false kills the child and
  // fails, because the caller needs the output whole (expanded config).
  keepTail: boolean;
  // Overrides for tests.
  heartbeatMs?: number;
  graceMs?: number;
  maxLineChars?: number;
}

const HEARTBEAT_MS = 60000;
// How long after SIGTERM before the child's whole process group is SIGKILLed
// and the run is settled even if a descendant still holds the output pipes.
const KILL_GRACE_MS = 5000;
// Longest unterminated line held back while streaming; beyond this it is
// echoed as-is so newline-free output cannot grow the buffer without bound.
const MAX_LINE_CHARS = 64 * 1024;
const CONFIG_CAPTURE_LIMIT = 64 * 1024 * 1024;
const TAIL_CAPTURE_LIMIT = 1024 * 1024;

function killGroup(pid: number, signal: NodeJS.Signals): void {
  try {
    process.kill(-pid, signal);
  } catch {
    // The group is already gone.
  }
}

// Run a command to completion, capturing its output and (optionally) echoing it
// live so the CI step log shows progress instead of staying empty until exit.
function runStreaming(
  bin: string,
  args: string[],
  opts: SpawnOptions
): Promise<ExecResult> {
  return new Promise<ExecResult>((resolve) => {
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let overflowed = false;
    let terminating = false;
    let settled = false;
    let lastOutput = Date.now();
    let graceTimer: NodeJS.Timeout | undefined;
    const started = Date.now();

    // Own process group, so a timeout can take down the whole tree (compiler
    // and toolchain subprocesses), not just the direct child.
    const child = spawn(bin, args, {
      cwd: opts.cwd,
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
    });

    // Idempotent: a timeout after an overflow (or the reverse) must not arm a
    // second grace timer.
    const terminate = (): void => {
      if (terminating || child.pid === undefined) return;
      terminating = true;
      killGroup(child.pid, "SIGTERM");
      // `close` waits for every holder of the output pipes, so a descendant
      // that survives SIGTERM must not be allowed to stall the review.
      graceTimer = setTimeout(() => {
        child.stdout.destroy();
        child.stderr.destroy();
        finish(false, "");
      }, opts.graceMs ?? KILL_GRACE_MS);
    };

    const finish = (ok: boolean, extraErr: string): void => {
      if (settled) return;
      settled = true;
      clearTimeout(killTimer);
      clearTimeout(graceTimer);
      clearInterval(heartbeat);
      // An aborted run may leave descendants that ignored SIGTERM (the direct
      // child exiting can settle it before the grace period): sweep the group.
      if (terminating && child.pid !== undefined) killGroup(child.pid, "SIGKILL");
      flush();
      resolve({
        ok: ok && !timedOut && !overflowed,
        stdout,
        stderr:
          stderr +
          extraErr +
          (overflowed ? `output exceeded ${opts.captureLimit} characters` : ""),
        timedOut,
      });
    };

    // Echo complete lines only; keep the partial tail until more arrives.
    const pending: Record<"out" | "err", string> = { out: "", err: "" };
    const echo = (which: "out" | "err", chunk: string): void => {
      lastOutput = Date.now();
      if (!opts.stream) return;
      pending[which] += chunk;
      // Carriage returns end a line too, so progress bars that redraw in
      // place do not pile up into one ever-growing "line".
      const lines = pending[which].split(/\r\n|\r|\n/);
      pending[which] = lines.pop() ?? "";
      for (const line of lines) {
        if (line.length > 0) console.log(`    | ${line}`);
      }
      if (pending[which].length > (opts.maxLineChars ?? MAX_LINE_CHARS)) {
        console.log(`    | ${pending[which]}`);
        pending[which] = "";
      }
    };
    const flush = (): void => {
      if (!opts.stream) return;
      for (const which of ["out", "err"] as const) {
        if (pending[which].length > 0) console.log(`    | ${pending[which]}`);
        pending[which] = "";
      }
    };

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    // Append to a captured stream, honouring the capture limit. Returns false
    // when the limit was hit in fail mode.
    const capture = (current: string, chunk: string): string | null => {
      const next = current + chunk;
      if (next.length <= opts.captureLimit) return next;
      return opts.keepTail ? next.slice(next.length - opts.captureLimit) : null;
    };
    const onData = (which: "out" | "err", d: string): void => {
      if (overflowed) return;
      const next = capture(which === "out" ? stdout : stderr, d);
      if (next === null) {
        overflowed = true;
        terminate();
        return;
      }
      if (which === "out") stdout = next;
      else stderr = next;
      echo(which, d);
    };
    child.stdout.on("data", (d: string) => onData("out", d));
    child.stderr.on("data", (d: string) => onData("err", d));

    const killTimer = setTimeout(() => {
      timedOut = true;
      terminate();
    }, opts.timeoutMs);
    const beatMs = opts.heartbeatMs ?? HEARTBEAT_MS;
    const heartbeat = setInterval(() => {
      if (Date.now() - lastOutput >= beatMs) {
        const secs = Math.round((Date.now() - started) / 1000);
        log(`  ${opts.label} still running (${secs}s, no new output)`);
        lastOutput = Date.now();
      }
    }, beatMs);

    child.on("error", (err) => finish(false, err.message));
    child.on("close", (code) => finish(code === 0, ""));
  });
}

// The name comes from the reviewed repo. "./" keeps one that starts with "-"
// from being read as an esphome option.
function configArg(configFile: string): string {
  return path.isAbsolute(configFile) ? configFile : `./${configFile}`;
}

async function runEsphome(
  bin: string,
  subcommand: "config" | "compile",
  configFile: string,
  cwd: string,
  timeoutMs: number
): Promise<ExecResult> {
  log(`  running \`esphome ${subcommand} ${configFile}\` (timeout ${Math.round(timeoutMs / 1000)}s)`);
  const started = Date.now();
  const res = await runStreaming(bin, [subcommand, configArg(configFile)], {
    cwd,
    timeoutMs,
    // `config` stdout is the whole expanded YAML; only `compile` is worth
    // watching live. Config problems are printed in the report anyway.
    stream: subcommand === "compile",
    label: `esphome ${subcommand}`,
    captureLimit: subcommand === "compile" ? TAIL_CAPTURE_LIMIT : CONFIG_CAPTURE_LIMIT,
    keepTail: subcommand === "compile",
  });
  const secs = ((Date.now() - started) / 1000).toFixed(1);
  const outcome = res.ok ? "ok" : res.timedOut ? "TIMED OUT" : "FAILED";
  log(`  \`esphome ${subcommand}\` ${outcome} in ${secs}s`);
  return res;
}

// `esphome config` redacts secret/password values by wrapping them in SGR
// "conceal" escapes (ESC[8m…ESC[28m) and colourises other output. When stdout
// is not a TTY (as in CI, and when we capture the pipe) esphome writes those
// sequences as the LITERAL four-character text `\033[…m` rather than real
// escape bytes — so an empty concealed password comes through as the string
// "\033[8m\033[28m". Strip both the real-byte and literal-text forms before
// parsing so such a password reads as "" and other concealed scalars read as
// their plain text.
function stripAnsi(text: string): string {
  return (
    text
      // eslint-disable-next-line no-control-regex
      .replace(/\x1b\[[0-9;]*[A-Za-z]/g, "")
      .replace(/\\(?:033|x1b|e)\[[0-9;]*[A-Za-z]/g, "")
  );
}

function tail(text: string, lines: number): string {
  const all = text.replace(/\s+$/, "").split(/\r?\n/);
  if (all.length <= lines) return all.join("\n");
  return all.slice(all.length - lines).join("\n");
}

// Classify a failed `esphome config`. Returns a human-readable finding string
// and whether it looks like a network/toolchain problem (inconclusive) rather
// than a genuine config error.
function classifyConfigError(r: ExecResult): {
  message: string;
  network: boolean;
} {
  const blob = `${r.stderr}\n${r.stdout}`;
  const secret = blob.match(/Secret '([^']+)' not defined/);
  if (secret) {
    return {
      message:
        `config depends on \`!secret ${secret[1]}\`, which is not defined. A ` +
        "shipped Made for ESPHome configuration must reference no secrets at " +
        "all, so this will not build out of the box. Provide a sensible " +
        "default in the config instead of requiring the user to define this " +
        "secret.",
      network: false,
    };
  }
  if (/Error reading file secrets\.yaml/.test(blob)) {
    // Should not happen — we always write secrets.yaml. Treat as network/env.
    return { message: "internal: secrets.yaml was not found", network: true };
  }
  if (
    /Failed to clone|Could not clone|unable to access|Connection (timed out|refused)|Temporary failure in name resolution|Network is unreachable|Could not resolve host/i.test(
      blob
    )
  ) {
    return {
      message:
        "could not fetch a remote package/component while expanding the config " +
        "(network or upstream repo problem) — treat this run as inconclusive",
      network: true,
    };
  }
  return { message: tail(blob, 30), network: false };
}

// ---------------------------------------------------------------------------
// Structural checklist checks against the expanded config
// ---------------------------------------------------------------------------

function isObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

// "for ESPHome" suffix is allowed; any other occurrence of "esphome" in a
// project-facing name is not.
function nameViolatesEsphomeRule(name: string): boolean {
  if (!/esphome/i.test(name)) return false;
  const withoutSuffix = name.replace(/\bfor\s+esphome\s*$/i, "");
  return /esphome/i.test(withoutSuffix);
}

interface MissingId {
  domain: string;
  index: number;
  name: string | null;
  platform: string | null;
}

function entryHasId(entry: Record<string, unknown>): boolean {
  return typeof entry.id === "string" && entry.id.trim() !== "";
}

// A container/aggregate platform entry (e.g. `wifi_info`, `sun`) exposes its
// real entities as nested mappings that each carry their own `name:` (and can
// carry their own `id:`); the top-level entry takes no id itself. Detect that
// shape so we don't demand an id where one cannot go: no top-level id, no
// top-level name, but at least one child mapping that has a `name:`.
function isContainerEntry(entry: Record<string, unknown>): boolean {
  if (typeof entry.name === "string") return false;
  for (const value of Object.values(entry)) {
    if (isObject(value) && typeof value.name === "string") return true;
  }
  return false;
}

// Every component in the expanded config must carry an `id:`. Walk every
// top-level list domain (entities, buses, hubs, outputs, …) except the
// known non-id automation/platform domains, and flag each mapping entry
// lacking an id.
function collectMissingIds(cfg: Record<string, unknown>): MissingId[] {
  const missing: MissingId[] = [];
  for (const domain of Object.keys(cfg)) {
    if (NON_ID_LIST_DOMAINS.has(domain)) continue;
    const list = cfg[domain];
    if (!Array.isArray(list)) continue;
    list.forEach((entry, index) => {
      if (!isObject(entry)) return;
      if (entryHasId(entry)) return;
      if (isContainerEntry(entry)) return;
      missing.push({
        domain,
        index,
        name: typeof entry.name === "string" ? entry.name : null,
        platform: typeof entry.platform === "string" ? entry.platform : null,
      });
    });
  }
  return missing;
}

function describeMissingId(m: MissingId): string {
  const plat = m.platform ? ` (${m.platform})` : "";
  const label = m.name ? ` “${m.name}”` : ` #${m.index + 1}`;
  return `\`${m.domain}\`${plat}${label}`;
}

// Walk the expanded tree for password/psk keys carrying a credential. After
// `esphome config`, `!secret` refs survive as `"!secret <name>"` strings. Made
// for ESPHome permits neither form on a password key: a literal is a baked-in
// password, and a `!secret` reference (the `wifi_password` pair included) is
// a credential the user must supply before the config works. Only an empty
// value (e.g. ota `password: ""`) passes.
const PASSWORD_KEY = /^([\w-]*password[\w-]*|psk)$/i;

function collectBakedPasswords(
  node: unknown,
  pathStack: (string | number)[],
  out: string[]
): void {
  if (Array.isArray(node)) {
    node.forEach((item, idx) =>
      collectBakedPasswords(item, [...pathStack, idx], out)
    );
    return;
  }
  if (!isObject(node)) return;
  for (const key of Object.keys(node)) {
    const value = node[key];
    if (PASSWORD_KEY.test(key) && typeof value === "string") {
      const trimmed = value.trim();
      const isSecretRef = /^!secret\s+(\S+)/.exec(trimmed);
      if (trimmed === "") {
        // empty password (e.g. ota `password: ""`) is fine
      } else if (isSecretRef) {
        out.push(
          `\`${[...pathStack, key].join(".")}\` references \`!secret ${isSecretRef[1]}\``
        );
      } else {
        out.push(`\`${[...pathStack, key].join(".")}\` has a baked-in value`);
      }
    }
    collectBakedPasswords(value, [...pathStack, key], out);
  }
}

// Every `!secret` reference that survived expansion, the `wifi_ssid` /
// `wifi_password` pair included. A Made for ESPHome configuration ships with
// no secrets at all: users provision their own Wi-Fi credentials over Improv,
// so anything baked in only leaves dummy values sitting in device storage.
// Secrets belong in the configuration a user ends up with AFTER taking
// control, never in what the manufacturer ships.
//
// Secret names are arbitrary YAML keys, so match all three forms `esphome
// config` can emit: double-quoted, single-quoted, and bare. A bare name runs
// to the first whitespace or YAML flow terminator. Matching only
// `[A-Za-z0-9_]` would truncate a hyphenated name (`ha-key` -> `ha`, merging
// distinct secrets) and miss a double-quoted one entirely, which would make
// this check silently pass.
const SECRET_REF_RE = /!secret\s+(?:"([^"]+)"|'([^']+)'|([^\s,\]}#]+))/g;

function collectSecretRefs(text: string): Set<string> {
  const refs = new Set<string>();
  SECRET_REF_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = SECRET_REF_RE.exec(text)) !== null) {
    refs.add(m[1] ?? m[2] ?? m[3]);
  }
  return refs;
}

function collectManualIps(cfg: Record<string, unknown>): string[] {
  const found: string[] = [];
  for (const key of ["wifi", "ethernet"]) {
    const block = cfg[key];
    if (isObject(block) && block.manual_ip !== undefined && block.manual_ip !== null) {
      found.push(key);
    }
  }
  return found;
}

// Improv-over-BLE provisioning, honouring the two-phase key migration above.
// `legacyAllowed` defaults to the module-level switch; tests pass it
// explicitly to exercise the post-migration behaviour.
function improvBleCheck(
  cfg: Record<string, unknown>,
  hasWifi: boolean,
  legacyAllowed: boolean = LEGACY_IMPROV_BLE_KEY_ALLOWED
): CheckResult {
  const item = `${IMPROV_BLE_KEY} (Wi-Fi provisioning)`;
  if (!hasWifi) {
    return {
      item,
      status: "N/A",
      detail: "no `wifi:` block - Improv-over-BLE not applicable",
    };
  }
  if (cfg[IMPROV_BLE_KEY] !== undefined) {
    return { item, status: "OK", detail: `\`${IMPROV_BLE_KEY}:\` present` };
  }
  if (cfg[LEGACY_IMPROV_BLE_KEY] !== undefined) {
    const rename =
      `rename it to \`${IMPROV_BLE_KEY}:\` (renamed in ESPHome 2026.10.0, ` +
      `the \`${LEGACY_IMPROV_BLE_KEY}:\` alias is removed in ` +
      `${LEGACY_IMPROV_BLE_REMOVAL_VERSION})`;
    return legacyAllowed
      ? {
          item,
          status: "OK",
          detail: `\`${LEGACY_IMPROV_BLE_KEY}:\` present, but deprecated - ${rename}`,
        }
      : {
          item,
          status: "FAIL",
          detail: `config still uses the deprecated \`${LEGACY_IMPROV_BLE_KEY}:\` key - ${rename}`,
        };
  }
  return {
    item,
    status: "MISSING",
    detail:
      `device uses Wi-Fi but has no \`${IMPROV_BLE_KEY}:\` block - ` +
      "users cannot provision Wi-Fi over BLE",
  };
}

// The two facts the OTA rules turn on: whether the config enables the ESPHome
// OTA platform, and whether its firmware is signed
// (`esp32: framework: advanced: signed_ota_verification:`). `ota:` may be a
// list or a single mapping. `incomingOta` is another platform that exposes an
// HTTP firmware-upload endpoint (`web_server`), which rules out the "updated
// over USB only" exception for signed firmware.
interface OtaProfile {
  esphomeOta: boolean;
  signedOta: boolean;
  incomingOta: boolean;
}

function otaProfile(cfg: Record<string, unknown>): OtaProfile {
  const ota = cfg.ota;
  const entries: unknown[] = Array.isArray(ota) ? ota : isObject(ota) ? [ota] : [];
  const esphomeOta = entries.some((e) => isObject(e) && e.platform === "esphome");
  const incomingOta = entries.some((e) => isObject(e) && e.platform === "web_server");
  const esp32 = cfg.esp32;
  const framework = isObject(esp32) && isObject(esp32.framework) ? esp32.framework : null;
  const advanced = framework && isObject(framework.advanced) ? framework.advanced : null;
  const signedOta = advanced !== null && isObject(advanced.signed_ota_verification);
  return { esphomeOta, signedOta, incomingOta };
}

function runChecklist(
  cfg: Record<string, unknown>,
  expandedText: string,
  title: string | null,
  compile: CompileOutcome
): CheckResult[] {
  const checks: CheckResult[] = [];
  const hasWifi = isObject(cfg.wifi) || cfg.wifi === null;

  // 1. ESP32 or supported variant.
  const esp32 = cfg.esp32;
  if (isObject(esp32)) {
    const board = typeof esp32.board === "string" ? esp32.board : "?";
    const variant = typeof esp32.variant === "string" ? esp32.variant : "";
    checks.push({
      item: "ESP32 or supported variant",
      status: "OK",
      detail: variant ? `board: ${board}, variant: ${variant}` : `board: ${board}`,
    });
  } else if (isObject(cfg.esp8266)) {
    checks.push({
      item: "ESP32 or supported variant",
      status: "FAIL",
      detail: "config targets `esp8266:` — not a supported Made for ESPHome platform",
    });
  } else {
    checks.push({
      item: "ESP32 or supported variant",
      status: "MISSING",
      detail: "no `esp32:` block in the expanded config",
    });
  }

  // 2. Valid ESPHome config.
  checks.push({
    item: "Valid ESPHome configuration",
    status: isObject(cfg.esphome) ? "OK" : "MISSING",
    detail: isObject(cfg.esphome)
      ? "`esphome:` block present and the config expands/validates"
      : "no `esphome:` block",
  });

  // 3. Project name does not contain "ESPHome" (except a trailing "for ESPHome").
  const nameCandidates: { label: string; value: string }[] = [];
  if (title) nameCandidates.push({ label: "page title", value: title });
  const esphomeBlock = isObject(cfg.esphome) ? cfg.esphome : {};
  for (const key of ["name", "friendly_name"] as const) {
    const v = esphomeBlock[key];
    if (typeof v === "string") nameCandidates.push({ label: `esphome.${key}`, value: v });
  }
  const project = isObject(esphomeBlock.project) ? esphomeBlock.project : null;
  if (project && typeof project.name === "string") {
    nameCandidates.push({ label: "project.name", value: project.name });
  }
  const nameViolations = nameCandidates.filter((c) =>
    nameViolatesEsphomeRule(c.value)
  );
  checks.push({
    item: 'Project name free of "ESPHome"',
    status: nameViolations.length ? "FAIL" : "OK",
    detail: nameViolations.length
      ? nameViolations.map((c) => `${c.label}: "${c.value}"`).join("; ")
      : "no disallowed use of “ESPHome” in the project-facing names",
  });

  // 4. improv_ble (when wifi present).
  checks.push(improvBleCheck(cfg, hasWifi));

  // 5. improv_serial (needs USB port to be meaningful). A device with signed
  // firmware and no network OTA can only be updated over USB, so it has a USB
  // port, and a USB port requires `improv_serial:`: absent there, this blocks.
  const improvSerial = cfg.improv_serial !== undefined;
  const { esphomeOta: otaHasEsphome, signedOta, incomingOta } = otaProfile(cfg);
  const needsUsb = signedOta && !otaHasEsphome && !incomingOta;
  checks.push({
    item: "improv_serial (USB provisioning)",
    status: improvSerial ? "OK" : needsUsb ? "MISSING" : "NEEDS-HUMAN-CHECK",
    detail: improvSerial
      ? "`improv_serial:` present"
      : needsUsb
        ? "no `improv_serial:` block - the firmware is signed and has no network OTA, so the device is updated " +
          "over a USB port, and a device with a USB port must have `improv_serial:`"
        : "no `improv_serial:` block — required only if the device exposes a USB port; confirm the hardware",
  });

  // 6. dashboard_import with package_import_url.
  const di = cfg.dashboard_import;
  if (isObject(di) && typeof di.package_import_url === "string") {
    checks.push({
      item: "dashboard_import",
      status: "OK",
      detail: `package_import_url: ${di.package_import_url}`,
    });
  } else if (isObject(di)) {
    checks.push({
      item: "dashboard_import",
      status: "MISSING",
      detail: "`dashboard_import:` present but has no `package_import_url:`",
    });
  } else {
    checks.push({
      item: "dashboard_import",
      status: "MISSING",
      detail: "no `dashboard_import:` block — users cannot take control via the ESPHome Builder",
    });
  }

  // 7. ota list contains `- platform: esphome`. The exception is a factory
  // config for a device with signed firmware: it enables
  // `esp32: framework: advanced: signed_ota_verification:` and has no network
  // OTA endpoint, so it is updated over USB. Taking control imports a package
  // that carries the ESPHome OTA again. Whether USB flashing really needs no
  // keys or disassembly cannot be read from the config, so that path asks for
  // a human check (its `improv_serial:` is enforced by the row above).
  const otaItem = "ota: `- platform: esphome`";
  if (otaHasEsphome) {
    checks.push({
      item: otaItem,
      status: "OK",
      detail: "OTA over the ESPHome protocol is enabled",
    });
  } else if (signedOta && incomingOta) {
    checks.push({
      item: otaItem,
      status: "MISSING",
      detail:
        "no `- platform: esphome` entry under `ota:`; the signed-firmware exception does not apply because " +
        "`- platform: web_server` exposes a network firmware-upload endpoint. Enable the ESPHome OTA, or remove " +
        "the other platform",
    });
  } else if (signedOta) {
    checks.push({
      item: otaItem,
      status: "NEEDS-HUMAN-CHECK",
      detail:
        "no `- platform: esphome` entry under `ota:`; the firmware is signed " +
        "(`esp32: framework: advanced: signed_ota_verification:`). Accepted for signed firmware with no network OTA " +
        "endpoint if the device can be flashed over USB with no keys and no disassembly - confirm that",
    });
  } else {
    checks.push({
      item: otaItem,
      status: "MISSING",
      detail:
        "no `- platform: esphome` entry under `ota:` — required so users can push OTA updates " +
        "(signed firmware with no network OTA can instead enable `esp32: framework: advanced: " +
        "signed_ota_verification:`, and must then be flashable over USB)",
    });
  }

  // 8. update list contains `- platform: http_request`.
  const update = cfg.update;
  const updateHasHttp =
    Array.isArray(update) &&
    update.some((e) => isObject(e) && e.platform === "http_request");
  checks.push({
    item: "update: `- platform: http_request`",
    status: updateHasHttp ? "OK" : "MISSING",
    detail: updateHasHttp
      ? "http_request update source is present"
      : "no `- platform: http_request` entry under `update:` — required so users receive firmware updates",
  });

  // 9. Serial flashing not disabled. ESPHome has no single canonical switch;
  // flag only the obvious `logger: baud_rate: 0` (UART logging off). Anything
  // subtler is left for the human at flash time.
  const logger = cfg.logger;
  const serialOff = isObject(logger) && logger.baud_rate === 0;
  checks.push({
    item: "Serial flashing not disabled",
    status: serialOff ? "NEEDS-HUMAN-CHECK" : "OK",
    detail: serialOff
      ? "`logger:` sets `baud_rate: 0` (serial logging off) — confirm serial flashing still works"
      : "no obvious serial-disabling configuration",
  });

  // 10. No baked-in passwords.
  const bakedPasswords: string[] = [];
  collectBakedPasswords(cfg, [], bakedPasswords);
  checks.push({
    item: "No passwords in the configuration",
    status: bakedPasswords.length ? "FAIL" : "OK",
    detail: bakedPasswords.length
      ? bakedPasswords.join("; ")
      : "no passwords on any `password:`/`psk:` key",
  });

  // 11. No secret references at all: the Wi-Fi pair is not exempt.
  const secretRefs = collectSecretRefs(expandedText);
  checks.push({
    item: "No references to secrets in the configuration",
    status: secretRefs.size ? "FAIL" : "OK",
    detail: secretRefs.size
      ? `references ${[...secretRefs]
          .map((s) => `\`!secret ${s}\``)
          .join(", ")}. The shipped configuration must contain no secrets; ` +
        "users provision their own credentials after taking control"
      : "no `!secret` references",
  });

  // 12. No static IPs.
  const manualIps = collectManualIps(cfg);
  checks.push({
    item: "No static IP addresses",
    status: manualIps.length ? "FAIL" : "OK",
    detail: manualIps.length
      ? `\`manual_ip:\` set under ${manualIps.map((k) => `\`${k}\``).join(", ")}`
      : "no `manual_ip:` under `wifi:`/`ethernet:`",
  });

  // 13. Every component has an id (entities, buses, hubs, outputs, …).
  const missingIds = collectMissingIds(cfg);
  checks.push({
    item: "Every entity/component has an `id:`",
    status: missingIds.length ? "MISSING" : "OK",
    detail: missingIds.length
      ? `${missingIds.length} without an id: ` +
        missingIds.slice(0, 12).map(describeMissingId).join(", ") +
        (missingIds.length > 12 ? ", …" : "")
      : "all components define an `id:`",
  });

  // 14. Compiles without user changes.
  const compileStatus: CheckStatus =
    compile === "PASS"
      ? "OK"
      : compile === "FAIL"
        ? "FAIL"
        : compile === "INCONCLUSIVE"
          ? "NEEDS-HUMAN-CHECK"
          : "NEEDS-HUMAN-CHECK";
  const compileDetail =
    compile === "PASS"
      ? "`esphome compile` succeeded, with only a placeholder `secrets.yaml` " +
        "supplied by this review"
      : compile === "FAIL"
        ? "`esphome compile` failed — see the compile log above"
        : compile === "INCONCLUSIVE"
          ? "`esphome compile` did not finish within the time limit — verify manually"
          : "compile step was skipped — verify manually";
  checks.push({
    item: "Compiles without user changes",
    status: compileStatus,
    detail: compileDetail,
  });

  return checks;
}

// ---------------------------------------------------------------------------
// OTA update manifest + binary validation
//
// A live `update: - platform: http_request` entity that points at a dead
// manifest or a missing/mismatched .bin fails silently at runtime, defeating
// the "works out of the box" guarantee. Driven off the EXPANDED config so it
// works regardless of how packages/includes are layered. Pure shape checks
// (validateManifest / variantToChipFamily / resolveBinaryUrl) are unit-tested;
// the network fetches are exercised against live fixtures behind MFE_LIVE_TESTS.
// ---------------------------------------------------------------------------

interface ManifestBuildOta {
  path?: unknown;
  md5?: unknown;
}
interface ManifestBuild {
  chipFamily?: unknown;
  ota?: ManifestBuildOta;
}
interface Manifest {
  name?: unknown;
  version?: unknown;
  builds?: unknown;
}

// Map an ESPHome `esp32: variant:` (e.g. "ESP32", "ESP32C3", "ESP32S3") to the
// ESP Web Tools manifest `chipFamily` spelling ("ESP32", "ESP32-C3", …).
function variantToChipFamily(variant: string): string {
  const m = /^ESP32([A-Z]\d+)$/i.exec(variant.trim());
  if (m) return `ESP32-${m[1].toUpperCase()}`;
  return variant.trim().toUpperCase();
}

// The chip the compiled firmware actually targets, in manifest spelling.
function chipFamilyFromConfig(cfg: Record<string, unknown>): string | null {
  const esp32 = cfg.esp32;
  if (isObject(esp32)) {
    const variant =
      typeof esp32.variant === "string" && esp32.variant.trim() !== ""
        ? esp32.variant
        : "ESP32";
    return variantToChipFamily(variant);
  }
  if (isObject(cfg.esp8266)) return "ESP8266";
  return null;
}

// Normalise chipFamily strings so "ESP32-C3" and "ESP32C3" compare equal.
function normalizeChip(s: string): string {
  return s.replace(/[^a-z0-9]/gi, "").toUpperCase();
}

function resolveBinaryUrl(otaPath: string, manifestUrl: string): string | null {
  try {
    return new URL(otaPath, manifestUrl).toString();
  } catch {
    return null;
  }
}

interface ManifestValidation {
  problems: string[]; // MUST-FIX reasons about shape/fields/chipFamily
  matchBuild: ManifestBuild | null; // build matching the device chip (binary to check)
  chipFamilies: string[]; // every chipFamily the manifest advertises
}

// Pure validation of a parsed manifest against the device's chipFamily.
function validateManifest(
  manifest: unknown,
  chipFamily: string | null
): ManifestValidation {
  const problems: string[] = [];
  if (!isObject(manifest)) {
    return { problems: ["manifest is not a JSON object"], matchBuild: null, chipFamilies: [] };
  }
  const m = manifest as Manifest;
  if (typeof m.name !== "string" || m.name.trim() === "") {
    problems.push("missing `name`");
  }
  if (typeof m.version !== "string" || m.version.trim() === "") {
    problems.push("missing `version`");
  }
  if (!Array.isArray(m.builds) || m.builds.length === 0) {
    problems.push("`builds[]` is missing or empty");
    return { problems, matchBuild: null, chipFamilies: [] };
  }

  const chipFamilies: string[] = [];
  let matchBuild: ManifestBuild | null = null;
  m.builds.forEach((raw, idx) => {
    if (!isObject(raw)) {
      problems.push(`build #${idx + 1} is not an object`);
      return;
    }
    const b = raw as ManifestBuild;
    const cf = typeof b.chipFamily === "string" ? b.chipFamily : null;
    if (!cf) {
      problems.push(`build #${idx + 1} has no \`chipFamily\``);
    } else {
      chipFamilies.push(cf);
    }
    const ota = isObject(b.ota) ? (b.ota as ManifestBuildOta) : null;
    if (!ota || typeof ota.path !== "string" || ota.path.trim() === "") {
      problems.push(
        `build ${cf ? `\`${cf}\`` : `#${idx + 1}`} has no \`ota.path\``
      );
    }
    if (
      cf &&
      chipFamily &&
      normalizeChip(cf) === normalizeChip(chipFamily) &&
      ota &&
      typeof ota.path === "string"
    ) {
      matchBuild = b;
    }
  });

  if (chipFamily && chipFamilies.length > 0 && !matchBuild) {
    // Only report a mismatch if the required fields were otherwise present —
    // a build we matched but which lacked ota.path was already reported above.
    const hasMatchingChip = chipFamilies.some(
      (cf) => normalizeChip(cf) === normalizeChip(chipFamily)
    );
    if (!hasMatchingChip) {
      problems.push(
        `no build for this device's chip \`${chipFamily}\` ` +
          `(manifest has: ${chipFamilies.map((c) => `\`${c}\``).join(", ")}) — ` +
          "the update will never offer itself to the device"
      );
    }
  }

  return { problems, matchBuild, chipFamilies };
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  init: RequestInit = {}
): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal, redirect: "follow" });
  } finally {
    clearTimeout(timer);
  }
}

// Read only the first byte of a response body, then cancel the stream so a
// server that ignored a Range request (returning the full body) doesn't get
// buffered in full. Returns null for an empty body.
async function readFirstByte(res: Response): Promise<number | null> {
  if (!res.body) {
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length === 0 ? null : buf[0];
  }
  const reader = res.body.getReader();
  try {
    const { value, done } = await reader.read();
    if (done || !value || value.length === 0) return null;
    return value[0];
  } finally {
    await reader.cancel().catch(() => {});
  }
}

// Describe a failed fetch. Node's fetch throws a bare `TypeError: fetch failed`
// and keeps the real reason (ECONNRESET, ENOTFOUND, a TLS error, ...) on
// `err.cause`, so include the cause chain or the CI log says nothing useful.
// A dual-stack connect failure is an AggregateError with an empty message and
// the per-address errors in `.errors`, so those are listed too.
function describeFetchError(err: unknown, depth = 0): string {
  if (depth >= 5) return "";
  if (!(err instanceof Error)) return err == null ? "" : String(err);
  const code = (err as { code?: unknown }).code;
  const codeText = typeof code === "string" ? code : "";
  let part = err.message !== "" && codeText !== "" ? `${err.message} (${codeText})` : err.message || codeText;
  if (err instanceof AggregateError) {
    const nested = err.errors
      .map((e) => describeFetchError(e, depth + 1))
      .filter((t) => t !== "")
      .join(", ");
    if (nested !== "") part = part !== "" ? `${part} [${nested}]` : nested;
  }
  return [part, describeFetchError(err.cause, depth + 1)].filter((t) => t !== "").join(": ");
}

// Collect the source URLs of every http_request update entry.
function updateSources(cfg: Record<string, unknown>): string[] {
  const update = cfg.update;
  if (!Array.isArray(update)) return [];
  const sources: string[] = [];
  for (const entry of update) {
    if (!isObject(entry)) continue;
    if (entry.platform !== "http_request") continue;
    if (typeof entry.source === "string" && entry.source.trim() !== "") {
      sources.push(entry.source.trim());
    }
  }
  return sources;
}

// Validate one manifest end-to-end (fetch → parse → shape/chip → binary
// liveness/integrity), returning checklist rows. Network problems become
// NEEDS-HUMAN-CHECK (inconclusive), real defects become FAIL (must-fix).
async function checkOneManifest(
  source: string,
  chipFamily: string | null
): Promise<CheckResult[]> {
  const label = manifestLabel(source);
  const manifestTimeout = Number(process.env.MANIFEST_TIMEOUT_MS ?? 30000);
  const binaryTimeout = Number(process.env.BINARY_TIMEOUT_MS ?? 120000);

  let res: Response;
  try {
    res = await fetchWithTimeout(source, manifestTimeout);
  } catch (err) {
    return [
      inconclusive(`OTA manifest (${label})`, `could not fetch: ${describeFetchError(err)}`),
    ];
  }
  if (!res.ok) {
    return [fail(`OTA manifest (${label})`, `manifest returned HTTP ${res.status} (dead link)`)];
  }
  let json: unknown;
  try {
    json = JSON.parse(await res.text());
  } catch {
    return [fail(`OTA manifest (${label})`, "manifest is not valid JSON")];
  }

  const { problems, matchBuild, chipFamilies } = validateManifest(json, chipFamily);
  const rows: CheckResult[] = [];
  if (problems.length > 0) {
    rows.push(fail(`OTA manifest (${label})`, problems.join("; ")));
  } else {
    rows.push(
      ok(
        `OTA manifest (${label})`,
        `valid manifest, builds: ${chipFamilies.map((c) => `\`${c}\``).join(", ")}`
      )
    );
  }

  // Only check the binary for the build matching this device's chip.
  const build = matchBuild as ManifestBuild | null;
  if (!build) return rows;
  const ota = build.ota as ManifestBuildOta;
  const otaPath = typeof ota.path === "string" ? ota.path : "";
  const binUrl = resolveBinaryUrl(otaPath, source);
  const chipLabel = typeof build.chipFamily === "string" ? build.chipFamily : "?";
  if (!binUrl) {
    rows.push(fail(`OTA binary (${chipLabel})`, `could not resolve \`ota.path\` (\`${otaPath}\`)`));
    return rows;
  }
  const md5 = typeof ota.md5 === "string" && ota.md5.trim() !== "" ? ota.md5.trim().toLowerCase() : null;

  try {
    if (md5) {
      // md5 present -> full download validates liveness, magic byte and md5.
      const r = await fetchWithTimeout(binUrl, binaryTimeout);
      if (!r.ok) {
        rows.push(fail(`OTA binary (${chipLabel})`, `binary returned HTTP ${r.status} (unreachable)`));
        return rows;
      }
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length === 0) {
        rows.push(fail(`OTA binary (${chipLabel})`, "binary body is empty"));
        return rows;
      }
      const problemsBin: string[] = [];
      if (buf[0] !== 0xe9) {
        problemsBin.push(
          `first byte is 0x${buf[0].toString(16)} not 0xE9 — not an ESP firmware image ` +
            "(likely an HTML error page or the wrong asset)"
        );
      }
      const actual = createHash("md5").update(buf).digest("hex");
      if (actual !== md5) {
        problemsBin.push(`md5 mismatch (manifest \`${md5}\`, actual \`${actual}\`)`);
      }
      if (problemsBin.length > 0) {
        rows.push(fail(`OTA binary (${chipLabel})`, problemsBin.join("; ")));
      } else {
        rows.push(
          ok(
            `OTA binary (${chipLabel})`,
            `reachable, ${(buf.length / 1024 / 1024).toFixed(2)} MB, md5 verified, 0xE9 magic ok`
          )
        );
      }
    } else {
      // No md5 -> cheap range GET for liveness + magic byte only.
      const r = await fetchWithTimeout(binUrl, binaryTimeout, {
        headers: { Range: "bytes=0-0" },
      });
      if (r.status !== 200 && r.status !== 206) {
        rows.push(fail(`OTA binary (${chipLabel})`, `binary returned HTTP ${r.status} (unreachable)`));
        return rows;
      }
      // Read only the first chunk and cancel — a server that ignores the Range
      // header returns 200 with the whole body, and buffering that would defeat
      // the point of the cheap liveness check.
      const first = await readFirstByte(r);
      if (first === null) {
        rows.push(fail(`OTA binary (${chipLabel})`, "binary body is empty"));
      } else if (first !== 0xe9) {
        rows.push(
          fail(
            `OTA binary (${chipLabel})`,
            `first byte is 0x${first.toString(16)} not 0xE9 — not an ESP firmware image`
          )
        );
      } else {
        rows.push(
          ok(
            `OTA binary (${chipLabel})`,
            "reachable, 0xE9 magic ok (no md5 in manifest to verify)"
          )
        );
      }
    }
  } catch (err) {
    rows.push(
      inconclusive(`OTA binary (${chipLabel})`, `could not fetch: ${describeFetchError(err)}`)
    );
  }
  return rows;
}

function manifestLabel(source: string): string {
  try {
    const segs = new URL(source).pathname.split("/").filter(Boolean);
    return segs.slice(-2).join("/") || source;
  } catch {
    return source;
  }
}

const ok = (item: string, detail: string): CheckResult => ({ item, status: "OK", detail });
const fail = (item: string, detail: string): CheckResult => ({ item, status: "FAIL", detail });
const inconclusive = (item: string, detail: string): CheckResult => ({
  item,
  status: "NEEDS-HUMAN-CHECK",
  detail,
});

// Validate every http_request update manifest referenced by the config.
async function checkUpdateManifests(
  cfg: Record<string, unknown>,
  chipFamily: string | null
): Promise<CheckResult[]> {
  const sources = updateSources(cfg);
  const rows: CheckResult[] = [];
  for (const source of sources) {
    rows.push(...(await checkOneManifest(source, chipFamily)));
  }
  return rows;
}

// ---------------------------------------------------------------------------
// dashboard_import URL resolution
// ---------------------------------------------------------------------------

interface ImportShorthand {
  host: UpstreamHost;
  owner: string;
  repo: string;
  filename: string;
  ref: string | null;
  query: string | null;
}

// Same grammar as ESPHome's `GitFile.from_shorthand` (esphome/git.py), with a
// trailing `$` so junk after the shorthand counts as invalid for our purposes.
const IMPORT_SHORTHAND_RE =
  /^(?<domain>[a-zA-Z0-9-]+):\/\/(?<owner>[a-zA-Z0-9-]+)\/(?<repo>[a-zA-Z0-9\-._]+)\/(?<filename>[a-zA-Z0-9\-_./]+)(?:@(?<ref>[a-zA-Z0-9\-_./]+))?(?:\?(?<query>[a-zA-Z0-9\-_./]+))?$/;

const IMPORT_DOMAINS: Record<string, UpstreamHost> = {
  github: "github.com",
  codeberg: "codeberg.org",
  gitlab: "gitlab.com",
};

// Parse a `github://owner/repo/path/file.yaml@ref` style import shorthand.
// Returns null when it does not match ESPHome's grammar or names an unknown
// domain.
function parseImportShorthand(value: string): ImportShorthand | null {
  const m = IMPORT_SHORTHAND_RE.exec(value);
  if (!m || !m.groups) return null;
  const host = IMPORT_DOMAINS[m.groups.domain];
  if (!host) return null;
  return {
    host,
    owner: m.groups.owner,
    repo: m.groups.repo,
    filename: m.groups.filename,
    ref: m.groups.ref ?? null,
    query: m.groups.query ?? null,
  };
}

// The raw-file URL ESPHome downloads for a shorthand. With no `@ref` ESPHome
// clones the default branch, which `HEAD` addresses on all three hosts.
function importRawUrl(s: ImportShorthand): string {
  const ref = s.ref ?? "HEAD";
  switch (s.host) {
    case "codeberg.org":
      return `https://codeberg.org/${s.owner}/${s.repo}/raw/commit/${ref}/${s.filename}`;
    case "github.com":
      return `https://raw.githubusercontent.com/${s.owner}/${s.repo}/${ref}/${s.filename}`;
    case "gitlab.com":
      return `https://gitlab.com/${s.owner}/${s.repo}/-/raw/${ref}/${s.filename}`;
  }
}

// Resolve `relPath` under `root` matching each segment case-insensitively
// (an exact match wins when several entries differ only by case). Returns the
// real relative path with forward slashes when a file is found, else null.
function findCaseInsensitivePath(root: string, relPath: string): string | null {
  const segments = relPath.split("/").filter((s) => s !== "");
  const found: string[] = [];
  let cur = root;
  for (const want of segments) {
    let entries: string[];
    try {
      entries = fs.readdirSync(cur);
    } catch {
      return null;
    }
    const match =
      entries.find((e) => e === want) ??
      entries.find((e) => e.toLowerCase() === want.toLowerCase());
    if (match === undefined) return null;
    found.push(match);
    cur = path.join(cur, match);
  }
  if (!fs.statSync(cur).isFile()) return null;
  return found.join("/");
}

// Verify `dashboard_import.package_import_url` actually resolves. GitHub raw
// paths are case-sensitive, so a wrong-case folder 404s and the ESPHome
// Builder cannot import the config when the user takes control. Returns null
// when there is no URL to check (runChecklist already reports that).
async function checkDashboardImport(
  cfg: Record<string, unknown>,
  upstream: UpstreamRef,
  repoRoot: string,
  fetcher: (url: string) => Promise<Response> = (url) =>
    fetchWithTimeout(url, Number(process.env.MANIFEST_TIMEOUT_MS ?? 30000))
): Promise<CheckResult | null> {
  const di = cfg.dashboard_import;
  if (!isObject(di) || typeof di.package_import_url !== "string") return null;
  const item = "dashboard_import URL resolves";
  const value = di.package_import_url;

  const parsed = parseImportShorthand(value);
  if (!parsed) {
    return {
      item,
      status: "FAIL",
      detail:
        `\`package_import_url: ${value}\` is not a valid import URL - expected ` +
        "`github://owner/repo/path/file.yaml@ref`",
    };
  }

  const url = importRawUrl(parsed);
  let res: Response;
  try {
    res = await fetcher(url);
  } catch (err) {
    return {
      item,
      status: "NEEDS-HUMAN-CHECK",
      detail: `could not fetch ${url}: ${describeFetchError(err)}`,
    };
  }
  // Only the status matters; don't buffer the body.
  await res.body?.cancel().catch(() => {});

  if (res.ok) return { item, status: "OK", detail: `resolves: ${url}` };
  if (res.status !== 404) {
    return {
      item,
      status: "NEEDS-HUMAN-CHECK",
      detail: `${url} returned HTTP ${res.status}`,
    };
  }

  let detail =
    `${url} returned HTTP 404 - the ESPHome Builder cannot import the config ` +
    "when the user takes control";
  if (
    parsed.host === upstream.host &&
    parsed.owner.toLowerCase() === upstream.owner.toLowerCase() &&
    parsed.repo.toLowerCase() === upstream.repo.toLowerCase()
  ) {
    const actual = findCaseInsensitivePath(repoRoot, parsed.filename);
    if (actual !== null && actual !== parsed.filename) {
      detail +=
        `. \`${actual}\` exists in the reviewed tree - file paths are ` +
        "case-sensitive, so the import URL must match exactly";
    }
  }
  return { item, status: "FAIL", detail };
}

// ---------------------------------------------------------------------------
// Per-page review
// ---------------------------------------------------------------------------

// Signed firmware with no ESPHome OTA is only acceptable because "taking
// control" imports a package that has it again. Fetch the package named by
// `dashboard_import: package_import_url` and confirm it enables
// `ota: - platform: esphome`. Only applies to that signed, no-ESPHome-OTA case.
// An import that points back at the reviewed config itself has no such OTA by
// definition (only when the refs are explicit and equal: a different or
// omitted ref can name another version of the file, so that one is fetched); a
// package without it directly but with `packages:` may still get it from a
// nested package, which is left to a human; without `packages:` it is missing.
async function checkAdoptedOta(
  cfg: Record<string, unknown>,
  upstream: UpstreamRef,
  fetcher: (url: string, signal: AbortSignal) => Promise<Response> = (url, signal) =>
    fetch(url, { signal, redirect: "follow" })
): Promise<CheckResult | null> {
  const { esphomeOta, signedOta, incomingOta } = otaProfile(cfg);
  if (esphomeOta || !signedOta || incomingOta) return null;
  const di = cfg.dashboard_import;
  if (!isObject(di) || typeof di.package_import_url !== "string") return null;
  const parsed = parseImportShorthand(di.package_import_url);
  if (!parsed) return null; // reported by the dashboard_import row
  const item = "Adopted config has `ota: - platform: esphome`";
  const url = importRawUrl(parsed);

  if (
    parsed.host === upstream.host &&
    parsed.owner.toLowerCase() === upstream.owner.toLowerCase() &&
    parsed.repo.toLowerCase() === upstream.repo.toLowerCase() &&
    parsed.filename === upstream.filePath &&
    parsed.ref !== null &&
    parsed.ref === upstream.ref
  ) {
    return {
      item,
      status: "MISSING",
      detail:
        "`package_import_url` points at the reviewed config itself, which has no `ota: - platform: esphome`, so " +
        "users who take control would have no way to update the device over the network. Import a package that " +
        "enables it",
    };
  }

  // One deadline covers the request and the body read, so a server that sends
  // headers and then stalls cannot hang the review.
  const timeoutMs = Number(process.env.MANIFEST_TIMEOUT_MS ?? 30000);
  const ctrl = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      ctrl.abort();
      reject(new Error(`timed out after ${timeoutMs} ms`));
    }, timeoutMs);
  });
  let text: string;
  try {
    const fetched = await Promise.race([
      (async (): Promise<{ status: number; text: string | null }> => {
        const res = await fetcher(url, ctrl.signal);
        if (!res.ok) {
          await res.body?.cancel().catch(() => {});
          return { status: res.status, text: null };
        }
        return { status: res.status, text: await res.text() };
      })(),
      deadline,
    ]);
    if (fetched.text === null) {
      return { item, status: "NEEDS-HUMAN-CHECK", detail: `${url} returned HTTP ${fetched.status}` };
    }
    text = fetched.text;
  } catch (err) {
    return {
      item,
      status: "NEEDS-HUMAN-CHECK",
      detail: `could not fetch ${url}: ${describeFetchError(err)}`,
    };
  } finally {
    clearTimeout(timer);
  }
  let imported: unknown;
  try {
    imported = yaml.load(text, { schema: ESPHOME_SCHEMA });
  } catch (err) {
    return {
      item,
      status: "NEEDS-HUMAN-CHECK",
      detail: `${url} did not parse as yaml: ${(err as Error).message}`,
    };
  }
  if (isObject(imported) && otaProfile(imported).esphomeOta) {
    // Only the raw file is read, so a package it includes could still fail to
    // resolve and leave an unbuildable config: that is not OK on its own.
    if (imported.packages !== undefined) {
      return {
        item,
        status: "NEEDS-HUMAN-CHECK",
        detail:
          `the imported package (${url}) enables the ESPHome OTA, but it includes packages that were not ` +
          "expanded - confirm they resolve and the adopted config builds",
      };
    }
    return { item, status: "OK", detail: `the imported package (${url}) enables the ESPHome OTA` };
  }
  // With no `packages:` nothing nested can supply it: that is definitive.
  if (!isObject(imported) || imported.packages === undefined) {
    return {
      item,
      status: "MISSING",
      detail:
        `the imported package (${url}) has no \`ota: - platform: esphome\` and includes no packages, so users ` +
        "who take control would have no way to update the device over the network",
    };
  }
  return {
    item,
    status: "NEEDS-HUMAN-CHECK",
    detail:
      `no \`ota: - platform: esphome\` found directly in the imported package (${url}) - confirm it ` +
      "comes from a package it includes, so users who take control can still update over the network",
  };
}

// ---------------------------------------------------------------------------
// min_version handling
// ---------------------------------------------------------------------------
// A config may declare `esphome: min_version: 2026.11.0`, in the file itself or
// in a package it includes. The workflow installs the latest stable ESPHome,
// which is older than that while the release is still in beta. When
// `esphome config` fails because of it, we pip-install the newest release that
// satisfies the minimum (the stable release if it is out, otherwise the newest
// beta) and run `esphome config` again. ESPHome orders `2026.11.0b1` after
// `2026.11.0` (its `Version.extra` string compares greater than ""), so a beta
// satisfies a `min_version` of its own release.

interface EsphomeVersion {
  major: number;
  minor: number;
  patch: number;
  extra: string;
}

// Mirrors `Version.parse` in esphome/core/__init__.py; also accepts the PEP 440
// spelling PyPI uses for betas (`2026.11.0b1`).
function parseEsphomeVersion(value: string): EsphomeVersion | null {
  const m = /^(\d+)\.(\d+)(?:\.(\d+))?[-.]?(\w*)$/.exec(value.trim());
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3] ?? 0),
    extra: m[4] ?? "",
  };
}

// Same ordering ESPHome applies when checking `min_version`: numeric
// major/minor/patch, then the `extra` suffix as a plain string.
function compareEsphomeVersions(a: EsphomeVersion, b: EsphomeVersion): number {
  const parts: [number, number][] = [
    [a.major, b.major],
    [a.minor, b.minor],
    [a.patch, b.patch],
  ];
  for (const [x, y] of parts) {
    if (x !== y) return x < y ? -1 : 1;
  }
  if (a.extra === b.extra) return 0;
  return a.extra < b.extra ? -1 : 1;
}

// The minimum ESPHome version a failed `esphome config` run asks for, from
// ESPHome's own "Your ESPHome version is too old" validation error. Reading it
// from the error covers a `min_version` anywhere in the config, including
// packages the config pulls in (ESPHome prints beta minimums as `2026.11.0-b1`).
function minVersionFromConfigError(output: string): string | null {
  const m = /Your ESPHome version is too old\. Please update to at least (\d+\.\d+\.\d+(?:-\w+)?)/.exec(
    stripAnsi(output)
  );
  return m ? m[1] : null;
}

// Newest PyPI release that satisfies `min`: the newest stable one, otherwise
// the newest beta. Returns the release string exactly as PyPI spells it.
function pickEsphomeRelease(min: EsphomeVersion, releases: string[]): string | null {
  let bestStable: { raw: string; v: EsphomeVersion } | null = null;
  let bestBeta: { raw: string; v: EsphomeVersion; n: number } | null = null;
  for (const raw of releases) {
    const v = parseEsphomeVersion(raw);
    if (!v || compareEsphomeVersions(v, min) < 0) continue;
    if (v.extra === "") {
      if (!bestStable || compareEsphomeVersions(v, bestStable.v) > 0) {
        bestStable = { raw, v };
      }
      continue;
    }
    const beta = /^b(\d+)$/.exec(v.extra);
    if (!beta) continue; // rc, dev, post...: only stable and beta are installed
    const n = Number(beta[1]);
    if (!bestBeta) {
      bestBeta = { raw, v, n };
      continue;
    }
    const sameBase =
      compareEsphomeVersions({ ...v, extra: "" }, { ...bestBeta.v, extra: "" });
    if (sameBase > 0 || (sameBase === 0 && n > bestBeta.n)) {
      bestBeta = { raw, v, n };
    }
  }
  return bestStable?.raw ?? bestBeta?.raw ?? null;
}

interface EnsureDeps {
  fetcher: (url: string, timeoutMs: number) => Promise<Response>;
  install: (
    release: string
  ) => { ok: boolean; output: string } | Promise<{ ok: boolean; output: string }>;
}

const defaultEnsureDeps: EnsureDeps = {
  fetcher: (url, timeoutMs) => fetchWithTimeout(url, timeoutMs),
  install: async (release) => {
    const res = await runStreaming(
      process.env.MFE_PIP || "pip",
      ["install", "--upgrade", `esphome==${release}`],
      {
        timeoutMs: 600000,
        stream: true,
        label: "pip install",
        captureLimit: TAIL_CAPTURE_LIMIT,
        keepTail: true,
      }
    );
    return { ok: res.ok, output: res.ok ? res.stdout : res.stderr || res.stdout };
  },
};

type EnsureResult = { ok: true } | { ok: false; message: string };

// Make sure the ESPHome behind `bin` is at least `minVersion`, installing a
// newer release (stable, else beta) when it is not.
async function ensureEsphomeVersion(
  bin: string,
  minVersion: string,
  deps: EnsureDeps = defaultEnsureDeps
): Promise<EnsureResult> {
  const min = parseEsphomeVersion(minVersion);
  if (!min) return { ok: true }; // not a version: let `esphome config` report it
  let installed: EsphomeVersion | null = null;
  try {
    const out = execFileSync(bin, ["version"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    const m = /(\d+\.\d+\.\d+\w*)/.exec(out);
    installed = m ? parseEsphomeVersion(m[1]) : null;
  } catch {
    installed = null;
  }
  // Cannot tell what is installed (not a real esphome): leave it to the
  // config step rather than guess.
  if (!installed || compareEsphomeVersions(installed, min) >= 0) return { ok: true };

  log(
    `  config needs ESPHome >= ${minVersion}; installed ${installed.major}.${installed.minor}.${installed.patch}${installed.extra}`
  );
  let release: string | null = null;
  try {
    const res = await deps.fetcher(
      process.env.MFE_PYPI_URL || "https://pypi.org/pypi/esphome/json",
      30000
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as {
      releases?: Record<string, { yanked?: boolean }[]>;
    };
    const usable = Object.entries(body.releases ?? {})
      .filter(([, files]) => files.some((f) => !f.yanked))
      .map(([name]) => name);
    release = pickEsphomeRelease(min, usable);
  } catch (err) {
    return {
      ok: false,
      message: `could not look up ESPHome releases on PyPI to satisfy \`min_version: ${minVersion}\`: ${describeFetchError(err)}`,
    };
  }
  if (!release) {
    return {
      ok: false,
      message:
        `\`esphome: min_version: ${minVersion}\` is newer than any ESPHome stable or beta ` +
        "release on PyPI, so the config cannot be checked yet",
    };
  }
  log(`  installing esphome==${release}`);
  const inst = await deps.install(release);
  if (!inst.ok) {
    return {
      ok: false,
      message: `installing esphome==${release} for \`min_version: ${minVersion}\` failed: ${tail(inst.output, 5)}`,
    };
  }
  return { ok: true };
}

async function reviewPage(
  pageAbs: string,
  workRoot: string,
  esphomeBin: string,
  doCompile: boolean,
  ensureVersion: typeof ensureEsphomeVersion = ensureEsphomeVersion
): Promise<PageResult> {
  const rel = path.relative(process.cwd(), pageAbs);
  const content = fs.readFileSync(pageAbs, "utf8");
  const title = pageTitle(content);
  const result: PageResult = {
    page: rel,
    url: null,
    fenceMissing: false,
    fatalError: null,
    configOk: null,
    configInconclusive: false,
    configError: null,
    compile: "SKIPPED",
    compileLog: null,
    checks: [],
  };

  // 1. First url= fence pointing at a GitHub, Codeberg or GitLab yaml file.
  const fences = findYamlFences(content);
  const urlFence = fences.find(
    (f) => f.urlAttr !== null && parseUpstreamUrl(f.urlAttr) !== null
  );
  if (!urlFence || !urlFence.urlAttr) {
    result.fenceMissing = true;
    return result;
  }
  result.url = urlFence.urlAttr;
  const ghRef = parseUpstreamUrl(urlFence.urlAttr)!;
  log(`1/8 config source: ${urlFence.urlAttr}`);

  // 2. Download the whole repo at the ref.
  log("2/8 downloading the repository");
  const pageWork = fs.mkdtempSync(path.join(workRoot, "page-"));
  let repoRoot: string;
  try {
    repoRoot = await downloadRepo(ghRef, pageWork);
  } catch (err) {
    result.fatalError = (err as Error).message;
    return result;
  }
  const configFile = path.join(repoRoot, ghRef.filePath);
  if (!fs.existsSync(configFile)) {
    result.fatalError =
      `\`${ghRef.filePath}\` was not found in ${ghRef.owner}/${ghRef.repo}@${ghRef.ref} — ` +
      "the `url=` fence points at a path that does not exist";
    return result;
  }
  const configDir = path.dirname(configFile);
  log(`  config file: ${ghRef.filePath}`);

  // 3. Placeholder secrets next to the config, so a config that references
  //    the Wi-Fi pair still expands and compiles. Referencing it is still a
  //    checklist failure (check 11); this only keeps the compile step, and
  //    therefore the rest of the report, meaningful.
  fs.writeFileSync(
    path.join(configDir, "secrets.yaml"),
    placeholderSecretsYaml()
  );

  // 4. Expand + validate.
  log("4/8 expanding the config (esphome config)");
  const configTimeout = Number(process.env.CONFIG_TIMEOUT_MS ?? 180000);
  let cfgRun = await runEsphome(
    esphomeBin,
    "config",
    path.basename(configFile),
    configDir,
    configTimeout
  );
  // A `min_version` newer than the installed ESPHome: install a release (stable,
  // else beta) that satisfies it and expand again.
  const needed = cfgRun.ok ? null : minVersionFromConfigError(cfgRun.stdout + "\n" + cfgRun.stderr);
  if (needed) {
    const ensured = await ensureVersion(esphomeBin, needed);
    if (!ensured.ok) {
      // Not a defect in the config as such (release not out, PyPI/pip blip):
      // inconclusive, like a network failure, so it does not block the PR.
      result.configInconclusive = true;
      result.configError = ensured.message;
      return result;
    }
    cfgRun = await runEsphome(
      esphomeBin,
      "config",
      path.basename(configFile),
      configDir,
      configTimeout
    );
  }
  if (!cfgRun.ok) {
    if (cfgRun.timedOut) {
      result.configInconclusive = true;
      result.configError =
        "`esphome config` timed out while expanding the configuration";
      return result;
    }
    const classified = classifyConfigError(cfgRun);
    result.configError = classified.message;
    if (classified.network) {
      // A network/toolchain blip is inconclusive, not a config defect — don't
      // block the PR over it (same policy as a compile timeout).
      result.configInconclusive = true;
    } else {
      result.configOk = false;
    }
    return result;
  }
  result.configOk = true;
  log("  config expanded and valid");

  const expandedText = stripAnsi(cfgRun.stdout);
  let cfg: unknown;
  try {
    cfg = yaml.load(expandedText, { schema: ESPHOME_SCHEMA });
  } catch (err) {
    result.configOk = false;
    result.configError = `expanded config did not parse: ${(err as Error).message}`;
    return result;
  }
  if (!isObject(cfg)) {
    result.configOk = false;
    result.configError = "expanded config was not a mapping";
    return result;
  }

  // 5. Compile.
  if (doCompile) {
    log("5/8 compiling (esphome compile) - output streams below");
    const compileTimeout = Number(process.env.COMPILE_TIMEOUT_MS ?? 1500000);
    const compRun = await runEsphome(
      esphomeBin,
      "compile",
      path.basename(configFile),
      configDir,
      compileTimeout
    );
    if (compRun.ok) {
      result.compile = "PASS";
    } else if (compRun.timedOut) {
      result.compile = "INCONCLUSIVE";
      result.compileLog = tail(compRun.stdout + "\n" + compRun.stderr, 20);
    } else {
      result.compile = "FAIL";
      result.compileLog = tail(compRun.stdout + "\n" + compRun.stderr, 40);
    }
    log(`  compile result: ${result.compile}`);
  } else {
    log("5/8 compile skipped");
  }

  // 6. Structural checklist.
  log("6/8 running the structural checklist");
  result.checks = runChecklist(cfg, expandedText, title, result.compile);

  // 7. OTA update manifest + binary liveness (unless disabled). Additive
  // network checks over the http_request update source(s).
  if (process.env.MFE_OTA_MANIFEST !== "0") {
    log("7/8 checking OTA update manifests and binaries");
    const otaRows = await checkUpdateManifests(cfg, chipFamilyFromConfig(cfg));
    result.checks.push(...otaRows);
  }

  // 8. dashboard_import URL resolves (unless disabled). The raw path is
  // case-sensitive, so a wrong-case folder breaks "take control".
  if (process.env.MFE_DASHBOARD_IMPORT_CHECK !== "0") {
    log("8/8 checking dashboard_import and adopted OTA");
    const importRow = await checkDashboardImport(cfg, ghRef, repoRoot);
    if (importRow) result.checks.push(importRow);
    const adoptedRow = await checkAdoptedOta(cfg, ghRef);
    if (adoptedRow) result.checks.push(adoptedRow);
  }
  log("review of this page finished");
  return result;
}

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------

// Neutralise @mentions in fork-controlled text so the review can't ping third
// parties (matches validate-yaml-configs.ts).
function neutralizeMentions(text: string): string {
  return text.replace(/@(?=[A-Za-z0-9_-])/g, "@" + String.fromCharCode(0x200b));
}

const STATUS_ICON: Record<CheckStatus, string> = {
  OK: "✅",
  MISSING: "❌",
  FAIL: "❌",
  "NEEDS-HUMAN-CHECK": "⚠️",
  "N/A": "➖",
};

function renderPage(r: PageResult): string {
  const lines: string[] = [];
  lines.push(`### \`${r.page}\``);
  lines.push("");

  if (r.fenceMissing) {
    lines.push(
      "This Made for ESPHome page has no ```` ```yaml url=… ```` fence pointing at " +
        "a `.yaml` file in the manufacturer's GitHub, Codeberg or GitLab repo, so " +
        "the upstream config could not be located or compiled. Add a fence such as " +
        "```` ```yaml url=https://github.com/<owner>/<repo>/blob/<ref>/<path>.yaml ```` " +
        "(or the `raw.githubusercontent.com` equivalent, " +
        "```` ```yaml url=https://codeberg.org/<owner>/<repo>/src/branch/<branch>/<path>.yaml ```` " +
        "for Codeberg, or " +
        "```` ```yaml url=https://gitlab.com/<owner>/<repo>/-/blob/<ref>/<path>.yaml ```` " +
        "for GitLab)."
    );
    lines.push("");
    return lines.join("\n");
  }

  lines.push(`**Upstream config:** ${r.url}`);
  lines.push("");

  if (r.fatalError) {
    lines.push(`**Configuration & compile**`);
    lines.push("");
    lines.push(`- ❌ Could not review the upstream config: ${r.fatalError}`);
    lines.push("");
    return lines.join("\n");
  }

  // Config / compile section.
  lines.push(`**Configuration & compile**`);
  lines.push("");
  if (r.configInconclusive) {
    lines.push(`- ⚠️ \`esphome config\` — ${r.configError} (inconclusive; not blocking)`);
    lines.push("");
    return lines.join("\n");
  }
  if (r.configOk === false) {
    lines.push(`- ❌ \`esphome config\` — ${r.configError}`);
    lines.push("");
    return lines.join("\n");
  }
  lines.push("- ✅ `esphome config` — configuration expands and validates");
  if (r.compile === "PASS") {
    lines.push(
      "- ✅ `esphome compile` — builds with only a placeholder `secrets.yaml` " +
        "supplied by this review"
    );
  } else if (r.compile === "FAIL") {
    lines.push("- ❌ `esphome compile` — failed to build (see log below)");
  } else if (r.compile === "INCONCLUSIVE") {
    lines.push(
      "- ⚠️ `esphome compile` — did not finish within the time limit (inconclusive)"
    );
  } else {
    lines.push("- ➖ `esphome compile` — skipped");
  }
  lines.push("");
  if (r.compileLog) {
    lines.push("<details><summary>compile log tail</summary>");
    lines.push("");
    lines.push("```");
    lines.push(r.compileLog);
    lines.push("```");
    lines.push("");
    lines.push("</details>");
    lines.push("");
  }

  // Checklist table.
  lines.push("**Checklist**");
  lines.push("");
  lines.push("| Check | Status | Detail |");
  lines.push("| ----- | ------ | ------ |");
  for (const c of r.checks) {
    const status = `${STATUS_ICON[c.status]} ${c.status}`;
    // Escape backslashes before pipes (so an input `\|` doesn't collapse), and
    // fold newlines to spaces, so fork-derived detail can't break the table row.
    const detail = c.detail
      .replace(/\\/g, "\\\\")
      .replace(/\|/g, "\\|")
      .replace(/\r?\n/g, " ");
    lines.push(`| ${c.item} | ${status} | ${detail} |`);
  }
  lines.push("");
  return lines.join("\n");
}

function buildReport(pages: PageResult[]): string {
  const blocking = pages.filter(pageBlocks);
  const lines: string[] = [];
  if (blocking.length === 0) {
    lines.push("## ✅ Made for ESPHome review");
    lines.push("");
    lines.push(
      "All automated Made for ESPHome checks pass. Each page below was compiled " +
        "from its linked upstream config, with only a placeholder " +
        "`secrets.yaml` supplied by this review, then checked against the " +
        `[Made for ESPHome checklist](${CHECKLIST_URL}). ` +
        "A maintainer will take a final look before approval. Items marked ⚠️ " +
        "still need a human to confirm (e.g. whether the hardware has a USB port)."
    );
  } else {
    lines.push("## ❌ Made for ESPHome review");
    lines.push("");
    lines.push(
      `The automated Made for ESPHome checks found blocking issues on ` +
        `**${blocking.length} page${blocking.length === 1 ? "" : "s"}**. ` +
        "Each page below was compiled from its linked upstream config, with " +
        "only a placeholder `secrets.yaml` supplied by this review, then " +
        `checked against the [Made for ESPHome checklist](${CHECKLIST_URL}). ` +
        "Address the items marked ❌ and push an update — this review refreshes " +
        "automatically and is dismissed once the checks pass. Items marked ⚠️ " +
        "need a human to confirm (e.g. whether the hardware has a USB port)."
    );
  }
  lines.push("");
  // Only the per-page content derives from fork-controlled input (URLs, slugs,
  // details), so neutralize @mentions there; the trusted intro/footer are left
  // intact so our own `@esphome[bot] review` hint stays literal.
  for (const r of pages) {
    lines.push(neutralizeMentions(renderPage(r)));
  }
  lines.push("---");
  lines.push(
    "This is an automated structural review; a maintainer will take a final " +
      "look before approval. Pushing an update re-runs it automatically; you " +
      "can also comment `@esphome[bot] review` to re-run (e.g. after fixing the " +
      `upstream config). See the [Made for ESPHome checklist](${CHECKLIST_URL}).`
  );
  return lines.join("\n") + "\n";
}

// One-device-per-PR early-fail report. Emitted (and the compile skipped) when a
// PR adds or modifies more than one Made for ESPHome device page.
function buildMultiDeviceReport(pages: string[]): string {
  const lines: string[] = [];
  lines.push("## ❌ Made for ESPHome review");
  lines.push("");
  lines.push(
    `This pull request adds or modifies **${pages.length}** Made for ESPHome ` +
      "device pages:"
  );
  lines.push("");
  // Page paths are fork-controlled (a device dir could contain an `@`), so
  // neutralize those bullets; the rest of the report is trusted static text.
  for (const p of pages) lines.push(neutralizeMentions(`- \`${p}\``));
  lines.push("");
  lines.push(
    "Only **one device per pull request** is allowed so each can be reviewed " +
      "and compiled on its own. Please split the additional device(s) into " +
      "separate pull requests — this review is dismissed automatically once " +
      "the PR contains a single device."
  );
  lines.push("");
  lines.push("---");
  lines.push(
    "This is an automated structural review; a maintainer will take a final " +
      `look before approval. See the [Made for ESPHome checklist](${CHECKLIST_URL}).`
  );
  return lines.join("\n") + "\n";
}

// ---------------------------------------------------------------------------
// Entry points
// ---------------------------------------------------------------------------

function writeGithubOutput(entries: Record<string, string>): void {
  const target = process.env.GITHUB_OUTPUT;
  const text = Object.entries(entries)
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  if (target) {
    fs.appendFileSync(target, text + "\n");
  } else {
    console.log(text);
  }
}

// Explicit review verdict, written to MFE_STATUS so the feedback workflow can
// tell a genuine pass from a crash or an inconclusive run and never dismiss a
// blocking review on anything but a real pass.
type ReviewStatus = "changes" | "pass" | "inconclusive" | "no-mfe";
function writeStatus(status: ReviewStatus): void {
  const target = process.env.MFE_STATUS;
  if (target) fs.writeFileSync(target, status + "\n", "utf8");
  console.log(`status: ${status}`);
}

function pageInconclusive(r: PageResult): boolean {
  return r.configInconclusive || r.compile === "INCONCLUSIVE";
}

function resolveDevicesRoot(): string {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  return process.env.DEVICES_ROOT
    ? path.resolve(process.env.DEVICES_ROOT)
    : path.resolve(__dirname, "..", "src", "docs", "devices");
}

async function main(): Promise<void> {
  const devicesRoot = resolveDevicesRoot();
  const detectOnly = process.argv.includes("--detect");
  const pages = resolveScopePages(devicesRoot);

  if (detectOnly) {
    writeGithubOutput({
      run: pages.length > 0 ? "true" : "false",
      count: String(pages.length),
      // `multi` lets the workflow skip the ESPHome toolchain install entirely
      // and just post the one-device-per-PR review.
      multi: pages.length > 1 ? "true" : "false",
    });
    return;
  }

  if (pages.length === 0) {
    console.log("No changed made-for-esphome pages — nothing to review.");
    writeStatus("no-mfe");
    return;
  }

  const reportPath = process.env.MFE_REVIEW_REPORT;

  // One device per pull request: if more than one Made for ESPHome page is
  // added/modified, fail early with a request-changes review and skip the
  // expensive per-page compile entirely — each device needs its own PR.
  if (pages.length > 1) {
    const relPages = pages.map((p) => path.relative(process.cwd(), p)).sort();
    const report = buildMultiDeviceReport(relPages);
    if (reportPath) {
      fs.writeFileSync(reportPath, report, "utf8");
      console.log(
        `\nEarly fail: ${pages.length} made-for-esphome pages in one PR — ` +
          `wrote one-device-per-PR report to ${reportPath}.`
      );
    } else {
      console.log("\n" + report);
    }
    writeStatus("changes");
    process.exitCode = 1;
    return;
  }

  const esphomeBin = process.env.ESPHOME_BIN || "esphome";
  const doCompile = process.env.MFE_COMPILE !== "0";
  const workRoot = process.env.MFE_WORK_DIR
    ? (fs.mkdirSync(process.env.MFE_WORK_DIR, { recursive: true }),
      process.env.MFE_WORK_DIR)
    : fs.mkdtempSync(path.join(os.tmpdir(), "mfe-review-"));

  console.log(
    `Reviewing ${pages.length} made-for-esphome page(s) with ${esphomeBin} ` +
      `(compile ${doCompile ? "on" : "off"}).`
  );

  const results: PageResult[] = [];
  for (const page of pages) {
    console.log(`\n=== ${path.relative(process.cwd(), page)} ===`);
    const r = await reviewPage(page, workRoot, esphomeBin, doCompile);
    results.push(r);
    // Console summary.
    if (r.fenceMissing) console.log("  missing url= fence");
    else if (r.fatalError) console.log(`  fatal: ${r.fatalError}`);
    else {
      console.log(`  config: ${r.configOk ? "ok" : "FAIL"}  compile: ${r.compile}`);
      for (const c of r.checks) {
        if (c.status !== "OK" && c.status !== "N/A") {
          console.log(`  ${c.status}: ${c.item} — ${c.detail}`);
        }
      }
    }
  }

  const blocking = results.filter(pageBlocks);
  if (blocking.length > 0) {
    const report = buildReport(results);
    if (reportPath) {
      fs.writeFileSync(reportPath, report, "utf8");
      console.log(`\nWrote report for ${blocking.length} blocking page(s) to ${reportPath}.`);
    } else {
      console.log("\n" + report);
    }
    writeStatus("changes");
    // Exit non-zero so the CI job surfaces the failure in its own right,
    // independent of the review-posting workflow.
    process.exitCode = 1;
  } else if (results.some(pageInconclusive)) {
    // No blocking findings, but a config/compile could not run to completion
    // (network/toolchain/timeout). Not a genuine pass — the feedback workflow
    // must leave any existing blocking review in place rather than dismiss it.
    console.log("\nNo blocking findings, but the run was inconclusive.");
    writeStatus("inconclusive");
  } else {
    // All checks pass: still emit the (all-green) report so the feedback
    // workflow can post it as a non-blocking acknowledgement comment.
    const report = buildReport(results);
    if (reportPath) {
      fs.writeFileSync(reportPath, report, "utf8");
      console.log("\nAll made-for-esphome checks pass — wrote green report.");
    } else {
      console.log("\n" + report);
    }
    writeStatus("pass");
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

export {
  downloadRepo,
  runStreaming,
  stamp,
  describeFetchError,
  archiveUrl,
  nameViolatesEsphomeRule,
  collectMissingIds,
  collectBakedPasswords,
  collectManualIps,
  collectSecretRefs,
  placeholderSecretsYaml,
  runChecklist,
  improvBleCheck,
  IMPROV_BLE_KEY,
  LEGACY_IMPROV_BLE_KEY,
  LEGACY_IMPROV_BLE_KEY_ALLOWED,
  pageBlocks,
  buildReport,
  buildMultiDeviceReport,
  stripAnsi,
  findYamlFences,
  isMadeForEsphome,
  classifyConfigError,
  variantToChipFamily,
  chipFamilyFromConfig,
  resolveBinaryUrl,
  validateManifest,
  updateSources,
  checkOneManifest,
  checkUpdateManifests,
  parseImportShorthand,
  importRawUrl,
  findCaseInsensitivePath,
  checkDashboardImport,
  checkAdoptedOta,
  reviewPage,
  parseEsphomeVersion,
  compareEsphomeVersions,
  minVersionFromConfigError,
  pickEsphomeRelease,
  ensureEsphomeVersion,
};
export type { ImportShorthand, PageResult, CheckResult, CheckStatus, CompileOutcome };
