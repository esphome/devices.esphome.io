#!/usr/bin/env tsx
/**
 * Unit tests for scripts/publish-date.ts, the date-published future check in
 * validate-devices. Run with `npm test`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import matter from "gray-matter";
import { isFuturePublishDate, MAX_UTC_OFFSET_MS } from "./publish-date";

/** Parse a date-published value the way validate-devices does. */
const parse = (value: string): Date => {
  const { data } = matter(`---\ndate-published: ${value}\n---\n`);
  return new Date(data["date-published"]);
};

// 09:30 on 2026-12-08 in New Zealand daylight time (UTC+13).
const nzMorning = new Date("2026-12-07T20:30:00Z");

const cases: [string, boolean][] = [
  ["2026-12-06", false],
  ["2026-12-07", false],
  ["2026-12-08", false],
  ["2026-12-08 09:00:00 +1300", false],
  ["2026-12-09", true],
  ["2026-12-08 12:00:00 +0000", true],
];

for (const [value, future] of cases) {
  test(`${value} is ${future ? "" : "not "}in the future at ${nzMorning.toISOString()}`, () => {
    assert.equal(isFuturePublishDate(parse(value), nzMorning), future);
  });
}

test("a date is accepted once it has started at UTC+14", () => {
  assert.equal(MAX_UTC_OFFSET_MS, 14 * 60 * 60 * 1000);
  assert.equal(isFuturePublishDate(parse("2026-12-08"), new Date("2026-12-07T10:00:00Z")), false);
  assert.equal(isFuturePublishDate(parse("2026-12-08"), new Date("2026-12-07T09:59:00Z")), true);
});

test("now defaults to the current time", () => {
  assert.equal(isFuturePublishDate(new Date()), false);
  assert.equal(isFuturePublishDate(new Date(Date.now() + MAX_UTC_OFFSET_MS + 60_000)), true);
});
