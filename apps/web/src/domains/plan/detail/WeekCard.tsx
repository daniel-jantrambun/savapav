import { type ReactNode, useState } from "react";
import { dayLabel } from "../../../shared/format";
import { Markdown } from "../../../shared/Markdown";
import { addDays } from "../format";

type Props = {
  /** `text` : explications rédigées par le LLM. */
  week: { index: number; start: string; text: string | null };
  total: number;
  today: string;
  subtitle: string;
  volume: string;
  children: ReactNode;
};

/** Semaine repliable ; ouverte au départ si elle est en cours, ou si c'est la première d'un plan à venir. */
export function WeekCard({ week, total, today, subtitle, volume, children }: Props) {
  const { index, start, text } = week;
  const end = addDays(start, 6);
  const isCurrent = start <= today && today <= end;
  const isPast = end < today;
  const [open, setOpen] = useState(isCurrent || (index === 0 && start > today));

  return (
    <li
      className={`rounded-xl border bg-surface ${isCurrent ? "border-accent" : "border-border"} ${isPast ? "opacity-60" : ""}`}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <WeekTitle
          label={`${index + 1}/${total}`}
          start={start}
          end={end}
          subtitle={subtitle}
          isCurrent={isCurrent}
        />
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium tabular-nums">{volume}</span>
          <span aria-hidden className={`text-ink-3 transition ${open ? "rotate-180" : ""}`}>
            ▾
          </span>
        </div>
      </button>
      {open && (
        <div className="space-y-3 border-t border-border px-4 py-3">
          <ul className="divide-y divide-border">{children}</ul>
          {text && (
            <blockquote className="rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink-2">
              <Markdown text={text} />
            </blockquote>
          )}
        </div>
      )}
    </li>
  );
}

type TitleProps = { label: string; start: string; end: string; subtitle: string; isCurrent: boolean };

function WeekTitle({ label, start, end, subtitle, isCurrent }: TitleProps) {
  return (
    <div>
      <p className="text-sm font-semibold">
        Semaine {label}
        {isCurrent && (
          <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-xs text-accent-ink">en cours</span>
        )}
      </p>
      <p className="text-xs text-ink-3">
        {dayLabel(start, { day: "numeric", month: "short" })} –{" "}
        {dayLabel(end, { day: "numeric", month: "short" })} · {subtitle}
      </p>
    </div>
  );
}
