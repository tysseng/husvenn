import assert from "node:assert/strict";
import test from "node:test";
import { isRoutineAvailableForChild, newRoutinePeriodConflict, requiresRoutineAvailabilityCheck } from "../lib/routineRules.js";

const group = (id, startDate, endDate) => ({ id, name: id, periods: [{ startDate, endDate }] });
const first = group("holiday", "2026-12-21", "2026-12-25");
const adjacent = group("winter", "2026-12-26", "2026-12-31");
const overlapping = group("winter", "2026-12-25", "2026-12-31");

test("special periods suppress default routines for every child on inclusive dates", () => {
  const state = { routineGroups: [first] };
  assert.equal(isRoutineAvailableForChild({}, state, "child", "2026-12-20"), true);
  assert.equal(isRoutineAvailableForChild({}, state, "child", "2026-12-21"), false);
  assert.equal(isRoutineAvailableForChild({}, state, "child", "2026-12-25"), false);
  assert.equal(isRoutineAvailableForChild({}, state, "child", "2026-12-26"), true);
  assert.equal(isRoutineAvailableForChild({ groupId: "holiday" }, state, "child", "2026-12-21"), true);
  assert.equal(isRoutineAvailableForChild({ groupId: "holiday", assignedChildIds: ["other"] }, state, "child", "2026-12-21"), false);
  assert.equal(isRoutineAvailableForChild({ groupId: "missing" }, state, "child", "2026-12-21"), false);
});

test("revalidates new and re-enabled checks without blocking unchanged history", () => {
  assert.equal(requiresRoutineAvailabilityCheck(undefined, { done: true }), true);
  assert.equal(requiresRoutineAvailabilityCheck({ done: false }, { done: true }), true);
  assert.equal(requiresRoutineAvailabilityCheck({ done: true }, { done: false }), false);
  assert.equal(requiresRoutineAvailabilityCheck({ done: true }, { done: true }), false);
  assert.equal(requiresRoutineAvailabilityCheck({ done: false }, { done: false }), false);
});

test("rejects new overlaps including touching dates and overlaps within one group", () => {
  assert.equal(newRoutinePeriodConflict([], [first, adjacent]), undefined);
  const conflict = newRoutinePeriodConflict([], [first, overlapping]);
  assert.equal(conflict.first.groupName, "holiday");
  assert.equal(conflict.second.startDate, "2026-12-25");
  const within = { ...first, periods: [first.periods[0], { startDate: "2026-12-25", endDate: "2026-12-28" }] };
  assert.ok(newRoutinePeriodConflict([], [within]));
});

test("allows unchanged legacy conflicts and their removal but not new conflicts", () => {
  const previous = [first, overlapping];
  assert.equal(newRoutinePeriodConflict(previous, [overlapping, first]), undefined);
  assert.equal(newRoutinePeriodConflict(previous, [first, adjacent]), undefined);
  assert.ok(newRoutinePeriodConflict(previous, [first, overlapping, overlapping]));
});
