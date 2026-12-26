export function Reference({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-2 px-3 py-2">
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

export function Warnings({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null;
  return (
    <ul className="mt-4 space-y-2">
      {warnings.map((w) => (
        <li key={w} className="flex gap-2 rounded-lg border border-warning/40 px-3 py-2 text-sm text-ink-2">
          <span aria-hidden className="text-warning">
            ⚠
          </span>
          <span>
            <span className="sr-only">Attention : </span>
            {w}
          </span>
        </li>
      ))}
    </ul>
  );
}
