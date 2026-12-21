import { formatRoutinePeriod, type RoutinePeriodConflict } from "./appUtils";
import type { RoutineGroup } from "./types";
import { Button } from "./ui";

export function RoutinePeriodConflicts({ conflicts, groups, onDelete }: {
  conflicts: RoutinePeriodConflict[];
  groups?: RoutineGroup[];
  onDelete?: (group: RoutineGroup) => void;
}) {
  if (!conflicts.length) return null;
  return (
    <div className="period-conflicts" role="alert">
      <strong>Periodene overlapper</strong>
      {conflicts.map((conflict, index) => (
        <p key={index}>
          «{conflict.firstGroup.name}» ({formatRoutinePeriod(conflict.firstPeriod)}) overlapper
          {" "}«{conflict.secondGroup.name}» ({formatRoutinePeriod(conflict.secondPeriod)}).
        </p>
      ))}
      <p>Endre datoene eller slett en av gruppene med alle basisoppgavene i gruppen.</p>
      {onDelete && groups?.filter((group) =>
        group.id !== "default" && conflicts.some((conflict) => conflict.firstGroup.id === group.id || conflict.secondGroup.id === group.id),
      ).map((group) => <Button key={group.id} type="button" variant="danger" onClick={() => onDelete(group)}>Slett gruppen {group.name}</Button>)}
    </div>
  );
}
