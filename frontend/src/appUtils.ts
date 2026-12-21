import type { FamilyState, Routine, RoutineCheck, RoutineGroup, RoutinePeriod } from "./types";

export function formatMoney(value: number) {
  return new Intl.NumberFormat("nb-NO", {
    style: "currency",
    currency: "NOK",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("nb-NO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatDateWithoutYear(value: string) {
  return new Intl.DateTimeFormat("nb-NO", {
    day: "numeric",
    month: "long",
  }).format(new Date(value));
}

export function formatTime(value: string) {
  return new Intl.DateTimeFormat("nb-NO", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function isRoutineAvailable(
  routine: Routine,
  groups: RoutineGroup[] | undefined,
  childId: string | undefined,
  date: string,
) {
  if (routine.assignedChildIds?.length && childId && !routine.assignedChildIds.includes(childId)) return false;
  const groupId = routine.groupId ?? "default";
  const active = (group: RoutineGroup) => group.periods?.some((period) =>
    validRoutinePeriods([period]) && date >= period.startDate && date <= period.endDate,
  );
  if (groupId === "default") return !(groups ?? []).some((group) => group.id !== "default" && active(group));
  const group = groups?.find((item) => item.id === groupId);
  if (!group) return false;
  return Boolean(active(group));
}

export function validRoutinePeriods(periods: RoutinePeriod[]) {
  return periods.length > 0 && periods.every((period) =>
    validDateKey(period.startDate) && validDateKey(period.endDate) && period.startDate <= period.endDate,
  );
}

function validDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export interface RoutinePeriodConflict {
  firstGroup: RoutineGroup;
  firstPeriod: RoutinePeriod;
  secondGroup: RoutineGroup;
  secondPeriod: RoutinePeriod;
}

export function routinePeriodConflicts(groups: RoutineGroup[]): RoutinePeriodConflict[] {
  const entries = groups.filter((group) => group.id !== "default").flatMap((group) =>
    (group.periods ?? []).filter((period) => validRoutinePeriods([period])).map((period) => ({ group, period })),
  );
  const conflicts: RoutinePeriodConflict[] = [];
  entries.forEach((first, index) => {
    for (const second of entries.slice(index + 1)) {
      if (first.period.startDate <= second.period.endDate && second.period.startDate <= first.period.endDate) {
        conflicts.push({ firstGroup: first.group, firstPeriod: first.period, secondGroup: second.group, secondPeriod: second.period });
      }
    }
  });
  return conflicts;
}

export function formatRoutinePeriod(period: RoutinePeriod) {
  const format = (date: string) => new Intl.DateTimeFormat("nb-NO", { dateStyle: "medium" }).format(dateFromKey(date));
  return `${format(period.startDate)}–${format(period.endDate)}`;
}

export function removeRoutineGroup(family: FamilyState, groupId: string): FamilyState {
  if (groupId === "default") return family;
  return {
    ...family,
    routineGroups: (family.routineGroups ?? []).filter((group) => group.id !== groupId),
    routines: family.routines.filter((routine) => routine.groupId !== groupId),
  };
}

export function getPerfectRoutineDays(
  routines: Routine[],
  checks: RoutineCheck[],
  childId: string,
  groups: RoutineGroup[] = [],
) {
  const completedByDate = new Map<string, Set<string>>();
  for (const check of checks) {
    if (check.childId !== childId || !check.done) continue;
    const completed = completedByDate.get(check.date) ?? new Set<string>();
    completed.add(check.routineId);
    completedByDate.set(check.date, completed);
  }

  return [...completedByDate.entries()]
    .filter(([date, completed]) => {
      const weekday = dateFromKey(date).getDay() || 7;
      const scheduled = routines.filter((routine) =>
        routine.weekdays.includes(weekday)
        && isRoutineAvailable(routine, groups, childId, date),
      );
      return scheduled.length > 0 && scheduled.every((routine) => completed.has(routine.id));
    })
    .map(([date]) => date)
    .sort();
}

export function dateKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function dateFromKey(key: string) {
  return new Date(`${key}T12:00:00`);
}

export function shiftDate(key: string, days: number) {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + days);
  return dateKey(date);
}

export async function resizeImage(file: File, maxSize = 1280): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Bildet kunne ikke behandles.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toBlob
    ? await new Promise<string>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error("Bildet kunne ikke skaleres."));
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Bildet kunne ikke leses."));
        reader.readAsDataURL(blob);
      }, "image/jpeg", 0.82);
    })
    : canvas.toDataURL("image/jpeg", 0.82);
}

export async function enableNotifications() {
  if (!("Notification" in window)) throw new Error("Pushvarsler støttes ikke i denne nettleseren.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Varsler ble ikke tillatt.");
  new Notification("Husvenn", { body: "Pushvarsler er slått på." });
}
