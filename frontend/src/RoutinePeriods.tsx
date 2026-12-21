import type { Dispatch, SetStateAction } from "react";
import { Plus, X } from "lucide-react";
import { dateKey } from "./appUtils";
import type { RoutinePeriod } from "./types";
import { Button } from "./ui";

export function RoutinePeriods({ periods, setPeriods }: {
  periods: RoutinePeriod[];
  setPeriods: Dispatch<SetStateAction<RoutinePeriod[]>>;
}) {
  return (
    <fieldset className="period-list">
      <legend>Perioder</legend>
      {periods.map((period, index) => (
        <div className="period-row" key={index}>
          <label>Fra<input type="date" value={period.startDate} onChange={(event) => setPeriods((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, startDate: event.target.value } : item))} /></label>
          <label>Til<input type="date" value={period.endDate} onChange={(event) => setPeriods((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, endDate: event.target.value } : item))} /></label>
          <button type="button" className="icon-button danger-icon" aria-label="Fjern periode" onClick={() => setPeriods((current) => current.filter((_, itemIndex) => itemIndex !== index))}><X size={16} /></button>
        </div>
      ))}
      <Button type="button" variant="soft" onClick={() => setPeriods((current) => [...current, { startDate: dateKey(), endDate: dateKey() }])}><Plus size={16} /> Legg til periode</Button>
    </fieldset>
  );
}
