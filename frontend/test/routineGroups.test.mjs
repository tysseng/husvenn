import assert from "node:assert/strict";
import test from "node:test";
import { getPerfectRoutineDays, isRoutineAvailable, removeRoutineGroup, routinePeriodConflicts, validRoutinePeriods } from "../src/appUtils.ts";

const family = {
  children: [], chores: [], completions: [],
  routineGroups: [
    { id: "default", name: "Standard" },
    { id: "holiday", name: "Ferie" },
    { id: "empty", name: "Tom" },
    { id: "other", name: "Annen" },
  ],
  routines: [
    { id: "legacy", title: "Standard", weekdays: [1] },
    { id: "holiday-1", title: "Ferie 1", weekdays: [1], groupId: "holiday" },
    { id: "other-1", title: "Annen", weekdays: [1], groupId: "other" },
    { id: "holiday-2", title: "Ferie 2", weekdays: [2], groupId: "holiday" },
  ],
  routineChecks: [{ childId: "child", routineId: "holiday-1", date: "2026-12-21", done: true }],
  periodStartedAt: "2026-12-01T00:00:00.000Z",
  theme: "sage",
};

test("removes a special group and all its routines without changing other data", () => {
  const updated = removeRoutineGroup(family, "holiday");
  assert.deepEqual(updated.routineGroups.map((group) => group.id), ["default", "empty", "other"]);
  assert.deepEqual(updated.routines.map((routine) => routine.id), ["legacy", "other-1"]);
  assert.deepEqual(updated.routineChecks, family.routineChecks);
  assert.equal(family.routines.length, 4);
});

test("removes an empty group and protects the built-in default group", () => {
  const updated = removeRoutineGroup(family, "empty");
  assert.deepEqual(updated.routineGroups.map((group) => group.id), ["default", "holiday", "other"]);
  assert.deepEqual(updated.routines, family.routines);
  assert.equal(removeRoutineGroup(family, "default"), family);
});

test("requires complete, ordered date ranges and allows multiple periods", () => {
  assert.equal(validRoutinePeriods([]), false);
  assert.equal(validRoutinePeriods([{ startDate: "", endDate: "2026-12-21" }]), false);
  assert.equal(validRoutinePeriods([{ startDate: "2026-12-22", endDate: "2026-12-21" }]), false);
  assert.equal(validRoutinePeriods([{ startDate: "2026-02-30", endDate: "2026-03-01" }]), false);
  assert.equal(validRoutinePeriods([
    { startDate: "2026-12-21", endDate: "2026-12-21" },
    { startDate: "2027-01-01", endDate: "2027-01-07" },
  ]), true);
});

test("active special groups replace default routines for everyone, even when empty", () => {
  const normal = { id: "normal", title: "Normal", weekdays: [1] };
  const special = { id: "special", title: "Special", weekdays: [1], groupId: "holiday", assignedChildIds: ["other"] };
  const groups = [{ id: "holiday", name: "Ferie", periods: [{ startDate: "2026-12-21", endDate: "2026-12-22" }] }];
  assert.equal(isRoutineAvailable(normal, groups, "child", "2026-12-20"), true);
  assert.equal(isRoutineAvailable(normal, groups, "child", "2026-12-21"), false);
  assert.equal(isRoutineAvailable(normal, groups, "child", "2026-12-22"), false);
  assert.equal(isRoutineAvailable(normal, groups, "child", "2026-12-23"), true);
  assert.equal(isRoutineAvailable(special, groups, "child", "2026-12-21"), false);
  assert.equal(isRoutineAvailable(special, groups, "other", "2026-12-21"), true);
  assert.deepEqual(getPerfectRoutineDays([normal, special], [{ childId: "child", routineId: "normal", date: "2026-12-21", done: true }], "child", groups), []);
});

test("reports inclusive overlaps between groups and within a group", () => {
  const groups = [
    { id: "one", name: "Ferie", periods: [
      { startDate: "2026-12-01", endDate: "2026-12-05" },
      { startDate: "2026-12-05", endDate: "2026-12-07" },
    ] },
    { id: "two", name: "Jul", periods: [{ startDate: "2026-12-07", endDate: "2026-12-10" }] },
    { id: "three", name: "Nyttår", periods: [{ startDate: "2026-12-11", endDate: "2026-12-15" }] },
  ];
  const conflicts = routinePeriodConflicts(groups);
  assert.equal(conflicts.length, 2);
  assert.equal(conflicts[0].firstGroup.name, "Ferie");
  assert.equal(conflicts[0].secondGroup.name, "Ferie");
  assert.equal(conflicts[1].secondGroup.name, "Jul");
  assert.equal(conflicts[1].firstPeriod.endDate, "2026-12-07");
  assert.equal(conflicts[1].secondPeriod.startDate, "2026-12-07");
  assert.deepEqual(routinePeriodConflicts(groups.slice(1)), []);
});

test("routine availability follows the group's edited date ranges", () => {
  const routine = family.routines[1];
  const groups = [{ id: "holiday", name: "Ferie", periods: [{ startDate: "2027-01-01", endDate: "2027-01-07" }] }];
  assert.equal(isRoutineAvailable(routine, groups, "child", "2026-12-21"), false);
  assert.equal(isRoutineAvailable(routine, groups, "child", "2027-01-01"), true);
  assert.equal(isRoutineAvailable(routine, groups, "child", "2027-01-07"), true);
  assert.equal(isRoutineAvailable(routine, groups, "child", "2027-01-08"), false);
});
