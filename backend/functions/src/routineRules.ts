type RecordValue = Record<string, unknown>;

interface PeriodEntry {
  groupId: string;
  groupName: string;
  startDate: string;
  endDate: string;
}

function periodEntries(value: unknown): PeriodEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((group: unknown) => {
    if (!group || typeof group !== "object" || Array.isArray(group)) return [];
    const item = group as RecordValue;
    if (typeof item.id !== "string" || item.id === "default" || !Array.isArray(item.periods)) return [];
    return item.periods.flatMap((period: unknown) => {
      if (!period || typeof period !== "object" || Array.isArray(period)) return [];
      const range = period as RecordValue;
      if (typeof range.startDate !== "string" || typeof range.endDate !== "string"
        || !validDateKey(range.startDate) || !validDateKey(range.endDate) || range.startDate > range.endDate) return [];
      const groupId = item.id as string;
      return [{ groupId, groupName: typeof item.name === "string" ? item.name : groupId, startDate: range.startDate, endDate: range.endDate }];
    });
  });
}

function validDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function requiresRoutineAvailabilityCheck(previous: RecordValue | undefined, incoming: RecordValue) {
  return !previous || (previous.done !== incoming.done && incoming.done === true);
}

function conflicts(value: unknown) {
  const entries = periodEntries(value);
  const result: Array<{ key: string; first: PeriodEntry; second: PeriodEntry }> = [];
  entries.forEach((first, index) => {
    for (const second of entries.slice(index + 1)) {
      if (first.startDate <= second.endDate && second.startDate <= first.endDate) {
        const key = JSON.stringify([
          [first.groupId, first.startDate, first.endDate],
          [second.groupId, second.startDate, second.endDate],
        ].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));
        result.push({ key, first, second });
      }
    }
  });
  return result;
}

export function newRoutinePeriodConflict(previousGroups: unknown, nextGroups: unknown) {
  const previous = new Map<string, number>();
  for (const conflict of conflicts(previousGroups)) previous.set(conflict.key, (previous.get(conflict.key) ?? 0) + 1);
  for (const conflict of conflicts(nextGroups)) {
    const count = previous.get(conflict.key) ?? 0;
    if (count === 0) return conflict;
    previous.set(conflict.key, count - 1);
  }
  return undefined;
}

export function isRoutineAvailableForChild(
  routine: RecordValue,
  state: RecordValue,
  childId: string,
  date: string,
): boolean {
  const assignedChildIds = Array.isArray(routine.assignedChildIds) ? routine.assignedChildIds : [];
  if (assignedChildIds.length > 0 && !assignedChildIds.includes(childId)) return false;
  const groupId = typeof routine.groupId === "string" ? routine.groupId : "default";
  const activePeriods = periodEntries(state.routineGroups).filter((period) => date >= period.startDate && date <= period.endDate);
  return groupId === "default" ? activePeriods.length === 0 : activePeriods.some((period) => period.groupId === groupId);
}
