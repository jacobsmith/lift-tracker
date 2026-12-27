# lift-tracker

Public data files for Jacob's lifting widget.

## progress.json: the 400K run (Oct 22 to Dec 25, 2026)

`{"total": <lb>, "sessions": <n>, "updated": "<ISO time>"}`. Finished at 420,931 lb over 28 sessions. Leave it as it is.

## goals-2027.json: first-half 2027 goals (Jan 1 to Jun 30, 2027)

| Key | What `current` is | Target |
|---|---|---|
| `sessions` | Gym Monster sessions with volume, Jan 1 onward | 75 |
| `volume` | Total lb lifted, Jan 1 onward | 1,000,000 |
| `bench` | Best of the machine 1RM test and the best set's estimate | 155 |
| `shoulder` | Same, seated barbell shoulder press | 85 |
| `squat` | Most reps in one set at 220 (the machine cap) | 12 |
| `row` | Heaviest strict barbell row set of 8+ reps | 185 |

Each goal also carries `checkpoint`, the target for the current month end. Estimates use Speediance's own rep table (5 reps = 87% of max, 3 reps = 93%).

### Updating it

1. Read Gym Monster through GM Manager: `get_athlete_snapshot` history (date and `totalCapacity` of each session), `get_strength_profile` (assessed 1RM for Barbell Bench Press 116 and Seated Barbell Shoulder Press 536), and `get_exercise_history` / `get_session_detail` for the best sets of bench, shoulder press, Barbell Squat (57) and Barbell Bent Over Row (321).
2. Write those readings to a temp file in the shape shown at the top of `goals/update.mjs`.
3. Run `node goals/update.mjs <readings.json>`. It rewrites only `goals-2027.json`.
4. Commit and push if a `current` value changed.

Tests: `node --test goals/update.test.mjs`.
