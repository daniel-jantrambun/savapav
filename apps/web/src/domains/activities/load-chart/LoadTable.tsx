import { dayLabel } from "../../../shared/format";
import type { LoadPoint } from "../api";

/** Les mêmes données en tableau, pour les lire sans la souris ni les couleurs. */
export function LoadTable({ data }: { data: LoadPoint[] }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-xs text-ink-3">Voir les données (14 derniers jours)</summary>
      <table className="mt-2 w-full text-xs tabular-nums">
        <thead className="text-left text-ink-3">
          <tr>
            <th className="py-1 font-normal">Jour</th>
            <th className="font-normal">Charge</th>
            <th className="font-normal">Forme</th>
            <th className="font-normal">Fatigue</th>
            <th className="font-normal">Fraîcheur</th>
          </tr>
        </thead>
        <tbody>
          {data.slice(-14).map((d) => (
            <tr key={d.day} className="border-t border-border">
              <td className="py-1 first-letter:uppercase">{dayLabel(d.day)}</td>
              <td>{Math.round(d.load)}</td>
              <td>{d.ctl.toFixed(1)}</td>
              <td>{d.atl.toFixed(1)}</td>
              <td>{d.tsb.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
