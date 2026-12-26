import type { ReactNode } from "react";
import { Checkbox, Chip } from "../../../shared/ui";
import type { Category } from "../api";
import { CATEGORIES, CATEGORY_ORDER } from "../format";
import { canGroup, GROUPINGS, type NextChoice, PERIODS } from "./choices";

type ChipsProps<T> = {
  legend: string;
  options: { value: T; label: ReactNode }[];
  selected?: T;
  onSelect: (value: T) => void;
};

function Chips<T extends string | number>({ legend, options, selected, onSelect }: ChipsProps<T>) {
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">{legend}</legend>
      {options.map(({ value, label }) => (
        <Chip key={value} active={value === selected} onClick={() => onSelect(value)}>
          {label}
        </Chip>
      ))}
    </fieldset>
  );
}

const categoryOption = (value: Category) => ({
  value,
  label: (
    <>
      <span aria-hidden>{CATEGORIES[value].icon}</span> {CATEGORIES[value].label}
    </>
  ),
});
const PERIOD_OPTIONS = PERIODS.map(({ weeks, label }) => ({ value: weeks, label }));

type Props = {
  available: Category[];
  cat?: Category;
  weeks: number;
  monthly: boolean;
  onSelect: (next: NextChoice) => void;
  showHidden: boolean;
  onShowHiddenChange: (show: boolean) => void;
};

/** Sport, période, regroupement (à partir d'un an) et activités cachées. */
export function Filters({ available, cat, weeks, monthly, onSelect, showHidden, onShowHiddenChange }: Props) {
  const categories = available.length ? available : CATEGORY_ORDER.slice(0, 1);
  return (
    <div className="space-y-2">
      <Chips
        legend="Type d'activité"
        options={categories.map(categoryOption)}
        selected={cat}
        onSelect={(type) => onSelect({ type })}
      />
      <Chips
        legend="Période"
        options={PERIOD_OPTIONS}
        selected={weeks}
        onSelect={(periode) => onSelect({ periode })}
      />
      {canGroup(weeks) && (
        <Chips
          legend="Regroupement"
          options={GROUPINGS}
          selected={monthly ? "mois" : "semaine"}
          onSelect={(par) => onSelect({ par })}
        />
      )}
      <Checkbox label="Afficher les activités cachées" checked={showHidden} onChange={onShowHiddenChange} />
    </div>
  );
}
