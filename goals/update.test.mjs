// Run: node --test goals/update.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { build, e1rm } from "./update.mjs";

test("empty readings give the starting values", () => {
  const g = build({}, new Date("2027-01-01T12:00:00Z")).goals;
  assert.equal(g.sessions.current, 0);
  assert.equal(g.volume.current, 0);
  assert.equal(g.bench.current, 132);
  assert.equal(g.incline.current, 75);
  assert.equal(g.squat.current, 0);
  assert.equal(g.row.current, 115);
});

test("only 2027 first-half sessions with volume count", () => {
  const g = build({ sessions: [
    { date: "2026-12-25", volume: 14506 },
    { date: "2027-01-04", volume: 21000 },
    { date: "2027-01-06 17:00:00", volume: 15000.4 },
    { date: "2027-01-07", volume: 0 },
    { date: "2027-07-01", volume: 9000 },
  ] }, new Date("2027-01-08T00:00:00Z")).goals;
  assert.equal(g.sessions.current, 2);
  assert.equal(g.volume.current, 36000);
});

test("bench uses the best of assessment and estimated sets", () => {
  assert.equal(e1rm(135, 5), 155);
  const g = build({ bench: { assessed: 140, sets: [{ date: "2027-03-01", weight: 125, reps: 5 }] } }, new Date("2027-03-02T00:00:00Z")).goals;
  assert.equal(g.bench.current, 144);
});

test("squat counts reps at 220; row and incline the heaviest 8-rep set", () => {
  const g = build({
    squat: { sets: [{ date: "2027-02-20", weight: 220, reps: 10 }, { date: "2027-03-05", weight: 220, reps: 11 }, { date: "2026-12-20", weight: 220, reps: 12 }] },
    row: { sets: [{ date: "2027-03-05", weight: 150, reps: 8 }, { date: "2027-03-05", weight: 160, reps: 6 }] },
    incline: { sets: [{ date: "2027-03-03", weight: 90, reps: 8 }, { date: "2027-03-03", weight: 100, reps: 5 }] },
  }, new Date("2027-03-06T00:00:00Z")).goals;
  assert.equal(g.squat.current, 11);
  assert.equal(g.row.current, 150);
  assert.equal(g.incline.current, 90);
});

test("checkpoint is the next month end", () => {
  assert.equal(build({}, new Date("2027-02-03T00:00:00Z")).checkpoint, "2027-02-28");
  assert.equal(build({}, new Date("2027-07-04T00:00:00Z")).checkpoint, "2027-06-30");
});
