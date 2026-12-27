type StateRecord = Record<string, unknown>;

function isRecord(value: unknown): value is StateRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function newPendingPayableTaskTitles(
  current: StateRecord,
  updated: StateRecord,
  childId: string,
): string[] {
  const currentCompletions = Array.isArray(current.completions) ? current.completions : [];
  const updatedCompletions = Array.isArray(updated.completions) ? updated.completions : [];
  const existingIds = new Set(currentCompletions.filter(isRecord).map((item) => item.id));
  const chores = new Map(
    (Array.isArray(updated.chores) ? updated.chores : [])
      .filter(isRecord)
      .map((chore) => [chore.id, chore]),
  );

  return updatedCompletions.flatMap((value) => {
    if (!isRecord(value) || existingIds.has(value.id) || value.childId !== childId
      || value.status !== "pending" || value.paid !== false) return [];
    const chore = chores.get(value.choreId);
    if (!chore || typeof chore.title !== "string" || typeof chore.price !== "number" || chore.price <= 0) return [];
    return [chore.title];
  });
}

export function parentApprovalPushPayload(childName: string, taskTitles: string[]) {
  const body = taskTitles.length === 1
    ? `${childName} har sendt inn «${taskTitles[0]}» til godkjenning.`
    : `${childName} har sendt inn ${taskTitles.length} oppgaver til godkjenning.`;
  return { title: "Ny oppgave til godkjenning", body };
}
