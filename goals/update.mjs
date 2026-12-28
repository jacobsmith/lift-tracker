#!/usr/bin/env node
// Rebuilds goals-2027.json from Gym Monster readings.
//
// Usage: node goals/update.mjs <readings.json> [--now 2027-02-03T12:00:00Z]
//
// readings.json (all weights in lb, as GM Manager reports them):
// {
//   "sessions": [{ "date": "2027-01-04", "volume": 21000 }, ...],   // every machine session; only Jan 1 - Jun 30 2027 and volume > 0 count
//   "bench":    { "assessed": 132, "sets": [{ "date": "2027-01-06", "weight": 105, "reps": 5 }] },
//   "incline":  { "sets": [{ "date": "2027-01-06", "weight": 80, "reps": 10 }] },   // Incline Barbell Bench Press
//   "squat":    { "sets": [{ "date": "2027-01-04", "weight": 220, "reps": 10 }] },
//   "row":      { "sets": [{ "date": "2027-01-08", "weight": 135, "reps": 8 }] }   // strict sets only
// }
// Sets dated outside the goal window are ignored. progress.json (the 400K run) is never touched.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const START = "2027-01-01", END = "2027-06-30";
const SQUAT_CAP = 220;

// Speediance's own reps -> share of 1RM table (get_strength_profile repMaxCurve).
const CURVE = { 1: 1, 2: 0.95, 3: 0.93, 4: 0.9, 5: 0.87, 6: 0.85, 7: 0.83, 8: 0.8, 9: 0.77, 10: 0.75, 11: 0.73, 12: 0.67 };
export const e1rm = (weight, reps) => (reps >= 1 && reps <= 12 ? Math.round(weight / CURVE[reps]) : null);

// Month-end checkpoints from the plan doc ("First-half 2027 lifting plan").
export const CHECKPOINTS = [
  { by: "2027-01-31", sessions: 13, volume: 171000, bench: 135, incline: 80, squatReps: 0, squatWeight: 215, row: 135 },
  { by: "2027-02-28", sessions: 25, volume: 326000, bench: 140, incline: 85, squatReps: 10, squatWeight: 220, row: 140 },
  { by: "2027-03-31", sessions: 38, volume: 497000, bench: 145, incline: 90, squatReps: 11, squatWeight: 220, row: 155 },
  { by: "2027-04-30", sessions: 50, volume: 663000, bench: 148, incline: 95, squatReps: 12, squatWeight: 220, row: 160 },
  { by: "2027-05-31", sessions: 63, volume: 834000, bench: 152, incline: 100, squatReps: 12, squatWeight: 220, row: 175 },
  { by: "2027-06-30", sessions: 75, volume: 1000000, bench: 155, incline: 105, squatReps: 12, squatWeight: 220, row: 185 },
];

const inWindow = d => typeof d === "string" && d.slice(0, 10) >= START && d.slice(0, 10) <= END;
const sets = x => (Array.isArray(x?.sets) ? x.sets.filter(s => inWindow(s.date) && s.weight > 0 && s.reps > 0) : []);
const max = arr => (arr.length ? Math.max(...arr) : null);

export function build(readings, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const sessions = (readings.sessions ?? []).filter(s => inWindow(s.date) && s.volume > 0);
  const volume = Math.round(sessions.reduce((a, s) => a + s.volume, 0));
  const checkpoint = CHECKPOINTS.find(c => c.by >= today) ?? CHECKPOINTS.at(-1);

  const press = (key, start) => {
    const best = max(sets(readings[key]).map(s => e1rm(s.weight, s.reps)).filter(Boolean));
    const assessed = readings[key]?.assessed ?? null;
    return { start, current: Math.max(start, assessed ?? 0, best ?? 0) };
  };
  const bench = press("bench", 132);

  // Incline bench and row: heaviest set of 8 or more reps.
  const best8 = (key, start) => max(sets(readings[key]).filter(s => s.reps >= 8).map(s => s.weight)) ?? start;

  // Squat: best reps in one set at the machine's 220 cap; before that, the heaviest 10-rep set.
  const squatSets = sets(readings.squat);
  const squatAt220 = max(squatSets.filter(s => s.weight >= SQUAT_CAP).map(s => s.reps)) ?? 0;
  const squatTen = max(squatSets.filter(s => s.reps >= 10).map(s => s.weight)) ?? 205;


  return {
    period: { start: START, end: END },
    updated: now.toISOString(),
    checkpoint: checkpoint.by,
    goals: {
      sessions: { label: "Sessions", current: sessions.length, target: 75, checkpoint: checkpoint.sessions },
      volume: { label: "Total lifted", unit: "lb", current: volume, target: 1000000, checkpoint: checkpoint.volume },
      bench: { label: "Bench press 1RM", unit: "lb", start: bench.start, current: bench.current, target: 155, checkpoint: checkpoint.bench },
      incline: { label: "Incline bench, 8 reps", unit: "lb", start: 75, current: Math.max(75, best8("incline", 75)), target: 105, checkpoint: checkpoint.incline },
      squat: { label: "Squat reps at 220", unit: "reps", current: squatAt220, target: 12, checkpoint: checkpoint.squatReps, bestTenRepWeight: squatTen },
      row: { label: "Strict row, 8 reps", unit: "lb", start: 115, current: Math.max(115, best8("row", 115)), target: 185, checkpoint: checkpoint.row },
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.error("usage: node goals/update.mjs <readings.json> [--now ISO]"); process.exit(2); }
  const i = process.argv.indexOf("--now");
  const now = i > 0 ? new Date(process.argv[i + 1]) : new Date();
  const out = build(JSON.parse(readFileSync(file, "utf8")), now);
  writeFileSync(join(ROOT, "goals-2027.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(JSON.stringify(out.goals));
}
