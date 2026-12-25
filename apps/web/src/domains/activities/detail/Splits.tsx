import { mmss } from "../../../shared/format";
import { Card } from "../../../shared/ui";
import type { ActivityDetail, Category } from "../api";
import { speedLabel } from "../format";

type Split = NonNullable<ActivityDetail["splits"]>[number];

const TITLES: Partial<Record<Category, string>> = { bike: "Par tranche de 5 km", swim: "Par 100 m" };

type RowProps = {
  split: Split;
  category: Category;
  end: number; // distance cumulée à la fin de la tranche, en km
  fastest: number;
  showHr: boolean;
};

function SplitRow({ split, category, end, fastest, showHr }: RowProps) {
  const speed = split.distance_m / split.duration_s;
  return (
    <tr className="border-t border-border">
      <td className="py-1.5">
        {category === "swim"
          ? Math.round(end * 1000).toLocaleString("fr-FR")
          : end.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}
      </td>
      <td>{mmss(split.duration_s)}</td>
      <td>{speedLabel(category, speed)}</td>
      <td>
        {/* Longueur proportionnelle à la vitesse (depuis zéro) : plus long = plus rapide. */}
        <div
          className="h-2 rounded-r bg-[var(--series-1)]"
          style={{ width: `${(speed / fastest) * 100}%` }}
          aria-hidden
        />
      </td>
      {showHr && <td className="text-right">{split.avg_hr ?? "—"}</td>}
    </tr>
  );
}

/** Temps et allure par kilomètre (5 km à vélo, 100 m en natation). */
export function Splits({ splits, category }: { splits: Split[]; category: Category }) {
  const fastest = Math.max(0, ...splits.map((sp) => sp.distance_m / sp.duration_s));
  const showHr = splits.some((sp) => sp.avg_hr !== null);
  return (
    <Card title={TITLES[category] ?? "Par kilomètre"}>
      <table className="w-full text-sm tabular-nums">
        <thead className="text-left text-xs text-ink-3">
          <tr>
            <th className="py-1 font-normal">{category === "swim" ? "m" : "Km"}</th>
            <th className="font-normal">Temps</th>
            <th className="font-normal">{category === "bike" ? "Vitesse" : "Allure"}</th>
            <th className="w-1/3 font-normal">
              <span className="sr-only">Comparaison</span>
            </th>
            {showHr && <th className="text-right font-normal">FC</th>}
          </tr>
        </thead>
        <tbody>
          {splits.map((split, i) => {
            const end = splits.slice(0, i + 1).reduce((n, sp) => n + sp.distance_m, 0) / 1000;
            return <SplitRow key={end} {...{ split, category, end, fastest, showHr }} />;
          })}
        </tbody>
      </table>
    </Card>
  );
}
